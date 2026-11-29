// Run:  node server.js   (no npm install needed)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const PORT = process.env.PORT || 3000, rooms = Object.create(null);
const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS || 'https://vinaykumar888.github.io').split(',').map(s => s.trim()).filter(Boolean));
const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { let c; do { c = Array.from({length: 5}, () => A[Math.random() * A.length | 0]).join(''); } while (rooms[c]); return c; };
const out = (res, o, s = 200) => { res.writeHead(s, {'Content-Type': 'application/json'}); res.end(JSON.stringify(o)); };
const emit = (r, to, m) => (to === '*' ? Object.keys(r.c).filter(k => k !== 'h') : [to])
  .forEach(k => r.c[k] && r.c[k].write('data: ' + JSON.stringify(m) + '\n\n'));

http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type'});
    return res.end();
  }
  const u = new URL(req.url, 'http://x');
  if (req.method === 'GET' && u.pathname === '/healthz') { res.writeHead(204); return res.end(); }
  if (req.method === 'GET' && u.pathname === '/events') {
    const rc = u.searchParams.get('code'), id = u.searchParams.get('id'), r = rooms[rc];
    if (!r) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
    res.write(':ok\n\n'); r.c[id] = res;
    const ka = setInterval(() => res.write(':\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ka); delete r.c[id];
      if (id === 'h') { emit(r, '*', {t: 'closed'}); delete rooms[rc]; }
      else emit(r, 'h', {t: 'leave', from: id});
    });
    return;
  }
  if (req.method === 'POST') {
    let b = ''; req.on('data', d => b += d);
    req.on('end', () => {
      let j = {}; try { j = JSON.parse(b || '{}'); } catch (e) {}
      if (u.pathname === '/create') { const c = newCode(); rooms[c] = {c: {}}; return out(res, {code: c}); }
      const r = rooms[j.code];
      if (!r) return out(res, {err: 'Room not found. Check the code.'}, 404);
      if (u.pathname === '/join') { emit(r, 'h', {t: 'join', from: j.id, name: String(j.name || 'Player').slice(0, 14)}); return out(res, {ok: 1}); }
      if (u.pathname === '/send') { j.msg.from = j.id; emit(r, j.to, j.msg); return out(res, {ok: 1}); }
      out(res, {err: 'bad request'}, 400);
    });
    return;
  }
  fs.readFile(path.join(__dirname, 'rummy.html'), (e, d) => {
    if (e) { res.writeHead(500); return res.end('rummy.html must be in the same folder as server.js'); }
    res.writeHead(200, {'Content-Type': 'text/html'}); res.end(d);
  });
}).listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log(`Rummy server running.\n  You (host): http://localhost:${PORT}\n  Friends on the same Wi-Fi: ${ips.map(a => `http://${a}:${PORT}`).join('  ')}`);
});
