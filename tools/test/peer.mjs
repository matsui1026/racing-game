// 検査用の仲介サーバー(PeerServer と同じ約束ごと)。外部に出ずに、端末どうしの接続を試すためのもの
import http from 'http'; import crypto from 'crypto';
export function peerServer({ expire = 1500 } = {}) {
  const U = new Map(), log = [], srv = http.createServer((q, r) => r.end('ok'));
  const enc = s => { const b = Buffer.from(s), n = b.length, h = n < 126 ? Buffer.from([0x81, n]) : Buffer.from([0x81, 126, n >> 8, n & 255]); return Buffer.concat([h, b]); };
  srv.on('upgrade', (q, k) => {
    const u = new URL(q.url, 'http://x'), id = u.searchParams.get('id'), tok = u.searchParams.get('token');
    k.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const tx = m => k.writable && k.write(enc(JSON.stringify(m))), old = U.get(id); if (old && old.tok !== tok && old.k.writable) { tx({ type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }); return k.end(); }
    U.set(id, { k, tok, tx }); tx({ type: 'OPEN' }); let b = Buffer.alloc(0);
    k.on('data', d => { b = Buffer.concat([b, d]); for (;;) { if (b.length < 6) return; const op = b[0] & 15; let n = b[1] & 127, o = 2; if (n === 126) { n = b.readUInt16BE(2); o = 4; } else if (n === 127) { n = Number(b.readBigUInt64BE(2)); o = 10; } if (b.length < o + 4 + n) return; const m = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= m[i & 3]; b = b.subarray(o + 4 + n); if (op === 8) { k.end(); return; } if (op !== 1) continue; const j = JSON.parse(p.toString()); if (j.type === 'HEARTBEAT') continue; log.push(j.type); const D = U.get(j.dst); if (D?.k.writable) D.tx({ type: j.type, src: id, dst: j.dst, payload: j.payload }); else if (j.type === 'OFFER') setTimeout(() => tx({ type: 'EXPIRE', src: j.dst, dst: id }), expire); } });
    const bye = () => { if (U.get(id)?.k === k) U.delete(id); }; k.on('close', bye); k.on('error', bye);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: `ws://127.0.0.1:${srv.address().port}/peerjs`, U, log, cut: () => { for (const v of U.values()) v.k.destroy(); }, close: () => { for (const v of U.values()) v.k.destroy(); srv.close(); } })));
}
