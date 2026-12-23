locals {
  name          = "example"
  should_deploy = false
  list = [
    {
      id   = 1
      name = "one"
      properties = {
        key      = "first"
        settings = [1, 2, 3]
      }
    },
    {
      id   = 2
      name = "two"
      properties = {
        key      = "second"
        settings = [1, 2, 3]
      }
    },
  ]
}

resource "example_resource" "example" {
  name     = local.name
  property = "example_property"

  dynamic "list" {
    for_each = local.list

    content {
      id         = list.value.id
      name       = list.value.name
      properties = list.value.properties
    }
  }
}

resource "conditional_resource" "example" {
  count = local.should_deploy ? 1 : 0

  name = "conditional_resource"
}

resource "for_each_resource" "example" {
  for_each = { for item in local.list : item.id => item }

  id   = each.value.id
  name = each.value.name
}

resource "block_resource" "example" {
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
}
