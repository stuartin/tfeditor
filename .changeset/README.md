# Changesets

Run `bun changeset` to describe a change, and commit the generated file with your PR.

`@tfeditor/core` and `@tfeditor/cli` are a fixed group: they always share a version.

Release flow:

1. Changesets on `main` → `version.yml` opens a "version packages" PR.
2. Merging that PR → `version.yml` tags each package (`changeset git-tag`) and creates a GitHub release per tag.
3. `@tfeditor/core@*` tag → `release-core.yml` builds core and publishes it to npm.
4. `@tfeditor/cli@*` tag → `release-cli.yml` publishes the JS bundle to npm, and builds the binaries and uploads them to the GitHub release.

Package scripts only build (`build:core`, `build:cli <target>`, `build:cli:npm`); publishing lives in the workflows.

Docs: https://changesets.dev
