import { expect, test } from "bun:test";

test("hello greets by name", () => {
  const result = Bun.spawnSync(["bun", "src/index.ts", "hello", "-n", "Terraform"], {
    cwd: `${import.meta.dir}/..`,
  });

  expect(result.exitCode).toBe(0);
  expect(result.stdout.toString().trim()).toBe("Hello, Terraform!");
});
