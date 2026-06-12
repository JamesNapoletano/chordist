import { intervalRole, pc, pcName, type IntervalRole } from '../theory/notes';

export interface ChordContext {
  rootPc: number;
  tonePcs: Set<number>;
}

interface FretboardProps {
  /** Open-string MIDI notes, index 0 = lowest string (drawn at the bottom). */
  tuning: number[];
  /** 0 = fretless (renders 12 positions without fret wires). */
  fretCount: number;
  /** Per string: null = muted, 0 = open, n = fretted at n. */
  selection: (number | null)[];
  onChange: (selection: (number | null)[]) => void;
  /** Active chord (library selection or top detection) used for coloring. */
  context: ChordContext | null;
  /** When true, ghost every chord tone of the context across the whole board. */
  showAll: boolean;
}

export const ROLE_COLORS: Record<IntervalRole, string> = {
  root: '#ef476f',
  third: '#06d6a0',
  fifth: '#3a9fd9',
  seventh: '#ffd166',
  extension: '#b07ce8',
};
const NEUTRAL = '#4cc9f0';

const NUT_X = 84;
const FRET_W = 58;
const STR_GAP = 38;
const PAD_TOP = 26;
const MARKER_FRETS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE_MARKERS = [12, 24];

export function Fretboard({ tuning, fretCount, selection, onChange, context, showAll }: FretboardProps) {
  const fretless = fretCount === 0;
  const frets = fretless ? 12 : fretCount;
  const strings = tuning.length;

  const width = NUT_X + frets * FRET_W + 16;
  const boardTop = PAD_TOP - 16;
  const boardBottom = PAD_TOP + (strings - 1) * STR_GAP + 16;
  const height = boardBottom + 30;

  const yOf = (s: number) => PAD_TOP + (strings - 1 - s) * STR_GAP;
  const xOf = (f: number) => (f === 0 ? NUT_X - 32 : NUT_X + (f - 0.5) * FRET_W);

  const colorFor = (notePc: number): string =>
    context ? ROLE_COLORS[intervalRole(notePc - context.rootPc)] : NEUTRAL;

  const toggleNut = (s: number) =>
    onChange(selection.map((f, i) => (i === s ? (f === 0 ? null : 0) : f)));
  const toggleFret = (s: number, f: number) =>
    onChange(selection.map((cur, i) => (i === s ? (cur === f ? null : f) : cur)));

  const markerY = (boardTop + boardBottom) / 2;

  return (
    <div className="fretboard-scroll">
      <svg
        className="fretboard"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Fretboard"
      >
        {/* board */}
        <rect
          x={NUT_X}
          y={boardTop}
          width={frets * FRET_W}
          height={boardBottom - boardTop}
          rx={4}
          fill="#33271f"
          stroke="#4a3a2e"
        />

        {/* position markers */}
        {MARKER_FRETS.filter((f) => f <= frets).map((f) => (
          <circle key={`mk${f}`} cx={xOf(f)} cy={markerY} r={6} fill="#d8c9a8" opacity={0.22} />
        ))}
        {DOUBLE_MARKERS.filter((f) => f <= frets).map((f) => (
          <g key={`mk${f}`} opacity={0.22} fill="#d8c9a8">
            <circle cx={xOf(f)} cy={markerY - STR_GAP} r={6} />
            <circle cx={xOf(f)} cy={markerY + STR_GAP} r={6} />
          </g>
        ))}

        {/* fret wires (dashed position guides when fretless) */}
        {Array.from({ length: frets }, (_, i) => i + 1).map((f) => (
          <line
            key={`fw${f}`}
            x1={NUT_X + f * FRET_W}
            y1={boardTop}
            x2={NUT_X + f * FRET_W}
            y2={boardBottom}
            stroke={fretless ? '#d8c9a8' : '#8a8f98'}
            strokeWidth={fretless ? 1 : 2.5}
            strokeDasharray={fretless ? '3 5' : undefined}
            opacity={fretless ? 0.25 : 0.8}
          />
        ))}

        {/* nut */}
        <rect x={NUT_X - 5} y={boardTop} width={6} height={boardBottom - boardTop} fill="#dde3ea" rx={2} />

        {/* strings */}
        {tuning.map((midi, s) => (
          <g key={`str${s}`}>
            <line
              x1={NUT_X}
              y1={yOf(s)}
              x2={NUT_X + frets * FRET_W}
              y2={yOf(s)}
              stroke="#c8ccd4"
              strokeWidth={1 + 1.8 * (strings > 1 ? 1 - s / (strings - 1) : 0.5)}
              opacity={0.85}
            />
            {/* open-string tuning label */}
            <text x={10} y={yOf(s) + 4} className="fb-tuning-label">
              {pcName(midi)}
            </text>
          </g>
        ))}

        {/* fret numbers */}
        {[...MARKER_FRETS, ...DOUBLE_MARKERS, 1]
          .filter((f) => f <= frets)
          .map((f) => (
            <text key={`fn${f}`} x={xOf(f)} y={boardBottom + 18} className="fb-fret-number">
              {f}
            </text>
          ))}

        {/* per-cell content */}
        {tuning.map((midi, s) => {
          const sel = selection[s];
          const cells = [];
          for (let f = 0; f <= frets; f++) {
            const notePc = pc(midi + f);
            const isSelected = sel === f;
            const inOverlay = showAll && context !== null && context.tonePcs.has(notePc);
            const x = xOf(f);
            const y = yOf(s);

            if (isSelected) {
              cells.push(
                <g key={`n${s}-${f}`} className="fb-note">
                  <circle cx={x} cy={y} r={14} fill={colorFor(notePc)} stroke="#0e0f12" strokeWidth={1.5} />
                  <text x={x} y={y + 4} className="fb-note-label">
                    {pcName(notePc)}
                  </text>
                </g>,
              );
            } else if (inOverlay) {
              cells.push(
                <g key={`o${s}-${f}`} className="fb-ghost">
                  <circle
                    cx={x}
                    cy={y}
                    r={12}
                    fill={colorFor(notePc)}
                    fillOpacity={0.14}
                    stroke={colorFor(notePc)}
                    strokeOpacity={0.65}
                    strokeWidth={1.5}
                  />
                  <text x={x} y={y + 3.5} className="fb-ghost-label" fill={colorFor(notePc)}>
                    {pcName(notePc)}
                  </text>
                </g>,
              );
            }
          }

          // muted marker (only when nothing is drawn in the open slot)
          const openPc = pc(midi);
          const openOverlay = showAll && context !== null && context.tonePcs.has(openPc);
          if (sel === null && !openOverlay) {
            cells.push(
              <text key={`x${s}`} x={xOf(0)} y={yOf(s) + 4.5} className="fb-mute">
                ✕
              </text>,
            );
          }

          // click targets on top
          cells.push(
            <rect
              key={`c${s}-nut`}
              x={NUT_X - 56}
              y={yOf(s) - STR_GAP / 2}
              width={52}
              height={STR_GAP}
              fill="transparent"
              className="fb-hit"
              onClick={() => toggleNut(s)}
            >
              <title>{`String ${strings - s} open (${pcName(openPc)}) — click to toggle open / muted`}</title>
            </rect>,
          );
          for (let f = 1; f <= frets; f++) {
            cells.push(
              <rect
                key={`c${s}-${f}`}
                x={NUT_X + (f - 1) * FRET_W}
                y={yOf(s) - STR_GAP / 2}
                width={FRET_W}
                height={STR_GAP}
                fill="transparent"
                className="fb-hit"
                onClick={() => toggleFret(s, f)}
              >
                <title>{`${pcName(pc(midi + f))} — string ${strings - s}, fret ${f}`}</title>
              </rect>,
            );
          }
          return <g key={`cells${s}`}>{cells}</g>;
        })}
      </svg>
    </div>
  );
}
