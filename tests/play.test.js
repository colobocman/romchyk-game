// node tests/play.test.js — уся гра без браузера: сторінка працює на заглушках, перегони проходить «дитина», що завжди
// помиляється, нічого не торкається, тицяє навмання або відповідає правильно.
const fs = require('fs'), path = require('path'), vm = require('vm');
let n = 0, bad = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL: ' + name); } };
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), page = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const scripts = [read('voice-list.js'), read('quest.js'), read('rides.js'), page].map((x) => new vm.Script(x));

/* випадок завжди той самий, щоб тест не блимав; інше число — інша ніч: node tests/play.test.js 5 */
const rng = ((s) => () => (s = s * 16807 % 2147483647) / 2147483647)(+process.argv[2] || 77);

/* будь-що: викликається, має всі поля, перетворюється на нуль */
const anything = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : k in t && k !== 'name' && k !== 'length' ? t[k] : (t[k] = anything())),
  set: (t, k, v) => { t[k] = v; return true; },
  apply: () => anything(),
});
function element() {
  const on = {};
  return new Proxy({ style: {}, dataset: {}, hidden: false, textContent: '', offsetHeight: 0, addEventListener: (k, f) => { on[k] = f; }, fire: (k) => on[k] && on[k](anything()), getContext: () => anything() }, {
    get: (t, k) => (k in t ? t[k] : (t[k] = anything())), set: (t, k, v) => { t[k] = v; return true; },
  });
}
/* saved — що лежало у сховищі телефона; повертає гру та саме сховище */
function open(saved, size) {
  const store = { ...saved }, els = {};
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { getElementById: (id) => els[id] || (els[id] = element()), createElement: element, addEventListener() {}, querySelectorAll: () => [], documentElement: element(), body: element(), hidden: false };
  const sandbox = {
    document, localStorage, innerWidth: size[0], innerHeight: size[1], devicePixelRatio: 1, console, TextEncoder, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    navigator: { onLine: true }, location: { protocol: 'file:', pathname: '/', reload() {} }, performance: { now: () => 0 }, requestAnimationFrame: () => 0,
    AudioContext: function () { return anything(); }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, fetch: () => new Promise(() => {}), Image: function () { return element(); },
  };
  sandbox.window = sandbox;
  sandbox.chance = rng;
  vm.createContext(sandbox);
  vm.runInContext('Math.random = chance', sandbox);
  scripts.forEach((x) => x.runInContext(sandbox));
  const g = vm.runInContext('({ game, player, Learn, Quest, Voice, STAGES, update, press, rideTo, huntOpen, frame, get hunt() { return hunt; }, get trip() { return trip; }, get level() { return level; }, get items() { return items; }, get groundY() { return groundY; } })', sandbox);
  g.Voice.busy = () => false;
  g.Voice.say = () => {};
  g.store = store;
  g.start = () => els.playBtn.fire('click');
  return g;
}
/* одна гонка; who: wrong, idle, random, right. Повертає, скільки секунд вона тривала, або 0 */
function race(g, who, rng) {
  const { game, player, update } = g, from = g.level;
  let t = 0;
  for (; t < 600; t += 1 / 60) {
    if (who === 'random') { if (rng() < 0.05) g.press(); if (g.hunt && g.huntOpen() && !g.trip && rng() < 0.02) g.rideTo(g.hunt.balloons[Math.floor(rng() * g.hunt.balloons.length)]); } else if (who !== 'idle' && game.state === 'play' && game.countT <= 0) {
      const right = who === 'right';
      if (g.hunt) { if (g.huntOpen() && !g.trip && g.hunt.t > 1) { const b = g.hunt.balloons.find((x) => x.right === right && x.pop <= 0); if (b) g.rideTo(b); } } else {
        const all = g.items.filter((i) => i.pair && !i.pair.done), aim = all.find((i) => !!i.right === right), coin = g.items.find((i) => i.coin && i.x > player.x);
        if (g.STAGES[game.stage].fly) { const y = aim ? aim.y : coin ? coin.y : g.groundY - 180; if (player.y > y + 10 && player.vy > -100) g.press(); } else if (aim && aim.y < g.groundY - 150 && aim.x > player.x && aim.x - player.x < aim.pair.v * 0.4 + 60 && player.onGround) g.press();
      }
    }
    update(1 / 60);
    if (!Number.isFinite(player.y) || !Number.isFinite(game.scroll)) return 0;
    if (game.state === 'gift' || g.level > from) return t;
  }
  return 0;
}

// --- гру не можна програти: усі машини, усі види завдань, найважчі питання ---
let slow = 0;
for (let level = 0; level < 28; level++) {
  const size = [[844, 390], [390, 844], [667, 375], [1024, 768]][level % 4];
  for (const who of ['wrong', 'idle', 'random', 'right']) {
    const g = open({ 'romchyk2-level': level, 'romchyk2-learn': JSON.stringify({ step: level % 6, words: level }) }, size);
    let t = 0, err = '';
    try { g.start(); t = race(g, who, rng); g.frame(16); } catch (e) { err = ' ' + e.stack.split('\n').slice(0, 2).join(' '); }
    slow = Math.max(slow, t);
    check('гонка ' + (level + 1) + ' доходить до свята: ' + who + err, t > 30 && g.game.collected === 10);
    if (who === 'wrong') check('самі помилки: їх видно, гра легшає ' + (level + 1) + ' (' + g.game.misses + ')', g.game.misses >= 5 && g.Learn.diff === Math.max(0, level % 6 - 1));
    if (who === 'right') check('без помилок: ' + (level + 1) + ' (' + g.game.misses + ')', g.game.misses <= 3);
    if (who === 'right') check('прогрес збережено ' + (level + 1), +g.store['romchyk2-level'] === level + 1 && JSON.parse(g.store['romchyk2-learn']).words >= level);
  }
}
check('найдовша гонка коротша за шість хвилин: ' + Math.round(slow), slow < 360);

// --- складність ---
{
  const fresh = (d) => { const g = open({ 'romchyk2-learn': JSON.stringify(d || {}) }, [844, 390]); g.game.quest = { words: 0 }; return g.Learn; };
  let L = fresh(), at = [];
  for (let i = 1; i <= 40; i++) { const was = L.diff; L.raceDone(0); if (L.diff > was) at.push(i); }
  check('росте щоразу повільніше й зупиняється на найвищій: ' + at, at.length === 5 && at.every((x, i) => !i || x - at[i - 1] >= (i > 1 ? at[i - 1] - at[i - 2] : 2)) && L.diff === 5 && at[4] >= 20);
  L.raceDone(5); check('важка гонка — на сходинку нижче', L.diff === 4);
  for (let i = 0; i < 9; i++) L.raceDone(8);
  check('нижче нуля не падає', L.diff === 0);
  L = fresh({ step: 2 }); for (let i = 0; i < 30; i++) L.raceDone(3);
  check('дві-чотири помилки — складність стоїть', L.diff === 2);
}

// --- старий і зіпсований прогрес ---
{
  const old = { 'romchyk2-level': '23', 'romchyk2-learn': '{"step":3,"words":7,"clean":true,"letter":{"n":40,"ok":31}}', 'romchyk-level': '9', 'rf2_progress': '{"level":4}' };
  const g = open(old, [844, 390]);
  check('збереження попереднього випуску читається', g.level === 23 && g.Learn.diff === 3 && g.Learn.words === 7 && g.Learn.data.letter.ok === 31);
  g.start(); race(g, 'right', rng);
  const d = JSON.parse(g.store['romchyk2-learn']);
  check('і росте далі', +g.store['romchyk2-level'] === 24 && d.words >= 7 && d.letter.n >= 40);
  check('чужих збережень не чіпає', g.store['romchyk-level'] === '9' && g.store.rf2_progress === '{"level":4}');
  const again = open(g.store, [844, 390]);
  check('після перезавантаження все на місці', again.level === 24 && again.Learn.words === d.words && again.Learn.diff === g.Learn.diff && JSON.stringify(again.Quest.recent) === JSON.stringify(g.Quest.recent));
  for (const junk of ['', '{', 'null', '[]', '5', '{"step":99,"words":-4,"good":"x","recent":7,"letter":3}', '{"recent":{"spell":[1,null],"seen":{}}}']) {
    let ok = false;
    try { const z = open({ 'romchyk2-level': junk, 'romchyk2-learn': junk }, [390, 844]); z.start(); ok = race(z, 'right', rng) > 0; } catch (e) { console.log(e.message); }
    check('зіпсоване збереження не зупиняє гру: ' + junk, ok);
  }
}
console.log((bad ? 'FAILED ' + bad : 'OK') + ': ' + n + ' checks');
process.exitCode = bad ? 1 : 0;
