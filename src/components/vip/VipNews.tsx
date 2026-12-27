import { INVENTORY_KG } from '@/lib/vip-shared';

const NEWS = [
  { icon: '🎒', title: 'Didesnis inventorius', text: `Elite – ${INVENTORY_KG.elite} kg, Legenda – ${INVENTORY_KG.legendary} kg.` },
  { icon: '🎁', title: 'Geresni rato prizai', text: 'Kreditų prizai nuo 100 kr., Legendai – iki 250 kr. Full tune ir numerių – iki 2.' },
  { icon: '🎡', title: 'Naujas rato sukimas', text: 'Nauja sukimosi ir laimėjimo animacija.' },
];

export function VipNews() {
  return (
    <section className="card pad2 vip-news">
      <h4>VIP naujienos <span className="badge gold">Nauja</span></h4>
      <div>
        {NEWS.map((n) => (
          <article key={n.title}><i aria-hidden>{n.icon}</i><p><b>{n.title}</b><small>{n.text}</small></p></article>
        ))}
      </div>
    </section>
  );
}
