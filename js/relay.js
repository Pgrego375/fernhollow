// The long way round. Some networks will not let two players talk to each other directly, so the
// same messages can travel through a public message broker (MQTT over a secure web socket) instead.
// No account is needed. What is sent is scrambled with a key made from the lobby code.
const Relay = (() => {
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/'];
  const TEST = () => { const u = new URLSearchParams(location.search).get('relay'); return u && ['localhost', '127.0.0.1'].includes(location.hostname) ? u.split(',') : null; };
  const rid = () => Math.random().toString(36).slice(2, 12), enc = new TextEncoder(), dec = new TextDecoder();
  const PART = 12000, SILENCE = 30000;

  // ---------- just enough MQTT ----------
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function packet(type, head, body = []) {
    let n = head.length + body.length; const len = []; do { len.push((n % 128) | (n > 127 ? 128 : 0)); n = n / 128 | 0; } while (n);
    const out = new Uint8Array(1 + len.length + head.length + body.length); out[0] = type; out.set(len, 1); out.set(head, 1 + len.length); out.set(body, 1 + len.length + head.length); return out;
  }
  function broker(url, topics, onMessage, onState) {      // one connection to one broker
    let ws, buf = new Uint8Array(0), beat = null, up = false, ended = false, last = 0;
    const b = { url, get up() { return up; },
      publish: (topic, data) => { if (up && ws.readyState === 1) ws.send(packet(0x30, str(topic), data)); },
      end: () => { ended = true; up = false; clearInterval(beat); removeEventListener('visibilitychange', wake); try { ws.send(new Uint8Array([0xe0, 0])); ws.close(); } catch { } } };
    const ping = () => { try { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); } catch { } };
    const restart = () => { const old = ws, was = up; up = false; clearInterval(beat); old.onopen = old.onmessage = old.onclose = null; try { old.close(); } catch { } if (ended) return; if (was) onState(b); open(); };
    const wake = () => { if (document.hidden || ended || !up) return; const asked = Date.now(); ping(); setTimeout(() => { if (!ended && up && last < asked) restart(); }, 4000); };      // back on screen: is the line still there?
    addEventListener('visibilitychange', wake);
    const open = () => {
      try { ws = new WebSocket(url, 'mqtt'); } catch { return; }
      ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0);
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 45], str('fh' + rid())));
      ws.onmessage = e => {
        last = Date.now();
        const more = new Uint8Array(e.data), all = new Uint8Array(buf.length + more.length); all.set(buf); all.set(more, buf.length); buf = all;
        for (;;) {
          let n = 0, mul = 1, i = 1; for (; ; i++) { if (i >= buf.length) return; n += (buf[i] & 127) * mul; mul *= 128; if (!(buf[i] & 128)) break; }
          const start = i + 1; if (buf.length < start + n) return;
          const type = buf[0] >> 4, body = buf.subarray(start, start + n); buf = buf.slice(start + n);
          if (type === 2) { if (body[1]) return ws.close(); ws.send(packet(0x82, [0, 1], topics.flatMap(t => [...str(t), 0]))); }
          else if (type === 9) { up = true; clearInterval(beat); last = Date.now(); beat = setInterval(() => { if (Date.now() - last > 50000) restart(); else ping(); }, 15000); onState(b); }
          else if (type === 3) { const l = body[0] << 8 | body[1]; onMessage(dec.decode(body.subarray(2, 2 + l)), body.slice(2 + l), b); }
        }
      };
      ws.onclose = () => { const was = up; up = false; clearInterval(beat); if (ended) return; if (was) onState(b); setTimeout(() => { if (!ended) open(); }, 3000); };
      ws.onerror = () => { };
    };
    open(); return b;
  }

  // ---------- scrambling ----------
  async function secrets(code) {
    const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
    const room = [...(await hash('room|' + code))].slice(0, 12).map(v => v.toString(16).padStart(2, '0')).join('');
    const key = await crypto.subtle.importKey('raw', await hash('key|' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return {
      base: 'fernhollow/1/' + room,
      seal: async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o)))), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out; },
      unseal: async d => { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12)))); } catch { return null; } }
    };
  }

  // ---------- a line between two players, shaped like a PeerJS connection ----------
  // Messages are numbered. If one goes missing the line is dropped, since the farm would no longer match.
  function line(put, onClose) {
    const on = {}, c = { open: true, relay: true };
    let box = [], timer = null, sent = 0, got = 0, parts = '', heard = Date.now();
    const flush = () => { timer = null; if (!box.length) return; put({ k: 'd', n: ++sent, m: box }); box = []; };
    const push = piece => { box.push(piece); if (box.reduce((n, p) => n + p[1].length, 0) > PART) flush(); else timer ||= setTimeout(flush, 80); };
    c.on = (e, f) => { (on[e] ||= []).push(f); };
    c.send = text => { if (!c.open) return; for (let i = 0; i < text.length; i += PART) push([i + PART < text.length ? 1 : 0, text.slice(i, i + PART)]); };
    c.close = (quiet) => { if (!c.open) return; flush(); if (!quiet) put({ k: 'bye' }); c.open = false; clearInterval(pulse); clearTimeout(timer); onClose?.(); (on.close || []).forEach(f => f()); };
    c.hear = m => {
      if (!c.open) return; heard = Date.now();
      if (m.k === 'bye') return c.close(true);
      if (m.k !== 'd') return;
      if (m.n !== got + 1) { if (m.n > got) c.close(); return; }
      got = m.n; for (const [more, text] of m.m) { parts += text; if (!more) { const whole = parts; parts = ''; (on.data || []).forEach(f => f(whole)); } }
    };
    const pulse = setInterval(() => { if (Date.now() - heard > SILENCE) c.close(); else put({ k: 'ping' }); }, 4000);
    return c;
  }
  const inOrder = () => { let q = Promise.resolve(); return f => { q = q.then(f).catch(() => { }); }; };      // scrambling takes a moment; keep the order

  // The host listens on every broker at once, so a friend only needs one of them.
  function host(code, onConnection, onState) {
    const lines = new Map(); let brokers = [], dead = false;
    const h = { get up() { return brokers.some(b => b.up); }, get count() { return `${brokers.filter(b => b.up).length} of ${(TEST() || BROKERS).length}`; }, close: () => { dead = true; for (const c of [...lines.values()]) c.close(); setTimeout(() => brokers.forEach(b => b.end()), 250); } };
    secrets(code).then(s => {
      if (dead) return; const say = inOrder(), hear = inOrder();
      const post = (b, to, o) => say(async () => b.publish(`${s.base}/g/${to}`, await s.seal(o)));
      brokers = (TEST() || BROKERS).map(url => broker(url, [s.base + '/h'], (topic, data, b) => hear(async () => {
        const m = await s.unseal(data); if (!m || !m.from || dead) return;
        if (m.k === 'knock') return post(b, m.from, { k: 'here' });
        let c = lines.get(m.from);
        if (!c && m.k === 'go') { c = line(o => post(b, m.from, o), () => lines.delete(m.from)); lines.set(m.from, c); onConnection(c); return; }
        if (c) c.hear(m); else if (m.k === 'd' || m.k === 'ping') post(b, m.from, { k: 'bye' });
      }), () => onState?.()));
    });
    return h;
  }
  // A guest knocks on every broker and takes the first one where the host answers.
  function join(code, onLine) {
    const me = rid(); let brokers = [], c = null, knock = null, dead = false; const reached = new Set();
    const j = { get reached() { return reached.size > 0; }, get count() { return `${reached.size} of ${(TEST() || BROKERS).length}`; }, stop: () => { dead = true; clearInterval(knock); c?.close(); setTimeout(() => brokers.forEach(b => b.end()), 250); } };
    secrets(code).then(s => {
      if (dead) return; const say = inOrder(), hear = inOrder();
      const post = (b, o) => say(async () => b.publish(s.base + '/h', await s.seal({ ...o, from: me })));
      let chosen = null;
      brokers = (TEST() || BROKERS).map(url => broker(url, [`${s.base}/g/${me}`], (topic, data, b) => hear(async () => {
        const m = await s.unseal(data); if (!m || dead) return;
        if (m.k === 'here' && !chosen) {
          chosen = b; clearInterval(knock); brokers.forEach(o => o !== b && o.end());
          c = line(o => post(b, o)); post(b, { k: 'go' }); onLine(c);
        } else if (b === chosen) c.hear(m);
      }), b => { if (b.up) { reached.add(b.url); if (!chosen) post(b, { k: 'knock' }); } else if (b === chosen) c.close(true); }));
      knock = setInterval(() => brokers.forEach(b => post(b, { k: 'knock' })), 2000);
    });
    return j;
  }
  return { host, join };
})();
