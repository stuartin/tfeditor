import { describe, expect, test } from "bun:test";
import { TFEditor } from "@tfeditor/core";
import { tfeditor } from "../testing";

// Editing behaviour is covered by @tfeditor/core's tests; these check the CLI wiring.

const tf = `locals {
  region = "us-east-1"
  env    = "prod"
}
`;

describe("tfeditor delete", () => {
  test("with no arguments, prints its help", () => {
    const { exitCode, stderr } = tfeditor(["delete"]);
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Usage: tfeditor delete [options]");
  });

  test("deletes from --source and prints the result", () => {
    const { exitCode, stdout } = tfeditor(["delete", "--address", "local.region", "--source", tf]);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(new TFEditor(tf).delete("local.region").source);
  });

  test("deletes from piped stdin and prints the result", () => {
    const { exitCode, stdout } = tfeditor(["delete", "-a", "local.env"], tf);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(new TFEditor(tf).delete("local.env").source);
  });
});
