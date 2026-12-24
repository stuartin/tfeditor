const platforms = ["linux-x64", "linux-arm64", "darwin-arm64", "windows-x64"] as const;

await Promise.all(platforms.map((target) =>
    Bun.build({
        entrypoints: ["./src/index.ts"],
        compile: {
            target: `bun-${target}`,
            outfile: `dist/tfeditor-${target}`,
            trim: true
        }
    })
));