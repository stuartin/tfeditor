import { describe, expect, test } from "bun:test";

// Editing behaviour is covered by @tfeditor/core's tests; these check the CLI wiring.

const tf = `locals {
  region = "us-east-1"
}
`;
const updated = tf.replace('"us-east-1"', '"eu-west-1"');

function tfeditor(args: string[], stdin?: string) {
  const result = Bun.spawnSync(["bun", "src/index.ts", ...args], {
    cwd: `${import.meta.dir}/../..`,
    stdin: stdin === undefined ? "ignore" : Buffer.from(stdin),
  });
  return { exitCode: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

describe("tfeditor update", () => {
  test("with no arguments, prints its help", () => {
    const { exitCode, stderr } = tfeditor(["update"]);
    expect(exitCode).toBe(1); // same as a bare `tfeditor`
    expect(stderr).toContain("Usage: tfeditor update [options]");
  });

  test("edits --source and prints the result", () => {
    const { exitCode, stdout } = tfeditor(["update", "--address", "local.region", "--content", '"eu-west-1"', "--source", tf]);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(updated);
  });

  test("edits piped stdin and prints the result", () => {
    const { exitCode, stdout } = tfeditor(["update", "-a", "local.region", "-c", '"eu-west-1"'], tf);
    expect(exitCode).toBe(0);
    expect(stdout).toBe(updated);
  });

  test("fails when --content is missing", () => {
    const { exitCode, stderr } = tfeditor(["update", "--address", "local.region"], tf);
    expect(exitCode).toBe(1);
    expect(stderr).toContain("required option '-c, --content <content>' not specified");
  });
});
