import { useMemo, useState } from 'react';
import { Fretboard, type ChordContext } from './components/Fretboard';
import { Piano } from './components/Piano';
import { InstrumentPanel } from './components/InstrumentPanel';
import { ChordLibrary, type LibraryChord } from './components/ChordLibrary';
import { ChordInfo } from './components/ChordInfo';
import { MidiPanel } from './components/MidiPanel';
import { pc } from './theory/notes';
import { chordName, detectChords, qualityById } from './theory/chords';
import { suggestVoicing } from './theory/voicing';
import { fitNotesToStrings } from './theory/fit';
import { PRESETS, type Preset } from './theory/instruments';
import { notesAt, type MidiData } from './midi/midiFile';
import { playChord, playNote, type SoundStyle } from './audio/synth';

type View = 'fretboard' | 'piano';

export default function App() {
  const [view, setView] = useState<View>('fretboard');
  const [tuning, setTuning] = useState<number[]>(PRESETS[0].tuning);
  const [fretCount, setFretCount] = useState(PRESETS[0].frets);
  const [fretSel, setFretSel] = useState<(number | null)[]>(() =>
    PRESETS[0].tuning.map(() => null),
  );
  const [pianoSel, setPianoSel] = useState<number[]>([]);
  const [libChord, setLibChord] = useState<LibraryChord | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [midiData, setMidiData] = useState<MidiData | null>(null);
  const [midiTrack, setMidiTrack] = useState(0);
  const [midiTime, setMidiTime] = useState(0);
  const [droppedCount, setDroppedCount] = useState(0);
  const [soundOnMap, setSoundOnMap] = useState(true);

  const style: SoundStyle = view === 'piano' ? 'tone' : 'pluck';

  const soundingMidis = useMemo(
    () =>
      view === 'fretboard'
        ? fretSel.flatMap((f, s) => (f == null ? [] : [tuning[s] + f]))
        : pianoSel,
    [view, fretSel, pianoSel, tuning],
  );

  const detected = useMemo(() => {
    if (soundingMidis.length === 0) return [];
    return detectChords(soundingMidis.map(pc), pc(Math.min(...soundingMidis)));
  }, [soundingMidis]);

  const context = useMemo<ChordContext | null>(() => {
    if (libChord) {
      const q = qualityById(libChord.qualityId);
      return {
        rootPc: libChord.rootPc,
        tonePcs: new Set(q.intervals.map((i) => pc(i + libChord.rootPc))),
      };
    }
    const top = detected[0];
    if (!top) return null;
    return {
      rootPc: top.rootPc,
      tonePcs: new Set(top.quality.intervals.map((i) => pc(i + top.rootPc))),
    };
  }, [libChord, detected]);

  const libraryName = libChord ? chordName(libChord.rootPc, qualityById(libChord.qualityId)) : null;

  /* ---------- board edits (with note preview sound) ---------- */

  const handleFretEdit = (next: (number | null)[]) => {
    if (soundOnMap) {
      next.forEach((f, s) => {
        if (f != null && fretSel[s] !== f) playNote(tuning[s] + f, 'pluck');
      });
    }
    setFretSel(next);
    setDroppedCount(0);
  };

  const handlePianoEdit = (next: number[]) => {
    if (soundOnMap) {
      const prev = new Set(pianoSel);
      next.forEach((m) => {
        if (!prev.has(m)) playNote(m, 'tone');
      });
    }
    setPianoSel(next);
  };

  /* ---------- view switching (carry the sounding notes over) ---------- */

  const switchView = (v: View) => {
    if (v === view) return;
    if (v === 'piano') {
      setPianoSel([...soundingMidis].sort((a, b) => a - b));
    } else {
      const fit = fitNotesToStrings(soundingMidis, tuning, fretCount);
      setFretSel(fit.selection);
      setDroppedCount(fit.dropped.length);
    }
    setView(v);
  };

  /* ---------- chord library ---------- */

  const applyLibraryChord = (chord: LibraryChord) => {
    const q = qualityById(chord.qualityId);
    setLibChord(chord);
    setShowAll(true);
    setDroppedCount(0);
    if (view === 'fretboard') {
      const tones = new Set(q.intervals.map((i) => pc(i + chord.rootPc)));
      setFretSel(suggestVoicing(tuning, fretCount, chord.rootPc, tones));
    } else {
      const rootMidi = 60 + chord.rootPc; // root position around middle C
      setPianoSel(q.intervals.map((i) => rootMidi + i));
    }
  };

  const clearBoard = () => {
    setFretSel(tuning.map(() => null));
    setPianoSel([]);
    setLibChord(null);
    setDroppedCount(0);
  };

  /* ---------- instrument ---------- */

  const handleTuningChange = (next: number[]) => {
    setTuning(next);
    if (next.length !== tuning.length) {
      setFretSel(next.map(() => null));
      setLibChord(null);
    }
  };

  const handleFretCountChange = (n: number) => {
    setFretCount(n);
    const max = n === 0 ? 12 : n;
    setFretSel((sel) => sel.map((f) => (f != null && f > max ? null : f)));
  };

  const applyPreset = (preset: Preset) => {
    setTuning(preset.tuning);
    setFretCount(preset.frets);
    setFretSel(preset.tuning.map(() => null));
    setLibChord(null);
    setDroppedCount(0);
  };

  /* ---------- MIDI ---------- */

  /** Map the track's notes at `time` onto the active view; returns what sounds. */
  const applyMidiAt = (data: MidiData, time: number, trackIndex: number): number[] => {
    const notes = notesAt(data.tracks[trackIndex], time);
    setLibChord(null);
    if (view === 'piano') {
      const sorted = [...notes].sort((a, b) => a - b);
      setPianoSel(sorted);
      setDroppedCount(0);
      return sorted;
    }
    const fit = fitNotesToStrings(notes, tuning, fretCount);
    setFretSel(fit.selection);
    setDroppedCount(fit.dropped.length);
    return fit.selection.flatMap((f, s) => (f == null ? [] : [tuning[s] + f]));
  };

  const handleMidiLoaded = (data: MidiData) => {
    setMidiData(data);
    setMidiTrack(0);
    setMidiTime(0);
    applyMidiAt(data, 0, 0);
  };

  const handleMidiTime = (t: number, fromStep = false) => {
    setMidiTime(t);
    if (!midiData) return;
    const sounded = applyMidiAt(midiData, t, midiTrack);
    if (fromStep && soundOnMap) playChord(sounded, style, 25);
  };

  const handleMidiTrack = (i: number) => {
    setMidiTrack(i);
    if (midiData) applyMidiAt(midiData, midiTime, i);
  };

  const ejectMidi = () => {
    setMidiData(null);
    setMidiTime(0);
    setMidiTrack(0);
    setDroppedCount(0);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Chordist</h1>
        <span className="tagline">chords on any stringed instrument</span>
      </header>
      <div className="app-body">
        <aside className="sidebar">
          <InstrumentPanel
            tuning={tuning}
            fretCount={fretCount}
            onTuningChange={handleTuningChange}
            onFretCountChange={handleFretCountChange}
            onPresetApply={applyPreset}
          />
          <ChordLibrary active={libChord} onSelect={applyLibraryChord} onClear={() => setLibChord(null)} />
        </aside>
        <main className="main">
          <div className="view-tabs">
            <button
              className={`view-tab${view === 'fretboard' ? ' is-active' : ''}`}
              onClick={() => switchView('fretboard')}
            >
              Fretboard
            </button>
            <button
              className={`view-tab${view === 'piano' ? ' is-active' : ''}`}
              onClick={() => switchView('piano')}
            >
              Piano
            </button>
          </div>
          <ChordInfo
            detected={detected}
            libraryName={libraryName}
            soundingMidis={soundingMidis}
            showAll={showAll}
            hasContext={context !== null}
            onToggleShowAll={setShowAll}
            onClearBoard={clearBoard}
            onPlay={() => playChord(soundingMidis, style)}
            soundOnMap={soundOnMap}
            onToggleSoundOnMap={setSoundOnMap}
            onResetShape={libChord ? () => applyLibraryChord(libChord) : undefined}
          />
          {view === 'fretboard' ? (
            <Fretboard
              tuning={tuning}
              fretCount={fretCount}
              selection={fretSel}
              onChange={handleFretEdit}
              context={context}
              showAll={showAll}
            />
          ) : (
            <Piano selection={pianoSel} onChange={handlePianoEdit} context={context} showAll={showAll} />
          )}
          <MidiPanel
            data={midiData}
            trackIndex={midiTrack}
            time={midiTime}
            droppedCount={droppedCount}
            onLoaded={handleMidiLoaded}
            onTrackChange={handleMidiTrack}
            onTimeChange={handleMidiTime}
            onEject={ejectMidi}
          />
        </main>
      </div>
    </div>
  );
}
