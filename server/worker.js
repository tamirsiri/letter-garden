// Letter garden server: private player list, public leaderboard, admin actions.
import { DurableObject } from 'cloudflare:workers';

// SHA-256 of the one-time code that creates the owner. The code itself is never stored here.
// To replace a lost owner password, put the hash of a new random code here.
const OWNER_CODE = '8629e95fd7f4582c40dce7074b235a1df346bb96234d21ae5f0e3e4331b7c7b1';
const WORDS = new Set('tree eat wall home eyes park hot sky rain kite cloud sunny old coat cold warm boots dress pool spring summer autumn winter weather game play climb stand football basketball we come funny father children beautiful'.split(' '));
const NAME = /^[A-Za-z0-9א-ת _-]{2,16}$/;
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
const clean = s => {
  const r = { w: {}, ch: {}, hat: 0 };
  if (!s || typeof s !== 'object') return r;
  for (const k of WORDS) { const x = s.w && Object.hasOwn(s.w, k) && s.w[k]; if (Array.isArray(x)) r.w[k] = [clamp(x[0], 1, 3), clamp(x[1], 0, 4)]; }
  for (let i = 0; i < 6; i++) if (s.ch && s.ch[i]) r.ch[i] = 1;
  if (Number.isInteger(s.hat) && r.ch[s.hat - 1]) r.hat = s.hat;
  return r;
};
const merge = (old, now) => { // two devices never erase each other's progress
  const r = clean(now);
  for (const k in old.w) r.w[k] = r.w[k] ? [Math.max(old.w[k][0], r.w[k][0]), Math.max(old.w[k][1], r.w[k][1])] : old.w[k];
  Object.assign(r.ch, old.ch);
  return r;
};
const points = s => Object.values(s.w).reduce((a, x) => a + x[1], 0) + Object.keys(s.ch).length * 3;

export class Garden extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.rate = new Map();
    this.sql.exec(`create table if not exists players(id integer primary key autoincrement, name text not null, key text not null unique, salt text not null, hash text not null,
        role text not null default 'player', hidden integer not null default 0, points integer not null default 0, state text not null default '{}',
        created integer not null, seen integer not null, fails integer not null default 0, until integer not null default 0);
      create table if not exists sessions(hash text primary key, pid integer not null, exp integer not null);
      create table if not exists meta(k text primary key, v text not null);`);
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
    this.sql.exec('insert into sessions values(?,?,?)', await sha(t), id, now + 180 * DAY);
    this.sql.exec('update players set fails=0,until=0,seen=? where id=?', now, id);
    const p = this.one('select name,role,state from players where id=?', id);
    return { ok: true, token: t, name: p.name, role: p.role, state: clean(JSON.parse(p.state)) };
  }
  async add(name, pass, role, state) {
    const salt = random(16), hash = await derive(pass, salt), now = Date.now(), s = clean(state);
    try { return this.one('insert into players(name,key,salt,hash,role,state,points,created,seen) values(?,?,?,?,?,?,?,?,?) returning id', name, name.toLowerCase(), salt, hash, role, JSON.stringify(s), points(s), now, now).id; }
    catch (e) { return 0; }
  }
  async setPass(id, pass, keep = '') {
    const salt = random(16), hash = await derive(pass, salt);
    this.sql.exec('update players set salt=?,hash=?,fails=0,until=0 where id=?', salt, hash, id);
    this.sql.exec('delete from sessions where pid=? and hash<>?', id, keep);
  }
  closed() { return !!this.one("select 1 from meta where k='closed'"); }

  async fetch(req) {
    const path = new URL(req.url).pathname.replace(/^\/api\//, ''), ip = req.headers.get('cf-connecting-ip') || '-';
    if (req.method !== 'POST') return new Response('Not found', { status: 404 });
    if (this.busy('all ' + ip, 900, MINUTE)) return json({ error: 'busy' });
    const text = await req.text();
    if (text.length > 20000) return json({ error: 'data' });
    let b; try { b = JSON.parse(text); } catch { return json({ error: 'data' }); }
    if (!b || typeof b !== 'object') return json({ error: 'data' });
    const f = Object.hasOwn(API, path) && API[path];
    if (f) return json(await f.call(this, b, ip, req));
    const a = path.startsWith('admin/') && Object.hasOwn(ADMIN, path.slice(6)) && ADMIN[path.slice(6)];
    if (!a) return new Response('Not found', { status: 404 });
    const me = await this.who(req);
    if (!me || me.role === 'player') return json({ error: 'forbidden' });
    return json(await a.call(this, b, me));
  }
}

const API = {
  async register(b, ip) {
    const n = tidy(b.name);
    if (this.closed()) return { error: 'closed' };
    if (!NAME.test(n)) return { error: 'name' };
    if (!goodPass(b.pass)) return { error: 'pass' };
    if (this.one('select 1 from players where key=?', n.toLowerCase())) return { error: 'taken' };
    if (this.busy('new ' + ip, 60, 60 * MINUTE) || this.one('select count(*) n from players').n >= 2000) return { error: 'busy' };
    const id = await this.add(n, b.pass, 'player', b.state);
    return id ? this.enter(id) : { error: 'taken' };
  },
  async login(b) {
    const p = this.one('select * from players where key=?', tidy(b.name).toLowerCase()), now = Date.now();
    if (p && p.until > now) return { error: 'locked' };
    const h = await derive(String(b.pass || '').slice(0, 72), p ? p.salt : 'none');
    if (p && same(h, p.hash)) return this.enter(p.id);
    if (p) this.sql.exec('update players set until=case when fails>=9 then ? else 0 end, fails=case when fails>=9 then 0 else fails+1 end where id=?', now + 2 * MINUTE, p.id);
    return { error: 'login' };
  },
  async logout(b, ip, req) { const me = await this.who(req); if (me) this.sql.exec('delete from sessions where hash=?', me.session); return { ok: true }; },
  async save(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    const s = merge(clean(JSON.parse(me.state)), b.state);
    this.sql.exec('update players set state=?,points=?,seen=? where id=?', JSON.stringify(s), points(s), Date.now(), me.id);
    return { ok: true };
  },
  // Public: nickname and points only
  async board(b, ip, req) {
    const me = await this.who(req);
    return { ok: true, rows: this.sql.exec("select id,name,points from players where role='player' and hidden=0 order by points desc,name limit 200").toArray().map(r => ({ name: r.name, points: r.points, me: !!me && me.id === r.id })) };
  },
  async delete(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    if (me.role === 'owner') return { error: 'forbidden' };
    if (this.busy('del ' + me.id, 8, 10 * MINUTE)) return { error: 'locked' };
    if (!same(await derive(String(b.pass || '').slice(0, 72), me.salt), me.hash)) return { error: 'login' };
    this.sql.exec('delete from sessions where pid=?', me.id); this.sql.exec('delete from players where id=?', me.id);
    return { ok: true };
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

const target = (g, b, me) => { // admins handle pupils; only the owner handles admins; nobody handles the owner
  const p = g.one('select id,role from players where id=?', b.id | 0);
  return p && p.role !== 'owner' && (p.role === 'player' || me.role === 'owner') ? p : null;
};
const ADMIN = {
  async list(b, me) {
    return { ok: true, me: me.name, role: me.role, closed: this.closed(), rows: this.sql.exec('select id,name,role,hidden,points,state,created,seen from players order by role<>\'owner\',role<>\'admin\',points desc,name').toArray().map(r => ({ ...r, state: clean(JSON.parse(r.state)) })) };
  },
  async role(b, me) { const p = target(this, b, me); if (me.role !== 'owner' || !p) return { error: 'forbidden' }; this.sql.exec('update players set role=? where id=?', b.admin ? 'admin' : 'player', p.id); return { ok: true }; },
  async hide(b, me) { const p = target(this, b, me); if (!p) return { error: 'forbidden' }; this.sql.exec('update players set hidden=? where id=?', b.hidden ? 1 : 0, p.id); return { ok: true }; },
  async rename(b, me) {
    const p = target(this, b, me), n = tidy(b.name); if (!p) return { error: 'forbidden' }; if (!NAME.test(n)) return { error: 'name' };
    if (this.one('select 1 from players where key=? and id<>?', n.toLowerCase(), p.id)) return { error: 'taken' };
    this.sql.exec('update players set name=?,key=? where id=?', n, n.toLowerCase(), p.id); return { ok: true };
  },
  async pass(b, me) { const p = target(this, b, me); if (!p) return { error: 'forbidden' }; if (!goodPass(b.pass)) return { error: 'pass' }; await this.setPass(p.id, b.pass); return { ok: true }; },
  async remove(b, me) { const p = target(this, b, me); if (!p) return { error: 'forbidden' }; this.sql.exec('delete from sessions where pid=?', p.id); this.sql.exec('delete from players where id=?', p.id); return { ok: true }; },
  async signup(b) { if (b.open) this.sql.exec("delete from meta where k='closed'"); else this.sql.exec("insert or replace into meta values('closed','1')"); return { ok: true }; }
};

export default {
  fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.GARDEN.get(env.GARDEN.idFromName('class')).fetch(req);
  }
};
