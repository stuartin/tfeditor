import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { addressOption, contentOption } from "../options";
import type { AddressOptions, ContentOptions, GlobalOptions } from "../types";

/**
 * `tfeditor append`: runs the core {@link TFEditor.append} method
 *
 * @example
 * cat main.tf | tfeditor append --address "local" --content 'env = "prod"'
 */
export const append = new Command("append")
  .description('Append content to the list, object, block or file at an address and print the result.')
  .addOption(addressOption)
  .addOption(contentOption)
  .action(async (_options: unknown, command: Command) => {
    const { source, address, content } = command.optsWithGlobals<GlobalOptions & AddressOptions & ContentOptions>();
    await Bun.write(Bun.stdout, new TFEditor(source).append(address, content).source);
  });
