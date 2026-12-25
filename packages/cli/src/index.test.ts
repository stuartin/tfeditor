import { describe, expect, test } from "bun:test";
import pkg from "../package.json" with { type: "json" };

function tfeditor(...args: string[]) {
  const result = Bun.spawnSync(["bun", "src/index.ts", ...args], {
    cwd: `${import.meta.dir}/..`,
    stdin: "ignore",
  });
  return { exitCode: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

describe("tfeditor", () => {
  test("with no arguments, prints help listing the commands", () => {
    const { exitCode, stderr } = tfeditor();
    expect(exitCode).toBe(1); // Commander's default for a bare program
    expect(stderr).toContain("Usage: tfeditor [options] [command]");
    expect(stderr).toContain("--source <terraform>");
    expect(stderr).toContain("update [options]");
  });

  test("--version prints the package version", () => {
    const { exitCode, stdout } = tfeditor("--version");
    expect(exitCode).toBe(0);
    expect(stdout.trim()).toBe(pkg.version);
  });
});
