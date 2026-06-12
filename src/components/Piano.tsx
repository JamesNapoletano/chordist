import { useEffect, useRef } from 'react';
import { intervalRole, midiOctave, midiToName, pc, pcName } from '../theory/notes';
import { ROLE_COLORS, type ChordContext } from './Fretboard';

interface PianoProps {
  /** Selected MIDI notes. */
  selection: number[];
  onChange: (selection: number[]) => void;
  context: ChordContext | null;
  showAll: boolean;
}

const LOW = 21; // A0
const HIGH = 108; // C8
const WHITE_W = 26;
const WHITE_H = 128;
const BLACK_W = 16;
const BLACK_H = 78;
const NEUTRAL = '#4cc9f0';

const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(pc(midi));

function whiteIndex(midi: number): number {
  let count = 0;
  for (let m = LOW; m < midi; m++) if (!isBlack(m)) count++;
  return count;
}

export function Piano({ selection, onChange, context, showAll }: PianoProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // start scrolled to middle C
    const el = scrollRef.current;
    if (el) el.scrollLeft = whiteIndex(60) * WHITE_W - el.clientWidth / 2 + WHITE_W;
  }, []);

  const selected = new Set(selection);
  const colorFor = (notePc: number): string =>
    context ? ROLE_COLORS[intervalRole(notePc - context.rootPc)] : NEUTRAL;

  const toggle = (midi: number) =>
    onChange(
      selected.has(midi)
        ? selection.filter((m) => m !== midi)
        : [...selection, midi].sort((a, b) => a - b),
    );

  const keys: number[] = [];
  for (let m = LOW; m <= HIGH; m++) keys.push(m);
  const whites = keys.filter((m) => !isBlack(m));
  const blacks = keys.filter((m) => isBlack(m));
  const width = whites.length * WHITE_W;

  const marker = (midi: number, x: number, y: number) => {
    const notePc = pc(midi);
    const isSel = selected.has(midi);
    const ghost = !isSel && showAll && context !== null && context.tonePcs.has(notePc);
    if (!isSel && !ghost) return null;
    const color = colorFor(notePc);
    return (
      <g key={`m${midi}`} pointerEvents="none">
        <circle
          cx={x}
          cy={y}
          r={9}
          fill={isSel ? color : 'transparent'}
          stroke={color}
          strokeOpacity={isSel ? 1 : 0.7}
          strokeWidth={1.5}
        />
        {isSel && (
          <text x={x} y={y + 3} className="piano-marker-label">
            {pcName(notePc)}
          </text>
        )}
      </g>
    );
  };

  return (
    <div className="board-scroll" ref={scrollRef}>
      <svg
        className="piano"
        width={width}
        height={WHITE_H + 4}
        viewBox={`0 0 ${width} ${WHITE_H + 4}`}
        role="img"
        aria-label="Piano keyboard"
      >
        {whites.map((m) => {
          const x = whiteIndex(m) * WHITE_W;
          return (
            <g key={m}>
              <rect
                x={x}
                y={2}
                width={WHITE_W}
                height={WHITE_H}
                fill="#f2f3f5"
                stroke="#1a1c21"
                strokeWidth={1}
                rx={3}
                className="piano-key"
                onClick={() => toggle(m)}
              >
                <title>{midiToName(m)}</title>
              </rect>
              {pc(m) === 0 && (
                <text x={x + WHITE_W / 2} y={WHITE_H - 6} className="piano-c-label">
                  C{midiOctave(m)}
                </text>
              )}
              {marker(m, x + WHITE_W / 2, WHITE_H - 24)}
            </g>
          );
        })}
        {blacks.map((m) => {
          const x = (whiteIndex(m - 1) + 1) * WHITE_W - BLACK_W / 2;
          return (
            <g key={m}>
              <rect
                x={x}
                y={2}
                width={BLACK_W}
                height={BLACK_H}
                fill="#23262d"
                stroke="#0c0d10"
                strokeWidth={1}
                rx={2.5}
                className="piano-key"
                onClick={() => toggle(m)}
              >
                <title>{midiToName(m)}</title>
              </rect>
              {marker(m, x + BLACK_W / 2, BLACK_H - 14)}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
