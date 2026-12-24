#!/usr/bin/env bun
import { createCLI } from "@bunli/core";
import { config } from "../bunli.config";
import hello from "./commands/hello";

// Pass the config explicitly so the CLI works from any directory,
// not just where bunli.config.ts lives.
const cli = await createCLI(config);

cli.command(hello);

await cli.run();
