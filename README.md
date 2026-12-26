# Romchyk: The Big Race (Ромчик: Великі Перегони)

A one-button browser game for a 5-year-old who loves cars, motorcycles,
drones, and his two huskies. No install, no build, no dependencies — a single
`index.html` that runs in any modern browser on iPhone, iPad, or Mac.

**Play it here: https://colobocman.github.io/romchyk-game/**

## How to play

- Tap anywhere on the screen (or press Space / Arrow Up on a keyboard).
- Ground vehicles: tap to jump (a second tap in the air gives a little
  double-jump). Flying vehicles: tap to fly up, release to float down.
- Ten stages rotate forever: race car (meadow) → motorcycle (sunset) →
  drone (rainbow sky) → fire truck (town) → tractor (farm) → helicopter
  (sea with sailboats) → train with numbered wagons (mountains) → police car
  (night city) → plane (above the clouds, hot-air balloons) → rocket (night
  space with moon and planets).
- Every 10 stars: confetti celebration with the whole family (Tato, Mama,
  Darynka, and both dogs), every tap launches a firework, then a gift box
  with the next vehicle: tap to open it, then tap one of three vehicles (the
  earned one glows in the middle) to drive it into the next level. The level
  and the choice are saved, so the game reopens on the same vehicle.
- There is no way to lose. Puddles just splash and slow you down for a
  moment, and every vehicle has its own funny obstacle: traffic cones that
  bounce away, a hay bale that bursts into straw, a cow that leaps over the
  train with a startled moo, grumpy thunderclouds, and crumbling asteroids.
- Every stage opens with a spoken 1-2-3 countdown, the lightning bolt (⚡)
  gives a turbo boost with wind streaks, the world gradually speeds up as
  stars are collected, and celebrations end with fireworks.

### The quest

- A race is ten stars: two sets of four questions and, after each set, a
  trampoline that throws the vehicle through an arc of stars. Five kinds of
  races take turns: spell a word, read a word and find its picture, sums, what
  goes with what (🐰 and 🥕), what comes next in a row of pictures or numbers.
- Words have three or four letters and start with МАМА, ТАТО, БАБА, РОМЧИК;
  a few five-letter ones come only at the hardest level.
- Sums stay within ten: two numbers first, three from the middle on. Dots
  under the sum can be counted at the easy levels and after a mistake.
- A friendly rival rides on the far side of the road: ahead at the start, passed
  with right answers, always second at the finish.
- Numbers are at most three sets out of ten and rarely go past ten.
- For each question two bubbles come, one low and one high. Drive under or
  jump up to the right one. A wrong one just bursts and the question returns;
  the voice asks again; after two misses the right one turns gold and the answer
  is said aloud, and the third time only the right bubble comes.
- After five stars three big balloons ask something else. Tapping the right
  one gives a turbo boost.
- After ten stars a word or a row of numbers with a gap leads to the party.
- Two races in a row with at most one mistake each make the next one a little
  harder, five mistakes make it easier.
- The previous version, for younger players, lives in `v1/` with its own
  progress (`romchyk-…` keys; this one uses `romchyk2-…`).

### Tap toys

- Tap the vehicle: it honks its own sound (beep, vroom, siren, choo-choo…).
- Tap a running husky: bark and floating hearts.
- Tap the sun or the moon: a giggle and fast-spinning sun rays.
- Bones call Sheila or Rey to run alongside. Gifts burst into sparkles.
  Three right answers in a row earn a rainbow trail and extra praise.

## Features

- Ukrainian voiceover from pre-recorded clips in `audio/`; no browser speech
  synthesis, not even as a fallback (a missing clip just shows its text).
- Procedural chiptune music and sound effects via WebAudio (no audio files).
- All graphics drawn in code on a canvas: parallax hills, smiling sun,
  rainbow, confetti, dust and sparkle particles.
- Responsive: works in landscape and portrait, mouse, touch, and keyboard.
- Mute button in the top-right corner.
- Works offline and can be added to the home screen (`sw.js`,
  `manifest.json`). Voice clips are kept once they have been played.

## Development

The game lives in `index.html`, the questions in `quest.js` (`RACES` for the first ten races, `LATER` with more kinds of tasks after them), the adventures between them (two per vehicle), the weather, seasons, passers-by and finish parties in `rides.js`; `node tests/quest.test.js` checks them and the voice, `node tests/play.test.js` plays whole races without a browser (always wrong, idle, at random, always right) and checks the difficulty and old saves. Serve it with any static server:

```sh
python3 -m http.server 8000
```

**Every release must bump `CACHE` in `sw.js`** (`rp-v1` → `rp-v2`…), otherwise
players keep the cached old version. All the games share one origin, so `sw.js`
may only delete caches that start with `rp-`.

See [docs/DESIGN.md](docs/DESIGN.md) for the game design notes.

## Статистика для батьків

Кнопка «📊 батькам» у меню (потримати секунду): час гри, рівні, букви й цифри, коли відкривали, спільно для чотирьох ігор.
Дані лишаються на пристрої. Код — `stats.js`, однаковий у чотирьох репозиторіях; оригінал у `romchyk-road/js/stats.js`.
