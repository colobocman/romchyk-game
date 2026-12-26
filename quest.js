/* Quest maker for «Великі Перегони»: what each race asks. Pure logic, no
 * drawing, checked by tests/quest.test.js. A race is ten stars: two sets of
 * four questions, and a trampoline with a row of stars after each set. The
 * vehicle answers by driving under or jumping up to a bubble. */
(function (root) {
  'use strict';
  const Quest = {};

  /* Short words a child knows. Word, picture, recording: «Слово!» unless the third field
   * says otherwise. No recording yet — the word stays silent, its letters do not. */
  Quest.FIRST = [['МАМА', '👩'], ['ТАТО', '👨'], ['БАБА', '👵'], ['РОМЧИК', '👦', '']];
  Quest.WORDS = [
    ['КІТ', '🐱'], ['ДІМ', '🏠'], ['ЛЕВ', '🦁'], ['СИР', '🧀'], ['ПЕС', '🐶'], ['НІС', '👃'], ['ЛИС', '🦊'], ['КИТ', '🐳'], ['ДІД', '👴'], ['ОКО', '👁️'],
    ['СОВА', '🦉'], ['ВОДА', '💧'], ['ВОВК', '🐺'], ['СЛОН', '🐘'], ['ЗИМА', '❄️'], ['МОРЕ', '🌊', 'Море'], ['ДЖИП', '🚙', 'Джип'], ['РИБА', '🐟'], ['КОЗА', '🐐'], ['РУКА', '✋'],
  ];
  /* only at the very top, and only the easy ones */
  Quest.LONG = [['КОТИК', '🐱', 'Котик'], ['ПЕСИК', '🐶', 'Песик'], ['ЛІТАК', '✈️'], ['ЛИМОН', '🍋'], ['КАВУН', '🍉']];
  Quest.wordKey = (w) => (w[2] === undefined ? w[0][0] + w[0].slice(1).toLowerCase() + '!' : w[2]);
  const sayWord = (w) => (Quest.wordKey(w) ? [Quest.wordKey(w)] : []);

  /* What goes with what: picture, answer, things that clearly do not, recording */
  Quest.PAIRS = [
    ['🐰', '🥕', '🦴🐟🔧', 'Зайчик хоче...'], ['🐮', '🌾', '🦴🐟⚽', 'Корівка хоче...'], ['🐔', '🌽', '🦴👟🔑', 'Курочка хоче...'], ['🐷', '🥔', '🔧👟🔑', 'Поросятко хоче...'],
    ['🐐', '🥬', '🐟🦴🔑', 'Козеня хоче...'], ['🐱', '🐟', '🥕🌾🌽', 'Котик хоче...'], ['🐶', '🦴', '🌾🥕🌽', 'Песик хоче...'], ['🐵', '🍌', '🦴🔧🐟', 'Мавпочка хоче...'], ['🐭', '🧀', '🦴⚽🔧', 'Мишка хоче...'], ['🐻', '🍯', '🔧🌾👟', 'Ведмедик хоче...'],
  ];
  Quest.LINKS = [ // for older hands: things, not food
    ['🌧️', '☂️', '🕶️🍦⚽'], ['🚪', '🔑', '🥄🍌⚽'], ['🔥', '🚒', '🚜🛴🚌'], ['🌙', '🛏️', '🕶️⚽🍦'], ['🍲', '🥄', '🔑🔧✂️'], ['🐝', '🌼', '🦴🚗👟'],
    ['🐦', '🥚', '🍌⚽🔑'], ['🌱', '💧', '🔥🧀👟'], ['☀️', '🕶️', '☂️🧤🥄'], ['❄️', '🧤', '🕶️🍌🩳'], ['🚗', '⛽', '🍲🥕🧀'], ['🌳', '🍎', '🐟🧀🔑'],
  ];

  Quest.TOP = 5;                                       // the hardest difficulty

  const int = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
  const one = (list, rng) => list[int(0, list.length - 1, rng)];
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* the neighbours of a number, never beyond the ten unless it is there itself */
  function near(v, count, rng) {
    const top = v > 10 ? 20 : 10, list = shuffled([v + 1, v - 1], rng).concat(shuffled([v + 2, v - 2, v + 3], rng));
    return list.filter((x) => x >= 1 && x <= top).slice(0, count).map(String);
  }
  const POPULAR = 'ОАМТНРСІКЛПЕВИДУ'.split('');
  /* І and И never stand side by side: КІТ and КИТ are both real words */
  const TWIN = { 'І': 'И', 'И': 'І' };
  const others = (word, count, rng) => shuffled(POPULAR.filter((c) => !word.includes(c) && !(TWIN[c] && word.includes(TWIN[c]))), rng).slice(0, count);

  /* No question comes twice in a race: sums, rows of numbers and riddles asked so far. */
  const asked = new Set();
  function fresh(make, id) {
    let q = make();
    for (let i = 0; i < 60 && asked.has(id(q)); i++) q = make();
    asked.add(id(q));
    return q;
  }
  /* Words met lately wait their turn: the last eight that were spelled, the last six of any other use.
   * The page keeps this between visits. */
  Quest.recent = { spell: [], seen: [] };
  const unseen = (list, where) => { const rest = list.filter((w) => !Quest.recent[where].includes(w[0])); return rest.length ? rest : list; };
  function met(w, where) {
    const r = Quest.recent, add = (k, max) => { r[k] = r[k].filter((x) => x !== w[0]).concat(w[0]).slice(-max); };
    if (where === 'spell') add('spell', 8);
    add('seen', 6);
    return w;
  }

  /* ---- sums: two numbers within ten first, then three ---- */
  const SUMS = [['plus5'], ['plus', 'plus5', 'minus5'], ['plus', 'minus'], ['plus', 'minus', 'plus3'], ['plus3', 'minus', 'gap'], ['plus3', 'minus3', 'gap']];
  Quest.sum = function (diff, rng) {
    for (;;) {
      const kind = one(SUMS[diff], rng);
      let part, sign = '+', v;
      if (kind === 'plus5') { part = [int(1, 4, rng), int(1, 3, rng)]; v = part[0] + part[1]; if (v > 5) continue; }
      if (kind === 'plus' || kind === 'gap') { part = [int(1, 9, rng), int(1, 5, rng)]; v = part[0] + part[1]; if (v > 10 || v < 4) continue; }
      if (kind === 'plus3') { part = [int(1, 5, rng), int(1, 4, rng), int(1, 3, rng)]; v = part[0] + part[1] + part[2]; if (v > 10) continue; }
      if (kind === 'minus5') { sign = '−'; part = [int(2, 5, rng), int(1, 3, rng)]; v = part[0] - part[1]; }
      if (kind === 'minus') { sign = '−'; part = [int(4, 10, rng), int(1, 5, rng)]; v = part[0] - part[1]; }
      if (kind === 'minus3') { sign = '−'; part = [int(6, 10, rng), int(2, 3, rng), int(1, 3, rng)]; v = part[0] - part[1] - part[2]; }
      if (v < 1) continue;
      let text = part.join(' ' + sign + ' ') + ' = ?', say = ['Скільки буде', ...part.map((n, i) => (i === part.length - 1 ? n + '?' : n + (sign === '+' ? ' плюс' : ' мінус')))];
      if (kind === 'gap') { text = part[0] + ' + ? = ' + v; v = part[1]; say = ['Ой! Цифра загубилась! Яка це цифра?']; }
      return { kind: 'math', v: String(v), wrong: near(v, 2, rng), say, text, done: text.replace('?', v), dots: kind === 'gap' ? null : { part, sign }, easy: diff < 2 };
    }
  };

  /* ---- words ---- */
  const pool = (diff) => (diff < 2 ? Quest.WORDS.slice(0, 10) : diff < Quest.TOP ? Quest.WORDS : Quest.WORDS.concat(Quest.LONG));
  /* the first words go in their own order, whatever the difficulty */
  const wordAt = (nth, diff, rng, not, where) => met(Quest.FIRST[nth] || one(unseen(pool(diff).concat(Quest.FIRST).filter((w) => w !== not), where), rng), where);
  function spell(w, rng) {
    const all = w[0].split(''), given = Math.max(0, all.length - 4);
    return all.slice(given).map((v, i) => ({
      kind: 'letter', v, wrong: others(w[0], 2, rng), say: i ? [] : [...sayWord(w), 'Склади слово!'], word: w, end: given + i === all.length - 1,
      pic: w[1], slots: all.map((c, k) => (k < given + i ? c : '')), now: given + i,
    }));
  }
  /* a picture and its word with one letter gone */
  Quest.missing = function (diff, rng, not, nth) {
    const w = wordAt(nth, diff, rng, not, 'seen'), at = diff ? int(0, w[0].length - 1, rng) : 0, v = w[0][at];
    return {
      kind: 'letter', v, wrong: others(w[0], 2, rng), say: [at ? 'Склади слово!' : 'Яка перша літера?'], word: w, end: true,
      pic: w[1], slots: w[0].split('').map((c, i) => (i === at ? '' : c)), now: at,
    };
  };
  /* the word is written, the bubbles are pictures: read it */
  const PIC_LIKE = { '👵': '👩', '🐱': '🦁', '👴': '👨' };           // too much alike to stand side by side
  Quest.read = function (diff, rng, not) {
    const list = pool(Math.min(diff, 4)).concat(Quest.FIRST.slice(0, 3)), w = met(one(unseen(list.filter((x) => x !== not), 'seen'), rng), 'seen');
    /* later the wrong word starts with the same letter, if there is one */
    const alike = (x) => PIC_LIKE[x[1]] === w[1] || PIC_LIKE[w[1]] === x[1];
    const rest = shuffled(list.filter((x) => x !== w && !alike(x)), rng);
    if (diff > 2) rest.sort((a, b) => (b[0][0] === w[0][0]) - (a[0][0] === w[0][0]));
    return { kind: 'read', v: w[1], wrong: [rest[0][1], rest[1][1]], say: ['Прочитай слово!'], word: w, end: true, slots: w[0].split(''), now: -1 };
  };

  /* ---- what goes with what ---- */
  Quest.match = function (diff, rng, not) {
    const p = one(Quest.PAIRS.concat(diff > 1 ? Quest.LINKS : []).filter((x) => x[0] !== not), rng);
    return { kind: 'logic', v: p[1], wrong: shuffled(Array.from(p[2].replace(/\uFE0F/g, '')), rng).slice(0, 2).map(emoji), say: [p[3] || 'Знайди пару!'], pic: p[0], slots: [''], now: 0, end: true };
  };
  /* these need the variation selector to come out in colour */
  const emoji = (c) => ('☂✂'.includes(c) || c === '🕶' || c === '🛏' ? c + '\uFE0F' : c);

  /* ---- what comes next in the row ---- */
  const PATTERNS = [['AB'], ['AB', 'AAB'], ['AAB', 'ABB', 'ABC'], ['ABC', 'ABB', 'AABB'], ['ABC', 'AABB', 'ABAC'], ['ABAC', 'ABCB', 'AABC']];
  const TILES = ['🍎🍌🍇', '🚗🚒🚜', '⭐🌙☁', '🐱🐶🐰', '⚽🏀🎈', '🌻🌷🌳', '🔴🔵⚫', '🚂🚁🚀'];
  Quest.pattern = function (diff, rng, not) {
    const p = one(PATTERNS[diff], rng), len = Math.max(5, p.length + 3);
    const set = one(TILES.filter((x) => x !== not), rng), t = shuffled(Array.from(set), rng).map((c) => (c === '☁' ? '☁️' : c));
    const row = Array.from({ length: len }, (_, i) => t['ABC'.indexOf(p[i % p.length])]);
    return [len - 2, len - 1].map((now) => ({
      kind: 'logic', v: row[now], wrong: shuffled(t.filter((c) => c !== row[now]), rng), say: now === len - 2 ? ['Далі йде...'] : [], tiles: t, set,
      slots: row.map((c, i) => (i < now ? c : '')), now, end: now === len - 1, period: p.length,
    }));
  };

  /* ---- rows of numbers: up to ten, now and then up to twenty ---- */
  const STEPS = Quest.STEPS = [[1], [1, -1], [1, -1, 2], [-1, 2, -2], [2, -2, -1], [2, -2, -1]];
  Quest.chain = function (diff, rng, far) {
    const step = one(STEPS[diff], rng), span = Math.abs(step) * 4;
    const low = far ? int(7, 20 - span, rng) : int(1, 10 - span, rng), first = step > 0 ? low : low + span;
    return { step, list: Array.from({ length: 5 }, (_, i) => first + step * i) };
  };
  function rowOf(diff, rng, far) {
    const c = fresh(() => Quest.chain(diff, rng, far), (x) => x.list.join());
    return [3, 4].map((now) => ({
      kind: 'number', v: String(c.list[now]), wrong: near(c.list[now], 2, rng), say: now === 3 ? ['Яка цифра йде далі?'] : [], step: c.step, end: now === 4,
      slots: c.list.map((x, i) => (i < now ? String(x) : '')), now,
    }));
  }

  /* ---- for later races: other ways to think, not bigger numbers ---- */
  /* who says so */
  const VOICES = [['🐮', 'МУ-У', 'Хто сказав му-у?', 'Корівка каже: му-у!'], ['🐑', 'БЕ-Е', 'Хто сказав бе-е?', 'Овечка каже: бе-е!'], ['🐔', 'КО-КО', 'Хто сказав ко-ко-ко?', 'Курочка каже: ко-ко-ко!'],
    ['🐷', 'ХРЮ-ХРЮ', 'Хто сказав хрю-хрю?', 'Поросятко каже: хрю-хрю!'], ['🐐', 'МЕ-Е', 'Хто сказав ме-е?', 'Козеня каже: ме-е!'], ['🐰', 'СТРИБ', 'Хто сказав стриб-стриб?', 'Зайчик стрибає: стриб-стриб!']];
  Quest.sound = function (diff, rng) {
    const p = one(VOICES, rng), like = { '🐐': '🐑', '🐑': '🐐' }[p[0]]; // too much alike
    const rest = shuffled(VOICES.map((x) => x[0]).concat('🐱', '🐶').filter((x) => x !== p[0] && x !== like), rng);
    return { kind: 'logic', v: p[0], wrong: rest.slice(0, 2), say: [p[2]], after: [p[3]], text: '👂 ' + p[1], end: true };
  };
  /* three of a kind: which one belongs with them */
  const GROUPS = ['🐱🐶🐰🐻🦊🐮🐷', '🍎🍌🍇🍐🍓🍒', '🚗🚌🚒🚜🚕🚓', '👕👖🧦👗🧢🧤', '🌷🌻🌹🌼🌺', '⚽🏀🏐🎾'].map((s) => Array.from(s));
  Quest.fits = function (diff, rng) {
    const g = one(GROUPS, rng), mine = shuffled(g, rng), other = shuffled(GROUPS.filter((x) => x !== g), rng);
    return { kind: 'logic', v: mine[3], wrong: [one(other[0], rng), one(other[1], rng)], say: ['Що сюди підходить?'], slots: [mine[0], mine[1], mine[2], ''], now: 3, group: g, end: true };
  };
  /* whose shadow is on the card */
  const SHADES = ['🐘', '🦒', '🐇', '🐓', '🐢', '🦆', '🐈', '🐬', '🚜', '🚲', '🌵', '🔑', '🍌', '🍐', '🍄', '🚀'];
  Quest.shadow = function (diff, rng) {
    const [v, a, b] = shuffled(SHADES, rng);
    return { kind: 'logic', v, wrong: [a, b], say: ['Знайди пару!'], shade: v, slots: [''], now: 0, end: true };
  };
  /* only the picture is there: which letter does its name begin with */
  Quest.first = function (diff, rng) {
    const w = met(one(unseen(pool(Math.min(diff, 4)).concat(Quest.FIRST).filter((x) => Quest.wordKey(x)), 'seen'), rng), 'seen');
    return { kind: 'letter', v: w[0][0], wrong: others(w[0], 2, rng), say: [...sayWord(w), 'Яка перша літера?'], after: sayWord(w), word: w, pic: w[1], slots: [''], now: 0, end: false };
  };
  /* a mixed crowd: count only the ones shown below it */
  const CROWD = ['🍎', '⚽', '🎈', '🚗', '🐟', '🌻', '🐞', '🍌'];
  Quest.mix = function (diff, rng) {
    const [pic, a, b] = shuffled(CROWD, rng), n = int(2, 6, rng), more = int(2, Math.min(4, 10 - n), rng);
    const row = shuffled(Array.from({ length: n + more }, (_, i) => (i < n ? pic : i % 2 && diff > 2 ? b : a)), rng);
    return { kind: 'number', v: String(n), wrong: near(n, 2, rng), say: ['Порахуй і знайди цифру!'], count: row.length, row, pic, slots: [], end: true };
  };
  /* more or less than this one */
  Quest.more = function (diff, rng) {
    const up = rng() < 0.5, m = up ? int(3, 8, rng) : int(4, 9, rng);
    const right = up ? int(m + 1, 10, rng) : int(1, m - 1, rng), rest = shuffled(Array.from({ length: 10 }, (_, i) => i + 1).filter((x) => (up ? x < m : x > m)), rng);
    const wrong = rest.concat(m).slice(0, 2);
    return { kind: 'number', v: String(right), wrong: wrong.map(String), say: [up ? 'Більше!' : 'Менше!', m + '!'], than: m, up, text: '? ' + (up ? '>' : '<') + ' ' + m, end: true };
  };
  const four = (make, id) => (diff, rng) => [0, 1, 2, 3].map(() => fresh(() => make(diff, rng), id));

  const riddle = (diff, rng) => fresh(() => Quest.match(diff, rng), (q) => q.pic);

  /* four questions of one kind */
  const SETS = {
    word(diff, rng, opts) {
      const w = wordAt(opts.words || 0, diff, rng, null, 'spell'), list = spell(w, rng);
      if (list.length < 4) list.push(Quest.read(diff, rng, w));
      return list;
    },
    read(diff, rng) { const a = []; while (a.length < 4) { const q = Quest.read(diff, rng); if (!a.some((x) => x.word === q.word)) a.push(q); } return a; },
    match(diff, rng) { return [0, 1, 2, 3].map(() => riddle(diff, rng)); },
    pattern(diff, rng) { const a = Quest.pattern(diff, rng); return a.concat(Quest.pattern(diff, rng, a[0].set)); },
    steps(diff, rng) { return rowOf(diff, rng, false).concat(rowOf(diff, rng, diff > 3 && rng() < 0.4)); },
    sums(diff, rng) { return [0, 1, 2, 3].map(() => fresh(() => Quest.sum(diff, rng), (q) => q.text)); },
    sound: four(Quest.sound, (q) => q.text),
    fits: four(Quest.fits, (q) => q.v),
    shadow: four(Quest.shadow, (q) => q.shade),
    first: (diff, rng) => [0, 1, 2, 3].map(() => Quest.first(diff, rng)),
    mix: four(Quest.mix, (q) => q.pic),
    more: four(Quest.more, (q) => q.text),
  };
  const NUMBERS = ['steps', 'sums', 'mix', 'more'], LETTERS = ['word', 'read', 'first'];
  /* Numbers take three sets out of ten. Five races, fourteen vehicles: they never fall in step. */
  Quest.RACES = [['word', 'match'], ['sums', 'pattern'], ['word', 'read'], ['steps', 'match'], ['read', 'sums']];

  /* From the eleventh race on there is more to meet: eleven races, still out of step with the vehicles. */
  Quest.LATER = [['word', 'fits'], ['sums', 'shadow'], ['read', 'sound'], ['first', 'mix'], ['word', 'pattern'], ['steps', 'fits'], ['read', 'match'], ['sums', 'sound'], ['word', 'shadow'], ['more', 'first'], ['read', 'pattern']];
  Quest.sets = (level) => (level < 10 ? Quest.RACES[level % 5] : Quest.LATER[(level - 10) % 11]);

  /* opts: numbers and letters switched off (false), words — how many words were spelled so far */
  Quest.create = function (level, diff, opts, rng) {
    rng = rng || Math.random;
    asked.clear();
    const spare = level < 10 ? ['match', 'pattern'] : ['match', 'pattern', 'fits', 'shadow'];
    const sets = Quest.sets(level).map((k, i) => ((opts.numbers === false && NUMBERS.includes(k)) || (opts.letters === false && LETTERS.includes(k)) ? spare[(i + level) % spare.length] : k));
    const list = [];
    sets.forEach((k) => list.push(...SETS[k](diff, rng, opts), { kind: 'bonus', v: '⭐', wrong: [], say: ['Стрибай на батуті!'] }));
    return { sets, list, words: sets.filter((k) => k === 'word').length };
  };

  /* The stop in the middle of a race: three balloons, no hurry. */
  Quest.quiz = function (level, diff, opts, rng) {
    rng = rng || Math.random;
    const kinds = [opts.letters !== false && 'letter', opts.numbers !== false && 'count', opts.letters !== false && 'letter', 'match'].filter(Boolean), kind = kinds[level % kinds.length];
    if (kind === 'letter') return Quest.missing(diff, rng);
    if (kind === 'match') return riddle(diff, rng);
    const n = int(3 + Math.min(3, diff), 6 + Math.min(4, diff), rng);
    return { kind: 'number', v: String(n), wrong: near(n, 2, rng), say: ['Порахуй і знайди цифру!'], count: n, pic: one(['🍎', '⚽', '🎈', '🚗', '🐟'], rng) };
  };

  /* The finish row: a number or a letter is lost. */
  Quest.gate = function (level, diff, opts, rng) {
    rng = rng || Math.random;
    if (opts.letters === false && opts.numbers === false) return null;
    if (opts.numbers === false || (opts.letters !== false && level % 2 === 0)) {
      const q = Quest.missing(Math.max(1, diff), rng, null, (opts.words || 0) < 2 ? opts.words || 0 : undefined);
      return Object.assign(q, { seq: q.word[0].split(''), slot: q.now });
    }
    const c = fresh(() => Quest.chain(diff, rng), (x) => x.list.join()), slot = int(1, 4, rng), v = c.list[slot];
    return { kind: 'number', seq: c.list, slot, v: String(v), wrong: near(v, 2, rng), step: c.step, say: [slot === 4 ? 'Яка цифра йде далі?' : 'Ой! Цифра загубилась! Яка це цифра?'] };
  };

  root.Quest = Quest;
  if (typeof module !== 'undefined' && module.exports) module.exports = Quest;
})(typeof window !== 'undefined' ? window : {});
