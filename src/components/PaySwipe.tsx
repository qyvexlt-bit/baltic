'use client';
import { useRouter } from 'next/navigation';

/** Kortelė pervažiuoja per ekraną, už jos užsitraukia uždanga, o po ja atsidaro mokėjimo puslapis. */
function swipe(label: string, price: string, go: () => void) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  const root = document.createElement('div');
  root.className = 'swipe';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<span class="swipe-wipe"></span><span class="swipe-card"><b>BALTICRP</b><i></i><div><span></span><span></span></div></span>';
  const [a, b] = Array.from(root.querySelectorAll('.swipe-card div span'));
  a.textContent = label;
  b.textContent = price;
  document.body.appendChild(root);

  const w = window.innerWidth;
  const skew = 'skewX(-10deg)';
  root.querySelector('.swipe-card')!.animate(
    [
      { transform: 'translateX(-320px) rotate(-10deg)' },
      { transform: `translateX(${w / 2 - 135}px) rotate(0deg)`, offset: 0.42 },
      { transform: `translateX(${w / 2 - 105}px) rotate(2deg)`, offset: 0.62 },
      { transform: `translateX(${w + 60}px) rotate(12deg)` },
    ],
    { duration: 1300, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' },
  );
  root.querySelector('.swipe-wipe')!.animate(
    [
      { transform: `translateX(-105%) ${skew}` },
      { transform: `translateX(0) ${skew}`, offset: 0.4 },
      { transform: `translateX(0) ${skew}`, offset: 0.68 },
      { transform: `translateX(105%) ${skew}` },
    ],
    { duration: 1500, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' },
  ).onfinish = () => root.remove();
  setTimeout(go, 700); // puslapis pakeičiamas, kol ekranas uždengtas
}

export function PayButton({ href, label, price, primary, disabled }: {
  href: string; label: string; price: string; primary?: boolean; disabled?: boolean;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`btn btn-sm ${primary ? 'btn-primary' : 'btn-ghost'}`}
      disabled={disabled}
      onClick={() => {
        if (document.querySelector('.swipe')) return; // nespaudžiam du kartus
        router.prefetch(href);
        swipe(label, price, () => router.push(href));
      }}
    >
      Pirkti
    </button>
  );
}
