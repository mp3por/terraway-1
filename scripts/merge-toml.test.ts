#!/usr/bin/env tsx

/**
 * Unit tests for merge-toml.ts
 *
 * Uses Node.js built-in test runner with tsx
 * Run with: tsx --test scripts/merge-toml.test.ts
 */

import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "smol-toml";

import { parseTomlFile, mergeConfigs, validateAndStringify, overwriteArrayMerge, type TomlConfig } from "./merge-toml.js";

// Get the directory of the current file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Test directory for temporary files
const testDir = join(tmpdir(), "merge-toml-tests");

describe("merge-toml", () => {
  beforeEach(() => {
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  describe("overwriteArrayMerge", () => {
    it("should completely replace destination array with source array", () => {
      const destination = [1, 2, 3];
      const source = [4, 5];
      const result = overwriteArrayMerge(destination, source);
      assert.deepStrictEqual(result, [4, 5]);
    });

    it("should return empty array when source is empty", () => {
      const destination = [1, 2, 3];
      const source: number[] = [];
      const result = overwriteArrayMerge(destination, source);
      assert.deepStrictEqual(result, []);
    });

    it("should handle string arrays", () => {
      const destination = ["a", "b"];
      const source = ["x", "y", "z"];
      const result = overwriteArrayMerge(destination, source);
      assert.deepStrictEqual(result, ["x", "y", "z"]);
    });
  });

  describe("parseTomlFile", () => {
    it("should parse a valid TOML file", () => {
      const filePath = join(testDir, "valid.toml");
      writeFileSync(
        filePath,
        `
[auth]
site_url = "http://localhost:3000"
enabled = true
`
      );

      const result = parseTomlFile(filePath);
      const auth = result["auth"] as TomlConfig;
      assert.strictEqual(auth["site_url"], "http://localhost:3000");
      assert.strictEqual(auth["enabled"], true);
    });

    it("should throw error for non-existent file", () => {
      assert.throws(() => parseTomlFile(join(testDir, "nonexistent.toml")), /Failed to read file/);
    });

    it("should throw error for invalid TOML", () => {
      const filePath = join(testDir, "invalid.toml");
      writeFileSync(filePath, "[invalid\nbroken = ");

      assert.throws(() => parseTomlFile(filePath), /Failed to parse TOML/);
    });

    it("should handle nested sections", () => {
      const filePath = join(testDir, "nested.toml");
      writeFileSync(
        filePath,
        `
[auth]
enabled = true

[auth.email]
enable_confirmations = false
max_frequency = "1s"

[auth.rate_limit]
email_sent = 10
`
      );

      const result = parseTomlFile(filePath);
      const auth = result["auth"] as TomlConfig;
      const email = auth["email"] as TomlConfig;
      const rateLimit = auth["rate_limit"] as TomlConfig;

      assert.strictEqual(auth["enabled"], true);
      assert.strictEqual(email["enable_confirmations"], false);
      assert.strictEqual(email["max_frequency"], "1s");
      assert.strictEqual(rateLimit["email_sent"], 10);
    });
  });

  describe("mergeConfigs", () => {
    it("should merge simple objects", () => {
      const base: TomlConfig = { a: 1, b: 2 };
      const override: TomlConfig = { b: 3, c: 4 };
      const result = mergeConfigs(base, override);
      assert.deepStrictEqual(result, { a: 1, b: 3, c: 4 });
    });

    it("should deep merge nested objects", () => {
      const base: TomlConfig = {
        auth: {
          site_url: "http://localhost",
          enabled: true,
          email: {
            enable_confirmations: true,
            max_frequency: "60s",
          },
        },
      };
      const override: TomlConfig = {
        auth: {
          site_url: "https://production.com",
          email: {
            enable_confirmations: false,
          },
        },
      };

      const result = mergeConfigs(base, override);
      const auth = result["auth"] as TomlConfig;
      const email = auth["email"] as TomlConfig;

      assert.strictEqual(auth["site_url"], "https://production.com");
      assert.strictEqual(auth["enabled"], true); // preserved from base
      assert.strictEqual(email["enable_confirmations"], false); // overridden
      assert.strictEqual(email["max_frequency"], "60s"); // preserved from base
    });

    it("should completely replace arrays", () => {
      const base: TomlConfig = {
        auth: {
          additional_redirect_urls: ["http://localhost:3000", "http://127.0.0.1:3000"],
        },
      };
      const override: TomlConfig = {
        auth: {
          additional_redirect_urls: ["https://production.com"],
        },
      };

      const result = mergeConfigs(base, override);
      const auth = result["auth"] as TomlConfig;
      assert.deepStrictEqual(auth["additional_redirect_urls"], ["https://production.com"]);
    });

    it("should handle multiple nested levels", () => {
      const base: TomlConfig = {
        auth: {
          mfa: {
            totp: {
              enroll_enabled: false,
              verify_enabled: false,
            },
          },
        },
      };
      const override: TomlConfig = {
        auth: {
          mfa: {
            totp: {
              enroll_enabled: true,
            },
          },
        },
      };

      const result = mergeConfigs(base, override);
      const auth = result["auth"] as TomlConfig;
      const mfa = auth["mfa"] as TomlConfig;
      const totp = mfa["totp"] as TomlConfig;

      assert.strictEqual(totp["enroll_enabled"], true);
      assert.strictEqual(totp["verify_enabled"], false);
    });
  });

  describe("validateAndStringify", () => {
    it("should stringify a valid object to TOML", () => {
      const obj: TomlConfig = {
        auth: {
          site_url: "http://localhost",
          enabled: true,
        },
      };

      const result = validateAndStringify(obj);
      assert.ok(result.includes("[auth]"));
      assert.ok(result.includes('site_url = "http://localhost"'));
      assert.ok(result.includes("enabled = true"));
    });

    it("should produce re-parseable TOML", () => {
      const obj: TomlConfig = {
        auth: {
          site_url: "http://localhost",
          additional_redirect_urls: ["url1", "url2"],
          email: {
            enable_confirmations: false,
          },
        },
      };

      const tomlString = validateAndStringify(obj);
      const reparsed = parse(tomlString) as TomlConfig;
      const auth = reparsed["auth"] as TomlConfig;
      const email = auth["email"] as TomlConfig;

      assert.strictEqual(auth["site_url"], "http://localhost");
      assert.deepStrictEqual(auth["additional_redirect_urls"], ["url1", "url2"]);
      assert.strictEqual(email["enable_confirmations"], false);
    });
  });

  describe("CLI integration", () => {
    it("should merge two TOML files from command line", () => {
      const baseFile = join(testDir, "base.toml");
      const overrideFile = join(testDir, "override.toml");

      writeFileSync(
        baseFile,
        `
[auth]
site_url = "http://localhost:3000"
additional_redirect_urls = ["http://localhost:3000"]
enabled = true

[auth.email]
enable_confirmations = true
max_frequency = "60s"
`
      );

      writeFileSync(
        overrideFile,
        `
[auth]
site_url = "https://production.com"
additional_redirect_urls = ["https://production.com"]

[auth.email]
enable_confirmations = false
`
      );

      const scriptPath = join(__dirname, "merge-toml.ts");
      const output = execSync(`npx tsx "${scriptPath}" "${baseFile}" "${overrideFile}"`, {
        encoding: "utf8",
      });

      const parsed = parse(output) as TomlConfig;
      const auth = parsed["auth"] as TomlConfig;
      const email = auth["email"] as TomlConfig;

      // Overridden values
      assert.strictEqual(auth["site_url"], "https://production.com");
      assert.deepStrictEqual(auth["additional_redirect_urls"], ["https://production.com"]);
      assert.strictEqual(email["enable_confirmations"], false);

      // Preserved values
      assert.strictEqual(auth["enabled"], true);
      assert.strictEqual(email["max_frequency"], "60s");
    });

    it("should exit with code 1 when base file is missing", () => {
      const overrideFile = join(testDir, "override.toml");
      writeFileSync(overrideFile, "[auth]\nsite_url = 'test'");

      const scriptPath = join(__dirname, "merge-toml.ts");

      assert.throws(
        () => {
          execSync(`npx tsx "${scriptPath}" "${join(testDir, "missing.toml")}" "${overrideFile}"`, {
            encoding: "utf8",
          });
        },
        (err: unknown) => {
          return (err as { status: number }).status === 1;
        }
      );
    });

    it("should exit with code 1 when no arguments provided", () => {
      const scriptPath = join(__dirname, "merge-toml.ts");

      assert.throws(
        () => {
          execSync(`npx tsx "${scriptPath}"`, { encoding: "utf8" });
        },
        (err: unknown) => {
          return (err as { status: number }).status === 1;
        }
      );
    });

    it("should exit with code 1 for invalid TOML", () => {
      const baseFile = join(testDir, "invalid.toml");
      const overrideFile = join(testDir, "override.toml");

      writeFileSync(baseFile, "[broken\ninvalid =");
      writeFileSync(overrideFile, "[auth]\nsite_url = 'test'");

      const scriptPath = join(__dirname, "merge-toml.ts");

      assert.throws(
        () => {
          execSync(`npx tsx "${scriptPath}" "${baseFile}" "${overrideFile}"`, {
            encoding: "utf8",
          });
        },
        (err: unknown) => {
          return (err as { status: number }).status === 1;
        }
      );
    });
  });

  describe("real config files simulation", () => {
    it("should correctly merge Supabase-style configs", () => {
      const baseFile = join(testDir, "config.toml");
      const devFile = join(testDir, "config.development.toml");

      // Simulated base config (simplified)
      writeFileSync(
        baseFile,
        `
project_id = "my-project"

[auth]
enabled = true
site_url = "http://127.0.0.1:3000"
additional_redirect_urls = ["https://127.0.0.1:3000"]
jwt_expiry = 3600
enable_signup = true
minimum_password_length = 6

[auth.email]
enable_signup = true
double_confirm_changes = true
enable_confirmations = false
max_frequency = "1s"

[auth.rate_limit]
email_sent = 2
sign_in_sign_ups = 30
`
      );

      // Development overrides
      writeFileSync(
        devFile,
        `
[auth]
site_url = "https://development.example.com"
additional_redirect_urls = ["https://development.example.com"]

[auth.email]
enable_confirmations = false
max_frequency = "1s"

[auth.rate_limit]
email_sent = 10
sign_in_sign_ups = 100
`
      );

      const base = parseTomlFile(baseFile);
      const override = parseTomlFile(devFile);
      const merged = mergeConfigs(base, override);
      const output = validateAndStringify(merged);
      const result = parse(output) as TomlConfig;
      const auth = result["auth"] as TomlConfig;
      const email = auth["email"] as TomlConfig;
      const rateLimit = auth["rate_limit"] as TomlConfig;

      // Check overridden values
      assert.strictEqual(auth["site_url"], "https://development.example.com");
      assert.deepStrictEqual(auth["additional_redirect_urls"], ["https://development.example.com"]);
      assert.strictEqual(rateLimit["email_sent"], 10);
      assert.strictEqual(rateLimit["sign_in_sign_ups"], 100);

      // Check preserved values
      assert.strictEqual(result["project_id"], "my-project");
      assert.strictEqual(auth["enabled"], true);
      assert.strictEqual(auth["jwt_expiry"], 3600);
      assert.strictEqual(auth["enable_signup"], true);
      assert.strictEqual(auth["minimum_password_length"], 6);
      assert.strictEqual(email["enable_signup"], true);
      assert.strictEqual(email["double_confirm_changes"], true);
    });
  });
});
