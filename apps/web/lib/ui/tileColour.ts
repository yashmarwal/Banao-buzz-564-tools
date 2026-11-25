/** The bright tile colours app icons take, picked from a name so a tool always gets the same one. */
export const TILE_COLOURS = ['bg-pop-sun', 'bg-pop-mint', 'bg-pop-sky', 'bg-pop-lilac', 'bg-pop-pink', 'bg-pop-coral'] as const;

export function tileColour(key: string): (typeof TILE_COLOURS)[number] {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TILE_COLOURS[h % TILE_COLOURS.length];
}
