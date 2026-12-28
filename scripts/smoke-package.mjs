import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const npmCli = process.env.npm_execpath;
assert(npmCli, "Run this check with npm run test:package.");
const projectDirectory = process.cwd();
const { name } = JSON.parse(readFileSync(join(projectDirectory, "package.json"), "utf8"));
const temporaryDirectory = mkdtempSync(join(tmpdir(), "play-console-package-"));
const environment = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith("GOOGLE_")),
);

function npm(args, cwd = projectDirectory) {
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd,
    env: environment,
    encoding: "utf8",
    timeout: 60_000,
    stdio: ["ignore", "pipe", "inherit"],
  });
}

try {
  const result = JSON.parse(
    npm(["pack", "--ignore-scripts", "--json", "--pack-destination", temporaryDirectory]),
  );
  // npm 12 keys the pack result by package name. Earlier versions return an array.
  const packages = Object.values(result);
  assert.equal(packages.length, 1);
  const [packed] = packages;
  assert.equal(packed.name, name);
  const paths = new Set(packed.files.map(({ path }) => path));
  for (const required of [
    "dist/index.js",
    "dist/cli.js",
    "dist/play/oauth.js",
    "dist/tool-policy.js",
    ".mcp.json",
    ".codex-plugin/plugin.json",
    "docs/OPENAI.md",
  ]) {
    assert(paths.has(required), `Missing packaged file: ${required}`);
  }
  assert(![...paths].some((path) => path.startsWith("dist/__tests__/")));

  const installationDirectory = join(temporaryDirectory, "installed");
  mkdirSync(installationDirectory);
  npm(
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--package-lock=false",
      join(temporaryDirectory, packed.filename),
    ],
    installationDirectory,
  );
  const installed = JSON.parse(
    readFileSync(join(installationDirectory, "node_modules", name, "package.json"), "utf8"),
  );
  assert.equal(installed.name, name);
  assert.equal(installed.private, true, "The fork must remain blocked from npm publication");
  assert.equal(installed.bin["play-console-mcp"], "dist/index.js");

  const launcher = JSON.parse(
    readFileSync(join(installationDirectory, "node_modules", name, ".mcp.json"), "utf8"),
  ).mcpServers["play-console"];
  assert.equal(launcher.command, "npx");
  assert.deepEqual(launcher.args.slice(0, -1), ["-y", "--allow-git=root"]);
  assert.match(
    launcher.args.at(-1),
    /^github:alsd4git\/play-console-mcp#(?:[a-f0-9]{40}|v\d+\.\d+\.\d+-alsd\.[1-9]\d*)$/,
  );
  assert.equal(launcher.env.GOOGLE_PLAY_PROFILE, "readonly");

  const help = npm(
    ["exec", "--offline", "--", "play-console-mcp", "--help"],
    installationDirectory,
  );
  assert.match(help, /Start the MCP server over stdio/);
  assert.match(help, /Manage local Google OAuth credentials/);
  const authHelp = npm(
    ["exec", "--offline", "--", "play-console-mcp", "auth", "--help"],
    installationDirectory,
  );
  assert.match(authHelp, /Google Play Console OAuth commands/);
  assert.match(authHelp, /auth login --client/);
  console.log("Packed CLI, OAuth help, and fork metadata verified without Google credentials.");
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
