import type { Point, Range } from "tree-sitter";
import { TFDocument } from "./document";

/**
 * Edits a Terraform file by address, keeping its formatting.
 * Edit methods return `this`, and are a no-op if the address isn't found.
 * Content is inserted as-is: strings need their own quotes (`'"value"'`), and indentation is up to the caller.
 */
export class TFEditor {
  #source: string;
  #document: TFDocument;

  constructor(source: string) {
    this.#source = source;
    this.#document = new TFDocument(source);
  }

  /** The current source, including all edits made so far. */
  get source(): string {
    return this.#source;
  }

  /** Replaces the value at `address` with `content`; for a block, the text between its braces. */
  update(address: string, content: string): this {
    return this.#apply(this.#document.resolve(address)?.update, content);
  }

  /**
   * Removes the target at `address`, including its trailing comma.
   * Surrounding whitespace stays, and deleting the last list element keeps the comma before it (`[a, ]`).
   */
  delete(address: string): this {
    return this.#apply(this.#document.resolve(address)?.delete, "");
  }

  /**
   * Appends `content` to the list, object, block or file (`""`) at `address`, adding the separator.
   * `local` appends to the last `locals` block; add one first with `append("", "locals { ... }")`.
   */
  append(address: string, content: string): this {
    const target = this.#document.resolve(address);
    const point = target && this.#document.findAppendPoint(target);
    return point
      ? this.#apply(point.range, point.separator(content) + content)
      : this;
  }

  /** Replaces `range` with `content` and re-parses incrementally. */
  #apply(range: Range | undefined, content: string): this {
    if (!range) return this;
    const { startIndex, startPosition, endIndex, endPosition } = range;

    // Indices are UTF-16, matching JS strings
    this.#source =
      this.#source.slice(0, startIndex) +
      content +
      this.#source.slice(endIndex);

    this.#document.reparse(this.#source, {
      startIndex,
      startPosition,
      oldEndIndex: endIndex,
      oldEndPosition: endPosition,
      newEndIndex: startIndex + content.length,
      newEndPosition: this.#endPositionAfter(startPosition, content),
    });
    return this;
  }

  /** The row/column where `content` ends once inserted at `start`. */
  #endPositionAfter(start: Point, content: string): Point {
    const lines = content.split("\n");
    const last = lines.at(-1)!;
    return lines.length === 1
      ? { row: start.row, column: start.column + last.length }
      : { row: start.row + lines.length - 1, column: last.length };
  }
}
