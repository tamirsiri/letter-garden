// Letter garden server: private player list, public leaderboard, admin actions.
import { DurableObject } from 'cloudflare:workers';

// SHA-256 of the one-time code that creates the owner. The code itself is never stored here.
// To replace a lost owner password, put the hash of a new random code here.
const OWNER_CODE = '8629e95fd7f4582c40dce7074b235a1df346bb96234d21ae5f0e3e4331b7c7b1';
const WORDS = new Set('tree eat wall home eyes park hot sky rain kite cloud sunny old coat cold warm boots dress pool spring summer autumn winter weather game play climb stand football basketball we come funny father children beautiful'.split(' '));
const NAME = /^(?=.*[A-Za-zא-ת])[A-Za-z0-9א-ת .'׳_-]{2,20}$/;
const RUDE = /(^|[ ._-])(זונה|זונות|שרמוטה|מניאק|כוסית|כוס|זין|קקי|פיפי|טמבל|מטומטם|מטומטמת|אידיוט|fuck\w*|shit\w*|bitch\w*|sex|porn\w*|nazi\w*|hitler|היטלר|נאצי)(?=$|[ ._-])/i;
// Points. A finished word is sealed: nothing here ever lowers what a pupil already has
const award = (k, log, N) => { // every two mistakes cost a little of this word; quick answers sometimes get a small gift
  const miss = clamp(log && log.miss, 0, 999), ms = Number(log && log.ms) || 0;
  const fast = ms >= 2000 && ms <= (10 + 4 * k.length) * 1000, x = crypto.getRandomValues(new Uint8Array(2));
  return Math.max(N.floor, N.word - N.slip * (miss >> 1)) + (fast && N.gift && x[0] < 128 ? 1 + x[1] % N.gift : 0);
};
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O, 1/I/L
const makeCode = () => { let c = ''; while (c.length < 6) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) c += ABC[x % 31]; } return c; };
const plainCode = s => String(s || '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9א-ת]/g, '');
const pupilKey = (gid, n) => gid + ':' + n.toLowerCase(); // the same name may exist in two groups; staff keys have no colon
const offerOf = p => { try { const o = JSON.parse(p.offer || 'null'); return o && o.exp > Date.now() ? o : null; } catch { return null; } };
const groupName = s => { const n = tidy(s); return n.length >= 1 && n.length <= 30 && !/[<>&"\\]/.test(n) ? n : ''; };
// What the owner can switch on or off for each manager, for good or until a date.
// perms holds {name: {on, until}}; after `until` passes, the switch flips back by itself.
const PERMS = { enter: 1, groups: 1, edit: 1, move: 1, remove: 1, code: 0, points: 0, all: 0 };
const allowed = (me, k) => {
  if (me.role === 'owner') return true;
  if (me.role !== 'admin') return false;
  let x; try { x = JSON.parse(me.perms || '{}')[k]; } catch { x = null; }
  if (!x) return !!PERMS[k];
  return x.until && x.until <= Date.now() ? !x.on : x.on;
};
const switches = me => { // for the page: is it on, and until when
  let j; try { j = JSON.parse(me.perms || '{}'); } catch { j = {}; }
  return Object.fromEntries(Object.keys(PERMS).map(k => [k, { on: allowed(me, k), until: j[k] && j[k].until > Date.now() ? j[k].until : 0 }]));
};
const DAY = 864e5, MINUTE = 6e4;

const json = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const derive = async (pass, salt) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256));
};
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0); return !d; };
const tidy = s => typeof s === 'string' ? s.normalize('NFKC').trim().replace(/\s+/g, ' ') : '';
const goodPass = p => typeof p === 'string' && p.length >= 6 && p.length <= 72;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x | 0));

/* Progress: w = word -> [stars, points], ch = finished challenges, hat = what Nevet wears */
const isWord = k => /^[a-z]{2,12}$/.test(k) && k !== 'constructor';
const clean = (s, free) => {
  const r = { w: {}, ch: {}, hat: 0 };
  if (!s || typeof s !== 'object') return r;
  // Points stay as they were earned, also for a word the owner took out later
  if (s.w && typeof s.w === 'object') for (const k of Object.keys(s.w).slice(0, 400)) { const x = s.w[k]; if (isWord(k) && Array.isArray(x)) r.w[k] = [clamp(x[0], 1, 3), (x[1] | 0) < 10 ? 40 : Math.min(x[1] | 0, 1000)]; }
  for (let i = 0; i < 6; i++) if (s.ch && s.ch[i]) r.ch[i] = clamp(s.ch[i], 1, 1000); // 1 is the older form of 30 points
  // Open world: s = surprise words collected, d = world -> [[word, x, y]] placed as decoration. Neither gives points
  if (Array.isArray(s.s)) { const a = [...new Set(s.s.filter(k => typeof k === 'string' && isWord(k)))].slice(0, 500); if (a.length) r.s = a; }
  if (s.d && typeof s.d === 'object') for (let i = 0; i < 6; i++) if (Array.isArray(s.d[i])) { const a = s.d[i].filter(x => Array.isArray(x) && typeof x[0] === 'string' && isWord(x[0])).slice(-20).map(x => [x[0], clamp(x[1], 0, 1000), clamp(x[2], 0, 1000)]); if (a.length) (r.d = r.d || {})[i] = a; }
  if (Number.isInteger(s.pet) && s.pet >= 0 && s.pet < 4) r.pet = s.pet; // which animal goes along
  if (Number.isInteger(s.hat) && s.hat > 0 && s.hat < 7 && (free || r.ch[s.hat - 1])) r.hat = s.hat;
  return r;
};
const merge = (old, now, log, G, free) => { // finished words keep their points; new ones are scored here, not on the device
  const r = clean(now, free), L = log && typeof log === 'object' ? log : {}, N = numbers(G);
  for (const k in r.w) if (!old.w[k] && !WORDS.has(k) && !Object.hasOwn(G.words || {}, k)) delete r.w[k];
  for (const k in r.w) r.w[k] = old.w[k] ? [Math.max(old.w[k][0], r.w[k][0]), old.w[k][1]] : [r.w[k][0], award(k, Object.hasOwn(L, k) ? L[k] : null, N)];
  for (const k in old.w) if (!r.w[k]) r.w[k] = old.w[k];
  for (const i in r.ch) r.ch[i] = N.chal;
  Object.assign(r.ch, old.ch);
  if (old.s) r.s = [...new Set([...old.s, ...(r.s || [])])].slice(0, 500);
  if (old.d && !(now && now.d)) r.d = old.d;
  if (old.pet !== undefined && r.pet === undefined) r.pet = old.pet;
  return r;
};
const points = s => Object.values(s.w).reduce((a, x) => a + x[1], 0) + Object.values(s.ch).reduce((a, x) => a + (x === 1 ? 30 : x), 0);

/* The owner's own version of the game. Only what differs from the built-in game is kept:
   words {key: {he,s,c,an,shape,emoji}}, worlds [{name,prize,bg,words}], num, on, text */
const NUM = { word: [40, 10, 500], slip: [2, 0, 100], floor: [32, 10, 500], gift: [3, 0, 50], chal: [30, 5, 1000], need: [8, 0, 24], win: [75, 10, 100], rename: [7, 0, 365], guide: [1, 0, 6], idle: [11, 5, 120], pace: [100, 60, 120] };
const ON = ['board', 'hint', 'memory', 'ask', 'voice', 'slow', 'p_bella', 'p_riki', 'p_luna'];
const TEXT = { title: 30, hello: 60, news: 200, ask1: 60, note: 160, start: 20, pick: 60, n_max: 12, n_bella: 12, n_riki: 12, n_luna: 12, g_hello: 160, g_first: 160, g_next: 160, g_wrong: 160, g_make: 160, g_drag: 160, g_turn: 160, h_listen: 120, h_make: 120, h_stuck: 120, h_drag: 120, h_done: 120, cheer: 400 };
const numbers = G => Object.fromEntries(Object.entries(NUM).map(([k, x]) => [k, G.num && Object.hasOwn(G.num, k) ? G.num[k] : x[0]]));
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const text1 = (x, max) => { const t = tidy(x); return t.length <= max && !/[<>\u0000-\u001f]/.test(t) ? t : null; };
const colors = (x, n) => Array.isArray(x) && x.length === n && x.every(c => /^#[0-9a-f]{6}$/i.test(c)) ? x.map(c => c.toLowerCase()) : null;
const checkGame = g => { // returns the tidy version, or {bad: where} when something is not allowed
  const r = {}, bad = w => ({ bad: w }); g = obj(g);
  const W = {}, ks = Object.keys(obj(g.words)); if (ks.length > 150) return bad('words');
  for (const k of ks) {
    const x = obj(g.words[k]), y = {}, own = !WORDS.has(k); if (!isWord(k)) return bad(k);
    for (const [f, max] of [['he', 40], ['s', 100]]) if (x[f] !== undefined || own) { const t = text1(x[f], max); if (!t || f === 's' && t.split('___').length !== 2) return bad(k + '.' + f); y[f] = t; }
    if (x.c !== undefined || own) { if (!(y.c = colors(x.c, 3))) return bad(k + '.c'); }
    if (x.an !== undefined) { if (!['', 'bounce', 'hop', 'sway', 'hang', 'drift'].includes(x.an)) return bad(k + '.an'); y.an = x.an; }
    if (own) {
      if (!['ball', 'sign', 'flag', 'arch', 'cloud', 'boat'].includes(x.shape)) return bad(k + '.shape'); y.shape = x.shape;
      const e = typeof x.emoji === 'string' ? x.emoji.trim() : ''; if (e.length > 16 || /[\x21-\x7e\u0590-\u05ff]/.test(e)) return bad(k + '.emoji'); y.emoji = e;
    }
    if (Object.keys(y).length) W[k] = y;
  }
  if (Object.keys(W).length) r.words = W;
  if (g.worlds !== undefined) {
    if (!Array.isArray(g.worlds) || g.worlds.length !== 6) return bad('worlds');
    const seen = new Set(); r.worlds = [];
    for (const x of g.worlds.map(obj)) {
      const name = text1(x.name, 20), prize = text1(x.prize, 20), bg = colors(x.bg, 4), i = r.worlds.length + 1;
      if (!name || !prize || !bg) return bad('world ' + i);
      if (!Array.isArray(x.words) || x.words.length < 2 || x.words.length > 8 || x.words.some(k => typeof k !== 'string' || seen.has(k) || !(WORDS.has(k) || Object.hasOwn(W, k)) || !seen.add(k))) return bad('world ' + i + ' words');
      r.worlds.push({ name, prize, bg, words: [...x.words] });
    }
  }
  const n = obj(g.num); for (const k in NUM) if (Object.hasOwn(n, k)) { if (!Number.isInteger(n[k]) || n[k] < NUM[k][1] || n[k] > NUM[k][2]) return bad(k); if (n[k] !== NUM[k][0]) (r.num = r.num || {})[k] = n[k]; }
  const N = numbers(r); if (N.floor > N.word) return bad('floor');
  const o = obj(g.on); for (const k of ON) if (o[k] === false) (r.on = r.on || {})[k] = false;
  const ps = Object.entries(obj(g.pos)).filter(([k]) => isWord(k) && (WORDS.has(k) || Object.hasOwn(W, k))); // where a word stands in the open world, in thousandths
  for (const [k, v] of ps) { if (!Array.isArray(v) || v.length !== 2 || !v.every(x => Number.isInteger(x) && x >= 0 && x <= 1000)) return bad('pos'); (r.pos = r.pos || {})[k] = [...v]; }
  const add = Object.entries(obj(obj(g.sur).add)), off = obj(g.sur).off; if (add.length > 300) return bad('sur');
  for (const [k, v] of add) { const he = Array.isArray(v) && text1(v[1], 30), e = Array.isArray(v) && typeof v[0] === 'string' ? v[0].trim() : ''; if (!isWord(k) || !he || !e || e.length > 16 || /[\x21-\x7e\u0590-\u05ff]/.test(e)) return bad('sur'); r.sur = r.sur || {}; (r.sur.add = r.sur.add || {})[k] = [e, he]; }
  if (Array.isArray(off)) { const a = [...new Set(off.filter(k => typeof k === 'string' && isWord(k)))].slice(0, 500); if (a.length) (r.sur = r.sur || {}).off = a; }
  if (Array.isArray(g.qa) && g.qa.length) { // the owner's own questions and answers for the animals
    if (g.qa.length > 80) return bad('qa'); r.qa = [];
    for (const x of g.qa.map(obj)) { const q = text1(x.q, 100), a = text1(x.a, 300); if (!q || !a) return bad('qa'); r.qa.push({ q, a }); }
  }
  const t = obj(g.text); for (const k in TEXT) if (t[k]) { const v = text1(t[k], TEXT[k]); if (v === null) return bad(k); if (v) (r.text = r.text || {})[k] = v; }
  return r;
};

export class Garden extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.rate = new Map();
    this.sql.exec(`create table if not exists players(id integer primary key autoincrement, name text not null, key text not null unique, salt text not null, hash text not null,
        role text not null default 'player', hidden integer not null default 0, points integer not null default 0, state text not null default '{}',
        created integer not null, seen integer not null, fails integer not null default 0, until integer not null default 0);
      create table if not exists sessions(hash text primary key, pid integer not null, exp integer not null);
      create table if not exists meta(k text primary key, v text not null);
      create table if not exists groups(id integer primary key autoincrement, name text not null, pid integer not null, code text not null unique, open integer not null default 1, created integer not null);
      create table if not exists invites(hash text primary key, exp integer not null);
      create table if not exists notes(id integer primary key autoincrement, pid integer not null, name text not null, kind text not null, text text not null, status text not null default 'new', reply text not null default '', created integer not null);`);
    const has = this.sql.exec('pragma table_info(players)').toArray().map(c => c.name);
    for (const [c, t] of [['gid', 'integer not null default 0'], ['perms', "text not null default ''"], ['adj', 'integer not null default 0'], ['epoch', 'integer not null default 0'], ['named', 'integer not null default 0'], ['offer', "text not null default ''"]])
      if (!has.includes(c)) this.sql.exec(`alter table players add column ${c} ${t}`);
    if (!this.sql.exec("select 1 from meta where k='names'").toArray().length) ctx.storage.transactionSync(() => { // once: pupils without passwords, points times ten
      for (const p of this.sql.exec("select id,name,gid,state,adj,points from players where role='player'").toArray()) {
        const st = clean(JSON.parse(p.state)), adj = Math.max(0, p.adj * 10);
        this.sql.exec('update players set key=?,state=?,adj=?,points=? where id=?', pupilKey(p.gid, p.name), JSON.stringify(st), adj, Math.max(p.points * 10, points(st) + adj), p.id);
      }
      this.sql.exec("insert into meta values('names','1')");
    });
  }
  // {rev, at, label, game}: the version everyone plays now
  live() { if (!this.now) { const x = this.one("select v from meta where k='game'"); this.now = x ? JSON.parse(x.v) : { rev: 0, at: 0, label: '', game: {} }; } return this.now; }
  publish(game, label) { // the version before it is kept, so the owner can go back
    const old = this.live(), now = { rev: old.rev + 1, at: Date.now(), label, game };
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('insert or replace into meta values(?,?)', 'game#' + String(old.rev).padStart(6, '0'), JSON.stringify(old));
      this.sql.exec("insert or replace into meta values('game',?)", JSON.stringify(now));
      this.sql.exec("delete from meta where k like 'game#%' and k<>'game#000000' and k not in (select k from meta where k like 'game#%' order by k desc limit 40)");
    });
    this.now = now; return { ok: true, rev: now.rev, game: now.game };
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  busy(key, max, ms) { // simple limit against floods
    const now = Date.now(), r = this.rate.get(key);
    if (this.rate.size > 5000) this.rate.clear();
    if (!r || r.end < now) { this.rate.set(key, { n: 1, end: now + ms }); return false; }
    return ++r.n > max;
  }
  async who(req) {
    const t = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!/^[0-9a-f]{48}$/.test(t)) return null;
    const h = await sha(t);
    const p = this.one('select p.* from sessions s join players p on p.id=s.pid where s.hash=? and s.exp>?', h, Date.now());
    return p ? { ...p, session: h } : null;
  }
  async enter(id) {
    const t = random(24), now = Date.now();
    this.sql.exec('delete from sessions where exp<?', now);
    const h = await sha(t), p = this.one('select name,role,state,adj,epoch from players where id=?', id);
    if (!p) return { error: 'login' };
    this.sql.exec('insert into sessions values(?,?,?)', h, id, now + (p.role === 'player' ? 180 : 14) * DAY);
    this.sql.exec('update players set fails=0,until=0,seen=? where id=?', now, id);
    return { ok: true, token: t, name: p.name, role: p.role, state: clean(JSON.parse(p.state), p.role === 'owner'), adj: p.adj, epoch: p.epoch };
  }
  async add(name, pass, role, state, gid = 0) {
    const pupil = role === 'player', salt = pupil ? '' : random(16), hash = pupil ? '' : await derive(pass, salt), now = Date.now(), s = pupil ? merge(clean(null), state, null, this.live().game) : clean(state);
    try { return this.one('insert into players(name,key,salt,hash,role,state,points,created,seen,gid) values(?,?,?,?,?,?,?,?,?,?) returning id', name, pupil ? pupilKey(gid, name) : name.toLowerCase(), salt, hash, role, JSON.stringify(s), points(s), now, now, gid).id; }
    catch (e) { return 0; }
  }
  async setPass(id, pass, keep = '') {
    const salt = random(16), hash = await derive(pass, salt);
    this.sql.exec('update players set salt=?,hash=?,fails=0,until=0 where id=?', salt, hash, id);
    this.sql.exec('delete from sessions where pid=? and hash<>?', id, keep);
  }
  lookup(code, ip) { // guessing codes is slowed down
    const r = this.rate.get('code ' + ip);
    if (r && r.end > Date.now() && r.n >= 60) return { error: 'locked' };
    const g = this.one('select id,name,open from groups where code=?', plainCode(code));
    if (!g) this.busy('code ' + ip, 60, 10 * MINUTE);
    return g || { error: 'code' };
  }
  newCode() { let c; do c = makeCode(); while (this.one('select 1 from groups where code=?', c)); return c; }
  // A manager who leaves hands the groups to the owner, with fresh codes
  handOver(id) {
    const o = this.one("select id from players where role='owner'");
    for (const g of this.sql.exec('select id from groups where pid=?', id).toArray()) this.sql.exec('update groups set pid=?,code=? where id=?', o ? o.id : 0, this.newCode(), g.id);
  }

  async fetch(req) {
    const path = new URL(req.url).pathname.replace(/^\/api\//, ''), ip = req.headers.get('cf-connecting-ip') || '-';
    if (req.method !== 'POST') return new Response('Not found', { status: 404 });
    if (this.busy('all ' + ip, 900, MINUTE)) return json({ error: 'busy' });
    const text = await req.text();
    if (text.length > (path === 'admin/game' ? 90000 : 20000)) return json({ error: 'data' });
    let b; try { b = JSON.parse(text); } catch { return json({ error: 'data' }); }
    if (!b || typeof b !== 'object') return json({ error: 'data' });
    const f = Object.hasOwn(API, path) && API[path];
    if (f) return json(await f.call(this, b, ip, req));
    const a = path.startsWith('admin/') && Object.hasOwn(ADMIN, path.slice(6)) && ADMIN[path.slice(6)];
    if (!a) return new Response('Not found', { status: 404 });
    const me = await this.who(req);
    if (!me) return json({ error: 'session' });
    if (me.role === 'player') return json({ error: 'forbidden' });
    if (!allowed(me, 'enter')) return json({ error: 'suspended' });
    const need = NEEDS[path.slice(6)];
    if (need && !allowed(me, need)) return json({ error: 'forbidden' });
    return json(await a.call(this, b, me));
  }
}

const API = {
  async game() { const x = this.live(); return { ok: true, rev: x.rev, game: x.game }; }, // public: the words and texts every player sees
  async group(b, ip) { const g = this.lookup(b.code, ip); return g.error ? g : { ok: true, name: g.name }; },
  // A pupil writes a name and plays. The name is the player
  async join(b, ip) {
    const n = tidy(b.name), k = n.toLowerCase();
    if (!NAME.test(n)) return { error: 'name' };
    if (RUDE.test(n)) return { error: 'rude' };
    if (this.one("select 1 from players where key=? and role<>'player'", k)) return { error: 'reserved' };
    let gid = 0, open = 1;
    if (b.code) { const g = this.lookup(b.code, ip); if (g.error) return g; gid = g.id; open = g.open; }
    let p = this.one('select id,gid from players where key=?', pupilKey(gid, n));
    if (!p && !gid) { // came through the general link, already plays in a group
      const all = this.sql.exec("select id,gid from players where role='player' and lower(name)=? limit 2", k).toArray();
      if (all.length > 1) return { error: 'which' };
      p = all[0];
    }
    if (p) return b.confirm ? this.enter(p.id) : { exists: true };
    if (!open) return { error: 'closed' };
    if (this.busy('new ' + ip, 200, 60 * MINUTE) || this.one('select count(*) n from players').n >= 5000) return { error: 'busy' };
    const id = await this.add(n, '', 'player', b.state, gid);
    return id ? this.enter(id) : { exists: true };
  },
  // Opening a group's link on a device that already plays puts an ungrouped pupil in that group
  async attach(b, ip, req) {
    const me = await this.who(req); if (!me || me.role !== 'player' || me.gid) return { ok: true };
    const g = this.lookup(b.code, ip); if (g.error) return g; if (!g.open) return { error: 'closed' };
    if (this.one('select 1 from players where key=?', pupilKey(g.id, me.name))) return { error: 'taken' };
    this.sql.exec('update players set gid=?,key=? where id=?', g.id, pupilKey(g.id, me.name), me.id); return { ok: true, group: g.name };
  },
  // First change whenever they like, then once in seven days (the owner can set another gap)
  async myname(b, ip, req) {
    const me = await this.who(req), n = tidy(b.name), now = Date.now(); if (!me) return { error: 'session' };
    if (me.role !== 'player') return { error: 'forbidden' };
    if (n === me.name) return { ok: true, name: n };
    const gap = numbers(this.live().game).rename * DAY; if (me.named && now < me.named + gap) return { error: 'wait', until: me.named + gap };
    if (!NAME.test(n)) return { error: 'name' };
    if (RUDE.test(n)) return { error: 'rude' };
    if (this.one("select 1 from players where key=? and role<>'player'", n.toLowerCase())) return { error: 'reserved' };
    if (this.one('select 1 from players where key=? and id<>?', pupilKey(me.gid, n), me.id)) return { error: 'taken' };
    this.sql.exec('update players set name=?,key=?,named=? where id=?', n, pupilKey(me.gid, n), now, me.id); return { ok: true, name: n, until: gap ? now + gap : 0 };
  },
  // A pupil the owner chose becomes a manager: needs the code the owner hands over in person
  async accept(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    const o = me.role === 'player' && offerOf(me); if (!o) return { error: 'offer' };
    if (!goodPass(b.pass) || b.pass.length < 8) return { error: 'pass8' };
    if (!same(await sha(plainCode(b.code)), o.h)) {
      const q = offerOf(this.one('select offer from players where id=?', me.id)), n = q ? q.n + 1 : 5; // five wrong codes end the offer
      this.sql.exec('update players set offer=? where id=?', n >= 5 ? '' : JSON.stringify({ ...q, n }), me.id);
      return { error: n >= 5 ? 'offer' : 'offercode' };
    }
    const salt = random(16), hash = await derive(b.pass, salt), k = me.name.toLowerCase(), now = this.one('select offer,role from players where id=?', me.id);
    if (!now || now.role !== 'player' || (offerOf(now) || {}).h !== o.h) return { error: 'offer' };
    if (this.one('select 1 from players where key=? and id<>?', k, me.id)) return { error: 'taken' };
    this.sql.exec("update players set role='admin',gid=0,perms='',offer='',key=?,salt=?,hash=?,fails=0,until=0 where id=?", k, salt, hash, me.id);
    this.sql.exec('delete from sessions where pid=? and hash<>?', me.id, me.session); // any other device that wrote this name is signed out
    this.sql.exec('update sessions set exp=? where hash=?', Date.now() + 14 * DAY, me.session);
    return { ok: true, role: 'admin', name: me.name };
  },
  // Only staff can free a shared device for the next pupil
  async release(b, ip, req) {
    const x = await API.login.call(this, { name: b.name, pass: b.pass, check: true }); if (x.error) return x;
    const me = await this.who(req); if (me && me.role === 'player') this.sql.exec('delete from sessions where hash=?', me.session); return { ok: true };
  },
  async login(b) {
    const p = this.one('select * from players where key=?', tidy(b.name).toLowerCase()), now = Date.now();
    if (p && p.until > now) return { error: 'locked' };
    const h = await derive(String(b.pass || '').slice(0, 72), p ? p.salt : 'none');
    if (p && p.hash && same(h, p.hash)) {
      if (p.role === 'player') return { error: 'nostaff' };
      if (!allowed(p, 'enter')) return { error: 'suspended' };
      if (b.check) return { ok: true };
      return this.enter(p.id);
    }
    if (p) this.sql.exec('update players set until=case when fails>=9 then ? else 0 end, fails=case when fails>=9 then 0 else fails+1 end where id=?', now + 2 * MINUTE, p.id);
    return { error: 'login' };
  },
  async logout(b, ip, req) { const me = await this.who(req); if (me) this.sql.exec('delete from sessions where hash=?', me.session); return { ok: true }; },
  async save(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    if ((b.epoch | 0) !== me.epoch) return { ok: true, adj: me.adj, epoch: me.epoch, state: clean(JSON.parse(me.state), me.role === 'owner'), rev: this.live().rev }; // progress was reset: the device takes the new state
    const own = me.role === 'owner', s = merge(clean(JSON.parse(me.state), own), b.state, b.log, this.live().game, own);
    this.sql.exec('update players set state=?,points=max(points,?),seen=? where id=?', JSON.stringify(s), points(s) + me.adj, Date.now(), me.id);
    return { ok: true, adj: me.adj, epoch: me.epoch, state: s, name: me.name, rev: this.live().rev };
  },
  // Greeting data for whoever is signed in
  async hello(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    this.sql.exec('update players set seen=? where id=?', Date.now(), me.id);
    const gap = numbers(this.live().game).rename * DAY, o = { ok: true, name: me.name, role: me.role, adj: me.adj, epoch: me.epoch, staff: allowed(me, 'enter'), rev: this.live().rev, state: clean(JSON.parse(me.state), me.role === 'owner'), until: me.named && me.named + gap > Date.now() ? me.named + gap : 0, offer: me.role === 'player' && !!offerOf(me) };
    if (me.role === 'owner') { o.players = this.one("select count(*) n from players where role='player'").n; o.notes = this.one("select count(*) n from notes where status='new'").n; }
    return o;
  },
  // Public: nickname and points only. all=true is everyone, otherwise the pupil's own group
  async board(b, ip, req) {
    const me = await this.who(req); if (this.live().game.on && this.live().game.on.board === false && !(me && me.role !== 'player')) return { error: 'off' };
    const g = me && !b.all && this.one('select id,name from groups where id=?', me.gid);
    return { ok: true, group: g ? g.name : '', mine: !!me && me.gid > 0, rows: this.sql.exec("select id,name,points from players where role='player' and hidden=0 and (?=0 or gid=?) order by points desc,name limit 200", g ? 1 : 0, g ? g.id : 0).toArray().map(r => ({ name: r.name, points: r.points, me: !!me && me.id === r.id })) };
  },
  // Works once per invitation from the owner: creates a manager
  async invite(b, ip) {
    if (this.busy('invite ' + ip, 20, 10 * MINUTE)) return { error: 'locked' };
    const n = tidy(b.name), h = await sha(String(b.code || '')), live = () => this.one('select 1 from invites where hash=? and exp>?', h, Date.now());
    if (!live()) return { error: 'invite' };
    if (!NAME.test(n)) return { error: 'name' };
    if (!goodPass(b.pass) || b.pass.length < 8) return { error: 'pass8' };
    if (this.one('select 1 from players where key=?', n.toLowerCase())) return { error: 'taken' };
    const id = await this.add(n, b.pass, 'admin', null);
    if (!id) return { error: 'taken' };
    if (!live()) { this.sql.exec('delete from players where id=?', id); return { error: 'invite' }; }
    this.sql.exec('delete from invites where hash=?', h);
    return this.enter(id);
  },
  // Works once, with the one-time code: creates the owner
  async setup(b, ip) {
    if (this.busy('setup ' + ip, 10, 10 * MINUTE)) return { error: 'locked' };
    const n = tidy(b.name), used = () => this.one('select 1 from meta where k=?', 'used ' + OWNER_CODE);
    if (!same(await sha(String(b.code || '')), OWNER_CODE) || used()) return { error: 'code' };
    if (!NAME.test(n)) return { error: 'name' };
    if (!goodPass(b.pass) || b.pass.length < 8) return { error: 'pass8' };
    const old = this.one('select id,role from players where key=?', n.toLowerCase());
    if (old && old.role !== 'owner') return { error: 'taken' };
    let id = old && old.id;
    if (id) await this.setPass(id, b.pass); else id = await this.add(n, b.pass, 'owner', null);
    if (!id || used()) return { error: 'taken' };
    this.sql.exec("update players set role='admin' where role='owner' and id<>?", id);
    this.sql.exec('insert into meta values(?,?)', 'used ' + OWNER_CODE, String(Date.now()));
    return this.enter(id);
  }
};

// A manager handles the pupils of the manager's own groups; the owner handles everyone except the owner
const target = (g, b, me) => {
  const p = g.one('select p.id,p.role,p.gid,q.pid from players p left join groups q on q.id=p.gid where p.id=?', b.id | 0);
  return p && p.role !== 'owner' && (me.role === 'owner' || p.role === 'player' && (p.pid === me.id || allowed(me, 'all'))) ? p : null;
};
const groupOf = (g, id, me) => { const x = g.one('select * from groups where id=?', id | 0); return x && (me.role === 'owner' || x.pid === me.id || allowed(me, 'all')) ? x : null; };
const NO = { error: 'forbidden' }, OK = { ok: true };
const NEEDS = { hide: 'edit', rename: 'edit', move: 'move', remove: 'remove', points: 'points', group_new: 'groups', group_name: 'groups', group_open: 'groups', group_remove: 'groups' };
const ADMIN = {
  // Changing the game itself belongs to the owner alone. No permission opens this to a manager
  async game(b, me) {
    if (me.role !== 'owner') return NO; if (b.rev !== this.live().rev) return { error: 'stale' };
    const g = checkGame(b.game); if (g.bad) return { error: 'game', at: g.bad };
    return this.publish(g, (text1(b.label, 80) || 'עריכה'));
  },
  async game_log(b, me) {
    if (me.role !== 'owner') return NO; const now = this.live();
    return { ok: true, rev: now.rev, rows: [now, ...this.sql.exec("select v from meta where k like 'game#%' order by k desc").toArray().map(x => JSON.parse(x.v))].map(x => ({ rev: x.rev, at: x.at, label: x.label })) };
  },
  async game_back(b, me) { // to an earlier version, or with to=-1 to the built-in game
    if (me.role !== 'owner') return NO; if (b.rev !== this.live().rev) return { error: 'stale' };
    if (b.to === -1) return this.publish({}, 'חזרה למשחק המקורי');
    const x = Number.isInteger(b.to) && b.to >= 0 && this.one('select v from meta where k=?', 'game#' + String(b.to).padStart(6, '0')); if (!x) return NO;
    const v = JSON.parse(x.v); return this.publish(v.game, `חזרה לגרסה ${v.rev}`);
  },
  async list(b, me) {
    const own = me.role === 'owner', wide = own || allowed(me, 'all') ? 1 : 0;
    return {
      ok: true, me: me.name, role: me.role, can: switches(me),
      // a group's code goes only to the person who runs it and to the owner
      groups: this.sql.exec("select g.id,g.name,g.open,g.pid,g.code,p.name manager,(select count(*) from players x where x.gid=g.id and x.role='player') n from groups g left join players p on p.id=g.pid where ? or g.pid=? order by g.id", wide, me.id).toArray()
        .map(g => ({ id: g.id, name: g.name, open: g.open, n: g.n, manager: g.manager || '', pid: g.pid, mine: g.pid === me.id, code: own || g.pid === me.id && (allowed(me, 'groups') || allowed(me, 'code')) ? g.code : '' })),
      rows: this.sql.exec("select id,name,role,hidden,points,state,created,seen,gid,perms,hash<>'' pw,offer from players where ? or (role='player' and (? or gid in (select id from groups where pid=?))) order by role<>'owner',role<>'admin',points desc,name", own ? 1 : 0, wide, me.id).toArray()
        .map(({ perms, offer, ...r }) => ({ ...r, offer: own && !!offerOf({ offer }), state: clean(JSON.parse(r.state)), ...(own && r.role === 'admin' ? { can: switches({ role: 'admin', perms }) } : {}) })),
      notes: this.sql.exec('select id,name,kind,text,status,reply,created from notes where ? or pid=? order by id desc limit 200', own ? 1 : 0, me.id).toArray()
    };
  },
  async role(b, me) {
    const p = target(this, b, me); if (me.role !== 'owner' || !p) return NO;
    if (!!b.admin === (p.role === 'admin')) return OK;
    const q = this.one('select name,hash from players where id=?', p.id), key = b.admin ? q.name.toLowerCase() : pupilKey(0, q.name);
    if (b.admin && !q.hash) return { error: 'nopass' }; // pupils have no password: they need an invitation
    if (this.one('select 1 from players where key=? and id<>?', key, p.id)) return { error: 'taken' };
    if (!b.admin) this.handOver(p.id);
    this.sql.exec("update players set role=?,gid=0,perms='',offer='',key=? where id=?", b.admin ? 'admin' : 'player', key, p.id); return OK;
  },
  async perm(b, me) {
    const p = target(this, b, me); if (me.role !== 'owner' || !p || p.role !== 'admin' || !Object.hasOwn(PERMS, b.perm)) return NO;
    const until = Number(b.until) || 0, now = Date.now(); if (until && (until <= now || until > now + 730 * DAY)) return { error: 'until' };
    let j; try { j = JSON.parse(this.one('select perms from players where id=?', p.id).perms || '{}'); } catch { j = {}; }
    j[b.perm] = { on: !!b.on, until }; this.sql.exec('update players set perms=? where id=?', JSON.stringify(j), p.id); return OK;
  },
  async group_give(b, me) { // the previous manager knows the old code, so it is replaced
    const g = groupOf(this, b.id, me), q = this.one("select id from players where id=? and role<>'player'", b.pid | 0);
    if (me.role !== 'owner' || !g || !q) return NO; if (g.pid !== q.id) this.sql.exec('update groups set pid=?,code=? where id=?', q.id, this.newCode(), g.id); return OK;
  },
  async points(b, me) {
    const p = target(this, b, me), n = Number(b.add); if (!p || p.role !== 'player') return NO; if (!Number.isInteger(n) || n < 1 || n > 1000) return { error: 'points' };
    this.sql.exec('update players set adj=adj+?,points=points+? where id=?', n, n, p.id); return OK; // points are only ever added
  },
  async offer(b, me) { // shown once to the owner; b.off takes the offer back
    const p = target(this, b, me); if (me.role !== 'owner' || !p || p.role !== 'player') return NO;
    if (b.off) { this.sql.exec("update players set offer='' where id=?", p.id); return OK; }
    const c = makeCode(); this.sql.exec('update players set offer=? where id=?', JSON.stringify({ h: await sha(c), exp: Date.now() + 7 * DAY, n: 0 }), p.id);
    return { ok: true, code: c };
  },
  async invite(b, me) {
    if (me.role !== 'owner') return NO;
    const c = random(16); this.sql.exec('delete from invites where exp<?', Date.now());
    this.sql.exec('insert into invites values(?,?)', await sha(c), Date.now() + 7 * DAY); return { ok: true, code: c };
  },
  async hide(b, me) { const p = target(this, b, me); if (!p) return NO; this.sql.exec('update players set hidden=? where id=?', b.hidden ? 1 : 0, p.id); return OK; },
  async rename(b, me) {
    const p = target(this, b, me), n = tidy(b.name); if (!p) return NO; if (!NAME.test(n)) return { error: 'name' };
    const key = p.role === 'player' ? pupilKey(p.gid, n) : n.toLowerCase();
    if (this.one('select 1 from players where key=? and id<>?', key, p.id)) return { error: 'taken' };
    this.sql.exec('update players set name=?,key=? where id=?', n, key, p.id); return OK;
  },
  async pass(b, me) { const p = target(this, b, me); if (me.role !== 'owner' || !p || p.role !== 'admin') return NO; if (!goodPass(b.pass)) return { error: 'pass' }; await this.setPass(p.id, b.pass); return OK; },
  async move(b, me) { // one pupil or many; all of them move, or none
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(x => x | 0))].slice(0, 500), g = groupOf(this, b.gid, me);
    if (!g || !ids.length || ids.some(id => { const p = target(this, { id }, me); return !p || p.role !== 'player'; })) return NO;
    const names = ids.map(id => ({ id, name: this.one('select name from players where id=?', id).name })), keys = names.map(x => pupilKey(g.id, x.name));
    const clash = names.find((x, i) => keys.indexOf(keys[i]) !== i || this.one('select 1 from players where key=? and id<>?', keys[i], x.id));
    if (clash) return { error: 'clash', name: clash.name };
    names.forEach((x, i) => this.sql.exec('update players set gid=?,key=? where id=?', g.id, keys[i], x.id)); return OK;
  },
  async remove(b, me) { const p = target(this, b, me); if (!p) return NO; if (p.role === 'admin') this.handOver(p.id); this.sql.exec('delete from sessions where pid=?', p.id); this.sql.exec('delete from players where id=?', p.id); return OK; },
  async group_new(b, me) {
    const n = groupName(b.name); if (!n) return { error: 'group' };
    if (this.one('select count(*) n from groups where pid=?', me.id).n >= 40) return { error: 'busy' };
    this.sql.exec('insert into groups(name,pid,code,created) values(?,?,?,?)', n, me.id, this.newCode(), Date.now()); return OK;
  },
  async group_name(b, me) { const g = groupOf(this, b.id, me), n = groupName(b.name); if (!g) return NO; if (!n) return { error: 'group' }; this.sql.exec('update groups set name=? where id=?', n, g.id); return OK; },
  async group_code(b, me) { // a chosen code needs the owner's permission; a random one comes with running groups
    const g = groupOf(this, b.id, me); if (!g || !allowed(me, b.code === undefined ? 'groups' : 'code')) return NO;
    let c = b.code === undefined ? this.newCode() : plainCode(b.code); if (c.length < 3 || c.length > 12) return { error: 'mycode' };
    if (this.one('select 1 from groups where code=? and id<>?', c, g.id)) return { error: 'usedcode' };
    this.sql.exec('update groups set code=? where id=?', c, g.id); return OK;
  },
  async group_open(b, me) { const g = groupOf(this, b.id, me); if (!g) return NO; this.sql.exec('update groups set open=? where id=?', b.open ? 1 : 0, g.id); return OK; },
  async group_remove(b, me) { const g = groupOf(this, b.id, me); if (!g) return NO; if (this.one('select 1 from players where gid=?', g.id)) return { error: 'full' }; this.sql.exec('delete from groups where id=?', g.id); return OK; },
  // Managers write, only the owner reads everything and answers
  async note(b, me) {
    const t = typeof b.text === 'string' ? b.text.trim() : ''; if (me.role !== 'admin') return NO;
    if (!t || t.length > 1500 || !['bug', 'idea', 'ask'].includes(b.kind)) return { error: 'note' };
    if (this.busy('note ' + me.id, 20, 60 * MINUTE)) return { error: 'busy' };
    this.sql.exec('insert into notes(pid,name,kind,text,created) values(?,?,?,?,?)', me.id, me.name, b.kind, t, Date.now()); return OK;
  },
  async answer(b, me) {
    if (me.role !== 'owner') return NO; const t = typeof b.reply === 'string' ? b.reply.trim().slice(0, 1500) : '';
    this.sql.exec('update notes set status=?,reply=case when ?=\'\' then reply else ? end where id=?', b.done ? 'done' : 'new', t, t, b.id | 0); return OK;
  }
};

export default {
  fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.GARDEN.get(env.GARDEN.idFromName('class')).fetch(req);
  }
};
