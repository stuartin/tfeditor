#!/usr/bin/env node
import { text } from "node:stream/consumers";
import { Command, Option } from "commander";
import { version } from "../package.json" with { type: "json" };
import { append } from "./commands/append";
import { remove } from "./commands/delete";
import { update } from "./commands/update";

const program = new Command("tfeditor")
  .description("A terraform source code editor")
  .version(version)
  .addOption(
    new Option("-s, --source <terraform>", "Source terraform code to edit, as a string").default("", "stdin"),
  )
  // set source from options or stdin or ""
  .hook("preAction", async (thisCommand) => {
    if (thisCommand.getOptionValueSource("source") !== "default" || process.stdin.isTTY) return;
    thisCommand.setOptionValue("source", await text(process.stdin));
  })
  // print help when subcommand doesnt include any args/options
  .hook("preSubcommand", (thisCommand, subCommand) => {
    if (thisCommand.args.length === 1) subCommand.help({ error: true });
  })
  .addCommand(update)
  .addCommand(append)
  .addCommand(remove);


// ensure global options are shown on all commands
for (const command of program.commands) command.configureHelp({ showGlobalOptions: true });

// run the program
await program.parseAsync();
