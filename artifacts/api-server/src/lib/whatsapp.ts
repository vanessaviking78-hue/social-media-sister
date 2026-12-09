// WhatsApp Business Cloud API sender.
// Stays switched off until WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set on Railway.
// Messages that start a conversation must use a template Meta has already approved.

const TOKEN = process.env.WHATSAPP_TOKEN || "";
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
const API_VERSION = process.env.WHATSAPP_API_VERSION || "v23.0";

export function whatsappConfigured(): boolean {
  return Boolean(TOKEN && PHONE_NUMBER_ID);
}

// UK friendly: 07700 900123, +44 7700 900123 and 447700900123 all become 447700900123.
export function toWhatsappNumber(raw: string): string {
  let d = String(raw || "").replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "44" + d.slice(1);
  d = d.replace(/\D/g, "");
  if (d.startsWith("440")) d = "44" + d.slice(3);
  return d;
}

export type SendResult = { ok: true; messageId: string } | { ok: false; error: string };

export async function sendTemplate(to: string, template: string, params: string[], language = "en_GB"): Promise<SendResult> {
  if (!whatsappConfigured()) return { ok: false, error: "WhatsApp is not connected yet." };
  const number = toWhatsappNumber(to);
  if (number.length < 11) return { ok: false, error: "That mobile number does not look right." };

  const body = {
    messaging_product: "whatsapp",
    to: number,
    type: "template",
    template: {
      name: template,
      language: { code: language },
      components: params.length
        ? [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }]
        : [],
    },
  };

  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!r.ok || !d.messages?.[0]?.id) return { ok: false, error: d.error?.message || `WhatsApp said no (${r.status}).` };
    return { ok: true, messageId: d.messages[0].id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach WhatsApp." };
  }
}

// Template management. The WhatsApp Business Account that owns the number is taken from WHATSAPP_WABA_ID if it works,
// otherwise worked out from the token itself (Meta lists the accounts a token can manage).
let wabaCache = "";

async function graphGet(path: string): Promise<{ ok: boolean; status: number; data: any }> {
  const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

async function candidateWabaIds(): Promise<string[]> {
  const ids: string[] = [];
  if (process.env.WHATSAPP_WABA_ID) ids.push(process.env.WHATSAPP_WABA_ID.trim());
  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/debug_token?input_token=${encodeURIComponent(TOKEN)}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    const d = (await r.json().catch(() => ({}))) as { data?: { granular_scopes?: { scope: string; target_ids?: string[] }[] } };
    for (const g of d.data?.granular_scopes || []) {
      if (g.scope === "whatsapp_business_management" || g.scope === "whatsapp_business_messaging") for (const id of g.target_ids || []) if (!ids.includes(id)) ids.push(id);
    }
  } catch { /* fall through with what we have */ }
  const biz = (process.env.WHATSAPP_BUSINESS_ID || "1186546788819709").trim();
  for (const edge of ["owned_whatsapp_business_accounts", "client_whatsapp_business_accounts"]) {
    try {
      const r = await graphGet(`${biz}/${edge}?fields=id,name&limit=25`);
      for (const w of (r.data?.data as { id: string }[] | undefined) || []) if (!ids.includes(w.id)) ids.push(w.id);
    } catch { /* keep going */ }
  }
  return ids;
}

async function resolveWaba(): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!TOKEN) return { ok: false, error: "WHATSAPP_TOKEN is not set." };
  if (wabaCache) return { ok: true, id: wabaCache };
  const ids = await candidateWabaIds();
  if (!ids.length) return { ok: false, error: "I could not find a WhatsApp Business Account for this token." };
  let last = "";
  for (const id of ids) {
    const t = await graphGet(`${id}/message_templates?limit=1`);
    if (t.ok) { wabaCache = id; return { ok: true, id }; }
    const e = t.data?.error || {};
    last = `${e.error_user_msg || e.message || `status ${t.status}`} [code ${e.code ?? "?"}, subcode ${e.error_subcode ?? "?"}, type ${e.type ?? "?"}, trace ${e.fbtrace_id ?? "?"}, http ${t.status}]`;
  }
  return { ok: false, error: `Tried ${ids.join(", ")}. Meta said: ${last}` };
}

export function templatesConfigured(): boolean {
  return Boolean(TOKEN);
}

export type RemoteTemplate = { name: string; status: string; category: string; language: string; body: string; rejectedReason?: string };

export async function listRemoteTemplates(): Promise<{ ok: true; templates: RemoteTemplate[] } | { ok: false; error: string }> {
  const w = await resolveWaba();
  if (!w.ok) return w;
  try {
    const out: RemoteTemplate[] = [];
    let url: string | null = `https://graph.facebook.com/${API_VERSION}/${w.id}/message_templates?fields=name,status,category,language,components&limit=100`;
    for (let i = 0; i < 5 && url; i++) {
      const r: Response = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
      const d = (await r.json().catch(() => ({}))) as {
        data?: { name: string; status: string; category: string; language: string; components?: { type: string; text?: string }[] }[];
        paging?: { next?: string };
        error?: { message?: string; error_user_msg?: string };
      };
      if (!r.ok) return { ok: false, error: d.error?.error_user_msg || d.error?.message || `Meta said no (${r.status}).` };
      for (const t of d.data || []) {
        out.push({ name: t.name, status: t.status, category: t.category, language: t.language, body: t.components?.find((c) => c.type === "BODY")?.text || "" });
      }
      url = d.paging?.next || null;
    }
    return { ok: true, templates: out };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach Meta." };
  }
}

export async function createRemoteTemplate(t: { name: string; category: "UTILITY" | "MARKETING"; body: string; examples: string[] }, language = "en_GB"): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  const w = await resolveWaba();
  if (!w.ok) return w;
  const body: Record<string, unknown> = { type: "BODY", text: t.body };
  if (t.examples.length) body.example = { body_text: [t.examples] };
  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${w.id}/message_templates`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: t.name, language, category: t.category, components: [body] }),
    });
    const d = (await r.json().catch(() => ({}))) as { status?: string; error?: { message?: string; error_user_msg?: string } };
    if (!r.ok) return { ok: false, error: d.error?.error_user_msg || d.error?.message || `Meta said no (${r.status}).` };
    return { ok: true, status: d.status || "PENDING" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach Meta." };
  }
}

// Free text reply. Meta only allows this inside 24 hours of the client's last message to me.
export async function sendText(to: string, text: string): Promise<SendResult> {
  if (!whatsappConfigured()) return { ok: false, error: "WhatsApp is not connected yet." };
  const number = toWhatsappNumber(to);
  if (number.length < 11) return { ok: false, error: "That mobile number does not look right." };
  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: number, type: "text", text: { body: text, preview_url: true } }),
    });
    const d = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!r.ok || !d.messages?.[0]?.id) return { ok: false, error: d.error?.message || `WhatsApp said no (${r.status}).` };
    return { ok: true, messageId: d.messages[0].id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach WhatsApp." };
  }
}
