import { defineConfig, type BunliConfigInput } from "@bunli/core";

// Exported unparsed so src/index.ts can hand it to createCLI(), whose
// parameter type accepts the input shape but not defineConfig()'s output.
export const config = {
  name: "tfeditor",
  version: "0.0.0",
  description: "Edit Terraform files by address",
  commands: {
    entry: "./src/index.ts",
    directory: "./src/commands",
  }
} satisfies BunliConfigInput;

export default defineConfig(config);
