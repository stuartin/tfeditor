import { Option } from "commander";

/** `-a, --address`: where to edit. Required; values land in {@link AddressOptions}. */
export const addressOption = new Option(
  "-a, --address <address>",
  "the terraform address to edit, e.g. local.region",
).makeOptionMandatory();

/** `-c, --content`: the terraform to insert. Required; values land in {@link ContentOptions}. */
export const contentOption = new Option(
  "-c, --content <content>",
  "the terraform to insert, exactly as written",
).makeOptionMandatory();
