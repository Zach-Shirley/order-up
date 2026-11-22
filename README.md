# Order Up

**Play it: https://order-up-game.vercel.app**

**Status: Playable v1.1.** The full loop works on desktop and phone: endless days, scoring, saved high score, reactions, music and the notepad. Zach has play-tested the first build once; the difficulty ramp was slowed after that test and has not been replayed yet.

Order Up is a short-term-memory game set at a sandwich counter. A customer walks up and calls out an order ("Rye, turkey, swiss, pickle, mustard."). Then the order disappears and they step away. When they come back, you build the sandwich from memory. Later days overlap customers, so you're holding several orders at once and serving whoever comes back first. It tests juggling, not raw capacity.

Get it wrong and they react. One missing pickle gets a shrug. The wrong meat gets bugged-out veiny eyes and a jaw that drops past their chin. The wrong meat on the wrong bread gets a full meltdown: red face, steam from the ears, screaming, hat flying off and a kettle whistle.

<img src="docs/desktop.jpg" alt="Order Up on desktop: a customer in a cap reads out an order in a speech bubble; the ingredient buttons and notepad are on the right" width="720">

<img src="docs/reactions.jpg" alt="Three procedurally generated customers in six expressions each, from waiting and perfect to wrong meat and meltdown" width="720">

<img src="docs/phone.jpg" alt="Order Up on a phone: the order bubble at the top, the notepad sheet open with scribbled letters, and ingredient buttons below" width="300">

## How to play

1. A customer reads out their order: bread, meat, cheese (or "no cheese"), toppings and maybe a sauce. Tap **Got it** (or press Enter) once you've memorised it, or wait for the timer.
2. They step away and wait. Their face goes up on the ticket rail with no order on it.
3. When someone comes back, tap ingredients to build their sandwich, then **Serve**. Tap an ingredient again to take it off.
4. **Notepad:** scribble anything that helps you remember (initials, shapes, arrows) with a mouse, pen or finger. On desktop it sits under the ingredients. On phones and tablets, tap **✏️ Notes** to slide it over the counter. **Wipe** clears it. It never clears itself.

Keys: `Enter` serves (or skips the order timer), `Backspace` clears the sandwich, `M` mutes.

### Scoring

| Result | What counts | Points | Life |
| --- | --- | --- | --- |
| Perfect | Everything right, in any tap order | 100 + speed bonus (up to 50, gone after 15 s), times your streak multiplier (+0.25 for each perfect in a row, up to 2x) | |
| One slip | Severity 1, e.g. one topping or sauce missing or extra | 40 | |
| Upset | Severity 2–3, e.g. wrong cheese | 10 | |
| Outraged | Severity 4–6, e.g. wrong meat | 0 | −1 |
| Meltdown | Severity 7+, e.g. wrong meat and bread | 0 | −1 |

Severity adds up per mistake. Wrong meat costs 4, wrong bread 3, forgetting one meat of a double 3, an extra meat 2, cheese mistakes 2 each, and sauce or topping mistakes 1 each. You have 3 lives and earn one back at the end of each day. Each finished day pays 100 × day, doubled if nobody stormed out. Your best score and best day are saved in the browser.

### How difficulty grows

Each day adds **one** new idea, so you never learn two things at once:

| Day | Customers | Orders held at once | The one new thing |
| --- | --- | --- | --- |
| 1 | 4 | 1 | The basics: 3 breads, 3 meats, 2 cheeses, 3 toppings; up to 1 topping, no sauce |
| 2 | 5 | 2 | Two orders to remember at once (same small menu) |
| 3 | 5 | 2 | Rare **doubles** ("turkey and ham") and the rare **"ALL the toppings!"** (1 in 16) |
| 4 | 6 | 2 | Sauces: mayo, mustard |
| 5 | 6 | 2 | Salami, provolone, onion; up to 2 toppings |
| 6 | 7 | 2 | Customers come back **in any order** |
| 7 | 7 | 2 | Listen for **"no cheese"** |
| 8 | 8 | 3 | Three orders at once |
| 9 | 8 | 3 | Sourdough, chicken, pepper jack, peppers, chipotle |
| 10 | 9 | 3 | Avocado; up to 3 toppings |
| 12+ | 10 | 4 | Four orders at once |

From day 3, the meat, cheese and sauce buttons stack, so you can tap two. Before that, tapping a second one swaps it. Orders stay on screen for 1.8 s plus a beat per ingredient. The beat starts at 1.55 s and shrinks by 0.05 s a day, down to 0.8 s. A three-item day-1 order gets about 6.5 s.

## Run it locally

```
npm install
npm run dev        # http://127.0.0.1:5351  (dev only: add ?day=5 to start on a later day)
npm test           # unit tests
npm run build      # type-check + production build into dist/
```

Vite and TypeScript with no framework or runtime dependencies: about 2,300 lines of TypeScript including tests. The faces, sandwiches, icons and all audio are generated in code.

| File | What it does |
| --- | --- |
| `src/orders.ts` | Day parameters, order generation, phrasing, reading time and the daily schedule of arrivals and returns |
| `src/compare.ts` | Compares the built sandwich with the order: mistakes, severity, tier and what the customer yells |
| `src/scoring.ts` | Points, streaks, lives and day bonus |
| `src/face.ts` | Procedural customers and their expressions |
| `src/sandwich.ts` | Draws the stacked sandwich and ingredient icons |
| `src/audio.ts` | Web Audio music loop and sound effects |
| `src/notepad.ts` | The drawing pad |
| `src/main.ts` | Game flow and UI |

## Verification

**Automated (Vitest, 49 tests, `npm test`):**
- Difficulty ramp: day 2 only adds a second order (same menu, same topping count, no sauce, same return order); no day from 2 to 14 introduces more than one kind of new challenge; difficulty never eases from one day to the next; reading time matches the formula.
- Order generation: only unlocked ingredients, in the right sections and in catalog order; topping counts per day; day 1 always has cheese and no sauce; doubles and "ALL the toppings" never appear before day 3 and show up at about the intended rates afterwards (sampled over 4,000 orders); seeded runs are deterministic; held orders are never identical.
- Phrasing: counter-style text, "and" for doubles, "no cheese", "ALL the toppings!", and longer reading time for bigger orders.
- Daily schedule, over 50 seeds per day: everyone orders once and returns once, after ordering, never above the hold cap, at least two orders held whenever the day allows it, the cap is actually reached on harder days, and returns are first-in-first-out before day 3.
- Severity: perfect regardless of tap order; wrong meat → outraged; wrong meat and bread → meltdown; topping slips are minor; cheese and sauce wrong, missing and extra; missing bread or meat; an empty plate; doubles (any order, a forgotten second meat, an extra meat, one right and one wrong); the "ALL the toppings" order; severity only ever rising as more goes wrong; and the tier cut points.
- Reaction lines name the actual mistake ("HAM?! I SAID TURKEY!"). Scoring covers the speed bonus, streak cap, each tier's points and lives, the day bonus and the life refill.

**Checked by hand in a browser** (the Chromium-based in-app browser, at 1280×800 and an emulated 375×812 phone):
- Title screen, how-to-play, day intro, a full day 1 with five perfect serves (score maths checked against the formula), the day summary and bonus, day 2, three wrong-meat serves down to game over, the saved high score and play again. (This full-loop run was on the first, steeper difficulty curve; the gentler ramp after Zach's play test is covered by unit tests and spot checks of later days.)
- Every reaction tier on real customers, including the hat flying off, steam, the stage shake, and the "Wanted:" recap after a mistake. Doubles and "ALL the toppings!" appearing on days 3–6, plus "Where's the CHICKEN?! I said BOTH!" when the second meat was left off.
- Drawing on the notepad with mouse drags on desktop and in the phone sheet, plus Wipe and Hide.
- Layout with the full 22-ingredient menu: every section on one line with the notepad running to the bottom of the screen at 1440×900 and 1280×720, and on an emulated 375×812 phone the page fits with no scrolling.
- The mute button, which persists across reloads. The production build contains none of the dev-only test hooks.

**Never tested:** what the music and sound effects actually sound like. The audio code ran without errors, but no human has listened to it yet. Also untested: real phones and touch input on actual devices, Safari and Firefox, screen readers, and real players. The difficulty curve past day 6 rests on reasoning, not play.

## Known limitations

- Balance is on its second pass. After Zach's first play test (day 2 felt "hellish"), the ramp was slowed to one new idea per day and reading time went up about 1.4x. Later days still need real players.
- The notepad is a convenience that makes the memory test easier. That is intentional; it has no effect on scoring.
- On phones, the open notepad sheet covers the customer's face. Hide it to watch them react.
- Colour isn't the only signal (ingredients are labelled), but there is no high-contrast mode, and the reaction animations stop only when your system's reduce-motion setting is on.
- Scores live in your browser's localStorage, so clearing site data resets them.
- The display font loads from Google Fonts. With no connection, a rounded system font is used instead.

## Story

Zach picked the concept from a few game ideas: a sandwich counter where customers call out an order, walk off, and come back, with later days overlapping customers so it tests juggling memory rather than raw capacity. He asked for customers who react ridiculously to wrong orders, scaled to how wrong they are; for original, indie-looking procedural faces that don't resemble any existing game's style; and for simple food or indie background music with a mute button and a few sound effects.

Partway through the build, he added two more requests. One was a notepad you can draw on to help you remember. The other was letting people order more than one thing from a section from day 3 on, including a rare customer who orders every topping, "because that'd be funny". After playing it, he found day 2 far too hard because it added a second customer and a bigger menu at once. He asked for a slower ramp, a little more reading time, a thicker marker, a notepad that fills the screen, and each menu section on one line. An AI coding agent built, tested and deployed the game in one session.

## AI assistance and Zach's role

AI coding agents built this game. Zach directed it.

- **Zach decided** the concept and the core loop (order, leave, return, build from memory; overlapping customers later); over-the-top reactions scaled to how wrong the order is; original procedural faces; simple background music with mute and sound effects; the drawing notepad; and multi-item orders from day 3, including the rare everything order. **He play-tested** the first build and asked for the slower ramp, about 1.4x the reading time, a thicker marker, a full-height notepad and one-line menu sections.
- **The planning chat (Claude, in Zach's Foundry hub)** turned that into the build brief and the publication requirements.
- **A Claude Code agent (Claude Opus 5.5)** wrote all the code, tests, art, music and README; checked the game in a browser at desktop and phone widths; and deployed it. It chose the scoring model, the severity weights and tiers, the ingredient catalog and the difficulty curve. It also made these choices:
  - The face style: flat fills knocked slightly off their ink outlines, like a misregistered print, with five head shapes and mix-and-match features.
  - On phones, the notepad became a slide-over sheet so nothing needs scrolling.
  - Doubles became "turkey and ham", and an extra meat counts as a smaller mistake than a swapped meat.
  - The rate for "ALL the toppings" is 1 in 16.
- **Not yet done by Zach:** a play test of the rebalanced ramp, listening to the music on purpose, and a check on real phones.

## Attribution

- **Music and sound effects:** original, synthesised live in the browser with the Web Audio API (`src/audio.ts`). The loop is a swung four-chord deli shuffle with walking bass, keys, a marimba hook and brushes. There are no audio files or third-party recordings.
- **Font:** [Lilita One](https://fonts.google.com/specimen/Lilita+One) by Juan Montoreano, loaded from Google Fonts under the SIL Open Font License 1.1.
- **Art:** the faces, sandwiches, ingredient icons and favicon are hand-written SVG generated in code. There are no third-party images.
- **Dev dependencies:** Vite, TypeScript and Vitest.

## Deployment

Hosted on Vercel at https://order-up-game.vercel.app. Pushes to `main` auto-deploy through Vercel Git integration. Manual deploy: `vercel deploy --prod` from a linked checkout.

## License

No license. All rights reserved; source is public to read.
