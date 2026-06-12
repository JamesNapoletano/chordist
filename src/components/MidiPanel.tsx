import { useMemo, useRef, useState } from 'react';
import { loadMidiFile, nextOnset, prevOnset, type MidiData } from '../midi/midiFile';

interface MidiPanelProps {
  data: MidiData | null;
  trackIndex: number;
  time: number;
  /** Notes from the MIDI that could not be placed on the current instrument. */
  droppedCount: number;
  onLoaded: (data: MidiData) => void;
  onTrackChange: (index: number) => void;
  /** fromStep is true when triggered by the onset step buttons. */
  onTimeChange: (time: number, fromStep?: boolean) => void;
  onEject: () => void;
}

function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function MidiPanel({
  data,
  trackIndex,
  time,
  droppedCount,
  onLoaded,
  onTrackChange,
  onTimeChange,
  onEject,
}: MidiPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setError(null);
      onLoaded(await loadMidiFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read this MIDI file.');
    }
  };

  const track = data?.tracks[trackIndex];

  // Onset positions as percentages, bucketed to 0.1% so dense files stay cheap to render.
  const onsetMarks = useMemo(() => {
    if (!data || !track || data.duration <= 0) return [];
    const marks = new Set<number>();
    for (const t of track.onsets) marks.add(Math.round((t / data.duration) * 1000) / 10);
    return [...marks];
  }, [data, track]);

  return (
    <section className="midi-panel">
      <div className="midi-panel-row">
        <span className="midi-title">MIDI</span>
        <input
          ref={fileRef}
          type="file"
          accept=".mid,.midi,audio/midi"
          style={{ display: 'none' }}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button className="btn-small" onClick={() => fileRef.current?.click()}>
          {data ? 'Load another…' : 'Load .mid file…'}
        </button>
        {data && (
          <>
            <span className="midi-filename" title={data.fileName}>
              {data.fileName}
            </span>
            <select
              className="midi-track-select"
              value={trackIndex}
              onChange={(e) => onTrackChange(Number(e.target.value))}
              aria-label="MIDI track to map"
            >
              {data.tracks.map((t, i) => (
                <option key={i} value={i}>
                  {t.label}
                </option>
              ))}
            </select>
            <button className="btn-small" onClick={onEject}>
              Eject
            </button>
          </>
        )}
        {error && <span className="midi-error">{error}</span>}
      </div>

      {data && track && (
        <div className="midi-panel-row">
          <button
            className="btn-small"
            title="Previous notes"
            onClick={() => {
              const t = prevOnset(track, time);
              if (t !== null) onTimeChange(t, true);
            }}
          >
            ⏮
          </button>
          <button
            className="btn-small"
            title="Next notes"
            onClick={() => {
              const t = nextOnset(track, time);
              if (t !== null) onTimeChange(t, true);
            }}
          >
            ⏭
          </button>
          <div className="midi-slider-wrap">
            <div className="midi-onsets" aria-hidden="true">
              {onsetMarks.map((p) => (
                <span key={p} className="midi-onset-dot" style={{ left: `${p}%` }} />
              ))}
            </div>
            <input
              className="midi-slider"
              type="range"
              min={0}
              max={data.duration}
              step={0.01}
              value={time}
              onChange={(e) => onTimeChange(Number(e.target.value))}
              aria-label="MIDI position"
            />
          </div>
          <span className="midi-time">
            {formatTime(time)} / {formatTime(data.duration)}
          </span>
          {droppedCount > 0 && (
            <span className="midi-warning">
              {droppedCount} note{droppedCount > 1 ? 's' : ''} can't fit this instrument
            </span>
          )}
        </div>
      )}
    </section>
  );
}
