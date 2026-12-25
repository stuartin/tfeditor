<p align="center">
  <img src="https://raw.githubusercontent.com/stuartin/tfeditor/main/.static/icon.svg" alt="tfeditor" width="96" height="96">
</p>

<h1 align="center">@tfeditor/cli</h1>

<p align="center">A terraform source code editor</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tfeditor/cli"><img alt="npm" src="https://img.shields.io/npm/v/@tfeditor/cli?label=%40tfeditor%2Fcli"></a>
  <a href="https://github.com/stuartin/tfeditor/releases"><img alt="release" src="https://img.shields.io/github/v/release/stuartin/tfeditor?filter=%40tfeditor%2Fcli%40*&amp;label=binaries"></a>
</p>

The `tfeditor` command line for [`@tfeditor/core`](https://github.com/stuartin/tfeditor/tree/main/packages/core): edit Terraform by address, keeping its formatting and comments.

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

Each command prints the edited Terraform to stdout. It reads the Terraform to edit in one of two ways:

```bash
# piped to stdin (preferred)
cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'

# as a string with --source
tfeditor update --source "$(cat main.tf)" --address local.region --content '"eu-west-1"'
```

On Windows, `npx` cuts a multi-line `--source` value off at its first line; pipe the file instead.

### Commands

```bash
# update: replace a value
cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'

# append: add to a list, object, block, or the end of the file (--address "")
cat main.tf | tfeditor append --address local --content '  env = "prod"'

# delete: remove an attribute, element or block
cat main.tf | tfeditor delete --address aws_instance.web
```

Content goes in as written: strings need their own quotes (`'"value"'`), and indentation is up to you. See [`@tfeditor/core`](https://github.com/stuartin/tfeditor/tree/main/packages/core#addresses) for the address syntax.

Run `tfeditor --help` or `tfeditor <command> --help` for all options.
