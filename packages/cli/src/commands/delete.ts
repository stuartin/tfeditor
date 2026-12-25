import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import { helpText, notes } from "../help";
import { stdout } from "../stdout";
import { addressOption } from "../options";
import type { AddressOptions, GlobalOptions } from "../types";

/**
 * `tfeditor delete`: runs the core {@link TFEditor.delete} method
 *
 * @example
 * cat main.tf | tfeditor delete --address "local.region"
 */
export const remove = new Command("delete")
  .description("Delete the attribute, element or block at an address")
  .addOption(addressOption)
  .addHelpText(
    "after",
    helpText(
      [`cat main.tf | tfeditor delete --address local.region`, `cat main.tf | tfeditor delete --address 'local.zones[1]'`],
      "Surrounding whitespace is kept.",
      notes.address,
    ),
  )
  .action(async (_options: unknown, command: Command) => {
    const { source, address } = command.optsWithGlobals<GlobalOptions & AddressOptions>();
    stdout(new TFEditor(source).delete(address).source);
  });
