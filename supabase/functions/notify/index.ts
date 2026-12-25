// Sends a notification to the other phones of a family list (web push), also when the app is closed.
// Phones register in their member record (members/<id>.push); the VAPID keys live in vapid.ts, which is not in the repository.
import webpush from "npm:web-push@3.6.7";
import { VAPID_PRIVATE, VAPID_PUBLIC } from "./vapid.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const TAGS = ["items", "trip", "q", "ans"], GOS = ["list", "shop", "add", "chat"];
webpush.setVapidDetails("https://c3834000.github.io/family-shopping/", VAPID_PUBLIC, VAPID_PRIVATE);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const hid = String(b.hid || ""), secret = String(b.secret || ""), from = String(b.from || "");
  if (!hid || !secret) return json({ error: "bad_request" }, 400);
  const title = String(b.title || "").slice(0, 80), body = String(b.body || "").slice(0, 240);
  const tag = TAGS.includes(String(b.tag)) ? String(b.tag) : "items", go = GOS.includes(String(b.go)) ? String(b.go) : "list";
  if (!title) return json({ error: "bad_request" }, 400);

  // only someone holding the family list's secret can notify it
  const sbUrl = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const rpc = (fn: string, args: unknown) => fetch(`${sbUrl}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" }, body: JSON.stringify(args),
  });
  const r = await rpc("shop_pull", { p_hid: hid, p_secret: secret, p_since: 0 });
  if (!r.ok) return json({ error: "bad_household" }, 401);
  const docs = ((await r.json()).docs || []) as { c: string; i: string; d: any; x: boolean }[];
  const members = docs.filter((x) => x.c === "members" && !x.x && x.i !== from && x.d?.push && typeof x.d.push === "object");

  const payload = JSON.stringify({ title, body, tag, go });
  let sent = 0, dropped = 0;
  await Promise.all(members.map(async (m) => {
    const push = { ...m.d.push } as Record<string, { e: string; k: string; a: string }>;
    let changed = false;
    await Promise.all(Object.entries(push).slice(0, 10).map(async ([k, s]) => {
      if (!s?.e || !/^https:\/\//.test(s.e) || !s.k || !s.a) { delete push[k]; changed = true; return; }
      try { await webpush.sendNotification({ endpoint: s.e, keys: { p256dh: s.k, auth: s.a } }, payload, { TTL: 6 * 3600, urgency: "high", topic: tag }); sent++; }
      catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) { delete push[k]; changed = true; dropped++; }
        else console.error("push", e?.statusCode, String(e?.body || e).slice(0, 200));
      }
    }));
    // forget phones that unsubscribed
    if (changed) await rpc("shop_put", { p_hid: hid, p_secret: secret, p_col: "members", p_id: m.i, p_data: { push }, p_merge: true });
  }));
  return json({ sent, dropped });
});
