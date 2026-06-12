import { describe, expect, it } from 'vitest';
import { intervalRole, midiToName, nameToMidi, pc } from './notes';
import { detectChords, qualityById } from './chords';
import { suggestVoicing } from './voicing';

const GUITAR = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(nameToMidi);

function tonesOf(qualityId: string, rootPc: number): Set<number> {
  return new Set(qualityById(qualityId).intervals.map((i) => pc(i + rootPc)));
}

describe('notes', () => {
  it('parses and formats note names', () => {
    expect(nameToMidi('E2')).toBe(40);
    expect(nameToMidi('C4')).toBe(60);
    expect(nameToMidi('Bb1')).toBe(34);
    expect(midiToName(40)).toBe('E2');
    expect(midiToName(61)).toBe('C#4');
  });

  it('assigns interval roles', () => {
    expect(intervalRole(0)).toBe('root');
    expect(intervalRole(4)).toBe('third');
    expect(intervalRole(7)).toBe('fifth');
    expect(intervalRole(10)).toBe('seventh');
    expect(intervalRole(2)).toBe('extension');
  });
});

describe('detectChords', () => {
  it('detects a major triad', () => {
    const [top] = detectChords([0, 4, 7], 0);
    expect(top.name).toBe('C');
  });

  it('detects minor seventh', () => {
    const [top] = detectChords([9, 0, 4, 7], 9); // A C E G with A bass
    expect(top.name).toBe('Am7');
  });

  it('prefers the bass note as root for ambiguous sets (C6 vs Am7)', () => {
    const [top] = detectChords([0, 4, 7, 9], 0); // same notes, C bass
    expect(top.name).toBe('C6');
  });

  it('names inversions as slash chords', () => {
    const [top] = detectChords([0, 4, 7], 4); // C major over E
    expect(top.name).toBe('C/E');
  });

  it('detects seventh chords with omitted fifth', () => {
    const [top] = detectChords([0, 4, 10], 0); // C E Bb
    expect(top.name).toBe('C7');
    expect(top.missingFifth).toBe(true);
  });

  it('detects sus and power chords', () => {
    expect(detectChords([7, 0, 2], 7)[0].name).toBe('Gsus4');
    expect(detectChords([4, 11], 4)[0].name).toBe('E5');
  });
});

describe('suggestVoicing on standard guitar', () => {
  it('suggests open C major (x32010)', () => {
    expect(suggestVoicing(GUITAR, 15, 0, tonesOf('maj', 0))).toEqual([null, 3, 2, 0, 1, 0]);
  });

  it('suggests open A minor (x02210)', () => {
    expect(suggestVoicing(GUITAR, 15, 9, tonesOf('min', 9))).toEqual([null, 0, 2, 2, 1, 0]);
  });

  it('suggests open D7 (xx0212)', () => {
    expect(suggestVoicing(GUITAR, 15, 2, tonesOf('7', 2))).toEqual([null, null, 0, 2, 1, 2]);
  });

  it('keeps the root in the bass and covers all chord tones', () => {
    for (const root of [0, 2, 4, 5, 7, 9, 11]) {
      const tones = tonesOf('maj', root);
      const sel = suggestVoicing(GUITAR, 15, root, tones);
      const midis = sel.flatMap((f, s) => (f == null ? [] : [GUITAR[s] + f]));
      expect(midis.length).toBeGreaterThanOrEqual(3);
      expect(pc(Math.min(...midis))).toBe(root);
      expect(new Set(midis.map(pc))).toEqual(tones);
    }
  });

  it('round-trips: a suggested voicing is detected as the requested chord', () => {
    for (const qualityId of ['maj', 'min', '7', 'maj7', 'm7', 'sus4']) {
      for (const root of [0, 3, 5, 7, 10]) {
        const tones = tonesOf(qualityId, root);
        const sel = suggestVoicing(GUITAR, 15, root, tones);
        const midis = sel.flatMap((f, s) => (f == null ? [] : [GUITAR[s] + f]));
        const detected = detectChords(new Set(midis.map(pc)), pc(Math.min(...midis)));
        expect(detected[0]?.rootPc, `${qualityId} root ${root}`).toBe(root);
        expect(detected[0]?.quality.id, `${qualityId} root ${root}`).toBe(qualityId);
      }
    }
  });

  it('handles instruments where the chord is barely playable', () => {
    const oneString = [nameToMidi('E2')];
    const sel = suggestVoicing(oneString, 5, 0, tonesOf('maj', 0));
    expect(sel.length).toBe(1);
  });
});
