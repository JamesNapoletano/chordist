import { Midi } from '@tonejs/midi';

export interface MidiNote {
  midi: number;
  time: number;
  duration: number;
}

export interface MidiTrack {
  label: string;
  notes: MidiNote[];
  /** Sorted unique note-onset times, for chord-to-chord stepping. */
  onsets: number[];
}

export interface MidiData {
  fileName: string;
  duration: number;
  tracks: MidiTrack[];
}

export async function loadMidiFile(file: File): Promise<MidiData> {
  const buf = await file.arrayBuffer();
  const midi = new Midi(buf);
  const tracks: MidiTrack[] = midi.tracks
    .map((t, i) => {
      const notes = t.notes.map((n) => ({ midi: n.midi, time: n.time, duration: n.duration }));
      const name = t.name.trim() || t.instrument.name || 'Track';
      return {
        label: `${i + 1}. ${name} — ${notes.length} notes`,
        notes,
        onsets: [...new Set(notes.map((n) => Math.round(n.time * 1000) / 1000))].sort((a, b) => a - b),
      };
    })
    .filter((t) => t.notes.length > 0);
  if (tracks.length === 0) throw new Error('No tracks with notes found in this MIDI file.');
  return { fileName: file.name, duration: midi.duration, tracks };
}

const EPS = 1e-3;

/** Unique MIDI notes sounding in a track at time t (seconds). */
export function notesAt(track: MidiTrack, t: number): number[] {
  const active = track.notes.filter(
    (n) => n.time <= t + EPS && t < n.time + Math.max(n.duration, 0.05),
  );
  return [...new Set(active.map((n) => n.midi))];
}

export function nextOnset(track: MidiTrack, t: number): number | null {
  const next = track.onsets.find((o) => o > t + EPS);
  return next ?? null;
}

export function prevOnset(track: MidiTrack, t: number): number | null {
  for (let i = track.onsets.length - 1; i >= 0; i--) {
    if (track.onsets[i] < t - EPS) return track.onsets[i];
  }
  return null;
}
