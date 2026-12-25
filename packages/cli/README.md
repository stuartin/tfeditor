<p align="center">
  <img src="../../.static/icon.svg" alt="tfeditor" width="96" height="96">
</p>

<h1 align="center">@tfeditor/cli</h1>

<p align="center">A terraform source code editor</p>

<p align="center">

[![release](https://img.shields.io/github/v/release/stuartin/tfeditor?filter=%40tfeditor%2Fcli%40*&label=%40tfeditor%2Fcli)](https://github.com/stuartin/tfeditor/releases)

</p>

The `tfeditor` command line for [`@tfeditor/core`](../core): edit Terraform by address, keeping its formatting and comments.

## Install

Download the binary for your platform from the [latest `@tfeditor/cli` release](https://github.com/stuartin/tfeditor/releases) and put it on your `PATH`:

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

### Commands

```bash
# update: replace a value
cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'

# append: add to a list, object, block, or the end of the file (--address "")
cat main.tf | tfeditor append --address local --content '  env = "prod"'

# delete: remove an attribute, element or block
cat main.tf | tfeditor delete --address aws_instance.web
```

Content goes in as written: strings need their own quotes (`'"value"'`), and indentation is up to you. See [`@tfeditor/core`](../core#addresses) for the address syntax.

Run `tfeditor --help` or `tfeditor <command> --help` for all options.
