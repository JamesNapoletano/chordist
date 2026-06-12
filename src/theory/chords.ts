import { pc, pcName } from './notes';

export type QualityGroup = 'Triads' | 'Sevenths' | 'Extended' | 'Altered';

export interface ChordQuality {
  id: string;
  /** Suffix appended to the root name, e.g. "m7" -> "Am7". */
  symbol: string;
  /** Full quality name, e.g. "minor seventh". */
  name: string;
  /** Semitone intervals above the root, always starting at 0, sorted. */
  intervals: number[];
  group: QualityGroup;
  /** Higher = more common, wins ties during detection. */
  priority: number;
}

export const CHORD_QUALITIES: ChordQuality[] = [
  { id: 'maj', symbol: '', name: 'major', intervals: [0, 4, 7], group: 'Triads', priority: 100 },
  { id: 'min', symbol: 'm', name: 'minor', intervals: [0, 3, 7], group: 'Triads', priority: 98 },
  { id: '5', symbol: '5', name: 'power chord', intervals: [0, 7], group: 'Triads', priority: 60 },
  { id: 'dim', symbol: 'dim', name: 'diminished', intervals: [0, 3, 6], group: 'Triads', priority: 70 },
  { id: 'aug', symbol: 'aug', name: 'augmented', intervals: [0, 4, 8], group: 'Triads', priority: 64 },
  { id: 'sus2', symbol: 'sus2', name: 'suspended second', intervals: [0, 2, 7], group: 'Triads', priority: 72 },
  { id: 'sus4', symbol: 'sus4', name: 'suspended fourth', intervals: [0, 5, 7], group: 'Triads', priority: 74 },

  { id: '7', symbol: '7', name: 'dominant seventh', intervals: [0, 4, 7, 10], group: 'Sevenths', priority: 92 },
  { id: 'maj7', symbol: 'maj7', name: 'major seventh', intervals: [0, 4, 7, 11], group: 'Sevenths', priority: 90 },
  { id: 'm7', symbol: 'm7', name: 'minor seventh', intervals: [0, 3, 7, 10], group: 'Sevenths', priority: 90 },
  { id: 'dim7', symbol: 'dim7', name: 'diminished seventh', intervals: [0, 3, 6, 9], group: 'Sevenths', priority: 66 },
  { id: 'm7b5', symbol: 'm7♭5', name: 'half-diminished', intervals: [0, 3, 6, 10], group: 'Sevenths', priority: 68 },
  { id: 'mMaj7', symbol: 'm(maj7)', name: 'minor major seventh', intervals: [0, 3, 7, 11], group: 'Sevenths', priority: 58 },
  { id: '7sus4', symbol: '7sus4', name: 'dominant seventh sus4', intervals: [0, 5, 7, 10], group: 'Sevenths', priority: 62 },

  { id: '6', symbol: '6', name: 'major sixth', intervals: [0, 4, 7, 9], group: 'Extended', priority: 76 },
  { id: 'm6', symbol: 'm6', name: 'minor sixth', intervals: [0, 3, 7, 9], group: 'Extended', priority: 70 },
  { id: '69', symbol: '6/9', name: 'six-nine', intervals: [0, 2, 4, 7, 9], group: 'Extended', priority: 56 },
  { id: 'add9', symbol: 'add9', name: 'added ninth', intervals: [0, 2, 4, 7], group: 'Extended', priority: 72 },
  { id: 'madd9', symbol: 'm(add9)', name: 'minor added ninth', intervals: [0, 2, 3, 7], group: 'Extended', priority: 64 },
  { id: '9', symbol: '9', name: 'dominant ninth', intervals: [0, 2, 4, 7, 10], group: 'Extended', priority: 72 },
  { id: 'maj9', symbol: 'maj9', name: 'major ninth', intervals: [0, 2, 4, 7, 11], group: 'Extended', priority: 68 },
  { id: 'm9', symbol: 'm9', name: 'minor ninth', intervals: [0, 2, 3, 7, 10], group: 'Extended', priority: 68 },
  { id: '11', symbol: '11', name: 'dominant eleventh', intervals: [0, 2, 4, 5, 7, 10], group: 'Extended', priority: 48 },
  { id: 'm11', symbol: 'm11', name: 'minor eleventh', intervals: [0, 2, 3, 5, 7, 10], group: 'Extended', priority: 48 },
  { id: '13', symbol: '13', name: 'dominant thirteenth', intervals: [0, 2, 4, 7, 9, 10], group: 'Extended', priority: 46 },

  { id: '7b9', symbol: '7♭9', name: 'dominant seventh flat nine', intervals: [0, 1, 4, 7, 10], group: 'Altered', priority: 52 },
  { id: '7s9', symbol: '7♯9', name: 'dominant seventh sharp nine', intervals: [0, 3, 4, 7, 10], group: 'Altered', priority: 52 },
  { id: '7s5', symbol: '7♯5', name: 'augmented seventh', intervals: [0, 4, 8, 10], group: 'Altered', priority: 50 },
  { id: '7b5', symbol: '7♭5', name: 'dominant seventh flat five', intervals: [0, 4, 6, 10], group: 'Altered', priority: 50 },
];

export function qualityById(id: string): ChordQuality {
  const q = CHORD_QUALITIES.find((q) => q.id === id);
  if (!q) throw new Error(`Unknown chord quality: ${id}`);
  return q;
}

export interface DetectedChord {
  rootPc: number;
  quality: ChordQuality;
  bassPc: number;
  /** True when the chord matched with its fifth omitted (common in voicings). */
  missingFifth: boolean;
  score: number;
  /** Formatted name, e.g. "Am7/G". */
  name: string;
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

export function chordName(rootPc: number, quality: ChordQuality, bassPc?: number): string {
  const slash = bassPc !== undefined && pc(bassPc) !== pc(rootPc) ? `/${pcName(bassPc)}` : '';
  return `${pcName(rootPc)}${quality.symbol}${slash}`;
}

/**
 * Identify chords matching a set of pitch classes. Tries every present pitch
 * class as a candidate root; allows seventh-and-larger chords to omit their
 * fifth. Results are sorted best-first (root-in-bass and common qualities win).
 */
export function detectChords(pitchClasses: Iterable<number>, bassPc: number): DetectedChord[] {
  const set = new Set([...pitchClasses].map(pc));
  if (set.size === 0) return [];
  const results: DetectedChord[] = [];

  for (const root of set) {
    const rel = new Set([...set].map((p) => pc(p - root)));
    for (const q of CHORD_QUALITIES) {
      const full = new Set(q.intervals);
      let missingFifth = false;
      let match = setsEqual(rel, full);
      if (!match && q.intervals.length >= 4 && full.has(7)) {
        full.delete(7);
        match = setsEqual(rel, full);
        missingFifth = match;
      }
      if (!match) continue;

      let score = q.priority;
      if (root === pc(bassPc)) score += 30;
      else score -= 5;
      if (missingFifth) score -= 8;

      results.push({
        rootPc: root,
        quality: q,
        bassPc: pc(bassPc),
        missingFifth,
        score,
        name: chordName(root, q, bassPc),
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
