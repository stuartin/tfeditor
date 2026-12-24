import { TFEditor } from "../lib/editor";
import example_tf from "../tests/__fixtures__/example.tf" with { type: "text" };
import language_tf from "../tests/__fixtures__/language.tf" with { type: "text" };

const source = `
resource "test" "loop" {
  for_each = { for a in [1,2,3]: a => a}

  name = each.key
}

resource "block_resource" "example" {
  block {
    name = "one"
  }
  block {
    name = "two"
  }

  dynamic "block" {
    for_each = toset([1,2,3])

    content {
        name = block.value
    }
  }

  dynamic "block" {
    for_each = toset([4,5,6])

    content {
        name = block.value
    }
  }
}
`;
console.log(source);

const editor = new TFEditor(source)
  .update("block_resource.example.block[0].name", "1") // first block
  .update("block_resource.example.block[1].name", "2") // second block
  .update("block_resource.example.dynamic.block.for_each", "toset([1,2,3,4])") // what the dynamic block iterates
  .update(
    "block_resource.example.dynamic.block.content.name",
    '"item-${block.value}"',
  ) // template for every generated block
  .update("block_resource.example.dynamic.block[1].content.name", "NEW") // template for every generated block
  .update("test.loop.for_each", "NEW"); // template for every generated block

console.log(editor.source);

// const editor = new TFEditor(example_tf)
//     .update("local.list[0].name", "{ \n          key = \"value\" \n      }")
//     .update("local.list[0].name.key", "NEW_VALUE")
//     .delete("local.list")

// console.log(editor.source)
