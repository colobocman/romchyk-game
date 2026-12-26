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
  const want = q.kind === 'bonus' ? 0 : 2;
  check(where + ': хибні відповіді інші й різні ' + q.v + '/' + q.wrong, q.wrong.length === want && new Set([q.v, ...q.wrong]).size === want + 1);
  if (/^\d+$/.test(q.v)) check(where + ': лише до 10', [q.v, ...q.wrong].concat(q.slots || []).filter((v) => /\d/.test(v)).every((v) => +v >= 1 && +v <= 10));
  if (q.word) {
    check(where + ': коротке слово ' + q.word[0], (q.word[0].length > 2 && q.word[0].length <= 4) || q.word[0] === 'РОМЧИК');
    if (q.kind === 'letter') check(where + ': слово', q.word[0][q.now] === q.v && q.wrong.every((c) => !q.word[0].includes(c)));
    if (q.kind === 'letter') check(where + ': І та И не поруч', !(q.word[0].includes('І') && q.wrong.includes('И')) && !(q.word[0].includes('И') && q.wrong.includes('І')));
    if (q.kind === 'read') check(where + ': картинка до слова', q.word[1] === q.v);
  }
  if (q.done) {
    const [a, b] = q.done.split(' = '), all = q.done.match(/\d+/g).map(Number);
    check(where + ': приклад ' + q.done, value(a.replace(/ /g, '')) === +b && Math.max(...all) <= 10 && all.length <= 4);
    if (q.dots) check(where + ': крапки', value(q.dots.part.join(q.dots.sign)) === +b);
  }
  q.say.forEach((k) => keys.add(k));
  if (q.word && Quest.wordKey(q.word)) keys.add(Quest.wordKey(q.word));
}
let big = 0, all = 0;
for (let diff = 0; diff <= Quest.TOP; diff++) for (let level = 0; level < 160; level++) {
  const w = 'складність ' + diff + ' рівень ' + level, words = level % 9, z = Quest.create(level, diff, { words });
  check(w + ': десять зірок, дві з них батут', z.list.length === 10 && z.list[4].kind === 'bonus' && z.list[9].kind === 'bonus' && z.list.filter((q) => q.kind === 'bonus').length === 2);
  z.list.forEach((q) => { question(q, w); all++; if (/^\d+$/.test(q.v) && +q.v > 10) big++; });
  const spell = z.list.filter((q) => q.kind === 'letter' && q.slots.length > 1);
  z.list.filter((q) => q.row).forEach((q) => check(w + ': мішанина', q.row.filter((x) => x === q.pic).length === +q.v && q.row.length === q.count && q.count <= 10));
  z.list.filter((q) => /[<>]/.test(q.text || '')).forEach((q) => { const m = +q.text.slice(4), up = q.text[2] === '>'; check(w + ': більше-менше ' + q.text + q.v + '/' + q.wrong, (up ? +q.v > m : +q.v < m) && q.wrong.every((x) => (up ? +x <= m : +x >= m))); });
  z.list.filter((q) => q.group).forEach((q) => check(w + ': сюди підходить', q.group.includes(q.v) && !q.wrong.some((x) => q.group.includes(x)) && !q.slots.includes(q.v)));
  if (z.sets.includes('word')) check(w + ': слово складено', spell[spell.length - 1].end && spell.map((q) => q.v).join('') === spell[0].word[0].slice(-spell.length) && (words > 3 || spell[0].word === Quest.FIRST[words]));
  z.list.filter((q) => q.period).forEach((q) => { const row = q.slots.slice(0, q.now); check(w + ': візерунок', row[q.now - q.period] === q.v); });
  z.list.filter((q) => q.step).forEach((q) => check(w + ': ряд', q.v - q.slots[q.now - 1] === q.step));
  if (diff < 2) check(w + ': спершу лише дві цифри в прикладі', z.list.every((q) => !q.dots || q.dots.part.length === 2));
  question(Quest.quiz(level, diff, { words }), w + ' зупинка');
  const g = Quest.gate(level, diff, { words }); question(g, w + ' фініш');
  check(w + ': фінішний ряд', String(g.seq[g.slot]) === g.v && (g.word || (g.seq.length === 5 && g.seq.every((v, i) => v >= 1 && v <= 10 && (!i || v - g.seq[i - 1] === g.step)))));
}
// --- не повторюємось ---
{
  let twice = 0, soon = 0;
  for (let diff = 0; diff <= Quest.TOP; diff++) {
    const spelled = [];
    Quest.recent = { spell: [], seen: [] };
    for (let level = 0; level < 120; level++) {
      const z = Quest.create(level, diff, { words: spelled.length }), quiz = Quest.quiz(level, diff, {}), g = Quest.gate(level, diff, {});
      const ids = z.list.concat(quiz).map((q) => q.text || (q.step && q.slots.filter(Boolean).length === 3 ? q.slots.join() : q.kind === 'logic' && !q.period ? q.pic : '')).filter(Boolean);
      if (new Set(ids).size < ids.length) twice++;
      if (g.step && z.list.some((q) => q.step && q.end && q.slots.concat().fill(q.v, 4).join() === g.seq.join())) twice++;
      z.list.filter((q) => q.kind === 'letter' && q.end).forEach((q) => { if (spelled.slice(-8).includes(q.word[0])) soon++; spelled.push(q.word[0]); });
      const reads = z.list.filter((q) => q.kind === 'read').map((q) => q.word[0]);
      if (new Set(reads).size < reads.length) soon++;
    }
  }
  check('в одній гонці немає двох однакових запитань: ' + twice, !twice);
  check('слово не повертається раніше, ніж через вісім: ' + soon, !soon);
}
check('чисел понад десять немає', big === 0);
check('перші слова: тато, мама, баба, Ромчик', Quest.FIRST.map((w) => w[0]).join() === 'ТАТО,МАМА,БАБА,РОМЧИК');
check('чисел менше третини', [Quest.RACES, Quest.LATER].every((r) => r.flat().filter((k) => ['sums', 'steps', 'mix', 'more'].includes(k)).length < r.length * 2 / 3));
for (let l = 0; l < 10; l++) {
  check('вимкнено цифри', [...Quest.create(l, 3, { numbers: false }).list, Quest.quiz(l, 2, { numbers: false }), Quest.gate(l, 2, { numbers: false })].every((q) => q.kind !== 'math' && q.kind !== 'number'));
  check('вимкнено літери', [...Quest.create(l, 3, { letters: false }).list, Quest.quiz(l, 2, { letters: false }), Quest.gate(l, 2, { letters: false })].every((q) => q.kind !== 'letter' && q.kind !== 'read'));
}

// --- голос ---
for (let i = 1; i <= 10; i++) keys.add(i + '!');
[...Quest.FIRST, ...Quest.WORDS].forEach((w) => { if (Quest.wordKey(w)) keys.add(Quest.wordKey(w)); [...w[0]].forEach((c) => keys.add(c)); });
const said = html.slice(html.indexOf('function startHunt'));
for (const m of said.matchAll(/'([А-ЯІЇЄҐ][а-яіїєґ][^'<]*[!?])'\]/g)) keys.add(m[1]);
const silent = [...keys].filter((k) => !win.VOICE_TAKES[k]);
if (silent.length) console.log('ще без запису (гра мовчить):', silent.join(' | '));
check('букви, числа й головні фрази озвучено', silent.length <= 18 && !silent.some((k) => k.length === 1 || /\d/.test(k)) && ['Яка перша літера?', 'Склади слово!', 'Скільки буде'].every((k) => win.VOICE_TAKES[k]));
const djb2 = (t) => { let h = 5381; for (const b of Buffer.from(t)) h = ((h * 33) ^ b) >>> 0; return h.toString(16).padStart(8, '0'); };
check('файли записів на місці', [...keys].every((k) => silent.includes(k) || fs.existsSync(path.join(__dirname, '../voice', djb2(k) + '-0.mp3'))));

// --- пригоди між завданнями ---
const rides = read('rides.js');
const own = eval('(' + rides.match(/const RIDES = (\{[\s\S]*?\n\});/)[1] + ')'), said2 = eval('(' + rides.match(/const RIDE_SAY = (\{[\s\S]*?\n\});/)[1] + ')');
const vehicles = [...html.slice(html.indexOf('const STAGES')).matchAll(/key: '([a-z]+)'/g)].map((m) => m[1]).slice(0, 14);
for (const v of vehicles) {
  check('дві різні пригоди: ' + v, own[v] && new Set(own[v]).size === 2);
  (own[v] || []).forEach((k) => check('пригода є: ' + k, k === 'jump' || new RegExp('\\n  ' + k + '\\(').test(rides)));
}
[...Object.values(said2), 'Полий квіти!', 'Погаси вогонь!', 'Дорога вільна!', 'Сюрприз!'].forEach((k) => check('пригоду озвучено: ' + k, win.VOICE_TAKES[k]));

// --- сторінка ---
check('системного голосу немає', !/speechSynthesis/.test(html));
check('новий прогрес окремо від v1', !/'romchyk-(level|ride|learn)'/.test(html) && /'romchyk2-level'/.test(html) && /'romchyk-level'/.test(read('v1/index.html')));
[...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => check('у кеші: ' + m[1], read('sw.js').includes("'./" + m[1] + "'")));
console.log((bad ? 'FAILED ' + bad : 'OK') + ': ' + n + ' checks');
process.exitCode = bad ? 1 : 0;
