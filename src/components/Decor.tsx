/**
 * Original, static decorative artwork (no animation): evergreen boughs, gold stars
 * and warm string lights, drawn procedurally as inline SVG. Kept at the margins.
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NEEDLE_COLORS = ['#2E5E48', '#3A6B53', '#264F3D', '#447A5E', '#1F4434'];

interface BoughProps {
  length: number;
  seed: number;
  /** Rotation of the whole bough in degrees. */
  angle?: number;
  x?: number;
  y?: number;
  scale?: number;
  opacity?: number;
}

function Bough({ length, seed, angle = 0, x = 0, y = 0, scale = 1, opacity = 1 }: BoughProps) {
  const r = rng(seed);
  const bend = (r() - 0.5) * length * 0.18;
  // quadratic stem from (0,0) to (length,0) with control point (length/2, bend)
  const point = (t: number) => {
    const px = length * t;
    const py = 2 * (1 - t) * t * bend;
    return [px, py];
  };
  const needles: JSX.Element[] = [];
  const count = Math.floor(length / 3.2);
  for (let i = 2; i < count; i++) {
    const t = i / count;
    const [px, py] = point(t);
    const taper = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15));
    for (const side of [-1, 1]) {
      const len = (13 + r() * 7) * taper;
      const a = ((side * (48 + r() * 18) + 8) * Math.PI) / 180;
      const ex = px + Math.cos(a) * len * 0.6;
      const ey = py + Math.sin(a) * len;
      needles.push(
        <line
          key={`${i}${side}`}
          x1={px}
          y1={py}
          x2={ex}
          y2={ey}
          stroke={NEEDLE_COLORS[Math.floor(r() * NEEDLE_COLORS.length)]}
          strokeWidth={1.6}
          strokeLinecap="round"
        />,
      );
    }
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} opacity={opacity}>
      <path d={`M0 0 Q ${length / 2} ${bend * 2} ${length} 0`} stroke="#3B2A1E" strokeWidth={2.2} fill="none" />
      {needles}
    </g>
  );
}

export function StarShape({ cx, cy, r, fill = '#F5CF78', opacity = 1 }: { cx: number; cy: number; r: number; fill?: string; opacity?: number }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return <polygon points={pts.join(' ')} fill={fill} opacity={opacity} />;
}

function Light({ cx, cy, warm = true }: { cx: number; cy: number; warm?: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={9} fill="url(#cbtf-glow)" />
      <circle cx={cx} cy={cy} r={2.6} fill={warm ? '#FBE3A6' : '#F5CF78'} />
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <radialGradient id="cbtf-glow">
        <stop offset="0%" stopColor="#F5CF78" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#F5CF78" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** A corner spray of evergreen with a few lights, for the song selection screen. */
export function CornerGarland({ flip = false, className }: { flip?: boolean; className?: string }) {
  const lights: [number, number][] = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    lights.push([20 + t * 330, 28 + Math.sin(t * Math.PI) * 46 + t * 10]);
  }
  return (
    <svg
      className={className}
      viewBox="0 0 380 200"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <Defs />
      <Bough length={300} seed={7} angle={8} x={-10} y={18} />
      <Bough length={230} seed={11} angle={28} x={-6} y={10} scale={0.95} />
      <Bough length={170} seed={23} angle={-4} x={60} y={12} scale={0.8} opacity={0.9} />
      <Bough length={150} seed={31} angle={52} x={-4} y={4} scale={0.85} />
      <path
        d={`M ${lights.map(([x, y]) => `${x} ${y}`).join(' L ')}`}
        stroke="#BECBC3"
        strokeOpacity={0.35}
        strokeWidth={1}
        fill="none"
      />
      {lights.map(([x, y], i) => (
        <Light key={i} cx={x} cy={y} warm={i % 2 === 0} />
      ))}
      <StarShape cx={330} cy={118} r={9} />
      <StarShape cx={250} cy={150} r={5} opacity={0.8} />
      <StarShape cx={120} cy={142} r={6} opacity={0.9} />
    </svg>
  );
}

/** A faint sprig for the corners of the performance view. Never sits behind text. */
export function FaintSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 120"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <Bough length={180} seed={5} angle={10} x={-6} y={10} opacity={0.55} />
      <Bough length={120} seed={19} angle={38} x={-4} y={4} scale={0.9} opacity={0.45} />
      <StarShape cx={150} cy={58} r={5} opacity={0.5} />
    </svg>
  );
}

/** Small row of stars used as a divider under the title. */
export function StarDivider() {
  return (
    <svg className="star-divider" viewBox="0 0 160 20" aria-hidden="true" focusable="false">
      <line x1="0" y1="10" x2="62" y2="10" stroke="#F5CF78" strokeOpacity="0.5" />
      <line x1="98" y1="10" x2="160" y2="10" stroke="#F5CF78" strokeOpacity="0.5" />
      <StarShape cx={70} cy={10} r={3.5} opacity={0.7} />
      <StarShape cx={80} cy={10} r={7} />
      <StarShape cx={90} cy={10} r={3.5} opacity={0.7} />
    </svg>
  );
}
