import { describe, expect, it } from 'vitest';
import { nameToMidi } from './notes';
import { fitNotesToStrings } from './fit';

const GUITAR = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(nameToMidi);
const UKE = ['G4', 'C4', 'E4', 'A4'].map(nameToMidi); // reentrant

function soundedMidis(selection: (number | null)[], tuning: number[]): number[] {
  return selection.flatMap((f, s) => (f == null ? [] : [tuning[s] + f]));
}

describe('fitNotesToStrings', () => {
  it('places a triad on guitar preserving exact octaves', () => {
    const notes = ['C3', 'E3', 'G3'].map(nameToMidi);
    const { selection, dropped } = fitNotesToStrings(notes, GUITAR, 15);
    expect(dropped).toEqual([]);
    expect(soundedMidis(selection, GUITAR).sort((a, b) => a - b)).toEqual(notes);
  });

  it('drops notes below the instrument range', () => {
    const low = nameToMidi('C1');
    const { dropped } = fitNotesToStrings([low, nameToMidi('E3')], GUITAR, 15);
    expect(dropped).toEqual([low]);
  });

  it('drops extra notes when there are more notes than strings', () => {
    const notes = [60, 62, 64, 65, 67, 69, 71]; // 7 notes, 6 strings
    const { selection, dropped } = fitNotesToStrings(notes, GUITAR, 24);
    const placed = soundedMidis(selection, GUITAR);
    expect(placed.length + dropped.length).toBe(7);
    expect(placed.length).toBe(6);
  });

  it('handles reentrant tunings (ukulele)', () => {
    const notes = ['C4', 'E4', 'G4'].map(nameToMidi);
    const { selection, dropped } = fitNotesToStrings(notes, UKE, 12);
    expect(dropped).toEqual([]);
    expect(soundedMidis(selection, UKE).sort((a, b) => a - b)).toEqual(notes);
  });

  it('never assigns two notes to one string', () => {
    // A2 and A#2 each fit on either of the two lowest strings; both must land
    const notes = [nameToMidi('A2'), nameToMidi('A#2')];
    const { selection, dropped } = fitNotesToStrings(notes, GUITAR, 15);
    const placed = soundedMidis(selection, GUITAR);
    expect(placed.length).toBe(2);
    expect(dropped).toEqual([]);
    expect(new Set(placed)).toEqual(new Set(notes));
  });
});
