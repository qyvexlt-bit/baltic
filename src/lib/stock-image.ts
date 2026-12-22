/** Standartinių GTA mašinų nuotraukos iš FiveM docs. Addon mašinoms jų nėra. */
export function stockImage(model: string | null | undefined): string | null {
  const m = (model || '').trim().toLowerCase();
  return /^[a-z0-9_]+$/.test(m) ? `https://docs.fivem.net/vehicles/${m}.webp` : null;
}
