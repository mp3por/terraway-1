/// <reference types="vitest/globals" />
/**
 * avatarBodySchema Tests
 *
 * Tests the avatar upload validation schema with file type, size, and extension checks.
 * Verifies:
 * - Valid image file passes
 * - Non-File value fails
 * - Non-image file type fails
 * - Oversized file fails
 * - Invalid file extension fails
 * - Valid extensions: jpg, jpeg, png, gif, webp
 */
import { avatarBodySchema, MAX_FILE_SIZE } from "./avatar_body_schema";

function makeFile(name: string, type: string, size?: number): File {
  const content = size ? new Uint8Array(size) : new Uint8Array([1, 2, 3]);
  return new File([content], name, { type });
}

describe("avatarBodySchema", () => {
  it("passes with valid jpg image", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.jpg", "image/jpeg") });
    expect(result.success).toBe(true);
  });

  it("passes with valid png image", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.png", "image/png") });
    expect(result.success).toBe(true);
  });

  it("passes with valid gif image", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.gif", "image/gif") });
    expect(result.success).toBe(true);
  });

  it("passes with valid webp image", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.webp", "image/webp") });
    expect(result.success).toBe(true);
  });

  it("passes with valid jpeg extension", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.jpeg", "image/jpeg") });
    expect(result.success).toBe(true);
  });

  it("fails when avatar is not a File", () => {
    const result = avatarBodySchema.safeParse({ avatar: "not-a-file" });
    expect(result.success).toBe(false);
  });

  it("fails when avatar is null", () => {
    const result = avatarBodySchema.safeParse({ avatar: null });
    expect(result.success).toBe(false);
  });

  it("fails when file type is not an image", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("doc.pdf", "application/pdf") });
    expect(result.success).toBe(false);
  });

  it("fails when file exceeds max size", () => {
    const result = avatarBodySchema.safeParse({
      avatar: makeFile("big.jpg", "image/jpeg", MAX_FILE_SIZE + 1),
    });
    expect(result.success).toBe(false);
  });

  it("passes when file is exactly at max size", () => {
    const result = avatarBodySchema.safeParse({
      avatar: makeFile("exact.jpg", "image/jpeg", MAX_FILE_SIZE),
    });
    expect(result.success).toBe(true);
  });

  it("fails when file extension is invalid", () => {
    const result = avatarBodySchema.safeParse({ avatar: makeFile("photo.bmp", "image/bmp") });
    expect(result.success).toBe(false);
  });

  it("fails with extra unrecognized keys (strict)", () => {
    const result = avatarBodySchema.safeParse({
      avatar: makeFile("photo.jpg", "image/jpeg"),
      extra: "field",
    });
    expect(result.success).toBe(false);
  });
});
