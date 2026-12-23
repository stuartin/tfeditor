import Parser from "tree-sitter";
import treeSitterHCL from "@tree-sitter-grammars/tree-sitter-hcl";

/** The shared HCL parser. Parsing is synchronous, so one instance serves every editor. */
export const treeSitter = new Parser();
treeSitter.setLanguage(treeSitterHCL);
