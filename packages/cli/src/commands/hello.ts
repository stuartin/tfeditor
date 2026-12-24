import { defineCommand, option } from "@bunli/core";
import { z } from "zod";

export default defineCommand({
  name: "hello" as const,
  description: "Example command",
  options: {
    name: option(z.string().default("world"), {
      description: "Who to greet",
      short: "n",
    }),
  },
  handler: async ({ flags }) => {
    console.log(`Hello, ${flags.name}!`);
  },
});
