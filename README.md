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

- Every race is a quest of ten questions, shown on a card under the stars:
  spell two words, continue rows of numbers up to 50 (steps of 1, 2, 3, 5…,
  forwards and backwards), find the missing letter, or solve sums up to 20.
- For each question two bubbles come, one low and one high. Drive under or
  jump up to the right one. A wrong one just bursts and the question returns;
  after two misses the right one turns gold.
- After five stars three big balloons ask something else (count a crowd, a
  sum, a letter). Tapping the right one gives a turbo boost.
- After ten stars a row of five numbers with a gap leads to the party.
- A race with at most two mistakes makes the next one harder, six or more
  make it easier. Numbers above ten have no recording, so they are only shown.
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

The game lives in `index.html`, the questions in `quest.js`; `node tests/quest.test.js` checks them and the voice. Serve it with any static server:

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
