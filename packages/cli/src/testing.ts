/** Runs the CLI from source, optionally piping `stdin`, for tests. */
export function tfeditor(args: string[], stdin?: string) {
  const result = Bun.spawnSync(["bun", "src/index.ts", ...args], {
    cwd: `${import.meta.dir}/..`,
    stdin: stdin === undefined ? "ignore" : Buffer.from(stdin),
  });
  return {
    exitCode: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}
