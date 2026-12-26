/* Adventures between the questions, for «Великі Перегони»: every vehicle has
 * two of its own, plus weather, seasons, passers-by and the finish parties.
 * Loaded after index.html's own script and drawn with its helpers. Nothing
 * here can be failed: an idle player gets through every one of them. */
'use strict';

const RIDES = {
  car: ['loop', 'jump'], moto: ['jump', 'loop'], drone: ['rings', 'post'], truck: ['smash', 'jump'],
  firetruck: ['spray', 'jump'], tractor: ['smash', 'spray'], helicopter: ['spray', 'rings'], bus: ['stop', 'jump'],
  train: ['stop', 'tunnel'], scooter: ['jump', 'ducks'], police: ['ducks', 'tunnel'], van: ['post', 'jump'],
  plane: ['rings', 'smash'], rocket: ['smash', 'rings'],
};
const RIDE_SAY = {
  jump: 'Стрибай на батуті!', loop: 'Тримайся, друже!', smash: 'Повний вперед!', stop: 'Забери пасажирів!', post: 'Розвези посилки!',
  rings: 'Збирай зірочки!', ducks: 'Порахуймо разом!', tunnel: 'Вперед до пригод!',
};
const stageKey = () => STAGES[game.stage].key;
const flying = () => STAGES[game.stage].fly;
const bodyY = () => (flying() ? player.y : groundY - 46 + player.y);
const NOSE = { car: 60, moto: 45, truck: 95, firetruck: 95, tractor: 60, bus: 100, train: 80, scooter: 30, police: 65, van: 75 };
const nose = () => player.x + (NOSE[stageKey()] || 45);

const Ride = {
  /* the first adventure of a race is the vehicle's own; the next time round they swap */
  kind(nth) {
    const own = RIDES[stageKey()], lap = Math.floor(level / STAGES.length);
    return own[(nth + lap) % 2];
  },
  say(kind) {
    if (kind === 'jump' && flying()) return 'Збирай зірочки!';
    if (kind === 'spray') return stageKey() === 'tractor' ? 'Полий квіти!' : 'Погаси вогонь!';
    return RIDE_SAY[kind];
  },
  /* how fast the world goes by while it lasts; 0 is a stop */
  speed() { return run && run.v !== undefined ? run.v : 1; },
  /* the vehicle does not listen to taps while it is carried along */
  locked() { return !!run && !!run.lock; },

  start(kind) {
    const x = worldW + 120;
    run = { kind, x, end: x, t: 0, v: 1, lock: false, list: [] };
    const every = (n, gap, make) => { for (let i = 0; i < n; i++) run.list.push(Object.assign({ x: x + i * gap, done: 0, i }, make ? make(i) : {})); run.end = x + (n - 1) * gap; };
    if (kind === 'loop') run.a = 0;
    if (kind === 'smash') every(4, 250, (i) => ({ y: 0, prize: '🎁🧸⚽🍎🎈🍌'.match(/./gu)[(i + level) % 6] }));
    if (kind === 'spray') every(4, 235, () => ({ p: 0 }));
    if (kind === 'post') every(4, 240, (i) => ({ k: i + level }));
    if (kind === 'rings') every(6, 190, (i) => ({ y: groundY - 185 - Math.sin(i * 1.15) * 85 }));
    if (kind === 'stop') every(3 + (level % 3), run.gap = Math.min(62, (worldW - nose() - 62) / (2 + (level % 3))), (i) => ({ pic: '🐰🐻🐱🐶🦊🐼🐸'.match(/./gu)[(i + level) % 7] }));
    if (kind === 'ducks') run.n = 4 + (level % 3);
    if (kind === 'tunnel') {
      run.len = 1250; run.end = x + run.len;
      for (let i = 0; i < 7; i++) items.push({ x: x + 200 + i * 140, y: groundY - 54, coin: true, r: 22, wob: i });
    }
  },

  update(dt, v) {
    run.t += dt;
    run.x -= v * dt; run.end -= v * dt;
    for (const o of run.list) o.x -= v * dt;
    this[run.kind](dt, v);
    if (run && run.t > 22) this.finish();              // whatever happens, the race goes on
  },
  finish() {
    if (flying()) player.vy = 0;
    run = null;
    floats.push({ x: player.x + 40, y: bodyY() - 60, text: '⭐', age: 1.1, maxAge: 1.1 });
    SFX.combo();
    game.collected++;
    game.idleT = 0;
    starDone();
  },
  count(n, x, y) {
    floats.push({ x, y, text: String(n), age: 0.9, maxAge: 0.9 });
    SFX.collect();
    Voice.say([n + '!'], { force: true });
  },
  /* a tap during an adventure helps it along */
  tap() {
    if (!run) return false;
    if (run.kind === 'spray') {
      const o = run.list.find((q) => !q.done && q.x > player.x + 40 && q.x < worldW - 30);
      if (o) { o.p += 0.3; SFX.splash(); }
      return false;
    }
    if (!run.lock) return false;
    spawnSparkles(player.x, groundY - 120, 6); SFX.giggle();
    return true;
  },

  /* ---- loop the loop ---- */
  loop(dt) {
    const R = this.R;
    if (run.x > player.x) { if (run.x < player.x + 260 && player.onGround === false && player.vy < 0) player.vy = 0; return; }
    if (run.a < Math.PI * 2) {
      if (!run.lock) { run.lock = true; run.v = 0; run.x = player.x; player.y = 0; player.vy = 0; player.onGround = true; SFX.whoosh(); }
      const was = Math.floor(run.a / (Math.PI / 4));
      run.a += dt * (3.6 + 1.6 * Math.cos(run.a));      // slower at the top, like a real one
      if (Math.floor(run.a / (Math.PI / 4)) > was) { SFX.collect(); spawnSparkles(run.x + Math.sin(run.a) * R * 0.75, groundY - R + Math.cos(run.a) * R * 0.75, 5); }
      if (run.a >= Math.PI * 2) { run.lock = false; run.v = 1; game.turboT = Math.max(game.turboT, 0.8); SFX.turbo(); Voice.say(['Вжух!'], { force: true }); }
      return;
    }
    if (run.x < player.x - 190) this.finish();
  },
  R: 138,
  /* where the vehicle is while it rides round the inside of the ring */
  loopPose() { return run && run.kind === 'loop' && run.lock ? { x: run.x + this.R * Math.sin(run.a), y: groundY - this.R + this.R * Math.cos(run.a), turn: -run.a } : null; },

  /* ---- walls of boxes, bales of hay, balloons, space stones ---- */
  smash(dt) {
    for (const o of run.list) {
      if (flying()) o.y += ((o.x < player.x + 330 ? player.y : groundY - 170 + (o.i % 2) * 60) - o.y) * Math.min(1, dt * 5);
      if (o.done) { o.done += dt; continue; }
      if (o.x < nose() + 20) {
        o.done = 0.01;
        const y = flying() ? o.y : groundY - 50;
        spawnPuff(o.x, y, { tractor: '#e9c46a', plane: '#ff8fab', rocket: '#adb5bd' }[stageKey()] || '#c98f4e', 16);
        spawnSparkles(o.x, y, 10);
        SFX.boing();
        if (o.i === 0) Voice.say(['Бум!'], { force: true });
      }
    }
    if (run.end < player.x - 120) this.finish();
  },

  /* ---- fires to put out, flowers to water ---- */
  spray(dt) {
    const o = run.list.find((q) => !q.done);
    run.aim = null;
    if (o && o.x < Math.min(player.x + 380, worldW - 24) && o.x > player.x) {
      run.v = 0.55;
      run.aim = o;
      o.p += dt * 0.75;
      if (o.p >= 1 || o.x < nose() + 40) { o.p = 1; o.done = 1; run.aim = null; this.count(o.i + 1, o.x, groundY - 130); spawnSparkles(o.x, groundY - 70, 14); }
    } else run.v = 1;
    if (!o && run.end < player.x - 60) this.finish();
  },

  /* ---- a bus stop: the animals hop in one by one ---- */
  stop(dt) {
    const first = run.x - nose() - (worldW < 560 ? 34 : 70);
    if (first > 0) { run.v = Math.max(0.22, Math.min(1, first / 220)); return; }
    run.v = 0;
    if (!run.at) { run.at = run.t; SFX.beep(); }
    for (const o of run.list) if (o.done) o.done += dt;
    const next = run.list.find((o) => !o.done), since = run.t - run.at - 0.5;
    if (next && since > next.i * 0.85) { next.done = 0.01; next.x0 = next.x; this.count(next.i + 1, next.x, groundY - 110); }
    if (!next && run.list.every((o) => o.done > 0.9)) { SFX.horn(); this.finish(); }
  },

  /* ---- parcels for the houses ---- */
  post(dt) {
    for (const o of run.list) {
      if (o.done) { const was = o.done; o.done += dt; if (was < 0.55 && o.done >= 0.55) { this.count(o.i + 1, o.x, groundY - 150); spawnSparkles(o.x, groundY - 50, 8); } } else if (o.x < player.x + 190) { o.done = 0.01; SFX.whoosh(); }
    }
    run.v = 0.75;
    if (run.end < player.x + 20) this.finish();
  },

  /* ---- flying through the rings: the vehicle follows them by itself ---- */
  rings(dt) {
    const near = run.x < player.x + 200;
    if (near) {
      run.lock = true;
      const at = (player.x - run.x) / 190, i = Math.max(0, Math.min(5, at)), to = groundY - 185 - Math.sin(i * 1.15) * 85;
      player.vy = 0;
      player.tilt = Math.max(-0.3, Math.min(0.3, (to - player.y) * 0.01));
      player.y += (to - player.y) * Math.min(1, dt * 9);
    }
    for (const o of run.list) if (!o.done && o.x < player.x) { o.done = 1; SFX.collect(); spawnSparkles(o.x, o.y, 12); } else if (o.done) o.done += dt;
    if (run.end < player.x - 50) this.finish();
  },

  /* ---- a duck family crosses the road ---- */
  ducks() {
    const gap = run.x - nose() - 110;
    if (gap > 0) { run.v = Math.max(0.2, Math.min(1, gap / 220)); return; }
    run.v = 0;
    if (!run.at) { run.at = run.t; run.seen = 0; SFX.beep(); }
    const t = run.t - run.at;
    while (run.seen < run.n && this.duckAt(run.seen, t) > 0.45) { run.seen++; this.count(run.seen, run.x + 20, groundY - 70); }
    if (this.duckAt(run.n - 1, t) > 1) { run.v = 1; SFX.horn(); Voice.say(['Дорога вільна!', 'Поїхали!'].filter((k) => VOICE_TAKES[k]).slice(0, 1), { force: true }); this.finish(); }
  },
  duckAt: (i, t) => (t - 0.3 - i * 0.8) / 2,

  /* ---- a tunnel with lamps and stars ---- */
  tunnel() {
    if (!run.horn && run.x < player.x) { run.horn = 1; honk(); }
    if (run.end < player.x - 80) this.finish();
  },
};

/* ---------------- drawing the adventures ---------------- */
function drawEmoji(s, x, y, size) {
  ctx.font = size + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
  ctx.fillText(s, x, y);
}
function drawBox(x, y, s) {
  ctx.fillStyle = '#d9a066'; rr(x - s / 2, y - s, s, s, 5); ctx.fill();
  ctx.strokeStyle = '#9c6b3c'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - s * 0.12, y - s, s * 0.24, s);
}
const RIDE_BACK = {
  loop() {
    const R = Ride.R, cy = groundY - R, ring = (from, to, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(run.x, cy, R + 8, from, to); ctx.stroke(); };
    ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(run.x - R - 40, groundY); ctx.lineTo(run.x - R * 0.72, cy - R * 0.7); ctx.moveTo(run.x + R + 40, groundY); ctx.lineTo(run.x + R * 0.72, cy - R * 0.7); ctx.stroke();
    ring(0, Math.PI * 2, '#e63946', 20);
    ctx.setLineDash([22, 22]); ring(0, Math.PI * 2, '#fff', 8); ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      if (a < run.a) continue;
      star(run.x + Math.sin(a) * R * 0.7, cy + Math.cos(a) * R * 0.7, 13); ctx.fillStyle = '#ffd000'; ctx.fill();
    }
  },
  smash() {
    const key = stageKey();
    for (const o of run.list) {
      if (o.x > worldW + 90) continue;
      if (o.done) { if (o.done < 0.9) drawEmoji(o.prize, o.x + o.done * 60, (flying() ? o.y : groundY - 60) - 120 * Math.sin(o.done * 3.2), 46); continue; }
      if (key === 'plane') { drawEmoji('🎈', o.x, o.y, 92); continue; }
      if (key === 'rocket') { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(game.time + o.i); drawEmoji('🪨', 0, 0, 78); ctx.restore(); continue; }
      if (key === 'tractor') { drawHay(o.x + 26, groundY); drawHay(o.x - 26, groundY); drawHay(o.x, groundY - 40); continue; }
      drawBox(o.x - 28, groundY, 52); drawBox(o.x + 28, groundY, 52); drawBox(o.x, groundY - 54, 52);
    }
  },
  spray() {
    const water = stageKey() === 'tractor';
    for (const o of run.list) {
      if (o.x > worldW + 80) continue;
      if (water) {
        const g = o.done ? 1 : o.p, h = 34 + g * 46;
        ctx.strokeStyle = '#43a047'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(o.x, groundY); ctx.lineTo(o.x, groundY - h); ctx.stroke();
        drawEmoji(o.done ? '🌻🌷🌹🌼'.match(/./gu)[o.i] : '🌱', o.x, groundY - h - (o.done ? 12 : 0), o.done ? 72 : 46);
        continue;
      }
      if (stageKey() === 'helicopter') drawEmoji('🚢', o.x, groundY - 22 + Math.sin(game.time * 2 + o.i) * 4, 96); else drawTree(o.x, groundY);
      if (!o.done) for (let i = 0; i < 3; i++) drawEmoji('🔥', o.x + (i - 1) * 26, groundY - 62 - (i % 2) * 26, (54 + Math.sin(game.time * 12 + i) * 5) * (1 - o.p * 0.55));
      else drawEmoji('😊', o.x, groundY - 70, 40);
    }
    const o = run.aim;
    if (!o) return;
    const x0 = flying() ? player.x : nose() - 20, y0 = flying() ? player.y + 26 : groundY - 74, x1 = o.x, y1 = groundY - 66;
    [['#4fc3f7', 15], ['#b3e5fc', 7]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 60, x1, y1); ctx.stroke(); });
    ctx.fillStyle = '#e1f5fe';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x1 + Math.sin(game.time * 23 + i * 2) * 30, y1 + Math.cos(game.time * 19 + i * 3) * 22, 5, 0, 7); ctx.fill(); }
  },
  stop() {
    const x = run.x - (worldW < 560 ? 30 : 50);
    ctx.fillStyle = '#495057'; ctx.fillRect(x - 4, groundY - 128, 8, 128);
    ctx.fillStyle = '#1d6fb8'; rr(x - 30, groundY - 172, 60, 52, 12); ctx.fill(); drawEmoji(stageKey() === 'train' ? '🚂' : '🚌', x, groundY - 145, 34);
    for (const o of run.list) {
      if (!o.done) { drawEmoji(o.pic, o.x, groundY - 32 - (run.gap < 44 && o.i % 2 ? 40 : 0) - Math.abs(Math.sin(game.time * 5 + o.i)) * 9, Math.min(56, run.gap + 26)); continue; }
      const k = Math.min(1, o.done / 0.6);
      if (k < 1) drawEmoji(o.pic, o.x0 + (player.x - o.x0) * k, groundY - 40 - Math.sin(k * Math.PI) * 110 - k * 30, 56 * (1 - k * 0.45));
    }
  },
  post() {
    for (const o of run.list) {
      if (o.x > worldW + 90) continue;
      ctx.save(); ctx.translate(o.x, groundY - 6); ctx.scale(1.35, 1.35); drawHouse(0, 0, o.k, false); ctx.restore();
      if (o.done > 0.55) drawEmoji('❤️', o.x, groundY - 165 - Math.sin(game.time * 5) * 5, 38);
      else drawEmoji('📭', o.x + 44, groundY - 28, 36);
    }
  },
  rings() { for (const o of run.list) if (o.x < worldW + 60) halfRing(o, true); },
  ducks() {
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(run.x - 26, groundY + 4 + i * 15, 96, 8); }
    if (run.at) for (let i = 0; i < run.n; i++) if (Ride.duckAt(i, run.t - run.at) < 0.55) drawDuck(i);
  },
  tunnel() {
    const x = run.x, w = run.len, top = groundY - 300;
    ctx.fillStyle = '#7a6552';
    ctx.beginPath(); ctx.moveTo(x - 90, groundY); ctx.quadraticCurveTo(x - 20, top - 70, x + 150, top - 80); ctx.lineTo(x + w - 150, top - 80); ctx.quadraticCurveTo(x + w + 20, top - 70, x + w + 90, groundY); ctx.fill();
    ctx.fillStyle = '#2f2a3d';
    ctx.beginPath(); ctx.moveTo(x, groundY); ctx.quadraticCurveTo(x, top + 40, x + 120, top + 40); ctx.lineTo(x + w - 120, top + 40); ctx.quadraticCurveTo(x + w, top + 40, x + w, groundY); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const lx = x + 170 + i * 180;
      if (lx < -80 || lx > worldW + 80) continue;
      ctx.fillStyle = 'rgba(255,224,130,.2)'; ctx.beginPath(); ctx.arc(lx, top + 80, 62, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(lx, top + 74, 13, 0, 7); ctx.fill();
      /* somebody lives here */
      const ex = lx + 90, blink = Math.sin(game.time * 1.7 + i * 2) > 0.93 ? 0.15 : 1;
      ctx.fillStyle = '#fff59d';
      [-11, 11].forEach((d) => { ctx.beginPath(); ctx.ellipse(ex + d, groundY - 150, 8, 9 * blink, 0, 0, 7); ctx.fill(); });
      ctx.fillStyle = '#2f2a3d'; [-11, 11].forEach((d) => { ctx.beginPath(); ctx.arc(ex + d, groundY - 150, 3.4 * blink, 0, 7); ctx.fill(); });
    }
  },
};
const RIDE_FRONT = {
  rings() { for (const o of run.list) if (o.x < worldW + 60) halfRing(o, false); },
  ducks() { if (run.at) for (let i = 0; i < run.n; i++) if (Ride.duckAt(i, run.t - run.at) >= 0.55) drawDuck(i); },
  post() {
    for (const o of run.list) if (o.done && o.done < 0.55) {
      const k = o.done / 0.55, y0 = bodyY() - 20;
      drawEmoji('📦', player.x + (o.x - player.x) * k, y0 + (groundY - 30 - y0) * k - Math.sin(k * Math.PI) * (flying() ? 20 : 110), 46);
    }
  },
};
function halfRing(o, back) {
  ctx.strokeStyle = o.done ? '#8ac926' : '#ffb703'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.ellipse(o.x, o.y, 24, 74, 0, back ? Math.PI / 2 : -Math.PI / 2, back ? Math.PI * 1.5 : Math.PI / 2); ctx.stroke();
  if (back && !o.done) { star(o.x, o.y, 18); ctx.fillStyle = '#ffd000'; ctx.fill(); }
}
function drawDuck(i) {
  const k = Ride.duckAt(i, run.t - run.at);
  if (k < -0.1 || k > 1.1) return;
  const night = stageKey() === 'police', s = 0.65 + k * 0.6;
  drawEmoji(night ? '🦔' : i ? '🐥' : '🦆', run.x + 22 + Math.sin(k * 9 + i) * 5, groundY - 34 + k * 95 - Math.abs(Math.sin(k * 22)) * 7, (i ? 44 : 62) * s);
}
const drawRideBack = () => { if (run && RIDE_BACK[run.kind]) RIDE_BACK[run.kind](); };
const drawRideFront = () => { if (run && RIDE_FRONT[run.kind]) RIDE_FRONT[run.kind](); };

/* ---------------- scenery: a far ridge and, on an upright phone, the near roadside ---------------- */
const mixHex = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const Scenery = {
  tiles: {}, W: 520, H: 96,
  far(cfg, year) {
    const hills = year ? year.hills : cfg.hills, tall = Math.min(270, groundY * 0.42);
    ctx.fillStyle = mixHex(hills[0], cfg.sky[1], 0.55);
    ctx.beginPath(); ctx.moveTo(0, groundY);
    const s = game.scroll * 0.1;
    for (let x = 0; x <= worldW + 30; x += 30) { const a = (x + s) / 100; ctx.lineTo(x, groundY - tall * (0.72 + 0.17 * Math.sin(a * 1.1) + 0.11 * Math.sin(a * 2.3 + 1))); }
    ctx.lineTo(worldW + 30, groundY); ctx.fill();
  },
  /* treetops peeping out from behind the big humps */
  woods(color, parallax, height, width) {
    if (height < 120 || ['plane', 'rocket'].includes(stageKey())) return;
    const w2 = width * 2;
    ctx.fillStyle = mixHex(color, '#1f4a2c', 0.3);
    ctx.beginPath();
    for (let x = -((game.scroll * parallax) % w2) - width; x < worldW + width; x += w2) {
      for (const [d, r] of [[-0.62, 17], [-0.5, 21], [-0.36, 16], [0.42, 15], [0.55, 20], [0.68, 16]]) {
        const tx = x + height * d, ty = groundY - 12 - height * Math.sqrt(1 - d * d) - r * 0.35;
        ctx.moveTo(tx + r, ty); ctx.arc(tx, ty, r, 0, 7);
      }
    }
    ctx.fill();
  },
  /* one strip of roadside is painted once and then only slides by */
  tile() {
    const cfg = STAGES[game.stage], year = cfg.night ? null : season(), key = cfg.key + (year ? year.weather : '') + Math.round(scale * 50);
    if (this.tiles[key]) return this.tiles[key];
    const { W, H } = this, k = Math.min(3, scale * Math.min(window.devicePixelRatio || 1, 2)), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.round(W * k); c.height = Math.round(H * k); g.scale(c.width / W, k);
    const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const wave = (y, up, n, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, y - up * Math.abs(Math.sin(x / W * Math.PI * n))); g.lineTo(W, H); g.fill(); };
    if (cfg.ground === 'sea') { wave(62, 14, 5, '#4fa9d6'); wave(78, 10, 7, '#8fd0ec'); }
    else if (cfg.ground === 'clouds') { wave(66, 34, 4, '#cfe6f7'); wave(84, 22, 6, '#ffffff'); }
    else {
      const grass = year ? year.grass : cfg.night ? '#29452f' : cfg.decor === 'sand' ? '#b9b25f' : '#58b545', dark = mixHex(grass, '#1f4a2c', 0.32), snow = year && year.weather === 'snow';
      const bush = (x, s) => { for (const [dx, dy, r] of [[-22, 0, 17], [0, -10, 22], [22, 0, 17]]) dot(x + dx * s, 66 + dy * s, r * s, dark); for (const [dx, dy] of [[-16, -8], [6, -20], [20, -5], [-2, 0]]) dot(x + dx * s, 66 + dy * s, 3.6, snow ? '#fff' : cfg.night ? '#d9ed92' : '#ff6b6b'); };
      if (cfg.decor === 'farm' || cfg.decor === 'trees') {
        g.fillStyle = cfg.night ? '#6c757d' : '#f8f1e4';
        for (let x = 190; x < 330; x += 23) { g.beginPath(); g.moveTo(x, 80); g.lineTo(x, 40); g.lineTo(x + 6, 32); g.lineTo(x + 12, 40); g.lineTo(x + 12, 80); g.fill(); }
        g.fillRect(184, 48, 150, 6); g.fillRect(184, 62, 150, 6);
      } else bush(255, 0.8);
      bush(70, 1); bush(430, 1.1);
      wave(70, 6, 26, dark); wave(74, 5, 20, grass);
      const petals = cfg.night ? ['#90a4d4', '#b9c6ea'] : snow ? ['#ffffff', '#bfe3f2'] : ['#ff8fab', '#ffd000', '#ffffff', '#b983ff'];
      [18, 128, 160, 222, 300, 356, 384, 496].forEach((x, i) => {
        const y = 58 + (i % 3) * 7;
        g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, 84); g.stroke();
        for (let p = 0; p < 5; p++) dot(x + Math.cos(p * 1.257) * 6.5, y + Math.sin(p * 1.257) * 6.5, 5, petals[i % petals.length]);
        dot(x, y, 4, '#ff9500');
      });
    }
    this.tiles = { [key]: c };                         // only the current road stays in memory
    return c;
  },
  near() {
    if (worldW > 559 || worldH - groundY < 96) return;
    const c = this.tile(), y = worldH - 92;
    for (let x = -((game.scroll * 1.3) % this.W); x < worldW; x += this.W) ctx.drawImage(c, x, y, this.W + 0.6, this.H);
  },
};

/* ---------------- seasons and weather ---------------- */
/* The first time round every road has its own look; after that the year goes by. */
const SEASONS = [null,
  { hills: ['#f0a94e', '#d9822b'], tree: '#e4752b', grass: '#c9a84c', weather: 'leaves' },
  { hills: ['#e6f1f8', '#cfe2ee'], tree: '#8cc4d6', grass: '#f4fafd', weather: 'snow' },
  { hills: ['#b9e68c', '#8fd06b'], tree: '#f4a6c6', grass: '#7fd069', weather: 'petals' }];
const season = () => SEASONS[(game.lap || 0) % 4];
const Weather = {
  now() {
    if (game.state !== 'play' || ['rocket', 'plane'].includes(stageKey())) return null;
    const s = season();
    if (s) return level % 3 === 2 ? null : s.weather;
    return level % 5 === 3 ? 'rain' : level % 7 === 5 ? 'petals' : null;
  },
  /* the rain stops half way and leaves a rainbow */
  drawSky() {
    if (this.now() !== 'rain' || game.collected < 5) return;
    ctx.save(); ctx.globalAlpha = 0.4; ctx.lineWidth = 13;
    ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(worldW * 0.42, groundY + 40, 330 - i * 14, Math.PI, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
  },
  draw() {
    const kind = this.now();
    if (!kind || (kind === 'rain' && game.collected >= 5)) return;
    const n = kind === 'rain' ? 34 : 24, t = game.time, H = groundY + 30;
    for (let i = 0; i < n; i++) {
      const seed = i * 137.5, fall = kind === 'rain' ? 620 : 70 + (i % 5) * 16;
      const y = (seed * 3.1 + t * fall) % H, x = ((((seed * 7.3 - t * (kind === 'rain' ? 160 : 60) - game.scroll * 0.25 + Math.sin(t * 1.4 + i) * 26) % worldW) + worldW) % worldW);
      if (kind === 'rain') { ctx.strokeStyle = 'rgba(120,180,230,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 20); ctx.stroke(); continue; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.6 + i);
      ctx.fillStyle = kind === 'snow' ? 'rgba(255,255,255,.95)' : kind === 'petals' ? '#ffc2d9' : ['#e4752b', '#f2b134', '#c8553d'][i % 3];
      ctx.beginPath();
      if (kind === 'snow') ctx.arc(0, 0, 3 + (i % 3), 0, 7); else ctx.ellipse(0, 0, 8, 4.5, 0, 0, 7);
      ctx.fill(); ctx.restore();
    }
  },
};

/* ---------------- somebody passes by once a race ---------------- */
const GUESTS = [['🦖', 0], ['🛸', 1], ['🦄', 0], ['🐘', 0], ['🎈', 1], ['🦒', 0], ['🐲', 1], ['🐢', 0]];
let guest = null;
function updateGuest(dt, v) {
  if (!game.guestDone && !guest && !run && !hunt && game.collected === 2 + (level % 2) * 4) {
    game.guestDone = true;
    const g = GUESTS[(level * 3) % GUESTS.length];
    guest = { pic: g[0], air: g[1], x: worldW + 70, hop: 0, taps: 0, t: 0 };
  }
  if (!guest) return;
  guest.t += dt; guest.hop = Math.max(0, guest.hop - dt);
  guest.x -= (v * 0.22 + 55) * dt;
  if (guest.x < -90) guest = null;
}
const guestY = () => (guest.air ? Math.max(210, groundY - 330) + Math.sin(guest.t * 2) * 16 : groundY - 48) - Math.sin(Math.min(1, guest.hop / 0.6) * Math.PI) * 70;
function drawGuest() {
  if (!guest) return;
  ctx.save(); ctx.translate(guest.x, guestY()); ctx.rotate(guest.air ? Math.sin(guest.t * 2) * 0.12 : Math.sin(guest.t * 9) * 0.07);
  drawEmoji(guest.pic, 0, 0, 84); ctx.restore();
}
function tapGuest(x, y) {
  if (!guest || Math.hypot(x - guest.x, y - guestY()) > 75) return false;
  guest.hop = 0.6;
  spawnSparkles(guest.x, guestY(), 14);
  floats.push({ x: guest.x, y: guestY() - 60, text: ['❤️', '⭐', '🎵'][guest.taps % 3], age: 1.1, maxAge: 1.1 });
  SFX.giggle();
  if (!guest.taps++) Voice.say(['Сюрприз!'], { force: true });
  return true;
}

/* ---------------- parties at the finish ---------------- */
/* 0 fireworks, 1 balloons to pop, 2 sweets from the sky, 3 bubbles with friends inside */
const Party = {
  list: [], kind: 0, next: 0,
  start() { this.list = []; this.kind = (level + 3) % 4; this.next = 0.6; },
  update(dt) {
    if (!this.kind || game.celebCount < 10) return;        // the stars are counted first
    this.next -= dt;
    if (this.next <= 0 && this.list.length < 10) {
      this.next = 0.45;
      const n = game.time * 10 | 0, up = this.kind !== 2;
      this.list.push({ x: Math.random() < 0.5 ? 40 + Math.random() * worldW * 0.1 : worldW - 40 - Math.random() * worldW * 0.1, y: up ? worldH + 50 : -50, v: up ? -(95 + Math.random() * 60) : 95 + Math.random() * 70, w: Math.random() * 6, c: BALLOON_COLORS[n % BALLOON_COLORS.length],
        pic: (this.kind === 2 ? '🍬🍭🍩🍪🧁🍓' : '🐰🐻🐱🐶🦊🐼').match(/./gu)[n % 6] });
    }
    for (const o of this.list) { o.y += o.v * dt; o.w += dt; o.x += Math.sin(o.w * 2) * 18 * dt; }
    this.list = this.list.filter((o) => o.y > -80 && o.y < worldH + 80);
  },
  tap(x, y) {
    const i = this.list.findIndex((o) => Math.hypot(o.x - x, o.y - y) < 62);
    if (i < 0) return false;
    const [o] = this.list.splice(i, 1);
    spawnSparkles(o.x, o.y, 14); spawnPuff(o.x, o.y, o.c, 8);
    floats.push({ x: o.x, y: o.y, text: this.kind === 1 ? '⭐' : o.pic, age: 1, maxAge: 1 });
    SFX.boing();
    return true;
  },
  draw() {
    for (const o of this.list) {
      if (this.kind === 2) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(o.w * 2) * 0.4); drawEmoji(o.pic, 0, 0, 52); ctx.restore(); continue; }
      if (this.kind === 3) {
        drawEmoji(o.pic, o.x, o.y + 2, 42);
        ctx.fillStyle = 'rgba(190,230,255,.35)'; ctx.beginPath(); ctx.arc(o.x, o.y, 36, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(o.x, o.y, 27, 3.6, 4.5); ctx.stroke();
        continue;
      }
      ctx.strokeStyle = 'rgba(90,70,50,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.x, o.y + 38); ctx.lineTo(o.x + Math.sin(o.w * 2) * 6, o.y + 78); ctx.stroke();
      ctx.fillStyle = o.c; ctx.beginPath(); ctx.ellipse(o.x, o.y, 31, 38, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(o.x - 11, o.y - 13, 6, 10, 0.5, 0, 7); ctx.fill();
    }
    /* the friend we raced with rolls in second */
    if (rival && game.state === 'celebrate') {
      const k = Math.min(1, Math.max(0, (game.partyT - 1.5) / 1.6)), x = worldW + 120 - (1 - Math.pow(1 - k, 2)) * Math.min(230, worldW * 0.26);
      if (k > 0) {
        ctx.save(); ctx.translate(x, flying() ? groundY - 60 : groundY + 6); ctx.scale(-0.6, 0.6); drawVehicle(rival.key, 0, 0, 0, 1, 0, game.time); ctx.restore();
        drawEmoji('🥈', x, groundY - (flying() ? 130 : 92), 40);
      }
    }
  },
};
