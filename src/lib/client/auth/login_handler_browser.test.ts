/// <reference types="vitest/globals" />
/**
 * Login Handler Unit Tests
 *
 * Tests that getMergeTokenForAnonymous, mergeDataWithToken, and performLogin
 * behave correctly. performLogin uses apiClient and supabase; we mock apiClient
 * and pass a mock supabase.
 */
const { mockApiClientPost } = vi.hoisted(() => ({
  mockApiClientPost: vi.fn(),
}));

vi.mock("@client/api/client", () => ({
  apiClient: { post: mockApiClientPost },
}));

import { getMergeTokenForAnonymous, mergeDataWithToken, performLogin } from "./login_handler_browser";

describe("getMergeTokenForAnonymous", () => {
  it("returns null when isAnonymous is false", async () => {
    const result = await getMergeTokenForAnonymous({ isAnonymous: false });

    expect(result).toBeNull();
    expect(mockApiClientPost).not.toHaveBeenCalled();
  });

  it("returns token when isAnonymous is true and apiPost resolves", async () => {
    mockApiClientPost.mockResolvedValue({ data: { data: { token: "merge-token-123" } } });

    const result = await getMergeTokenForAnonymous({ isAnonymous: true });

    expect(result).toBe("merge-token-123");
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-token");
  });

  it("returns null when isAnonymous is true and apiPost rejects", async () => {
    mockApiClientPost.mockRejectedValue(new Error("Network error"));

    const result = await getMergeTokenForAnonymous({ isAnonymous: true });

    expect(result).toBeNull();
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-token");
  });
});

describe("mergeDataWithToken", () => {
  it("calls apiPost with correct URL and body", async () => {
    mockApiClientPost.mockResolvedValue(undefined);

    await mergeDataWithToken({ token: "token-xyz" });

    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-data", { token: "token-xyz" });
  });

  it("does not throw when apiPost rejects", async () => {
    mockApiClientPost.mockRejectedValue(new Error("Merge failed"));

    await expect(mergeDataWithToken({ token: "token" })).resolves.toBeUndefined();
  });
});

describe("performLogin", () => {
  const data = { email: "test@example.com", password: "password123" };

  beforeEach(() => {
    mockApiClientPost.mockReset();
  });

  it("returns success false with error when signInWithPassword returns error", async () => {
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: { message: "Invalid credentials" } });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    const result = await performLogin({ data, isAnonymous: false, supabase });

    expect(result).toEqual({ success: false, error: "Invalid credentials" });
    expect(mockSignInWithPassword).toHaveBeenCalledWith({ email: "test@example.com", password: "password123" });
    expect(mockApiClientPost).not.toHaveBeenCalled();
  });

  it("returns success true when sign-in succeeds", async () => {
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    const result = await performLogin({ data, isAnonymous: false, supabase });

    expect(result).toEqual({ success: true });
    expect(mockSignInWithPassword).toHaveBeenCalledWith({ email: "test@example.com", password: "password123" });
    expect(mockApiClientPost).not.toHaveBeenCalled();
  });

  it("calls apiClient.post for merge-token when isAnonymous is true", async () => {
    mockApiClientPost.mockResolvedValue({ data: { data: { token: "token" } } });
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    await performLogin({ data, isAnonymous: true, supabase });

    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-token");
  });

  it("does not call apiClient.post for merge-token when isAnonymous is false", async () => {
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    await performLogin({ data, isAnonymous: false, supabase });

    expect(mockApiClientPost).not.toHaveBeenCalled();
  });

  it("calls apiClient.post for merge-data when merge token exists", async () => {
    mockApiClientPost.mockResolvedValueOnce({ data: { data: { token: "merge-token-abc" } } }).mockResolvedValueOnce(undefined);
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    const result = await performLogin({ data, isAnonymous: true, supabase });

    expect(result).toEqual({ success: true });
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-token");
    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/merge-data", { token: "merge-token-abc" });
  });

  it("returns success true even when mergeData fails (best-effort)", async () => {
    mockApiClientPost.mockResolvedValueOnce({ data: { data: { token: "token" } } }).mockRejectedValueOnce(new Error("Merge failed"));
    const mockSignInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const supabase = { auth: { signInWithPassword: mockSignInWithPassword } } as any;

    const result = await performLogin({ data, isAnonymous: true, supabase });

    expect(result).toEqual({ success: true });
  });
});
