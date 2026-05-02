import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

/** Default: supabase-test Inbucket UI/API port (+10 from dev 54324). */
const DEFAULT_SMTP_CAPTURE_BASE_URL = "http://127.0.0.1:54334";

const getLatestConfirmationLinkParamsSchema = z.object({
  email: z.string().min(1),
  timeoutMs: z.number().int().nonnegative().optional(),
  baseUrl: z.string().min(1).optional(),
});

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type MailpitMessageSummary = { ID?: string };

type MailpitMessagesSearchResponse = {
  messages?: MailpitMessageSummary[];
};

type MailpitMessageBody = {
  Text?: string;
  HTML?: string;
};

type InbucketLatestMessage = {
  body?: { text?: string; html?: string };
};

function extractConfirmationUrlFromEmailBody(text: string, html: string): string | null {
  const combined = `${text}\n${html}`;
  const urls = combined.match(/https?:\/\/[^\s<>"']+/g) ?? [];
  const cleaned = urls.map((u) => u.replace(/[),.;>]+$/, ""));
  for (const u of cleaned) {
    if (
      u.includes("token") ||
      u.includes("token_hash") ||
      u.includes("/auth/v1/verify") ||
      u.includes("type=signup") ||
      u.includes("type=email") ||
      u.includes("type=recovery")
    ) {
      return u;
    }
  }
  if (cleaned.length > 0 && cleaned[0] != null) {
    return cleaned[0];
  }
  return null;
}

async function tryInbucketLatestMessage(base: string, email: string): Promise<string | null> {
  const localPart = email.split("@")[0] ?? email;
  const mailboxNames = [localPart, email];
  for (const name of mailboxNames) {
    const messageRes = await fetch(`${base}/api/v1/mailbox/${encodeURIComponent(name)}/latest`);
    if (messageRes.status === 404) {
      continue;
    }
    if (!messageRes.ok) {
      continue;
    }
    const message = (await messageRes.json()) as InbucketLatestMessage;
    const text = message.body?.text ?? "";
    const html = message.body?.html ?? "";
    return extractConfirmationUrlFromEmailBody(text, html);
  }
  return null;
}

async function tryMailpitSearch(base: string, email: string): Promise<string | null> {
  const searchUrl = `${base}/api/v1/search?${new URLSearchParams({ query: `to:${email}`, limit: "5" })}`;
  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) {
    return null;
  }
  const searchData = (await searchRes.json()) as MailpitMessagesSearchResponse;
  const first = searchData.messages?.[0];
  const messageId = first?.ID;
  if (!messageId) {
    return null;
  }
  const messageRes = await fetch(`${base}/api/v1/message/${encodeURIComponent(messageId)}`);
  if (!messageRes.ok) {
    return null;
  }
  const message = (await messageRes.json()) as MailpitMessageBody;
  const text = message.Text ?? "";
  const html = message.HTML ?? "";
  return extractConfirmationUrlFromEmailBody(text, html);
}

/**
 * Polls the local SMTP capture service (Inbucket for Supabase CLI, or Mailpit) and returns
 * the first Supabase-style confirmation URL in the latest message body.
 */
export async function getLatestConfirmationLink(parameters: { email: string; timeoutMs?: number; baseUrl?: string }): Promise<string> {
  validateWithSchemaOrThrow(parameters, getLatestConfirmationLinkParamsSchema, "Invalid parameters");

  const { email, timeoutMs = 10_000, baseUrl = DEFAULT_SMTP_CAPTURE_BASE_URL } = parameters;
  const base = baseUrl.replace(/\/$/, "");
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const fromInbucket = await tryInbucketLatestMessage(base, email);
    if (fromInbucket) {
      return fromInbucket;
    }
    const fromMailpit = await tryMailpitSearch(base, email);
    if (fromMailpit) {
      return fromMailpit;
    }
    await delay(400);
  }

  throw new Error(`No confirmation link for ${email} within ${timeoutMs}ms`);
}
