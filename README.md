# Order Up

**Play it: https://order-up-game.vercel.app** · also in the [Foundry Arcade](https://foundry-arcade.vercel.app/play/order-up/), where it installs as an app and plays offline.

**Status: Playable v2.1.** A full game loop on desktop and phone: endless career days with tips, a perk shop and a register that turns tips into points, a Daily Shift, regulars and other special customers, trophies, settings and pause. Zach has play-tested v1 and v2.0; v2.1 reworks the notepad, the shop and the peek from his v2.0 notes and has not been played by him yet.

Order Up is a short-term-memory game set at a sandwich counter. A customer walks up and calls out an order ("Rye, turkey, swiss, pickle, mustard."). Then the order disappears and they step away. When they come back, you build the sandwich from memory. Later days overlap customers, so you're holding several orders at once and serving whoever comes back first. It tests juggling, not raw capacity.

Get it wrong and they react. One missing pickle gets a shrug. The wrong meat gets bugged-out veiny eyes and a jaw that drops past their chin. The wrong meat on the wrong bread gets a full meltdown: red face, steam from the ears, screaming, hat flying off and a kettle whistle. Then they leave you a review.

<img src="docs/desktop.jpg" alt="Order Up on desktop: a bearded customer in a headband reads out a colour-coded order in a speech bubble, in front of a deli wall with a shelf and street window; on the right, the ingredient buttons, a Double-check button and the notepad, split by dashed lines into four sections, two of them scribbled on, each with a small wipe button" width="720">

<img src="docs/reactions.jpg" alt="Three procedurally generated customers, including a food critic with a monocle and a regular with a heart pin, each in six expressions from waiting to meltdown" width="720">

<img src="docs/receipt.jpg" alt="The end-of-day receipt: each customer stamped Perfect or Meltdown, the day's tips and bonus, two customer reviews, and notes about a new regular and a lost one" width="480"> <img src="docs/phone.jpg" alt="Order Up on a phone: a customer answers a double-check in a speech bubble (“Ooh, no. WHEAT bread.”) while the bread row is outlined in red; the ingredient buttons and the Clear, Check and Serve buttons are below" width="230">

## How to play

1. A customer reads out their order: bread, meat, cheese (or "no cheese"), toppings and maybe a sauce. Each word is underlined in the colour of its row on your counter. Tap **Got it** (or press Enter) once you've memorised it, or wait for the bar.
2. They step away. Their face and name go up on the ticket rail, with no order on it.
3. When someone comes back, tap ingredients to build their sandwich, then **Serve**. Tap an ingredient again to take it off.
4. They react, tip (or don't), and the next one walks up. Finish the day, read your receipt, spend or bank your tips, and open again tomorrow with one new thing to deal with.

**Double-check:** once a day for free (more with the shop perk), press **Double-check** while building and tap a row. The customer confirms that row ("Rye? Yep, that's right.") or corrects it ("Not quite. WHEAT bread."). It costs nothing but the seconds it takes.

**Notepad:** scribble anything that helps (initials, shapes, arrows) with a mouse, pen or finger. The page is split into sections by dashed lines, one per order you might be holding (rows on desktop, rows or columns on phones). Each section with ink gets a small **×** that wipes just that section, so you can clear a served order and keep the rest. There is also an eraser that rubs out whole strokes, **Undo** (which also takes back a wipe or an eraser swipe) and **Wipe all**. On desktop the notepad fills the space under the ingredients. On phones and tablets, tap **✏️ Notes** to slide it over the counter.

Keys: `Enter` serves (or skips the order timer), `Backspace` clears the sandwich, `Esc` or `P` pauses, `M` mutes, `E` switches between marker and eraser, `Ctrl+Z` undoes on the notepad.

### Modes

- **Start shift:** the career. Endless days, three lives, tips, the shop, regulars. Your best score and furthest day are saved. The run is saved after every order and every sandwich, so closing the tab costs nothing: **Carry on** on the title screen picks it up at the same day, score, lives and tips. Anyone who was still waiting for a sandwich has left (no points, no life lost, streak back to zero, and a smaller day bonus).
- **Daily Shift:** eight customers at mid-game difficulty, seeded from the date, so everyone gets the same shift. There are no lives and no perks: it is a pure score attack. You can copy a spoiler-free result to share. A new shift starts at local midnight.

### Scoring

| Result | What counts | Points | Tip | Life |
| --- | --- | --- | --- | --- |
| Perfect | Everything right, in any tap order | 100 + speed bonus (up to 50, gone after 15 s), times your streak multiplier (+0.25 for each perfect in a row, up to 2x) | $3, or $4 if quick | |
| One slip | Severity 1, e.g. one topping or sauce missing or extra | 40 | $1 | |
| Upset | Severity 2–3, e.g. wrong cheese | 10 | | |
| Outraged | Severity 4–6, e.g. wrong meat | 0 | | −1 |
| Meltdown | Severity 7+, e.g. wrong meat and bread | 0 | | −1 |

Severity adds up per mistake. Wrong meat costs 4, wrong bread 3, forgetting one meat of a double 3, an extra meat 2, cheese mistakes 2 each, and sauce or topping mistakes 1 each. You start with 3 lives and earn one back at the end of each day. Each finished day pays 100 × day, doubled if nobody stormed out.

### Customers

| Who | What's different |
| --- | --- |
| **Regulars** (♥) | Serve someone perfectly and they may come back on later days with the same order, tipping double. From their third visit they just say "The usual, please!" Remember it for +50 points and a bigger tip, or press **Remind me** for no bonus. Enrage a regular and they never return. |
| **Food critic** | Visits every third day from day 4. Double points and triple tips. Announced on the day's chalkboard. |
| **Mind-changers** (day 11+) | Say one thing, then correct it: "Wait, no. TURKEY, not ham!" Serve the corrected order. |
| **In a hurry** (day 13+) | A patience bar runs while you build (9 s plus 1.5 s per ingredient). When it empties, they get whatever is on the plate. |

### The shop and the register

After each day, tips either buy helpers for the rest of the run or go into **the register** as points. The register pays 20 + 5 × day points per dollar (45 on day 5, 70 on day 10), so saving tips for later is a real choice against spending them now. Tips left in the jar when the run ends are lost.

| Perk | Prices | What it does |
| --- | --- | --- |
| Double-Check (4 levels) | $15, $30, $50, $80 | One more free double-check a day per level (2 to 5; everyone gets 1). |
| "Speak Slowly" Sign (3) | $15, $35, $60 | Orders stay on screen 20% longer per level. |
| Bigger Tip Jar (4) | $10, $25, $45, $70 | Tips +25% per level, up to double. |
| Brass Service Bell (2) | $35, $75 | The streak multiplier climbs to x2.5, then x3, instead of stopping at x2. |
| Free Pickle Policy (2) | $20, $40 | A one-slip sandwich doesn't break your streak; at level 2 it also pays a full tip and 70 points. |
| Calming Tea (2) | $30, $65 | Once (then twice) a day, an outraged customer costs the tea instead of a life. |
| Comfy Shoes (2) | $35, $75 | One more life, permanently, per level. |
| Staff Cookie | $10, +$5 each time | One life back, right now. |

Everything costs $810 in total. In v2.0 it was $196 and Zach maxed it out by day 7 or 8. A rough model of a strong player who spends every dollar now finishes around day 16.

### How difficulty grows

Each day adds **one** new idea, so you never learn two things at once:

| Day | Customers | Orders held at once | The one new thing |
| --- | --- | --- | --- |
| 1 | 4 | 1 | The basics: 3 breads, 3 meats, 2 cheeses, 3 toppings; up to 1 topping, no sauce |
| 2 | 5 | 2 | Two orders to remember at once (same small menu) |
| 3 | 5 | 2 | Rare **doubles** ("turkey and ham") and the rare **"ALL the toppings!"** (1 in 16) |
| 4 | 6 | 2 | Sauces: mayo, mustard |
| 5 | 6 | 3 | Three orders at once |
| 6 | 7 | 3 | Customers come back **in any order** |
| 7 | 7 | 3 | Listen for **"no cheese"** |
| 8 | 8 | 3 | Salami, provolone, onion; up to 2 toppings |
| 9 | 8 | 3 | Sourdough, chicken, pepper jack, peppers, chipotle |
| 10 | 9 | 3 | Avocado; up to 3 toppings |
| 11 | 9 | 3 | Mind-changers |
| 12 | 10 | 4 | Four orders at once |
| 13+ | 10 | 4 | Customers in a hurry; after that, orders just flash by a little faster |

From day 3, the meat, cheese and sauce buttons stack, so you can tap two. Before that, tapping a second one swaps it. Orders stay on screen for 1.8 s plus a beat per ingredient. The beat starts at 1.55 s and shrinks by 0.05 s a day, down to 0.8 s.

### Trophies and settings

There are 19 trophies, from "Serve your first sandwich" to "Twelve perfect in a row", plus a few for spectacular failure ("Cause ten meltdowns"). Settings have separate music and sound-effect volumes, a calmer-reactions switch (no screen shake, confetti or flashing) and a button to erase saved progress. Everything is stored in your browser only.

## Run it locally

```
npm install
npm run dev        # http://127.0.0.1:5351
npm test           # unit tests
npm run build      # type-check + production build into dist/
```

Dev-only helpers, stripped from production builds: `?day=8` starts the career on a later day, `?cash=50` starts with tips, and `window.__t` in the console is a small driver that plays through the real page (`await __t.play()`).

Vite and TypeScript with no framework. The only runtime dependency is the self-hosted display font. About 5,000 lines of TypeScript including tests. The faces, sandwiches, scene, icons and all audio are generated in code.

| File | What it does |
| --- | --- |
| `src/orders.ts` | Day parameters, order generation, phrasing, reading time, mind-changes and the daily schedule of arrivals and returns |
| `src/compare.ts` | Compares the built sandwich with the order: mistakes, severity, tier and what the customer yells |
| `src/scoring.ts` | Points, streaks, tips, lives and how perks and special customers bend them |
| `src/cast.ts` | Who walks in today: regulars, the critic, mind-changers, rushers |
| `src/perks.ts` | The shop: prices, limits and effects |
| `src/progress.ts` | Lifetime stats and trophies |
| `src/reviews.ts` | Star ratings, review text and customer names |
| `src/daily.ts` | Daily Shift seed, numbering and share text |
| `src/storage.ts` | Saved data, with migration from v1 |
| `src/face.ts`, `src/sandwich.ts`, `src/scene.ts`, `src/icons.ts` | Procedural customers, the stacked sandwich, the deli wall and window, small icons |
| `src/audio.ts` | Web Audio music and sound effects |
| `src/clock.ts` | Game time that pauses with the tab and the pause menu |
| `src/game.ts`, `src/screens.ts`, `src/ui.ts`, `src/main.ts` | A day at the counter, every menu and card, shared DOM helpers, and the run loop |

## Verification

**Automated (Vitest, 103 tests, `npm test`):**
- **Orders:** only unlocked ingredients, in the right sections and catalog order; topping counts per day; doubles and "ALL the toppings" never before day 3 and at about the intended rates afterwards (4,000-order sample); seeded runs are deterministic; held orders are never identical; phrasing, colour tokens and reading time.
- **Difficulty ramp:** day 2 only adds a second order; no day from 2 to 18 introduces more than one kind of new challenge; difficulty never eases.
- **Daily schedule,** over 50 seeds per day: everyone orders once and returns once, after ordering, never above the hold cap, and the cap is really reached.
- **Severity and reactions:** every mistake type, doubles, the everything order, an empty plate, tier cut points, and reaction lines that name the actual mistake.
- **Scoring:** speed bonus, streak cap and the bell that raises it, tips, and each modifier (critic, regular, the usual, both Free Pickle Policy levels, Calming Tea, tip jar).
- **Shop:** price ladders, maxing out, refusing purchases you can't afford, the cookie and the extra life, per-level descriptions, the register's daily rate, and a total big enough to last past day 8.
- **Double-check:** a yes for a right row in any tap order, the right answer for a wrong one, "no cheese" and "ALL the toppings".
- **Notepad:** how a pad is split into sections at desktop and phone sizes, which section a stroke belongs to, and the eraser catching a stroke crossed by a fast swipe.
- **Cast:** one role per customer, at most two regulars, exactly one critic on critic days and never first in line, mind-changers and rushers only from their unlock days. A mind-changer's first version is always a real mistake if served.
- **Daily Shift:** the same date always deals the same shift; numbering across month ends; share text has no spoilers.
- **Reviews, trophies and saved data:** a line for every mistake type with no unfilled templates; trophies awarded once; v1 saves migrate; corrupt saves fall back to defaults.
- **Art:** 150 random customers render in every expression and role with no broken numbers; hats never sit on tall hair; a sandwich draws one layer per ingredient; the window's sky stays valid from morning to night.

**Played in a real browser** (headless Chromium through Playwright at 1280×800 and a 375×812 phone, plus the in-app browser; the dev driver presses the real buttons):
- **v2.1:** a day-5 run on desktop and phone: scribbling in two notepad sections, wiping one with its ×, undoing the wipe, erasing with a swipe; a double-check of a wrong bread row (the customer named the right bread, then a perfect serve) and the button running out; the shop with its register (banking $10 added exactly 10 × the day's rate) and buying perks into day 6, where the double-check count rose to 3. Then career days 1–2 (desktop and phone) and 11–13 again, with zero console errors. The notepad split was measured at five screen sizes and the phone shop and notepad header at 360, 375 and 414 px wide.
- Career days 1–2, 9 and 11–13 end to end with a mix of perfect, one-slip and meltdown sandwiches, with zero console errors: tutorial hints, the chalkboard intro, scoring against the formulas, tips into the jar, the receipt, reviews, a new regular and a lost one, the shop, game over and the saved best.
- In v2.0: Calming Tea absorbing a meltdown, a regular's "the usual" bonus, a mind-changer, a food critic (600 points and $12 for a perfect one at full streak), "ALL the toppings", and an in-a-hurry customer whose patience ran out.
- A full Daily Shift, its result card and the saved result on the title screen. Title, how to play, trophies, settings (volume and calmer reactions persist), pause, quit to title.
- Keyboard: Enter starts, continues and serves but never buys a shop item or overrides a focused button; pausing hides the order; quitting from pause still banks the score.
- Layout at six sizes from 360×640 to 1440×900 on days 1 and 10: nothing overflows sideways, and only the smallest phone with the full menu needs to scroll.
- **Live:** both deployed copies (Vercel and the Foundry Arcade) played a flawless day 1 on desktop and phone by reading the order text, with no console errors, no failed requests and no third-party requests. The Arcade copy also passes its install and offline check.
- An independent AI code review of the async game flow found 11 issues (the worst: Enter in the shop bought a perk; quitting from pause lost a new high score). All were fixed and re-checked.

**Never tested:** what the music and sound effects sound like (the audio code runs without errors, but the agent can't hear). Real phones and touch, Safari and Firefox, screen readers, and real players. The copy-result button on the Daily Shift was not exercised. Days past 13 and the long-run economy rest on reasoning and unit tests, not play.

## Known limitations

- Zach found v2.0's difficulty about right, but v2.1's prices, the register's rate and three held orders from day 5 are new guesses. The register is deliberately strong late in a run: a day's tips banked on day 15 can be worth as much as the day's sandwiches.
- The notepad and double-checks make the memory test easier on purpose. The "Pure Memory" trophy is for a day (5 or later) without either, but it only notices new strokes, not notes left over from the day before.
- A notepad stroke belongs to whichever section its centre falls in, so a long scribble across a dashed line is wiped with the section that holds most of it.
- On phones, the open notepad sheet covers the customer's face, and a very small phone (360×640) has to scroll a little once the full menu is unlocked.
- Colour is never the only signal (ingredients are labelled), but there is no high-contrast mode.
- Progress lives in your browser's localStorage. Clearing site data resets it, and it does not sync between the Vercel site and the Arcade copy.
- The Daily Shift uses your device's local date, so time zones roll over at different moments.

## Story

Zach picked the concept from a few game ideas: a sandwich counter where customers call out an order, walk off, and come back, with later days overlapping customers so it tests juggling memory rather than raw capacity. He asked for customers who react ridiculously to wrong orders, scaled to how wrong they are; for original, indie-looking procedural faces that don't resemble any existing game's style; and for simple food or indie background music with a mute button and a few sound effects.

During the first build he added a notepad you can draw on and multi-item orders from day 3, including a rare customer who orders every topping, "because that'd be funny". After playing it, he found day 2 far too hard because it added a second customer and a bigger menu at once, and asked for a slower ramp, more reading time, a thicker marker, a notepad that fills the screen, and each menu section on one line.

For v2 he asked for a long polishing pass: new art, screens, additions and balancing, built out to "good quality" on the agent's own definition. The agent took that to mean a reason to keep playing (tips, a shop, regulars, trophies, a daily shift), a scene and customers with some life in them, and tools that soften the difficulty he ran into.

After playing v2.0 he found the overall difficulty about right, with notes that became v2.1. Crossing things out on the notepad filled it up, and the only way to make room was to wipe the whole page and rewrite what you still needed. The shop could be maxed out by day 7 or 8, and most perks didn't matter much. He wanted a way to turn money into score. The peek's half-points penalty made it a last resort, and he suggested a free check instead, like asking "wheat, not white, right?". He also wanted more tip jar tiers and three overlapping customers more often from about day 5. He left the notepad design to the agent.

## AI assistance and Zach's role

AI coding agents built this game. Zach directed it.

- **Zach decided** the concept and the core loop; over-the-top reactions scaled to how wrong the order is; original procedural faces; background music with mute and sound effects; the drawing notepad; multi-item orders and the rare everything order. **He play-tested** v1 and asked for the slower ramp, about 1.4x the reading time, the bigger notepad and one-line menu sections. He then commissioned the v2 polish pass and left its contents to the agent. After playing v2.0 he asked for a way to clear part of the notepad, a deeper and more useful shop, a way to spend money on score, a penalty-free check instead of the peek, more tip jar tiers, and three overlapping customers from around day 5.
- **The planning chat (Claude, in Zach's Foundry hub)** turned the original idea into the build brief and the publication requirements.
- **Claude Code agents wrote all the code, tests, art, music and this README** (v1 with Claude Opus 5.5, v2 with Claude Fable 5.2), checked the game in a browser and deployed it. The agent chose the scoring model, severity weights, ingredient catalog and difficulty curve, and for v2 everything in the feature list: tips and the shop, regulars, the critic, mind-changers and rushers, the Daily Shift, trophies, reviews, the deli scene, colour-coded orders, voice blips, settings and pause. For v2.1 (Claude Opus 5.5) the agent designed the notepad sections, eraser and undo, the double-check, the new price ladders and the Brass Service Bell, and the register's rate.
- **Not yet done by Zach:** playing v2.1, listening to the music on purpose, and a check on real phones.

## Attribution

- **Music and sound effects:** original, synthesised live in the browser with the Web Audio API (`src/audio.ts`). The shift tune is a swung four-chord deli shuffle with walking bass, keys, a marimba hook and brushes; the menu tune is a slower take on the same chords. There are no audio files or third-party recordings.
- **Font:** [Lilita One](https://fonts.google.com/specimen/Lilita+One) by Juan Montoreano, SIL Open Font License 1.1, bundled through the [`@fontsource/lilita-one`](https://www.npmjs.com/package/@fontsource/lilita-one) package so the game works offline.
- **Art:** the faces, sandwiches, scene, icons and favicon are hand-written SVG generated in code. There are no third-party images.
- **Dev dependencies:** Vite, TypeScript and Vitest.

## Deployment

Hosted on Vercel at https://order-up-game.vercel.app. Pushes to `main` auto-deploy through Vercel Git integration. Manual deploy: `vercel deploy --prod` from a linked checkout. The Foundry Arcade builds its own copy from a pinned commit of this repo under `/play/order-up/`.

## License

No license. All rights reserved; source is public to read.
