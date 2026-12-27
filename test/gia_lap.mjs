// Máy chủ giả lập Supabase để thử trên máy, không đụng dữ liệu thật.
// Cần PGlite: đặt biến PGLITE trỏ tới node_modules/@electric-sql/pglite/dist/index.js. Chạy: node test/gia_lap.mjs 8791
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { PGlite } = await import(pathToFileURL(process.env.PGLITE).href);
export const makeDb = async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  const sql = ['01_ba_me', '02_sheet', '03_nhom_lop'].map(f => readFileSync(path.join(root, `supabase/${f}.sql`), 'utf8')).join('\n');
  await db.exec(sql); await db.exec(sql); // chạy hai lần để chắc là chạy lại được
  const user = async () => { const id = randomUUID(); await db.query('insert into auth.users values ($1)', [id]); return id; };
  const as = (uid, q, p = []) => db.transaction(async tx => { await tx.query("select set_config('app.uid', $1, true)", [uid ?? '']); await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`); return (await tx.query(q, p)).rows; });
  const rpc = async (uid, fn, args = {}) => { const k = Object.keys(args); const r = await as(uid, `select public.${fn}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, k.map(n => args[n])); return r[0]?.r === '' ? null : r[0]?.r; };
  return { db, user, as, rpc };
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { db, user, rpc } = await makeDb(), port = +process.argv[2] || 8791, me = `http://localhost:${port}`;
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  createServer(async (q, s) => {
    const u = new URL(q.url, me), out = (c, o) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o ?? null)); };
    let body = ''; for await (const c of q) body += c;
    const tok = (q.headers.authorization ?? '').replace('Bearer ', '');
    try {
      if (u.pathname === '/auth/v1/signup') { const id = await user(); return out(200, { access_token: id, refresh_token: id, expires_in: 3600, user: { id } }); }
      if (u.pathname === '/auth/v1/token') { const id = JSON.parse(body).refresh_token; return out(200, { access_token: id, refresh_token: id, expires_in: 3600, user: { id } }); }
      if (u.pathname === '/sql') return out(200, (await db.query(body)).rows);
      if (u.pathname.startsWith('/rest/v1/rpc/')) return out(200, await rpc(tok, u.pathname.slice(13).replace(/\W/g, ''), JSON.parse(body)));
      const f = path.join(root, 'app', u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
      if (!f.startsWith(path.join(root, 'app')) || !existsSync(f)) return out(404);
      let d = readFileSync(f); if (/\.(js|html)$/.test(f)) d = d.toString().replaceAll('https://trhucutenrmzaziikgpp.supabase.co', 'http://' + q.headers.host);
      s.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'text/plain', 'cache-control': 'no-store' }); s.end(d);
    } catch (e) { out(400, { message: e.message }); }
  }).listen(port, '127.0.0.1', () => console.log('san sang', me));
}
