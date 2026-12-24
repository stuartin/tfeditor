# tfeditor

Bun monorepo, managed with [Turborepo](https://turborepo.com).

## Packages

| Package                           | Description                                                      |
| --------------------------------- | ---------------------------------------------------------------- |
| [`@tfeditor/core`](packages/core) | Edit Terraform files by address, keeping formatting and comments |
| [`@tfeditor/cli`](packages/cli)   | `tfeditor` command line, built with [Bunli](https://bunli.dev)   |

## Development

```bash
bun install
bun run build      # turbo run build
bun run test       # turbo run test
bun run typecheck  # turbo run typecheck
```
