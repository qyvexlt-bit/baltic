/** GTA V „joaat“ maišos funkcija (modelio pavadinimas -> skaičius, kuris saugomas owned_vehicles.vehicle JSON). */
export function joaat(input: string): number {
  let h = 0;
  const s = input.toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h = (h + s.charCodeAt(i)) >>> 0;
    h = (h + (h << 10)) >>> 0;
    h = (h ^ (h >>> 6)) >>> 0;
  }
  h = (h + (h << 3)) >>> 0;
  h = (h ^ (h >>> 11)) >>> 0;
  h = (h + (h << 15)) >>> 0;
  return h >>> 0;
}
