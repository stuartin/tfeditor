import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { addressOption, contentOption } from "../options";
import type { AddressOptions, ContentOptions, GlobalOptions } from "../types";

/**
 * `tfeditor update`: runs the core {@link TFEditor.update} method
 *
 * @example
 * cat main.tf | tfeditor update --address "local.region" --content '"eu-west-1"'
 */
export const update = new Command("update")
  .description("Update the value at an address and print the result")
  .addOption(addressOption)
  .addOption(contentOption)
  .action(async (_options: unknown, command: Command) => {
    const { source, address, content } = command.optsWithGlobals<GlobalOptions & AddressOptions & ContentOptions>();
    await Bun.write(Bun.stdout, new TFEditor(source).update(address, content).source);
  });
