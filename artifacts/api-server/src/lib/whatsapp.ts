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
