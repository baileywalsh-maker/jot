// BW_OK  Bailey's iPhone widgets (runs inside the free Scriptable app).
// The loader script on the phone downloads this file, so fixes arrive by themselves.
// It only READS the small summary file each app writes into its own private sync space.
// Sync keys are typed on the phone and kept in the iPhone Keychain. No keys or data in this file.

const OWNER = 'baileywalsh-maker';
const APPS = {
  coach:  {name: 'COACH',  repo: 'coach-sync',  file: 'widget.json',        host: 'coach.bailey-walsh.workers.dev'},
  ledger: {name: 'Ledger', repo: 'ledger-sync', file: 'ledger-widget.json', host: 'ledger.bailey-walsh.workers.dev'},
  jot:    {name: 'Jot',    repo: 'jot-sync',    file: 'jot-widget.json',    host: OWNER + '.github.io/jot'}
};
const WIDGETS = [
  ['coach', 'COACH today', 'large', 'coach'], ['coach-add', 'COACH add', 'medium', 'coach'],
  ['ledger-safe', 'Safe today', 'small', 'ledger'], ['ledger-checkin', 'Check-in', 'small', 'ledger'],
  ['ledger-trip', 'Trip fund', 'medium', 'ledger'], ['ledger-month', 'Month spend', 'medium', 'ledger'],
  ['jot-now', 'Do this now', 'medium', 'jot'], ['jot-shop', 'Shopping', 'small', 'jot'],
  ['jot-pay', 'Pay packet', 'small', 'jot'], ['jot-add', 'Jot add', 'medium', 'jot']
];

const C = h => new Color(h);
const F = {
  r: s => Font.systemFont(s), m: s => Font.mediumSystemFont(s), b: s => Font.boldSystemFont(s),
  n: s => Font.boldRoundedSystemFont(s)
};
const WHITE = C('#f1eee8'), MUTED = C('#98a0ab'), LINE = C('#2a2f3a');

// ---------- where taps go ----------
// iOS has no dependable link into a Home Screen web app (webapp:// opens the wrong one), so a tap runs
// this script again and it shows the real app full screen, in step with the others through its own sync.
function link(app, hash){
  const go = String(hash || '').replace('#', '');
  let u; try{ u = URLScheme.forRunningScript(); }catch(e){}
  if(!u) u = 'scriptable:///run/' + encodeURIComponent(Script.name());
  return u + (u.includes('?') ? '&' : '?') + 'app=' + app + (go ? '&go=' + go : '');
}
const later = ms => new Promise(done => Timer.schedule(ms, false, () => done(null)));
// Runs in the app's own page. The key goes only to the app it belongs to, exactly like pasting it in.
const inPage = (wv, body, ms) => Promise.race([
  wv.evaluateJavaScript('(async()=>{let out=null;try{out=await(async()=>{' + body + '})();}catch(e){out="error";}completion(out);})();null', true).catch(() => null), later(ms)]);
const TOKEN = {coach: 'museSyncToken()', ledger: 'syncToken()', jot: 'syncToken()'};
const SYNC  = {coach: 'museSyncNow', ledger: 'syncNow', jot: 'syncNow'};
async function openApp(app, go){
  const A = APPS[app]; if(!A) return;
  const hash = /^[a-z]{1,12}$/.test(go || '') ? '#' + go : '', site = 'https://' + A.host + '/';
  const wv = new WebView(), loading = wv.loadURL(site + hash).catch(() => null);
  let closed = false;
  const shown = wv.present(true).then(() => { closed = true; });
  // A full-screen note over the page, so a first load never looks like an empty app.
  const note = (t, sub, done) => inPage(wv, 'let n=document.getElementById("bw-note");if(!n){n=document.createElement("div");n.id="bw-note";n.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#0c0e12;color:#f1eee8;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;font:600 20px/1.35 -apple-system,system-ui,sans-serif";n.innerHTML="<div id=bw-t></div><div id=bw-s style=\'font:400 15px/1.5 -apple-system,system-ui,sans-serif;color:#98a0ab;margin-top:10px;max-width:300px\'></div><button id=bw-x style=\'display:none;margin-top:26px;border:0;border-radius:14px;padding:13px 24px;background:#262b33;color:#f1eee8;font:600 15px -apple-system,system-ui,sans-serif\'>Close this note</button>";document.body.appendChild(n);document.getElementById("bw-x").onclick=()=>n.remove();}' +
    'document.getElementById("bw-t").textContent=' + JSON.stringify(t) + ';document.getElementById("bw-s").textContent=' + JSON.stringify(sub) + ';document.getElementById("bw-x").style.display=' + (done ? '"block"' : '"none"') + ';clearInterval(window.__bwT);' +
    (done ? '' : 'window.__bwT=setInterval(()=>{const g=window.museSyncProg,s=document.getElementById("bw-s");if(g&&s&&g.total)s.textContent="Keep this open. "+Math.round(100*g.done/g.total)+"%";},300);') + 'return 1;', 5000);
  const WHY = {offline: 'No connection. Close this and try again when you\'re online.', dead: 'GitHub says this key has expired or been deleted. Copy a fresh one from ' + A.name + ' and save it in the Widgets menu.',
    no: 'This key can\'t open your ' + A.name + ' data. Copy it from ' + A.name + ' itself and save it in the Widgets menu.', readonly: 'This key can read but not save. It needs Contents: Read and write on GitHub.'};
  const setUp = (async () => {
    await loading; await later(400);
    // COACH also counts as not set up if an earlier first load was cut short.
    const linked = await inPage(wv, app === 'coach' ? 'return museSyncToken() && museSyncState().lastSync ? "yes" : "no";' : 'return ' + TOKEN[app] + ' ? "yes" : "no";', 8000);
    if(linked !== 'no' || closed) return;
    if(!Keychain.contains('bw-key-' + app)) return note('Add your ' + A.name + ' key', 'Close this, press play on Widgets in Scriptable, and tap ' + A.name + ' key.', true);
    await note('Bringing your ' + A.name + ' across', 'First time only. Keep this open.');
    const r = await inPage(wv, 'return await linkWith(' + JSON.stringify(Keychain.get('bw-key-' + app)) + ');', 900000);
    if(closed) return;
    if(r === 'ok') await wv.loadURL(site + '?linked=1' + hash).catch(() => null);
    else await note(A.name + ' didn\'t come across', (WHY[r] || 'Close this and open it again to carry on (' + (r || 'too slow') + ').') + ' Your data is safe in your normal ' + A.name + '.', true);
  })();
  await shown;
  // Closing: send anything just added before the page goes away. If there's no signal it waits in the page and goes next time.
  await inPage(wv, 'if(!' + TOKEN[app] + ') return "no";for(let i=0;i<8;i++){const r=await ' + SYNC[app] + '({auto:true,quiet:true});if(!r||r.reason!=="busy")return r&&r.ok?"ok":"kept";await new Promise(z=>setTimeout(z,500));}return "kept";', 12000);
}

// ---------- data ----------
async function load(app){
  const A = APPS[app], fm = FileManager.local(), keep = fm.joinPath(fm.documentsDirectory(), 'bw-' + app + '.json');
  if(!Keychain.contains('bw-key-' + app)) return {error: 'Open Scriptable and run this script to add your ' + A.name + ' key'};
  try{
    const r = new Request('https://api.github.com/repos/' + OWNER + '/' + A.repo + '/contents/' + A.file);
    r.headers = {'Authorization': 'Bearer ' + Keychain.get('bw-key-' + app), 'Accept': 'application/vnd.github.raw+json'};
    r.timeoutInterval = 12;
    const text = await r.loadString(), code = r.response.statusCode;
    if(code === 200){ const d = JSON.parse(text); fm.writeString(keep, text); return {d}; }
    if(code === 404) return {error: 'Open ' + A.name + ' once so it can send your numbers'};
    if(code === 401 || code === 403) return {error: A.name + ' key not accepted. Run the script and paste it again'};
  }catch(e){}
  if(fm.fileExists(keep)) try{ return {d: JSON.parse(fm.readString(keep)), old: true}; }catch(e){}
  return {error: 'No signal yet'};
}

// ---------- small helpers ----------
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const parse = s => { const a = String(s).split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
const daysTo = s => Math.round((parse(s) - parse(ymd(new Date()))) / 864e5);
const monday = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const num = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const gbp = n => '£' + num(n);

function text(to, s, font, color, lines){
  const t = to.addText(String(s)); t.font = font; t.textColor = color || WHITE;
  t.lineLimit = lines || 1; t.minimumScaleFactor = 0.7; return t;
}
function row(to){ const s = to.addStack(); s.layoutHorizontally(); s.centerAlignContent(); return s; }
function col(to){ const s = to.addStack(); s.layoutVertically(); return s; }
function canvas(w, h){ const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true; return c; }
function pic(to, ctx, w, h){ const i = to.addImage(ctx.getImage()); i.imageSize = new Size(w, h); return i; }
function box(ctx, x, y, w, h, r, color){
  if(w <= 0) return;
  const p = new Path(); p.addRoundedRect(new Rect(x, y, w, h), Math.min(r, w / 2), Math.min(r, h / 2));
  ctx.addPath(p); ctx.setFillColor(color); ctx.fillPath();
}
function bar(to, w, h, frac, color){
  const c = canvas(w, h); box(c, 0, 0, w, h, h / 2, LINE);
  box(c, 0, 0, w * Math.max(0, Math.min(1, frac)), h, h / 2, color); pic(to, c, w, h);
}
function base(bg){
  const w = new ListWidget(); w.backgroundColor = C(bg); w.setPadding(14, 16, 14, 16);
  w.refreshAfterDate = new Date(Date.now() + 15 * 60000); return w;
}
function message(bg, title, msg){
  const w = base(bg); text(w, title, F.b(11), MUTED); w.addSpacer(6); text(w, msg, F.m(13), WHITE, 5); w.addSpacer(); return w;
}

// ---------- COACH ----------
const CBG = '#0c0e12', CG = C('#7fe0b0');
function ring(frac, big, small){
  const S = 132, c = canvas(S, S), mid = S / 2, R = 58;
  const at = f => { const a = -Math.PI / 2 + f * Math.PI * 2; return new Point(mid + R * Math.cos(a), mid + R * Math.sin(a)); };
  const arc = (to, color) => {
    if(to <= 0) return;
    const p = new Path(), n = Math.max(2, Math.round(120 * to));
    p.move(at(0)); for(let i = 1; i <= n; i++) p.addLine(at(to * i / n));
    c.addPath(p); c.setStrokeColor(color); c.setLineWidth(12); c.strokePath();
    c.setFillColor(color); for(const f of [0, to]){ const q = at(f); c.fillEllipse(new Rect(q.x - 6, q.y - 6, 12, 12)); }
  };
  arc(1, LINE); arc(Math.min(0.999, frac), CG);
  c.setTextAlignedCenter(); c.setFont(F.n(28)); c.setTextColor(WHITE); c.drawTextInRect(big, new Rect(0, 44, S, 34));
  c.setFont(F.r(11)); c.setTextColor(MUTED); c.drawTextInRect(small, new Rect(0, 77, S, 16));
  return c;
}
function coachBig(d){
  const w = base(CBG); w.url = link('coach'); w.setPadding(16, 18, 16, 18);
  const fresh = d.day === ymd(new Date()), now = new Date();
  const val = a => fresh ? a[0] : 0;
  const head = row(w); text(head, 'TODAY', F.b(12), CG); head.addSpacer();
  text(head, DAY[now.getDay()] + ' ' + now.getDate(), F.m(12), MUTED);
  w.addSpacer(8);
  const top = row(w), kcal = fresh ? d.kcal : 0;
  pic(top, ring(d.target ? kcal / d.target : 0, num(kcal), 'of ' + num(d.target) + ' kcal'), 132, 132);
  top.addSpacer(18);
  const m = col(top);
  for(const [label, a, color] of [['Protein', d.protein, '#b98fe0'], ['Carbs', d.carbs, '#e0b95f'], ['Fat', d.fat, '#7fa8e0'], ['Fibre', d.fibre, '#7fe0b0']]){
    const h = row(m); text(h, label, F.m(11), MUTED); h.addSpacer(); text(h, num(val(a)) + ' / ' + num(a[1]) + 'g', F.b(11), WHITE);
    m.addSpacer(3); bar(m, 148, 6, a[1] ? val(a) / a[1] : 0, C(color)); m.addSpacer(7);
  }
  w.addSpacer(10); const line = canvas(302, 1); box(line, 0, 0, 302, 1, 0, LINE); pic(w, line, 302, 1); w.addSpacer(10);
  const mid = row(w), up = col(mid);
  text(up, 'UP NEXT', F.b(10), MUTED); up.addSpacer(3);
  if(d.next){
    const n = daysTo(d.next.day);
    const when = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? 'Missed ' + DAY[parse(d.next.day).getDay()] : DAY[parse(d.next.day).getDay()];
    text(up, d.next.name, F.b(17), WHITE); text(up, when + (d.next.time ? ' ' + d.next.time : ''), F.r(12), MUTED);
  }else text(up, 'Nothing planned', F.m(14), WHITE);
  mid.addSpacer();
  if(d.fuel && fresh){
    const f = col(mid); text(f, 'FUEL', F.b(10), MUTED); f.addSpacer(3);
    text(f, d.fuel.score, F.n(22), CG); text(f, d.fuel.word || '', F.r(11), MUTED);
  }
  w.addSpacer();
  const wk = d.week && d.week.length && d.day >= monday() ? d.week.slice(0, 7) : [];
  if(wk.length){
    const c = canvas(302, 8), gap = 6, bw = (302 - gap * (wk.length - 1)) / wk.length;
    wk.forEach((s, i) => box(c, i * (bw + gap), 0, bw, 8, 4, s.done ? CG : WHITE));
    pic(w, c, 302, 8);
  }
  return w;
}
function tiles(bg, app, list, tileBg){
  const w = base(bg); w.setPadding(14, 14, 14, 14);
  w.addSpacer(); const mid = row(w); mid.addSpacer(); const g = col(mid); mid.addSpacer();   // centred on every iPhone width
  text(g, 'ADD', F.b(11), MUTED); g.addSpacer(8);
  const r = row(g);
  list.forEach(([label, symbol, color, hash], i) => {
    if(i) r.addSpacer(8);
    const t = r.addStack(); t.layoutVertically(); t.size = new Size(96, 96); t.backgroundColor = C(tileBg);
    t.cornerRadius = 18; t.url = link(app, hash);
    t.addSpacer();
    const a = row(t); a.addSpacer(); const s = SFSymbol.named(symbol); s.applyFont(F.b(28));
    const im = a.addImage(s.image); im.imageSize = new Size(30, 30); im.tintColor = C(color); a.addSpacer();
    t.addSpacer(9);
    const b = row(t); b.addSpacer(); text(b, label, F.b(13), WHITE); b.addSpacer();
    t.addSpacer();
  });
  w.addSpacer(); return w;
}

// ---------- Ledger ----------
const LBG = '#121419', BRASS = C('#d9b44a');
function payLeft(d){ return d.payday ? Math.max(0, daysTo(d.payday)) : null; }
function safe(d){
  const w = base(LBG); w.url = link('ledger', '#plan');
  text(w, 'SAFE TODAY', F.b(11), BRASS); w.addSpacer(4);
  if(d.perDay === null || d.perDay === undefined){ text(w, 'Set your payday in Ledger', F.m(13), WHITE, 3); w.addSpacer(); return w; }
  const spent = d.day === ymd(new Date()) ? d.spentToday : 0;
  text(w, gbp(Math.max(0, d.perDay - spent)), F.n(34), WHITE);
  text(w, 'spent ' + gbp(spent) + ' so far', F.r(11), MUTED); w.addSpacer(8);
  bar(w, 126, 7, d.perDay ? spent / d.perDay : 1, BRASS); w.addSpacer();
  const n = payLeft(d);
  if(n !== null) text(w, n === 0 ? 'Payday today' : 'Payday in ' + n + (n === 1 ? ' day' : ' days'), F.m(11), MUTED);
  return w;
}
function checkin(d){
  const w = base(LBG); w.url = link('ledger', '#checkin');
  const now = new Date(), left = (7 - now.getDay()) % 7;            // Sunday is check-in day
  const sun = new Date(now); sun.setDate(now.getDate() - now.getDay());
  const done = !!d.checkedIn && d.checkedIn >= ymd(sun);
  text(w, 'CHECK-IN', F.b(11), BRASS); w.addSpacer(4);
  text(w, done ? 'Done ✓' : left === 0 ? 'Today' : left + (left === 1 ? ' day' : ' days'), F.n(28), WHITE);
  text(w, done ? 'Next one Sunday' : 'Sunday', F.r(11), MUTED); w.addSpacer();
  const b = w.addStack(); b.size = new Size(126, 36); b.backgroundColor = done ? LINE : BRASS; b.cornerRadius = 12;
  b.centerAlignContent(); b.addSpacer(); text(b, done ? 'Open' : 'Begin', F.b(14), done ? WHITE : C('#121419')); b.addSpacer();
  return w;
}
function trip(d){
  const w = base(LBG); w.url = link('ledger', '#plan');
  const p = d.pot;
  if(!p){ text(w, 'TRIP FUND', F.b(11), BRASS); w.addSpacer(6); text(w, 'Add a pot with a target in Ledger', F.m(13), WHITE, 3); w.addSpacer(); return w; }
  const frac = Math.max(0, Math.min(1, p.target ? p.have / p.target : 0));
  const head = row(w); text(head, p.name.toUpperCase(), F.b(11), BRASS); head.addSpacer(); text(head, Math.round(frac * 100) + '%', F.b(12), WHITE);
  w.addSpacer(2);
  const c = canvas(306, 62);
  const at = t => new Point(12 + 282 * t, 52 - 4 * t * (1 - t) * 40);
  c.setFillColor(C('#4a4e58')); for(let i = 0; i <= 34; i++){ const q = at(i / 34); c.fillEllipse(new Rect(q.x - 1.5, q.y - 1.5, 3, 3)); }
  if(frac > 0){ const path = new Path(), n = Math.max(2, Math.round(60 * frac)); path.move(at(0)); for(let i = 1; i <= n; i++) path.addLine(at(frac * i / n)); c.addPath(path); c.setStrokeColor(BRASS); c.setLineWidth(3); c.strokePath(); }
  const q = at(frac); c.setFillColor(C(LBG)); c.fillEllipse(new Rect(q.x - 11, q.y - 11, 22, 22));
  const plane = [[10,0],[7,-1.6],[2,-1.8],[-3,-9],[-5.5,-9],[-2.5,-1.8],[-7,-1.5],[-9,-4.5],[-10.5,-4.5],[-9,0],[-10.5,4.5],[-9,4.5],[-7,1.5],[-2.5,1.8],[-5.5,9],[-3,9],[2,1.8],[7,1.6]];
  const pl = new Path(); pl.move(new Point(q.x + plane[0][0], q.y + plane[0][1])); plane.slice(1).forEach(a => pl.addLine(new Point(q.x + a[0], q.y + a[1]))); pl.closeSubpath();
  c.addPath(pl); c.setFillColor(BRASS); c.fillPath();
  pic(w, c, 306, 62);
  w.addSpacer();
  const foot = row(w); text(foot, gbp(p.have), F.n(24), WHITE); foot.addSpacer(6); text(foot, 'of ' + gbp(p.target), F.r(12), MUTED);
  foot.addSpacer(); text(foot, p.have >= p.target ? 'Fully funded' : gbp(p.target - p.have) + ' to go', F.m(12), MUTED);
  return w;
}
function month(d){
  const w = base(LBG); w.url = link('ledger');
  const now = new Date(), same = String(d.day).slice(0, 7) === ymd(now).slice(0, 7);
  const spend = same ? (d.month || []) : [];
  const total = spend.reduce((a, b) => a + b, 0);
  const head = row(w); text(head, MONTH[now.getMonth()] + ' SPEND', F.b(11), BRASS); head.addSpacer(); text(head, gbp(total), F.n(15), WHITE);
  w.addSpacer(8);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const off = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  const rows = Math.ceil((off + days) / 7), H = 104, gap = 3, cw = (306 - gap * 6) / 7, ch = (H - gap * (rows - 1)) / rows;
  const sorted = spend.filter(v => v > 0).sort((a, b) => a - b), q = f => sorted[Math.floor(f * (sorted.length - 1))] || 0;
  const c = canvas(306, H);
  for(let i = 0; i < days; i++){
    const v = spend[i] || 0, k = off + i;
    const shade = i >= now.getDate() ? '#1b1e26' : v <= 0 ? '#242832' : v <= q(0.33) ? '#4a4126' : v <= q(0.75) ? '#8d7634' : '#d9b44a';
    box(c, (k % 7) * (cw + gap), Math.floor(k / 7) * (ch + gap), cw, ch, 4, C(shade));
  }
  pic(w, c, 306, H); w.addSpacer(); return w;
}

// ---------- Jot ----------
const JBG = '#181b21';
function jotNow(d){
  const w = base(JBG); w.url = link('jot', '#todo');
  text(w, 'DO THIS NOW', F.b(11), C('#7aa6c2')); w.addSpacer(6);
  const t = d.todo.top;
  if(!t.length){ text(w, 'All clear', F.b(24), WHITE); w.addSpacer(); text(w, 'Tap to add a to-do', F.r(12), MUTED); return w; }
  text(w, t[0], F.b(22), WHITE, 2); w.addSpacer();
  const foot = row(w);
  if(t[1]) text(foot, 'Then: ' + t[1], F.r(13), MUTED);
  foot.addSpacer(); const more = d.todo.count - Math.min(2, t.length); if(more > 0) text(foot, '+ ' + more + ' more', F.m(12), MUTED);
  return w;
}
function jotShop(d){
  const w = base(JBG); w.url = link('jot', '#shop');
  text(w, 'SHOPPING · ' + d.shop.count, F.b(11), C('#7fb069')); w.addSpacer(6);
  if(!d.shop.count) text(w, 'Nothing to buy', F.m(14), WHITE);
  for(const s of d.shop.top.slice(0, 3)){ text(w, '○  ' + s, F.m(14), WHITE); w.addSpacer(3); }
  w.addSpacer(); const more = d.shop.count - 3; if(more > 0) text(w, '+ ' + more + ' more', F.r(11), MUTED);
  return w;
}
function jotPay(d){
  const w = base(JBG); w.url = link('jot');
  const fresh = d.week.start === monday(), days = fresh ? d.week.days : [0, 0, 0, 0, 0, 0, 0];
  const mins = fresh ? d.week.mins : 0;
  text(w, 'PAY PACKET', F.b(11), C('#e8dcc4')); w.addSpacer(4);
  text(w, gbp(fresh ? d.week.pay : 0), F.n(32), WHITE);
  text(w, Math.round(mins / 6) / 10 + ' h this week', F.r(11), MUTED); w.addSpacer();
  const c = canvas(126, 40), max = Math.max(1, ...days);
  days.forEach((m, i) => { const h = m ? Math.max(5, 40 * m / max) : 4; box(c, i * 18.5, 40 - h, 15, h, 3, m ? C('#e8dcc4') : LINE); });
  pic(w, c, 126, 40);
  return w;
}

// ---------- build ----------
async function build(id){
  const spec = WIDGETS.find(x => x[0] === id);
  if(!spec) return message('#121419', 'WIDGETS', 'Long-press, Edit Widget, set Parameter to one of: ' + WIDGETS.map(x => x[0]).join(', '));
  const app = spec[3];
  if(id === 'coach-add') return tiles(CBG, 'coach', [['Food', 'fork.knife', '#7fe0b0', '#food'], ['Workout', 'dumbbell.fill', '#7fa8e0', '#train'], ['Weigh-in', 'scalemass.fill', '#b98fe0', '#weigh']], '#1e222a');
  if(id === 'jot-add') return tiles(JBG, 'jot', [['To-do', 'checklist', '#7aa6c2', '#todo'], ['Shopping', 'cart.fill', '#7fb069', '#shop'], ['Idea', 'lightbulb.fill', '#e0a458', '#idea']], '#262b33');
  const r = await load(app);
  if(r.error) return message({coach: CBG, ledger: LBG, jot: JBG}[app], spec[1].toUpperCase(), r.error);
  return {'coach': coachBig, 'ledger-safe': safe, 'ledger-checkin': checkin, 'ledger-trip': trip, 'ledger-month': month,
          'jot-now': jotNow, 'jot-shop': jotShop, 'jot-pay': jotPay}[id](r.d);
}

async function ask(title, message, actions){
  const a = new Alert(); a.title = title; a.message = message;
  actions.forEach(x => a.addAction(x)); a.addCancelAction('Close');
  return a.presentSheet();
}
async function menu(){
  for(;;){
    const have = k => Keychain.contains('bw-key-' + k) ? '✓ ' : '';
    const i = await ask('Widgets', 'Paste each key once. It stays in this iPhone\'s Keychain.',
      [have('coach') + 'COACH key', have('ledger') + 'Ledger key', have('jot') + 'Jot key', 'Preview a widget', 'Open COACH', 'Open Ledger', 'Open Jot']);
    if(i < 0) return;
    if(i < 3){
      const k = ['coach', 'ledger', 'jot'][i], a = new Alert();
      a.title = APPS[k].name + ' key'; a.message = 'In ' + APPS[k].name + ': Settings, Copy key for another device. Then paste here.';
      a.addSecureTextField('Paste key', ''); a.addAction('Save'); a.addCancelAction('Cancel');
      if(await a.present() === 0){ const v = a.textFieldValue(0).trim(); if(v){ Keychain.set('bw-key-' + k, v); const r = await load(k); await ask(r.d && !r.old ? 'Connected ✓' : 'Not yet', r.d && !r.old ? APPS[k].name + ' numbers are coming through.' : r.error || 'No signal', ['OK']); } }
    }else if(i === 3){
      const j = await ask('Preview', 'Pick one', WIDGETS.map(x => x[1]));
      if(j >= 0){ const w = await build(WIDGETS[j][0]), s = WIDGETS[j][2]; await (s === 'small' ? w.presentSmall() : s === 'large' ? w.presentLarge() : w.presentMedium()); }
    }else return openApp(['coach', 'ledger', 'jot'][i - 4], '');
  }
}

module.exports.run = async function(){
  const q = args.queryParameters || {};
  if(!config.runsInWidget && q.app) await openApp(q.app, q.go);
  else if(config.runsInWidget || args.widgetParameter){
    const w = await build(String(args.widgetParameter || '').trim().toLowerCase());
    if(config.runsInWidget) Script.setWidget(w); else await w.presentMedium();
  }else await menu();
  Script.complete();
};
