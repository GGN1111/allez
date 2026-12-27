/** Competition plates, heaviest first, in their standard colours. "size" is the height next to a 25 kg plate. */
const PLATES = [
  { kg: 25, color: '#c8281f', size: 1 },
  { kg: 20, color: '#1f5fbf', size: 1 },
  { kg: 15, color: '#ffc61a', size: 0.9 },
  { kg: 10, color: '#17804a', size: 0.75 },
  { kg: 5, color: '#ffffff', size: 0.55 },
  { kg: 2.5, color: '#c8281f', size: 0.45 },
  { kg: 1.25, color: '#8b909c', size: 0.35 },
] as const;

export type Plate = (typeof PLATES)[number];

const MAX_SHOWN = 8;

/** The fewest plates that make up a weight. A remainder below the smallest plate is left out. */
export function platesFor(weightKg: number): Plate[] {
  const plates: Plate[] = [];
  let left = weightKg;
  for (const plate of PLATES) {
    while (left >= plate.kg && plates.length < MAX_SHOWN) {
      plates.push(plate);
      left -= plate.kg;
    }
  }
  return plates;
}
