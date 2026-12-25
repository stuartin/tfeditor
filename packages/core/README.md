<p align="center">
  <img src="https://raw.githubusercontent.com/stuartin/tfeditor/main/.static/icon.svg" alt="tfeditor" width="96" height="96">
</p>

<h1 align="center">@tfeditor/core</h1>

<p align="center">A terraform source code editor</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tfeditor/core"><img alt="npm" src="https://img.shields.io/npm/v/@tfeditor/core?label=%40tfeditor%2Fcore"></a>
  <a href="https://www.npmjs.com/package/@tfeditor/core"><img alt="npm downloads" src="https://img.shields.io/npm/dm/@tfeditor/core"></a>
</p>

Edits Terraform files by address, keeping their formatting and comments.

## Install

```bash
bun add @tfeditor/core
```

## Usage

```ts
import { TFEditor } from "@tfeditor/core";

const file = Bun.file("main.tf");
const original = await file.text();

const updated = new TFEditor(original).update(
  "local.region",
  '"eu-west-1"',
).source;
```

`TFEditor` has three methods, each taking an address. They chain, and do nothing if the address isn't found.

| Method                     | Does                                                            |
| -------------------------- | --------------------------------------------------------------- |
| `update(address, content)` | Replaces the value; for a block, the text between its braces    |
| `append(address, content)` | Adds to the end of a list, object, block, or the file (`""`)    |
| `delete(address)`          | Removes the attribute, element or block, and its trailing comma |

Content goes in as written: strings need their own quotes (`'"value"'`), and indentation is up to you.

### Addresses

Addresses follow Terraform's references:

| Address                                | Selects                                         |
| -------------------------------------- | ----------------------------------------------- |
| `local.name`                           | `name` in any `locals` block                    |
| `var.env`                              | `variable "env"`                                |
| `aws_instance.web`                     | `resource "aws_instance" "web"`                 |
| `module.vpc`, `data.aws_ami.ubuntu`    | `module "vpc"`, `data "aws_ami" "ubuntu"`       |
| `local.list[0]`                        | the first list element                          |
| `local.map["my-key"]`                  | an object key that isn't a plain name           |
| `aws_instance.web.ebs_block_device[1]` | the second of several blocks with the same type |
| `""`                                   | the whole file                                  |

Addresses select source, not resource instances, so they differ from Terraform here:

| Address                                               | Selects                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------ |
| `aws_instance.web.dynamic.ebs_block_device`           | `dynamic "ebs_block_device"`; `ebs_block_device` won't match |
| `aws_instance.web.dynamic.ebs_block_device.for_each`  | what the dynamic block iterates                              |
| `aws_instance.web.dynamic.ebs_block_device.content.x` | `x` in the template for every generated block                |
| `aws_instance.web.count`, `aws_instance.web.for_each` | the `count` / `for_each` expression                          |
| `aws_instance.web[1]`, `aws_instance.web["a"]`        | nothing: there's one `web` block, whatever its instances     |

## Examples

### Update

```ts
new TFEditor(source)
  .update("local.region", '"eu-west-1"')
  .update("local.tags.team", '"platform"')
  .update("local.zones[1]", '"c"');
```

```diff
 locals {
-  region = "us-east-1"
-  tags   = { team = "infra" }
-  zones  = ["a", "b"]
+  region = "eu-west-1"
+  tags   = { team = "platform" }
+  zones  = ["a", "c"]
 }
```

### Append

The separator (comma or newline) is added for you.

```ts
new TFEditor(source)
  .append("local.zones", '"c"')
  .append("local.tags", 'owner = "me"')
  .append("local", "  debug  = false");
```

```diff
 locals {
   region = "us-east-1"
-  tags   = { team = "infra" }
-  zones  = ["a", "b"]
+  tags   = { team = "infra", owner = "me" }
+  zones  = ["a", "b", "c"]
+  debug  = false
 }
```

### Blocks

```ts
new TFEditor(source)
  .update("aws_instance.web.instance_type", '"t3.large"')
  .update("aws_instance.web.ebs_block_device[1].volume_size", "50");
```

```diff
 resource "aws_instance" "web" {
   ami           = "ami-123"
-  instance_type = "t3.micro"
+  instance_type = "t3.large"

   ebs_block_device {
     volume_size = 10
   }
   ebs_block_device {
-    volume_size = 20
+    volume_size = 50
   }
 }
```

### Delete

Surrounding whitespace is kept.

```ts
new TFEditor(source).delete("local.tags.team").delete("local.zones[1]");
```

```diff
 locals {
-  tags  = { team = "infra", owner = "me" }
-  zones = ["a", "b", "c"]
+  tags  = {  owner = "me" }
+  zones = ["a",  "c"]
 }
```

## Development

```bash
bun install
bun test
```
