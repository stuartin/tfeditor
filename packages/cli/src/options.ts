import { readFileSync } from "node:fs";
import { type Command, InvalidArgumentError, Option } from "commander";

/** `-a, --address`: where to edit. Required; values land in {@link AddressOptions}. */
export const addressOption = new Option(
  "-a, --address <address>",
  "the terraform address to edit, e.g. local.region",
).makeOptionMandatory();

/** `-c, --content`: the terraform to insert. One of this or {@link contentFileOption} is required. */
export const contentOption = new Option(
  "-c, --content <content>",
  "the terraform to insert, exactly as written",
).conflicts("contentFile");

/** `-f, --content-file`: reads the terraform to insert from a file, for multi-line content. */
export const contentFileOption = new Option(
  "-f, --content-file <path>",
  "read the terraform to insert from a file",
)
  .conflicts("content")
  .argParser((path) => {
    try {
      return readFileSync(path, "utf8");
    } catch (error) {
      throw new InvalidArgumentError(`can't read the file: ${(error as Error).message}`);
    }
  });

/**
 * `preAction` hook for commands with both content options: requires one of them, and puts
 * the file's text in `content` so actions read {@link ContentOptions} either way.
 * Using both is rejected by Commander via `.conflicts()`.
 */
export function requireContent(command: Command): void {
  const { content, contentFile } = command.opts<{ content?: string; contentFile?: string }>();
  if (contentFile !== undefined) command.setOptionValue("content", contentFile);
  else if (content === undefined)
    command.error(`error: required option '${contentOption.flags}' or '${contentFileOption.flags}' not specified`);
}
