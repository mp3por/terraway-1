/// <reference types="vitest/globals" />
/**
 * replaceAvatarServerRouteProvider Tests
 *
 * Tests the provider that replaces a user's avatar in Supabase Storage.
 * Verifies:
 * - Removes old avatar files (all allowed extensions)
 * - Uploads new file with correct path and upsert option
 * - Returns public URL with cache-busting timestamp
 * - Throws on remove error
 * - Throws on upload error
 * - Throws ValidationError on invalid params
 */
import { ValidationError } from "@shared/errors/validation_error";
import { ALLOWED_EXTENSIONS } from "@shared/validations/avatar_body_schema";
import { replaceAvatarServerRouteProvider } from "./replace_avatar_server_route_provider";

function makeMockRouteClient({
  removeError = null,
  uploadError = null,
  publicUrl = "https://storage.example.com/avatars/user-1/avatar.png",
}: {
  removeError?: unknown;
  uploadError?: unknown;
  publicUrl?: string;
} = {}) {
  const remove = vi.fn().mockResolvedValue({ error: removeError });
  const upload = vi.fn().mockResolvedValue({ error: uploadError });
  const getPublicUrl = vi.fn().mockReturnValue({ data: { publicUrl } });
  const from = vi.fn().mockReturnValue({ remove, upload, getPublicUrl });
  return { storage: { from }, from, remove, upload, getPublicUrl };
}

function makeFile(name: string): File {
  return new File(["data"], name, { type: "image/png" });
}

describe("replaceAvatarServerRouteProvider", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(1234567890);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("removes old avatar files for all allowed extensions", async () => {
    const mock = makeMockRouteClient();
    await replaceAvatarServerRouteProvider({
      routeClient: mock as never,
      userId: "user-1",
      file: makeFile("photo.png"),
    });

    const expectedPaths = ALLOWED_EXTENSIONS.map((ext) => `user-1/avatar.${ext}`);
    expect(mock.remove).toHaveBeenCalledWith(expectedPaths);
  });

  it("uploads the new file with correct path and upsert option", async () => {
    const mock = makeMockRouteClient();
    const file = makeFile("photo.png");
    await replaceAvatarServerRouteProvider({
      routeClient: mock as never,
      userId: "user-1",
      file,
    });

    expect(mock.upload).toHaveBeenCalledWith("user-1/avatar.png", file, { upsert: true });
  });

  it("returns public URL with cache-busting timestamp", async () => {
    const mock = makeMockRouteClient({ publicUrl: "https://cdn.example.com/avatars/user-1/avatar.jpg" });
    const result = await replaceAvatarServerRouteProvider({
      routeClient: mock as never,
      userId: "user-1",
      file: makeFile("photo.jpg"),
    });

    expect(result).toBe("https://cdn.example.com/avatars/user-1/avatar.jpg?t=1234567890");
  });

  it("extracts file extension from file name", async () => {
    const mock = makeMockRouteClient();
    await replaceAvatarServerRouteProvider({
      routeClient: mock as never,
      userId: "user-1",
      file: makeFile("my-photo.webp"),
    });

    expect(mock.upload).toHaveBeenCalledWith("user-1/avatar.webp", expect.any(File), { upsert: true });
    expect(mock.getPublicUrl).toHaveBeenCalledWith("user-1/avatar.webp");
  });

  it("throws on remove error", async () => {
    const mock = makeMockRouteClient({ removeError: new Error("Remove failed") });
    await expect(
      replaceAvatarServerRouteProvider({
        routeClient: mock as never,
        userId: "user-1",
        file: makeFile("photo.png"),
      })
    ).rejects.toThrow("Remove failed");
    expect(mock.upload).not.toHaveBeenCalled();
  });

  it("throws on upload error", async () => {
    const mock = makeMockRouteClient({ uploadError: new Error("Upload failed") });
    await expect(
      replaceAvatarServerRouteProvider({
        routeClient: mock as never,
        userId: "user-1",
        file: makeFile("photo.png"),
      })
    ).rejects.toThrow("Upload failed");
  });

  it("throws ValidationError on invalid params", async () => {
    await expect(replaceAvatarServerRouteProvider({ routeClient: null, userId: "", file: null } as never)).rejects.toThrow(ValidationError);
  });

  it("calls storage.from with avatars bucket", async () => {
    const mock = makeMockRouteClient();
    await replaceAvatarServerRouteProvider({
      routeClient: mock as never,
      userId: "user-1",
      file: makeFile("photo.png"),
    });

    // from() should be called for remove, upload, and getPublicUrl
    expect(mock.from).toHaveBeenCalledWith("avatars");
    expect(mock.from.mock.calls.length).toBe(3);
  });
});
