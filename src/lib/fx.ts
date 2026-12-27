/** Naršyklės animacijos: krepšelis ir apmokėjimas. Veikia telefone ir kompiuteryje. */
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = (tag: string, cls: string, text = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};

/** Kibirkštys ir „+1“ nuo paspausto mygtuko. */
export function burst(from: HTMLElement) {
  navigator.vibrate?.(15);
  if (still()) return;
  const r = from.getBoundingClientRect();
  const box = el('div', 'fx-burst');
  box.style.left = `${r.left + r.width / 2}px`;
  box.style.top = `${r.top + r.height / 2}px`;
  for (let i = 0; i < 14; i++) {
    const p = el('i', '');
    const a = (i / 14) * Math.PI * 2;
    const d = 38 + (i % 3) * 18;
    p.style.setProperty('--x', `${Math.cos(a) * d}px`);
    p.style.setProperty('--y', `${Math.sin(a) * d}px`);
    box.appendChild(p);
  }
  box.appendChild(el('b', '', '+1'));
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 900);
}

/** Apačioje išlendanti juosta su nuoroda į krepšelį. */
let barTimer: ReturnType<typeof setTimeout>;
export function cartBar(open: () => void) {
  document.querySelector('.fx-bar')?.remove();
  clearTimeout(barTimer);
  const bar = el('div', 'fx-bar');
  bar.setAttribute('role', 'status');
  const go = el('button', 'btn btn-primary btn-sm', 'Peržiūrėti');
  go.onclick = () => { bar.remove(); open(); };
  bar.append(el('span', 'fx-tick', '✓'), el('span', 'fx-bar-t', 'Pridėta į krepšelį'), go, el('i', ''));
  document.body.appendChild(bar);
  barTimer = setTimeout(() => bar.remove(), 3200);
}

/** Viso ekrano apmokėjimo animacija: kortelė → krovimas → varnelė arba kryžiukas. */
export function payOverlay(title: string, amount: string) {
  const root = el('div', 'payfx');
  root.setAttribute('role', 'status');
  const card = el('div', 'payfx-card');
  const row = el('div', '');
  row.append(el('span', '', 'Suma'), el('strong', '', amount));
  card.append(el('b', '', 'BALTICRP'), el('i', ''), row);
  const ring = el('div', 'payfx-ring');
  ring.innerHTML = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23"/><path class="ok" d="M15 27l8 8 15-17"/><path class="bad" d="M18 18l16 16M34 18L18 34"/></svg>';
  const text = el('p', '', title);
  // kol vyksta mokėjimas, monetos byra iš kortelės į žiedą
  const coins = el('div', 'payfx-coins');
  for (let i = 0; i < 7; i++) {
    const c = el('i', '');
    c.style.setProperty('--i', String(i));
    coins.appendChild(c);
  }
  const bar = el('div', 'payfx-bar');
  bar.appendChild(el('i', ''));
  root.append(card, coins, ring, text, bar);
  document.body.appendChild(root);
  const started = Date.now();
  const close = () => { root.classList.add('out'); setTimeout(() => root.remove(), 350); };
  return {
    close,
    /** Rodo rezultatą (ne anksčiau nei po 0,9 s, kad animacija nemirksėtų). */
    done(ok: boolean, message: string) {
      setTimeout(() => {
        root.classList.add(ok ? 'is-ok' : 'is-bad');
        text.textContent = message;
        root.onclick = close;
        if (ok && !still()) celebrate(root);
        setTimeout(close, ok ? 2600 : 2800);
      }, Math.max(0, 1400 - (Date.now() - started)));
    },
  };
}

/** Sėkmingas pirkimas: bangos, konfeti ir nuvažiuojantis sunkvežimis su pirkiniais. */
function celebrate(root: HTMLElement) {
  navigator.vibrate?.([20, 60, 40]);
  for (let i = 0; i < 3; i++) {
    const w = el('span', 'payfx-wave');
    w.style.animationDelay = `${i * 0.18}s`;
    root.appendChild(w);
  }
  const colors = ['#22c55e', '#f5b301', '#3b82f6', '#c084fc', '#fff'];
  for (let i = 0; i < 90; i++) {
    const p = el('span', 'payfx-bit');
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 320;
    p.style.setProperty('--x', `${Math.cos(a) * d}px`);
    p.style.setProperty('--y', `${Math.sin(a) * d}px`);
    p.style.setProperty('--r', `${Math.random() * 900 - 450}deg`);
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.15}s`;
    root.appendChild(p);
  }
  root.appendChild(el('span', 'payfx-truck', '📦📦🚚'));
}

/** Perėjimas į mokėjimo puslapį. */
export function goToPayment(amount: string, go: () => void, title = 'Ruošiam mokėjimą…') {
  if (still()) return go();
  if (document.querySelector('.payfx')) return; // nespaudžiam du kartus
  const fx = payOverlay(title, amount);
  setTimeout(go, 650);
  setTimeout(fx.close, 1400);
}
