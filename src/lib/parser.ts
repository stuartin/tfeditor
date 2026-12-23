import Parser from "tree-sitter";
import treeSitterHCL from "@tree-sitter-grammars/tree-sitter-hcl";
import type { HclEdit } from "../types";

const parser = new Parser();
parser.setLanguage(treeSitterHCL);


export function toCST(source: string) {
    const tree = parser.parse(source);
    return tree;
};

export function applyEdits(source: string, edits: HclEdit[]) {
    let buffer = Buffer.from(source, 'utf8');

    // Sort in descending order so earlier byte offsets don't shift
    const sortedEdits = [...edits].sort((a, b) => b.startByte - a.startByte);

    for (const edit of sortedEdits) {
        const before = buffer.subarray(0, edit.startByte);
        const replacement = Buffer.from(edit.replacement, 'utf8');
        const after = buffer.subarray(edit.endByte);

        buffer = Buffer.concat([before, replacement, after]);
    }

    return buffer.toString('utf8');
}