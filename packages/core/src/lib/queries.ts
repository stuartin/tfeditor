import Parser from "tree-sitter";
import type { TargetKind } from "../types";
import { treeSitter } from "./tree-sitter";

/** The grammar's root node type: the whole file. */
export const CONFIG_FILE = "config_file";

/**
 * How deep below the searched node a match may start. `matches()` searches every descendant, so without
 * a limit `local.a.name` could also match a `name` nested deeper inside `a`.
 *
 *   Searching in   Direct match                                   Depth
 *   root / block   config_file|block → body → attribute / block   2
 *   a value        expression → collection_value → object/tuple   2
 *
 * Nested matches always start deeper (4 or more). If a new pattern starts deeper than 2,
 * this needs to become per-pattern.
 */
export const MAX_MATCH_DEPTH = 2;

/**
 * Matches every kind of target an address segment can select. The captures become an `Target`'s fields:
 *   @key    - its `keys` (none for list elements)
 *   @value  - its `value`
 *   @update - its `update` range
 *   @delete - its `delete` range, from the first to the last @delete node
 * Each pattern sets its `kind` with `#set!`, read back with `targetKind()`.
 */
export const targetQuery = new Parser.Query(
  treeSitter.getLanguage(),
  `
    ; attribute:  name = value
    (attribute
        (identifier) @key
        (expression) @value @update
        (#set! kind "attribute")
    ) @delete

    ; object entry:  name = value  or  "name" = value
    (object
        (object_elem
            key: (expression [
                (variable_expr (identifier) @key)
                (literal_value (string_lit) @key)
            ])
            val: (expression) @value @update
        ) @delete
        .
        ","? @delete
        (#set! kind "attribute")
    )

    ; list element
    (tuple
        (expression) @value @update @delete
        .
        ","? @delete
        (#set! kind "element")
    )

    ; block:  type "label" ... { body }
    (block
        (identifier) @key
        [(identifier) (string_lit)]* @key
        .
        (block_start)
        (body)? @update
        (#set! kind "block")
    ) @value @delete
`,
);

/**
 * The `kind` a `targetQuery` match's pattern sets with `#set!`.
 * tree-sitter returns these as `setProperties`; its typings just don't declare it.
 */
export function targetKind(match: Parser.QueryMatch): TargetKind {
  const { setProperties } = match as Parser.QueryMatch & {
    setProperties?: Record<string, string | null>;
  };
  const kind = setProperties?.kind;
  if (!kind)
    throw new Error(
      `targetQuery pattern ${match.pattern} has no (#set! kind ...)`,
    );
  return kind as TargetKind;
}

/**
 * Finds where `append()` appends inside a target's value. The capture name picks the separator from `SEPARATORS`.
 *
 * Several patterns can match the same container; the capture that ends last wins.
 * The `.` anchor skips anonymous nodes, so a last element with a trailing comma also matches
 * `@append.comma`, but its comma (`@append`) always ends later.
 */
export const appendQuery = new Parser.Query(
  treeSitter.getLanguage(),
  `
    (tuple (tuple_start) @append)
    (tuple (expression) @append.comma . (tuple_end))
    (tuple "," @append . (tuple_end))

    (object (object_start) @append)
    (object (object_elem) @append.comma_or_newline . (object_end))
    (object "," @append . (object_end))

    (body (_) @append.newline .)
    (block (block_start) @append . (block_end))
`,
);

const comma = (content: string) => (/^\s/.test(content) ? "," : ", ");

/** The separator to put before `content`, by `appendQuery` capture name. */
export const SEPARATORS = {
  /** After an opening bracket, a trailing comma, or the `{` of an empty block. */
  append: () => "",
  /** After the last list element. */
  "append.comma": comma,
  /** After the last object entry; objects accept either separator, so content starting with a newline gets none. */
  "append.comma_or_newline": (content) =>
    content.startsWith("\n") ? "" : comma(content),
  /** After the last attribute or block in a body. */
  "append.newline": (content) => (content.startsWith("\n") ? "" : "\n"),
} satisfies Record<string, (content: string) => string>;

/** An `appendQuery` capture name. */
export type SeparatorName = keyof typeof SEPARATORS;
