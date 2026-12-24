#!/usr/bin/env bun
import { createCLI } from "@bunli/core";
import hello from "./commands/hello";

const cli = await createCLI();

cli.command(hello);

await cli.run();
