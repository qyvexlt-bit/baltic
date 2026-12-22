/** Atskiras raktas, kad žaidimo nuorodos nebūtų naudojamos kaip sesija. */
export const gameKey = () => {
  const s = process.env.GAME_SECRET || '';
  if (s.length < 16) throw new Error('GAME_SECRET nenustatytas (bent 16 simbolių).');
  return new TextEncoder().encode(s);
};
