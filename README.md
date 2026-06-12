# Chordist

Map, identify, and explore chords on any stringed instrument.

## Features

- **Customizable instrument** — 1–12 strings, any per-string tuning (note + octave), 0–24 frets. Fret count 0 renders a fretless board with position guides.
- **Presets** — guitar (standard / drop D / open G / 7-string), bass (4/5-string), ukulele, mandolin, banjo.
- **Chord mapping** — click the board to place one note per string (click the nut area to toggle open/muted). The app names the chord live, including slash chords/inversions and voicings with an omitted fifth, with alternative interpretations listed.
- **Show all chord tones** — toggle to ghost every occurrence of the active chord's tones across the whole neck, color-coded by interval role (root / 3rd / 5th / 7th / extensions).
- **Chord library** — ~30 qualities across triads, sevenths, extended, and altered chords. Selecting one computes a playable voicing for the current instrument (root in the bass where possible), maps it onto the board highlighted as the main chord, and lets you alter it note by note — the detected name updates as you go. "Reset shape" restores the suggested voicing.
- **Sound** — ▶ Play strums the mapped chord (Karplus-Strong plucked strings on the fretboard, a soft synth tone on the piano). The "🔊 Sound on map" toggle plays notes as you place them and sounds the chord when stepping through a MIDI file.
- **Piano view** — Fretboard/Piano tabs over an 88-key clickable keyboard with the same chord highlighting and ghost-tone overlay. Switching tabs carries the current notes across (piano → fretboard re-fits them onto strings, octaves preserved).
- **MIDI import** — load a `.mid` file, pick a track, and scrub the position slider (or step note-onset by note-onset with ⏮/⏭). Dots above the slider mark where the selected track's notes begin. Whatever sounds at that moment is mapped onto the active view and identified — exact notes on piano, fitted to strings on the fretboard, with a warning when notes can't fit the instrument. `public/sample.mid` is a demo file (regenerate with `node scripts/make-sample-midi.mjs`).

## Development

```sh
npm install
npm run dev      # start dev server
npm test         # run theory-engine tests (vitest)
npm run build    # type-check + production build
```

## Architecture

- `src/theory/` — pure, UI-free music engine
  - `notes.ts` — pitch-class/MIDI math, note-name parsing, interval roles
  - `chords.ts` — chord-quality library and detection (tries each present pitch class as root, scores by commonness and bass note)
  - `voicing.ts` — voicing suggester (slides a 4-fret window up the neck, scores candidate shapes)
  - `fit.ts` — places exact MIDI notes onto strings (MIDI mapping, piano→fretboard carry-over)
  - `instruments.ts` — tuning presets
  - `theory.test.ts`, `fit.test.ts` — engine tests
- `src/audio/synth.ts` — Web Audio playback (Karplus-Strong pluck + synth tone)
- `src/midi/midiFile.ts` — `.mid` parsing via @tonejs/midi, notes-at-time and onset stepping
- `src/components/` — React UI: `Fretboard` and `Piano` (interactive SVG), `InstrumentPanel`, `ChordLibrary`, `ChordInfo`, `MidiPanel`
- `src/App.tsx` — state: view tab, tuning, fret count, per-string selection (`null` muted / `0` open / `n` fretted), piano note set, active library chord, show-all toggle, loaded MIDI + position
