import { midiToName, type IntervalRole } from '../theory/notes';
import type { DetectedChord } from '../theory/chords';
import { ROLE_COLORS } from './Fretboard';

interface ChordInfoProps {
  detected: DetectedChord[];
  /** Formatted name of the active library chord, if any. */
  libraryName: string | null;
  soundingMidis: number[];
  showAll: boolean;
  hasContext: boolean;
  onToggleShowAll: (v: boolean) => void;
  onClearBoard: () => void;
  onPlay: () => void;
  soundOnMap: boolean;
  onToggleSoundOnMap: (v: boolean) => void;
  onResetShape?: () => void;
}

const LEGEND: { role: IntervalRole; label: string }[] = [
  { role: 'root', label: 'Root' },
  { role: 'third', label: '3rd' },
  { role: 'fifth', label: '5th' },
  { role: 'seventh', label: '7th' },
  { role: 'extension', label: 'Ext.' },
];

export function ChordInfo({
  detected,
  libraryName,
  soundingMidis,
  showAll,
  hasContext,
  onToggleShowAll,
  onClearBoard,
  onPlay,
  soundOnMap,
  onToggleSoundOnMap,
  onResetShape,
}: ChordInfoProps) {
  const top = detected[0];
  const alternatives = detected.slice(1, 4);
  const sorted = [...soundingMidis].sort((a, b) => a - b);

  return (
    <div className="chord-info">
      <div className="chord-info-main">
        {libraryName && (
          <div className="chord-block">
            <span className="chord-label">Library</span>
            <span className="chord-name chord-name-lib">{libraryName}</span>
          </div>
        )}
        <div className="chord-block">
          <span className="chord-label">Detected</span>
          <span className="chord-name">
            {top ? top.name : sorted.length > 0 ? '—' : 'Click the board to map a chord'}
          </span>
          {top?.missingFifth && <span className="chord-note">(no 5th)</span>}
        </div>
        {alternatives.length > 0 && (
          <div className="chord-block chord-alts">
            <span className="chord-label">Also</span>
            <span>{alternatives.map((c) => c.name).join('  ·  ')}</span>
          </div>
        )}
        {sorted.length > 0 && (
          <div className="chord-block">
            <span className="chord-label">Notes</span>
            <span className="chord-notes">{sorted.map(midiToName).join('  ')}</span>
          </div>
        )}
      </div>

      <div className="chord-info-controls">
        <button
          className="btn-play"
          disabled={soundingMidis.length === 0}
          onClick={onPlay}
          title="Play the mapped chord"
        >
          ▶ Play
        </button>
        <label className="toggle" title="Play notes as you map them (and when stepping through a MIDI file)">
          <input
            type="checkbox"
            checked={soundOnMap}
            onChange={(e) => onToggleSoundOnMap(e.target.checked)}
          />
          <span>🔊 Sound on map</span>
        </label>
        <label className={`toggle${hasContext ? '' : ' is-disabled'}`}>
          <input
            type="checkbox"
            checked={showAll}
            disabled={!hasContext}
            onChange={(e) => onToggleShowAll(e.target.checked)}
          />
          <span>Show all chord tones</span>
        </label>
        {onResetShape && (
          <button className="btn-small" onClick={onResetShape}>
            Reset shape
          </button>
        )}
        <button className="btn-small" onClick={onClearBoard}>
          Clear board
        </button>
      </div>

      {hasContext && (
        <div className="legend">
          {LEGEND.map(({ role, label }) => (
            <span key={role} className="legend-item">
              <span className="legend-dot" style={{ background: ROLE_COLORS[role] }} />
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
