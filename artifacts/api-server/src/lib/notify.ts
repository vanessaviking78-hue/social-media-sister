import nodemailer from "nodemailer";
import { logger } from "./logger";

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
    secure: false,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

/**
 * Sends a post success/fail notification to NOTIFY_EMAIL.
 * Fire-and-forget: never throws, never blocks the posting flow.
 */
export async function notifyPostResult(opts: {
  ok: boolean;
  clientName: string;
  postType: string;
  detail?: string;
  igOk?: boolean;
  fbOk?: boolean;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "client";
  const type = opts.postType || "post";
  const hasPlatformDetail = opts.igOk !== undefined || opts.fbOk !== undefined;
  const platformParts = [
    opts.fbOk !== undefined ? `Facebook: ${opts.fbOk ? "posted" : "failed"}` : null,
    opts.igOk !== undefined ? `Instagram: ${opts.igOk ? "posted" : "failed"}` : null,
  ].filter(Boolean);
  const platformSummary = platformParts.join(", ");
  const subject = hasPlatformDetail
    ? `${opts.ok ? "Posted" : "Post FAILED"}: ${client} (${type}) — ${platformSummary}`
    : opts.ok
      ? `Posted: ${client} (${type})`
      : `Post FAILED: ${client} (${type})`;
  const lines = [
    hasPlatformDetail
      ? `${type} for ${client} — ${platformSummary}.`
      : opts.ok
        ? `A ${type} just posted for ${client}.`
        : `A ${type} failed to post for ${client}.`,
    "",
    opts.detail ? `Details: ${opts.detail}` : "",
    "",
    "Social Media Sister",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Post-result notification email failed");
  }
}

/**
 * Sends a notification to NOTIFY_EMAIL whenever a client submits something
 * through their portal (before/after, selfie, review, post request, onboarding).
 * Fire-and-forget: never throws, never blocks the submit flow.
 */
export async function notifySubmission(opts: {
  clientName: string;
  kind: string;
  submitterName?: string;
  story?: string;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "A client";
  const kind = (opts.kind || "something").trim() || "something";
  const who = opts.submitterName ? ` (from ${opts.submitterName})` : "";
  const subject = kind === "Getting to know you form" ? `${client} filled in Getting to know you` : `New ${kind} from ${client}`;
  const isProfile = kind === "Getting to know you form";
  const lines = [
    isProfile ? `${client} just filled in the Getting to know you form${who}.` : `${client} just sent you a ${kind} through their portal${who}.`,
    "",
    opts.story ? (isProfile ? opts.story : `They said: ${opts.story}`) : "",
    "",
    isProfile ? "Open Getting to know you on the Hub to see their answers." : "Open your Before & After Inbox to see it.",
    "",
    "The CyberSuite",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Submission notification email failed");
  }
}

/**
 * Sends a notification to NOTIFY_EMAIL whenever a client comments on one of
 * Vanessa's rants from their portal. Fire-and-forget: never throws, never
 * blocks the comment submission itself.
 */
export async function notifyRantComment(opts: {
  clientName: string;
  postTitle?: string;
  comment: string;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "A client";
  const subject = `${client} commented on ${opts.postTitle ? `"${opts.postTitle}"` : "one of your rants"}`;
  const lines = [
    `${client} just left a comment on ${opts.postTitle ? `"${opts.postTitle}"` : "one of your rants"}.`,
    "",
    `They said: ${opts.comment}`,
    "",
    "The CyberSuite",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Rant comment notification email failed");
  }
}

export async function notifyBrainstormBooking(opts: {
  clientName: string;
  slotStart: Date;
  slotEnd: Date;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "A client";
  const dateLabel = opts.slotStart.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
  const timeLabel = `${opts.slotStart.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })} - ${opts.slotEnd.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}`;
  const subject = `${client} booked a Brainstorm call - ${dateLabel}`;
  const lines = [
    `${client} just booked a Brainstorm call with you.`,
    "",
    `${dateLabel}, ${timeLabel}`,
    "",
    "It's on your Google Calendar already if it's connected.",
    "",
    "The CyberSuite",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Brainstorm booking notification email failed");
  }
}

/**
 * Sends a notification to NOTIFY_EMAIL whenever a client downloads a post's
 * images from their portal. Fire-and-forget: never throws, never blocks the
 * download itself, which happens entirely client side regardless of whether
 * this email ever lands.
 */
export async function notifyDownload(opts: {
  clientName: string;
  title?: string;
  fileCount?: number;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "A client";
  const count = opts.fileCount && opts.fileCount > 0 ? opts.fileCount : 1;
  const subject = `${client} downloaded content from their portal`;
  const lines = [
    `${client} just downloaded ${count} image${count === 1 ? "" : "s"} from their portal.`,
    "",
    opts.title ? `From: "${opts.title}"` : "",
    "",
    "The CyberSuite",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Download notification email failed");
  }
}

/**
 * Sends a notification to NOTIFY_EMAIL whenever a client rejects an
  * already-scheduled upcoming post from their portal, with their reason.
   * Fire-and-forget: never throws, never blocks the reject flow.
    */
export async function notifyReject(opts: {
    clientName: string;
    title: string;
    reason: string;
}): Promise<void> {
    const to = process.env.NOTIFY_EMAIL;
    if (!to) return;
    const transporter = getTransporter();
    if (!transporter) return;
    const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
    const client = opts.clientName || "A client";
    const subject = `${client} rejected a scheduled post`;
    const lines = [
          `${client} just rejected "${opts.title}" from their upcoming content.`,
          "",
          `Their reason: ${opts.reason}`,
          "",
          "It's been pulled from the schedule and won't go out.",
          "",
          "The CyberSuite",
        ].filter(Boolean);
    try {
          await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
    } catch (err) {
          logger.warn({ err }, "Reject notification email failed");
    }
}

/**
 * Sends a one-off test email to NOTIFY_EMAIL so the user can confirm
 * the notification pipeline works without waiting for a real post.
 */
export async function sendTestEmail(): Promise<{ ok: boolean; error?: string; to?: string }> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return { ok: false, error: "NOTIFY_EMAIL is not set in the environment." };
  const transporter = getTransporter();
  if (!transporter) return { ok: false, error: "SMTP is not configured (SMTP_HOST, SMTP_USER or SMTP_PASS missing)." };
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  try {
    await transporter.sendMail({
      from,
      to,
      subject: "Test: Social Media Sister notifications are working",
      text: [
        "This is a test from your CyberSuite.",
        "",
        "If you can read this, your post success and failure notifications are set up correctly.",
        "",
        "Social Media Sister",
      ].join("\n"),
    });
    return { ok: true, to };
  } catch (err) {
    logger.warn({ err }, "Test notification email failed");
    return { ok: false, error: err instanceof Error ? err.message : "Unknown error sending email." };
  }
}


/**
 * Cheap heuristic for spotting Meta/Facebook "your token or connection is
 * broken" errors inside an API error message, as opposed to a one-off post
 * failure (bad image URL, rate limit, etc.). This matters because a broken
 * token means EVERY future post for that client will keep failing silently
 * until someone reconnects it — that's the case that deserves a loud,
 * distinct alert rather than blending into the normal failure emails.
 */
export function isMetaTokenError(message: string): boolean {
  const m = (message || "").toLowerCase();
  return (
    m.includes("error validating access token") ||
    m.includes("session has expired") ||
    (m.includes("access token") && m.includes("expired")) ||
    m.includes("invalid oauth") ||
    m.includes("oauthexception") ||
    m.includes("has not authorized application") ||
    m.includes("token is invalid") ||
    m.includes("malformed access token") ||
    m.includes("cannot parse access token") ||
    m.includes("application does not have permission") ||
    m.includes("user is enrolled in a blocking") ||
    m.includes("permissions error")
  );
}

// In-memory per-client cooldown so a burst of failed posts (e.g. a whole
// broadcast batch hitting a dead token) sends one clear alert, not one email
// per failed post. Resets on deploy — acceptable, since a still-broken
// connection will simply alert again next time something tries to post.
const reconnectAlertedAt = new Map<string, number>();
const RECONNECT_ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours

/**
 * Sends a distinct, unmissable "this client's Meta connection is broken and
 * needs reconnecting" email — separate from the routine post success/fail
 * notifications — so it doesn't get lost in the noise of everyday activity.
 * Rate-limited per client via reconnectAlertedAt. Fire-and-forget: never
 * throws, never blocks the posting flow.
 */
export async function notifyReconnectionNeeded(opts: {
  clientName: string;
  presetId: number;
  detail: string;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const key = String(opts.presetId);
  const now = Date.now();
  const last = reconnectAlertedAt.get(key);
  if (last && now - last < RECONNECT_ALERT_COOLDOWN_MS) return;
  reconnectAlertedAt.set(key, now);
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const client = opts.clientName || "A client";
  const subject = `RECONNECT NEEDED: ${client}'s Meta connection has broken`;
  const lines = [
    `${client}'s Facebook/Instagram connection looks broken. Posts for this client will keep failing until it's reconnected.`,
    "",
    `Error from Meta: ${opts.detail}`,
    "",
    "Go to Client Presets and reconnect this client's account.",
    "",
    "The CyberSuite",
  ].filter(Boolean);
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Reconnection alert email failed");
  }
}

/**
 * Emails NOTIFY_EMAIL when a free sample has been built (or has failed), with
 * a link to open it in the Free Sample tool. Fire-and-forget: never throws.
 */
export async function notifySampleReady(opts: {
  clinicName: string;
  handle?: string;
  link: string;
  ok: boolean;
  detail?: string;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const who = `${opts.clinicName}${opts.handle ? ` (@${opts.handle.replace(/^@/, "")})` : ""}`;
  const subject = opts.ok ? `Sample ready: ${opts.clinicName}` : `Sample FAILED: ${opts.clinicName}`;
  const lines = [
    opts.ok ? `The free sample for ${who} is ready for you to look at.` : `The free sample for ${who} did not finish building.`,
    "",
    opts.detail ? `Details: ${opts.detail}` : "",
    opts.ok ? "Open it, check it, then publish it to get the link for the clinic, or send it to a client's Client Bank:" : "Open it in the tool to try again:",
    opts.link,
    "",
    "Social Media Sister",
  ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""));
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Sample ready notification email failed");
  }
}

/**
 * Emails NOTIFY_EMAIL when someone asks for their 10 free posts on the public form,
 * so Vanessa can look at them and decide whether to build and send the link.
 * Fire-and-forget: never throws.
 */
export async function notifyTenFreeRequest(opts: {
  clinicName: string;
  clinicianName?: string;
  handle?: string;
  email: string;
  area?: string;
  website?: string;
  whatsapp?: string;
  link: string;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const who = `${opts.clinicName}${opts.clinicianName ? ` (${opts.clinicianName})` : ""}`;
  const lines = [
    `${who} has asked for their free posts.`,
    "",
    `Email: ${opts.email}`,
    opts.handle ? `Instagram: @${opts.handle.replace(/^@/, "")}` : "",
    opts.area ? `Area: ${opts.area}` : "",
    opts.website ? `Website: ${opts.website}` : "",
    opts.whatsapp ? `WhatsApp: ${opts.whatsapp}` : "",
    "",
    "Have a look at them, and if they are a good fit, build their posts and send them their private link:",
    opts.link,
    "",
    "The CyberSuite",
  ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""));
  try {
    await transporter.sendMail({ from, to, subject: `Free posts request: ${opts.clinicName}`, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Ten free request notification email failed");
  }
}

/** A plain email to NOTIFY_EMAIL, for things like "your AI credits look low". Never throws. */
export async function notifyOwner(subject: string, text: string): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  try {
    await transporter.sendMail({ from: process.env.EMAIL_FROM || process.env.SMTP_USER, to, subject, text });
  } catch (err) {
    logger.warn({ err }, "Owner notification email failed");
  }
}

/**
 * Digest email for the client inbox: new Instagram comments and DMs, grouped by client.
 * Fire-and-forget: never throws.
 */
export async function notifyInboxDigest(items: { clientName: string; kind: string; author: string; body: string }[]): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to || items.length === 0) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const byClient = new Map<string, typeof items>();
  for (const it of items) {
    const key = it.clientName || "A client";
    byClient.set(key, [...(byClient.get(key) || []), it]);
  }
  const lines: string[] = [`You have ${items.length} new ${items.length === 1 ? "message" : "messages"} waiting in your inbox.`, ""];
  for (const [client, list] of byClient) {
    lines.push(`${client} (${list.length})`);
    for (const it of list.slice(0, 8)) {
      lines.push(`  ${it.kind === "dm" ? "DM" : "Comment"} from ${it.author || "someone"}: ${it.body.slice(0, 140)}`);
    }
    if (list.length > 8) lines.push(`  and ${list.length - 8} more`);
    lines.push("");
  }
  lines.push("Open www.thecybersuite.com/inbox to reply.", "", "The CyberSuite");
  try {
    await transporter.sendMail({ from, to, subject: `Inbox: ${items.length} new from ${byClient.size} ${byClient.size === 1 ? "client" : "clients"}`, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Inbox digest email failed");
  }
}

/**
 * Emails Vanessa when a client submits a Reel Planner plan from their own link.
 * Fire-and-forget: never throws, never blocks the submit flow.
 */
export async function notifyReelPlan(opts: {
  id?: number;
  clientName: string;
  purposeLabel: string;
  topic: string;
  lengthSecs: number;
  hook: string;
  secondHook?: string;
  beats: { start: number; end: number; label: string; say: string; onScreen: string }[];
  caption: string;
  hashtags: string[];
  note?: string;
  hasVideo?: boolean;
}): Promise<void> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return;
  const transporter = getTransporter();
  if (!transporter) return;
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const base = (process.env.PUBLIC_APP_URL || "https://www.thecybersuite.com").replace(/\/$/, "");
  const client = opts.clientName || "A client";
  const subject = `New reel plan from ${client} (${opts.purposeLabel})`;
  const lines = [
    `${client} just sent you a reel plan.`,
    "",
    `Purpose: ${opts.purposeLabel}`,
    `Topic: ${opts.topic}`,
    `Length: ${opts.lengthSecs} seconds`,
    opts.note ? `Their note: ${opts.note}` : "",
    opts.hasVideo ? "They have filmed it and uploaded the video. Open it in Reel Review and press Edit in Reels on Wheels." : "",
    "",
    `HOOK: ${opts.hook}`,
    opts.secondHook ? `SECOND HOOK: ${opts.secondHook}` : "",
    "",
    "SCRIPT",
    ...opts.beats.map((b) => `${b.start}-${b.end}s  ${b.label}: ${b.say}${b.onScreen ? `   [on screen: ${b.onScreen}]` : ""}`),
    "",
    "CAPTION",
    opts.caption,
    "",
    opts.hashtags.join(" "),
    "",
    `Tweak it, then send it to the Client Bank or schedule it: ${base}/reel-review`,
    "",
    "The CyberSuite",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  try {
    await transporter.sendMail({ from, to, subject, text: lines.join("\n") });
  } catch (err) {
    logger.warn({ err }, "Reel plan notification email failed");
  }
}
