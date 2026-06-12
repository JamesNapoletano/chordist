import { useState } from 'react';
import { NOTE_NAMES } from '../theory/notes';
import { CHORD_QUALITIES, type QualityGroup } from '../theory/chords';

export interface LibraryChord {
  rootPc: number;
  qualityId: string;
}

interface ChordLibraryProps {
  active: LibraryChord | null;
  onSelect: (chord: LibraryChord) => void;
  onClear: () => void;
}

const GROUPS: QualityGroup[] = ['Triads', 'Sevenths', 'Extended', 'Altered'];

export function ChordLibrary({ active, onSelect, onClear }: ChordLibraryProps) {
  const [root, setRoot] = useState(active?.rootPc ?? 0);

  const pickRoot = (r: number) => {
    setRoot(r);
    if (active) onSelect({ rootPc: r, qualityId: active.qualityId });
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Chord library</h2>
        {active && (
          <button className="btn-small" onClick={onClear}>
            Clear
          </button>
        )}
      </div>

      <div className="root-grid">
        {NOTE_NAMES.map((name, r) => (
          <button
            key={name}
            className={`root-btn${root === r ? ' is-active' : ''}`}
            onClick={() => pickRoot(r)}
          >
            {name}
          </button>
        ))}
      </div>

      {GROUPS.map((group) => (
        <div key={group} className="quality-group">
          <h3>{group}</h3>
          <div className="quality-grid">
            {CHORD_QUALITIES.filter((q) => q.group === group).map((q) => {
              const isActive = active?.qualityId === q.id && active?.rootPc === root;
              return (
                <button
                  key={q.id}
                  className={`quality-btn${isActive ? ' is-active' : ''}`}
                  title={q.name}
                  onClick={() => onSelect({ rootPc: root, qualityId: q.id })}
                >
                  {NOTE_NAMES[root]}
                  {q.symbol}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
