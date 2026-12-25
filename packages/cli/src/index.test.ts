import { describe, expect, test } from "bun:test";
import pkg from "../package.json" with { type: "json" };
import { tfeditor } from "./testing";

describe("tfeditor", () => {
  test("with no arguments, prints help listing the commands", () => {
    const { exitCode, stderr } = tfeditor([]);
    expect(exitCode).toBe(1); // Commander's default for a bare program
    expect(stderr).toContain("Usage: tfeditor [options] [command]");
    expect(stderr).toContain("--source <terraform>");
    expect(stderr).toContain("update [options]");
  });

  test("--version prints the package version", () => {
    const { exitCode, stdout } = tfeditor(["--version"]);
    expect(exitCode).toBe(0);
    expect(stdout.trim()).toBe(pkg.version);
  });
});
