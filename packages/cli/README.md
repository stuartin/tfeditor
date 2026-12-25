<p align="center">
  <img src="https://raw.githubusercontent.com/stuartin/tfeditor/main/.static/icon.svg" alt="tfeditor" width="96" height="96">
</p>

<h1 align="center">@tfeditor/cli</h1>

<p align="center">A terraform source code editor</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tfeditor/cli"><img alt="npm" src="https://img.shields.io/npm/v/@tfeditor/cli?label=%40tfeditor%2Fcli"></a>
  <a href="https://github.com/stuartin/tfeditor/releases"><img alt="binaries" src="https://img.shields.io/github/v/release/stuartin/tfeditor?filter=%40tfeditor%2Fcli%40*&amp;label=binaries"></a>
</p>

The `tfeditor` command line for [`@tfeditor/core`](https://github.com/stuartin/tfeditor/tree/main/packages/core): edit terraform by address, keeping its formatting and comments.

## Install

Run it with npm or Bun, no install needed:

```bash
npx @tfeditor/cli --help
bun x @tfeditor/cli --help
```

Or install it globally to get the `tfeditor` command:

```bash
npm install -g @tfeditor/cli
bun add -g @tfeditor/cli
```

### Standalone binary

To run without Node or Bun, download the binary for your platform from the [latest `@tfeditor/cli` release](https://github.com/stuartin/tfeditor/releases) and put it on your `PATH`:

| Platform            | File                       |
| ------------------- | -------------------------- |
| Linux x64           | `tfeditor-linux-x64`       |
| Linux arm64         | `tfeditor-linux-arm64`     |
| macOS Apple Silicon | `tfeditor-darwin-arm64`    |
| Windows x64         | `tfeditor-windows-x64.exe` |

`SHA256SUMS` in the release lists each file's checksum.

## Usage

Each command prints the edited terraform to stdout. It reads the terraform to edit in one of two ways:

```bash
# piped to stdin (preferred)
cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'

# as a string with --source
tfeditor update --source "$(cat main.tf)" --address local.region --content '"eu-west-1"'
```

On Windows, `npx` cuts any multi-line argument (`--source` or `--content`) off at its first line. Pipe the file instead of using `--source`, and put multi-line content in a file with `--content-file`.

An address that isn't found leaves the terraform unchanged, and the command still exits 0.

## Commands

| Command  | Description                                                                              |
| -------- | ---------------------------------------------------------------------------------------- |
| `update` | Replaces the value at an address; for a block, the text between its braces               |
| `append` | Adds to the end of the list, object or block at an address, or the file (`--address ""`) |
| `delete` | Removes the attribute, element or block at an address                                    |

Content goes in as written: strings need their own quotes (`'"value"'`), and indentation is up to you. For multi-line content, put it in a file and pass `--content-file block.tf` instead of `--content`. Addresses follow terraform's references; see [`@tfeditor/core`](https://github.com/stuartin/tfeditor/tree/main/packages/core#addresses) for the syntax.

The examples below edit this `main.tf`:

```hcl
locals {
  region = "us-east-1"
  zones  = ["a", "b"]
}
```

### Update

```bash
cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'
```

```diff
 locals {
-  region = "us-east-1"
+  region = "eu-west-1"
   zones  = ["a", "b"]
 }
```

### Append

The separator (comma or newline) is added for you.

```bash
cat main.tf | tfeditor append --address local.zones --content '"c"'
```

```diff
 locals {
   region = "us-east-1"
-  zones  = ["a", "b"]
+  zones  = ["a", "b", "c"]
 }
```

### Delete

Surrounding whitespace is kept.

```bash
cat main.tf | tfeditor delete --address 'local.zones[1]'
```

```diff
 locals {
   region = "us-east-1"
-  zones  = ["a", "b"]
+  zones  = ["a", ]
 }
```

Run `tfeditor --help` or `tfeditor <command> --help` for all options and more examples.

## Development

```bash
bun install
bun test
bun run build:npm          # dist/index.js, the npm package
bun run build linux-x64    # one standalone binary; no target builds them all
```
