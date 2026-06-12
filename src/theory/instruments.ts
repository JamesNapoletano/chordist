import { nameToMidi } from './notes';

export interface Preset {
  name: string;
  /** Open-string MIDI notes, index 0 = lowest (thickest) string. */
  tuning: number[];
  frets: number;
}

function preset(name: string, names: string[], frets = 15): Preset {
  return { name, tuning: names.map(nameToMidi), frets };
}

export const PRESETS: Preset[] = [
  preset('Guitar — Standard', ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']),
  preset('Guitar — Drop D', ['D2', 'A2', 'D3', 'G3', 'B3', 'E4']),
  preset('Guitar — Open G', ['D2', 'G2', 'D3', 'G3', 'B3', 'D4']),
  preset('Guitar — 7-string', ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4']),
  preset('Bass — 4-string', ['E1', 'A1', 'D2', 'G2'], 20),
  preset('Bass — 5-string', ['B0', 'E1', 'A1', 'D2', 'G2'], 20),
  preset('Ukulele — gCEA', ['G4', 'C4', 'E4', 'A4'], 12),
  preset('Mandolin — GDAE', ['G3', 'D4', 'A4', 'E5'], 17),
  preset('Banjo — Open G', ['G4', 'D3', 'G3', 'B3', 'D4'], 17),
];

export const MAX_STRINGS = 12;
export const MAX_FRETS = 24;

/** Resize a tuning, adding lower strings in fourths (how extended-range instruments grow). */
export function resizeTuning(tuning: number[], count: number): number[] {
  const next = [...tuning];
  while (next.length > count) next.shift();
  while (next.length < count) next.unshift(Math.max(0, next[0] - 5));
  return next;
}
