export interface FitResult {
  /** Per string: null = muted, 0 = open, n = fretted at n. */
  selection: (number | null)[];
  /** MIDI notes that could not be placed on any string. */
  dropped: number[];
}

/**
 * Place a set of exact MIDI notes onto strings (used for MIDI-file mapping and
 * carrying piano selections back to the fretboard). One note per string,
 * octaves preserved. Greedy matching: notes ascending, each takes the
 * lowest-tuned free string that can reach it — this maximizes the number of
 * placed notes even on reentrant tunings.
 */
export function fitNotesToStrings(
  midis: Iterable<number>,
  tuning: number[],
  fretCount: number,
): FitResult {
  const maxFret = fretCount === 0 ? 12 : fretCount;
  const selection: (number | null)[] = tuning.map(() => null);
  const dropped: number[] = [];
  const notes = [...new Set(midis)].sort((a, b) => a - b);
  const order = tuning.map((_, i) => i).sort((a, b) => tuning[a] - tuning[b]);
  const used = new Set<number>();

  for (const note of notes) {
    let placed = false;
    for (const s of order) {
      if (used.has(s)) continue;
      const fret = note - tuning[s];
      if (fret >= 0 && fret <= maxFret) {
        selection[s] = fret;
        used.add(s);
        placed = true;
        break;
      }
    }
    if (!placed) dropped.push(note);
  }
  return { selection, dropped };
}
