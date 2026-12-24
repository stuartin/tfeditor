import { defineConfig } from "@bunli/core";

export default defineConfig({
  name: "tf-editor",
  version: "0.0.0",
  description: "Edit Terraform files by address",
  commands: {
    entry: "./src/index.ts",
    directory: "./src/commands",
  }
});
