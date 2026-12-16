// Reads a photo of a shopping list (handwritten or printed) and returns items,
// or a photo of a supermarket receipt and returns what was bought and what it cost.
// Uses the family list's own Claude API key (saved from the app), or ANTHROPIC_API_KEY set on the project.
import Anthropic from "npm:@anthropic-ai/sdk";

const UNITS = ["יח׳", "ק״ג", "גרם", "ליטר", "חבילה", "מארז", "מגש", "תבנית", "שישייה", "בקבוק", "פחית", "שקית", "קרטון"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items", "unreadable"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "qty", "unit", "note"],
        properties: {
          name: { type: "string", description: "שם המוצר בעברית, בכתיב התקני" },
          qty: { type: ["number", "null"], description: "כמות, או null אם לא כתובה" },
          unit: { type: ["string", "null"], enum: [...UNITS, null] },
          note: { type: "string", description: "מותג או הערה שנכתבו ליד המוצר, או מחרוזת ריקה" },
        },
      },
    },
    unreadable: { type: "array", items: { type: "string" }, description: "שורות שלא הצלחת לקרוא בביטחון, כפי שהן נראות" },
  },
};

const PROMPT = `זו תמונה של רשימת קניות (בדרך כלל בכתב יד בעברית, לפעמים מודפסת או צילום מסך).
קרא את כל הפריטים ברשימה והחזר אותם לפי הסכמה.
- כתוב כל מוצר בשם התקני והנפוץ שלו בסופר בישראל (למשל "קוטג׳", "גבינה צהובה", "נייר טואלט"), גם אם הכתיב בפתק שונה או משובש.
- כמות ויחידה רק אם כתובות. "2 חלב" = qty 2. "קילו עגבניות" = qty 1, unit ק״ג. אם לא כתובה כמות, qty = null ו־unit = null.
- מותג או פרט נוסף (למשל "תנובה", "3%", "גדול") כתוב ב־note, לא בשם.
- דלג על שורות מחוקות, כותרות, תאריכים וחתימות.
- שורה שאינך בטוח בה: אל תנחש. כתוב אותה ב־unreadable.
- אם בתמונה אין רשימת קניות, החזר items ריק.`;

const RECEIPT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["store", "date", "total", "lines", "unreadable"],
  properties: {
    store: { type: "string", description: "שם רשת/חנות כפי שמופיע בקבלה, בעברית, או מחרוזת ריקה" },
    date: { type: ["string", "null"], description: "תאריך הקנייה YYYY-MM-DD, או null" },
    total: { type: ["number", "null"], description: "הסכום הסופי לתשלום בש״ח" },
    lines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "product", "qty", "unit", "unit_price", "line_total"],
        properties: {
          text: { type: "string", description: "שם הפריט כפי שמודפס בקבלה" },
          product: { type: "string", description: "שם המוצר: אחד מהשמות ברשימה המוכרת אם זה אותו מוצר, אחרת שם תקני קצר" },
          qty: { type: "number", description: "כמות: מספר יחידות, או משקל בק״ג למוצר שקול" },
          unit: { type: "string", enum: UNITS },
          unit_price: { type: ["number", "null"], description: "מחיר ליחידה או לק״ג אחרי הנחה של השורה, בש״ח" },
          line_total: { type: "number", description: "סכום השורה אחרי הנחה שמיוחסת לה, בש״ח" },
        },
      },
    },
    unreadable: { type: "array", items: { type: "string" } },
  },
};
const receiptPrompt = (known: string[]) => `זו תמונה של קבלה מסופר או חנות בישראל.
קרא את כל שורות המוצרים והחזר אותן לפי הסכמה.
- product: אם השורה היא אחד מהמוצרים ברשימה המוכרת שלמטה (גם אם בקבלה כתוב בקיצור, עם מותג או גודל), כתוב את השם בדיוק כמו ברשימה. אחרת כתוב שם תקני קצר בעברית בלי מותג, כפי שאדם היה כותב ברשימת קניות.
- מוצר שקול (ירקות, פירות, בשר, דגים במשקל): qty = המשקל בק״ג, unit = ק״ג, unit_price = מחיר לק״ג.
- הנחה או מבצע שמודפסים מיד מתחת לפריט: הורד אותם מה־line_total ומה־unit_price של אותו פריט. הנחה כללית על כל הקנייה: אל תייחס לפריטים.
- דלג על פיקדון, שקיות, עיגול אגורות, אמצעי תשלום, מע״מ ושורות סיכום.
- total = הסכום הסופי ששולם. שורה שאינך בטוח בה: כתוב אותה ב־unreadable ואל תנחש מחיר.
- אם התמונה אינה קבלה, החזר lines ריק.

רשימת המוצרים המוכרת:
${known.join(", ") || "(ריקה)"}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const envKey = Deno.env.get("ANTHROPIC_API_KEY") || "";

  let body: { action?: string; hid?: string; secret?: string; image?: string; mime?: string; key?: string; known?: unknown };
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const { action = "scan", hid, secret, image, mime } = body;
  if (!hid || !secret) return json({ error: "bad_request" }, 400);
  const media = ["image/jpeg", "image/png", "image/webp"].includes(mime || "") ? mime! : "image/jpeg";

  // Only members of a family list (who hold its secret) may use the scanner.
  const sbUrl = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const chk = await fetch(`${sbUrl}/rest/v1/rpc/shop_pull`, {
    method: "POST",
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_hid: hid, p_secret: secret, p_since: 999999999999 }),
  });
  if (!chk.ok) return json({ error: "bad_household" }, 401);

  // Each family list may store its own Claude API key (set from the app's settings); it is never sent back.
  const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const svcRpc = async (fn: string, args: unknown) => {
    const r = await fetch(`${sbUrl}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: svc, Authorization: `Bearer ${svc}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error(`${fn} ${r.status}`);
    return r.json();
  };
  const ownKey: string = (await svcRpc("shop_ai_key_get", { p_hid: hid })) || "";

  if (action === "status") return json({ enabled: !!(ownKey || envKey), own: !!ownKey });
  if (action === "setkey") {
    const k = String(body.key || "").trim();
    if (!k) { await svcRpc("shop_ai_key_set", { p_hid: hid, p_key: null }); return json({ enabled: !!envKey, own: false }); }
    if (!/^sk-ant-[A-Za-z0-9_-]{20,280}$/.test(k)) return json({ error: "bad_key" }, 400);
    try { await new Anthropic({ apiKey: k }).models.list({ limit: 1 }); }
    catch (e) {
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return json({ error: "bad_key" }, 400);
      console.error(e); return json({ error: "failed" }, 502);
    }
    await svcRpc("shop_ai_key_set", { p_hid: hid, p_key: k });
    return json({ enabled: true, own: true });
  }

  const key = ownKey || envKey;
  if (!key) return json({ error: "no_key" }, 503);
  if (!image || typeof image !== "string") return json({ error: "bad_request" }, 400);
  if (image.length > 7_000_000) return json({ error: "too_big" }, 413);
  const client = new Anthropic({ apiKey: key });
  const receipt = action === "receipt";
  const known = receipt && Array.isArray(body.known)
    ? [...new Set(body.known.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 400)
    : [];
  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: receipt ? 32000 : 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: receipt ? RECEIPT_SCHEMA : SCHEMA } },
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: media as "image/jpeg", data: image } },
          { type: "text", text: receipt ? receiptPrompt(known) : PROMPT },
        ],
      }],
    } as any);
    if (res.stop_reason === "refusal") return json({ error: "refused" }, 422);
    if (res.stop_reason === "max_tokens") return json({ error: "too_long" }, 422);
    const text = res.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    const out = JSON.parse(text);
    if (receipt) {
      const n = (v: unknown) => (typeof v === "number" && isFinite(v) && v >= 0 && v < 100000 ? Math.round(v * 100) / 100 : null);
      const lines = (out.lines || []).filter((x: any) => x && typeof x.product === "string" && x.product.trim()).slice(0, 150)
        .map((x: any) => ({ text: String(x.text || "").slice(0, 60), product: x.product.trim().slice(0, 40), qty: n(x.qty) || 1, unit: UNITS.includes(x.unit) ? x.unit : "יח׳", unit_price: n(x.unit_price), line_total: n(x.line_total) }));
      return json({ store: String(out.store || "").slice(0, 40), date: typeof out.date === "string" ? out.date.slice(0, 10) : null, total: n(out.total), lines, unreadable: (out.unreadable || []).slice(0, 20) });
    }
    const items = (out.items || []).filter((x: any) => x && typeof x.name === "string" && x.name.trim()).slice(0, 80);
    return json({ items, unreadable: (out.unreadable || []).slice(0, 20) });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "bad_key" }, 503);
    if (e instanceof Anthropic.PermissionDeniedError) return json({ error: "bad_key" }, 503);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "busy" }, 429);
    if (e instanceof Anthropic.APIError && e.status === 400 && /credit/i.test(e.message)) return json({ error: "no_credit" }, 402);
    console.error(e);
    return json({ error: "failed" }, 502);
  }
});
