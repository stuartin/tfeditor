import { describe, expect, test } from "bun:test";
import { TFEditor } from "@tfeditor/core";
import { tfeditor } from "../testing";

// Editing behaviour is covered by @tfeditor/core's tests; these check the CLI wiring.

const tf = `locals {
  region = "us-east-1"
}
`;

describe("tfeditor append", () => {
  test("with no arguments, prints its help", () => {
    const { exitCode, stderr } = tfeditor(["append"]);
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Usage: tfeditor append [options]");
  });

  test("appends to --source and prints the result", () => {
    const { exitCode, stdout } = tfeditor(["append", "--address", "local", "--content", 'env = "prod"', "--source", tf]);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(new TFEditor(tf).append("local", 'env = "prod"').source);
  });

  test('appends to the end of piped stdin with --address ""', () => {
    const { exitCode, stdout } = tfeditor(["append", "-a", "", "-c", 'output "region" {}'], tf);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(new TFEditor(tf).append("", 'output "region" {}').source);
  });

  test("fails when --content is missing", () => {
    const { exitCode, stderr } = tfeditor(["append", "--address", "local"], tf);
    expect(exitCode).toBe(1);
    expect(stderr).toContain("required option '-c, --content <content>' not specified");
  });
});
