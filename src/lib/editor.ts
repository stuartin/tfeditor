import Parser, { type Point, type SyntaxNode, type Tree } from 'tree-sitter';
import treeSitterHCL from "@tree-sitter-grammars/tree-sitter-hcl";
import type { TFQueryOperation } from '../types';
import example_tf from "../tests/__fixtures__/example.tf" with { type: "text" };
import language_tf from "../tests/__fixtures__/language.tf" with { type: "text" };

export class TFEditor {

    static parser = new Parser();
    static { TFEditor.parser.setLanguage(treeSitterHCL) }

    #source: string;
    #tree: Tree;
    #queries = {
        local: new Parser.Query(TFEditor.parser.getLanguage(), `
            (block
                (identifier) @type
                (body) @body
                (#eq? @type "locals")
            )
        `),

        property: (name: string) => new Parser.Query(TFEditor.parser.getLanguage(), `
            (attribute
                (identifier) @key
                (expression) @value
                (#eq? @key "${name}")
            )

            (object_elem
                key: (expression
                    (variable_expr
                        (identifier) @key
                    )
                )
                val: (expression) @value
                (#eq? @key "${name}")
            )
        `),

        tuple: (index: number) => new Parser.Query(TFEditor.parser.getLanguage(), `
            (tuple
                (expression) @element
            )
        `),
    };

    constructor(initialSource: string) {
        this.#source = initialSource;
        this.#tree = TFEditor.parser.parse(this.#source);
    }

    private get rootNode(): SyntaxNode {
        return this.#tree.rootNode;
    }

    get source(): string {
        return this.#source;
    }

    private pathToQueryOps(path: string): TFQueryOperation[] {
        const operations: TFQueryOperation[] = [];

        if (path.startsWith("local.")) {
            operations.push({ type: "local" });
            path = path.slice(6);
        }

        const segments = path.match(/[^.[\]]+|\[\d+\]/g) ?? [];

        for (const segment of segments) {
            if (segment.startsWith("[")) {
                operations.push({
                    type: "tuple",
                    index: Number(segment.slice(1, -1)),
                });
            } else {
                operations.push({
                    type: "property",
                    name: segment,
                });
            }
        }

        return operations;
    }

    private query(query: string): Parser.SyntaxNode | undefined {
        const operations = this.pathToQueryOps(query);

        let current = this.rootNode;

        for (const operation of operations) {
            switch (operation.type) {
                case "local": {
                    const match = this.#queries.local.matches(current)[0];
                    if (!match) return undefined;

                    current = match.captures.find(c => c.name === "body")!.node;
                    break;
                }

                case "property": {
                    const query = this.#queries.property(operation.name);
                    const match = query.matches(current)[0];
                    if (!match) return undefined;

                    current = match.captures.find(c => c.name === "value")!.node;
                    break;
                }

                case "tuple": {
                    const matches = this.#queries.tuple(operation.index).matches(current);
                    if (!matches[operation.index]) return undefined;

                    current = matches[operation.index]!.captures.find(c => c.name === "element")!.node;
                    break;
                }
            }
        }

        return current;
    }

    private computeReplacementNodeEndPosition(start: Point, newText: string): Point {
        const lines = newText.split('\n');
        if (lines.length === 1) {
            return {
                row: start.row,
                column: start.column + lines[0]!.length,
            };
        }
        return {
            row: start.row + lines.length - 1,
            column: lines[lines.length - 1]!.length,
        };
    }

    private replaceNodeText(node: SyntaxNode, newText: string): void {
        const startIndex = node.startIndex;
        const oldEndIndex = node.endIndex;
        const startPosition = node.startPosition;
        const oldEndPosition = node.endPosition;

        const newEndIndex = startIndex + newText.length;
        const newEndPosition = this.computeReplacementNodeEndPosition(startPosition, newText);

        // 1. Update the source string directly using UTF-16 indices
        this.#source =
            this.#source.slice(0, startIndex) +
            newText +
            this.#source.slice(oldEndIndex);

        // 2. Shift coordinates & mark dirty range on the existing tree
        this.#tree.edit({
            startIndex,
            oldEndIndex,
            newEndIndex,
            startPosition,
            oldEndPosition,
            newEndPosition,
        });

        // 3. Incrementally re-parse
        this.#tree = TFEditor.parser.parse(this.#source, this.#tree);
    }

    update(query: string, content: string): TFEditor {
        const node = this.query(query);
        if (node) this.replaceNodeText(node, content);
        return this;
    }

    delete(query: string): TFEditor {
        const node = this.query(query);
        if (node && node.parent) this.replaceNodeText(node.parent, "");
        return this;
    }
}

// --- Example Usage: Query -> Edit -> Repeat ---
console.log(example_tf)

const editor = new TFEditor(example_tf)
    .update("local.list[0].name", "{ \n          key = \"value\" \n      }")
    .update("local.list[0].name.key", "NEW_VALUE")
    .delete("local.list")

console.log(editor.source)
