import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { helpText, notes } from "../help";
import { stdout } from "../stdout";
import { addressOption, contentOption } from "../options";
import type { AddressOptions, ContentOptions, GlobalOptions } from "../types";

/**
 * `tfeditor append`: runs the core {@link TFEditor.append} method
 *
 * @example
 * cat main.tf | tfeditor append --address "local" --content 'env = "prod"'
 */
export const append = new Command("append")
  .description("Append to the list, object or block at an address")
  .addOption(addressOption)
  .addOption(contentOption)
  .addHelpText(
    "after",
    helpText(
      [
        `cat main.tf | tfeditor append --address local.zones --content '"c"'`,
        `cat main.tf | tfeditor append --address "" --content 'output "region" {}'`,
      ],
      'The separator (comma or newline) is added for you. Use --address "" to append\nto the end of the file.',
      notes.content,
      notes.address,
    ),
  )
  .action(async (_options: unknown, command: Command) => {
    const { source, address, content } = command.optsWithGlobals<GlobalOptions & AddressOptions & ContentOptions>();
    console.log({ content })
    stdout(new TFEditor(source).append(address, content).source);
  });
