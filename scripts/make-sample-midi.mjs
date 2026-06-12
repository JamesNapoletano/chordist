// Generates public/sample.mid: a C-F-G-C progression plus a melody track.
import pkg from '@tonejs/midi';
import { writeFileSync } from 'node:fs';

const { Midi } = pkg;

const midi = new Midi();
const chordsTrack = midi.addTrack();
chordsTrack.name = 'Chords';
const chords = [
  [48, 52, 55, 60], // C
  [41, 45, 48, 53], // F
  [43, 47, 50, 55], // G
  [48, 52, 55, 60], // C
];
chords.forEach((chord, i) =>
  chord.forEach((n) => chordsTrack.addNote({ midi: n, time: i * 2, duration: 1.9 })),
);

const melodyTrack = midi.addTrack();
melodyTrack.name = 'Melody';
[60, 62, 64, 65, 67, 69, 71, 72].forEach((n, i) =>
  melodyTrack.addNote({ midi: n, time: i, duration: 0.9 }),
);

writeFileSync('public/sample.mid', Buffer.from(midi.toArray()));
console.log('wrote public/sample.mid, duration', midi.duration);
