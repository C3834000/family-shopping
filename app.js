'use strict';
(() => {
/* ---------- config ---------- */
const SB_URL = 'https://zxgzfjnnallvajtossga.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4Z3pmam5uYWxsdmFqdG9zc2dhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI1Mjg4MTksImV4cCI6MjA2ODEwNDgxOX0.H34d7gUXFBO5qqz0ZExS4AsNQW7172Qv8nnCGPRBsPY';
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const API = (LOCAL && new URLSearchParams(location.search).get('api')) || SB_URL;
try { const f = JSON.parse(localStorage.getItem('shop.fs') || '""'); if (f) document.documentElement.dataset.fs = f; } catch {}
const REALTIME = API === SB_URL;

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const gid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const r2 = n => Math.round(n * 100) / 100;
const fmt = n => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('he-IL');
const canon = v => v && typeof v === 'object' ? (Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}') : JSON.stringify(v);
const svg = (id, cls = 'i') => `<svg class="${cls}"><use href="#i-${id}"/></svg>`;
const norm = s => String(s || '').replace(/["'״׳`]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const pkey = name => 'p' + hash(norm(name));
const time = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
function dayLabel(t) {
  const d = new Date(t), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
  if (dayKey(t) === dayKey(now)) return 'היום';
  if (dayKey(t) === dayKey(y)) return 'אתמול';
  return d.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' });
}

/* ---------- grocery knowledge ---------- */
const DEFCATS = [['ירקות ופירות', '#43a047'], ['מוצרי חלב וביצים', '#1e88e5'], ['לחם ומאפים', '#c68a2c'], ['בשר, עוף ודגים', '#d84339'], ['קפואים', '#26a6c9'], ['יבשים ושימורים', '#8d6e63'], ['תבלינים ואפייה', '#ef7d22'], ['חטיפים ומתוקים', '#d6457f'], ['שתייה', '#5c6bc0'], ['חומרי ניקוי', '#00897b'], ['חד״פ ואירוח', '#78909c'], ['טואלטיקה ותינוקות', '#9c64c8'], ['אחר', '#9e9e9e']].map(([n, c]) => ({ n, c }));
const PALETTE = ['#43a047', '#7cb342', '#00897b', '#26a6c9', '#1e88e5', '#5c6bc0', '#9c64c8', '#d6457f', '#d84339', '#ef7d22', '#c68a2c', '#8d6e63', '#78909c', '#9e9e9e'];
const CAT_ALIAS = { 'ניקיון': 'חומרי ניקוי' };
function catList() { const l = (D.meta?.cats?.list || DEFCATS).filter(x => x && x.n); return l.some(x => x.n === 'אחר') ? l : [...l, { n: 'אחר', c: '#9e9e9e' }]; }
function CATS() { return catList().map(x => x.n); }
const catName = c => { const a = CAT_ALIAS[c] || c; return CATS().includes(a) ? a : 'אחר'; };
const catColor = c => catList().find(x => x.n === catName(c))?.c || '#9e9e9e';
const UNITS = ['יח׳', 'ק״ג', 'גרם', 'ליטר', 'חבילה', 'מארז', 'מגש', 'תבנית', 'שישייה', 'בקבוק', 'פחית', 'שקית', 'קרטון'];
const KWS = {
  'ירקות ופירות': 'עגבני,מלפפון,מלפפונים,בצל,שום,תפוחי אדמה,תפוח אדמה,תפוחים,תפוח,בננ,גזר,חסה,פלפל,אבוקדו,לימון,תפוז,ענבים,אבטיח,מלון,קישוא,חציל,כרוב,פטרוזיליה,כוסברה,שמיר,נענע,תות,אגס,קלמנטינ,בטטה,פטריות,סלק,צנונית,ירקות,פירות,אפרסק,שזיפ,מנגו,קיווי,דלעת,ברוקולי,כרובית,סלרי,ג׳ינג׳ר,גינגר,רימון,אננס,פומלה,אשכולית,נקטרינ',
  'מוצרי חלב וביצים': 'חלב,גבינה,גבינת,קוטג,יוגורט,מעדן,שמנת,חמאה,ביצים,ביצה,לבנה,בולגרית,צהובה,מוצרלה,פודינג,מילקי,דנונה,גיל,אשל,פרומז,ריקוטה,מסקרפונה,חלב סויה,חלב שקדים',
  'לחם ומאפים': 'לחם,לחמני,פיתות,פיתה,חלה,חלות,באגט,טורטיי,קרואסון,מאפה,עוגיות מלוחות,פרנה,לאפה',
  'בשר, עוף ודגים': 'עוף,חזה,שוקיים,כרעיים,כנפיים,בשר,טחון,שניצל,סלמון,דג,דגים,נקניק,פסטרמה,המבורגר,כבד,סטייק,הודו,קבב,אנטריקוט,פרגית,אמנון,דניס,שווארמה',
  'קפואים': 'גלידה,קפוא,קפואה,קפואים,אפונה,בורקס,ג׳חנון,גחנון,מלאווח,מלוואח,פיצה,ארטיק,פירה קפוא',
  'יבשים ושימורים': 'אורז,פסטה,ספגטי,שמן,קפה,תה,טונה,שימורים,רסק,קטשופ,מיונז,חומוס,טחינה,דבש,ריבה,ממרח,קורנפלקס,דגני,פתיתים,קוסקוס,עדשים,שעועית,שוקו,נס קפה,זיתים,מלפפון חמוץ,חמוצים,שקדים,אגוזים,גרנולה,חומץ,רוטב,מרק,פירה,נודלס,קרקר',
  'חטיפים ומתוקים': 'במבה,ביסלי,חטיף,שוקולד,עוגיות,עוגה,ופל,וופל,סוכריות,מסטיק,צ׳יפס,ציפס,פופקורן,גרעינים,קרמבו,תפוצ׳יפס,דובונים,מרשמלו,פסק זמן,קליק,כיף כף',
  'שתייה': 'מים,סודה,קולה,מיץ,בירה,יין,תירוש,ספרייט,פאנטה,שוופס,פריגת,נביעות,משקה,ענבים לבנים,קפה קר,תה קר,מי עדן',
  'תבלינים ואפייה': 'קמח,סוכר,מלח,תבלין,תבלינים,פפריקה,כמון,כורכום,אורגנו,קינמון,זעתר,פלפל שחור,פלפל לבן,שום גבישי,בצל מטוגן,אבקת מרק,אבקת אפייה,סודה לשתייה,שמרים,וניל,סוכר וניל,תמצית וניל,קקאו,אבקת סוכר,סוכר חום,קורנפלור,עמילן,פירורי לחם,שוקולד מריר,שוקולד צ׳יפס,סוכריות לקישוט,ג׳לטין,קמח תופח,קמח מלא,קמח כוסמין,פודינג אינסטנט',
  'חד״פ ואירוח': 'חד פעמי,חד פעמיות,חד״פ,חד"פ,צלחות,כוסות,סכו״ם,סכו"ם,סכום,מזלגות,כפות,כפיות,סכינים,מפיות,מפת שולחן,מפות,קשים,קשיות,נייר אלומיניום,נייר כסף,ניילון נצמד,נייר אפייה,תבניות אלומיניום,תבנית אלומיניום,שקיות אוכל,שקיות סנדוויץ,שקיות הקפאה,קיסמים,שיפודים,פחמים,גפרורים,נרות,מצית,קופסאות אוכל',
  'חומרי ניקוי': 'סבון כלים,נוזל כלים,אקונומיקה,כביסה,מרכך כביסה,ספוג,ספוגים,נייר סופג,שקיות זבל,שקית זבל,מטליות,טבליות,מסיר שומנים,נוזל רצפה,מגבונים לניקוי,מטהר אוויר,ג׳ל כביסה,אבקת כביסה,מסיר אבנית,כלור,מגב,סמרטוט,מטאטא',
  'טואלטיקה ותינוקות': 'נייר טואלט,שמפו,מרכך שיער,משחת שיניים,מברשת שיניים,דאודורנט,סבון גוף,סבון ידיים,סבון,טיטולים,חיתולים,מגבונים,קרם,תחבושות,גילוח,צמר גפן,ממחטות,טישו,פלסטרים,תרופה,אקמול'
};
const KW = Object.entries(KWS).flatMap(([cat, s]) => s.split(',').map(k => [norm(k), cat]));
// rough Israeli supermarket estimates, shekels per unit
const DEFP = [
  ['חלב', 7, 'יח׳'], ['לחם', 9, 'יח׳'], ['ביצים', 14, 'תבנית'], ['קוטג', 6, 'יח׳'], ['גבינה לבנה', 6, 'יח׳'], ['גבינה צהובה', 14, 'חבילה'], ['יוגורט', 4, 'יח׳'], ['שמנת', 5, 'יח׳'], ['חמאה', 9, 'יח׳'], ['לבנה', 6, 'יח׳'],
  ['עגבניות', 7, 'ק״ג'], ['עגבניות שרי', 9, 'מארז'], ['מלפפונים', 6, 'ק״ג'], ['בצל', 5, 'ק״ג'], ['תפוחי אדמה', 5, 'ק״ג'], ['תפוחים', 10, 'ק״ג'], ['בננות', 9, 'ק״ג'], ['גזר', 5, 'ק״ג'], ['אבוקדו', 15, 'ק״ג'], ['לימונים', 8, 'ק״ג'], ['פלפל', 10, 'ק״ג'], ['חסה', 6, 'יח׳'], ['שום', 5, 'יח׳'], ['פטרוזיליה', 4, 'יח׳'], ['בטטה', 8, 'ק״ג'], ['תפוזים', 7, 'ק״ג'],
  ['עוף', 30, 'מגש'], ['חזה עוף', 40, 'מגש'], ['בשר טחון', 30, 'מגש'], ['שניצל', 45, 'מגש'], ['פרגית', 45, 'מגש'], ['סלמון', 90, 'ק״ג'], ['נקניקיות', 14, 'חבילה'],
  ['טונה', 6, 'יח׳'], ['אורז', 10, 'יח׳'], ['פסטה', 6, 'חבילה'], ['קמח', 6, 'יח׳'], ['סוכר', 6, 'יח׳'], ['שמן', 14, 'בקבוק'], ['שמן זית', 35, 'בקבוק'], ['קפה', 25, 'יח׳'], ['תה', 12, 'חבילה'], ['חומוס', 8, 'יח׳'], ['טחינה', 12, 'יח׳'], ['קטשופ', 9, 'יח׳'], ['מיונז', 10, 'יח׳'], ['קורנפלקס', 15, 'יח׳'], ['פתיתים', 6, 'חבילה'], ['ריבה', 12, 'יח׳'],
  ['במבה', 5, 'יח׳'], ['ביסלי', 5, 'יח׳'], ['שוקולד', 7, 'יח׳'], ['עוגיות', 10, 'חבילה'], ['גלידה', 20, 'יח׳'],
  ['מים', 15, 'שישייה'], ['קולה', 10, 'בקבוק'], ['מיץ', 12, 'בקבוק'], ['סודה', 12, 'שישייה'], ['יין', 40, 'בקבוק'], ['בירה', 8, 'בקבוק'],
  ['נייר טואלט', 35, 'חבילה'], ['סבון כלים', 10, 'יח׳'], ['אבקת כביסה', 40, 'יח׳'], ['ג׳ל כביסה', 40, 'יח׳'], ['שמפו', 18, 'יח׳'], ['משחת שיניים', 12, 'יח׳'], ['שקיות זבל', 12, 'חבילה'], ['נייר סופג', 20, 'חבילה'], ['מגבונים', 10, 'חבילה'], ['טיטולים', 60, 'חבילה'], ['פיתות', 9, 'חבילה'], ['לחמניות', 10, 'חבילה'], ['חלה', 12, 'יח׳']
].map(([k, p, u]) => [norm(k), p, u]);
const UCODE = { 'ג': 'מגש', 'י': 'יח׳', 'ק': 'ק״ג', 'ח': 'חבילה', 'מ': 'מארז', 'ב': 'בקבוק', 'ת': 'תבנית', 'ש': 'שישייה', 'פ': 'פחית', 'ש׳': 'שקית', 'ל': 'ליטר' };
const CATALOG = Object.entries(window.CATALOG || {}).flatMap(([cat, str]) => str.split(';').filter(Boolean).map((e, i) => { const [name, u, pr] = e.split(':'); return { name, n: norm(name), cat, unit: UCODE[u] || 'יח׳', price: pr ? +pr : null, rank: i }; }));
const CAT_BY = new Map(CATALOG.map(e => [e.n, e]));
const KW2 = [...KW, ...CATALOG.map(e => [e.n, e.cat])];
const DEFP2 = [...CATALOG.filter(e => e.price != null).map(e => [e.n, e.price, e.unit]), ...DEFP];
const longest = (name, list) => { const n = norm(name); let best = null; for (const e of list) if (n.includes(e[0]) && (!best || e[0].length > best[0].length)) best = e; return best; };
const catOf = name => catName(CAT_BY.get(norm(name))?.cat || longest(name, KW2)?.[1] || 'אחר');

const NUMW = { 'חצי': 0.5, 'אחד': 1, 'אחת': 1, 'שני': 2, 'שתי': 2, 'שניים': 2, 'שתיים': 2, 'זוג': 2, 'שלוש': 3, 'שלושה': 3, 'שלושת': 3, 'ארבע': 4, 'ארבעה': 4, 'חמש': 5, 'חמישה': 5, 'שש': 6, 'שישה': 6, 'שבע': 7, 'שבעה': 7, 'שמונה': 8, 'עשר': 10, 'עשרה': 10, 'תריסר': 12 };
const UNIT_RX = [
  [/^(ק"ג|קג|ק״ג|קילו|קילוגרם|קילוגרמים|קילו־)$/, 'ק״ג'], [/^(גרם|גר'?|גר׳)$/, 'גרם'], [/^(ליטר|ליטרים)$/, 'ליטר'],
  [/^(חבילה|חבילות|חבילת|חב'?)$/, 'חבילה'], [/^(מארז|מארזים|מארזי)$/, 'מארז'], [/^(תבנית|תבניות|תבנית־)$/, 'תבנית'],
  [/^(שישייה|שישיית|שישיות|שישיה|שישית)$/, 'שישייה'], [/^(בקבוק|בקבוקים|בקבוקי)$/, 'בקבוק'], [/^(פחית|פחיות|פחיות)$/, 'פחית'],
  [/^(שקית|שקיות|שקיית)$/, 'שקית'], [/^(קרטון|קרטונים|קרטוני)$/, 'קרטון'], [/^(מגש|מגשים|מגשי|מגשון)$/, 'מגש'], [/^(יחידה|יחידות|יח'?|יח׳)$/, 'יח׳']
];
const unitOf = t => { for (const [rx, u] of UNIT_RX) if (rx.test(t)) return u; return null; };
const FILL = new Set(['צריך', 'צריכים', 'צריכה', 'תקנו', 'תקנה', 'תקני', 'לקנות', 'תביא', 'תביאי', 'תביאו', 'להביא', 'גם', 'בבקשה', 'קנו', 'נגמר', 'נגמרה', 'נגמרו', 'חסר', 'חסרה', 'חסרים', 'אין', 'את', 'לנו', 'קצת', 'תוסיף', 'תוסיפו', 'להוסיף', 'הוסף', 'תכניס', 'לרשימה', 'ברשימה']);

function parsePart(p) {
  let price = null, more = false, qty = null, unit = null;
  p = p.replace(/₪\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₪|ש["״]?ח|שקלים|שקל)/, (m, a, b) => { price = +(a || b); return ' '; });
  const w = p.split(/\s+/).filter(Boolean), name = [];
  for (let i = 0; i < w.length; i++) {
    const t = w[i].replace(/[.,!:;?]+$/, '');
    if (!t) continue;
    if (!name.length && FILL.has(t)) continue;
    if (!name.length && t === 'עוד') { more = true; continue; }
    const m = t.match(/^[x×]?(\d+(?:\.\d+)?)[x×]?$/);
    if (m && qty === null) { qty = +m[1]; continue; }
    if (NUMW[t] !== undefined && qty === null && (!name.length || i === w.length - 1 || unitOf(w[i + 1] || ''))) { qty = NUMW[t]; continue; }
    if (t === 'וחצי' && qty !== null) { qty += 0.5; continue; }
    const u = unitOf(t);
    if (u && !unit && (name.length || i < w.length - 1)) { unit = u; if (qty === null) qty = 1; continue; }
    name.push(t);
  }
  return { name: name.join(' ').trim(), qty, unit, price, more };
}
const splitParts = t => t.split(/\n|,|،|;|\s+ו(?!חצי)(?=[א-ת])/).map(s => s.trim()).filter(Boolean);

/* ---------- recognising products: word forms, typos, lists without commas ---------- */
const FIN = { 'ם': 'מ', 'ן': 'נ', 'ץ': 'צ', 'ף': 'פ', 'ך': 'כ' };
const fin = w => w.replace(/[םןץףך]/g, c => FIN[c]);
const stemW = w => (w.length >= 4 && /(ות|ים|ימ)$/.test(w)) ? w.slice(0, -2) : (w.length >= 4 && /[הי]$/.test(w)) ? w.slice(0, -1) : (w.length === 3 && /ה$/.test(w)) ? w.slice(0, -1) : w;
const stemP = t => norm(t).replace(/[^א-תa-z0-9% ]/g, '').split(' ').filter(Boolean).map(w => fin(stemW(w))).join(' ');
const NEAR = new Set(['כק', 'קכ', 'טת', 'תט', 'סש', 'שס', 'אע', 'עא', 'בו', 'וב', 'חכ', 'כח', 'הא', 'אה', 'יו', 'וי']);
function wdist(a, b, cap) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > cap) return 99;
  let p2 = null, p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= n; j++) {
      const x = a[i - 1], y = b[j - 1], sub = x === y ? 0 : NEAR.has(x + y) ? 0.5 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + sub);
      if (p2 && i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < lo) lo = v;
    }
    if (lo > cap) return 99;
    p2 = p; p = c;
  }
  return p[n];
}
let LEX = null, LEXN = -1;
const lexMemo = new Map();
function lexicon() {
  const prods = products();
  if (LEX && LEXN === prods.length) return LEX;
  const map = new Map(), add = (disp, pri, raw) => { const st = stemP(raw || disp); if (!st) return; const cur = map.get(st); if (!cur || cur.pri < pri) map.set(st, { disp, pri, st }); };
  for (const [k] of KW) add(null, 1, k);
  for (const e of CATALOG) add(e.name, 3 - e.rank / 1000);
  for (const x of prods) add(x.name, 4 + Math.min(+x.uses || 0, 100) / 1000);
  LEX = { map, list: [...map.values()] }; LEXN = prods.length; lexMemo.clear();
  return LEX;
}
function matchPhrase(t) {
  const L = lexicon(), st = stemP(t);
  if (!st || /\d/.test(st)) return null;
  if (lexMemo.has(st)) return lexMemo.get(st);
  let best = L.map.get(st) ? { e: L.map.get(st), d: 0 } : null;
  if (!best) {
    // every word must be close on its own: "תפוחים אדומים" is not "תפוחי אדמה"
    const capOf = w => w.length < 3 ? 0 : w.length <= 4 ? 0.5 : w.length <= 6 ? 1 : 1.5, ws = st.split(' ');
    if (ws.some(capOf)) for (const e of L.list) {
      const es = e.st.split(' '); if (es.length !== ws.length) continue;
      let d = 0;
      for (let k = 0; k < ws.length && d < 99; k++) { const c = capOf(ws[k]), x = ws[k] === es[k] ? 0 : c ? wdist(ws[k], es[k], c) : 99; d = x > c ? 99 : d + x; }
      if (d < 99 && (!best || d < best.d || (d === best.d && e.pri > best.e.pri))) best = { e, d };
    }
  }
  lexMemo.set(st, best);
  return best;
}
// "חלב תנובה" -> canonical first product + kept modifiers; "עגבניה" -> "עגבניות"; "לחמ" -> "לחם"
function canonName(name) {
  const t = name.trim().split(/\s+/);
  for (let L = Math.min(4, t.length); L >= 1; L--) {
    const m = matchPhrase(t.slice(0, L).join(' '));
    if (m) return m.e.disp ? [m.e.disp, ...t.slice(L)].join(' ') : name;
  }
  return name;
}
const STOPW = new Set(['לי', 'לנו', 'גם', 'וגם', 'של', 'עם', 'מה', 'אני', 'אנחנו', 'היום', 'מחר', 'מהסופר', 'מהשוק', 'בדרך', 'תזכור', 'תזכרי', 'לשכוח', 'אל', 'תשכח', 'תשכחי', 'ועוד', 'וכו', 'הבא', 'הבאה']);
// "לחם חלב שעועית תפוח אדמה תפוזים" -> five items
const MODS = /^(קצו[ץצ](ה|ים|ות)?|פרו[סש](ה|ים|ות)?|טחו[ןנ](ה|ים|ות)?|מגורד(ת|ים|ות)?|מרוסק(ת|ים|ות)?|קפוא(ה|ים|ות)?|טרי(ה|יה|ים|ות)?|אורגני(ת|ים|ות)?|מלא(ה|ים|ות)?|דל(ת|ים|ות)?|לייט|דיאט|זירו|מעושנ?(ת|ים)?|מתוק(ה|ים|ות)?|חריפ?(ה|ים|ות)?|קלוי(ה|ים|ות)?|מומלח(ת|ים|ות)?|מבושל(ת|ים|ות)?|קלופ(ה|ים|ות)?|גדול(ה|ים|ות)?|קטנ(ה|ים|ות)|קטן|ירוק(ה|ים|ות)?|אדומ(ה|ים|ות)|אדום|צהוב(ה|ים|ות)?|לבנ(ה|ים|ות)|לבן|שחור(ה|ים|ות)?)$/;
function segmentPart(part) {
  if (/₪|ש["״]?ח|שקל/.test(part)) return [part];
  const toks = part.split(/\s+/).filter(Boolean);
  if (toks.length < 2) return [part];
  const clean = t => t.replace(/[.!:;?]+$/, '');
  const isNum = t => /^[x×]?\d+(\.\d+)?[x×]?$/.test(t) || NUMW[t] !== undefined || t === 'עוד';
  const segs = []; let cur = null;
  const open = () => { cur = { pre: [], name: [], hit: false }; segs.push(cur); };
  // "לחם שתיים חלב שלוש" (number after the product, as people say it) vs "2 לחם 3 חלב"
  const after = !isNum(clean(toks[0])) && toks.some(x => isNum(clean(x)));
  for (let i = 0; i < toks.length;) {
    const t = clean(toks[i]);
    if (after && cur && cur.name.length && (isNum(t) || t === 'וחצי' || (unitOf(t) && cur.done))) { cur.name.push(toks[i]); cur.done = true; i++; continue; }
    if (isNum(t)) { if (!cur || cur.name.length) open(); cur.pre.push(toks[i]); i++; continue; }
    if (t === 'וחצי' && cur && !cur.name.length) { cur.pre.push(toks[i]); i++; continue; }
    if (unitOf(t) && i < toks.length - 1) { if (!cur || cur.name.length) open(); cur.pre.push(toks[i]); i++; continue; }
    // a describing word stays with its product: "כרוב קצוץ", "גבינה מגורדת", "שעועית קפואה"
    if (cur && cur.name.length && !cur.done && MODS.test(t)) { cur.name.push(toks[i]); i++; continue; }
    let hit = 0;
    for (let L = Math.min(4, toks.length - i); L >= 1; L--) {
      const ph = toks.slice(i, i + L).map(clean);
      if (ph.some(isNum)) continue;
      if (matchPhrase(ph.join(' '))) { hit = L; break; }
    }
    if (hit) { if (!cur || cur.name.length) open(); cur.done = false; cur.name.push(...toks.slice(i, i + hit)); cur.hit = true; i += hit; continue; }
    if (FILL.has(t) || STOPW.has(t)) { if (cur && !cur.name.length) cur.pre.push(toks[i]); i++; continue; }
    if (!cur) open();
    cur.name.push(toks[i]); i++;
  }
  // "חלב 2" : a trailing number belongs to the item before it
  for (let k = segs.length - 1; k > 0; k--) if (!segs[k].name.length) { segs[k - 1].name.push(...segs[k].pre); segs.splice(k, 1); }
  const named = segs.filter(x => x.name.length), hits = named.filter(x => x.hit).length;
  if (named.length === 1 && named[0].hit) return [[...named[0].pre, ...named[0].name].join(' ')];
  if (named.length < 2 || hits < named.length - 1) return [part];
  return named.map(x => [...x.pre, ...x.name].join(' '));
}
// common shorthand: נ"ט, ש"ז, ג"צ ...
const ABBR = { 'נט': 'נייר טואלט', 'נס': 'נייר סופג', 'נכ': 'נייר כסף', 'נא': 'נייר אפייה', 'שז': 'שמן זית', 'שמ': 'שמנת מתוקה', 'גצ': 'גבינה צהובה', 'גל': 'גבינה לבנה', 'גב': 'גבינה בולגרית', 'סכ': 'סבון כלים', 'סג': 'סבון גוף', 'סי': 'סבון ידיים', 'מכ': 'מרכך כביסה', 'אכ': 'אבקת כביסה', 'גכ': 'ג׳ל כביסה', 'נר': 'נוזל רצפה', 'תא': 'תפוחי אדמה', 'עש': 'עגבניות שרי', 'פל': 'פירורי לחם', 'חפ': 'חד פעמי', 'חדפ': 'חד פעמי', 'שז': 'שמן זית', 'מש': 'משחת שיניים', 'מבש': 'מברשת שיניים', 'שא': 'שקיות אשפה', 'אא': 'אבקת אפייה', 'סו': 'סוכר וניל', 'נש': 'נרות שבת', 'מנ': 'מים מינרליים', 'חע': 'חזה עוף', 'בט': 'בשר טחון' };
const expandAbbr = t => t.replace(/(^|[\s,،;])([א-ת]{1,2})["״]([א-ת])(?=$|[\s,،;.!?])/g, (m, a, x, y) => ABBR[x + y] ? a + ABBR[x + y] : (x[0] === 'ו' && ABBR[x.slice(1) + y]) ? a + 'ו' + ABBR[x.slice(1) + y] : m);
const splitItems = t => splitParts(expandAbbr(t)).flatMap(segmentPart);
const CHAT_RX = /^(תודה|תודה רבה|סבבה|אוקיי|אוקי|ok|טוב|יופי|מעולה|בסדר|כן|לא|חח+|אמן|בדיוק|נכון|ברור|👍|❤️|🙏|😊)[!. ]*$/i;

function classify(t) {
  const s = t.trim();
  if (!s) return null;
  if (s.startsWith('📷')) return classify(s.slice(2));
  if (CHAT_RX.test(s)) return { kind: 'chat' };
  if (/\?\s*$/.test(s) && /\sאו\s/.test(s)) {
    const q = makeQuestion(s);
    if (q.opts.length >= 2) return { kind: 'q', ...q };
  }
  if (/[?]/.test(s) || /^אם\s/.test(s)) return { kind: 'chat' };
  let m;
  if ((m = s.match(/^(קניתי|קנינו|לקחתי|לקחנו|יש כבר|כבר קנו|כבר קניתי)\s+(.+)$/))) return { kind: 'got', names: splitItems(m[2]).map(x => canonName(parsePart(x).name)).filter(Boolean) };
  if ((m = s.match(/^(בלי|תוריד|תורידו|תמחק|תמחקו|למחוק|להוריד|לא צריך|לא צריכים|ביטול|תבטל|מחק|הורד)\s+(.+)$/))) return { kind: 'rm', names: splitItems(m[2]).map(x => canonName(parsePart(x).name)).filter(Boolean) };
  const parts = splitItems(s).map(parsePart).filter(p => p.name).map(p => ({ ...p, name: canonName(p.name) }));
  if (!parts.length) return { kind: 'chat' };
  if (parts.length === 1 && parts[0].name.split(' ').length > 5 && parts[0].qty === null) return { kind: 'chat' };
  if (parts.length === 1 && parts[0].qty === null && parts[0].price == null) { const w = parts[0].name.split(' '); if (w.length >= 3 && !w.some((x, i) => matchPhrase(x) || (w[i + 1] && matchPhrase(x + ' ' + w[i + 1])))) return { kind: 'chat' }; }
  return { kind: 'add', parts };
}
function makeQuestion(s, forcedItem) {
  const body = s.replace(/\?+\s*$/, '');
  let item = forcedItem || null;
  if (!item) for (const it of items()) if (it.name.length > 1 && norm(body).includes(norm(it.name)) && (!item || it.name.length > item.name.length)) item = it;
  const segs = body.split(/\s+או\s+/);
  const strip = x => { let w = x.split(/\s+/).filter(Boolean); while (w.length > 1 && /^(לקנות|לקחת|תקנה|תקני|תקנו|קונים|לוקחים|את|של|מה|איזה|איזו|אז|ה)$/.test(w[0])) w.shift(); return w.join(' '); };
  const opts = segs.map((x, i) => { let o = x; if (item && i === 0) { const k = o.indexOf(item.name); if (k >= 0) o = (o.slice(0, k) + ' ' + o.slice(k + item.name.length)); } return strip(o.trim()); }).filter(Boolean).slice(0, 4);
  return { opts, itemId: item?.id || null };
}

/* ---------- state + sync ---------- */
const COLS = ['items', 'msgs', 'weekly', 'prices', 'meta', 'trips', 'members', 'lists'];
let H = LS.get('shop.h', null);           // {hid, secret}
let ME = LS.get('shop.me', null);         // {id, name}
let D = {}, SEQ = 0, OUT = [], loaded = false;
const loadTime = Date.now();

function loadCache() {
  const c = H ? LS.get('shop.cache.' + H.hid, null) : null;
  D = c?.d || {}; COLS.forEach(k => { if (!D[k] || typeof D[k] !== 'object') D[k] = {}; });
  SEQ = c?.seq || 0; OUT = H ? LS.get('shop.out.' + H.hid, []) : [];
}
let saveT;
function saveCache() { clearTimeout(saveT); saveT = setTimeout(() => H && LS.set('shop.cache.' + H.hid, { d: D, seq: SEQ }), 250); }
async function rpc(fn, args) {
  const res = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!res.ok) { const e = await res.json().catch(() => ({})); const err = new Error(e.message || 'http ' + res.status); err.code = e.code; err.status = res.status; throw err; }
  return res.json();
}
const all = c => Object.entries(D[c]).map(([id, v]) => ({ ...v, id }));
const items = () => all('items');
function put(c, i, data) { D[c][i] = data; queue({ op: 'put', c, i, d: data }); }
function patch(c, i, p) { if (!D[c][i]) return; D[c][i] = { ...D[c][i], ...p }; queue({ op: 'patch', c, i, d: p }); }
function del(c, i) { if (!D[c][i]) return; delete D[c][i]; queue({ op: 'del', c, i }); }
function queue(o) { OUT.push(o); LS.set('shop.out.' + H.hid, OUT); saveCache(); renderSoon(); flushSoon(); }
let flushing = false, flushT;
const flushSoon = () => { clearTimeout(flushT); flushT = setTimeout(flush, 30); };
async function flush() {
  if (flushing || !H || !OUT.length) return;
  flushing = true; let sent = 0;
  try {
    while (OUT.length) {
      const o = OUT[0];
      try {
        if (o.op === 'del') await rpc('shop_del', { p_hid: H.hid, p_secret: H.secret, p_col: o.c, p_id: o.i });
        else await rpc('shop_put', { p_hid: H.hid, p_secret: H.secret, p_col: o.c, p_id: o.i, p_data: o.d, p_merge: o.op === 'patch' });
      } catch (e) {
        if (e.code === '28000') { lostHousehold(); return; }
        if (e.status && e.status >= 400 && e.status < 500) { console.warn('refused write', o, e); setFail([...getFail(), { o, why: e.code || String(e.status), at: Date.now() }].slice(-60)); }
        else throw e;
      }
      OUT.shift(); LS.set('shop.out.' + H.hid, OUT); sent++;
    }
    setNet(true);
  } catch (e) { setNet(false); setTimeout(flush, 6000); }
  finally { flushing = false; if (sent) { notifyPeers(); pullSoon(400); } }
}
let pulling = false, pullAgain = false, pullT;
const pullSoon = (ms = 150) => { clearTimeout(pullT); pullT = setTimeout(pull, ms); };
async function pull() {
  if (!H) return;
  if (pulling) { pullAgain = true; return; }
  pulling = true;
  try {
    const res = await rpc('shop_pull', { p_hid: H.hid, p_secret: H.secret, p_since: SEQ });
    const ch = [];
    for (const x of res.docs || []) {
      if (!D[x.c]) continue;
      const old = D[x.c][x.i];
      if (x.x) { if (old) { delete D[x.c][x.i]; ch.push({ c: x.c, i: x.i, old, nw: null }); } }
      else if (!old || canon(old) !== canon(x.d)) { D[x.c][x.i] = x.d; ch.push({ c: x.c, i: x.i, old, nw: x.d }); }
    }
    for (const o of [...getFail().map(f => f.o), ...OUT]) { // keep my unsent changes on top
      if (o.op === 'put') D[o.c][o.i] = o.d;
      else if (o.op === 'patch' && D[o.c][o.i]) D[o.c][o.i] = { ...D[o.c][o.i], ...o.d };
      else if (o.op === 'del') delete D[o.c][o.i];
    }
    SEQ = res.seq || SEQ; saveCache(); setNet(true);
    const first = !loaded; loaded = true;
    if (ch.length) onRemote(ch, first);
    if (ch.length || first) render();
  } catch (e) {
    if (e.code === '28000') lostHousehold(); else setNet(false);
  } finally { pulling = false; if (pullAgain) { pullAgain = false; pullSoon(50); } }
}
let rtChan = null;
function connectRealtime() {
  if (!REALTIME || !H || rtChan || !window.supabase) return;
  try {
    const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    rtChan = sb.channel('shop-' + H.hid, { config: { broadcast: { self: false } } });
    rtChan.on('broadcast', { event: 'chg' }, () => pullSoon(100)).subscribe(st => { if (st === 'SUBSCRIBED') pullSoon(50); });
  } catch (e) { console.warn('realtime off', e); }
}
function notifyPeers() { try { rtChan?.send({ type: 'broadcast', event: 'chg', payload: { t: Date.now() } }); } catch {} }
function setNet(ok) { $('#net').hidden = ok; }
// changes the server refused: kept on this phone and shown, never dropped silently
const getFail = () => H ? LS.get('shop.fail.' + H.hid, []) : [];
function setFail(f) { if (!H) return; LS.set('shop.fail.' + H.hid, f); showFail(); }
const FAIL_WHY = { '22023': 'הנתונים לא תקינים או גדולים מדי', '54000': 'אין מקום ברשימה. מחקו היסטוריה או פריטים ישנים', '42501': 'אין הרשאה' };
const COL_HE = { items: 'פריט', msgs: 'הודעה', weekly: 'רשימה שבועית', prices: 'מוצר', meta: 'הגדרה', trips: 'קנייה', members: 'בן משפחה', lists: 'רשימה שמורה' };
function showFail() {
  let el = $('#fail'); const n = getFail().length;
  if (!el) { el = document.createElement('div'); el.id = 'fail'; el.className = 'fail'; el.hidden = true; $('#net').after(el); el.onclick = failSheet; }
  el.hidden = !n; if (n) el.innerHTML = `<span>⚠️ ${n === 1 ? 'שינוי אחד לא נשמר' : n + ' שינויים לא נשמרו'} בשרת</span><button type="button">פרטים</button>`;
}
function failSheet() {
  const F = getFail(); if (!F.length) return;
  const what = f => { const o = f.o, d = o.d || D[o.c]?.[o.i] || {}; return `${o.op === 'del' ? 'מחיקת ' : ''}${COL_HE[o.c] || o.c}${d.name ? ': ' + d.name : d.text ? ': ' + String(d.text).slice(0, 40) : ''}`; };
  openSheet(`<h2>שינויים שלא נשמרו</h2><p>השרת לא קיבל את השינויים האלה, ולכן בני המשפחה לא רואים אותם. הם עדיין שמורים בטלפון הזה.</p>
    <div class="card blist">${F.map(f => `<div class="trow"><span><b>${esc(what(f))}</b><small>${esc(FAIL_WHY[f.why] || 'השרת דחה את השינוי')} · ${new Date(f.at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></span></div>`).join('')}</div>
    <div class="btns"><button type="button" class="btn pri wide" id="fR">לנסות שוב</button><button type="button" class="btn del" id="fX">לבטל ולהציג מה שבשרת</button></div>`, p => {
    p.querySelector('#fR').onclick = () => { const ops = getFail().map(f => f.o); setFail([]); OUT.unshift(...ops); LS.set('shop.out.' + H.hid, OUT); closeSheet(); flush(); toast('שולח שוב…'); };
    p.querySelector('#fX').onclick = () => { for (const f of getFail()) delete D[f.o.c]?.[f.o.i]; setFail([]); SEQ = 0; closeSheet(); pull(); toast('מוצג מה שנשמר בשרת'); };
  });
}
function lostHousehold() {
  toast('הקישור לרשימה כבר לא תקף. צריך להצטרף מחדש.');
  LS.del('shop.h'); H = null; showOnboarding();
}

/* ---------- names ---------- */
const nm = id => id === ME?.id ? 'אני' : (D.members[id]?.name || 'מישהו מהבית');
const nmOther = id => D.members[id]?.name || 'מישהו מהבית';
const colorOf = id => 'c' + (parseInt(hash(String(id)), 36) % 5);

/* ---------- derived ---------- */
const rem = it => Math.max(0, r2((+it.qty || 0) - (+it.got || 0)));
const PLU = { 'חבילה': 'חבילות', 'מארז': 'מארזים', 'מגש': 'מגשים', 'תבנית': 'תבניות', 'שישייה': 'שישיות', 'בקבוק': 'בקבוקים', 'פחית': 'פחיות', 'שקית': 'שקיות', 'קרטון': 'קרטונים' };
const qtyTxt = (q, u) => { u = u || 'יח׳'; const n = r2(q); return `${n} ${n > 1 && PLU[u] ? PLU[u] : u}`; };
const stores = () => D.meta.stores?.list || [];
const tripKey = () => 'trip.' + (ME?.id || 'x');
// my own trip (an older shared 'trip' record counts if it is mine)
const trip = () => D.meta[tripKey()] || (D.meta.trip?.by === ME?.id ? D.meta.trip : null);
const myTripId = () => D.meta[tripKey()] ? tripKey() : (D.meta.trip?.by === ME?.id ? 'trip' : tripKey());
// other family members shopping right now (a trip left open for over 12 hours is ignored)
function otherTrips() {
  const seen = new Set();
  return Object.entries(D.meta || {}).filter(([k, v]) => (k === 'trip' || k.startsWith('trip.')) && v?.active && v.by && v.by !== ME?.id && Date.now() - (+v.start || 0) < 12 * 3600e3)
    .map(([, v]) => v).filter(v => !seen.has(v.by) && seen.add(v.by));
}
// items put in the cart by me, or by someone who is no longer shopping
const mineGot = it => !it.gotBy || it.gotBy === ME?.id || !otherTrips().some(t => t.by === it.gotBy);
const storeName = () => stores().find(s => s.id === curStoreId())?.name || '';
const DAY = 864e5;
// purchase dates of a product (one per day, last 10)
const addDay = (bt, at) => [...(bt || []).filter(t => Math.abs(t - at) > 20 * 3600e3), at].sort((a, b) => a - b).slice(-10);
// products that are usually bought about now and are not on the list
function dueList(max = 8) {
  const snz = LS.get('shop.snz', {}), now = Date.now(), out = [];
  for (const [k, p] of Object.entries(D.prices || {})) {
    const bt = p?.bt; if (!p?.name || !bt || bt.length < 2 || (snz[k] || 0) > now) continue;
    const gaps = bt.slice(1).map((t, i) => (t - bt[i]) / DAY).filter(g => g >= 1).sort((a, b) => a - b); if (!gaps.length) continue;
    const every = Math.max(2, gaps[gaps.length >> 1]), since = (now - bt[bt.length - 1]) / DAY;
    if (since < every * 0.85 || since > every * 5 + 7) continue;
    const it = findItem(p.name); if (it && rem(it) > 0) continue;
    out.push({ k, name: p.name, every: Math.round(every), since: Math.floor(since), q: p.lq && p.unit !== 'ק״ג' ? p.lq : null, unit: p.unit, score: since / every });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}
function sugHtml() {
  const d = dueList(); if (!d.length) return '';
  return `<div class="sugrow"><span class="lbl">אולי חסר?</span><div class="sc">${d.map(x => `<button type="button" data-due="${esc(x.k)}" title="נקנה בערך כל ${x.every} ימים, לאחרונה לפני ${x.since} ימים">+ ${esc(x.name)}</button>`).join('')}</div><button type="button" class="icon x" data-act="snz" aria-label="להסתיר את ההצעות">✕</button></div>`;
}
function addDue(k) {
  const x = dueList(50).find(d => d.k === k); if (!x) return;
  const undo = [], chips = addParts([{ name: x.name, qty: x.q, unit: x.unit }], undo);
  const mid = say('מההצעות: ' + x.name, chips); undo.push(() => del('msgs', mid));
  toast(`${x.name} נוסף לרשימה`, { undo: () => undo.reverse().forEach(f => f()) });
}
function curStoreId() { const t = trip(); return (t && t.active && t.store != null) ? t.store : LS.get('shop.store', ''); }
function orderFor(storeId) { const s = stores().find(x => x.id === storeId); const all = CATS(), o = [...new Set((s?.order || []).map(c => CAT_ALIAS[c] || c))].filter(c => all.includes(c)); return [...o, ...all.filter(c => !o.includes(c))]; }
function totals() {
  let est = 0, cart = 0, noPrice = 0, need = 0;
  for (const it of items()) {
    const p = it.price;
    if (p == null) { if (rem(it) > 0) noPrice++; }
    else { est += p * (+it.qty || 0); cart += p * Math.min(+it.got || 0, +it.qty || 0); }
    if (rem(it) > 0) need++;
  }
  return { est, cart, noPrice, need, left: est - cart };
}
function findItem(name) {
  const n = norm(name); if (!n) return null;
  let hit = null;
  const sn = stemP(name);
  for (const it of items()) { const m = norm(it.name); if (m === n) return it; if (!hit && n.length > 2 && stemP(it.name) === sn) hit = it; }
  return hit;
}
function guess(name, unit) {
  const mem = D.prices[pkey(name)], ce = CAT_BY.get(norm(name)), d = ce && ce.price != null ? [ce.n, ce.price, ce.unit] : longest(name, DEFP2);
  const u = unit || (mem?.uset ? mem.unit : null) || d?.[2] || mem?.unit || 'יח׳';
  let price = null; const sp = mem?.sp?.[storeName()];
  if (sp && sp.u === u && sp.p != null) price = sp.p;
  else if (mem && mem.price != null && mem.unit === u) price = mem.price;
  else if (d && d[2] === u) price = d[1];
  return { cat: mem?.cat ? catName(mem.cat) : catOf(name), unit: u, price };
}
function remember(it, use, buy) {
  const k = pkey(it.name), cur = D.prices[k];
  const v = { ...(cur || {}), name: cur?.name || it.name, price: it.price != null ? r2(+it.price) : (cur?.price ?? null), unit: it.price != null || it.uset ? it.unit : (cur?.unit ?? it.unit), ...((it.uset || cur?.uset) ? { uset: true } : {}), cat: it.cat || cur?.cat || catOf(it.name), uses: (+cur?.uses || 0) + (use ? 1 : 0) };
  if (buy) { v.bt = addDay(cur?.bt, buy.at); if (buy.q > 0) v.lq = r2(buy.q); }
  if (!cur || canon(cur) !== canon(v)) put('prices', k, v);
}

/* ---------- actions ---------- */
function addParts(parts, undo, opts = {}) {
  const chips = [];
  for (const p of parts) {
    const ex = findItem(p.name);
    if (ex) {
      const prev = { qty: ex.qty, unit: ex.unit, price: ex.price ?? null, got: ex.got || 0 }, pt = {};
      if (rem(ex) <= 0) pt.qty = r2((+ex.got || 0) + (p.qty ?? 1));
      else if (p.more) pt.qty = r2(+ex.qty + (p.qty ?? 1));
      else if (p.qty != null && p.qty !== +ex.qty && !opts.keep) pt.qty = p.qty;
      if (p.unit && p.unit !== ex.unit) { pt.unit = p.unit; pt.uset = true; }
      if (p.price != null) pt.price = p.price;
      if (Object.keys(pt).length) {
        patch('items', ex.id, pt);
        if (pt.price != null) remember({ ...ex, ...pt });
        undo.push(() => patch('items', ex.id, prev));
        chips.push({ id: ex.id, n: ex.name, q: pt.qty ?? ex.qty, u: pt.unit || ex.unit, t: 'upd' });
      } else chips.push({ id: ex.id, n: ex.name, q: ex.qty, u: ex.unit, t: 'dup' });
    } else {
      const g = guess(p.name, p.unit), id = gid('i');
      const it = { name: p.name, qty: p.qty ?? 1, unit: g.unit, uset: !!p.unit, price: p.price ?? p.wprice ?? g.price, cat: p.cat || g.cat, by: ME.id, at: Date.now(), got: 0 };
      put('items', id, it);
      remember(it, true);
      undo.push(() => del('items', id));
      chips.push({ id, n: it.name, q: it.qty, u: it.unit, t: 'new' });
    }
  }
  return chips;
}
function gotNames(names, undo) {
  const chips = [];
  for (const n of names) { const it = findItem(n); if (!it) continue; const prev = it.got || 0; patch('items', it.id, { got: +it.qty, gotBy: ME.id }); undo.push(() => patch('items', it.id, { got: prev })); chips.push({ id: it.id, n: it.name, q: it.qty, u: it.unit, t: 'got' }); }
  return chips;
}
function rmNames(names, undo) {
  const chips = [];
  for (const n of names) { const it = findItem(n); if (!it) continue; const { id, ...data } = it; del('items', id); undo.push(() => put('items', id, data)); chips.push({ id, n: it.name, q: it.qty, u: it.unit, t: 'rm' }); }
  return chips;
}
function say(text, chips = [], extra = {}) {
  const id = gid('m'); put('msgs', id, { kind: 'm', text, by: ME.id, at: Date.now(), chips, ...extra });
  const nw = chips.filter(c => c.t === 'new').map(c => c.n); if (nw.length) pushItems(nw);
  return id;
}
function sys(ev, data = {}) {
  put('msgs', gid('m'), { kind: 'sys', ev, by: ME.id, at: Date.now(), ...data });
  if (ev === 'start') { const st = stores().find(s => s.id === data.store)?.name; pushOut('trip', `${ME.name} בקנייה עכשיו`, `${st ? 'ב' + st + '. ' : ''}רוצים להוסיף משהו?`, 'add'); }
}
function ask(text, opts, itemId) {
  put('msgs', gid('m'), { kind: 'q', text, opts, itemId: itemId || null, by: ME.id, at: Date.now(), ans: null, ansBy: null });
  pushOut('q', `שאלה מ${ME.name}`, text, 'chat');
}

function handleText(raw) {
  const t = raw.trim(); if (!t) return;
  const c = classify(t); if (!c) return;
  if (c.kind === 'q') { ask(t, c.opts, c.itemId); return; }
  const undo = []; let chips = [];
  if (c.kind === 'add') chips = addParts(c.parts, undo);
  else if (c.kind === 'got') chips = gotNames(c.names, undo);
  else if (c.kind === 'rm') chips = rmNames(c.names, undo);
  const mid = say(t, chips);
  undo.push(() => del('msgs', mid));
  const n = chips.filter(x => x.t !== 'dup').length;
  if (n) {
    const verb = c.kind === 'add' ? (n === 1 ? 'נוסף פריט' : `נוספו ${n} פריטים`) : c.kind === 'got' ? 'סומן כנקנה' : 'הוסר מהרשימה';
    toast(verb, { undo: () => undo.reverse().forEach(f => f()) });
  } else if (c.kind === 'add' && chips.length) toast('זה כבר ברשימה');
}
function addWeeklyText(raw) {
  const c = classify(raw); if (!c || c.kind !== 'add') { toast('כתבו פריטים, למשל: חלב, 2 לחם, ביצים'); return; }
  for (const p of c.parts) {
    const ex = all('weekly').find(w => norm(w.name) === norm(p.name));
    const g = guess(p.name, p.unit);
    if (ex) patch('weekly', ex.id, { qty: p.qty ?? ex.qty, unit: p.unit || ex.unit, ...(p.price != null ? { price: p.price } : {}) });
    else { const w = { name: p.name, qty: p.qty ?? 1, unit: g.unit, price: p.price ?? g.price, cat: g.cat, at: Date.now() }; put('weekly', gid('w'), w); remember(w, true); }
  }
  toast(c.parts.length === 1 ? 'נוסף לרשימה השבועית' : `נוספו ${c.parts.length} פריטים לרשימה השבועית`);
}
function answer(mid, i) {
  const m = D.msgs[mid]; if (!m || m.ans) return;
  const opt = m.opts?.[i]; if (opt == null) return;
  patch('msgs', mid, { ans: opt, ansBy: ME.id, ansAt: Date.now() });
  if (m.itemId && D.items[m.itemId]) patch('items', m.itemId, { pick: opt });
  pushOut('ans', `תשובה מ${ME.name}`, `${m.text} ← ${opt}`, 'shop');
}

/* ---------- remote events → pop-ups ---------- */
const fresh = new Map();
function onRemote(changes, first) {
  if (first) return;
  for (const { c, i, old, nw } of changes) {
    if (!nw) continue;
    if (c === 'items' && !old && nw.by !== ME.id && nw.at > loadTime - 5000) {
      fresh.set(i, Date.now()); setTimeout(() => { fresh.delete(i); render(); }, 12000);
      const shopping = !$('#shop').hidden;
      pop(`נוסף לרשימה: ${nw.name} (${nmOther(nw.by)})`, shopping ? 'נוסף פריט לקנייה' : 'נוסף פריט לרשימה');
    }
    if (c === 'msgs' && nw.by !== ME.id && !old && nw.at > loadTime - 5000) {
      if (nw.kind === 'q') pop(`שאלה מ${nmOther(nw.by)}: ${nw.text}`, 'שאלה');
      else if (nw.kind === 'sys') { const s = sysText(nw); if (s) pop(s); }
      else if (!(nw.chips || []).some(x => x.t === 'new')) pop(`${nmOther(nw.by)}: ${nw.text}`, 'הודעה');
    }
    if (c === 'msgs' && old && !old.ans && nw.ans && nw.ansBy !== ME.id) pop(`תשובה מ${nmOther(nw.ansBy)}: ${nw.ans}`, 'תשובה לשאלה');
  }
}
function pop(text, title) {
  toast(text, { ms: 5000 });
  if (document.hidden && title && !LS.get('shop.push', false) && 'Notification' in window && Notification.permission === 'granted' && LS.get('shop.notify', false)) {
    navigator.serviceWorker?.ready.then(r => r.showNotification(title, { body: text, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'shop', renotify: true, lang: 'he', dir: 'rtl' })).catch(() => {});
  }
}

/* ---------- notifications to the phone (also when the app is closed) ---------- */
const VAPID = 'BLHeY-uOx1Ttei3W2X82nKSUSy71iG8fw2_gmACAcxzdvI0D0MA_Asi3wVLGV-cFHXs19ay2NTT5wDgmsRe_jHE';
const pushOk = () => 'PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const subKey = e => 'k' + hash(e);
async function subscribePush() {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(() => r(new Error('no_sw')), 8000))]);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
  const j = sub.toJSON(), me = D.members[ME.id], cur = me?.push || {};
  const entry = { e: j.endpoint, k: j.keys.p256dh, a: j.keys.auth, at: Date.now() };
  const next = { ...cur, [subKey(j.endpoint)]: entry };
  if (me) patch('members', ME.id, { push: next }); else put('members', ME.id, { name: ME.name, at: Date.now(), push: next });
  LS.set('shop.push', true); LS.set('shop.notify', true); LS.set('shop.pushAt', Date.now());
}
async function enablePush() {
  if (!pushOk()) { toast('הטלפון הזה לא תומך בהתראות'); return false; }
  const perm = await Notification.requestPermission().catch(() => 'denied');
  if (perm !== 'granted') { toast('ההתראות חסומות. אפשר להפעיל בהגדרות הטלפון ← אפליקציות ← קניות ← התראות'); return false; }
  try { await subscribePush(); toast('התראות הופעלו 🔔'); return true; }
  catch (e) { console.warn('push', e); toast('לא הצלחתי להפעיל התראות. נסו שוב.'); return false; }
}
async function disablePush() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { const cur = { ...(D.members[ME.id]?.push || {}) }; delete cur[subKey(sub.endpoint)]; patch('members', ME.id, { push: cur }); await sub.unsubscribe(); } } catch {}
  LS.set('shop.push', false); LS.set('shop.notify', false);
}
async function togglePush() { if (LS.get('shop.push', false)) { await disablePush(); toast('ההתראות כובו'); } else await enablePush(); if (!$('#sheet').hidden && $('#sNo')) $('#sNo').textContent = pushLabel(); }
const pushLabel = () => LS.get('shop.push', false) ? 'התראות פועלות. לחצו לכיבוי' : 'הפעלת התראות';
// keep this phone's registration fresh (once a day)
function ensurePush() {
  if (!pushOk() || Notification.permission !== 'granted' || !(LS.get('shop.push', false) || LS.get('shop.notify', false))) return;
  const mine = Object.values(D.members[ME.id]?.push || {});
  if (LS.get('shop.pushAt', 0) > Date.now() - DAY && mine.length) return;
  setTimeout(() => subscribePush().catch(e => console.warn('push refresh', e)), 3000);
}
function offerPush() {
  if (!H || !pushOk() || Notification.permission !== 'default' || LS.get('shop.askedPush', false)) return;
  LS.set('shop.askedPush', true);
  toast('לקבל התראה כשמישהו מוסיף פריט או יוצא לקנייה?', { act: { label: 'הפעלה', fn: enablePush }, ms: 15000 });
}
// tell the rest of the family
const othersHavePush = () => Object.entries(D.members || {}).some(([id, m]) => id !== ME?.id && m?.push && Object.keys(m.push).length);
function pushOut(tag, title, body, go) {
  if (!H || !othersHavePush()) return;
  fetch(`${API}/functions/v1/notify`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ hid: H.hid, secret: H.secret, from: ME.id, tag, title, body, go }) }).catch(() => {});
}
let pushItemsT, pushItemsQ = [];
function pushItems(names) {
  pushItemsQ.push(...names); clearTimeout(pushItemsT);
  pushItemsT = setTimeout(() => { const n = [...new Set(pushItemsQ)]; pushItemsQ = []; if (n.length) pushOut('items', n.length === 1 ? 'נוסף לרשימה' : `נוספו ${n.length} פריטים`, `${ME.name}: ${n.slice(0, 12).join(', ')}${n.length > 12 ? '…' : ''}`, otherTrips().length ? 'shop' : 'list'); }, 2500);
}

/* ---------- autocomplete ---------- */
const SKIPW = new Set([...FILL, 'עוד', 'וחצי', 'קניתי', 'קנינו', 'לקחתי', 'בלי', 'תוריד', 'תורידו', 'למחוק', 'מחק']);
function products() { return Object.values(D.prices || {}).filter(x => x && x.name); }
function suggest(q, limit = 8) {
  const qn = norm(q); if (!qn) return [];
  const seen = new Set(), out = [];
  const pool = [...products().map(x => ({ name: x.name, cat: x.cat, base: 3000 + Math.min(+x.uses || 0, 200) * 10 })), ...CATALOG.map(e => ({ name: e.name, cat: e.cat, base: 1000 - e.rank * 5 }))];
  for (const c of pool) {
    const n = norm(c.name); if (seen.has(n)) continue; seen.add(n);
    if (n === qn) continue;
    let sc = 0;
    if (n.startsWith(qn)) sc = 20000; else if (n.split(' ').some(w => w.startsWith(qn))) sc = 10000; else continue;
    out.push({ ...c, sc: sc + c.base - n.length });
  }
  return out.sort((a, b) => b.sc - a.sc).slice(0, limit);
}
function splitQuery(v) {
  const cut = Math.max(v.lastIndexOf(','), v.lastIndexOf('\n'), v.lastIndexOf('،'), v.lastIndexOf(';'));
  const seg = v.slice(cut + 1), toks = seg.split(/(\s+)/);
  let i = 0, pre = '';
  while (i < toks.length) {
    const t = toks[i], tt = t.trim();
    if (!tt) { pre += t; i++; continue; }
    if (i === toks.length - 1) break;
    if (/^[x×]?\d+(\.\d+)?[x×]?$/.test(tt) || NUMW[tt] !== undefined || unitOf(tt) || SKIPW.has(tt)) { pre += t; i++; continue; }
    break;
  }
  return { head: v.slice(0, cut + 1) + pre, q: toks.slice(i).join('') };
}
function attachSuggest(input, box, after) {
  const hide = () => { box.hidden = true; box.innerHTML = ''; };
  const upd = () => {
    const v = input.value;
    if (input.selectionStart !== v.length || !v.trim() || /[?]/.test(v)) return hide();
    const { q } = splitQuery(v);
    if (!q.trim()) return hide();
    const list = suggest(q.trim());
    if (!list.length) return hide();
    box.innerHTML = list.map(x => `<button type="button" data-sg="${esc(x.name)}"><i class="dot" style="--c:${catColor(x.cat)}"></i>${esc(x.name)}</button>`).join('');
    box.hidden = false; box.scrollLeft = 0;
  };
  input.addEventListener('input', upd);
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) hide(); }, 150));
  box.addEventListener('pointerdown', e => { if (e.target.closest('[data-sg]')) e.preventDefault(); });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-sg]'); if (!b) return;
    const { head } = splitQuery(input.value);
    input.value = head + b.dataset.sg + ', ';
    input.focus(); input.setSelectionRange(input.value.length, input.value.length);
    after?.(); hide();
  });
  return hide;
}

/* ---------- toasts ---------- */
function toast(text, o = {}) {
  const el = document.createElement('div'); el.className = 'toast';
  const s = document.createElement('span'); s.textContent = text; el.append(s);
  if (o.undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'ביטול'; b.onclick = () => { o.undo(); el.remove(); }; el.append(b); }
  if (o.act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.act.label; b.onclick = () => { el.remove(); o.act.fn(); }; el.append(b); }
  $('#toasts').append(el);
  while ($('#toasts').children.length > 1) $('#toasts').firstChild.remove();
  setTimeout(() => el.remove(), o.ms || (o.undo || o.act ? 6000 : 3500));
}

/* ---------- rendering ---------- */
let tab = LS.get('shop.tab', 'list'), rT;
const renderSoon = () => { cancelAnimationFrame(rT); rT = requestAnimationFrame(render); };
function render() {
  if (!H || !ME) return;
  renderHead(); if (tab === 'chat') renderChat(); if (tab === 'list') renderList(); if (tab === 'weekly') renderLists();
  if (!$('#shop').hidden) renderShop();
}
function renderHead() {
  const t = totals();
  $('#sub').textContent = !loaded && !items().length ? 'טוען…' : t.need ? `${t.need} פריטים · כ־${fmt(t.left)} ₪` : 'הרשימה ריקה';
  const c = $('#cnt'); c.hidden = !t.need; c.textContent = t.need;
  const tr = trip(), live = $('#live'), others = otherTrips();
  const stN = t => stores().find(s => s.id === t.store)?.name || '';
  if (tr?.active && $('#shop').hidden) {
    live.innerHTML = `<span>הקנייה שלך פתוחה${stN(tr) ? ' · ' + esc(stN(tr)) : ''}${others.length ? ' · גם ' + esc(others.map(o => nmOther(o.by)).join(' ו')) + ' בקנייה' : ''}</span><button type="button" data-act="open-shop">חזרה לקנייה</button>`;
    live.hidden = false;
  } else if (others.length && $('#shop').hidden) {
    const o = others[0];
    live.innerHTML = `<span>${esc(others.map(x => nmOther(x.by)).join(' ו'))} בקנייה עכשיו${others.length === 1 && stN(o) ? ' · ' + esc(stN(o)) : ''}</span><button type="button" data-act="addnow">להוסיף משהו</button>`;
    live.hidden = false;
  } else live.hidden = true;
  $('#goShop span').textContent = tr?.active ? 'לקנייה' : 'קנייה';
}
function chipHtml(c) {
  const exists = !!D.items[c.id];
  const lbl = c.t === 'dup' ? `${c.n} · כבר ברשימה` : (c.q != null && (+c.q !== 1 || (c.u && c.u !== 'יח׳')) ? `${c.n} · ${qtyTxt(c.q, c.u)}` : c.n);
  const cc = D.items[c.id]?.cat; return `<button type="button" class="chip ${c.t}" ${cc ? `style="--c:${catColor(cc)}"` : ''} ${exists ? `data-edit="${esc(c.id)}"` : 'disabled'}>${cc ? `<i class="dot" style="--c:${catColor(cc)}"></i>` : ''}${esc(lbl)}</button>`;
}
function sysText(m) {
  if (m.ev === 'start') { const st = stores().find(s => s.id === m.store); return `${m.by === ME.id ? 'יצאת' : nmOther(m.by) + ' בדרך'} לקנות${st ? ' ב' + st.name : ''}`; }
  if (m.ev === 'end') return `הקנייה הסתיימה: ${m.count} פריטים, כ־${fmt(m.total || 0)} ₪`;
  if (m.ev === 'weekly') return `${m.count} פריטים נוספו מהרשימה השבועית · ${nm(m.by)}`;
  return '';
}
function msgHtml(m) {
  const mine = m.by === ME.id;
  if (m.kind === 'sys') return `<div class="sys">${esc(sysText(m))}</div>`;
  const who = mine ? '' : `<div class="who ${colorOf(m.by)}">${esc(nmOther(m.by))}</div>`;
  if (m.kind === 'q') {
    const body = m.ans
      ? `<div class="ans">נבחר: <b>${esc(m.ans)}</b> · ${esc(nm(m.ansBy))}</div>`
      : `<div class="opts">${(m.opts || []).map((o, i) => `<button type="button" data-ans="${esc(m.id)}" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
    return `<div class="b q ${mine ? 'me' : ''}">${who}<div class="qt">שאלה</div><p>${esc(m.text)}</p>${body}<time>${time(m.at)}</time></div>`;
  }
  const chips = (m.chips || []).length ? `<div class="chips">${m.chips.map(chipHtml).join('')}</div>` : '';
  const tick = mine && (m.chips || []).length ? svg('ticks') : '';
  return `<div class="b ${mine ? 'me' : ''}">${who}<p>${esc(m.text)}</p>${chips}<time>${time(m.at)}${tick}</time></div>`;
}
let firstChat = true;
function renderChat() {
  const v = $('#v-chat'), box = $('#msgs');
  const near = v.scrollHeight - v.scrollTop - v.clientHeight < 120;
  const ms = all('msgs').sort((a, b) => a.at - b.at).slice(-250);
  if (!ms.length) {
    box.innerHTML = `<div class="empty"><h2>כותבים כאן, כמו בוואטסאפ</h2><p>כל הודעה הופכת לפריטים ברשימה המשותפת. נסו:</p><div class="ex">
      <button type="button" data-ex="חלב, 2 לחם, ביצים">חלב, 2 לחם, ביצים</button>
      <button type="button" data-ex="קילו עגבניות ומלפפונים">קילו עגבניות ומלפפונים</button>
      <button type="button" data-ex="שמן זית 35 ש&quot;ח">שמן זית 35 ש"ח</button></div></div>`;
    return;
  }
  let html = '', lastDay = '';
  for (const m of ms) { const k = dayKey(m.at); if (k !== lastDay) { html += `<div class="day">${esc(dayLabel(m.at))}</div>`; lastDay = k; } html += msgHtml(m); }
  box.innerHTML = html;
  if (near || firstChat) { v.scrollTop = v.scrollHeight; firstChat = false; }
}
function rowHtml(it) {
  const r = rem(it), step = it.unit === 'ק״ג' ? 0.5 : 1;
  const meta = [it.pick, nm(it.by)].filter(Boolean).join(' · ');
  return `<div class="row">
    <button type="button" class="nm" data-edit="${esc(it.id)}"><b>${esc(it.name)}</b><small>${esc(meta)}</small></button>
    <div class="qty"><button type="button" aria-label="הפחתה" data-dq="${esc(it.id)}" data-d="${-step}">${svg('minus')}</button><span>${esc(qtyTxt(r, it.unit))}</span><button type="button" aria-label="הוספה" data-dq="${esc(it.id)}" data-d="${step}">${svg('plus')}</button></div>
    <button type="button" class="pr" data-edit="${esc(it.id)}">${it.price != null ? 'כ־' + fmt(it.price * r) + ' ₪' : '<span class="muted">מחיר?</span>'}</button></div>`;
}
let doneOpen = false;
function groupBy(list, order) {
  const g = new Map(order.map(c => [c, []]));
  for (const it of list) (g.get(catName(it.cat)) || g.get('אחר')).push(it);
  for (const arr of g.values()) arr.sort((a, b) => a.at - b.at);
  return [...g].filter(([, a]) => a.length);
}
function renderList() {
  const t = totals(), need = items().filter(it => rem(it) > 0), cart = items().filter(it => rem(it) <= 0);
  const last = all('trips').sort((a, b) => b.at - a.at)[0];
  let html = need.length || cart.length ? `<div class="sum"><b class="big">כ־${fmt(t.left)} ₪</b><small>${t.need} פריטים${t.noPrice ? ` · ${t.noPrice} בלי מחיר` : ''}</small>
    <button type="button" class="mini" data-act="spend" aria-label="הוצאות החודש">📊</button>
    ${need.length ? `<button type="button" class="mini" data-act="lsave" aria-label="שמירת הרשימה בשם">💾 שמירה</button>` : ''}</div>` : '';
  html += sugHtml();
  if (!need.length && !cart.length) html += `<p class="note">הרשימה ריקה. כתבו בצ'אט מה צריך, או סמנו פריטים ברשימה השבועית.</p>`;
  for (const [cat, arr] of groupBy(need, CATS())) {
    const sub = arr.reduce((s, it) => s + (it.price != null ? it.price * rem(it) : 0), 0);
    html += `<div class="cat" style="--c:${catColor(cat)}"><span><i class="dot"></i>${esc(cat)}</span><span>${sub ? 'כ־' + fmt(sub) + ' ₪' : ''}</span></div><div class="card tint" style="--c:${catColor(cat)}">${arr.map(rowHtml).join('')}</div>`;
  }
  if (cart.length) html += `<details class="done" data-done ${doneOpen ? 'open' : ''}><summary><span>בעגלה (${cart.length})</span><span>כ־${fmt(t.cart)} ₪</span></summary><div class="card">${cart.map(it => `<div class="row"><button type="button" class="nm" data-edit="${esc(it.id)}"><b>${esc(it.name)}</b><small>${esc(qtyTxt(it.qty, it.unit))}</small></button><button type="button" class="btn" data-unget="${esc(it.id)}">החזרה לרשימה</button></div>`).join('')}</div></details>`;
  $('#list').innerHTML = html;
}
const wsel = new Set(LS.get('shop.wsel', []));
let curL = LS.get('shop.curL', 'weekly');
const lsel = new Map();
const curList = () => D.lists?.[curL] ? { ...D.lists[curL], id: curL } : null;
const savedLists = () => all('lists').sort((a, b) => a.at - b.at);
function listChips() {
  const L = savedLists(); if (curL !== 'weekly' && !D.lists[curL]) curL = 'weekly';
  return `<div class="lchips"><button type="button" class="${curL === 'weekly' ? 'on' : ''}" data-lsel="weekly">השבועית</button>${L.map(l => `<button type="button" class="${curL === l.id ? 'on' : ''}" data-lsel="${esc(l.id)}">${esc(l.name)}</button>`).join('')}<button type="button" data-act="lnew">+ רשימה חדשה</button></div>`;
}
function renderLists() { const chips = listChips(); if (curL === 'weekly') renderWeekly(chips); else renderSaved(chips); }
function renderSaved(chips) {
  const l = curList(), its = (l.items || []).map(x => ({ ...x, cat: catName(x.cat || catOf(x.name)) }));
  if (!lsel.has(l.id)) lsel.set(l.id, new Set(its.map(x => x.i)));
  const sel = lsel.get(l.id); for (const k of [...sel]) if (!its.some(x => x.i === k)) sel.delete(k);
  const inList = new Set(items().filter(it => rem(it) > 0).map(it => norm(it.name)));
  let html = chips + `<div class="lhead"><h2>${esc(l.name)}</h2><button type="button" class="btn" data-act="lren">שינוי שם</button><button type="button" class="btn" data-act="lupd">עדכון מהרשימה</button><button type="button" class="btn del" data-act="ldel">מחיקה</button></div>`;
  if (!its.length) html += `<div class="empty"><p>הרשימה ריקה. כתבו למטה מה להוסיף לה, למשל: חלב, 2 לחם, ביצים.</p></div>`;
  for (const [cat, arr] of groupBy(its.map(x => ({ ...x, at: 0 })), CATS())) {
    html += `<div class="cat" style="--c:${catColor(cat)}"><span><i class="dot"></i>${esc(cat)}</span></div><div class="card tint" style="--c:${catColor(cat)}">` + arr.map(x => `<div class="wrow">
      <label><input type="checkbox" data-lchk="${esc(x.i)}" ${sel.has(x.i) ? 'checked' : ''}><span class="t"><span>${esc(x.name)}</span><small>${esc(qtyTxt(x.qty || 1, x.unit))}${x.price != null ? ` · כ־${fmt(x.price * (x.qty || 1))} ₪` : ''}</small></span></label>
      ${inList.has(norm(x.name)) ? '<span class="tag">ברשימה</span>' : ''}
      <button type="button" class="icon x" aria-label="הסרה מהרשימה השמורה" data-lrm="${esc(x.i)}">✕</button></div>`).join('') + `</div>`;
  }
  const n = sel.size;
  if (its.length) html += `<div class="wadd"><button type="button" class="btn pri" data-act="ladd" ${n ? '' : 'disabled'}>${n ? `הוספת ${n} פריטים לרשימת הקניות` : 'סמנו מה להוסיף'}</button></div>`;
  $('#weekly').innerHTML = html;
}
const listItem = it => ({ i: gid('x'), name: it.name, qty: +it.qty || 1, unit: it.unit || 'יח׳', price: it.price ?? null, cat: it.cat || catOf(it.name) });
function saveListSheet(fromCurrent) {
  const cur = items().filter(it => rem(it) > 0);
  const d = new Date(), def = fromCurrent ? `קנייה ${d.getDate()}/${d.getMonth() + 1}` : '';
  openSheet(`<h2>${fromCurrent ? 'שמירת הרשימה בשם' : 'רשימה שמורה חדשה'}</h2>
    <p>${fromCurrent ? `${cur.length} הפריטים שברשימה עכשיו יישמרו, ואפשר יהיה להוסיף אותם שוב בלחיצה מהלשונית "רשימות".` : 'למשל: שבת, על האש, אירוח, פסח. אחרי השמירה כותבים למטה מה נכנס אליה.'}</p>
    <label class="f">שם הרשימה<input id="lN" value="${esc(def)}" maxlength="30" placeholder="למשל: על האש"></label>
    ${!fromCurrent && cur.length ? `<label class="chk"><input type="checkbox" id="lC"> להתחיל מ־${cur.length} הפריטים שברשימה עכשיו</label>` : ''}
    <div class="err" id="lE"></div>
    <div class="btns"><button type="button" class="btn pri wide" id="lS">שמירה</button></div>`, p => {
    const go = () => {
      const name = p.querySelector('#lN').value.trim(); if (!name) { p.querySelector('#lE').textContent = 'צריך לתת שם לרשימה'; return; }
      if (savedLists().some(l => l.name === name)) { p.querySelector('#lE').textContent = 'כבר יש רשימה בשם הזה'; return; }
      const take = fromCurrent || p.querySelector('#lC')?.checked;
      const id = gid('l'); put('lists', id, { name, items: take ? cur.slice(0, 200).map(listItem) : [], by: ME.id, at: Date.now() });
      closeSheet(); curL = id; LS.set('shop.curL', id); lsel.delete(id);
      if (fromCurrent) toast(`הרשימה "${name}" נשמרה`); setTab('weekly');
    };
    p.querySelector('#lS').onclick = go; p.querySelector('#lN').onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function addToSaved(raw) {
  const l = curList(); if (!l) return;
  const c = classify(raw); if (!c || c.kind !== 'add') { toast('כתבו פריטים, למשל: חלב, 2 לחם, ביצים'); return; }
  const its = [...(l.items || [])];
  for (const pt of c.parts) {
    const k = its.findIndex(x => norm(x.name) === norm(pt.name)), g = guess(pt.name, pt.unit);
    if (k >= 0) its[k] = { ...its[k], qty: pt.qty ?? its[k].qty, unit: pt.unit || its[k].unit, ...(pt.price != null ? { price: pt.price } : {}) };
    else { const x = listItem({ name: pt.name, qty: pt.qty ?? 1, unit: g.unit, price: pt.price ?? g.price, cat: g.cat }); its.push(x); lsel.get(l.id)?.add(x.i); remember(x, true); }
  }
  patch('lists', l.id, { items: its.slice(0, 200) });
  toast(c.parts.length === 1 ? `נוסף ל"${l.name}"` : `נוספו ${c.parts.length} פריטים ל"${l.name}"`);
}
function renderWeekly(chips = listChips()) {
  const ws = all('weekly').sort((a, b) => a.at - b.at);
  for (const id of [...wsel]) if (!D.weekly[id]) wsel.delete(id);
  if (!ws.length) {
    $('#weekly').innerHTML = chips + `<div class="empty"><h2>הרשימה השבועית</h2><p>רשימת בסיס של מה שקונים כמעט כל שבוע. כתבו למטה, למשל: "חלב, 2 לחם, ביצים, קוטג'". בכל שבוע מסמנים מה צריך ומוסיפים לרשימה בלחיצה.</p><div class="btns" style="justify-content:center"><button type="button" class="btn pri" data-act="base">להתחיל מרשימת בסיס מוכנה</button></div></div>`;
    return;
  }
  const inList = new Set(items().filter(it => rem(it) > 0).map(it => norm(it.name)));
  let html = chips + `<div class="wtools"><button type="button" class="btn" data-act="wall">סימון הכל</button><button type="button" class="btn" data-act="wnone">ניקוי סימון</button><button type="button" class="btn" data-act="base">+ מהרשימה המוכנה</button><span class="muted">${ws.length} פריטים</span></div>`;
  for (const [cat, arr] of groupBy(ws, CATS())) {
    html += `<div class="cat" style="--c:${catColor(cat)}"><span><i class="dot"></i>${esc(cat)}</span></div><div class="card tint" style="--c:${catColor(cat)}">` + arr.map(w => `<div class="wrow">
      <label><input type="checkbox" data-wsel="${esc(w.id)}" ${wsel.has(w.id) ? 'checked' : ''}><span class="t"><span>${esc(w.name)}</span><small>${esc(qtyTxt(w.qty, w.unit))}${w.price != null ? ` · כ־${fmt(w.price * w.qty)} ₪` : ''}</small></span></label>
      ${inList.has(norm(w.name)) ? '<span class="tag">ברשימה</span>' : ''}
      <button type="button" class="icon" aria-label="עריכה" data-wedit="${esc(w.id)}">${svg('dots')}</button></div>`).join('') + `</div>`;
  }
  const n = wsel.size;
  html += `<div class="wadd"><button type="button" class="btn pri" data-act="wadd" ${n ? '' : 'disabled'}>${n ? `הוספת ${n} פריטים לרשימה` : 'סמנו מה צריך השבוע'}</button></div>`;
  $('#weekly').innerHTML = html;
}

/* ---------- shopping mode ---------- */
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch {} }
function openShop() {
  const tr = trip();
  if (!tr?.active) { const st = LS.get('shop.store', ''); put('meta', tripKey(), { active: true, by: ME.id, store: st, start: Date.now() }); sys('start', { store: st }); }
  $('#shop').hidden = false; history.pushState({ shop: 1 }, ''); keepAwake(); renderShop(); renderHead();
}
function hideShop(fromPop) { if ($('#shop').hidden) return; $('#shop').hidden = true; if (!fromPop && history.state?.shop) history.back(); render(); }
function renderShop() {
  const sid = curStoreId(), order = orderFor(sid), st = stores();
  $('#shStores').innerHTML = [`<button type="button" class="${sid === '' ? 'on' : ''}" data-store="">סדר רגיל</button>`, ...st.map(s => `<button type="button" class="${s.id === sid ? 'on' : ''}" data-store="${esc(s.id)}">${esc(s.name)}</button>`),
    sid ? `<button type="button" data-act="order" data-id="${esc(sid)}">סידור המחלקות</button>` : '', `<button type="button" data-act="add-store">+ חנות</button>`].join('');
  const s = st.find(x => x.id === sid);
  $('#shSub').textContent = s ? s.name : 'בחרו חנות כדי לסדר לפי המחלקות שלה';
  const need = items().filter(it => rem(it) > 0), got = items().filter(it => (+it.got || 0) > 0);
  const qs = all('msgs').filter(m => m.kind === 'q' && !m.ans && m.at > Date.now() - 6 * 3600e3).sort((a, b) => a.at - b.at);
  let html = sugHtml() + qs.map(m => `<div class="qcard"><small>שאלה מ${esc(nm(m.by))}</small><p>${esc(m.text)}</p><div class="opts">${(m.opts || []).map((o, i) => `<button type="button" data-ans="${esc(m.id)}" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  if (!need.length) html += `<div class="empty"><h2>${got.length ? 'הכל בעגלה' : 'אין מה לקנות'}</h2><p>${got.length ? 'לחצו "סיימתי" כדי לסגור את הקנייה.' : 'הרשימה ריקה.'}</p></div>`;
  for (const [cat, arr] of groupBy(need, order)) {
    html += `<div class="scat" style="--c:${catColor(cat)}"><span><i class="dot"></i>${esc(cat)}</span><span>${arr.length}</span></div><div class="card tint" style="--c:${catColor(cat)}">` + arr.map(it => {
      const r = rem(it), sm = [qtyTxt(r, it.unit), it.pick, (+it.got || 0) > 0 ? `נקנו ${r2(it.got)}` : ''].filter(Boolean).join(' · ');
      return `<div class="srow ${fresh.has(it.id) ? 'fresh' : ''}" data-row="${esc(it.id)}"><button type="button" class="tap" data-got="${esc(it.id)}"><span class="box">${svg('check')}</span><span class="sn"><b>${esc(it.name)}</b><small>${esc(sm)}</small></span><span class="sp">${it.price != null ? fmt(it.price * r) + ' ₪' : ''}</span></button><button type="button" class="more" aria-label="אפשרויות" data-sitem="${esc(it.id)}">${svg('dots')}</button></div>`;
    }).join('') + `</div>`;
  }
  if (got.length) html += `<details class="done" data-done ${doneOpen ? 'open' : ''}><summary><span>נקנו (${got.length})</span><span>${svg('down')}</span></summary><div class="card">${got.map(it => `<div class="srow isgot"><button type="button" class="tap" data-unget="${esc(it.id)}"><span class="box">${svg('check')}</span><span class="sn"><b>${esc(it.name)}</b><small>${esc(qtyTxt(Math.min(+it.got, +it.qty), it.unit))}${it.gotBy && it.gotBy !== ME.id ? ' · לקח/ה ' + esc(nmOther(it.gotBy)) : ''} · לחיצה מחזירה לרשימה</small></span><span class="sp">${it.price != null ? fmt(it.price * Math.min(+it.got, +it.qty)) + ' ₪' : ''}</span></button></div>`).join('')}</div></details>`;
  const body = $('#shBody'), top = body.scrollTop; body.innerHTML = html; body.scrollTop = top;
  const t = totals(), myCart = got.filter(mineGot).reduce((s2, it) => s2 + (it.price != null ? it.price * Math.min(+it.got, +it.qty) : 0), 0);
  t.cart = myCart;
  $('#shCart').textContent = fmt(t.cart) + ' ₪';
  $('#shOf').textContent = `מתוך כ־${fmt(t.est)} ₪${t.noPrice ? ` · ${t.noPrice} בלי מחיר` : ''}`;
  $('#shProg').style.width = (t.est ? Math.min(100, t.cart / t.est * 100) : 0) + '%';
}
function markGot(id, btnRow) {
  const it = D.items[id]; if (!it) return;
  btnRow?.classList.add('going');
  setTimeout(() => { patch('items', id, { got: +it.qty, gotBy: ME.id }); }, 260);
}
function finishTrip() {
  const got = items().filter(it => (+it.got || 0) > 0 && mineGot(it));
  const total = got.reduce((s, it) => s + (it.price != null ? it.price * Math.min(+it.got, +it.qty) : 0), 0);
  const tr = trip(), stName = stores().find(s => s.id === tr?.store)?.name || '';
  const now = Date.now(), tid = gid('t');
  for (const it of got) {
    remember(it, false, { at: now, q: Math.min(+it.got, +it.qty) });
    if (+it.got >= +it.qty) del('items', it.id); else patch('items', it.id, { qty: r2(+it.qty - +it.got), got: 0, gotBy: null });
  }
  put('trips', tid, { at: now, by: ME.id, store: stName, total: r2(total), count: got.length, items: got.slice(0, 150).map(it => ({ n: it.name, q: r2(Math.min(+it.got, +it.qty)), u: it.unit, p: it.price ?? null, c: catName(it.cat) })) });
  put('meta', tripKey(), { active: false, by: ME.id, end: Date.now(), store: tr?.store ?? '' });
  if (D.meta.trip?.active && D.meta.trip.by === ME.id) patch('meta', 'trip', { active: false, end: Date.now() });
  sys('end', { count: got.length, total: r2(total) });
  try { wakeLock?.release(); } catch {}
  hideShop(); closeSheet(); toast(`הקנייה נשמרה: כ־${fmt(total)} ₪ · החודש: כ־${fmt(monthSum())} ₪`, { act: { label: '📷 צילום קבלה', fn: () => receiptPick(tid) }, ms: 10000 });
}
function setStore(id) { LS.set('shop.store', id); const tr = trip(); if (tr?.active) patch('meta', myTripId(), { store: id }); renderShop(); }

/* ---------- sheets ---------- */
function openSheet(html, bind) { $('#panel').innerHTML = html; $('#sheet').hidden = false; bind?.($('#panel')); const f = $('#panel').querySelector('input,select,button'); f?.focus({ preventScroll: true }); }
function closeSheet() { $('#sheet').hidden = true; $('#panel').innerHTML = ''; }
const unitOpts = sel => UNITS.map(u => `<option ${u === sel ? 'selected' : ''}>${u}</option>`).join('');
const catOpts = sel => CATS().map(c => `<option ${c === catName(sel) ? 'selected' : ''}>${esc(c)}</option>`).join('') + '<option value="__new">+ קטגוריה חדשה…</option>';
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };

function bindCatSelect(p) {
  const sel = p.querySelector('#eC'); if (!sel) return;
  let prev = sel.value;
  sel.onchange = () => {
    if (sel.value !== '__new') { prev = sel.value; return; }
    const n = (prompt('שם הקטגוריה החדשה') || '').trim().slice(0, 30);
    if (!n) { sel.value = prev; return; }
    if (!CATS().includes(n)) { const l = catList(), used = new Set(l.map(x => x.c)); const c = PALETTE.find(x => !used.has(x)) || PALETTE[l.length % PALETTE.length]; put('meta', 'cats', { list: [...l.filter(x => x.n !== 'אחר'), { n, c }, l.find(x => x.n === 'אחר')] }); }
    sel.innerHTML = catOpts(n); prev = n;
  };
}
function editItem(id) {
  const it = D.items[id]; if (!it) return;
  const inW = all('weekly').some(w => norm(w.name) === norm(it.name));
  openSheet(`<h2>${esc(it.name)}</h2><p>נוסף ע״י ${esc(nm(it.by))} · ${esc(new Date(it.at).toLocaleDateString('he-IL'))}</p>
    <label class="f">שם<input id="eN" value="${esc(it.name)}"></label>
    <div class="grid2"><label class="f">כמות<input id="eQ" inputmode="decimal" value="${esc(r2(it.qty))}"></label><label class="f">יחידה<select id="eU">${unitOpts(it.unit)}</select></label></div>
    <div class="grid2"><label class="f">מחיר משוער ליחידה (₪)<input id="eP" inputmode="decimal" value="${it.price != null ? esc(it.price) : ''}" placeholder="לא ידוע"></label><label class="f">קטגוריה<select id="eC">${catOpts(it.cat)}</select></label></div>
    <label class="f">בחירה / הערה<input id="eK" value="${esc(it.pick || '')}" placeholder="למשל: תנובה, 3%"></label>
    <div class="btns"><button type="button" class="btn pri wide" id="eS">שמירה</button><button type="button" class="btn" id="eW" ${inW ? 'disabled' : ''}>${inW ? 'ברשימה השבועית' : 'לרשימה השבועית'}</button><button type="button" class="btn del" id="eD">מחיקה</button></div>`, p => {
    p.querySelector('#eS').onclick = () => {
      const name = p.querySelector('#eN').value.trim() || it.name, q = num(p.querySelector('#eQ').value), pr = num(p.querySelector('#eP').value);
      const v = { name, qty: q && q > 0 ? q : it.qty, unit: p.querySelector('#eU').value, uset: true, price: pr, cat: p.querySelector('#eC').value, pick: p.querySelector('#eK').value.trim() };
      patch('items', id, v); remember({ ...it, ...v }); closeSheet();
    };
    bindCatSelect(p);
    p.querySelector('#eW').onclick = () => { put('weekly', gid('w'), { name: it.name, qty: it.qty, unit: it.unit, price: it.price ?? null, cat: it.cat, at: Date.now() }); toast('נוסף לרשימה השבועית'); closeSheet(); };
    p.querySelector('#eD').onclick = () => { const { id: _, ...data } = it; del('items', id); closeSheet(); toast('נמחק', { undo: () => put('items', id, data) }); };
  });
}
function editWeekly(id) {
  const w = D.weekly[id]; if (!w) return;
  openSheet(`<h2>${esc(w.name)}</h2><p>פריט ברשימה השבועית</p>
    <label class="f">שם<input id="eN" value="${esc(w.name)}"></label>
    <div class="grid2"><label class="f">כמות<input id="eQ" inputmode="decimal" value="${esc(r2(w.qty))}"></label><label class="f">יחידה<select id="eU">${unitOpts(w.unit)}</select></label></div>
    <div class="grid2"><label class="f">מחיר משוער ליחידה (₪)<input id="eP" inputmode="decimal" value="${w.price != null ? esc(w.price) : ''}"></label><label class="f">קטגוריה<select id="eC">${catOpts(w.cat)}</select></label></div>
    <div class="btns"><button type="button" class="btn pri wide" id="eS">שמירה</button><button type="button" class="btn del" id="eD">הסרה מהרשימה השבועית</button></div>`, p => {
    p.querySelector('#eS').onclick = () => { const q = num(p.querySelector('#eQ').value); patch('weekly', id, { name: p.querySelector('#eN').value.trim() || w.name, qty: q && q > 0 ? q : w.qty, unit: p.querySelector('#eU').value, price: num(p.querySelector('#eP').value), cat: p.querySelector('#eC').value }); remember({ ...w, cat: p.querySelector('#eC').value, price: num(p.querySelector('#eP').value) }); closeSheet(); };
    bindCatSelect(p);
    p.querySelector('#eD').onclick = () => { del('weekly', id); wsel.delete(id); LS.set('shop.wsel', [...wsel]); closeSheet(); };
  });
}
function shopItem(id) {
  const it = D.items[id]; if (!it) return;
  let got = +it.got || 0; const step = it.unit === 'ק״ג' ? 0.5 : 1;
  openSheet(`<h2>${esc(it.name)}</h2><p>צריך ${esc(qtyTxt(it.qty, it.unit))}${it.pick ? ' · ' + esc(it.pick) : ''}</p>
    <label class="f">כמה נכנס לעגלה?</label>
    <div class="stepper"><button type="button" id="gM" aria-label="פחות">${svg('minus')}</button><b id="gV"></b><button type="button" id="gP" aria-label="יותר">${svg('plus')}</button></div>
    <label class="f">מחיר ליחידה בפועל (₪)<input id="eP" inputmode="decimal" value="${it.price != null ? esc(it.price) : ''}" placeholder="לא ידוע"></label>
    <div class="btns"><button type="button" class="btn pri wide" id="eS">שמירה</button><button type="button" class="btn del" id="eD">הסרה מהרשימה</button></div>
    <hr><label class="f">לשאול את הבית<input id="eA" placeholder="למשל: תנובה או טרה?"></label>
    <div class="btns"><button type="button" class="btn acc wide" id="eAsk">שליחת שאלה</button></div>`, p => {
    const show = () => { p.querySelector('#gV').textContent = qtyTxt(got, it.unit); };
    show();
    p.querySelector('#gM').onclick = () => { got = Math.max(0, r2(got - step)); show(); };
    p.querySelector('#gP').onclick = () => { got = r2(got + step); show(); };
    p.querySelector('#eS').onclick = () => { const pr = num(p.querySelector('#eP').value); const v = { got, gotBy: got > 0 ? ME.id : null, price: pr }; if (got > +it.qty) v.qty = got; patch('items', id, v); remember({ ...it, ...v }); closeSheet(); };
    p.querySelector('#eD').onclick = () => { const { id: _, ...data } = it; del('items', id); closeSheet(); toast('הוסר', { undo: () => put('items', id, data) }); };
    p.querySelector('#eAsk').onclick = () => {
      const t = p.querySelector('#eA').value.trim(); if (!t) return;
      const q = makeQuestion(t.endsWith('?') ? t : t + '?', it);
      if (q.opts.length < 2) { toast('כתבו שתי אפשרויות עם "או", למשל: תנובה או טרה?'); return; }
      ask(`${it.name}: ${t.endsWith('?') ? t : t + '?'}`, q.opts, id); closeSheet(); toast('השאלה נשלחה לבני הבית');
    };
  });
}
function addStoreSheet() {
  openSheet(`<h2>חנות חדשה</h2><p>לכל חנות יש סדר מחלקות משלה. אחרי השמירה מסדרים את המחלקות לפי הסדר בחנות.</p>
    <label class="f">שם החנות<input id="sN" placeholder="למשל: הסופר ליד הבית"></label>
    <div class="btns"><button type="button" class="btn pri wide" id="sS">שמירה וסידור מחלקות</button></div>`, p => {
    p.querySelector('#sS').onclick = () => {
      const name = p.querySelector('#sN').value.trim(); if (!name) return;
      const id = gid('s'), list = [...stores(), { id, name, order: CATS() }];
      put('meta', 'stores', { list }); setStore(id); orderSheet(id);
    };
  });
}
function orderSheet(id) {
  const s = stores().find(x => x.id === id); if (!s) return;
  const order = orderFor(id);
  const draw = p => {
    p.querySelector('.olist').innerHTML = order.map((c, i) => `<div class="orow"><span>${i + 1}. ${esc(c)}</span><button type="button" aria-label="למעלה" data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>${svg('up')}</button><button type="button" aria-label="למטה" data-mv="${i}" data-d="1" ${i === order.length - 1 ? 'disabled' : ''}>${svg('down')}</button></div>`).join('');
  };
  openSheet(`<h2>סדר המחלקות ב${esc(s.name)}</h2><p>מה פוגשים ראשון כשנכנסים לחנות? הזיזו למעלה ולמטה.</p><div class="olist"></div>
    <div class="btns"><button type="button" class="btn pri wide" id="oS">שמירה</button><button type="button" class="btn del" id="oD">מחיקת החנות</button></div>`, p => {
    draw(p);
    p.querySelector('.olist').onclick = e => { const b = e.target.closest('[data-mv]'); if (!b) return; const i = +b.dataset.mv, j = i + +b.dataset.d; [order[i], order[j]] = [order[j], order[i]]; draw(p); p.querySelector(`[data-mv="${j}"][data-d="${b.dataset.d}"]`)?.focus(); };
    p.querySelector('#oS').onclick = () => { put('meta', 'stores', { list: stores().map(x => x.id === id ? { ...x, order: [...order] } : x) }); closeSheet(); toast('הסדר נשמר'); };
    p.querySelector('#oD').onclick = () => { put('meta', 'stores', { list: stores().filter(x => x.id !== id) }); if (curStoreId() === id) setStore(''); closeSheet(); };
  });
}
function catsSheet() {
  const rows = catList().map(x => ({ o: x.n, n: x.n, c: x.c }));
  let open = -1;
  const draw = p => {
    p.querySelector('.clist').innerHTML = rows.map((r, i) => {
      const other = r.o === 'אחר';
      return `<div class="crow"><button type="button" class="sw" style="--c:${r.c}" data-sw="${i}" aria-label="צבע"></button>
        <input data-cn="${i}" value="${esc(r.n)}" ${other ? 'disabled' : ''} maxlength="30">
        <button type="button" aria-label="למעלה" data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>${svg('up')}</button><button type="button" aria-label="למטה" data-mv="${i}" data-d="1" ${i === rows.length - 1 ? 'disabled' : ''}>${svg('down')}</button>
        <button type="button" class="x" aria-label="מחיקה" data-rm="${i}" ${other ? 'disabled' : ''}>✕</button></div>
        ${open === i ? `<div class="pal">${PALETTE.map(c => `<button type="button" style="--c:${c}" data-pc="${c}" aria-label="${c}" class="${c === r.c ? 'on' : ''}"></button>`).join('')}</div>` : ''}`;
    }).join('');
  };
  openSheet(`<h2>קטגוריות</h2><p>משנים שם, צבע וסדר (הסדר הרגיל ברשימה), מוסיפים ומוחקים. פריטים מקטגוריה שנמחקה עוברים ל"אחר".</p><div class="clist"></div>
    <div class="cadd"><input id="cN" placeholder="קטגוריה חדשה, למשל: פארם" maxlength="30"><button type="button" class="btn" id="cA">הוספה</button></div>
    <div class="err" id="cE"></div>
    <div class="btns"><button type="button" class="btn pri wide" id="cS">שמירה</button><button type="button" class="btn" id="cR">חזרה לברירת המחדל</button></div>`, p => {
    draw(p);
    const list = p.querySelector('.clist');
    list.oninput = e => { const i = e.target.dataset.cn; if (i != null) rows[+i].n = e.target.value; };
    list.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sw != null) { open = open === +b.dataset.sw ? -1 : +b.dataset.sw; draw(p); return; }
      if (b.dataset.pc) { rows[open].c = b.dataset.pc; open = -1; draw(p); return; }
      if (b.dataset.mv != null) { const i = +b.dataset.mv, j = i + +b.dataset.d; [rows[i], rows[j]] = [rows[j], rows[i]]; open = -1; draw(p); return; }
      if (b.dataset.rm != null) { rows.splice(+b.dataset.rm, 1); open = -1; draw(p); }
    };
    const add = () => { const n = p.querySelector('#cN').value.trim(); if (!n) return; if (rows.some(r => r.n.trim() === n)) { p.querySelector('#cE').textContent = 'יש כבר קטגוריה בשם הזה'; return; } const used = new Set(rows.map(r => r.c)); const at = rows.findIndex(r => r.o === 'אחר'); rows.splice(at < 0 ? rows.length : at, 0, { o: null, n, c: PALETTE.find(c => !used.has(c)) || PALETTE[rows.length % PALETTE.length] }); p.querySelector('#cN').value = ''; p.querySelector('#cE').textContent = ''; draw(p); };
    p.querySelector('#cA').onclick = add; p.querySelector('#cN').onkeydown = e => { if (e.key === 'Enter') add(); };
    p.querySelector('#cR').onclick = () => { rows.splice(0, rows.length, ...DEFCATS.map(x => ({ o: CATS().includes(x.n) ? x.n : null, n: x.n, c: x.c }))); open = -1; draw(p); };
    p.querySelector('#cS').onclick = () => {
      const names = rows.map(r => r.n.trim());
      if (names.some(n => !n)) { p.querySelector('#cE').textContent = 'יש קטגוריה בלי שם'; return; }
      if (new Set(names).size !== names.length) { p.querySelector('#cE').textContent = 'יש שתי קטגוריות עם אותו שם'; return; }
      const map = {}, kept = new Set(rows.map(r => r.o).filter(Boolean));
      rows.forEach((r, i) => { if (r.o && r.o !== names[i]) map[r.o] = names[i]; });
      for (const o of CATS()) if (!kept.has(o)) map[o] = 'אחר';
      put('meta', 'cats', { list: rows.map((r, i) => ({ n: names[i], c: r.c })) });
      if (Object.keys(map).length) {
        for (const col of ['items', 'weekly', 'prices']) for (const d of all(col)) { const c = CAT_ALIAS[d.cat] || d.cat; if (map[c]) patch(col, d.id, { cat: map[c] }); }
        if (stores().length) put('meta', 'stores', { list: stores().map(st => ({ ...st, order: (st.order || []).map(c => map[CAT_ALIAS[c] || c] || CAT_ALIAS[c] || c) })) });
      }
      closeSheet(); toast('הקטגוריות נשמרו');
    };
  });
}
function productsSheet() {
  let q = '';
  const draw = p => {
    const qn = norm(q);
    const list = products().filter(x => !qn || norm(x.name).includes(qn)).sort((a, b) => (+b.uses || 0) - (+a.uses || 0) || a.name.localeCompare(b.name, 'he'));
    p.querySelector('.plist').innerHTML = list.slice(0, 300).map(x => `<button type="button" class="prow" data-prod="${esc(pkey(x.name))}"><i class="dot" style="--c:${catColor(x.cat)}"></i><span><b>${esc(x.name)}</b><small>${esc(catName(x.cat))}${x.price != null ? ` · כ־${fmt(x.price)} ₪ ל${esc(x.unit || 'יח׳')}` : ''}</small></span></button>`).join('') || '<p>אין מוצרים שמורים עדיין.</p>';
  };
  openSheet(`<h2>המוצרים שלנו</h2><p>כל מוצר שנכתב נשמר כאן עם הקטגוריה, היחידה והמחיר, ומופיע בהשלמה האוטומטית. לחיצה על מוצר לעריכה.</p>
    <input class="psearch" id="pQ" placeholder="חיפוש מוצר"><div class="plist"></div>`, p => {
    draw(p);
    p.querySelector('#pQ').oninput = e => { q = e.target.value; draw(p); };
    p.querySelector('.plist').onclick = e => { const b = e.target.closest('[data-prod]'); if (b) productSheet(b.dataset.prod); };
  });
}
function productSheet(k) {
  const x = D.prices[k]; if (!x) return;
  openSheet(`<h2>${esc(x.name)}</h2><p>נוסף ${+x.uses || 0} פעמים לרשימה</p>
    <div class="grid2"><label class="f">קטגוריה<select id="eC">${catOpts(x.cat)}</select></label><label class="f">יחידה<select id="eU">${unitOpts(x.unit || 'יח׳')}</select></label></div>
    <label class="f">מחיר משוער ליחידה (₪)<input id="eP" inputmode="decimal" value="${x.price != null ? esc(x.price) : ''}" placeholder="לא ידוע"></label>
    <div class="btns"><button type="button" class="btn pri wide" id="eS">שמירה</button><button type="button" class="btn" id="eB">חזרה</button><button type="button" class="btn del" id="eD">מחיקה</button></div>`, p => {
    bindCatSelect(p);
    p.querySelector('#eB').onclick = productsSheet;
    p.querySelector('#eS').onclick = () => {
      const cat = p.querySelector('#eC').value, unit = p.querySelector('#eU').value, price = num(p.querySelector('#eP').value);
      put('prices', k, { ...x, cat, unit, price, ...(unit !== x.unit ? { uset: true } : {}) });
      if (cat !== x.cat) for (const col of ['items', 'weekly']) for (const d of all(col)) if (norm(d.name) === norm(x.name) && d.cat !== cat) patch(col, d.id, { cat });
      toast('המוצר נשמר'); productsSheet();
    };
    p.querySelector('#eD').onclick = () => { del('prices', k); toast('המוצר נמחק מהמוצרים השמורים'); productsSheet(); };
  });
}
const BASE_SUGG = ['חלב', 'ביצים', 'לחם', 'לחמניות', 'פיתות', 'קוטג׳', 'גבינה לבנה', 'גבינה צהובה', 'יוגורט', 'שמנת חמוצה', 'חמאה', 'עגבניות', 'מלפפונים', 'בצל', 'תפוחי אדמה', 'גזר', 'פלפל אדום', 'חסה', 'בננות', 'תפוחים', 'אבוקדו', 'לימונים', 'חזה עוף', 'בשר טחון', 'טונה', 'פסטה', 'אורז', 'קורנפלקס', 'במבה', 'מים', 'נייר טואלט', 'נייר סופג', 'סבון כלים', 'שקיות זבל'];
function baseSheet() {
  const have = new Set(all('weekly').map(w => norm(w.name)));
  const rows = BASE_SUGG.map(n => CAT_BY.get(norm(n)) || { name: n, cat: catOf(n) });
  openSheet(`<h2>רשימת בסיס מוצעת</h2><p>מה שרוב המשפחות קונות כמעט כל שבוע. מורידים סימון ממה שלא מתאים, ואחר כך אפשר לשנות כמויות.</p>
    <div class="card blist">${rows.map((e, i) => { const h = have.has(norm(e.name)); return `<label class="brow"><input type="checkbox" data-b="${i}" ${h ? 'disabled' : 'checked'}><i class="dot" style="--c:${catColor(e.cat)}"></i><span>${esc(e.name)}</span>${h ? '<small>כבר בשבועי</small>' : ''}</label>`; }).join('')}</div>
    <div class="btns"><button type="button" class="btn pri wide" id="bA">הוספה לרשימה השבועית</button></div>`, p => {
    p.querySelector('#bA').onclick = () => {
      let n = 0;
      p.querySelectorAll('[data-b]:checked:not(:disabled)').forEach(c => { const e = rows[+c.dataset.b], g = guess(e.name); const w = { name: e.name, qty: 1, unit: g.unit, price: g.price, cat: g.cat, at: Date.now() + n }; put('weekly', gid('w'), w); remember(w, true); n++; });
      closeSheet(); setTab('weekly'); toast(`נוספו ${n} פריטים לרשימה השבועית`);
    };
  });
}
/* ---------- photo of a list ---------- */
function shrinkImage(file, max = 1600) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.85).split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}
const SCAN_ERR = { no_key: 'קריאת פתקים עוד לא הופעלה. צריך להגדיר פעם אחת מפתח של Claude.', bad_key: 'מפתח ה־Claude שהוגדר לא תקין.', no_credit: 'נגמר הקרדיט בחשבון Claude API.', busy: 'השרת עמוס. נסו שוב בעוד דקה.', too_big: 'התמונה גדולה מדי.', refused: 'לא הצלחתי לקרוא את התמונה הזו.', bad_household: 'הקישור לרשימה לא תקף.' };
async function scanApi(body) {
  const res = await fetch(`${API}/functions/v1/scan-list`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ hid: H.hid, secret: H.secret, ...body }) });
  const r = await res.json().catch(() => ({ error: 'failed' }));
  if (!res.ok && !r.error) r.error = 'failed';
  return r;
}
function aiKeySheet() {
  openSheet(`<h2>הפעלת צילום פתקים</h2>
    <p>קריאת פתק בכתב יד נעשית בעזרת Claude, ודורשת מפתח API (חשבון נפרד מהמנוי לצ׳אט). צילום עולה בערך 10–15 אגורות.</p>
    <ol class="steps"><li>נכנסים ל־<a href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener">platform.claude.com</a> עם המייל שלכם, ובעמוד Billing טוענים קרדיט (5 דולר מספיקים להרבה צילומים).</li>
    <li>בעמוד <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">API Keys</a> לוחצים Create Key ומעתיקים את המפתח.</li>
    <li>מדביקים כאן ושומרים. המפתח נשמר בשרת של הרשימה, ואף אחד לא יכול לראות אותו שוב, גם לא באפליקציה.</li></ol>
    <div class="st" id="kS">בודק…</div>
    <label class="f">מפתח API<input id="kK" type="password" autocomplete="off" placeholder="sk-ant-…" dir="ltr"></label>
    <div class="err" id="kE"></div>
    <div class="btns"><button type="button" class="btn pri wide" id="kSave">שמירה ובדיקה</button><button type="button" class="btn del" id="kDel" hidden>הסרת המפתח</button></div>`, async p => {
    const st = p.querySelector('#kS'), err = p.querySelector('#kE'), show = r => { st.textContent = r.enabled ? '✓ צילום פתקים מופעל' : 'עדיין לא מופעל'; st.classList.toggle('ok', !!r.enabled); p.querySelector('#kDel').hidden = !r.own; };
    const s0 = await scanApi({ action: 'status' }).catch(() => ({ error: 'failed' }));
    if (s0.error) st.textContent = 'אין חיבור לשרת כרגע'; else show(s0);
    p.querySelector('#kSave').onclick = async () => {
      const k = p.querySelector('#kK').value.trim(); err.textContent = '';
      if (!/^sk-ant-/.test(k)) { err.textContent = 'מפתח של Claude מתחיל ב־sk-ant-'; return; }
      const b = p.querySelector('#kSave'); b.disabled = true; b.textContent = 'בודק את המפתח…';
      const r = await scanApi({ action: 'setkey', key: k }).catch(() => ({ error: 'failed' }));
      b.disabled = false; b.textContent = 'שמירה ובדיקה';
      if (r.error) { err.textContent = r.error === 'bad_key' ? 'המפתח לא תקין. בדקו שהעתקתם את כולו.' : 'לא הצלחתי לבדוק את המפתח. נסו שוב.'; return; }
      p.querySelector('#kK').value = ''; show(r); toast('צילום פתקים הופעל 📷');
    };
    p.querySelector('#kDel').onclick = async () => { const r = await scanApi({ action: 'setkey', key: '' }).catch(() => ({ error: 'failed' })); if (!r.error) { show(r); toast('המפתח הוסר'); } };
  });
}
async function scanPhoto(file) {
  if (!file || !H) return;
  openSheet(`<h2>קורא את הפתק…</h2><p>זה לוקח כמה שניות.</p><div class="spin" aria-hidden="true"></div>`);
  let r;
  try {
    const image = await shrinkImage(file);
    r = await scanApi({ image, mime: 'image/jpeg' });
  } catch { r = { error: navigator.onLine ? 'failed' : 'offline' }; }
  if ($('#sheet').hidden) return;
  if (r.error === 'no_key' || r.error === 'bad_key') return aiKeySheet();
  if (r.error) { openSheet(`<h2>לא הצלחתי לקרוא</h2><p>${esc(SCAN_ERR[r.error] || (r.error === 'offline' ? 'אין חיבור לאינטרנט.' : 'משהו השתבש. נסו שוב, אולי עם תמונה ברורה יותר.'))}</p><div class="btns"><button type="button" class="btn" id="xC">סגירה</button></div>`, p => { p.querySelector('#xC').onclick = closeSheet; }); return; }
  const items = (r.items || []).map(x => ({ name: String(x.name || '').trim(), qty: x.qty > 0 ? +x.qty : null, unit: UNITS.includes(x.unit) ? x.unit : null, note: String(x.note || '').trim() })).filter(x => x.name);
  if (!items.length) { openSheet(`<h2>לא מצאתי פריטים</h2><p>נסו לצלם שוב, קרוב יותר ובאור טוב.</p><div class="btns"><button type="button" class="btn" id="xC">סגירה</button></div>`, p => { p.querySelector('#xC').onclick = closeSheet; }); return; }
  openSheet(`<h2>מצאתי ${items.length} פריטים</h2><p>בדקו, תקנו מה שצריך, והוסיפו לרשימה.</p>
    <div class="card blist">${items.map((x, i) => `<div class="srow2"><input type="checkbox" data-k="${i}" checked aria-label="להוסיף"><input class="sq" data-q="${i}" inputmode="decimal" value="${x.qty ?? ''}" placeholder="1" aria-label="כמות"><input class="sn2" data-n="${i}" value="${esc(x.name)}" aria-label="שם"><small>${esc([x.unit && x.unit !== 'יח׳' ? x.unit : '', x.note].filter(Boolean).join(' · '))}</small></div>`).join('')}</div>
    ${(r.unreadable || []).length ? `<p class="muted">לא הצלחתי לקרוא: ${esc(r.unreadable.join(' · '))}</p>` : ''}
    <div class="btns"><button type="button" class="btn pri wide" id="xA">הוספה לרשימה</button><button type="button" class="btn" id="xC">ביטול</button></div>`, p => {
    p.querySelector('#xC').onclick = closeSheet;
    p.querySelector('#xA').onclick = () => {
      const parts = [], picks = [];
      items.forEach((x, i) => {
        if (!p.querySelector(`[data-k="${i}"]`).checked) return;
        const name = p.querySelector(`[data-n="${i}"]`).value.trim(); if (!name) return;
        const q = num(p.querySelector(`[data-q="${i}"]`).value);
        if (x.note) picks.push([name, x.note]);
        parts.push(`${q && q !== 1 ? q + ' ' : ''}${x.unit && x.unit !== 'יח׳' ? x.unit + ' ' : ''}${name.replace(/[,،;\n]/g, ' ')}`);
      });
      closeSheet(); setTab('chat');
      if (parts.length) handleText('📷 ' + parts.join(', '));
      picks.forEach(([n, note]) => { const it = findItem(n); if (it && !it.pick) patch('items', it.id, { pick: note }); });
    };
  });
}
/* ---------- receipts ---------- */
const amt = t => +(t.real ?? t.total) || 0;
function monthSum(d = new Date()) { const a = +new Date(d.getFullYear(), d.getMonth(), 1), b = +new Date(d.getFullYear(), d.getMonth() + 1, 1); return all('trips').filter(t => t.at >= a && t.at < b).reduce((s, t) => s + amt(t), 0); }
const rcIn = document.createElement('input'); rcIn.type = 'file'; rcIn.accept = 'image/*'; rcIn.hidden = true; document.body.append(rcIn);
let rcTrip = null;
rcIn.onchange = () => { const f = rcIn.files?.[0]; rcIn.value = ''; if (f) receiptPhoto(f, rcTrip); };
function receiptPick(tripId) { rcTrip = tripId || null; rcIn.click(); }
function scanFail(r, what) {
  if (r.error === 'no_key' || r.error === 'bad_key') { aiKeySheet(); return true; }
  if (r.error) { openSheet(`<h2>לא הצלחתי לקרוא</h2><p>${esc(SCAN_ERR[r.error] || (r.error === 'offline' ? 'אין חיבור לאינטרנט.' : `משהו השתבש. נסו שוב, אולי עם תמונה ברורה יותר של ${what}.`))}</p><div class="btns"><button type="button" class="btn" id="xC">סגירה</button></div>`, p => { p.querySelector('#xC').onclick = closeSheet; }); return true; }
  return false;
}
async function receiptPhoto(file, tripId) {
  if (!file || !H) return;
  openSheet(`<h2>קורא את הקבלה…</h2><p>זה לוקח כמה שניות.</p><div class="spin" aria-hidden="true"></div>`);
  let r;
  try {
    const image = await shrinkImage(file, 2200);
    const known = [...new Set([...products().map(x => x.name), ...items().map(x => x.name)])].slice(0, 400);
    r = await scanApi({ action: 'receipt', image, mime: 'image/jpeg', known });
  } catch { r = { error: navigator.onLine ? 'failed' : 'offline' }; }
  if ($('#sheet').hidden || scanFail(r, 'הקבלה')) return;
  const lines = (r.lines || []).filter(x => x && x.product);
  if (!lines.length) { openSheet(`<h2>לא מצאתי פריטים בקבלה</h2><p>נסו לצלם שוב, ישר ובאור טוב. קבלה ארוכה אפשר לצלם בשני חלקים.</p><div class="btns"><button type="button" class="btn" id="xC">סגירה</button></div>`, p => { p.querySelector('#xC').onclick = closeSheet; }); return; }
  const tr = tripId && D.trips[tripId], st = stores(), rs = String(r.store || '').trim();
  const match = st.find(x => rs && (norm(rs).includes(norm(x.name)) || norm(x.name).includes(norm(rs))));
  const defStore = tr?.store || match?.name || '';
  const dt = Date.parse(r.date || ''), at = tr ? tr.at : (dt && dt < Date.now() + DAY && dt > Date.now() - 90 * DAY ? dt + 12 * 3600e3 : Date.now());
  const sumLines = lines.reduce((s, x) => s + (+x.line_total || 0), 0), total = r.total ?? r2(sumLines);
  const up = x => x.unit_price ?? (x.line_total != null && x.qty ? r2(x.line_total / x.qty) : null);
  const opts = [...st.map(x => x.name), ...(rs && !match ? [rs] : [])];
  openSheet(`<h2>קבלה: ${lines.length} פריטים</h2>
    <p>${new Date(at).toLocaleDateString('he-IL')} · שולם ${fmt(total)} ₪</p>
    <label class="f">חנות<select id="rS">${opts.map(n => `<option ${n === defStore || (!defStore && n === rs) ? 'selected' : ''} value="${esc(n)}">${esc(n)}${n === rs && !match ? ' (חנות חדשה)' : ''}</option>`).join('')}<option value="" ${!defStore && !rs ? 'selected' : ''}>בלי חנות</option></select></label>
    <p class="muted">המחיר של כל מוצר מסומן יתעדכן לפי הקבלה. אפשר לתקן שם של מוצר.</p>
    <div class="card blist">${lines.map((x, i) => { const old = D.prices[pkey(x.product)], u = up(x); return `<div class="rrow"><input type="checkbox" data-k="${i}" ${u != null ? 'checked' : ''} aria-label="לעדכן"><span class="rn"><input class="sn2" data-n="${i}" value="${esc(x.product)}" aria-label="שם המוצר"><small>${esc(x.text)} · ${esc(qtyTxt(x.qty, x.unit))}${u != null ? ` · ${fmt(u)} ₪${x.unit === 'ק״ג' ? ' לק״ג' : ''}` : ''}${old?.price != null && u != null && old.unit === x.unit && Math.abs(old.price - u) >= 0.1 ? ` (היה ${fmt(old.price)})` : ''}</small></span><b>${x.line_total != null ? fmt(x.line_total) + ' ₪' : ''}</b></div>`; }).join('')}</div>
    ${(r.unreadable || []).length ? `<p class="muted">לא הצלחתי לקרוא: ${esc(r.unreadable.join(' · '))}</p>` : ''}
    <div class="btns"><button type="button" class="btn pri wide" id="rA">שמירת המחירים</button><button type="button" class="btn" id="xC">ביטול</button></div>`, p => {
    p.querySelector('#xC').onclick = closeSheet;
    p.querySelector('#rA').onclick = () => {
      const sn = p.querySelector('#rS').value;
      if (sn && !stores().some(x => x.name === sn)) put('meta', 'stores', { list: [...stores(), { id: gid('s'), name: sn, order: CATS() }] });
      const got = []; let n = 0;
      lines.forEach((x, i) => {
        const name = p.querySelector(`[data-n="${i}"]`).value.trim(); if (!name) return;
        const u = up(x); got.push({ n: name, q: x.qty, u: x.unit, p: u, c: catName(D.prices[pkey(name)]?.cat || catOf(name)) });
        if (!p.querySelector(`[data-k="${i}"]`).checked || u == null) return;
        const k = pkey(name), cur = D.prices[k], keepUnit = cur?.uset && cur.unit !== x.unit;
        const v = { ...(cur || {}), name: cur?.name || name, cat: cur?.cat || catOf(name), uses: +cur?.uses || 0, bt: addDay(cur?.bt, at), ...(keepUnit ? {} : { price: u, unit: x.unit }), ...(x.unit !== 'ק״ג' ? { lq: x.qty } : {}) };
        if (sn) v.sp = { ...(cur?.sp || {}), [sn]: { p: u, u: x.unit, at } };
        put('prices', k, v); n++;
        if (!keepUnit) for (const it of items()) if (rem(it) > 0 && it.unit === x.unit && pkey(it.name) === k && it.price !== u) patch('items', it.id, { price: u });
      });
      const near = tr ? tripId : all('trips').find(t => !t.rcpt && Math.abs(t.at - at) < 18 * 3600e3)?.id;
      if (near) patch('trips', near, { real: r2(total), rcpt: true, ...(sn ? { store: sn } : {}), ...(!(D.trips[near].items || []).length ? { items: got.slice(0, 150), count: got.length } : {}) });
      else put('trips', gid('t'), { at, by: ME.id, store: sn, total: r2(total), real: r2(total), rcpt: true, count: got.length, items: got.slice(0, 150) });
      closeSheet(); toast(`עודכנו מחירים של ${n} מוצרים${sn ? ' ב' + sn : ''}`);
    };
  });
}
/* ---------- monthly spending ---------- */
const HEB_M = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
function spendSheet(off = 0) {
  const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + off, 1), m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 1);
  const T = all('trips'), inM = (a, b) => T.filter(t => t.at >= +a && t.at < +b).sort((x, y) => y.at - x.at);
  const cur = inM(m0, m1), prev = inM(new Date(m0.getFullYear(), m0.getMonth() - 1, 1), m0);
  const sum = cur.reduce((s, t) => s + amt(t), 0), psum = prev.reduce((s, t) => s + amt(t), 0);
  const months = [...Array(6)].map((_, i) => { const a = new Date(m0.getFullYear(), m0.getMonth() - 5 + i, 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 1); return { l: HEB_M[a.getMonth()], v: inM(a, b).reduce((s, t) => s + amt(t), 0), off: off - 5 + i }; });
  const mmax = Math.max(1, ...months.map(m => m.v));
  const byCat = new Map(), byStore = new Map();
  for (const t of cur) {
    let known = 0;
    for (const x of t.items || []) if (x.p != null) { const c = catName(x.c || catOf(x.n)), v = x.p * (x.q || 1); byCat.set(c, (byCat.get(c) || 0) + v); known += v; }
    const rest = amt(t) - known; if (rest > 1) byCat.set('ללא פירוט', (byCat.get('ללא פירוט') || 0) + rest);
    const sn = t.store || 'לא צוינה חנות'; byStore.set(sn, (byStore.get(sn) || 0) + amt(t));
  }
  const bars = (m, color) => { const arr = [...m].sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...arr.map(x => x[1])); return arr.map(([k, v]) => `<div class="bar"><span class="bl">${color ? `<i class="dot" style="--c:${k === 'ללא פירוט' ? '#9aa39e' : catColor(k)}"></i>` : ''}${esc(k)}</span><span class="bt"><i style="width:${Math.max(2, v / mx * 100)}%"></i></span><b>${fmt(v)} ₪</b></div>`).join(''); };
  const diff = psum > 0 && off > -60 ? Math.round((sum - psum) / psum * 100) : null;
  openSheet(`<div class="mnav"><button type="button" class="icon" id="mP" aria-label="החודש הקודם"><span class="chev r">${svg('down')}</span></button><h2>${HEB_M[m0.getMonth()]} ${m0.getFullYear()}</h2><button type="button" class="icon" id="mN" aria-label="החודש הבא" ${off >= 0 ? 'disabled' : ''}><span class="chev l">${svg('down')}</span></button></div>
    <div class="hero"><b>${fmt(sum)} ₪</b><small>${cur.length > 1 ? `${cur.length} קניות · ממוצע ${fmt(sum / cur.length)} ₪ לקנייה` : cur.length ? 'קנייה אחת' : 'אין קניות בחודש הזה'}${diff != null && cur.length ? ` · ${diff === 0 ? 'כמו' : diff > 0 ? `${diff}% יותר מ` : `${-diff}% פחות מ`}${HEB_M[(m0.getMonth() + 11) % 12]}` : ''}</small></div>
    <div class="mcols" role="img" aria-label="הוצאות בחצי השנה האחרונה">${months.map(m => `<button type="button" class="mc ${m.off === off ? 'on' : ''}" data-off="${m.off}" ${m.off > 0 ? 'disabled' : ''} title="${m.l}: ${fmt(m.v)} ₪"><span class="mv">${m.v ? fmt(m.v) : ''}</span><span class="mb"><i style="height:${m.v ? Math.max(3, m.v / mmax * 100) : 0}%"></i></span><span class="ml">${m.l.slice(0, 3)}</span></button>`).join('')}</div>
    ${byCat.size ? `<h3>לפי קטגוריה</h3><div class="bars">${bars(byCat, true)}</div><p class="muted">לפי המחירים של הפריטים שסומנו בקנייה או נקראו מהקבלה.</p>` : ''}
    ${byStore.size > 1 || (byStore.size === 1 && !byStore.has('לא צוינה חנות')) ? `<h3>לפי חנות</h3><div class="bars">${bars(byStore)}</div>` : ''}
    ${cur.length ? `<h3>הקניות</h3><div class="card tlist">${cur.map(t => `<div class="trow"><span><b>${new Date(t.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}${t.store ? ' · ' + esc(t.store) : ''}</b><small>${esc(nm(t.by))} · ${t.count || 0} פריטים${t.rcpt ? ' · לפי קבלה ✓' : ' · הערכה'}</small></span><b>${fmt(amt(t))} ₪</b>${t.rcpt ? '' : `<button type="button" class="btn" data-rc="${esc(t.id)}">📷 קבלה</button>`}</div>`).join('')}</div>` : ''}
    <div class="btns"><button type="button" class="btn pri wide" id="mR">📷 צילום קבלה</button><button type="button" class="btn" id="xC">סגירה</button></div>`, p => {
    p.querySelector('#xC').onclick = closeSheet;
    p.querySelector('#mP').onclick = () => spendSheet(off - 1);
    p.querySelector('#mN').onclick = () => off < 0 && spendSheet(off + 1);
    p.querySelectorAll('[data-off]').forEach(b => b.onclick = () => spendSheet(+b.dataset.off));
    p.querySelector('#mR').onclick = () => receiptPick(null);
    p.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => receiptPick(b.dataset.rc));
  });
}
/* ---------- quick add (home-screen shortcut) ---------- */
function quickAdd() {
  const inList = n => { const it = findItem(n); return it && rem(it) > 0; };
  const due = dueList(10), ds = new Set(due.map(d => norm(d.name)));
  const top = products().filter(x => !ds.has(norm(x.name)) && !inList(x.name)).sort((a, b) => ((b.uses || 0) + 2 * (b.bt?.length || 0)) - ((a.uses || 0) + 2 * (a.bt?.length || 0))).slice(0, 18);
  const chip = (n, q, u) => `<button type="button" data-qn="${esc(n)}" data-qq="${q ?? ''}" data-qu="${esc(u || '')}">+ ${esc(n)}</button>`;
  openSheet(`<h2>מה צריך?</h2>
    <div class="qa"><input id="qT" placeholder="חלב, 2 לחם, ביצים" enterkeyhint="send" autocomplete="off"><button type="button" class="btn pri" id="qS">הוספה</button></div>
    <div class="st ok" id="qOk" hidden></div>
    ${due.length ? `<h3>אולי חסר</h3><div class="chips2">${due.map(x => chip(x.name, x.q, x.unit)).join('')}</div>` : ''}
    ${top.length ? `<h3>קונים הרבה</h3><div class="chips2">${top.map(x => chip(x.name, null, x.uset ? x.unit : null)).join('')}</div>` : ''}
    <div class="btns"><button type="button" class="btn wide" id="qL">לרשימת הקניות</button></div>`, p => {
    const ok = t => { const e = p.querySelector('#qOk'); e.hidden = false; e.textContent = '✓ ' + t; };
    const go = () => { const v = p.querySelector('#qT').value.trim(); if (!v) return; handleText(v); p.querySelector('#qT').value = ''; ok('נוסף: ' + v); };
    p.querySelector('#qS').onclick = go; p.querySelector('#qT').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    p.querySelectorAll('[data-qn]').forEach(b => b.onclick = () => {
      const undo = [], n = b.dataset.qn, chips = addParts([{ name: n, qty: b.dataset.qq ? +b.dataset.qq : null, unit: b.dataset.qu || null }], undo);
      say('הוספה מהירה: ' + n, chips); b.disabled = true; b.textContent = '✓ ' + n; ok('נוסף: ' + n);
    });
    p.querySelector('#qL').onclick = () => { closeSheet(); setTab('list'); };
    setTimeout(() => p.querySelector('#qT').focus(), 50);
  });
}
function confirmFinish() {
  const got = items().filter(it => (+it.got || 0) > 0 && mineGot(it)), left = items().filter(it => rem(it) > 0).length;
  const total = got.reduce((s, it) => s + (it.price != null ? it.price * Math.min(+it.got, +it.qty) : 0), 0);
  openSheet(`<h2>לסיים את הקנייה?</h2><p>נקנו ${got.length} פריטים בכ־${fmt(total)} ₪.${left ? ` ${left} פריטים שלא נקנו יישארו ברשימה.` : ''}</p><p class="muted">אחרי הסיום אפשר לצלם את הקבלה, והמחירים יתעדכנו לפי מה ששילמתם.</p>
    <div class="btns"><button type="button" class="btn pri wide" id="fY">סיום ושמירה</button><button type="button" class="btn" id="fN">עוד לא</button></div>`, p => {
    p.querySelector('#fY').onclick = finishTrip; p.querySelector('#fN').onclick = closeSheet;
  });
}
function saveMe() { if (D.members[ME.id]) patch('members', ME.id, { name: ME.name, at: Date.now() }); else put('members', ME.id, { name: ME.name, at: Date.now() }); }
function inviteLink() { return `${location.origin}${location.pathname}#join=${H.hid}.${H.secret}`; }
async function shareInvite() {
  const url = inviteLink(), text = 'הצטרפו לרשימת הקניות של הבית:';
  try { if (navigator.share) { await navigator.share({ title: 'הקניות של הבית', text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('הקישור הועתק'); } catch { toast('לא הצלחתי להעתיק. השתמשו בכפתור וואטסאפ.'); }
}
function settingsSheet() {
  const st = stores(), canNotify = 'Notification' in window;
  openSheet(`<h2>הגדרות</h2>
    <label class="f">השם שלי<input id="sMe" value="${esc(ME.name)}"></label>
    <div class="btns"><button type="button" class="btn" id="sMeS">שמירת השם</button></div>
    <hr><h2>בני המשפחה</h2><p>${Object.values(D.members).map(m => esc(m.name)).join(', ') || 'רק אתם בינתיים'}</p>
    <div class="btns"><button type="button" class="btn pri wide" id="sInv">${svg('share')}שליחת הזמנה</button><a class="btn" id="sWa" href="https://wa.me/?text=${encodeURIComponent('הצטרפו לרשימת הקניות של הבית: ' + inviteLink())}" target="_blank" rel="noopener">שליחה בוואטסאפ</a></div>
    <div id="sG"></div>
    <hr><h2>הוצאות</h2><p>החודש: כ־${fmt(monthSum())} ₪. אפשר לצלם קבלה כדי לעדכן מחירים אמיתיים.</p>
    <div class="btns"><button type="button" class="btn" data-act="spend">הוצאות לפי חודש</button></div>
    <hr><h2>גודל הטקסט</h2><div class="btns fsbtns">${[['', 'רגיל'], ['l', 'גדול'], ['xl', 'גדול מאוד']].map(([v, l]) => `<button type="button" class="btn ${(LS.get('shop.fs', '') === v) ? 'on' : ''}" data-fs="${v}">${l}</button>`).join('')}</div>
    <hr><h2>צילום פתקים</h2><p>מצלמים רשימה בכתב יד והיא נכנסת לרשימה.</p>
    <div class="btns"><button type="button" class="btn" data-act="aikey">הגדרת צילום פתקים</button></div>
    <hr><h2>מוצרים</h2><p>${products().length} מוצרים שמורים. כל מוצר חדש שכותבים נשמר לבד.</p>
    <div class="btns"><button type="button" class="btn" data-act="products">המוצרים שלנו</button></div>
    <hr><h2>קטגוריות</h2><p class="catdots">${catList().map(x => `<span><i class="dot" style="--c:${x.c}"></i>${esc(x.n)}</span>`).join('')}</p>
    <div class="btns"><button type="button" class="btn" data-act="cats">עריכת קטגוריות וצבעים</button></div>
    <hr><h2>חנויות</h2><p>לכל חנות סדר מחלקות משלה, כדי שבמצב קנייה הרשימה תהיה בסדר של המעברים.</p>
    <div class="srows">${st.map(s => `<div class="sline"><span>${esc(s.name)}</span><button type="button" class="btn" data-act="order" data-id="${esc(s.id)}">סידור מחלקות</button></div>`).join('') || '<p>עוד לא הוגדרו חנויות.</p>'}</div>
    <div class="btns"><button type="button" class="btn" data-act="add-store">+ הוספת חנות</button></div>
    ${canNotify ? `<hr><h2>התראות</h2><p>התראה לטלפון כשמישהו מוסיף פריט, שואל שאלה או יוצא לקנייה. מגיעה גם כשהאפליקציה סגורה.</p><div class="btns"><button type="button" class="btn" id="sNo">${pushLabel()}</button></div>` : ''}
    <hr><h2>ניקיון</h2><div class="btns"><button type="button" class="btn del" id="sClr">מחיקת היסטוריית הצ'אט</button><button type="button" class="btn del" id="sOut">יציאה מהרשימה במכשיר הזה</button></div>
    <p style="margin-top:14px;font-size:13px">המחירים הם הערכה בלבד. המחיר שמוזן ידנית נזכר לפעם הבאה.</p>`, p => {
    p.querySelector('#sMeS').onclick = () => { const n = p.querySelector('#sMe').value.trim(); if (!n) return; ME.name = n; LS.set('shop.me', ME); saveMe(); toast('השם נשמר'); };
    p.querySelector('#sInv').onclick = shareInvite;
    Promise.all([googleOn(), session()]).then(([on, s]) => {
      const g = p.querySelector('#sG'); if (!g || (!on && !s)) return;
      if (s) {
        g.innerHTML = `<hr><h2>חשבון Google</h2><p>מחובר: ${esc(s.user.email || gName(s))}. בטלפון חדש נכנסים עם Google, והרשימה חוזרת.</p><div class="btns"><button type="button" class="btn del" id="sGo">ניתוק החשבון</button></div>`;
        g.querySelector('#sGo').onclick = async () => { const b = g.querySelector('#sGo'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'לנתק? לחצו שוב'; return; } try { await rpcAuth('shop_unlink', { p_hid: H.hid }); } catch {} await authClient()?.auth.signOut().catch(() => {}); LS.del('shop.linked'); closeSheet(); toast('החשבון נותק. הרשימה נשארת בטלפון.'); };
      } else {
        g.innerHTML = `<hr><h2>חשבון Google</h2><p>מחברים פעם אחת, ואז בטלפון חדש או אחרי מחיקת האפליקציה נכנסים עם Google והרשימה חוזרת, בלי קישור הזמנה.</p><div class="btns">${gBtn('sGi', 'חיבור עם Google')}</div>`;
        g.querySelector('#sGi').onclick = () => googleSignIn('link');
      }
    });
    p.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { const v = b.dataset.fs; LS.set('shop.fs', v); if (v) document.documentElement.dataset.fs = v; else delete document.documentElement.dataset.fs; p.querySelectorAll('[data-fs]').forEach(x => x.classList.toggle('on', x === b)); });
    const no = p.querySelector('#sNo');
    if (no) no.onclick = togglePush;
    p.querySelector('#sClr').onclick = () => { if (p.querySelector('#sClr').dataset.ok) { Object.keys(D.msgs).forEach(id => del('msgs', id)); closeSheet(); toast('הצ\'אט נמחק'); } else { p.querySelector('#sClr').dataset.ok = 1; p.querySelector('#sClr').textContent = 'לחצו שוב לאישור'; } };
    p.querySelector('#sOut').onclick = async () => { if (p.querySelector('#sOut').dataset.ok) { await authClient()?.auth.signOut({ scope: 'local' }).catch(() => {}); LS.del('shop.linked'); LS.del('shop.h'); location.hash = ''; location.reload(); } else { p.querySelector('#sOut').dataset.ok = 1; p.querySelector('#sOut').textContent = 'בטוח? לחצו שוב'; } };
  });
}

/* ---------- Google account ---------- */
let AUTH = null, GOOGLE = LS.get('shop.google', null);
function authClient() {
  if (!AUTH && window.supabase) AUTH = window.supabase.createClient(API, SB_KEY, { auth: { storageKey: 'shop.auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
  return AUTH;
}
async function googleOn() {
  if (GOOGLE !== null && LS.get('shop.googleAt', 0) > Date.now() - DAY) return GOOGLE;
  try { const r = await fetch(`${API}/auth/v1/settings`, { headers: { apikey: SB_KEY } }); const j = await r.json(); GOOGLE = !!j.external?.google; LS.set('shop.google', GOOGLE); LS.set('shop.googleAt', Date.now()); } catch {}
  return !!GOOGLE;
}
async function session() { try { return (await authClient()?.auth.getSession())?.data?.session || null; } catch { return null; } }
async function rpcAuth(fn, args) {
  const s = await session(); if (!s) { const e = new Error('not_signed_in'); e.code = '42501'; throw e; }
  const res = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!res.ok) { const e = await res.json().catch(() => ({})); const err = new Error(e.message || 'http ' + res.status); err.code = e.code; throw err; }
  return res.json();
}
const gName = s => { const m = s?.user?.user_metadata || {}; return String(m.given_name || m.full_name || m.name || '').trim().split(/\s+/)[0] || ''; };
function googleSignIn(after) {
  LS.set('shop.gAfter', after || 'link');
  authClient()?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname + (API !== SB_URL ? '?api=' + encodeURIComponent(API) : ''), queryParams: { prompt: 'select_account' } } });
}
async function linkGoogle(quiet) {
  if (!H) return false;
  try {
    const s = await session(); if (!s) return false;
    await rpcAuth('shop_link', { p_hid: H.hid, p_secret: H.secret, p_mid: ME?.id || null, p_name: ME?.name || gName(s) || null });
    LS.set('shop.linked', H.hid + ':' + s.user.id);
    if (!quiet) toast('החשבון חובר ✓ מעכשיו אפשר להיכנס עם Google מכל טלפון');
    return true;
  } catch (e) { if (!quiet) toast('לא הצלחתי לחבר את החשבון. נסו שוב.'); return false; }
}
// after returning from Google (or on every start while signed in)
async function authReturn() {
  const back = /[?&]code=/.test(location.search), after = LS.get('shop.gAfter', '');
  const s = await session();
  if (back) history.replaceState(null, '', location.pathname);
  if (!s) { if (back && after) { LS.del('shop.gAfter'); toast('הכניסה עם Google לא הושלמה'); } return; }
  LS.del('shop.gAfter');
  if (H && ME?.name) {
    if (after || LS.get('shop.linked', '') !== H.hid + ':' + s.user.id) await linkGoogle(!after);
    return;
  }
  // not in a family list yet on this phone: look for the lists of this account
  let mine = [];
  try { mine = await rpcAuth('shop_mine', {}); } catch {}
  if (!ME?.name) { ME = { id: ME?.id || gid('u'), name: gName(s) || 'אני' }; LS.set('shop.me', ME); }
  if (mine.length === 1) return enterLinked(mine[0]);
  if (mine.length > 1) {
    $('#onb').hidden = false;
    $('#onbin').innerHTML = `<img class="logo" src="icons/icon-192.png" alt=""><h2>באיזו רשימה?</h2><p>החשבון מחובר לכמה רשימות.</p>${mine.map((m, i) => `<button type="button" class="btn acc" data-mi="${i}">${esc(m.title ? 'הרשימה של ' + m.title : 'רשימה ' + (i + 1))}</button>`).join('')}`;
    $('#onbin').querySelectorAll('[data-mi]').forEach(b => b.onclick = () => enterLinked(mine[+b.dataset.mi]));
    return;
  }
  LS.set('shop.gNew', 1); showOnboarding();
}
async function enterLinked(m) {
  if (m.mid && /^[A-Za-z0-9_.:-]{1,64}$/.test(m.mid)) ME = { id: m.mid, name: m.name || ME?.name || 'אני' };
  LS.set('shop.me', ME);
  await enter({ hid: m.hid, secret: m.secret }, false);
  LS.set('shop.linked', '');
  linkGoogle(true); toast(`שלום ${ME.name}, הרשימה של הבית חזרה`);
}
const gBtn = (id, label) => `<button type="button" class="btn gbtn" id="${id}"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>${label}</button>`;

/* ---------- onboarding ---------- */
function parseJoin(s) { const m = String(s || '').match(/join=([0-9a-f-]{36})\.([0-9a-f]{40,80})/i); return m ? { hid: m[1], secret: m[2] } : null; }
function showOnboarding() {
  const o = $('#onb'), box = $('#onbin'); o.hidden = false;
  const join = parseJoin(location.hash);
  if (!ME?.name) {
    box.innerHTML = `<img class="logo" src="icons/icon-192.png" alt=""><h2>הקניות של הבית</h2><p>רשימה אחת לכל המשפחה. כותבים כמו בוואטסאפ, וכולם רואים מיד.</p>
      <label for="oName">איך קוראים לך?</label><input id="oName" autocomplete="given-name" placeholder="השם שיופיע לבני המשפחה"><div class="err" id="oErr"></div>
      <button type="button" class="btn acc" id="oGo">המשך</button><div id="oG"></div>`;
    googleOn().then(on => { const g = $('#oG'); if (on && g) { g.innerHTML = `<p class="or">או</p>${gBtn('oGg', 'כניסה עם Google')}<p class="muted">מי שכבר חיבר חשבון Google, ייכנס ישר לרשימה של הבית.</p>`; $('#oGg').onclick = () => googleSignIn('find'); } });
    const go = () => { const n = $('#oName').value.trim(); if (!n) { $('#oErr').textContent = 'צריך שם כדי שידעו מי כתב'; return; } ME = { id: ME?.id || gid('u'), name: n }; LS.set('shop.me', ME); showOnboarding(); };
    $('#oGo').onclick = go; $('#oName').onkeydown = e => { if (e.key === 'Enter') go(); }; $('#oName').focus();
    return;
  }
  if (join) { joinHousehold(join); return; }
  box.innerHTML = `<img class="logo" src="icons/icon-192.png" alt=""><h2>שלום ${esc(ME.name)}</h2><p>אפשר לפתוח רשימה חדשה למשפחה, או להצטרף לרשימה שמישהו כבר פתח.</p>
    <button type="button" class="btn acc" id="oNew">פתיחת רשימה משפחתית חדשה</button>
    <p style="margin:22px 0 8px">קיבלתם קישור הזמנה? הדביקו אותו כאן:</p><input id="oLink" placeholder="קישור ההזמנה" inputmode="url"><div class="err" id="oErr"></div>
    <button type="button" class="btn ghost" id="oJoin">הצטרפות</button><div id="oG"></div>`;
  if (LS.get('shop.gNew', 0)) { LS.del('shop.gNew'); box.insertAdjacentHTML('afterbegin', `<div class="st">החשבון עוד לא מחובר לרשימה. פתחו רשימה חדשה, או הדביקו קישור הזמנה מבן משפחה, והחשבון יתחבר אליה.</div>`); }
  else session().then(s => { if (s) return; googleOn().then(on => { const g = $('#oG'); if (on && g) { g.innerHTML = `<p class="or">או</p>${gBtn('oGg', 'כניסה עם Google')}`; $('#oGg').onclick = () => googleSignIn('find'); } }); });
  $('#oNew').onclick = async () => {
    $('#oNew').disabled = true; $('#oErr').textContent = '';
    try { const r = await rpc('shop_create', { p_name: ME.name }); await enter({ hid: r.id, secret: r.secret }, true); }
    catch (e) { $('#oErr').textContent = 'אין חיבור כרגע. נסו שוב בעוד רגע.'; $('#oNew').disabled = false; }
  };
  $('#oJoin').onclick = () => { const j = parseJoin($('#oLink').value); if (!j) { $('#oErr').textContent = 'זה לא נראה כמו קישור הזמנה'; return; } joinHousehold(j); };
}
async function joinHousehold(j) {
  const box = $('#onbin');
  box.innerHTML = `<img class="logo" src="icons/icon-192.png" alt=""><h2>מצטרפים לרשימה…</h2><div class="err" id="oErr"></div>`;
  try { await rpc('shop_pull', { p_hid: j.hid, p_secret: j.secret, p_since: 999999999999 }); await enter(j, false); }
  catch (e) {
    history.replaceState(null, '', location.pathname + location.search);
    box.innerHTML = `<h2>לא הצלחנו להצטרף</h2><p>${e.code === '28000' ? 'הקישור לא תקף. בקשו קישור חדש מבן המשפחה ששלח אותו.' : 'אין חיבור לאינטרנט כרגע.'}</p><button type="button" class="btn acc" id="oBack">חזרה</button>`;
    $('#oBack').onclick = showOnboarding;
  }
}
async function enter(h, isNew) {
  H = h; LS.set('shop.h', H); loadCache();
  history.replaceState(null, '', location.pathname + location.search);
  saveMe();
  $('#onb').hidden = true; start();
  session().then(s => { if (s) linkGoogle(true); });
  if (isNew) openSheet(`<h2>הרשימה מוכנה</h2><p>עכשיו מזמינים את בני המשפחה. כל מי שפותח את הקישור מצטרף לאותה רשימה.</p>
    <div class="btns"><button type="button" class="btn pri wide" id="iS">${svg('share')}שליחת הזמנה</button></div>
    <div class="btns"><a class="btn wide" href="https://wa.me/?text=${encodeURIComponent('הצטרפו לרשימת הקניות של הבית: ' + inviteLink())}" target="_blank" rel="noopener">שליחה בוואטסאפ</a><button type="button" class="btn" id="iL">אחר כך</button></div>`, p => {
    p.querySelector('#iS').onclick = shareInvite; p.querySelector('#iL').onclick = closeSheet;
  });
}

/* ---------- events ---------- */
function setPh() { $('#txt').placeholder = tab !== 'weekly' ? 'כתבו מה צריך: חלב, 2 לחם, ביצים' : curL === 'weekly' || !D.lists?.[curL] ? 'הוספה לרשימה השבועית: חלב, 2 לחם…' : `הוספה ל"${D.lists[curL].name}"…`; }
function setTab(t) {
  tab = ['chat', 'list', 'weekly'].includes(t) ? t : 'list'; t = tab; LS.set('shop.tab', t);
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  setPh();
  if (t === 'chat') firstChat = true;
  render();
}
document.addEventListener('click', e => {
  const du = e.target.closest?.('[data-due]');
  if (du) { addDue(du.dataset.due); return; }
  const ls = e.target.closest?.('[data-lsel]');
  if (ls) { curL = ls.dataset.lsel; LS.set('shop.curL', curL); setPh(); renderLists(); return; }
  const lr = e.target.closest?.('[data-lrm]');
  if (lr) { const l = curList(); if (l) { const prev = l.items; patch('lists', l.id, { items: (l.items || []).filter(x => x.i !== lr.dataset.lrm) }); toast('הוסר מהרשימה השמורה', { undo: () => patch('lists', l.id, { items: prev }) }); } return; }
  const t = e.target.closest('button,a,[data-act]'); if (!t) return;
  const d = t.dataset;
  if (d.tab) return setTab(d.tab);
  if (d.ex) { $('#txt').value = d.ex; grow(); $('#txt').focus(); return; }
  if (d.edit) return editItem(d.edit);
  if (d.wedit) return editWeekly(d.wedit);
  if (d.sitem) return shopItem(d.sitem);
  if (d.ans) return answer(d.ans, +d.i);
  if (d.got) return markGot(d.got, t.closest('.srow'));
  if (d.unget) { patch('items', d.unget, { got: 0, gotBy: null }); return; }
  if (d.dq) { const it = D.items[d.dq]; if (!it) return; const nq = r2(+it.qty + +d.d); if (nq - (+it.got || 0) <= 0) { const { id, ...data } = it; del('items', it.id); toast(`${it.name} הוסר`, { undo: () => put('items', id, data) }); } else patch('items', it.id, { qty: nq }); return; }
  if (d.store !== undefined) return setStore(d.store);
  switch (d.act) {
    case 'open-shop': return openShop();
    case 'order': return orderSheet(d.id);
    case 'add-store': return addStoreSheet();
    case 'cats': return catsSheet();
    case 'products': return productsSheet();
    case 'aikey': return aiKeySheet();
    case 'base': return baseSheet();
    case 'wall': all('weekly').forEach(w => wsel.add(w.id)); LS.set('shop.wsel', [...wsel]); return renderLists();
    case 'wnone': wsel.clear(); LS.set('shop.wsel', []); return renderLists();
    case 'lnew': return saveListSheet(false);
    case 'spend': return spendSheet(0);
    case 'addnow': setTab('list'); txt.focus(); return;
    case 'push': return togglePush();
    case 'snz': { const snz = LS.get('shop.snz', {}), now = Date.now(); for (const [k, v] of Object.entries(snz)) if (v < now) delete snz[k]; for (const d of dueList(50)) snz[d.k] = now + Math.max(2, d.every * 0.5) * DAY; LS.set('shop.snz', snz); return render(); }
    case 'lsave': return saveListSheet(true);
    case 'lren': { const l = curList(); if (!l) return; const n = (prompt('שם חדש לרשימה', l.name) || '').trim().slice(0, 30); if (n && n !== l.name) { patch('lists', l.id, { name: n }); setPh(); } return; }
    case 'ldel': { const l = curList(); if (!l) return; const { id, ...data } = l; del('lists', id); curL = 'weekly'; LS.set('shop.curL', curL); setPh(); toast(`הרשימה "${l.name}" נמחקה`, { undo: () => { put('lists', id, data); curL = id; LS.set('shop.curL', id); setPh(); } }); return; }
    case 'lupd': { const l = curList(); if (!l) return; const cur = items().filter(it => rem(it) > 0); if (!cur.length) { toast('רשימת הקניות ריקה כרגע'); return; } const prev = l.items; patch('lists', l.id, { items: cur.slice(0, 200).map(listItem) }); lsel.delete(l.id); toast(`"${l.name}" עודכנה מהרשימה הנוכחית`, { undo: () => patch('lists', l.id, { items: prev }) }); return; }
    case 'ladd': {
      const l = curList(); if (!l) return; const sel = lsel.get(l.id) || new Set();
      const pick = (l.items || []).filter(x => sel.has(x.i)); if (!pick.length) return;
      const undo = [], chips = addParts(pick.map(x => ({ name: x.name, qty: x.qty, unit: x.unit, cat: x.cat, wprice: x.price ?? null })), undo, { keep: true });
      const mid = say(`מהרשימה "${l.name}": ` + pick.map(x => x.name).join(', '), chips); undo.push(() => del('msgs', mid));
      lsel.delete(l.id);
      toast(`נוספו ${chips.filter(c => c.t === 'new').length} פריטים`, { undo: () => undo.reverse().forEach(f => f()) });
      return setTab('list');
    }
    case 'wadd': {
      const sel = all('weekly').filter(w => wsel.has(w.id)); if (!sel.length) return;
      const undo = [], chips = addParts(sel.map(w => ({ name: w.name, qty: w.qty, unit: w.unit, cat: w.cat, wprice: w.price ?? null })), undo, { keep: true });
      const mid = say('מהרשימה השבועית: ' + sel.map(w => w.name).join(', '), chips); undo.push(() => del('msgs', mid));
      wsel.clear(); LS.set('shop.wsel', []);
      toast(`נוספו ${chips.filter(c => c.t === 'new').length} פריטים`, { undo: () => undo.reverse().forEach(f => f()) });
      return setTab('list');
    }
  }
});
document.addEventListener('change', e => {
  const lc = e.target.dataset?.lchk;
  if (lc) { const s2 = lsel.get(curL); if (!s2) return; e.target.checked ? s2.add(lc) : s2.delete(lc); const b = document.querySelector('[data-act="ladd"]'); if (b) { b.disabled = !s2.size; b.textContent = s2.size ? `הוספת ${s2.size} פריטים לרשימת הקניות` : 'סמנו מה להוסיף'; } return; }
  const w = e.target.dataset?.wsel; if (!w) return;
  e.target.checked ? wsel.add(w) : wsel.delete(w); LS.set('shop.wsel', [...wsel]);
  const b = document.querySelector('[data-act="wadd"]'); if (b) { b.disabled = !wsel.size; b.textContent = wsel.size ? `הוספת ${wsel.size} פריטים לרשימה` : 'סמנו מה צריך השבוע'; }
});
document.addEventListener('toggle', e => { if (e.target.matches?.('details[data-done]')) doneOpen = e.target.open; }, true);
$('#goShop').onclick = openShop;
$('#gear').onclick = settingsSheet;
$('#shHide').onclick = () => hideShop();
$('#shDone').onclick = confirmFinish;
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
window.addEventListener('popstate', () => { if (!$('#sheet').hidden) { closeSheet(); return; } if (!$('#shop').hidden) hideShop(true); });

const txt = $('#txt');
function grow() { txt.style.height = 'auto'; txt.style.height = Math.min(140, txt.scrollHeight) + 'px'; syncBtns(); }
function syncBtns() { const empty = !txt.value.trim(); $('#cam').hidden = !empty; $('#mic').hidden = !SR || !empty; $('#send').hidden = !!SR && empty; }
txt.addEventListener('input', grow);
const camIn = document.createElement('input'); camIn.type = 'file'; camIn.accept = 'image/*'; camIn.hidden = true; document.body.append(camIn);
camIn.onchange = () => { const f = camIn.files?.[0]; camIn.value = ''; if (f) scanPhoto(f); };
$('#cam').onclick = () => camIn.click();
const hideSugg = attachSuggest(txt, $('#sugg'), () => grow());
const hideShSugg = attachSuggest($('#shIn'), $('#shSugg'));
txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); } });
$('#composer').addEventListener('submit', e => {
  e.preventDefault(); const v = txt.value; if (!v.trim()) return;
  txt.value = ''; grow();
  if (tab === 'weekly') { if (curL !== 'weekly' && D.lists[curL]) addToSaved(v); else addWeeklyText(v); } else handleText(v);
  if (tab === 'chat') { firstChat = true; }
});
$('#shAdd').addEventListener('submit', e => { e.preventDefault(); hideShSugg(); const i = $('#shIn'), v = i.value; if (!v.trim()) return; i.value = ''; handleText(v); });

/* voice */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
$('#mic').onclick = () => {
  if (rec) { rec.stop(); return; }
  try {
    rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = true; rec.continuous = false;
    const base = txt.value ? txt.value.trim() + ' ' : '';
    rec.onresult = ev => { let s = ''; for (const r of ev.results) s += r[0].transcript; txt.value = base + s; grow(); };
    rec.onerror = ev => { if (ev.error === 'not-allowed') toast('צריך לאשר גישה למיקרופון'); };
    rec.onend = () => { $('#mic').classList.remove('rec'); rec = null; syncBtns(); if (txt.value.trim()) txt.focus(); };
    $('#mic').classList.add('rec'); rec.start();
  } catch { rec = null; $('#mic').classList.remove('rec'); }
};

function handleGo(go) {
  if (!$('#sheet').hidden) closeSheet();
  if (go === 'shop') openShop(); else if (go === 'add') { setTab('list'); quickAdd(); } else if (go === 'list') setTab('list'); else if (go === 'chat') setTab('chat'); else if (go === 'spend') { setTab('list'); spendSheet(0); }
}
/* ---------- start ---------- */
let started = false;
function start() {
  if (started) { render(); return; }
  started = true;
  setTab(tab); showFail(); pull(); flush();
  const rt = () => connectRealtime();
  if (window.supabase) rt(); else window.addEventListener('load', rt);
  setInterval(() => { if (!document.hidden) pull(); }, REALTIME ? 25000 : 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { pull(); flush(); if (!$('#shop').hidden) keepAwake(); } });
  window.addEventListener('online', () => { flush(); pull(); });
  window.addEventListener('offline', () => setNet(false));
  setTimeout(() => { if (!loaded) $('#sub').textContent = 'אין חיבור. מוצגת הרשימה השמורה.'; }, 10000);
  const shared = new URLSearchParams(location.search).get('text') || new URLSearchParams(location.search).get('title');
  if (shared) { txt.value = shared; grow(); setTab('chat'); history.replaceState(null, '', location.pathname); }
  const go = new URLSearchParams(location.search).get('go');
  if (go) { history.replaceState(null, '', location.pathname); handleGo(go); }
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.go) handleGo(e.data.go); });
  setTimeout(offerPush, 8000); ensurePush();
}
syncBtns();
if ('serviceWorker' in navigator && (!LOCAL || /[?&]sw=1/.test(location.search))) navigator.serviceWorker.register('sw.js').catch(() => {});
const j = parseJoin(location.hash);
const fromGoogle = /[?&]code=/.test(location.search) && !!LS.get('shop.gAfter', '');
if (H && ME?.name && !(j && j.hid !== H.hid)) { if (j) history.replaceState(null, '', location.pathname + location.search); loadCache(); start(); authReturn(); }
else if (fromGoogle) { $('#onb').hidden = false; $('#onbin').innerHTML = '<img class="logo" src="icons/icon-192.png" alt=""><h2>מתחברים…</h2>'; authReturn(); }
else { if (j && H && j.hid !== H.hid) { H = null; } showOnboarding(); session().then(s => { if (s && !H) authReturn(); }); }
// signing in may finish in a browser tab: pick it up when coming back to the app
document.addEventListener('visibilitychange', () => { if (!document.hidden && LS.get('shop.gAfter', '')) session().then(s => { if (s) authReturn(); }); });
})();
