import pkg from "../package.json" with { type: "json" };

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

// Only Windows executables can carry an icon and file details. macOS and
// Linux CLI binaries have nowhere to store one. Regenerate the .ico with
// `bun run icon` after changing .static/icon.svg.
const windows = {
    icon: `${import.meta.dir}/../assets/tfeditor.ico`,
    title: "tfeditor",
    description: "Edit Terraform files by address",
    version: pkg.version,
};

await Promise.all(targets.map((target) =>
    Bun.build({
        entrypoints: ["./src/index.ts"],
        compile: {
            target: `bun-${target}`,
            outfile: `dist/tfeditor-${target}`,
            trim: true,
            ...(target.startsWith("windows") && { windows }),
        }
    })
));
