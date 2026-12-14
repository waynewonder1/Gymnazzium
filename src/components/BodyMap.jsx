// A simple front + back body figure with the muscles an exercise works lit up: the main muscle
// in red, the others in soft red. Our own drawing, made of plain shapes, so it fits any theme.
// muscles: names from data/exerciseMeta.js (Chest, Back, Legs…); side: 'both' | 'front' | 'back'.

// Each part: [shape, attributes, muscle it belongs to (or null)]. Drawn in a 100 × 200 box.
const mirror = (cx) => [cx, 100 - cx];
const pair = (cx, cy, rx, ry, muscle) => mirror(cx).map((x) => ['ellipse', { cx: x, cy, rx, ry }, muscle]);

const COMMON = [
  ['circle', { cx: 50, cy: 17, r: 11 }, null],
  ['rect', { x: 45, y: 27, width: 10, height: 7, rx: 2 }, null],
  ...pair(31, 42, 8, 7, 'Shoulders'),
  ...pair(21.5, 81, 4.5, 11, 'Forearms'),
  ...mirror(20).map((x) => ['circle', { cx: x, cy: 96, r: 3.6 }, null]),
  ...mirror(43).map((x) => ['ellipse', { cx: x, cy: 186, rx: 6, ry: 3 }, null]),
];

const FRONT = [
  ...COMMON,
  ...pair(42, 47, 8.5, 7, 'Chest'),
  ...pair(25.5, 59, 5, 10, 'Biceps'),
  ['rect', { x: 43.5, y: 55, width: 13, height: 27, rx: 4 }, 'Abs'],
  ...pair(37.5, 68, 3.6, 11, 'Obliques'),
  ['rect', { x: 38, y: 82, width: 24, height: 11, rx: 5 }, null],
  ...pair(43, 113, 7, 19, 'Legs'),
  ...pair(43.5, 152, 5, 14, 'Legs'),
];

const BACK = [
  ...COMMON,
  ['path', { d: 'M38 35 L62 35 L58 50 L42 50 Z' }, 'Back'],
  ...pair(40.5, 60, 7.5, 12, 'Back'),
  ['rect', { x: 44, y: 70, width: 12, height: 13, rx: 3 }, 'Back'],
  ...pair(25.5, 59, 5, 10, 'Triceps'),
  ...pair(43, 91, 8, 8, 'Glutes'),
  ...pair(43, 118, 6.5, 16, 'Legs'),
  ...pair(43.5, 152, 5.5, 14, 'Legs'),
];

// The body outline under the muscles: torso, and arms and legs as thick rounded strokes.
function Silhouette() {
  return (
    <g className="bm-body">
      <circle cx="50" cy="17" r="11" />
      <rect x="45" y="26" width="10" height="9" rx="2" />
      <path d="M31 35 Q50 31 69 35 L66 60 Q63 76 63 93 L37 93 Q37 76 34 60 Z" />
      <path className="bm-limb" d="M31 40 L26 62 L21.5 90 M69 40 L74 62 L78.5 90" />
      <path className="bm-limb leg" d="M43 92 L43 132 L43.5 180 M57 92 L57 132 L56.5 180" />
    </g>
  );
}

const HEART = 'M50 52 C 44 46, 38 51, 44 57 L50 62 L56 57 C 62 51, 56 46, 50 52 Z';

function Figure({ parts, muscles, x, heart }) {
  const level = (m) => (!m ? '' : m === muscles[0] ? ' on' : muscles.includes(m) ? ' on2' : '');
  return (
    <g transform={`translate(${x} 0)`}>
      <Silhouette />
      {parts.map(([Shape, attrs, m], i) => (
        <Shape key={i} {...attrs} className={`bm-part${level(m)}`} />
      ))}
      {heart && <path d={HEART} className="bm-heart" />}
    </g>
  );
}

function BodyMap({ muscles = [], side = 'both', className = '' }) {
  const cardio = muscles.includes('Cardio');
  const both = side === 'both';
  return (
    <svg className={`body-map ${className}`} viewBox={`0 0 ${both ? 200 : 100} 192`} aria-hidden="true" focusable="false">
      {side !== 'back' && <Figure parts={FRONT} muscles={muscles} x={0} heart={cardio} />}
      {side !== 'front' && <Figure parts={BACK} muscles={muscles} x={both ? 100 : 0} />}
    </svg>
  );
}

export default BodyMap;
