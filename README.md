# tf-editor

Bun monorepo, managed with [Turborepo](https://turborepo.com).

## Packages

| Package                            | Description                                                     |
| ---------------------------------- | --------------------------------------------------------------- |
| [`@tf-editor/core`](packages/core) | Edit Terraform files by address, keeping formatting and comments |
| [`@tf-editor/cli`](packages/cli)   | `tf-editor` command line, built with [Bunli](https://bunli.dev)  |

## Development

```bash
bun install
bun run build      # turbo run build
bun run test       # turbo run test
bun run typecheck  # turbo run typecheck
```
