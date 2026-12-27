/** Aprašo admin redaguojamas lenteles. Naudoja bendras admin formas ir serverio veiksmai. */
export type FieldType = 'text' | 'textarea' | 'number' | 'decimal' | 'checkbox' | 'select' | 'url' | 'ref' | 'image' | 'gallery';

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  def?: string | number | boolean;
  help?: string;
  max?: number;
  options?: { value: string; label: string }[]; // select
  refTable?: string; // ref: kitos lentelės id
}

export interface Entity {
  key: string;
  table: string;
  title: string;
  fields: Field[];
  orderBy: string;
  summary: (row: Record<string, any>) => string;
}

export const EMOJI_NAMES = [
  'vip','ticket','support','success','lock','import','error','delete','help','report','compensation','bug','team',
  'creator','leader','staff','rename','quick','moreinfo','claim','unclaim','adduser','removeuser','warn','mute',
  'kick','ban','addstaff','rank','promote','demote','dismiss','undo',
];

export const ENTITIES: Record<string, Entity> = {
  categories: {
    key: 'categories',
    table: 'balticrp_shop_categories',
    title: 'Kategorija',
    orderBy: 'sort, id',
    summary: (r) => `${r.name} (/${r.slug})`,
    fields: [
      { name: 'name', label: 'Pavadinimas', type: 'text', required: true, max: 80 },
      { name: 'slug', label: 'Nuoroda (neprivaloma)', type: 'text', max: 48, help: 'Palik tuščią – bus sukurta iš pavadinimo' },
      { name: 'description', label: 'Aprašymas', type: 'text', max: 200 },
      { name: 'image_url', label: 'Kategorijos nuotrauka', type: 'image' },
      { name: 'sort', label: 'Eilės numeris', type: 'number', def: 0 },
      { name: 'enabled', label: 'Rodoma', type: 'checkbox', def: true },
    ],
  },
  products: {
    key: 'products',
    table: 'balticrp_shop_products',
    title: 'Prekė',
    orderBy: 'category_id, sort, id',
    summary: (r) => `${r.name} • ${r.price} kr.`,
    fields: [
      { name: 'name', label: 'Pavadinimas', type: 'text', required: true, max: 100 },
      { name: 'category_id', label: 'Kategorija', type: 'ref', refTable: 'balticrp_shop_categories', required: true },
      { name: 'price', label: 'Kaina (kreditais)', type: 'number', required: true, def: 0 },
      { name: 'type', label: 'Tipas', type: 'select', def: 'manual', options: [
        { value: 'vehicle', label: 'Automobilis (įrašomas į garažą automatiškai)' },
        { value: 'manual', label: 'Kita (išduoda administracija)' },
      ] },
      { name: 'model', label: 'Modelio spawn pavadinimas', type: 'text', max: 60, help: 'Tik automobiliams, pvz. adder' },
      { name: 'image_url', label: 'Prekės nuotrauka', type: 'image' },
      { name: 'images', label: 'Papildomos nuotraukos (iki 10)', type: 'gallery' },
      { name: 'video_url', label: 'Filmukas (YouTube arba .mp4 nuoroda)', type: 'url', max: 500 },
      { name: 'description', label: 'Aprašymas', type: 'textarea', max: 3000 },
      { name: 'sort', label: 'Eilės numeris', type: 'number', def: 0 },
      { name: 'enabled', label: 'Parduodama', type: 'checkbox', def: true },
    ],
  },
  vip: {
    key: 'vip',
    table: 'balticrp_vip_plans',
    title: 'VIP planas',
    orderBy: 'sort, id',
    summary: (r) => `${r.name} • ${r.price} kr. • ${Number(r.days) ? `${r.days} d.` : 'visam laikui'}`,
    fields: [
      { name: 'name', label: 'Pavadinimas', type: 'text', required: true, max: 60 },
      { name: 'tier', label: 'VIP lygis', type: 'select', required: true, def: 'elite', options: [
        { value: 'elite', label: 'Elite' }, { value: 'legendary', label: 'Legenda' },
      ] },
      { name: 'price', label: 'Kaina (kreditais)', type: 'number', required: true, def: 0 },
      { name: 'days', label: 'Galioja (dienų, 0 = visam laikui)', type: 'number', required: true, def: 30 },
      { name: 'plates', label: 'Vardinių numerių (kartų)', type: 'number', def: 0 },
      { name: 'tunes', label: 'Nemokamų full tune (kartų)', type: 'number', def: 0 },
      { name: 'perks', label: 'Papildomos privilegijos (kiekviena naujoje eilutėje)', type: 'textarea', max: 2000 },
      { name: 'accent', label: 'Spalva (#hex)', type: 'text', def: '#2eeb5c', max: 12 },
      { name: 'popular', label: 'Populiariausias', type: 'checkbox', def: false },
      { name: 'sort', label: 'Eilės numeris', type: 'number', def: 0 },
      { name: 'enabled', label: 'Rodomas', type: 'checkbox', def: true },
    ],
  },
  wheel: {
    key: 'wheel',
    table: 'balticrp_wheel_prizes',
    title: 'Rato prizas',
    orderBy: 'sort, id',
    summary: (r) => `${r.label} • svoris ${r.weight}${r.tier === 'legendary' ? ' • tik Legenda' : ''}`,
    fields: [
      { name: 'label', label: 'Pavadinimas rate', type: 'text', required: true, max: 60 },
      { name: 'kind', label: 'Prizo tipas', type: 'select', def: 'credits', options: [
        { value: 'nothing', label: 'Nieko' }, { value: 'credits', label: 'Kreditai' }, { value: 'tune', label: 'Nemokamas full tune' },
        { value: 'plate', label: 'Vardiniai numeriai' }, { value: 'manual', label: 'Kita (išduoda administracija)' },
      ] },
      { name: 'amount', label: 'Kiekis (kreditų ar kartų)', type: 'number', def: 1 },
      { name: 'weight', label: 'Svoris (kuo didesnis, tuo dažniau)', type: 'number', required: true, def: 5 },
      { name: 'tier', label: 'Kam', type: 'select', def: 'all', options: [{ value: 'all', label: 'Elite ir Legenda' }, { value: 'legendary', label: 'Tik Legenda' }] },
      { name: 'sort', label: 'Eilės numeris', type: 'number', def: 0 },
      { name: 'enabled', label: 'Aktyvus', type: 'checkbox', def: true },
    ],
  },
  packages: {
    key: 'packages',
    table: 'balticrp_credit_packages',
    title: 'Kreditų paketas',
    orderBy: 'sort, credits',
    summary: (r) => `${r.credits} kr. (+${r.bonus}) už ${r.price_eur} €`,
    fields: [
      { name: 'credits', label: 'Kreditai', type: 'number', required: true, def: 10 },
      { name: 'bonus', label: 'Nemokami papildomi kreditai', type: 'number', def: 0 },
      { name: 'price_eur', label: 'Kaina (€)', type: 'decimal', required: true, def: 10 },
      { name: 'popular', label: 'Populiariausias', type: 'checkbox', def: false },
      { name: 'sort', label: 'Eilės numeris', type: 'number', def: 0 },
      { name: 'enabled', label: 'Rodomas', type: 'checkbox', def: true },
    ],
  },
  news: {
    key: 'news',
    table: 'balticrp_news',
    title: 'Naujiena',
    orderBy: 'id DESC',
    summary: (r) => String(r.title),
    fields: [
      { name: 'title', label: 'Pavadinimas', type: 'text', required: true, max: 120 },
      { name: 'body', label: 'Tekstas', type: 'textarea', max: 2000 },
    ],
  },
};
