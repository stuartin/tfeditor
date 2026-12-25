<p align="center">
  <img src=".static/icon.svg" alt="tfeditor" width="96" height="96">
</p>

<h1 align="center">tfeditor</h1>

<p align="center">A terraform source code editor</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tfeditor/core"><img alt="npm" src="https://img.shields.io/npm/v/@tfeditor/core?label=%40tfeditor%2Fcore"></a>
  <a href="https://www.npmjs.com/package/@tfeditor/cli"><img alt="npm" src="https://img.shields.io/npm/v/@tfeditor/cli?label=%40tfeditor%2Fcli"></a>
  <a href="https://github.com/stuartin/tfeditor/releases"><img alt="binaries" src="https://img.shields.io/github/v/release/stuartin/tfeditor?filter=%40tfeditor%2Fcli%40*&amp;label=binaries"></a>
</p>

Bun monorepo, managed with [Turborepo](https://turborepo.com).

## Packages

| Package                           | Description                                                             |
| --------------------------------- | ----------------------------------------------------------------------- |
| [`@tfeditor/core`](packages/core) | Edits terraform files by address, keeping their formatting and comments |
| [`@tfeditor/cli`](packages/cli)   | The `tfeditor` command line for `@tfeditor/core`                        |

## Development

```bash
bun install
bun run build      # turbo run build
bun run test       # turbo run test
bun run typecheck  # turbo run typecheck
```
