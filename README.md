# BalticRP.lt svetainė (Next.js + Vercel)

Prisijungimas per Discord. Žaidėjas mato savo personažus (vardas, pavardė, darbas, pinigai, licencijos)
ir **garažą**. **Pirmas prisijungęs žmogus automatiškai tampa adminu** ir gali suteikti admin kitiems.
Admin skiltyje: žaidėjų paieška, vartotojų/rolių valdymas ir **duomenų bazės naršyklė** (visos lentelės, stulpeliai, įrašai).

## 1. Discord aplikacija
1. https://discord.com/developers/applications → tavo aplikacija → **OAuth2**.
2. **Redirects** → pridėk `https://TAVO-SVETAINE.vercel.app/api/auth/callback` (ir `http://localhost:3000/api/auth/callback` testavimui).
3. Nusikopijuok **Client ID** ir **Client Secret**.

## 2. Vercel
1. Įkelk šį aplanką į GitHub, Vercel → **Add New Project** → pasirink repo (Framework: Next.js).
2. **Environment Variables**: nukopijuok viską iš `.env.example` ir užpildyk (SITE_URL, SESSION_SECRET, DISCORD_*, DB_*).
3. Deploy.

> DB turi priimti nuotolines jungtis (Vercel jungiasi iš interneto). Jei hostingas riboja pagal IP, leisk visus IP arba naudok DB, prieinamą iš interneto. Jei reikia SSL, `DB_SSL=true`.

## 3. Lokaliai
```
npm install
cp .env.example .env.local   # užpildyk
npm run dev
```

## Kaip veikia susiejimas
Automatiškai: FiveM skriptas `balticrp_discordlink` 2.0 prisijungiant įrašo license ↔ Discord ID į `balticrp_discord_links`.
Žaidėjui reikia tik įjungtos Discord programos. Jei FiveM paskyra nerandama, panelė rodo „Duomenys neužsikrovė“.
Adminas gali susieti / atsieti ranka: Admin → Žaidėjai → žaidėjas. Ten pat keičiami personažo duomenys.

## Panelė
Apžvalga, Statistika, Transportas, Parduotuvė, VIP planai, Papildymas, Pirkimai. Kreditai ir VIP naudoja
žaidimo F5 lenteles (`newday_f5_credits`, `newday_f5_vip`) – skaičiai sutampa su žaidimu.
Automobilių pirkimas iškart įrašo į `owned_vehicles`.

## Kreditų papildymas
Kursas: 100 kreditų = 1 € (`src/lib/credits.ts`, ten pat min/max kiekis). Žaidėjas pasirenka paketą arba įrašo savo kiekį
(tik dešimtimis) → gauna kodą `BRP-XXXXXX` → Discord **Paramos centre** spaudžia „Apmokėjimas“ ir įveda kodą →
botas sukuria ticketą su PayPal informacija → admin **Admin → Apmokėjimai** paspaudžia „Apmokėta“ → kreditai įskaitomi.

## Admin skiltis (`/panel/admin`)
Prekės ir kategorijos (po vieną arba sąrašu per „Įkelti daug prekių“), VIP planai (`tier` turi sutapti su `newday_f5_vip.tier`),
kreditų paketai, apmokėjimai, užsakymai, žaidėjai (kreditų keitimas), vartotojai/adminai, naujienos, DB naršyklė.
Pirmas prisijungęs per Discord tampa adminu.

## Lentelės
Pagal tavo DB (ESX): `users`, `owned_vehicles`, `vehicles`, `jobs`, `job_grades`, `user_licenses`, `licenses`.
Pavadinimai keičiami `.env` (TABLE_*). Svetainė pati sukuria `balticrp_web_users` ir `balticrp_discord_links`.
Admin → Duomenų bazė viršuje rodo, kurios lentelės rastos. Jautrūs stulpeliai (password/pin/token) paslepiami.
`DB_EXPLORER=false` išjungia naršyklę.
