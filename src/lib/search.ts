/** Paieškos tekstas → saugus LIKE šablonas (% ir _ ieškomi kaip paprasti simboliai). */
export const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;
export const readQuery = (q: string | string[] | undefined) => String(Array.isArray(q) ? q[0] : q ?? '').trim().slice(0, 60);
