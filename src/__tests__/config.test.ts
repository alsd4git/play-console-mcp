import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("config", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY", "");
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "");
    vi.stubEnv("GOOGLE_PLAY_PACKAGE_NAME", "");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_DESTRUCTIVE", "");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_WRITES", "");
    vi.stubEnv("GOOGLE_PLAY_DEVELOPER_ID", "");
    vi.stubEnv("GOOGLE_PLAY_AUTH_MODE", "auto");
    vi.stubEnv("GOOGLE_PLAY_PROFILE", "");
    vi.stubEnv("GOOGLE_PLAY_READ_ONLY", "");
    vi.stubEnv("GOOGLE_OAUTH_TOKEN_PATH", "/tmp/nonexistent-google-oauth.json");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("defaults to local OAuth when no service account is configured", async () => {
    const { config } = await import("../config.js");
    expect(config.authMode).toBe("oauth");
    expect(config.oauthTokenPath).toBe("/tmp/nonexistent-google-oauth.json");
  });

  it("never enables writes for the readonly profile", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_PLAY_PROFILE", "readonly");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_WRITES", "1");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_DESTRUCTIVE", "1");
    const { config } = await import("../config.js");
    expect(config.allowWrites).toBe(false);
    expect(config.allowDestructive).toBe(false);
  });

  it("accepts an inline service account key", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY", '{"client_email":"a@b.c","private_key":"k"}');
    const { client, reportingClient } = await import("../config.js");
    expect(client.baseUrl).toContain("androidpublisher.googleapis.com");
    expect(reportingClient.baseUrl).toContain("playdeveloperreporting.googleapis.com");
  });

  it("accepts a key path and an optional default package name", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    vi.stubEnv("GOOGLE_PLAY_PACKAGE_NAME", "com.acme.app");
    const { config } = await import("../config.js");
    expect(config.packageName).toBe("com.acme.app");
    expect(config.transport).toBe("stdio");
  });

  it("reads an optional default developer account id", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    vi.stubEnv("GOOGLE_PLAY_DEVELOPER_ID", " 123 ");
    const { config } = await import("../config.js");
    expect(config.developerId).toBe("123");
  });

  it("leaves the package name undefined when unset", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    const { config } = await import("../config.js");
    expect(config.packageName).toBeUndefined();
  });

  it("keeps write tools disabled unless explicitly opted in", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    const { config } = await import("../config.js");
    expect(config.allowWrites).toBe(false);
  });

  it("enables write tools for 1, true and yes", async () => {
    for (const value of ["1", "true", "TRUE", "yes"]) {
      vi.resetModules();
      vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
      vi.stubEnv("GOOGLE_PLAY_ALLOW_WRITES", value);
      const { config } = await import("../config.js");
      expect(config.allowWrites).toBe(true);
      expect(config.allowDestructive).toBe(false);
    }
  });

  it("ignores other values for the writes flag", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_WRITES", "0");
    const { config } = await import("../config.js");
    expect(config.allowWrites).toBe(false);
  });

  it("does not enable writes from the destructive flag alone and warns about it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_DESTRUCTIVE", "true");
    const { config } = await import("../config.js");
    expect(config.allowWrites).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("GOOGLE_PLAY_ALLOW_WRITES"));
  });

  it("keeps destructive tools disabled unless explicitly opted in", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    const { config } = await import("../config.js");
    expect(config.allowDestructive).toBe(false);
  });

  it("enables destructive tools for 1, true and yes", async () => {
    for (const value of ["1", "true", "TRUE", "yes"]) {
      vi.resetModules();
      vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
      vi.stubEnv("GOOGLE_PLAY_ALLOW_WRITES", "true");
      vi.stubEnv("GOOGLE_PLAY_ALLOW_DESTRUCTIVE", value);
      const { config } = await import("../config.js");
      expect(config.allowDestructive).toBe(true);
    }
  });

  it("ignores other values for the destructive flag", async () => {
    vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_KEY_PATH", "/tmp/service-account.json");
    vi.stubEnv("GOOGLE_PLAY_ALLOW_DESTRUCTIVE", "0");
    const { config } = await import("../config.js");
    expect(config.allowDestructive).toBe(false);
  });
});
