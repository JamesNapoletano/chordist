export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

/** Normalize any integer to a pitch class 0-11. */
export function pc(midiOrPc: number): number {
  return ((midiOrPc % 12) + 12) % 12;
}

export function pcName(pitchClass: number): string {
  return NOTE_NAMES[pc(pitchClass)];
}

/** MIDI note number -> name with octave, e.g. 40 -> "E2". */
export function midiToName(midi: number): string {
  return `${pcName(midi)}${Math.floor(midi / 12) - 1}`;
}

export function midiOctave(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

/** Parse names like "E2", "C#3", "Bb1" into a MIDI note number. */
export function nameToMidi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d+)$/.exec(name.trim());
  if (!m) throw new Error(`Invalid note name: ${name}`);
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let p = base[m[1]];
  if (m[2] === '#') p += 1;
  if (m[2] === 'b') p -= 1;
  return (parseInt(m[3], 10) + 1) * 12 + p;
}

export type IntervalRole = 'root' | 'third' | 'fifth' | 'seventh' | 'extension';

/** Role of an interval (semitones above root) within a chord, used for color coding. */
export function intervalRole(semitones: number): IntervalRole {
  switch (pc(semitones)) {
    case 0:
      return 'root';
    case 3:
    case 4:
      return 'third';
    case 6:
    case 7:
    case 8:
      return 'fifth';
    case 10:
    case 11:
      return 'seventh';
    default:
      return 'extension';
  }
}

const INTERVAL_LABELS = ['R', '♭9', '9', '♭3', '3', '11', '♭5', '5', '♯5', '6', '♭7', '7'] as const;

export function intervalLabel(semitones: number): string {
  return INTERVAL_LABELS[pc(semitones)];
}
