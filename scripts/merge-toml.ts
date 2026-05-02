#!/usr/bin/env tsx

/**
 * TOML Merge Script
 *
 * Merges two TOML configuration files with deep merging support.
 * The override file values take precedence over the base file values.
 * Arrays are completely replaced (not concatenated).
 *
 * Usage: tsx merge-toml.ts <base-file> <override-file>
 * Output: Merged TOML to stdout
 *
 * Exit codes:
 *   0 - Success
 *   1 - Error (missing args, file not found, invalid TOML, etc.)
 */

import { readFileSync } from "node:fs";
import { parse, stringify } from "smol-toml";
import deepmerge from "deepmerge";

/**
 * Generic TOML configuration object type
 * Supports nested objects and various value types
 */
type TomlValue = string | number | boolean | Date | TomlValue[] | { [key: string]: TomlValue };

interface TomlConfig {
  [key: string]: TomlValue;
}

/**
 * Custom array merge strategy: completely replace arrays
 * @param _destinationArray - The base array (ignored)
 * @param sourceArray - The override array
 * @returns The override array
 */
function overwriteArrayMerge<T>(_destinationArray: T[], sourceArray: T[]): T[] {
  return sourceArray;
}

/**
 * Parse a TOML file and return the parsed object
 * @param filePath - Path to the TOML file
 * @returns Parsed TOML object
 * @throws Error if file cannot be read or parsed
 */
function parseTomlFile(filePath: string): TomlConfig {
  let content: string;
  try {
    content = readFileSync(filePath, "utf8");
  } catch (err) {
    const error = err as NodeJS.ErrnoException;
    throw new Error(`Failed to read file "${filePath}": ${error.message}`);
  }

  try {
    return parse(content) as TomlConfig;
  } catch (err) {
    const error = err as Error;
    throw new Error(`Failed to parse TOML in "${filePath}": ${error.message}`);
  }
}

/**
 * Validate that the merged result can be serialized back to valid TOML
 * @param merged - The merged configuration object
 * @returns The stringified TOML
 * @throws Error if serialization fails
 */
function validateAndStringify(merged: TomlConfig): string {
  let result: string;
  try {
    result = stringify(merged);
  } catch (err) {
    const error = err as Error;
    throw new Error(`Failed to serialize merged config to TOML: ${error.message}`);
  }

  // Validate by re-parsing
  try {
    parse(result);
  } catch (err) {
    const error = err as Error;
    throw new Error(`Merged TOML validation failed: ${error.message}`);
  }

  return result;
}

/**
 * Merge two TOML configurations
 * @param base - Base configuration object
 * @param override - Override configuration object
 * @returns Merged configuration object
 */
function mergeConfigs(base: TomlConfig, override: TomlConfig): TomlConfig {
  return deepmerge(base, override, {
    arrayMerge: overwriteArrayMerge,
  });
}

/**
 * Main function
 */
function main(): void {
  const args = process.argv.slice(2);

  if (args.length !== 2) {
    console.error("Usage: tsx merge-toml.ts <base-file> <override-file>");
    console.error("Example: tsx merge-toml.ts config.toml config.development.toml");
    process.exit(1);
  }

  const [baseFile, overrideFile] = args as [string, string];

  try {
    // Parse both files
    const baseConfig = parseTomlFile(baseFile);
    const overrideConfig = parseTomlFile(overrideFile);

    // Merge configs (override takes precedence)
    const mergedConfig = mergeConfigs(baseConfig, overrideConfig);

    // Validate and stringify
    const output = validateAndStringify(mergedConfig);

    // Output to stdout
    console.log(output);
  } catch (err) {
    const error = err as Error;
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

// Run main function only when executed directly (not imported)
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  main();
}

// Export functions and types for testing
export { parseTomlFile, mergeConfigs, validateAndStringify, overwriteArrayMerge, type TomlConfig, type TomlValue };
