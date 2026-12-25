import { Option } from "commander";

/** `-a, --address`: where to edit. Required; values land in {@link AddressOptions}. */
export const addressOption = new Option(
  "-a, --address <address>",
  "the terraform address/id to target for the operation, e.g. local.region or aws_instance.web.ami",
).makeOptionMandatory();

/** `-c, --content`: the Terraform to insert. Required; values land in {@link ContentOptions}. */
export const contentOption = new Option(
  "-c, --content <content>",
  "the content to insert, as-is (must quote string or include indention yourself)",
).makeOptionMandatory();
