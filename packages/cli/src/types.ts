/** Options set on the program, available to every command via `optsWithGlobals<GlobalOptions>()`. */
export interface GlobalOptions {
  /** The Terraform input: `--source`, else piped stdin, else `""`. */
  source: string;
}
