/**
 * Dev-only test driver, loaded by main.ts only under `npm run dev` and stripped
 * from production builds. It plays the game through the real DOM so a browser
 * check can drive whole days: `await __t.play()` etc. from the console.
 */
const w = (ms: number) => new Promise((r) => setTimeout(r, ms));
const q = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);

interface Peeked {
  order: { bread: string; meats: string[]; cheeses: string[]; toppings: string[]; sauces: string[] };
  kind: string;
}
type Mode = 'perfect' | 'meat' | 'melt' | 'slip' | 'check' | 'stop' | 'wait';

const t = {
  /** How each upcoming sandwich should go; defaults to perfect when empty. */
  plan: [] as Mode[],
  log: [] as string[],
  /** Press "Remind me" for regulars who say "the usual". */
  remind: false,
  card(): string | null {
    const c = q('#modal.show') ?? q('#overlay.show');
    return c ? c.innerText.replace(/\n+/g, ' | ').slice(0, 300) : null;
  },
  async click(action: string): Promise<boolean> {
    for (let i = 0; i < 30; i++) {
      const b = q(`#modal.show [data-action="${action}"]`) ?? q(`#overlay.show [data-action="${action}"]`);
      if (b) {
        b.click();
        await w(700);
        return true;
      }
      await w(200);
    }
    return false;
  },
  /** Play until a card appears, a `stop` step is reached, or time runs out. */
  async play(maxMs = 38000): Promise<string> {
    const t0 = Date.now();
    const win = window as unknown as { __orderUp: Peeked | null };
    while (Date.now() - t0 < maxMs) {
      if (q('#overlay.show') || q('#modal.show')) return this.card()!;
      const got = q('#got-it')!;
      const remind = q('#remind')!;
      if (!q('#bubble')!.hidden && !got.hidden) {
        this.log.push(`${q('#bubble-tag')!.innerText.replace(/\n/g, ' ')}: ${q('#bubble-text')!.innerText}`);
        await w(260);
        (this.remind && !remind.hidden ? remind : got).click();
        await w(300);
        continue;
      }
      if (!q('#station')!.classList.contains('locked') && win.__orderUp) {
        const o = win.__orderUp.order;
        const mode = this.plan.shift() ?? 'perfect';
        if (mode === 'stop') return `building ${JSON.stringify(win.__orderUp)}`;
        if (mode === 'wait') {
          win.__orderUp = null;
          this.log.push('wait (let patience run out)');
          continue;
        }
        let ids = [o.bread, ...o.meats, ...o.cheeses, ...o.sauces, ...o.toppings];
        const wrongMeat = o.meats[0] === 'ham' ? 'turkey' : 'ham';
        if (mode === 'meat') ids = [o.bread, wrongMeat, ...o.cheeses];
        if (mode === 'melt') ids = [o.bread === 'rye' ? 'white' : 'rye', wrongMeat];
        if (mode === 'slip') ids = o.toppings.length ? ids.filter((id) => id !== o.toppings[0]) : [...ids, 'lettuce'];
        if (mode === 'check') {
          // Build it with the wrong bread, double-check the bread row, then fix it from the answer.
          const wrongBread = o.bread === 'rye' ? 'white' : 'rye';
          for (const id of [wrongBread, ...ids.slice(1)]) q(`.chip[data-id="${id}"]`)?.click();
          q('#peek')?.click();
          await w(200);
          q<HTMLElement>('.bin-row[data-cat="bread"] .chip')?.click();
          await w(500);
          this.log.push(`check: "${q('#bubble-text')!.innerText}"`);
          ids = [o.bread];
        }
        for (const id of ids) q(`.chip[data-id="${id}"]`)?.click();
        await w(350);
        const kind = win.__orderUp.kind;
        win.__orderUp = null;
        q('#serve')!.click();
        await w(900);
        this.log.push(`${mode} (${kind}) -> score ${q('#score')!.textContent} tips ${q('#tips')!.textContent} "${q('#bubble-text')!.innerText}"`);
        continue;
      }
      await w(120);
    }
    return 'timeout';
  },
};

(window as unknown as { __t: typeof t }).__t = t;
export {};
