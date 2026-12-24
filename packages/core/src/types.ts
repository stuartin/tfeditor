import type { Range, SyntaxNode } from "tree-sitter";

/*
 * How an edit flows through these types:
 *
 *   "local.list[0]"  ──TFDocument.resolve()──────────▶ Target
 *   Target           ──TFDocument.findAppendPoint()──▶ AppendPoint   (append only)
 *   range + content  ──TFEditor────────────────────▶ new source, and the tree re-parsed
 *
 * The range is the target's `update` or `delete`, or the append point's `range`.
 */

/**
 * What a target is, which decides how an address segment selects it:
 *   file      - the file itself; where every address starts, never selected by a segment
 *   attribute - `name = value` in a body, or `key = value` / `"key" = value` in an object; selected by name
 *   element   - one item of a list; selected by index (`[0]`)
 *   block     - `type "label" ... { }`; selected by type then labels, then optionally an index among repeats
 */
export type TargetKind = "file" | "attribute" | "element" | "block";

/**
 * Something an address can point to. `kind` and `keys` match it against an address, `value` is where
 * the address continues, and `update` and `delete` are where edits to it go.
 *
 * Only valid until the next edit: `value` is a tree node, and the ranges shift.
 */
export type Target = {
  kind: TargetKind;
  /**
   * The names an address spells out to select it, as written in the address: labels lose their quotes,
   * and top-level block types are renamed (see `BLOCK_RULES` in document.ts). Empty for elements and the file.
   *   foo = 1               → ["foo"]
   *   { "my-key" = 1 }      → ["my-key"]
   *   dynamic "setting" { } → ["dynamic", "setting"]
   */
  keys: string[];
  /** Where the next segment searches, and `append()` appends: the expression, the whole block, or `config_file`. */
  value: SyntaxNode;
  /** What `update()` replaces: the expression, a block's body, or the whole file. `undefined` for an empty block (`{}`). */
  update: Range | undefined;
  /** What `delete()` removes: the whole target plus its trailing comma, or the whole file. */
  delete: Range;
};

/** Where content is appended inside a target: an empty `range`, and the `separator` to put before the content. */
export type AppendPoint = {
  range: Range;
  separator: (content: string) => string;
};
