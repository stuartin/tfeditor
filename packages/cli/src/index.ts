#!/usr/bin/env node
import { text } from "node:stream/consumers";
import { Command, Option } from "commander";
import { version } from "../package.json" with { type: "json" };
import { append } from "./commands/append";
import { remove } from "./commands/delete";
import { update } from "./commands/update";
import { helpText, notes } from "./help";

const program = new Command("tfeditor")
  .description("A terraform source code editor: prints the edited terraform to stdout")
  .version(version)
  .addOption(
    new Option("-s, --source <source>", "the terraform to edit, as a string").default("", "stdin"),
  )
  // set source from options or stdin or ""
  .hook("preAction", async (thisCommand) => {
    if (thisCommand.getOptionValueSource("source") !== "default" || process.stdin.isTTY) return;
    thisCommand.setOptionValue("source", await text(process.stdin));
  })
  // print help when subcommand doesn't include any args/options
  .hook("preSubcommand", (thisCommand, subCommand) => {
    if (thisCommand.args.length === 1) subCommand.help({ error: true });
  })
  .addHelpText(
    "after",
    helpText(
      [
        `cat main.tf | tfeditor update --address local.region --content '"eu-west-1"'`,
        `tfeditor update --source "$(cat main.tf)" --address local.region --content '"eu-west-1"'`,
      ],
      notes.notFound,
      "Run 'tfeditor <command> --help' for a command's options.",
    ),
  )
  .addCommand(update)
  .addCommand(append)
  .addCommand(remove);


// ensure global options are shown on all commands
for (const command of program.commands) command.configureHelp({ showGlobalOptions: true });

// run the program
await program.parseAsync();
