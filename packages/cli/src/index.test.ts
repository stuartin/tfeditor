import { expect, test } from "bun:test";

const tf = `locals {
  region = "us-east-1"
}
`;
const updated = tf.replace('"us-east-1"', '"eu-west-1"');

function run(args: string[], stdin?: string) {
  return Bun.spawnSync(["bun", "src/index.ts", ...args], {
    cwd: `${import.meta.dir}/..`,
    stdin: stdin === undefined ? "ignore" : Buffer.from(stdin),
  });
}

test("update reads --source and prints the edited Terraform", () => {
  const result = run(["update", "--address", "local.region", "--content", '"eu-west-1"', "--source", tf]);
  expect(result.exitCode).toBe(0);
  expect(result.stdout.toString()).toBe(updated);
});

test("update reads piped stdin", () => {
  const result = run(["update", "-a", "local.region", "-c", '"eu-west-1"'], tf);
  expect(result.exitCode).toBe(0);
  expect(result.stdout.toString()).toBe(updated);
});

test("update fails without --content", () => {
  const result = run(["update", "--address", "local.region"], tf);
  expect(result.exitCode).not.toBe(0);
});

test("update with no arguments prints its help", () => {
  const result = run(["update"]);
  expect(result.exitCode).toBe(0);
  expect(result.stdout.toString()).toContain("Usage: tfeditor update [options]");
});
