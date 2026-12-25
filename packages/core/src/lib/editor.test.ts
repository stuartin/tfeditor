import { describe, expect, test } from "bun:test";
import example_tf from "../tests/__fixtures__/example.tf" with { type: "text" };
import { TFEditor } from "./editor";

const source = `locals {
  name    = "example"
  enabled = false
  list    = [1, 2, 3]
  nested  = [[1, 2], 3]
  obj     = { name = "outer", inner = { name = "inner" } }
  map     = { "my-key" = 1, "a.b" = 2, plain = 3 }
  empty   = []
  none    = {}
}
`;

const multipleLocals = `locals {
  a = 1
}

locals {
  b = 2
}
`;

const resources = `resource "block_resource" "example" {
  name = "res"
  block {
    name = "one"
  }
  block {
    name = "two"
  }

  dynamic "block" {
    for_each = toset([1, 2, 3])

    content {
      name = block.value
    }
  }

  provisioner "local-exec" {
    command = "echo hi"
  }
}

resource "block_resource" "other" {
  name = "other"
}

resource "other_type" "example" {
  name = "different type"
}
`;

/** Returns `source` with the line containing `from` replaced by `to`; keeps expectations readable. */
function withLine(from: string, to: string): string {
  if (!source.includes(from))
    throw new Error(`fixture does not contain: ${from}`);
  return source.replace(from, to);
}

/** Returns `resources` with `from` replaced by `to`; `from` must occur exactly once. */
function inResources(from: string, to: string): string {
  if (resources.split(from).length !== 2)
    throw new Error(`fixture must contain exactly one: ${from}`);
  return resources.replace(from, to);
}

describe("TFEditor", () => {
  describe("addresses", () => {
    test("an empty address targets the whole file", () => {
      expect(new TFEditor(source).update("", "x = 1\n").source).toBe("x = 1\n");
      expect(new TFEditor(source).delete("").source).toBe("");
    });

    test("`local[n]` picks a specific locals block", () => {
      expect(
        new TFEditor(multipleLocals).update("local[1].b", "9").source,
      ).toBe(multipleLocals.replace("b = 2", "b = 9"));
      expect(
        new TFEditor(multipleLocals).update("local[0].a", "9").source,
      ).toBe(multipleLocals.replace("a = 1", "a = 9"));
      expect(
        new TFEditor(multipleLocals).update("local[0].b", "9").source,
      ).toBe(multipleLocals);
      expect(
        new TFEditor(multipleLocals).append("local[0]", "  c = 3").source,
      ).toBe(multipleLocals.replace("a = 1", "a = 1\n  c = 3"));
    });

    test("an index after an attribute indexes into its value, not between attributes", () => {
      expect(new TFEditor(source).update("local.list[0]", "9").source).toBe(
        withLine(`[1, 2, 3]`, `[9, 2, 3]`),
      );
    });

    test("an index never selects a block, even one whose alias leaves it without keys", () => {
      // `resource` drops its type, so a label-less `resource` block has no keys, like a list element
      const unlabelled = `resource {\n  a = 1\n}\n`;
      expect(new TFEditor(unlabelled).update("[0].a", "2").source).toBe(
        unlabelled,
      );
    });

    test("a malformed index reads as a name: `m[abc]` is `m.abc`", () => {
      const malformed = `locals {\n  m = { abc = 1 }\n}\n`;
      expect(new TFEditor(malformed).update("local.m[abc]", "2").source).toBe(
        malformed.replace("abc = 1", "abc = 2"),
      );
    });

    describe("top-level blocks use terraform's own references", () => {
      const blocks = `data "aws_ami" "ubuntu" {
  most_recent = true
}

module "vpc" {
  cidr = "10.0.0.0/16"
}

variable "region" {
  default = "us-east-1"
}

resource "aws_instance" "web" {
  ami = "abc"

  variable {
    name = "nested"
  }
}
`;

      test.each([
        [
          "data sources",
          "data.aws_ami.ubuntu.most_recent",
          "most_recent = true",
          "most_recent = X",
        ],
        ["modules", "module.vpc.cidr", `cidr = "10.0.0.0/16"`, "cidr = X"],
        [
          "variables as `var`",
          "var.region.default",
          `default = "us-east-1"`,
          "default = X",
        ],
        [
          "resources without `resource`",
          "aws_instance.web.ami",
          `ami = "abc"`,
          "ami = X",
        ],
      ])("addresses %s", (_, address, from, to) => {
        expect(new TFEditor(blocks).update(address, "X").source).toBe(
          blocks.replace(from, to),
        );
      });

      test.each([
        ["variable.region.default"],
        ["resource.aws_instance.web.ami"],
        ["locals.a"],
      ])(
        "does not accept the block type in place of its alias: %s",
        (address) => {
          const input = address.startsWith("locals") ? multipleLocals : blocks;
          expect(new TFEditor(input).update(address, "X").source).toBe(input);
        },
      );

      test("does not rename nested blocks with the same type", () => {
        expect(
          new TFEditor(blocks).update("aws_instance.web.variable.name", "X")
            .source,
        ).toBe(blocks.replace(`name = "nested"`, "name = X"));
        expect(
          new TFEditor(blocks).update("aws_instance.web.var.name", "X").source,
        ).toBe(blocks);
      });
    });
  });

  describe("update()", () => {
    describe("locals", () => {
      test("replaces a local's value", () => {
        const editor = new TFEditor(source).update("local.name", `"new"`);
        expect(editor.source).toBe(
          withLine(`name    = "example"`, `name    = "new"`),
        );
      });

      test("inserts content as-is without adding quotes", () => {
        const editor = new TFEditor(source).update("local.name", "var.name");
        expect(editor.source).toBe(
          withLine(`name    = "example"`, `name    = var.name`),
        );
      });

      test("replaces a whole list", () => {
        const editor = new TFEditor(source).update("local.list", "[]");
        expect(editor.source).toBe(
          withLine(`list    = [1, 2, 3]`, `list    = []`),
        );
      });

      test("finds locals in any locals block", () => {
        expect(
          new TFEditor(multipleLocals).update("local.a", "10").source,
        ).toBe(multipleLocals.replace("a = 1", "a = 10"));
        expect(
          new TFEditor(multipleLocals).update("local.b", "20").source,
        ).toBe(multipleLocals.replace("b = 2", "b = 20"));
      });

      test("does nothing for a local missing from every block", () => {
        expect(
          new TFEditor(multipleLocals).update("local.c", "30").source,
        ).toBe(multipleLocals);
      });
    });

    describe("lists", () => {
      test("replaces an element by index", () => {
        const editor = new TFEditor(source).update("local.list[1]", "9");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 9, 3]`));
      });

      test("indexes into nested lists", () => {
        const editor = new TFEditor(source).update("local.nested[0][1]", "9");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[[1, 9], 3]`));
      });

      test("counts only direct elements, not elements of nested lists", () => {
        const editor = new TFEditor(source).update("local.nested[1]", "9");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[[1, 2], 9]`));
      });

      test("a negative index counts from the end", () => {
        expect(new TFEditor(source).update("local.list[-1]", "9").source).toBe(
          withLine(`[1, 2, 3]`, `[1, 2, 9]`),
        );
        expect(new TFEditor(source).update("local.list[-3]", "9").source).toBe(
          withLine(`[1, 2, 3]`, `[9, 2, 3]`),
        );
        expect(
          new TFEditor(source).update("local.nested[0][-1]", "9").source,
        ).toBe(withLine(`[[1, 2], 3]`, `[[1, 9], 3]`));
      });

      test("a negative index past the start matches nothing", () => {
        expect(new TFEditor(source).update("local.list[-4]", "9").source).toBe(
          source,
        );
        expect(new TFEditor(source).update("local.empty[-1]", "9").source).toBe(
          source,
        );
      });

      test("reads a property of the last element", () => {
        const objects = `locals {\n  list = [{ name = "a" }, { name = "b" }]\n}\n`;
        expect(
          new TFEditor(objects).update("local.list[-1].name", `"x"`).source,
        ).toBe(objects.replace(`"b"`, `"x"`));
      });
    });

    describe("objects", () => {
      test("replaces a property, ignoring a nested property with the same key", () => {
        const editor = new TFEditor(source).update("local.obj.name", `"x"`);
        expect(editor.source).toBe(
          withLine(
            `{ name = "outer", inner = { name = "inner" } }`,
            `{ name = "x", inner = { name = "inner" } }`,
          ),
        );
      });

      test("replaces a nested property", () => {
        const editor = new TFEditor(source).update(
          "local.obj.inner.name",
          `"x"`,
        );
        expect(editor.source).toBe(
          withLine(`inner = { name = "inner" }`, `inner = { name = "x" }`),
        );
      });

      test("replaces a quoted key using bracket syntax", () => {
        const editor = new TFEditor(source).update(`local.map["my-key"]`, "10");
        expect(editor.source).toBe(withLine(`"my-key" = 1`, `"my-key" = 10`));
      });

      test("supports dots inside bracketed keys", () => {
        const editor = new TFEditor(source).update(`local.map["a.b"]`, "20");
        expect(editor.source).toBe(withLine(`"a.b" = 2`, `"a.b" = 20`));
      });

      test("matches an unquoted key with either dot or bracket syntax", () => {
        const expected = withLine(`plain = 3`, `plain = 30`);
        expect(
          new TFEditor(source).update("local.map.plain", "30").source,
        ).toBe(expected);
        expect(
          new TFEditor(source).update(`local.map["plain"]`, "30").source,
        ).toBe(expected);
      });
    });

    describe("chaining", () => {
      test("returns the same editor", () => {
        const editor = new TFEditor(source);
        expect(editor.update("local.name", `"new"`)).toBe(editor);
      });

      test("can query into content inserted by a previous update", () => {
        const editor = new TFEditor(source)
          .update("local.list[0]", `{ key = "value" }`)
          .update("local.list[0].key", `"changed"`);
        expect(editor.source).toBe(
          withLine(`[1, 2, 3]`, `[{ key = "changed" }, 2, 3]`),
        );
      });
    });

    describe("missing addresses", () => {
      test.each([
        ["an unknown local", "local.missing"],
        ["an out-of-range index", "local.list[10]"],
        ["a property of a non-object", "local.name.deeper"],
        ["an unknown object key", "local.obj.missing"],
      ])("does nothing for %s", (_, address) => {
        expect(new TFEditor(source).update(address, "x").source).toBe(source);
      });

      test("does not match attributes inside nested blocks", () => {
        // example.tf has no top-level `name`, only ones inside resource blocks
        expect(new TFEditor(example_tf).update("name", "x").source).toBe(
          example_tf,
        );
      });
    });

    test("edits the right element in a realistic file", () => {
      const editor = new TFEditor(example_tf).update(
        "local.list[1].properties.settings[2]",
        "99",
      );

      const target = example_tf.lastIndexOf("settings = [1, 2, 3]");
      const expected =
        example_tf.slice(0, target) +
        "settings = [1, 2, 99]" +
        example_tf.slice(target + "settings = [1, 2, 3]".length);
      expect(editor.source).toBe(expected);
    });
  });

  describe("update() with resources and blocks", () => {
    test("updates a resource attribute by type and name", () => {
      const editor = new TFEditor(resources).update(
        "block_resource.example.name",
        `"new"`,
      );
      expect(editor.source).toBe(inResources(`name = "res"`, `name = "new"`));
    });

    test("tells resources apart by name and by type", () => {
      expect(
        new TFEditor(resources).update("block_resource.other.name", `"x"`)
          .source,
      ).toBe(inResources(`name = "other"`, `name = "x"`));
      expect(
        new TFEditor(resources).update("other_type.example.name", `"x"`).source,
      ).toBe(inResources(`name = "different type"`, `name = "x"`));
    });

    test("updates a repeated nested block by index", () => {
      const editor = new TFEditor(resources).update(
        "block_resource.example.block[1].name",
        `"2"`,
      );
      expect(editor.source).toBe(inResources(`name = "two"`, `name = "2"`));
    });

    test("a negative index counts repeated blocks from the end", () => {
      expect(
        new TFEditor(resources).update(
          "block_resource.example.block[-1].name",
          `"2"`,
        ).source,
      ).toBe(inResources(`name = "two"`, `name = "2"`));
      expect(
        new TFEditor(multipleLocals).update("local[-1].b", "9").source,
      ).toBe(multipleLocals.replace("b = 2", "b = 9"));
      expect(
        new TFEditor(resources).update(
          "block_resource.example.block[-3].name",
          `"x"`,
        ).source,
      ).toBe(resources);
    });

    test("treats a block without an index as the first one", () => {
      const expected = inResources(`name = "one"`, `name = "1"`);
      expect(
        new TFEditor(resources).update(
          "block_resource.example.block.name",
          `"1"`,
        ).source,
      ).toBe(expected);
      expect(
        new TFEditor(resources).update(
          "block_resource.example.block[0].name",
          `"1"`,
        ).source,
      ).toBe(expected);
    });

    test("addresses a dynamic block by its label", () => {
      expect(
        new TFEditor(resources).update(
          "block_resource.example.dynamic.block.for_each",
          "var.items",
        ).source,
      ).toBe(
        inResources(`for_each = toset([1, 2, 3])`, `for_each = var.items`),
      );
      expect(
        new TFEditor(resources).update(
          "block_resource.example.dynamic.block.content.name",
          `"x"`,
        ).source,
      ).toBe(inResources(`name = block.value`, `name = "x"`));
    });

    test("indexes repeated dynamic blocks by label, ignoring dynamic blocks with other labels", () => {
      const dynamics = `resource "a" "b" {\n  dynamic "block" {\n    for_each = [1]\n  }\n  dynamic "other" {\n    for_each = [2]\n  }\n  dynamic "block" {\n    for_each = [3]\n  }\n}\n`;
      expect(
        new TFEditor(dynamics).update("a.b.dynamic.block.for_each", "x").source,
      ).toBe(dynamics.replace("[1]", "x"));
      expect(
        new TFEditor(dynamics).update("a.b.dynamic.block[1].for_each", "x")
          .source,
      ).toBe(dynamics.replace("[3]", "x"));
      expect(
        new TFEditor(dynamics).update("a.b.dynamic.other.for_each", "x").source,
      ).toBe(dynamics.replace("[2]", "x"));
      expect(
        new TFEditor(dynamics).update("a.b.dynamic.block[2].for_each", "x")
          .source,
      ).toBe(dynamics);
    });

    test("does not count dynamic blocks as indexed static blocks", () => {
      expect(
        new TFEditor(resources).update(
          "block_resource.example.block[2].name",
          `"x"`,
        ).source,
      ).toBe(resources);
    });

    test("matches quoted labels with dot or bracket syntax", () => {
      const expected = inResources(
        `command = "echo hi"`,
        `command = "echo bye"`,
      );
      expect(
        new TFEditor(resources).update(
          "block_resource.example.provisioner.local-exec.command",
          `"echo bye"`,
        ).source,
      ).toBe(expected);
      expect(
        new TFEditor(resources).update(
          `block_resource.example.provisioner["local-exec"].command`,
          `"echo bye"`,
        ).source,
      ).toBe(expected);
    });

    test("replaces a block's body, keeping the surrounding whitespace", () => {
      const editor = new TFEditor(resources).update(
        "block_resource.other",
        `name = "replaced"\n  extra = true`,
      );
      expect(editor.source).toBe(
        inResources(`name = "other"`, `name = "replaced"\n  extra = true`),
      );
    });

    test.each([
      ["an unknown resource", "block_resource.missing.name"],
      ["a resource type without a name", "block_resource.name"],
      ["an out-of-range block index", "block_resource.example.block[5].name"],
      ["an unknown nested block", "block_resource.example.missing.name"],
    ])("does nothing for %s", (_, address) => {
      expect(new TFEditor(resources).update(address, "x").source).toBe(
        resources,
      );
    });
  });

  describe("delete()", () => {
    describe("locals", () => {
      test("removes a local, leaving its indentation and newline", () => {
        const editor = new TFEditor(source).delete("local.enabled");
        expect(editor.source).toBe(withLine(`enabled = false`, ``));
      });

      test("removes the whole locals block", () => {
        const editor = new TFEditor(source).delete("local");
        expect(editor.source).toBe("\n");
      });

      test("removes a local from a later locals block", () => {
        const editor = new TFEditor(multipleLocals).delete("local.b");
        expect(editor.source).toBe(multipleLocals.replace("b = 2", ""));
      });

      test("removes the last locals block when there are several", () => {
        const editor = new TFEditor(multipleLocals).delete("local");
        expect(editor.source).toBe(
          multipleLocals.replace("locals {\n  b = 2\n}", ""),
        );
      });
    });

    describe("lists", () => {
      test("removes an element and its trailing comma", () => {
        const editor = new TFEditor(source).delete("local.list[1]");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1,  3]`));
      });

      test("keeps the preceding comma when removing the last element", () => {
        const editor = new TFEditor(source).delete("local.list[2]");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 2, ]`));
      });

      test("removes the last element by negative index", () => {
        const editor = new TFEditor(source).delete("local.list[-1]");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 2, ]`));
      });

      test("removes only the indexed element, not the list", () => {
        // previously deleting a list element removed the whole list
        const editor = new TFEditor(source).delete("local.nested[1]");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[[1, 2], ]`));
      });

      test("removes a nested list element", () => {
        const editor = new TFEditor(source).delete("local.nested[0]");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[ 3]`));
      });
    });

    describe("objects", () => {
      test("removes a property and its trailing comma", () => {
        const editor = new TFEditor(source).delete("local.obj.name");
        expect(editor.source).toBe(
          withLine(
            `{ name = "outer", inner = { name = "inner" } }`,
            `{  inner = { name = "inner" } }`,
          ),
        );
      });

      test("removes the last property", () => {
        const editor = new TFEditor(source).delete("local.obj.inner");
        expect(editor.source).toBe(
          withLine(
            `{ name = "outer", inner = { name = "inner" } }`,
            `{ name = "outer",  }`,
          ),
        );
      });

      test("removes a quoted key using bracket syntax", () => {
        const editor = new TFEditor(source).delete(`local.map["a.b"]`);
        expect(editor.source).toBe(
          withLine(
            `{ "my-key" = 1, "a.b" = 2, plain = 3 }`,
            `{ "my-key" = 1,  plain = 3 }`,
          ),
        );
      });
    });

    describe("chaining", () => {
      test("returns the same editor", () => {
        const editor = new TFEditor(source);
        expect(editor.delete("local.name")).toBe(editor);
      });

      test("re-indexes after a delete", () => {
        const editor = new TFEditor(source)
          .delete("local.list[0]")
          .update("local.list[0]", "9");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[ 9, 3]`));
      });
    });

    describe("missing addresses", () => {
      test.each([
        ["an unknown local", "local.missing"],
        ["an out-of-range index", "local.list[10]"],
        ["an unknown object key", "local.obj.missing"],
      ])("does nothing for %s", (_, address) => {
        expect(new TFEditor(source).delete(address).source).toBe(source);
      });
    });
  });

  describe("delete() with resources and blocks", () => {
    test("removes a resource attribute", () => {
      const editor = new TFEditor(resources).delete(
        "block_resource.other.name",
      );
      expect(editor.source).toBe(inResources(`name = "other"`, ``));
    });

    test("removes a nested block by index", () => {
      const editor = new TFEditor(resources).delete(
        "block_resource.example.block[0]",
      );
      expect(editor.source).toBe(
        inResources(`block {\n    name = "one"\n  }`, ``),
      );
    });

    test("removes a dynamic block", () => {
      const editor = new TFEditor(resources).delete(
        "block_resource.example.dynamic.block",
      );
      expect(editor.source).toBe(
        inResources(
          `dynamic "block" {\n    for_each = toset([1, 2, 3])\n\n    content {\n      name = block.value\n    }\n  }`,
          ``,
        ),
      );
    });

    test("removes a whole resource", () => {
      const editor = new TFEditor(resources).delete("block_resource.other");
      expect(editor.source).toBe(
        inResources(
          `resource "block_resource" "other" {\n  name = "other"\n}`,
          ``,
        ),
      );
    });

    test("re-indexes blocks after a delete", () => {
      const editor = new TFEditor(resources)
        .delete("block_resource.example.block[0]")
        .update("block_resource.example.block[0].name", `"x"`);
      expect(editor.source).toBe(
        inResources(`block {\n    name = "one"\n  }`, ``).replace(
          `name = "two"`,
          `name = "x"`,
        ),
      );
    });
  });

  describe("append()", () => {
    describe("root", () => {
      test("appends a block to the end of the file on a new line", () => {
        const editor = new TFEditor(example_tf).append(
          "",
          `locals { name = "test" }`,
        );
        expect(editor.source).toBe(
          example_tf.replace(/\}(\s*)$/, `}\nlocals { name = "test" }$1`),
        );
      });

      test("appends to an empty file without a separator", () => {
        expect(new TFEditor("").append("", "locals {}").source).toBe(
          "locals {}",
        );
      });
    });

    describe("locals", () => {
      test("appends an attribute after the last local", () => {
        const editor = new TFEditor(source).append("local", "  added = true");
        expect(editor.source).toBe(
          withLine(`none    = {}`, `none    = {}\n  added = true`),
        );
      });

      test("appends to the last locals block", () => {
        const editor = new TFEditor(multipleLocals).append("local", "  c = 3");
        expect(editor.source).toBe(
          multipleLocals.replace("b = 2", "b = 2\n  c = 3"),
        );
      });

      test("appends to an empty locals block", () => {
        const editor = new TFEditor("locals {}\n").append(
          "local",
          "\n  a = 1\n",
        );
        expect(editor.source).toBe("locals {\n  a = 1\n}\n");
      });
    });

    describe("lists", () => {
      test("appends an element, adding the comma", () => {
        const editor = new TFEditor(source).append("local.list", "4");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 2, 3, 4]`));
      });

      test("adds only a comma when content starts with whitespace", () => {
        const editor = new TFEditor(source).append("local.list", "\n    4");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 2, 3,\n    4]`));
      });

      test("appends to an empty list without a comma", () => {
        const editor = new TFEditor(source).append("local.empty", "4");
        expect(editor.source).toBe(withLine(`empty   = []`, `empty   = [4]`));
      });

      test("appends to a nested list", () => {
        const editor = new TFEditor(source).append("local.nested[0]", "9");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[[1, 2, 9], 3]`));
      });

      test("appends to the outer list, not a nested one", () => {
        const editor = new TFEditor(source).append("local.nested", "4");
        expect(editor.source).toBe(withLine(`[[1, 2], 3]`, `[[1, 2], 3, 4]`));
      });

      test("appends to the right list in a realistic file", () => {
        const editor = new TFEditor(example_tf).append(
          "local.list[0].properties.settings",
          "4",
        );
        expect(editor.source).toBe(
          example_tf.replace("settings = [1, 2, 3]", "settings = [1, 2, 3, 4]"),
        );
      });

      test("does not add a comma after an existing trailing comma", () => {
        const editor = new TFEditor(example_tf).append(
          "local.list",
          "\n    { id = 3 },",
        );
        expect(editor.source).toBe(
          example_tf.replace("    },\n  ]", "    },\n    { id = 3 },\n  ]"),
        );
      });
    });

    describe("objects", () => {
      test("appends an entry, adding the comma", () => {
        const editor = new TFEditor(source).append("local.obj", "x = 1");
        expect(editor.source).toBe(
          withLine(
            `{ name = "outer", inner = { name = "inner" } }`,
            `{ name = "outer", inner = { name = "inner" }, x = 1 }`,
          ),
        );
      });

      test("uses a newline instead of a comma when content starts with one", () => {
        const multiline = `obj = {\n  a = 1\n  b = 2\n}\n`;
        const editor = new TFEditor(multiline).append("obj", "\n  c = 3");
        expect(editor.source).toBe(`obj = {\n  a = 1\n  b = 2\n  c = 3\n}\n`);
      });

      test("can query into a newline-separated entry after appending it", () => {
        const multiline = `obj = {\n  a = 1\n}\n`;
        const editor = new TFEditor(multiline)
          .append("obj", "\n  c = 3")
          .update("obj.c", "4");
        expect(editor.source).toBe(`obj = {\n  a = 1\n  c = 4\n}\n`);
      });

      test("appends to an empty object without a comma", () => {
        const editor = new TFEditor(source).append("local.none", "x = 1");
        expect(editor.source).toBe(
          withLine(`none    = {}`, `none    = {x = 1}`),
        );
      });
    });

    describe("chaining", () => {
      test("returns the same editor", () => {
        const editor = new TFEditor(source);
        expect(editor.append("local.list", "4")).toBe(editor);
      });

      test("can edit appended content", () => {
        const editor = new TFEditor(source)
          .append("local.list", "4")
          .update("local.list[3]", "5");
        expect(editor.source).toBe(withLine(`[1, 2, 3]`, `[1, 2, 3, 5]`));
      });
    });

    describe("resources and blocks", () => {
      test("appends an attribute to a resource", () => {
        const editor = new TFEditor(resources).append(
          "block_resource.other",
          "  tags = {}",
        );
        expect(editor.source).toBe(
          inResources(`name = "other"`, `name = "other"\n  tags = {}`),
        );
      });

      test("appends to a nested block by index", () => {
        const editor = new TFEditor(resources).append(
          "block_resource.example.block[1]",
          "    id = 2",
        );
        expect(editor.source).toBe(
          inResources(`name = "two"`, `name = "two"\n    id = 2`),
        );
      });

      test("appends a nested block to a resource", () => {
        const editor = new TFEditor(resources).append(
          "other_type.example",
          "  block {}",
        );
        expect(editor.source).toBe(
          inResources(
            `name = "different type"`,
            `name = "different type"\n  block {}`,
          ),
        );
      });

      test("appends to an empty resource", () => {
        const editor = new TFEditor(`resource "a" "b" {}\n`).append(
          "a.b",
          "\n  x = 1\n",
        );
        expect(editor.source).toBe(`resource "a" "b" {\n  x = 1\n}\n`);
      });
    });

    describe("missing addresses and non-containers", () => {
      test.each([
        ["an unknown local", "local.missing"],
        ["an out-of-range index", "local.list[10]"],
        ["a string value", "local.name"],
        ["a number value", "local.list[0]"],
      ])("does nothing for %s", (_, address) => {
        expect(new TFEditor(source).append(address, "x").source).toBe(source);
      });

      test("does nothing for `local` when there is no locals block", () => {
        const noLocals = `resource "a" "b" {\n  name = "x"\n}\n`;
        expect(new TFEditor(noLocals).append("local", "a = 1").source).toBe(
          noLocals,
        );
      });

      test("can append to locals once a locals block has been added", () => {
        const editor = new TFEditor("")
          .append("", "locals {}")
          .append("local", "a = 1");
        expect(editor.source).toBe("locals {a = 1}");
      });
    });
  });
});
