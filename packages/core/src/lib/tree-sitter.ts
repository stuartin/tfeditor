import { createRequire } from "node:module";
import Parser from "tree-sitter";

// @tree-sitter-grammars/tree-sitter-hcl@1.2.0's Bun code path requires
// `prebuilds/<platform>/tree-sitter-hcl.node`, but the package ships its addons
// as `@tree-sitter-grammars+tree-sitter-hcl.node`, so importing it under Bun
// fails. Load the addon directly with the real filename instead. The template
// literal keeps it statically analyzable, so `bun build --compile` embeds it.
// Under Node, the package's own entry (node-gyp-build) finds the file fine.
function loadHCL() {
    if (typeof process.versions.bun !== "string") {
        return createRequire(import.meta.url)("@tree-sitter-grammars/tree-sitter-hcl");
    }
    const binding = require(`@tree-sitter-grammars/tree-sitter-hcl/prebuilds/${process.platform}-${process.arch}/@tree-sitter-grammars+tree-sitter-hcl.node`);
    binding.nodeTypeInfo = require("@tree-sitter-grammars/tree-sitter-hcl/src/node-types.json");
    return binding;
}

const treeSitterHCL = loadHCL();

/** The shared HCL parser. Parsing is synchronous, so one instance serves every editor. */
export const treeSitter = new Parser();
treeSitter.setLanguage(treeSitterHCL);
