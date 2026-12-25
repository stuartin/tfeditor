import type { addressOption, contentFileOption, contentOption } from "./options";

/** Options set on the program, available to every command via `optsWithGlobals<GlobalOptions>()`. */
export interface GlobalOptions {
  /** The terraform input: `--source`, else piped stdin, else `""`. */
  source: string;
}

/** Value of {@link addressOption} (`-a, --address`). */
export interface AddressOptions {
  /** Where to edit, e.g. `local.region` or `aws_instance.web.ami`. */
  address: string;
}

/** Value of {@link contentOption} (`-c, --content`), or the text of {@link contentFileOption} (`-f, --content-file`). */
export interface ContentOptions {
  /** The content to insert, as-is. */
  content: string;
}
