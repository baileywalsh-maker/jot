// Jot reminder helper — a Cloudflare Worker (free plan).
// The phone tells it: "this device, this push address, these note ids at these times".
// Every minute it checks what's due and sends a push holding ONLY the note id.
// It never sees note words: the phone keeps those (jot-rem) and sw.js shows them.
//
// Endpoints (all under the worker's address, called from Jot on GitHub Pages):
//   GET  key          -> {key}  the public VAPID key
//   POST subscribe    {device, subscription, reminders:[{id,at}]}
//   POST sync         {device, reminders:[{id,at}], others?:[device]}  (others = same app, same list; only HQ sends it)
//   POST unsubscribe  {device}
//   POST test         {device}  -> sends a test buzz now
// Storage: one KV value "state" = {devices:{[id]:{sub, rem:[{id,at}], sent:{[id]:at}, seen}}}
// so the every-minute check is a single KV read (fits the free plan easily).

const ORIGINS = ['https://baileywalsh-maker.github.io', 'https://coach.bailey-walsh.workers.dev', 'https://ledger.bailey-walsh.workers.dev'];
const MAX_REM = 500;
const LATE_MS = 15 * 60000;          // a buzz missed by more than this is skipped
const STALE_MS = 60 * 86400000;      // devices not heard from in 60 days are dropped

export default {
  async fetch(req, env){
    const origin = req.headers.get('origin') || '';
    const cors = {
      'access-control-allow-origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      'vary': 'origin'
    };
    const json = (o, s=200) => new Response(JSON.stringify(o), {status:s, headers:{...cors, 'content-type':'application/json'}});
    if(req.method === 'OPTIONS') return new Response(null, {status:204, headers:cors});
    const path = new URL(req.url).pathname.replace(/^\/+|\/+$/g, '').split('/').pop();
    if(req.method === 'GET' && (path === 'key' || path === '')) return json({key: env.VAPID_PUBLIC || null, ok: !!env.VAPID_PUBLIC});
    if(req.method !== 'POST') return json({error:'method'}, 405);
    if(origin && !ORIGINS.includes(origin)) return json({error:'origin'}, 403);
    let b;
    try{ const t = await req.text(); if(t.length > 100000) return json({error:'too big'}, 413); b = JSON.parse(t); }catch(e){ return json({error:'bad json'}, 400); }
    const dev = String(b.device || '');
    if(!/^[a-f0-9]{32}$/.test(dev)) return json({error:'device'}, 400);
    const st = await load(env);
    const now = Date.now();
    const clean = list => (Array.isArray(list) ? list : []).slice(0, MAX_REM)
      .filter(r => r && typeof r.id === 'string' && r.id.length <= 64 && Number.isFinite(r.at))
      .map(r => ({id:r.id, at:Math.round(r.at)}));
    if(path === 'subscribe'){
      const s = b.subscription;
      if(!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || !s.keys || !s.keys.p256dh || !s.keys.auth) return json({error:'subscription'}, 400);
      const old = st.devices[dev] || {};
      st.devices[dev] = {sub:{endpoint:s.endpoint, keys:{p256dh:s.keys.p256dh, auth:s.keys.auth}}, rem:clean(b.reminders), sent:old.sent || {}, seen:now};
      await save(env, st); return json({ok:true});
    }
    if(path === 'sync'){
      const d = st.devices[dev]; if(!d) return json({error:'not subscribed'}, 404);
      d.rem = clean(b.reminders); d.seen = now;
      // forget "sent" marks for reminders that no longer exist or moved
      const keep = {}; d.rem.forEach(r => { if(d.sent[r.id] === r.at) keep[r.id] = r.at; }); d.sent = keep;
      // HQ: the same list goes to his other HQ devices too, so a task ticked on the laptop can't buzz a closed phone. In one save, so nothing is lost between two.
      for(const id of (Array.isArray(b.others) ? b.others : []).slice(0, 6)){
        const o = typeof id === 'string' && /^[a-f0-9]{32}$/.test(id) && id !== dev && Object.hasOwn(st.devices, id) ? st.devices[id] : null; if(!o) continue;
        o.rem = d.rem.map(r => ({...r})); const k = {}; o.rem.forEach(r => { if(o.sent[r.id] === r.at) k[r.id] = r.at; }); o.sent = k;
      }
      await save(env, st); return json({ok:true, count:d.rem.length});
    }
    if(path === 'unsubscribe'){
      delete st.devices[dev]; await save(env, st); return json({ok:true});
    }
    if(path === 'test'){
      const d = st.devices[dev]; if(!d) return json({error:'not subscribed'}, 404);
      const r = await sendPush(env, d.sub, {kind:'test'});
      if(r === 404 || r === 410){ delete st.devices[dev]; await save(env, st); return json({error:'gone'}, 410); }
      return json({ok: r >= 200 && r < 300, status:r});
    }
    return json({error:'unknown'}, 404);
  },
  async scheduled(event, env, ctx){ ctx.waitUntil(tick(env)); }
};

async function tick(env, now = Date.now()){
  const st = await load(env);
  let changed = false;
  for(const [dev, d] of Object.entries(st.devices)){
    if(now - (d.seen || 0) > STALE_MS){ delete st.devices[dev]; changed = true; continue; }
    for(const r of d.rem){
      if(r.at > now || d.sent[r.id] === r.at) continue;
      d.sent[r.id] = r.at; changed = true;
      if(now - r.at > LATE_MS) continue;          // too late to be useful
      const s = await sendPush(env, d.sub, {id:r.id});
      if(s === 404 || s === 410){ delete st.devices[dev]; break; }
    }
  }
  if(changed) await save(env, st);
  return st;
}
async function load(env){
  try{ const v = await env.JOT.get('state', 'json'); if(v && v.devices) return v; }catch(e){}
  return {devices:{}};
}
async function save(env, st){ await env.JOT.put('state', JSON.stringify(st)); }

// ---------- Web Push: RFC 8291 (aes128gcm) + RFC 8292 (VAPID) with WebCrypto ----------
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u = s => { s = String(s).replace(/-/g,'+').replace(/_/g,'/'); s += '='.repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const cat = (...a) => { const out = new Uint8Array(a.reduce((n,x)=>n+x.length,0)); let o = 0; for(const x of a){ out.set(x, o); o += x.length; } return out; };
async function hkdf(salt, ikm, info, len){
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF', hash:'SHA-256', salt, info}, k, len * 8));
}
export async function encryptPayload(sub, payload, fixed){
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = fixed && fixed.asKeys || await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH', public:uaKey}, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = fixed && fixed.salt || crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv:nonce}, key, cat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);   // record size 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
export async function vapidAuth(env, endpoint, now = Date.now()){
  const jwk = JSON.parse(env.VAPID_JWK);
  const key = await crypto.subtle.importKey('jwk', {...jwk, key_ops:['sign']}, {name:'ECDSA', namedCurve:'P-256'}, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({typ:'JWT', alg:'ES256'})));
  const body = b64u(enc.encode(JSON.stringify({aud:new URL(endpoint).origin, exp:Math.floor(now/1000) + 12*3600, sub:'https://baileywalsh-maker.github.io/jot/'})));
  const sig = await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, key, enc.encode(head + '.' + body));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + env.VAPID_PUBLIC;
}
async function sendPush(env, sub, data){
  try{
    const body = await encryptPayload(sub, JSON.stringify(data));
    const r = await fetch(sub.endpoint, {method:'POST', headers:{
      'authorization': await vapidAuth(env, sub.endpoint),
      'content-encoding':'aes128gcm', 'content-type':'application/octet-stream',
      'ttl':'3600', 'urgency':'high'}, body});
    return r.status;
  }catch(e){ return 0; }
}
export { tick as _tick };
