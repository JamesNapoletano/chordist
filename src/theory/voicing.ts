import { pc } from './notes';

/**
 * Suggest a playable voicing for a chord on a given instrument.
 *
 * Returns one entry per string: null = muted, 0 = open, n = fret n.
 * Strategy: slide a 4-fret window up the neck (open strings always allowed),
 * build a candidate shape inside each window, and keep the best-scoring one.
 * Within a window: mute strings below the lowest string that can sound the
 * root (so the root is in the bass when possible), then pick chord tones per
 * string, preferring tones the shape doesn't cover yet, then lower frets.
 */
export function suggestVoicing(
  tuning: number[],
  fretCount: number,
  rootPc: number,
  tonePcs: Set<number>,
): (number | null)[] {
  const maxFret = fretCount === 0 ? 12 : fretCount;
  const span = 3;
  const highestStart = Math.max(0, Math.min(maxFret - span, 9));

  let best: { sel: (number | null)[]; score: number } | null = null;
  for (let start = 0; start <= highestStart; start++) {
    const sel = buildShape(tuning, maxFret, start, span, rootPc, tonePcs);
    const score = scoreShape(sel, tuning, start, rootPc, tonePcs);
    if (!best || score > best.score) best = { sel, score };
  }
  return best ? best.sel : tuning.map(() => null);
}

function candidatesFor(
  openMidi: number,
  maxFret: number,
  start: number,
  span: number,
  tonePcs: Set<number>,
): number[] {
  const frets: number[] = [];
  if (tonePcs.has(pc(openMidi))) frets.push(0);
  for (let f = Math.max(1, start); f <= Math.min(maxFret, start + span); f++) {
    if (tonePcs.has(pc(openMidi + f))) frets.push(f);
  }
  return frets;
}

function buildShape(
  tuning: number[],
  maxFret: number,
  start: number,
  span: number,
  rootPc: number,
  tonePcs: Set<number>,
): (number | null)[] {
  const sel: (number | null)[] = tuning.map(() => null);
  const allCandidates = tuning.map((m) => candidatesFor(m, maxFret, start, span, tonePcs));

  // Find the lowest string that can sound the root; mute everything below it.
  let bassString = -1;
  for (let s = 0; s < tuning.length; s++) {
    if (allCandidates[s].some((f) => pc(tuning[s] + f) === rootPc)) {
      bassString = s;
      break;
    }
  }

  const covered = new Set<number>();
  const firstString = bassString >= 0 ? bassString : 0;

  for (let s = firstString; s < tuning.length; s++) {
    let cands = allCandidates[s];
    if (s === bassString) {
      cands = cands.filter((f) => pc(tuning[s] + f) === rootPc);
    }
    if (cands.length === 0) continue;
    // Prefer a candidate that adds a tone the shape doesn't have yet, then lower frets.
    const pick = [...cands].sort((a, b) => {
      const aNew = covered.has(pc(tuning[s] + a)) ? 1 : 0;
      const bNew = covered.has(pc(tuning[s] + b)) ? 1 : 0;
      if (aNew !== bNew) return aNew - bNew;
      return a - b;
    })[0];
    sel[s] = pick;
    covered.add(pc(tuning[s] + pick));
  }
  return sel;
}

function scoreShape(
  sel: (number | null)[],
  tuning: number[],
  start: number,
  rootPc: number,
  tonePcs: Set<number>,
): number {
  const sounding = sel
    .map((f, s) => (f == null ? null : tuning[s] + f))
    .filter((m): m is number => m != null);
  if (sounding.length === 0) return -Infinity;

  const covered = new Set(sounding.map(pc));
  let coveredCount = 0;
  for (const t of tonePcs) if (covered.has(t)) coveredCount++;

  const bassIsRoot = pc(Math.min(...sounding)) === rootPc;
  return coveredCount * 10 + sounding.length * 2 + (bassIsRoot ? 6 : 0) - start;
}
