/* ============================================================
   SUNNY SERVE — realtime match server (WebSocket relay)
   Rooms with 4-letter codes + quick-match queue.
   Relays tiny game messages between the two players of a match.
   ============================================================ */
const http = require('http');
const { WebSocketServer } = require('ws');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Sunny Serve match server: OK');
});
const wss = new WebSocketServer({ server });

const rooms = new Map();   // code -> waiting host ws
let quickQueue = null;     // one waiting quick-match player

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0];
  return rooms.has(c) ? genCode() : c;
}
function send(ws, o) {
  if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
}
function pair(host, guest) {
  host.partner = guest; guest.partner = host;
  send(host,  { t: 'matched', role: 'host'  });
  send(guest, { t: 'matched', role: 'guest' });
}
function leaveEverything(ws) {
  if (quickQueue === ws) quickQueue = null;
  if (ws.roomCode && rooms.get(ws.roomCode) === ws) rooms.delete(ws.roomCode);
  ws.roomCode = null;
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }

    if (m.t === 'create') {
      leaveEverything(ws);
      const code = genCode();
      rooms.set(code, ws);
      ws.roomCode = code;
      send(ws, { t: 'room', code });
    }
    else if (m.t === 'join') {
      const code = String(m.code || '').toUpperCase();
      const host = rooms.get(code);
      if (!host || host.readyState !== 1) { send(ws, { t: 'err', msg: 'ROOM NOT FOUND — CHECK CODE' }); return; }
      if (host === ws) { send(ws, { t: 'err', msg: 'THAT IS YOUR OWN ROOM' }); return; }
      rooms.delete(code);
      host.roomCode = null;
      pair(host, ws);
    }
    else if (m.t === 'quick') {
      leaveEverything(ws);
      if (quickQueue && quickQueue.readyState === 1 && quickQueue !== ws) {
        const host = quickQueue; quickQueue = null;
        pair(host, ws);
      } else {
        quickQueue = ws;
        send(ws, { t: 'queued' });
      }
    }
    else if (m.t === 'relay') {
      send(ws.partner, { t: 'relay', d: m.d });
    }
    else if (m.t === 'cancel') {
      leaveEverything(ws);
      send(ws, { t: 'cancelled' });
    }
  });

  ws.on('close', () => {
    leaveEverything(ws);
    if (ws.partner) {
      send(ws.partner, { t: 'partner_left' });
      ws.partner.partner = null;
      ws.partner = null;
    }
  });
});

// heartbeat: drop dead sockets so queues never jam
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) { leaveEverything(ws); return ws.terminate(); }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) {}
  });
}, 30000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sunny Serve match server listening on', PORT));
