import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { helpText, notes } from "../help";
import { stdout } from "../stdout";
import { addressOption, contentFileOption, contentOption, requireContent } from "../options";
import type { AddressOptions, ContentOptions, GlobalOptions } from "../types";

/**
 * `tfeditor update`: runs the core {@link TFEditor.update} method
 *
 * @example
 * cat main.tf | tfeditor update --address "local.region" --content '"eu-west-1"'
 */
export const update = new Command("update")
  .description("Replace the value at an address")
  .addOption(addressOption)
  .addOption(contentOption)
  .addOption(contentFileOption)
  .hook("preAction", requireContent)
  .addHelpText(
    "after",
    helpText(
      [
        `cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'`,
        `cat main.tf | tfeditor update --address aws_instance.web.instance_type --content '"t3.large"'`,
      ],
      "For a block, the content replaces the text between its braces.",
      notes.content,
      notes.address,
    ),
  )
  .action(async (_options: unknown, command: Command) => {
    const { source, address, content } = command.optsWithGlobals<GlobalOptions & AddressOptions & ContentOptions>();
    stdout(new TFEditor(source).update(address, content).source);
  });
