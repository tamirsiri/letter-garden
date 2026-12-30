// Letter garden server: private player list, public leaderboard, admin actions.
import { DurableObject } from 'cloudflare:workers';

// SHA-256 of the one-time code that creates the owner. The code itself is never stored here.
// To replace a lost owner password, put the hash of a new random code here.
const OWNER_CODE = '8629e95fd7f4582c40dce7074b235a1df346bb96234d21ae5f0e3e4331b7c7b1';
const WORDS = new Set('tree eat wall home eyes park hot sky rain kite cloud sunny old coat cold warm boots dress pool spring summer autumn winter weather game play climb stand football basketball we come funny father children beautiful'.split(' '));
const NAME = /^[A-Za-z0-9א-ת _-]{2,16}$/;
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0/O, 1/I/L
const makeCode = () => { let c = ''; while (c.length < 6) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) c += ABC[x % 31]; } return c; };
const plainCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const groupName = s => { const n = tidy(s); return n.length >= 1 && n.length <= 30 && !/[<>&"\\]/.test(n) ? n : ''; };
// What the owner can switch on or off for each manager, for good or until a date.
// perms holds {name: {on, until}}; after `until` passes, the switch flips back by itself.
const PERMS = { enter: 1, groups: 1, pass: 1, edit: 1, move: 1, remove: 1, points: 0, all: 0 };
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
      create table if not exists meta(k text primary key, v text not null);
      create table if not exists groups(id integer primary key autoincrement, name text not null, pid integer not null, code text not null unique, open integer not null default 1, created integer not null);
      create table if not exists invites(hash text primary key, exp integer not null);
      create table if not exists notes(id integer primary key autoincrement, pid integer not null, name text not null, kind text not null, text text not null, status text not null default 'new', reply text not null default '', created integer not null);`);
    const has = this.sql.exec('pragma table_info(players)').toArray().map(c => c.name);
    for (const [c, t] of [['gid', 'integer not null default 0'], ['perms', "text not null default ''"], ['adj', 'integer not null default 0'], ['epoch', 'integer not null default 0']])
      if (!has.includes(c)) this.sql.exec(`alter table players add column ${c} ${t}`);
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
    return { ok: true, token: t, name: p.name, role: p.role, state: clean(JSON.parse(p.state)), adj: p.adj, epoch: p.epoch };
  }
  async add(name, pass, role, state, gid = 0) {
    const salt = random(16), hash = await derive(pass, salt), now = Date.now(), s = clean(state);
    try { return this.one('insert into players(name,key,salt,hash,role,state,points,created,seen,gid) values(?,?,?,?,?,?,?,?,?,?) returning id', name, name.toLowerCase(), salt, hash, role, JSON.stringify(s), points(s), now, now, gid).id; }
    catch (e) { return 0; }
  }
  async setPass(id, pass, keep = '') {
    const salt = random(16), hash = await derive(pass, salt);
    this.sql.exec('update players set salt=?,hash=?,fails=0,until=0 where id=?', salt, hash, id);
    this.sql.exec('delete from sessions where pid=? and hash<>?', id, keep);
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
    if (text.length > 20000) return json({ error: 'data' });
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
  async register(b, ip) {
    const n = tidy(b.name);
    if (!NAME.test(n)) return { error: 'name' };
    if (!goodPass(b.pass)) return { error: 'pass' };
    const r = this.rate.get('code ' + ip);
    if (r && r.end > Date.now() && r.n >= 40) return { error: 'locked' };
    const g = this.one('select id,open from groups where code=?', plainCode(b.code));
    if (!g) { this.busy('code ' + ip, 40, 10 * MINUTE); return { error: 'code' }; }
    if (!g.open) return { error: 'closed' };
    if (this.one('select 1 from players where key=?', n.toLowerCase())) return { error: 'taken' };
    if (this.busy('new ' + ip, 60, 60 * MINUTE) || this.one('select count(*) n from players').n >= 2000) return { error: 'busy' };
    const id = await this.add(n, b.pass, 'player', b.state, g.id);
    return id ? this.enter(id) : { error: 'taken' };
  },
  async login(b) {
    const p = this.one('select * from players where key=?', tidy(b.name).toLowerCase()), now = Date.now();
    if (p && p.until > now) return { error: 'locked' };
    const h = await derive(String(b.pass || '').slice(0, 72), p ? p.salt : 'none');
    if (p && same(h, p.hash)) {
      if (b.staff && p.role === 'player') return { error: 'nostaff' };
      if (b.staff && !allowed(p, 'enter')) return { error: 'suspended' };
      return this.enter(p.id);
    }
    if (p) this.sql.exec('update players set until=case when fails>=9 then ? else 0 end, fails=case when fails>=9 then 0 else fails+1 end where id=?', now + 2 * MINUTE, p.id);
    return { error: 'login' };
  },
  async logout(b, ip, req) { const me = await this.who(req); if (me) this.sql.exec('delete from sessions where hash=?', me.session); return { ok: true }; },
  async save(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    if ((b.epoch | 0) !== me.epoch) return { ok: true, adj: me.adj, epoch: me.epoch, state: clean(JSON.parse(me.state)) }; // progress was reset: the device takes the new state
    const s = merge(clean(JSON.parse(me.state)), b.state);
    this.sql.exec('update players set state=?,points=?,seen=? where id=?', JSON.stringify(s), Math.max(0, points(s) + me.adj), Date.now(), me.id);
    return { ok: true, adj: me.adj, epoch: me.epoch };
  },
  // Greeting data for whoever is signed in
  async hello(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    this.sql.exec('update players set seen=? where id=?', Date.now(), me.id);
    const o = { ok: true, name: me.name, role: me.role, adj: me.adj, epoch: me.epoch, staff: allowed(me, 'enter') };
    if (me.role === 'owner') { o.players = this.one("select count(*) n from players where role='player'").n; o.notes = this.one("select count(*) n from notes where status='new'").n; }
    return o;
  },
  // Public: nickname and points only. all=true is everyone, otherwise the pupil's own group
  async board(b, ip, req) {
    const me = await this.who(req), g = me && !b.all && this.one('select id,name from groups where id=?', me.gid);
    return { ok: true, group: g ? g.name : '', mine: !!me && me.gid > 0, rows: this.sql.exec("select id,name,points from players where role='player' and hidden=0 and (?=0 or gid=?) order by points desc,name limit 200", g ? 1 : 0, g ? g.id : 0).toArray().map(r => ({ name: r.name, points: r.points, me: !!me && me.id === r.id })) };
  },
  async delete(b, ip, req) {
    const me = await this.who(req); if (!me) return { error: 'session' };
    if (me.role !== 'player') return { error: 'forbidden' };
    if (this.busy('del ' + me.id, 8, 10 * MINUTE)) return { error: 'locked' };
    if (!same(await derive(String(b.pass || '').slice(0, 72), me.salt), me.hash)) return { error: 'login' };
    this.sql.exec('delete from sessions where pid=?', me.id); this.sql.exec('delete from players where id=?', me.id);
    return { ok: true };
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
const NEEDS = { hide: 'edit', rename: 'edit', pass: 'pass', move: 'move', remove: 'remove', points: 'points', reset: 'points', group_new: 'groups', group_name: 'groups', group_code: 'groups', group_open: 'groups', group_remove: 'groups' };
const ADMIN = {
  async list(b, me) {
    const own = me.role === 'owner', wide = own || allowed(me, 'all') ? 1 : 0;
    return {
      ok: true, me: me.name, role: me.role, can: switches(me),
      // a group's code goes only to the person who runs it and to the owner
      groups: this.sql.exec("select g.id,g.name,g.open,g.pid,g.code,p.name manager,(select count(*) from players x where x.gid=g.id and x.role='player') n from groups g left join players p on p.id=g.pid where ? or g.pid=? order by g.id", wide, me.id).toArray()
        .map(g => ({ id: g.id, name: g.name, open: g.open, n: g.n, manager: g.manager || '', pid: g.pid, mine: g.pid === me.id, code: own || g.pid === me.id && allowed(me, 'groups') ? g.code : '' })),
      rows: this.sql.exec("select id,name,role,hidden,points,state,created,seen,gid,perms from players where ? or (role='player' and (? or gid in (select id from groups where pid=?))) order by role<>'owner',role<>'admin',points desc,name", own ? 1 : 0, wide, me.id).toArray()
        .map(({ perms, ...r }) => ({ ...r, state: clean(JSON.parse(r.state)), ...(own && r.role === 'admin' ? { can: switches({ role: 'admin', perms }) } : {}) })),
      notes: this.sql.exec('select id,name,kind,text,status,reply,created from notes where ? or pid=? order by id desc limit 200', own ? 1 : 0, me.id).toArray()
    };
  },
  async role(b, me) {
    const p = target(this, b, me); if (me.role !== 'owner' || !p) return NO;
    if (!!b.admin === (p.role === 'admin')) return OK;
    if (!b.admin) this.handOver(p.id);
    this.sql.exec("update players set role=?,gid=0,perms='' where id=?", b.admin ? 'admin' : 'player', p.id); return OK;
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
    const p = target(this, b, me), n = Number(b.points); if (!p || p.role !== 'player') return NO; if (!Number.isInteger(n) || n < 0 || n > 9999) return { error: 'points' };
    const s = clean(JSON.parse(this.one('select state from players where id=?', p.id).state)); this.sql.exec('update players set adj=?,points=? where id=?', n - points(s), n, p.id); return OK;
  },
  async reset(b, me) {
    const p = target(this, b, me); if (!p || p.role !== 'player') return NO;
    this.sql.exec("update players set state='{}',adj=0,points=0,epoch=epoch+1 where id=?", p.id); return OK;
  },
  async invite(b, me) {
    if (me.role !== 'owner') return NO;
    const c = random(16); this.sql.exec('delete from invites where exp<?', Date.now());
    this.sql.exec('insert into invites values(?,?)', await sha(c), Date.now() + 7 * DAY); return { ok: true, code: c };
  },
  async hide(b, me) { const p = target(this, b, me); if (!p) return NO; this.sql.exec('update players set hidden=? where id=?', b.hidden ? 1 : 0, p.id); return OK; },
  async rename(b, me) {
    const p = target(this, b, me), n = tidy(b.name); if (!p) return NO; if (!NAME.test(n)) return { error: 'name' };
    if (this.one('select 1 from players where key=? and id<>?', n.toLowerCase(), p.id)) return { error: 'taken' };
    this.sql.exec('update players set name=?,key=? where id=?', n, n.toLowerCase(), p.id); return OK;
  },
  async pass(b, me) { const p = target(this, b, me); if (!p) return NO; if (!goodPass(b.pass)) return { error: 'pass' }; await this.setPass(p.id, b.pass); return OK; },
  async move(b, me) { // one pupil or many; all of them move, or none
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(x => x | 0))].slice(0, 500), g = groupOf(this, b.gid, me);
    if (!g || !ids.length || ids.some(id => { const p = target(this, { id }, me); return !p || p.role !== 'player'; })) return NO;
    for (const id of ids) this.sql.exec('update players set gid=? where id=?', g.id, id); return OK;
  },
  async remove(b, me) { const p = target(this, b, me); if (!p) return NO; if (p.role === 'admin') this.handOver(p.id); this.sql.exec('delete from sessions where pid=?', p.id); this.sql.exec('delete from players where id=?', p.id); return OK; },
  async group_new(b, me) {
    const n = groupName(b.name); if (!n) return { error: 'group' };
    if (this.one('select count(*) n from groups where pid=?', me.id).n >= 40) return { error: 'busy' };
    this.sql.exec('insert into groups(name,pid,code,created) values(?,?,?,?)', n, me.id, this.newCode(), Date.now()); return OK;
  },
  async group_name(b, me) { const g = groupOf(this, b.id, me), n = groupName(b.name); if (!g) return NO; if (!n) return { error: 'group' }; this.sql.exec('update groups set name=? where id=?', n, g.id); return OK; },
  async group_code(b, me) { const g = groupOf(this, b.id, me); if (!g) return NO; this.sql.exec('update groups set code=? where id=?', this.newCode(), g.id); return OK; },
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
