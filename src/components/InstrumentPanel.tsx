import { NOTE_NAMES, midiOctave, pc, pcName } from '../theory/notes';
import { MAX_FRETS, MAX_STRINGS, PRESETS, resizeTuning, type Preset } from '../theory/instruments';

interface InstrumentPanelProps {
  tuning: number[];
  fretCount: number;
  onTuningChange: (tuning: number[]) => void;
  onFretCountChange: (frets: number) => void;
  onPresetApply: (preset: Preset) => void;
}

export function InstrumentPanel({
  tuning,
  fretCount,
  onTuningChange,
  onFretCountChange,
  onPresetApply,
}: InstrumentPanelProps) {
  const strings = tuning.length;

  const setString = (index: number, midi: number) =>
    onTuningChange(tuning.map((m, i) => (i === index ? midi : m)));

  return (
    <section className="panel">
      <h2>Instrument</h2>

      <label className="field">
        <span>Preset</span>
        <select
          value=""
          onChange={(e) => {
            const p = PRESETS.find((p) => p.name === e.target.value);
            if (p) onPresetApply(p);
          }}
        >
          <option value="" disabled>
            Choose a preset…
          </option>
          {PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>

      <div className="field-row">
        <label className="field">
          <span>Strings</span>
          <input
            type="number"
            min={1}
            max={MAX_STRINGS}
            value={strings}
            onChange={(e) => {
              const n = Math.max(1, Math.min(MAX_STRINGS, Number(e.target.value) || 1));
              if (n !== strings) onTuningChange(resizeTuning(tuning, n));
            }}
          />
        </label>
        <label className="field">
          <span>Frets</span>
          <input
            type="number"
            min={0}
            max={MAX_FRETS}
            value={fretCount}
            onChange={(e) =>
              onFretCountChange(Math.max(0, Math.min(MAX_FRETS, Number(e.target.value) || 0)))
            }
          />
        </label>
      </div>
      {fretCount === 0 && <p className="hint">0 frets = fretless — positions shown as guides.</p>}

      <h3>Tuning</h3>
      <div className="tuning-list">
        {[...tuning]
          .map((midi, i) => ({ midi, i }))
          .reverse()
          .map(({ midi, i }) => (
            <div key={i} className="tuning-row">
              <span className="tuning-row-label">String {strings - i}</span>
              <select
                value={pc(midi)}
                onChange={(e) => setString(i, (midiOctave(midi) + 1) * 12 + Number(e.target.value))}
                aria-label={`String ${strings - i} note`}
              >
                {NOTE_NAMES.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                value={midiOctave(midi)}
                onChange={(e) => setString(i, (Number(e.target.value) + 1) * 12 + pc(midi))}
                aria-label={`String ${strings - i} octave`}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              <span className="tuning-row-note">{pcName(midi)}{midiOctave(midi)}</span>
            </div>
          ))}
      </div>
      <p className="hint">String 1 is the highest; the bottom row is the thickest string.</p>
    </section>
  );
}
