/** Notes shared by the help of every command; mirrors the README. */
export const notes = {
  address:
    "Addresses follow terraform references, e.g. local.region or aws_instance.web.ami:\n  https://github.com/stuartin/tfeditor/tree/main/packages/core#addresses",
  content: `Content goes in as written: strings need their own quotes ('"eu-west-1"'), and\nindentation is up to you. Use --content-file for multi-line content.`,
  notFound: "An address that isn't found leaves the terraform unchanged.",
};

/** Builds the text shown after a command's options: its examples, then notes. */
export function helpText(examples: string[], ...extra: string[]): string {
  const lines = examples.map((example) => `  $ ${example}`).join("\n");
  return `\nExamples:\n${lines}\n${extra.map((note) => `\n${note}`).join("\n")}`;
}
