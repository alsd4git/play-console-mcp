# Fork release checklist

The current installation reference is development snapshot
`212269651ec14caff65ee6e0ac7360e8b0e16675`. It contains the fork's local OAuth
and read-only policy on top of upstream `v0.6.0`.
The inherited `v0.3.0` tag is an earlier upstream release and must retain its existing target.

## Prepare a candidate

1. Make sure [PR #8](https://github.com/alsd4git/play-console-mcp/pull/8) has
   added the installed-package smoke test to the candidate before cutting a tag.
2. Choose a distinct fork version and the exact candidate commit. The npm package currently
   retains upstream's name, `@orellbuehler/play-console-mcp`; that is not a fork-owned namespace.
3. Before publishing any GitHub Release, review `.github/workflows/publish.yml`.
   It currently triggers on a published release or manual dispatch and attempts npm publication.
   Decide and implement a fork-specific GitHub-only release workflow or an explicitly approved
   owned npm namespace. Do not rely on missing registry credentials as a publication guard.
4. Run `npm ci`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`,
   and `npm run test:package` on the exact candidate. Check the real GitHub Actions results.
5. Inspect the package for `dist/cli.js`, `dist/play/oauth.js`, `dist/tool-policy.js`,
   `.mcp.json`, and `.codex-plugin/plugin.json`. Verify OAuth subcommand help and the
   read-only allowlist tests, rather than inferring compatibility from a version number.
6. Document verified changes and validation limits. Remote OAuth remains
   out of scope until the live handshake and packaged-profile decision in
   [issue #7](https://github.com/alsd4git/play-console-mcp/issues/7).

## After explicit release authorization

1. Create the approved tag at the reviewed candidate commit. Preserve all existing tags.
2. Run the exact GitHub invocation with the new tag from a fresh npm cache, starting with
   `--help` and `auth --help`. Real OAuth testing uses an authorized account separately.
3. Update `.mcp.json`, `README.md`, and `docs/OPENAI.md` to the same verified tag, including
   login/status/path/logout, service-account, and read-only/full profile examples.
4. Replace the development-snapshot status only after the stable tag exists and validation
   succeeds. Keep the unpinned GitHub form confined to an explicitly marked development section.
5. Publish release assets/notes only through the agreed workflow and record the commit,
   validation run URLs, and any remaining limitations.

## Pinning scope

A Git ref selects source code. It does not by itself freeze the npm transitive dependency
resolution used by a GitHub installation. The checked-in lockfile makes the repository's
`npm ci` validation repeatable; stricter distribution reproducibility needs a separately
designed artifact and dependency strategy.
