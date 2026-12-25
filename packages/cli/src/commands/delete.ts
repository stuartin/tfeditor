import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { addressOption } from "../options";
import type { AddressOptions, GlobalOptions } from "../types";

/**
 * `tfeditor delete`: runs the core {@link TFEditor.delete} method
 *
 * @example
 * cat main.tf | tfeditor delete --address "local.region"
 */
export const remove = new Command("delete")
  .description("Delete the value or block at an address and print the result")
  .addOption(addressOption)
  .action(async (_options: unknown, command: Command) => {
    const { source, address } = command.optsWithGlobals<GlobalOptions & AddressOptions>();
    await Bun.write(Bun.stdout, new TFEditor(source).delete(address).source);
  });
