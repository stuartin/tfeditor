import type {
  Edit,
  QueryCapture,
  QueryMatch,
  Range,
  SyntaxNode,
  Tree,
} from "tree-sitter";
import type { AppendPoint, Target } from "../types";
import { treeSitter } from "./tree-sitter";
import {
  targetKind,
  targetQuery,
  appendQuery,
  SEPARATORS,
  MAX_MATCH_DEPTH,
  CONFIG_FILE,
  type SeparatorName,
} from "./queries";

/**
 * One step of a parsed address: `local.list[0]["my-key"]` is name `local`, name `list`, index 0, name `my-key`.
 *   name  - from `foo` or `["foo"]`; matched against a target's `keys`
 *   index - from `[0]`; picks the nth list element, or the nth of repeated blocks with the same keys;
 *           negative counts from the end, so `[-1]` is the last
 */
type Segment =
  { kind: "name"; name: string } | { kind: "index"; index: number };

/** A target the next segment selects, and the segments left after it. */
type SegmentMatch = {
  target: Target;
  rest: Segment[];
};

/** How a top-level block type is addressed. */
type BlockRule = {
  /** Replaces the block type in its keys; `[]` drops it. */
  alias: string[];
  /** Blocks of this type are searched together, as terraform merges them. */
  merged: boolean;
};

/**
 * Top-level block types addressed differently from their type, mirroring terraform's references.
 * Unlisted types keep their type: `module "x"` is `module.x`, `data "a" "b"` is `data.a.b`.
 * A `Map`, not an object: block types come from the source, and `constructor {}` mustn't match `Object.prototype`.
 */
const BLOCK_RULES = new Map<string, BlockRule>([
  ["resource", { alias: [], merged: false }], //       resource "a" "b" → a.b
  ["variable", { alias: ["var"], merged: false }], //  variable "x"     → var.x
  ["locals", { alias: ["local"], merged: true }], //   locals {}        → local.<name>, across every block
]);

/** Groups repeated blocks by their keys; `\0` can't appear in a key. */
const KEY_SEPARATOR = "\0";

/**
 * A terraform file's syntax tree: resolves addresses to targets, and finds where content can be appended.
 * Never edits source; `TFEditor` does, then calls `reparse()`.
 */
export class TFDocument {
  #tree: Tree;

  constructor(source: string) {
    this.#tree = treeSitter.parse(source);
  }

  /** Applies `edit` and re-parses incrementally from `source`. Nodes held from before are stale afterwards. */
  reparse(source: string, edit: Edit): void {
    this.#tree.edit(edit);
    this.#tree = treeSitter.parse(source, this.#tree);
  }

  /** The target `address` points to, or `undefined` if nothing matches. */
  resolve(address: string): Target | undefined {
    return this.#resolveSegments(this.#fileTarget, this.#parseAddress(address));
  }

  /** Where content is appended inside `target`, or `undefined` if it isn't a container (e.g. a string). */
  findAppendPoint(target: Target): AppendPoint | undefined {
    const { value } = target;
    const capture = appendQuery
      .matches(value, { maxStartDepth: MAX_MATCH_DEPTH })
      .flatMap((m) => m.captures)
      .reduce<QueryCapture | undefined>(
        (last, next) =>
          !last || next.node.endIndex > last.node.endIndex ? next : last,
        undefined,
      );

    if (capture) {
      return {
        range: this.#endRangeOf(capture.node),
        separator: SEPARATORS[capture.name as SeparatorName],
      };
    }

    // An empty file has no body to append after; content goes in as-is
    return value.type === CONFIG_FILE
      ? { range: this.#endRangeOf(value), separator: SEPARATORS.append }
      : undefined;
  }

  /** The file itself, as a target; every address is resolved from here, and `""` targets it directly. */
  get #fileTarget(): Target {
    const root = this.#tree.rootNode;
    const range = this.#rangeOf([root])!;
    return {
      kind: "file",
      keys: [],
      value: root,
      update: range,
      delete: range,
    };
  }

  /**
   * The segments of an address like `local.list[0].name` or `local.map["my-key"]`.
   * Malformed addresses aren't rejected: `list[abc]` reads as `list.abc`.
   */
  #parseAddress(address: string): Segment[] {
    // Each segment is one of:  name  |  ["key"]  |  [0]  |  [-1]
    const parts = address.matchAll(
      /(?<name>[^.[\]]+)|\["(?<key>[^"]*)"\]|\[(?<index>-?\d+)\]/g,
    );

    return [...parts].map(({ groups }): Segment => {
      const { name, key, index } = groups!;
      return index !== undefined
        ? { kind: "index", index: Number(index) }
        : { kind: "name", name: (name ?? key)! };
    });
  }

  /**
   * The target `segments` resolve to from `target`. Each match for the next segment is tried in turn
   * until the rest resolves, which is how `local.b` finds whichever `locals` block defines `b`.
   */
  #resolveSegments(target: Target, segments: Segment[]): Target | undefined {
    if (segments.length === 0) return target;

    for (const match of this.#segmentMatches(target.value, segments)) {
      const found = this.#resolveSegments(match.target, match.rest);
      if (found) return found;
    }

    return undefined;
  }

  /**
   * The targets directly within `node` that the first of `segments` selects, in the order to try them.
   * A block can use up more than one segment: its labels, then an index.
   */
  #segmentMatches(node: SyntaxNode, segments: Segment[]): SegmentMatch[] {
    const [segment, ...rest] = segments;
    if (!segment) return [];

    const targets = this.#childTargets(node);

    if (segment.kind === "index") {
      const target = targets
        .filter((t) => t.kind === "element")
        .at(segment.index);
      return target ? [{ target, rest }] : [];
    }

    const named = targets.flatMap((target): SegmentMatch[] => {
      const after = this.#restAfterKeys(target, segment.name, rest);
      return after ? [{ target, rest: after }] : [];
    });
    const attributes = named.filter((m) => m.target.kind !== "block");
    const blockGroups = Map.groupBy(
      named.filter((m) => m.target.kind === "block"),
      (m) => m.target.keys.join(KEY_SEPARATOR),
    );

    return [
      ...attributes,
      ...[...blockGroups.values()].flatMap((group) =>
        this.#blockMatches(group),
      ),
    ];
  }

  /** The segments left once `name` and `rest` spell out `target`'s keys, or `undefined` if they don't. */
  #restAfterKeys(
    target: Target,
    name: string,
    rest: Segment[],
  ): Segment[] | undefined {
    const [first, ...labels] = target.keys;
    const matches =
      first === name &&
      labels.every((label, i) => {
        const next = rest[i];
        return next?.kind === "name" && next.name === label;
      });
    return matches ? rest.slice(labels.length) : undefined;
  }

  /**
   * Matches among `group`, blocks with the same keys.
   * An index picks one; otherwise merged blocks are tried last-first, others use the first.
   */
  #blockMatches(group: SegmentMatch[]): SegmentMatch[] {
    const [first] = group;
    if (!first) return [];

    const [next, ...afterIndex] = first.rest;

    if (next?.kind === "index") {
      const match = group.at(next.index);
      return match ? [{ target: match.target, rest: afterIndex }] : [];
    }

    return this.#blockRuleOf(first.target.value)?.merged
      ? group.toReversed()
      : [first];
  }

  /**
   * Every target directly within `node`, in source order.
   * Searching within a block also matches the block itself; it's skipped.
   */
  #childTargets(node: SyntaxNode): Target[] {
    const seen = new Set<number>();
    const targets: Target[] = [];

    for (const match of targetQuery.matches(node, {
      maxStartDepth: MAX_MATCH_DEPTH,
    })) {
      const value = this.#captures(match, "value")[0]!;
      if (value.id === node.id || seen.has(value.id)) continue;
      seen.add(value.id);

      const kind = targetKind(match);
      const keys = this.#captures(match, "key").map((key) =>
        key.type === "string_lit" ? key.text.slice(1, -1) : key.text,
      );
      const rule = kind === "block" ? this.#blockRuleOf(value) : undefined;

      targets.push({
        kind,
        keys: rule ? [...rule.alias, ...keys.slice(1)] : keys,
        value,
        update: this.#rangeOf(this.#captures(match, "update")),
        delete: this.#rangeOf(this.#captures(match, "delete"))!,
      });
    }

    return targets.sort((a, b) => a.value.startIndex - b.value.startIndex);
  }

  /** The rule for `block` if it's a top-level block listed in `BLOCK_RULES`. */
  #blockRuleOf(block: SyntaxNode): BlockRule | undefined {
    const type = block.child(0)?.text;
    return type !== undefined && block.parent?.parent?.type === CONFIG_FILE
      ? BLOCK_RULES.get(type)
      : undefined;
  }

  /** Every node captured as `@name` in `match`, in source order. */
  #captures(match: QueryMatch, name: string): SyntaxNode[] {
    return match.captures
      .filter((c) => c.name === name)
      .map((c) => c.node)
      .sort((a, b) => a.startIndex - b.startIndex);
  }

  /** An empty range at the end of `node`. */
  #endRangeOf(node: SyntaxNode): Range {
    return {
      startIndex: node.endIndex,
      startPosition: node.endPosition,
      endIndex: node.endIndex,
      endPosition: node.endPosition,
    };
  }

  /**
   * The range from the first of `nodes` to the last (in source order), or `undefined` if there are none.
   * Copies the fields: a node's are getters, so spreading one (`{ ...node }`) loses them.
   */
  #rangeOf(nodes: SyntaxNode[]): Range | undefined {
    const first = nodes[0];
    const last = nodes.at(-1);
    if (!first || !last) return undefined;

    return {
      startIndex: first.startIndex,
      startPosition: first.startPosition,
      endIndex: last.endIndex,
      endPosition: last.endPosition,
    };
  }
}
