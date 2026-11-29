// Run:  node server.js   (no npm install needed)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, rooms = Object.create(null);
const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS || 'https://vinaykumar888.github.io').split(',').map(s => s.trim()).filter(Boolean));
const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => { let c; do { c = Array.from({length: 8}, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms[c]); return c; };
const newToken = () => crypto.randomBytes(32).toString('hex');
const validCode = code => typeof code === 'string' && /^[A-HJ-NP-Z2-9]{8}$/.test(code);
const validToken = (expected, supplied) => typeof supplied === 'string' && supplied.length === expected.length &&
  crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied));
const cleanName = name => (typeof name === 'string' ? name : 'Player')
  .replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 14) || 'Player';
const out = (res, o, s = 200) => { res.writeHead(s, {'Content-Type': 'application/json'}); res.end(JSON.stringify(o)); };
const emit = (r, to, m) => (to === '*' ? Object.keys(r.c).filter(k => k !== 'h') : [to])
  .forEach(k => r.c[k] && r.c[k].write('data: ' + JSON.stringify(m) + '\n\n'));
const getMember = (r, id, token) => {
  if (!r || typeof id !== 'string') return null;
  const member = r.members[id];
  return member && validToken(member.token, token) ? member : null;
};
const announceGuest = (r, id) => {
  const member = r.members[id];
  if (id !== 'h' && member && member.connected && !member.announced && r.c.h) {
    member.announced = true;
    emit(r, 'h', {t: 'join', from: id, name: member.name});
  }
};
const validAction = (a, x) => {
  if (a === 'draw') return x === 'stock' || x === 'disc';
  if (a === 'drop') return x === null;
  return (a === 'disc' || a === 'dec') && Number.isSafeInteger(x);
};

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
    const rc = u.searchParams.get('code'), id = u.searchParams.get('id');
    const r = validCode(rc) ? rooms[rc] : null;
    const member = getMember(r, id, u.searchParams.get('token'));
    if (!member) { res.writeHead(401); return res.end(); }
    if (member.disconnectTimer) clearTimeout(member.disconnectTimer);
    member.disconnectTimer = null;
    member.connected = true;
    res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive'});
    res.write(':ok\n\n'); r.c[id] = res;
    if (id === 'h') Object.keys(r.members).forEach(guestId => announceGuest(r, guestId));
    else announceGuest(r, id);
    const ka = setInterval(() => res.write(':\n\n'), 20000);
    res.on('close', () => {
      clearInterval(ka);
      if (r.c[id] !== res) return;
      delete r.c[id];
      if (id === 'h') {
        emit(r, '*', {t: 'closed'});
        delete rooms[rc];
        Object.values(r.members).forEach(m => { if (m.disconnectTimer) clearTimeout(m.disconnectTimer); });
      } else if (rooms[rc] === r && r.members[id] === member) {
        member.connected = false;
        member.announced = false;
        emit(r, 'h', {t: 'leave', from: id});
        member.disconnectTimer = setTimeout(() => {
          if (!member.connected && r.members[id] === member) delete r.members[id];
        }, 60000);
        if (typeof member.disconnectTimer.unref === 'function') member.disconnectTimer.unref();
      }
    });
    return;
  }
  if (req.method === 'POST') {
    let b = '', size = 0, tooLarge = false;
    req.on('data', d => {
      if (tooLarge) return;
      size += d.length;
      if (size > 16384) {
        tooLarge = true;
        res.writeHead(413); res.end();
        return;
      }
      b += d;
    });
    req.on('end', () => {
      if (tooLarge) return;
      let j;
      try { j = JSON.parse(b || '{}'); } catch (e) { return out(res, {err: 'Invalid JSON body.'}, 400); }
      if (!j || typeof j !== 'object' || Array.isArray(j)) return out(res, {err: 'Invalid request body.'}, 400);
      if (u.pathname === '/create') {
        if (!Number.isSafeInteger(j.players) || j.players < 2 || j.players > 6) {
          return out(res, {err: 'Choose between 2 and 6 players.'}, 400);
        }
        const code = newCode(), token = newToken();
        rooms[code] = {
          c: Object.create(null),
          maxPlayers: j.players,
          started: false,
          members: Object.assign(Object.create(null), {
            h: {token, name: 'Host', connected: false, announced: false, disconnectTimer: null}
          })
        };
        return out(res, {code, token});
      }
      if (u.pathname === '/join') {
        if (!validCode(j.code)) return out(res, {err: 'Invalid room code.'}, 400);
        const r = rooms[j.code];
        if (!r) return out(res, {err: 'Room not found. Check the code.'}, 404);
        if (r.started) return out(res, {err: 'That game has already started.'}, 409);
        if (Object.keys(r.members).length >= r.maxPlayers) return out(res, {err: 'That room is full.'}, 409);
        const id = 'g' + crypto.randomBytes(8).toString('hex'), token = newToken();
        const member = {token, name: cleanName(j.name), connected: false, announced: false, disconnectTimer: null};
        r.members[id] = member;
        member.disconnectTimer = setTimeout(() => {
          if (!member.connected && r.members[id] === member) delete r.members[id];
        }, 60000);
        if (typeof member.disconnectTimer.unref === 'function') member.disconnectTimer.unref();
        return out(res, {id, token, maxPlayers: r.maxPlayers, joined: Object.keys(r.members).length});
      }
      if (u.pathname === '/start') {
        if (!validCode(j.code)) return out(res, {err: 'Invalid room code.'}, 400);
        const r = rooms[j.code];
        if (!r) return out(res, {err: 'Room not found. Check the code.'}, 404);
        if (!getMember(r, 'h', j.token)) return out(res, {err: 'Unauthorized.'}, 401);
        if (r.started) return out(res, {err: 'Game has already started.'}, 409);
        const members = Object.values(r.members);
        if (members.length !== r.maxPlayers || members.some(m => !m.connected)) {
          return out(res, {err: 'Wait for every player to join.'}, 409);
        }
        r.started = true;
        return out(res, {ok: 1});
      }
      if (u.pathname !== '/send') return out(res, {err: 'Bad request.'}, 400);
      if (!validCode(j.code)) return out(res, {err: 'Invalid room code.'}, 400);
      const r = rooms[j.code];
      if (!r) return out(res, {err: 'Room not found. Check the code.'}, 404);
      const member = getMember(r, j.id, j.token);
      if (!member) return out(res, {err: 'Unauthorized.'}, 401);
      if (!j.msg || typeof j.msg !== 'object' || Array.isArray(j.msg) || typeof j.to !== 'string') {
        return out(res, {err: 'Invalid message.'}, 400);
      }
      if (j.id === 'h') {
        if (!['view', 'note', 'lobby'].includes(j.msg.t) || j.to === 'h' || !r.members[j.to]) {
          return out(res, {err: 'Forbidden message.'}, 403);
        }
      } else if (j.to !== 'h' || j.msg.t !== 'act' || !validAction(j.msg.a, j.msg.x)) {
        return out(res, {err: 'Forbidden message.'}, 403);
      }
      const msg = Object.assign({}, j.msg, {from: j.id});
      emit(r, j.to, msg);
      return out(res, {ok: 1});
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
