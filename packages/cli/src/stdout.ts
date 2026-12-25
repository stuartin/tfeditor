/**
 * Prints the edited terraform to stdout. In a terminal the output always ends with exactly
 * two newlines (trailing ones are replaced, not added to), so the last line isn't left
 * unterminated (shell prompts can redraw over it). Piped output stays exact.
 */
export function stdout(output: string): void {
  process.stdout.write(process.stdout.isTTY ? output.replace(/(\r?\n)*$/, "\n\n") : output);
}
