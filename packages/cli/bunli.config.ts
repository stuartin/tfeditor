import { defineConfig, type BunliConfigInput } from "@bunli/core";
import pkg from "./package.json" with { type: "json" };

// Exported unparsed so src/index.ts can hand it to createCLI(), whose
// parameter type accepts the input shape but not defineConfig()'s output.
export const config = {
  name: "tfeditor",
  version: pkg.version, // bumped by changesets
  description: "Edit Terraform files by address",
  commands: {
    entry: "./src/index.ts",
    directory: "./src/commands",
  }
} satisfies BunliConfigInput;

export default defineConfig(config);
