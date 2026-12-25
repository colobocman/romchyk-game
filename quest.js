/* Quest maker for «Великі Перегони»: what each race asks. Pure logic, no
 * drawing, checked by tests/quest.test.js. A race is ten questions of one
 * kind; the vehicle answers by driving under or jumping up to a bubble. */
(function (root) {
  'use strict';
  const Quest = {};

  /* word, picture, recording (when it is not «Слово!») */
  Quest.WORDS = [
    ['СОВА', '🦉'], ['ВОВК', '🐺'], ['СЛОН', '🐘'], ['ВОДА', '💧'], ['МОРЕ', '🌊', 'Море'], ['МАЯК', '🗼', 'Маяк'], ['ГОРИ', '⛰️', 'Гори'], ['ЗИМА', '❄️'], ['ДЖИП', '🚙', 'Джип'],
    ['ЛІТАК', '✈️'], ['КАВУН', '🍉'], ['ЛИМОН', '🍋'], ['АКУЛА', '🦈'], ['ТАКСІ', '🚕', 'Таксі'], ['ПОТЯГ', '🚂', 'Потяг'], ['КАТЕР', '🚤', 'Катер'], ['МІСТО', '🏙️', 'Місто'], ['ПЕСИК', '🐶', 'Песик'], ['КОТИК', '🐱', 'Котик'],
    ['РАКЕТА', '🚀'], ['КОРОВА', '🐮'], ['ДЕРЕВО', '🌳'], ['ЗАЙЧИК', '🐰', 'Зайчик'],
  ];
  Quest.wordKey = (w) => w[2] || w[0][0] + w[0].slice(1).toLowerCase() + '!';
  Quest.KINDS = ['word', 'steps', 'missing', 'sums'];
  Quest.TOP = 5;                                       // the hardest difficulty

  const int = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* numbers that look right but are not: neighbours, a ten off, a step off */
  function near(v, step, count, rng) {
    const s = Math.abs(step);
    const list = [v + 1, v - 1, v + 2, v - 2, ...(s > 2 ? [v + s - 1, v - s + 1] : []), ...(v > 12 ? [v - 10, v + 10] : [])];
    return [...new Set(shuffled(list, rng))].filter((x) => x >= 1 && x <= 50 && x !== v).slice(0, count).map(String);
  }
  const POPULAR = 'ОАМТНРСІКЛПЕВИДУЯЗБГЧ'.split('');
  const others = (word, count, rng) => shuffled(POPULAR.filter((c) => !word.includes(c)), rng).slice(0, count);

  /* one sum: within 10 at first, then to 20, «3 + ? = 12», three numbers */
  Quest.sum = function (diff, rng) {
    const top = [10, 12, 15, 18, 20, 20][diff];
    const kinds = [['plus', 'plus', 'minus'], ['plus', 'minus'], ['plus', 'minus', 'gap'], ['plus', 'minus', 'gap'], ['plus', 'minus', 'gap', 'three'], ['minus', 'gap', 'three']][diff];
    const kind = kinds[int(0, kinds.length - 1, rng)];
    let text, v, say = ['Скільки буде'];
    if (kind === 'minus') {
      const a = int(5, top, rng), b = int(2, Math.min(9, a - 1), rng);
      text = a + ' − ' + b + ' = ?'; v = a - b;
      if (a <= 10) say = ['Скільки буде', a + ' мінус', b + '?'];
    } else if (kind === 'three') {
      const a = int(2, 8, rng), b = int(2, 7, rng), c = int(1, 5, rng);
      text = a + ' + ' + b + ' + ' + c + ' = ?'; v = a + b + c;
    } else {
      const a = int(2, 9, rng), b = int(1, Math.min(9, top - a), rng);
      if (kind === 'gap') { text = a + ' + ? = ' + (a + b); v = b; say = ['Ой! Цифра загубилась! Яка це цифра?']; }
      else { text = a + ' + ' + b + ' = ?'; v = a + b; say = ['Скільки буде', a + ' плюс', b + '?']; }
    }
    return { kind: 'math', v: String(v), wrong: near(v, 1, 2, rng), say, text, done: text.replace('?', v) };
  };

  /* a picture and its word with one letter gone */
  Quest.missing = function (diff, rng, not) {
    const list = Quest.WORDS.filter((w) => w !== not && w[0].length <= 4 + diff);
    const w = list[int(0, list.length - 1, rng)], at = diff ? int(0, w[0].length - 1, rng) : 0, v = w[0][at];
    return {
      kind: 'letter', v, wrong: others(w[0], 2, rng), say: [at ? 'Склади слово!' : 'Яка перша літера?'], word: w, end: true,
      pic: w[1], slots: w[0].split('').map((c, i) => (i === at ? '' : c)), now: at,
    };
  };

  const STEPS = Quest.STEPS = [[2, 1, 5], [2, 5, -1], [-1, 3, -2, 5], [3, -5, 4, -2], [4, -3, 6, -5], [6, 7, -4, -3]];
  Quest.chain = function (diff, len, rng) {
    const step = STEPS[diff][int(0, STEPS[diff].length - 1, rng)], s = Math.abs(step), span = s * (len - 1), grid = s === 5 ? 5 : 1;
    let first = step > 0 ? int(1, Math.floor((50 - span) / grid), rng) * grid : span + int(1, Math.floor((50 - span) / grid), rng) * grid;
    if (s === 2 && diff < 3) first = Math.max(step > 0 ? 2 : span + 2, first - first % 2);
    return { step, list: Array.from({ length: len }, (_, i) => first + step * i) };
  };

  /* Ten questions for a race. opts switches off numbers or letters. */
  Quest.create = function (level, diff, opts, rng) {
    rng = rng || Math.random;
    const kinds = Quest.KINDS.filter((k) => (k === 'steps' || k === 'sums' ? opts.numbers : opts.letters) !== false);
    const kind = kinds[level % kinds.length], list = [];
    if (kind === 'word') {
      const long = diff ? 6 : 5, a = shuffled(Quest.WORDS.filter((w) => w[0].length === long), rng);
      const b = long === 5 ? a.slice(1) : shuffled(Quest.WORDS.filter((w) => w[0].length === 4), rng);
      for (const w of [b[0], a[0]]) {
        w[0].split('').forEach((v, i) => list.push({
          kind: 'letter', v, wrong: others(w[0], 2, rng), say: i ? [] : [Quest.wordKey(w), 'Склади слово!'], word: w, end: i === w[0].length - 1,
          pic: w[1], slots: w[0].split('').map((c, k) => (k < i ? c : '')), now: i,
        }));
      }
    } else if (kind === 'steps') {
      for (let part = 0; part < 2; part++) {
        const c = Quest.chain(diff, 7, rng);
        for (let i = 2; i < 7; i++) list.push({
          kind: 'number', v: String(c.list[i]), wrong: near(c.list[i], c.step, 2, rng), say: i === 2 ? ['Яка цифра йде далі?'] : [], step: c.step, end: i === 6,
          pic: '', slots: c.list.map((x, k) => (k < i ? String(x) : '')), now: i,
        });
      }
    } else {
      let last = null;
      while (list.length < 10) {
        const q = kind === 'sums' ? Quest.sum(diff, rng) : Quest.missing(diff, rng, last);
        if (list.length && q.text && q.text === list[list.length - 1].text) continue;
        last = q.word || null;
        list.push(q);
      }
    }
    return { kind, list };
  };

  /* The stop in the middle of a race: three balloons, no hurry. */
  Quest.quiz = function (questKind, diff, opts, rng) {
    rng = rng || Math.random;
    const letters = opts.letters !== false && (opts.numbers === false || questKind === 'steps' || questKind === 'sums');
    if (letters) return Quest.missing(Math.max(1, diff), rng);
    if (rng() < 0.4) return Quest.sum(Math.min(Quest.TOP, diff + 1), rng);
    const n = int(8 + diff, 14 + diff, rng);
    return { kind: 'number', v: String(n), wrong: near(n, 1, 2, rng), say: ['Порахуй і знайди цифру!'], count: n, pic: ['🍎', '⚽', '🎈', '🚗', '🐟'][int(0, 4, rng)] };
  };

  /* The finish row: five numbers, one is lost. */
  Quest.gate = function (diff, rng) {
    rng = rng || Math.random;
    const c = Quest.chain(diff, 5, rng), slot = int(1, 4, rng), v = c.list[slot];
    return { seq: c.list, slot, v: String(v), wrong: near(v, c.step, 2, rng), say: [slot === 4 ? 'Яка цифра йде далі?' : 'Ой! Цифра загубилась! Яка це цифра?'] };
  };

  root.Quest = Quest;
  if (typeof module !== 'undefined' && module.exports) module.exports = Quest;
})(typeof window !== 'undefined' ? window : {});
