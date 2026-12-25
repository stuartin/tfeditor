const platforms = ["linux-x64", "linux-arm64", "darwin-arm64", "windows-x64"] as const;
type Platform = (typeof platforms)[number];

// `bun run build <target>` builds one target. Native deps (tree-sitter) are
// only installed for the host, so CI builds each target on a matching runner.
// With no argument, every target is built.
const requested = process.argv.slice(2);
const unknown = requested.filter((t) => !platforms.includes(t as Platform));
if (unknown.length) {
    console.error(`Unknown target(s): ${unknown.join(", ")}. Expected: ${platforms.join(", ")}`);
    process.exit(1);
}
const targets = requested.length ? (requested as Platform[]) : platforms;

await Promise.all(targets.map((target) =>
    Bun.build({
        entrypoints: ["./src/index.ts"],
        compile: {
            target: `bun-${target}`,
            outfile: `dist/tfeditor-${target}`,
            trim: true
        }
    })
));
