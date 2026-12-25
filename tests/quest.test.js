// node tests/quest.test.js
const fs = require('fs'), path = require('path');
const Quest = require('../quest.js');
let n = 0, bad = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL: ' + name); } };
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const win = {}; new Function('window', read('voice-list.js'))(win);
const html = read('index.html'), keys = new Set();
const value = (x) => x.split('+').reduce((a, y) => a + y.split('−').reduce((m, z, i) => (i ? m - z : +z), 0), 0);

function question(q, where) {
  check(where + ': хибні відповіді інші й різні', q.wrong.length === 2 && new Set([q.v, ...q.wrong]).size === 3);
  if (/^\d+$/.test(q.v)) check(where + ': 1..50', [q.v, ...q.wrong].every((v) => +v >= 1 && +v <= 50));
  if (q.word) check(where + ': слово', q.word[0][q.now] === q.v && q.wrong.every((c) => !q.word[0].includes(c)));
  if (q.done) { const [a, b] = q.done.split(' = '); check(where + ': приклад ' + q.done, value(a.replace(/ /g, '')) === +b && +b <= 20); }
  q.say.forEach((k) => keys.add(k));
  if (q.word) keys.add(Quest.wordKey(q.word));
}
for (let diff = 0; diff <= Quest.TOP; diff++) for (let level = 0; level < 160; level++) {
  const w = 'складність ' + diff + ' рівень ' + level, z = Quest.create(level, diff, {});
  check(w + ': десять питань', z.list.length === 10 && z.kind === Quest.KINDS[level % 4]);
  z.list.forEach((q) => question(q, w));
  if (z.kind === 'word') check(w + ': два слова', z.list.filter((q) => q.end).length === 2 && z.list.map((q) => q.v).join('') === [...new Set(z.list.map((q) => q.word))].map((x) => x[0]).join(''));
  if (z.kind === 'steps') [0, 5].forEach((k) => { const row = z.list.slice(k, k + 5); check(w + ': ряд', row.every((q, i) => !i || q.v - row[i - 1].v === q.step) && row[0].slots[1] - row[0].slots[0] === row[0].step && row[0].v - row[0].slots[1] === row[0].step); });
  question(Object.assign(Quest.quiz(z.kind, diff, {})), w + ' зупинка');
  const g = Quest.gate(diff); question(g, w + ' фініш');
  check(w + ': фінішний ряд', g.seq.length === 5 && g.seq.every((v, i) => v >= 1 && v <= 50 && (i < 2 || v - g.seq[i - 1] === g.seq[1] - g.seq[0])) && String(g.seq[g.slot]) === g.v);
}
check('вимкнено цифри — лише літери', [0, 1, 2, 3].every((l) => Quest.create(l, 2, { numbers: false }).list.every((q) => q.kind === 'letter')) && Quest.quiz('word', 2, { numbers: false }).kind === 'letter');
check('вимкнено літери — лише числа', [0, 1, 2, 3].every((l) => Quest.create(l, 2, { letters: false }).list.every((q) => q.kind !== 'letter')) && Quest.quiz('sums', 2, { letters: false }).kind !== 'letter');

// --- голос ---
for (let i = 1; i <= 10; i++) keys.add(i + '!');
Quest.WORDS.forEach((w) => { keys.add(Quest.wordKey(w)); [...w[0]].forEach((c) => keys.add(c)); });
const said = html.slice(html.indexOf('function startHunt'));
for (const m of said.matchAll(/'([А-ЯІЇЄҐ][а-яіїєґ][^'<]*[!?])'\]/g)) keys.add(m[1]);
const silent = [...keys].filter((k) => !win.VOICE_TAKES[k]);
check('усе озвучено: ' + silent.join(' | '), !silent.length);
const djb2 = (t) => { let h = 5381; for (const b of Buffer.from(t)) h = ((h * 33) ^ b) >>> 0; return h.toString(16).padStart(8, '0'); };
check('файли записів на місці', [...keys].every((k) => fs.existsSync(path.join(__dirname, '../voice', djb2(k) + '-0.mp3'))));

// --- сторінка ---
check('системного голосу немає', !/speechSynthesis/.test(html));
check('новий прогрес окремо від v1', !/'romchyk-(level|ride|learn)'/.test(html) && /'romchyk2-level'/.test(html) && /'romchyk-level'/.test(read('v1/index.html')));
[...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => check('у кеші: ' + m[1], read('sw.js').includes("'./" + m[1] + "'")));
console.log((bad ? 'FAILED ' + bad : 'OK') + ': ' + n + ' checks');
process.exitCode = bad ? 1 : 0;
