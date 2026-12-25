import { TFEditor } from "@tfeditor/core";
import { Command } from "commander";
import type { GlobalOptions } from "../types";

/** Options for `tfeditor update`, passed to {@link TFEditor.update}. */
interface UpdateOptions {
  address: string;
  content: string;
}

/**
 * `tfeditor update`: runs the core {@link TFEditor.update} method 
 *
 * @example
 * cat main.tf | tfeditor update --address "local.region" --content '"eu-west-1"'
 */
export const update = new Command("update")
  .description("Update the value at an address and print the result")
  .requiredOption("-a, --address <address>", "where to edit, e.g. local.region or aws_instance.web.ami")
  .requiredOption("-c, --content <content>", "the new value, inserted as-is (strings need their own quotes)")
  .action(async (_options: UpdateOptions, command: Command) => {
    const { source, address, content } = command.optsWithGlobals<GlobalOptions & UpdateOptions>();
    await Bun.write(Bun.stdout, new TFEditor(source).update(address, content).source);
  });
