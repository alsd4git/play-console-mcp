# GitHub releases for the TypeScript fork

The launcher currently pins development snapshot
`8d3319c39215bbef9a9bafc6d700ca59b061df26`. It includes local OAuth and the read-only
profile on top of upstream `v0.6.0`. Preserve the inherited `v0.3.0` tag.

The upstream project [moved to Rust](https://github.com/OrellBuehler/play-console-mcp/pull/21).
Review feature parity and the packaging model separately before migrating. Remote OAuth
remains deferred under [#7](https://github.com/alsd4git/play-console-mcp/issues/7).

## Before requesting release approval

1. Choose a commit on `main` and an unused tag of the form `v<package version>-alsd.<N>`,
   with a positive integer revision. This suffix distinguishes a fork build from upstream.
2. Run `npm ci`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`
   and `npm run test:package`. Verify the Node 22 and 24 CI results for the same commit.
3. Check that the packed CLI exposes local OAuth help and the read-only policy tests pass.
   The package retains its historical name for compatibility. Keep `private: true` so npm
   refuses publication. The registry namespace belongs to upstream.

## After approval of the exact tag and commit

1. Push the annotated tag for the approved commit. The [CI workflow](../.github/workflows/ci.yml)
   runs the checks again, verifies the version and ancestry, and creates a GitHub Release
   with generated notes and GitHub's source archives. No npm credentials are needed.
2. Verify the release and tag target. From a fresh temporary npm cache, run
   `npx -y --allow-git=root "github:alsd4git/play-console-mcp#$TAG" --help` and repeat with `auth --help`.
   Confirm the CLI runs without needing a Google account for help.
3. In a follow-up PR, pin the verified tag in `.mcp.json`, `.env.example`, the README and
   [OpenAI setup](OPENAI.md), including all authentication and profile examples.
   Keep default-branch examples clearly labelled as development only.

A Git ref pins the source. GitHub installations can resolve different transitive dependencies
from the repository's locked `npm ci` environment.
