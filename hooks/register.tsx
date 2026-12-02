import type { Register, ThemeMessageRule, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

const { theme, problems } = makeColors({
  label: 'Alpine Christmas',
  roles: { accent: '#1f6fb2', danger: '#c8102e', success: '#2e7d4f', warning: '#d09a1a', pro: '#7b4a9e' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e6ecf1',
        'surface-1': '#eef2f6',
        'surface-2': '#f7f9fb',
        'text-primary': '#14243a',
        'text-secondary': '#36475d',
        'text-muted': '#536377',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0c1522',
        'surface-1': '#121d2c',
        'surface-2': '#182536',
        'surface-3': '#1e2d40',
        'text-primary': '#eef3f8',
        'text-secondary': '#c6d1dd',
        'text-muted': '#9fadbd',
      },
    },
  },
})

type Point = readonly [number, number]

function random(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const WIDTH = 1600
const HEIGHT = 1000

const fmt = (n: number) => n.toFixed(1).replace(/\.0$/, '')
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const polygon = (points: readonly Point[]) => `M${points.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join('L')}Z`
const polyline = (points: readonly Point[]) => `M${points.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join('L')}`

function insidePolygon([x, y]: Point, points: readonly Point[]): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!
    const [xj, yj] = points[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function distanceToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function distanceToLine(point: Point, line: readonly Point[]): number {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    best = Math.min(best, distanceToSegment(point, line[i - 1]!, line[i]!))
  }
  return best
}

function smooth(points: readonly Point[], steps = 8): Point[] {
  const out: Point[] = [points[0]!]
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!
    const p1 = points[i]!
    const p2 = points[i + 1]!
    const p3 = points[Math.min(points.length - 1, i + 2)]!
    for (let s = 1; s <= steps; s++) {
      const t = s / steps
      const t2 = t * t
      const t3 = t2 * t
      const at = (k: 0 | 1) =>
        0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
      out.push([at(0), at(1)])
    }
  }
  return out
}

function snowLayer(seed: number, count: number, minR: number, maxR: number): string {
  const next = random(seed)
  const flakes: string[] = []
  for (let i = 0; i < count; i++) {
    const x = Math.round(next() * WIDTH)
    const y = Math.round(next() * HEIGHT)
    const r = fmt(minR + next() * (maxR - minR))
    flakes.push(`<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y - HEIGHT}" r="${r}"/>`)
  }
  return flakes.join('')
}

const PHASES = 4

function phased(marks: readonly string[], cls: string, seconds: number): string {
  const groups = Array.from({ length: PHASES }, () => [] as string[])
  marks.forEach((mark, i) => groups[i % PHASES]!.push(mark))
  return groups
    .map((group, i) => `<g class="${cls}" style="animation-delay:-${fmt((i * seconds) / PHASES)}s">${group.join('')}</g>`)
    .join('')
}

function stars(seed: number, count: number): string {
  const next = random(seed)
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const x = Math.round(next() * WIDTH)
    const y = Math.round(next() * 420)
    out.push(`<circle cx="${x}" cy="${y}" r="${fmt(0.8 + next() * 1.3)}"/>`)
  }
  return phased(out, 'star', 7)
}

const RANGE: readonly Point[] = [
  [0, 690], [110, 560], [200, 610], [320, 460], [410, 530], [520, 410], [640, 550], [760, 440],
  [860, 530], [980, 390], [1070, 460], [1190, 360], [1300, 480], [1420, 410], [1520, 500], [1600, 450],
]

function snowCaps(points: readonly Point[], depth: number): string {
  const caps: string[] = []
  for (let i = 1; i < points.length - 1; i++) {
    const [prev, peak, next] = [points[i - 1]!, points[i]!, points[i + 1]!]
    if (peak[1] >= prev[1] || peak[1] >= next[1]) {
      continue
    }
    const left = lerp(peak, prev, depth)
    const right = lerp(peak, next, depth)
    caps.push(
      polygon([left, peak, right, lerp(peak, right, 0.6), lerp(lerp(left, right, 0.5), peak, 0.15), lerp(peak, left, 0.6)]),
    )
  }
  return caps.join('')
}

const MOUNTAIN: readonly Point[] = [
  [560, 1000], [820, 520], [900, 470], [1010, 330], [1080, 260], [1150, 170],
  [1230, 270], [1300, 300], [1400, 420], [1520, 520], [1650, 600], [1650, 1000],
]
const MOUNTAIN_SHADE: readonly Point[] = [
  [1150, 170], [1230, 270], [1300, 300], [1400, 420], [1520, 520], [1650, 600], [1650, 1000], [1250, 1000], [1230, 620], [1190, 400],
]
const ROCKS = [
  polygon([[1150, 170], [1168, 205], [1158, 232], [1142, 200]]),
  polygon([[1230, 270], [1250, 300], [1236, 330], [1222, 292]]),
  polygon([[1080, 260], [1094, 268], [1086, 300], [1074, 282]]),
]

const LEFT_HILL: readonly Point[] = [
  [-20, 1000], [120, 800], [260, 690], [360, 640], [440, 660], [560, 740], [700, 860], [780, 1000],
]

type Trail = { id: string; color: 't-green' | 't-blue' | 't-red' | 't-black'; points: Point[] }

const TRAILS: readonly Trail[] = [
  {
    id: 'sleigh-ride',
    color: 't-green',
    points: smooth([[1075, 262], [1010, 330], [940, 420], [990, 500], [870, 580], [950, 660], [840, 740], [960, 820], [1035, 890]]),
  },
  {
    id: 'edelweiss',
    color: 't-blue',
    points: smooth([[1190, 225], [1250, 300], [1310, 390], [1265, 480], [1340, 570], [1255, 660], [1300, 750], [1185, 840], [1090, 895]]),
  },
  {
    id: 'vin-chaud',
    color: 't-red',
    points: smooth([[1258, 308], [1330, 372], [1400, 440], [1455, 520], [1405, 605], [1475, 690], [1425, 775], [1350, 845], [1285, 900]]),
  },
  {
    id: 'comet',
    color: 't-black',
    points: smooth([[1150, 185], [1135, 245], [1162, 310], [1140, 375], [1158, 440], [1120, 520], [1165, 600], [1115, 690], [1150, 770], [1090, 850], [1060, 893]]),
  },
]
const BUNNY_HILL = smooth([[362, 652], [310, 705], [372, 765], [296, 832], [330, 905]])

const GONDOLA_BASE: Point = [1080, 893]
const GONDOLA_TOP: Point = [1196, 224]

const LIFT_BOTTOM: Point = [110, 770]
const LIFT_TOP: Point = [350, 595]

function forestOn(region: readonly Point[], clearings: readonly (readonly Point[])[], seed: number, attempts: number, top: number): string {
  const next = random(seed)
  const trees: string[] = []
  for (let i = 0; i < attempts; i++) {
    const point: Point = [next() * WIDTH, top + next() * (930 - top)]
    if (!insidePolygon(point, region) || clearings.some(line => distanceToLine(point, line) < 20)) {
      continue
    }
    const h = 12 + ((point[1] - top) / (930 - top)) * 11
    const [x, y] = point
    const [r, w] = [Math.round, Math.round(h * 0.36)]
    trees.push(`M${r(x)} ${r(y - h)}l${w} ${r(h)}h${-2 * w}Z`)
  }
  return `<path class="forest" d="${trees.join('')}"/>`
}

const FOREST =
  forestOn(MOUNTAIN, [...TRAILS.map(trail => trail.points), [GONDOLA_BASE, GONDOLA_TOP]], 91, 1500, 440) +
  forestOn(LEFT_HILL, [BUNNY_HILL, [LIFT_BOTTOM, LIFT_TOP]], 93, 460, 690)

function trailMap(closed: ReadonlySet<string>): string {
  const casings = [...TRAILS.map(trail => trail.points), BUNNY_HILL]
    .map(points => `<path class="trail-casing" d="${polyline(points)}"/>`)
    .join('')
  const trails =
    TRAILS.map(trail => `<path class="trail ${closed.has(trail.color) ? 't-closed' : trail.color}" d="${polyline(trail.points)}"/>`).join('') +
    `<path class="trail ${closed.has('t-green') ? 't-closed' : 't-green'}" d="${polyline(BUNNY_HILL)}"/>`
  return FOREST + casings + trails
}

function sign([x, y]: Point, symbol: 'circle' | 'square' | 'red' | 'diamond' | 'double'): string {
  const plate = `<rect class="sign" x="${fmt(x - 13)}" y="${fmt(y - 13)}" width="26" height="26" rx="5"/>`
  const diamond = (cx: number) => polygon([[cx, y - 7], [cx + 6, y], [cx, y + 7], [cx - 6, y]])
  switch (symbol) {
    case 'circle':
      return `${plate}<circle class="mark-green" cx="${fmt(x)}" cy="${fmt(y)}" r="7"/>`
    case 'square':
      return `${plate}<rect class="mark-blue" x="${fmt(x - 6.5)}" y="${fmt(y - 6.5)}" width="13" height="13"/>`
    case 'red':
      return `${plate}<path class="mark-red" d="${diamond(x)}"/>`
    case 'diamond':
      return `${plate}<path class="mark-black" d="${diamond(x)}"/>`
    case 'double':
      return `<rect class="sign" x="${fmt(x - 19)}" y="${fmt(y - 13)}" width="38" height="26" rx="5"/><path class="mark-black" d="${diamond(x - 7)}${diamond(x + 7)}"/>`
  }
}

function signs(): string {
  return [
    sign([1040, 278], 'circle'),
    sign([1284, 292], 'square'),
    sign([1108, 200], 'double'),
    sign([1372, 466], 'red'),
    sign([1186, 446], 'diamond'),
    sign([392, 660], 'circle'),
  ].join('')
}

const trailScale = (y: number) => 0.55 + ((y - 185) / 710) * 1.0

const fmt2 = (n: number) => n.toFixed(2).replace(/\.?0+$/, '')
const pose = ([x, y]: Point, facing: number) => {
  const s = trailScale(y)
  return `transform:translate(${fmt(x)}px,${fmt(y)}px) scale(${fmt2(facing * s)},${fmt2(s)})`
}

function skierKeyframes(name: string, trail: readonly Point[]): string {
  const points = trail.filter((_, i) => i % 2 === 0 || i === trail.length - 1)
  const lengths = [0]
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]))
  }
  const total = lengths[lengths.length - 1]!
  let facing = Math.sign(points[1]![0] - points[0]![0]) || 1
  const frames: string[] = [`0%{${pose(points[0]!, facing)};opacity:0}`]
  points.forEach((point, i) => {
    const pct = 4 + (lengths[i]! / total) * 92
    const dx = points[Math.min(points.length - 1, i + 1)]![0] - point[0]
    const turned = Math.abs(dx) > 0.5 && Math.sign(dx) !== facing
    if (turned) {
      frames.push(`${fmt2(pct - 0.05)}%{${pose(point, facing)};opacity:1}`)
      facing = -facing
    }
    frames.push(`${fmt2(pct)}%{${pose(point, facing)};opacity:1}`)
  })
  frames.push(`100%{${pose(points[points.length - 1]!, facing)};opacity:0}`)
  return `@keyframes ${name}{${frames.join('')}}`
}

const SKIER = `<path class="skis" d="M-14 12L14 7" stroke-width="2.4"/>
<path class="poles" d="M3-5L-9 9M5-6L12 10" stroke-width="1.1"/>
<path class="legs" d="M-4 10L-1 2L5 9" stroke-width="3.6"/>
<path class="jacket" d="M-1 2L3-8" stroke-width="6"/>
<circle class="helmet" cx="5" cy="-12" r="3.4"/>`

const SKIER_RUNS = [
  { trail: 'comet', jacket: 'jacket-red', seconds: 26 },
  { trail: 'edelweiss', jacket: 'jacket-blue', seconds: 32 },
  { trail: 'sleigh-ride', jacket: 'jacket-gold', seconds: 38 },
  { trail: 'vin-chaud', jacket: 'jacket-green', seconds: 29 },
] as const

const SKIER_KEYFRAMES = SKIER_RUNS.map(run => skierKeyframes(`run-${run.trail}`, TRAILS.find(t => t.id === run.trail)!.points)).join('')

function skiers(closed: ReadonlySet<string>): string {
  return SKIER_RUNS.map((run, i) => {
    const trail = TRAILS.find(t => t.id === run.trail)!
    if (closed.has(trail.color)) {
      return ''
    }
    const rest = trail.points[Math.round(trail.points.length * (0.25 + i * 0.17))]!
    return `<g class="${run.jacket}" style="${pose(rest, 1)};animation:run-${run.trail} ${run.seconds}s linear infinite;animation-delay:-${i * 7}s">${SKIER}</g>`
  }).join('')
}

function station(x: number, y: number, height: number): string {
  const roof = polygon([[x - 5, y + 2], [x + 18, y - 14], [x + 41, y + 2]])
  const snow = polygon([[x - 6, y], [x + 18, y - 16], [x + 42, y], [x + 30, y - 4], [x + 18, y - 9], [x + 6, y - 4]])
  return `<rect class="station" x="${x}" y="${y}" width="36" height="${height}"/><path class="roof" d="${roof}"/><path class="roof-snow" d="${snow}"/><rect class="window" x="${x + 9}" y="${y + 12}" width="18" height="12"/>`
}

function cableway(
  id: string,
  bottom: Point,
  top: Point,
  count: number,
  seconds: number,
  car: (x: number, y: number) => string,
  towers: readonly number[],
): { keyframes: string; markup: string } {
  const [dx, dy] = [(top[0] - bottom[0]) / count, (top[1] - bottom[1]) / count]
  const cars: string[] = []
  for (let k = -1; k <= count; k++) {
    cars.push(car(bottom[0] + k * dx, bottom[1] + k * dy))
  }
  const towerMarks = towers
    .map(t => {
      const [x, y] = lerp(bottom, top, t)
      return `<path class="tower" d="M${fmt(x)} ${fmt(y - 4)}V${fmt(y + 48)}M${fmt(x - 8)} ${fmt(y - 4)}H${fmt(x + 8)}" stroke-width="3"/>`
    })
    .join('')
  const [minX, maxX] = [Math.min(bottom[0], top[0]), Math.max(bottom[0], top[0])]
  return {
    keyframes: `@keyframes ${id}{from{transform:translate(0,0)}to{transform:translate(${fmt(dx)}px,${fmt(dy)}px)}}`,
    markup: `<clipPath id="${id}-span"><rect x="${fmt(minX)}" y="0" width="${fmt(maxX - minX)}" height="${HEIGHT}"/></clipPath>
${towerMarks}<path class="cable" d="M${fmt(bottom[0])} ${fmt(bottom[1])}L${fmt(top[0])} ${fmt(top[1])}" stroke-width="1.4"/>
<g clip-path="url(#${id}-span)"><g style="animation:${id} ${seconds}s linear infinite">${cars.join('')}</g></g>`,
  }
}

const chair = (x: number, y: number) =>
  `<path class="hanger" d="M${fmt(x)} ${fmt(y)}V${fmt(y + 16)}M${fmt(x - 7)} ${fmt(y + 16)}H${fmt(x + 7)}V${fmt(y + 21)}" stroke-width="1.6"/>`
const cabin = (x: number, y: number) =>
  `<path class="hanger" d="M${fmt(x)} ${fmt(y)}V${fmt(y + 8)}" stroke-width="1.4"/><rect class="cabin" x="${fmt(x - 8)}" y="${fmt(y + 8)}" width="16" height="14" rx="3"/><rect class="cabin-window" x="${fmt(x - 5)}" y="${fmt(y + 11)}" width="10" height="5" rx="1"/>`

function pine(x: number, base: number, height: number, cls: string): string {
  const top = base - height
  const tiers: [number, number, number][] = [
    [0, 0.45, 0.2],
    [0.22, 0.72, 0.28],
    [0.45, 1, 0.36],
  ]
  const tree = tiers.map(([start, end, half]) => {
    const [y0, y1, dx] = [top + start * height, top + end * height, half * height]
    return polygon([[x, y0], [x + dx, y1], [x - dx, y1]])
  })
  const snow = tiers.map(([start, end, half]) => {
    const y0 = top + start * height
    const dx = half * height * 0.35
    const y1 = y0 + (end - start) * height * 0.35
    return polygon([[x, y0], [x + dx, y1], [x + dx * 0.3, y1 - 3], [x - dx * 0.4, y1 + 1], [x - dx, y1]])
  })
  return `<path class="${cls}" d="${tree.join('')}"/><path class="tree-snow" d="${snow.join('')}"/>`
}

const BULB_COLORS = ['#e63946', '#f4c542', '#3fb37f', '#4fa3ff', '#ff8fb1']

function bulbs(points: readonly Point[], r: number): string {
  return phased(
    points.map(([x, y], i) => `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${r}" fill="${BULB_COLORS[i % BULB_COLORS.length]}"/>`),
    'bulb',
    4.5,
  )
}

function christmasTree(x: number, base: number, height: number): string {
  const lights: Point[] = []
  const rows = 4
  for (let row = 1; row <= rows; row++) {
    const t = (row + 0.6) / (rows + 1.2)
    const half = height * 0.3 * t
    const perRow = 1 + row
    for (let i = 0; i < perRow; i++) {
      lights.push([x - half + ((i + 0.5) / perRow) * half * 2, base - height + t * height])
    }
  }
  const sy = base - height + 2
  const star = polygon([
    [x, sy - 14], [x + 4, sy - 4], [x + 14, sy - 4], [x + 6, sy + 2], [x + 9, sy + 12],
    [x, sy + 6], [x - 9, sy + 12], [x - 6, sy + 2], [x - 14, sy - 4], [x - 4, sy - 4],
  ])
  return `<rect class="trunk" x="${x - 7}" y="${base - 6}" width="14" height="16"/>${pine(x, base, height, 'pine')}${bulbs(lights, 3.2)}<path class="topper" d="${star}"/>`
}

function chalet(): string {
  const roofLeft: Point = [138, 884]
  const roofPeak: Point = [225, 822]
  const roofRight: Point = [312, 884]
  const lights: Point[] = []
  for (let i = 0; i <= 6; i++) {
    lights.push(lerp(roofLeft, roofPeak, i / 6))
  }
  for (let i = 1; i <= 6; i++) {
    lights.push(lerp(roofPeak, roofRight, i / 6))
  }
  return `<rect class="wall" x="158" y="876" width="134" height="58"/>
<path class="roof" d="${polygon([roofLeft, roofPeak, roofRight, [304, 888], [225, 834], [146, 888]])}"/>
<path class="roof-snow" d="${polygon([[134, 880], roofPeak, [316, 880], [306, 878], [262, 856], [240, 852], [225, 838], [196, 852], [144, 878]])}"/>
<rect class="window" x="172" y="892" width="26" height="20"/><rect class="window" x="252" y="892" width="26" height="20"/>
<rect class="door" x="214" y="898" width="22" height="36"/>
<path class="chimney" d="M268 830h16v28h-16Z"/>
${bulbs(lights, 3)}`
}

function baseLodge(): string {
  return `<rect class="wall" x="1020" y="884" width="110" height="40"/>
<path class="roof" d="${polygon([[1010, 888], [1075, 852], [1140, 888]])}"/>
<path class="roof-snow" d="${polygon([[1006, 886], [1075, 848], [1144, 886], [1124, 882], [1075, 860], [1026, 882]])}"/>
<rect class="window" x="1034" y="896" width="16" height="12"/><rect class="window" x="1067" y="896" width="16" height="12"/><rect class="window" x="1100" y="896" width="16" height="12"/>`
}

function foregroundPines(): string {
  const trees: [number, number, number][] = [
    [30, 945, 120], [80, 950, 90], [440, 945, 100], [500, 950, 76], [1330, 940, 96],
    [1390, 948, 128], [1460, 944, 92], [1530, 950, 118], [1590, 946, 84],
  ]
  return trees.map(([x, base, h]) => pine(x, base, h, 'pine')).join('')
}

const CHAIRLIFT = cableway('chairlift', LIFT_BOTTOM, LIFT_TOP, 6, 7, chair, [0.33, 0.66])
const GONDOLA = cableway('gondola', GONDOLA_BASE, GONDOLA_TOP, 7, 12, cabin, [0.2, 0.42, 0.64, 0.84])

type Look = { snow: 0 | 1 | 2 | 3; cloud: 0 | 1 | 2; closed: readonly string[] }

const DEFAULT_LOOK: Look = { snow: 1, cloud: 0, closed: [] }
const FLAKES = [[0, 0], [44, 18], [64, 24], [90, 34]] as const
const CLOUDS: readonly (readonly [number, number, number])[] = [
  [240, 250, 1.2], [760, 150, 1], [1330, 230, 1.4], [520, 330, 0.9], [1040, 90, 1.1], [1520, 120, 0.8],
]

const cloud = ([x, y, s]: readonly [number, number, number]) =>
  `<ellipse cx="${x}" cy="${y}" rx="${fmt(70 * s)}" ry="${fmt(22 * s)}"/><ellipse cx="${fmt(x - 34 * s)}" cy="${fmt(y - 14 * s)}" rx="${fmt(34 * s)}" ry="${fmt(22 * s)}"/><ellipse cx="${fmt(x + 22 * s)}" cy="${fmt(y - 20 * s)}" rx="${fmt(42 * s)}" ry="${fmt(28 * s)}"/>`

const scenes = new Map<string, string>()

function scene(look: Look): string {
  const key = `${look.snow}${look.cloud}${look.closed.join()}`
  const made = scenes.get(key)
  if (made !== undefined) {
    return made
  }
  const closed = new Set(look.closed)
  const [far, near] = FLAKES[look.snow]
  const sky =
    look.cloud === 2
      ? '<rect class="veil" width="1600" height="1000"/>'
      : `<g>${stars(7, 56)}</g>
<circle class="sun-glow" cx="330" cy="170" r="70"/><circle class="sun" cx="330" cy="170" r="42"/>
<path class="moon" d="M1420 140a56 56 0 1 0 52 78a44 44 0 1 1-52-78Z"/>`
  const clouds = look.cloud === 0 ? '' : `<g class="drift cloud">${CLOUDS.slice(0, look.cloud * 3).map(cloud).join('')}</g>`
  const snow =
    look.snow === 0
      ? ''
      : `<g class="sway"><g class="fall-far snow-far">${snowLayer(11, far, 1, 2.2)}</g></g>
<g class="sway"><g class="fall-near snow-near">${snowLayer(53, near, 2.6, 4.2)}</g></g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMax slice">
<style>
.sky-top{stop-color:#5f9fd8}.sky-bottom{stop-color:#e4eff8}
.sun{fill:#fff6d6}.sun-glow{fill:#fff6d6;opacity:.35}
.star,.moon{display:none}
.range{fill:#a6c0d8}.range-snow{fill:#eef4f9}
.hill{fill:#e7eef5}.mountain{fill:#f6f9fb}.shade{fill:#d4e0ea}.rock{fill:#6f7d8c}
.forest{fill:#3c7556}
.trail-casing{fill:none;stroke:#ffffff;stroke-width:10;stroke-linecap:round;stroke-linejoin:round}
.trail{fill:none;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.t-closed{stroke:#9aa7b4;stroke-dasharray:1 10}.cloud{fill:#ffffff;opacity:.9}.veil{fill:#8fa3b8;opacity:.5}
.drift{animation:drift 90s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(-50px)}to{transform:translateX(50px)}}
.t-green{stroke:#2e9e5b}.t-blue{stroke:#1f6fb2}.t-red{stroke:#d62839}.t-black{stroke:#1b2633}
.sign{fill:#ffffff;stroke:#1b2633;stroke-width:1.5}
.mark-green{fill:#2e9e5b}.mark-blue{fill:#1f6fb2}.mark-red{fill:#d62839}.mark-black{fill:#1b2633}
.skis{stroke:#1b2633;stroke-linecap:round}.poles{stroke:#4a5563;fill:none}
.legs{stroke:#22334a;fill:none;stroke-linecap:round;stroke-linejoin:round}
.jacket{fill:none;stroke-linecap:round}.helmet{fill:#f2f4f7}
.jacket-red .jacket{stroke:#d62839}.jacket-blue .jacket{stroke:#1f6fb2}.jacket-gold .jacket{stroke:#e0a815}.jacket-green .jacket{stroke:#2e9e5b}
.jacket-red .helmet{fill:#1b2633}.jacket-gold .helmet{fill:#d62839}
.cable,.hanger{stroke:#3b4652;fill:none}.tower{stroke:#5b6672}.station{fill:#8a5a3c}
.cabin{fill:#c8102e}.cabin-window{fill:#dfeaf3}
.ground{fill:#ffffff}.pine{fill:#2a5e45}.tree-snow{fill:#ffffff}.trunk{fill:#6b4a33}
.wall{fill:#7a5236}.roof{fill:#5a3a26}.roof-snow{fill:#ffffff}.window{fill:#ffd88a}.door{fill:#4a2f1f}.chimney{fill:#6d4a35}
.topper{fill:#e2b93b}
.snow-far{fill:#ffffff;opacity:.7}.snow-near{fill:#ffffff}
.bulb{animation:twinkle 4.5s ease-in-out infinite}
.star{fill:#fff8e1;animation:twinkle 7s ease-in-out infinite}
.fall-far{animation:fall 80s linear infinite}
.fall-near{animation:fall 40s linear infinite}
.sway{animation:sway 13s ease-in-out infinite alternate}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${HEIGHT}px)}}
@keyframes sway{from{transform:translateX(-16px)}to{transform:translateX(16px)}}
@keyframes twinkle{0%,100%{opacity:1}50%{opacity:.45}}
${SKIER_KEYFRAMES}
${CHAIRLIFT.keyframes}
${GONDOLA.keyframes}
@media (max-aspect-ratio:3/4){.world{transform:translateX(-350px)}.moon{transform:translateX(-480px)}.sun,.sun-glow{transform:translateX(330px)}}
@media (prefers-color-scheme: dark){
.sky-top{stop-color:#050d1c}.sky-bottom{stop-color:#1a2d47}
.sun,.sun-glow{display:none}
.star,.moon{display:inline}.moon{fill:#f5f0dc}
.range{fill:#23354d}.range-snow{fill:#8ea3ba}
.hill{fill:#8ea2b7}.mountain{fill:#bccad8}.shade{fill:#8699ae}.rock{fill:#3a4656}
.forest{fill:#1f4a36}
.cloud{fill:#3a4b63}.veil{fill:#1a2536}
.trail-casing{stroke:#e3eaf1}
.cable,.hanger{stroke:#c2ccd6}.tower{stroke:#8b96a2}.station{fill:#6a4630}
.ground{fill:#d3dde7}.pine{fill:#163a2b}.tree-snow{fill:#d3dde7}.trunk{fill:#4a3324}
.wall{fill:#5c3d28}.roof{fill:#3f281a}.roof-snow{fill:#d3dde7}.window{fill:#ffc65c}.door{fill:#2e1d12}
.snow-far{fill:#c9d6e3}
}
</style>
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky-top"/><stop offset="1" class="sky-bottom"/></linearGradient></defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>
${sky}
${clouds}
<g class="world">
<path class="range" d="${polygon([...RANGE, [1600, 1000], [0, 1000]])}"/>
<path class="range-snow" d="${snowCaps(RANGE, 0.32)}"/>
<path class="hill" d="${polygon(LEFT_HILL)}"/>
<path class="mountain" d="${polygon(MOUNTAIN)}"/>
<path class="shade" d="${polygon(MOUNTAIN_SHADE)}"/>
<path class="rock" d="${ROCKS.join('')}"/>
${trailMap(closed)}
${signs()}
${skiers(closed)}
${CHAIRLIFT.markup}
${station(LIFT_BOTTOM[0] - 26, LIFT_BOTTOM[1] - 4, 58)}
${station(LIFT_TOP[0] - 8, LIFT_TOP[1] - 4, 56)}
${GONDOLA.markup}
${station(GONDOLA_TOP[0] - 6, GONDOLA_TOP[1] - 4, 40)}
${baseLodge()}
<path class="ground" d="M0 945Q300 905 640 938T1200 924T1600 934V1000H0Z"/>
${foregroundPines()}
${chalet()}
${christmasTree(370, 945, 92)}
</g>
${snow}
</svg>`
  scenes.set(key, svg)
  return svg
}

const MARKER = { color: '#ffffff', radius: 8, borderColor: '#ffffff', borderWidth: 2, paddingX: 16, paddingY: 10, shadow: { x: 0, y: 2, blur: 8, color: '#00000040' } } as const

const SIGN_POST = 'M10 0H86Q96 0 96 10V86Q96 96 86 96H10Q0 96 0 86V10Q0 0 10 0Z'
const SIGN_FACE = 'M10 2H86Q94 2 94 10V86Q94 94 86 94H10Q2 94 2 86V10Q2 2 10 2Z'

const trailSign = (mark: string, color: NonNullable<ThemeMessageRule['color']>): ThemeMessageRule => ({
    color: 'text-primary',
    backgroundColor: 'surface-1',
    padding: 14,
    paddingLeft: 48,
    shadow: { x: 0, y: 2, blur: 8, color: '#00000033' },
    fill: {
      vector: {
        viewBox: 96,
        slice: [40, 12, 12, 44],
        paths: [
          { d: SIGN_POST, color: 'border-strong' },
          { d: SIGN_FACE, color: 'surface-1' },
          { d: mark, color },
        ],
      },
    },
})

const STYLE: ThemeStyle = {
  Heading: { fontFamily: ['sans'], fontWeight: 'bold' },
  UserMessage: [
    { ...MARKER, backgroundColor: '#1d5c99' },
    { ...MARKER, backgroundColor: '#b40e29' },
    { ...MARKER, backgroundColor: '#1f7a48' },
    { ...MARKER, backgroundColor: '#1b2633' },
  ],
  AssistantMessage: [
    trailSign('M14 22a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z', '#2e9e5b'),
    trailSign('M15 14H31V30H15Z', '#2f7fd1'),
    trailSign('M23 12L33 22L23 32L13 22Z', '#d62839'),
    trailSign('M23 12L33 22L23 32L13 22Z', 'text-primary'),
  ],
  ToolUse: { backgroundColor: 'surface-1', radius: 6, paddingX: 10, paddingY: 4 },
}

const SWISH = { wave: 'white', attack: 0.06, release: 0.32, filter: { type: 'bandpass', hz: 1400, to: 4200 } } as const

const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.35,
    layers: [
      { wave: 'pink', drone: true, gain: 0.07, filter: { type: 'bandpass', hz: 500, to: 1300 } },
      { wave: 'brown', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 300 } },
      { wave: 'bell', notes: ['A4', 'C5', 'D5', 'E5'], scatter: 0.05, gain: 0.05, release: 1.6 },
    ],
  },
  cues: {
    send: { layers: [{ ...SWISH, gain: 0.16 }] },
    tool: { layers: [{ ...SWISH, gain: 0.05, attack: 0.02, release: 0.12, filter: { type: 'highpass', hz: 3500 } }] },
    done: {
      reverb: 0.3,
      layers: [
        { wave: 'bell', notes: ['A5', 'C6', 'A5', 'C6', 'E6'], step: 0.09, gain: 0.24, release: 0.9 },
        { ...SWISH, gain: 0.08, release: 0.45 },
      ],
    },
    ask: { layers: [{ wave: 'sine', notes: ['A5', 'A6'], step: 0.28, gain: 0.14, attack: 0.01, release: 0.22 }] },
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'C4'], step: 0.18, gain: 0.18, release: 0.5 }] },
    compact: { layers: [{ ...SWISH, gain: 0.12, attack: 0.15, release: 0.9, filter: { type: 'bandpass', hz: 4500, to: 900 } }] },
    click: { layers: [{ wave: 'bell', notes: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'], gain: 0.18, release: 0.9 }], reverb: 0.3 },
  },
}

type Conditions = { tempC: number; code: number; snowfall: number; depthCm: number; cloud: number }
type Level = 'green' | 'blue' | 'red' | 'black'
type Pistes = { area: string; open: number; total: number; levels: Record<Level, { open: number; total: number }> }

const WEATHER_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=45.298&longitude=6.58&elevation=2300&current=temperature_2m,weather_code,snowfall,snow_depth,cloud_cover'
const PISTE_MAP = 'https://lumiplay.link/interactive-map-services/public/map/bd632c91-6957-494d-95a8-6a72eb87e341'
const VAL_THORENS_FLOOR = 2250
const LEVELS: readonly Level[] = ['green', 'blue', 'red', 'black']

const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined)

function parseConditions(text: string): Conditions | undefined {
  const current = (JSON.parse(text) as { current?: Record<string, unknown> }).current
  const [tempC, code] = [num(current?.temperature_2m), num(current?.weather_code)]
  if (tempC === undefined || code === undefined) {
    return undefined
  }
  return {
    tempC,
    code,
    snowfall: num(current?.snowfall) ?? 0,
    depthCm: Math.round((num(current?.snow_depth) ?? 0) * 100),
    cloud: num(current?.cloud_cover) ?? 0,
  }
}

type Poi = { id?: unknown; data?: { id?: unknown; type?: unknown; trailLevel?: unknown; arrivalAltitude?: unknown }; openingStatus?: unknown }

function parsePistes(staticText: string, dynamicText: string): Pistes | undefined {
  const fixed = ((JSON.parse(staticText) as { items?: Poi[] }).items ?? []).filter(item => item.data?.type === 'TRAIL')
  const open = new Set(
    ((JSON.parse(dynamicText) as { items?: Poi[] }).items ?? []).filter(item => item.openingStatus === 'OPEN').map(item => item.id),
  )
  const high = fixed.filter(item => (num(item.data?.arrivalAltitude) ?? 0) >= VAL_THORENS_FLOOR)
  const trails = high.length > 0 ? high : fixed
  const levels: Pistes['levels'] = { green: { open: 0, total: 0 }, blue: { open: 0, total: 0 }, red: { open: 0, total: 0 }, black: { open: 0, total: 0 } }
  for (const trail of trails) {
    const name = String(trail.data?.trailLevel ?? '').toLowerCase()
    const level = LEVELS.find(candidate => name.includes(candidate))
    if (level !== undefined) {
      levels[level].total += 1
      levels[level].open += open.has(trail.data?.id) ? 1 : 0
    }
  }
  const total = LEVELS.reduce((sum, level) => sum + levels[level].total, 0)
  if (total === 0) {
    return undefined
  }
  return { area: high.length > 0 ? 'Val Thorens' : '3 Vallées', open: LEVELS.reduce((sum, level) => sum + levels[level].open, 0), total, levels }
}

function weatherWords(code: number): string {
  if (code === 0) return 'Clear'
  if (code <= 2) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if (code <= 48) return 'Fog'
  if (code <= 67 || (code >= 80 && code <= 82)) return 'Rain'
  if (code === 71 || code === 77 || code === 85) return 'Light snow'
  if (code === 73) return 'Snow'
  if (code === 75 || code === 86) return 'Heavy snow'
  return 'Storm'
}

function lookFor(conditions: Conditions | undefined, pistes: Pistes | undefined): Look {
  const words = conditions === undefined ? '' : weatherWords(conditions.code)
  const snow = words === 'Heavy snow' ? 3 : words === 'Snow' ? 2 : words === 'Light snow' ? 1 : 0
  const cloud = snow > 0 || words === 'Fog' || (conditions?.cloud ?? 0) >= 75 ? 2 : (conditions?.cloud ?? 0) >= 30 ? 1 : 0
  const shut = (level: Level) => pistes !== undefined && pistes.levels[level].total > 0 && pistes.levels[level].open === 0
  return {
    snow: conditions === undefined ? DEFAULT_LOOK.snow : snow,
    cloud: conditions === undefined ? DEFAULT_LOOK.cloud : cloud,
    closed: [shut('green') ? 't-green' : '', shut('blue') ? 't-blue' : '', shut('red') ? 't-red' : '', shut('black') ? 't-black' : ''].filter(Boolean),
  }
}

function report(conditions: Conditions | undefined, pistes: Pistes | undefined): string | undefined {
  const parts = [
    conditions === undefined ? undefined : `${Math.round(conditions.tempC)}°C`,
    conditions === undefined ? undefined : weatherWords(conditions.code),
    conditions === undefined || conditions.depthCm === 0 ? undefined : `${conditions.depthCm} cm snowpack`,
    pistes === undefined ? undefined : `${pistes.open}/${pistes.total} ${pistes.area === 'Val Thorens' ? '' : `${pistes.area} `}pistes open`,
  ].filter(part => part !== undefined)
  return parts.length === 0 ? undefined : `Val Thorens · ${parts.join(' · ')}`
}

const BASE: ThemeSetArgs = { colors: theme, backdrop: { scene: 'alpine' } }

const GREEN = '#2e9e5b'
const BLUE = '#2f7fd1'
const RED = '#d62839'
const GOLD = '#d09a1a'
const PINE = '#2e7d4f'

type Cell = { char: string; color?: string; bold?: boolean; dim?: boolean }

const MAP_WIDTH = 25
const MAP_PEAK = 12
const MAP_ROWS = 10

function terminalTrailMap(): Cell[][] {
  const grid: Cell[][] = Array.from({ length: MAP_ROWS }, () => Array.from({ length: MAP_WIDTH }, () => ({ char: ' ' })))
  const put = (row: number, offset: number, char: string, style: Omit<Cell, 'char'> = {}) => {
    grid[row]![MAP_PEAK + offset] = { char, ...style }
  }
  put(0, 0, '▲', { bold: true })
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    put(r, -r, '╱', { dim: true })
    put(r, r, '╲', { dim: true })
  }
  for (let c = -11; c <= 11; c++) {
    put(MAP_ROWS - 1, c, '▔', { dim: true })
  }
  const black = { color: 'text', bold: true }
  put(1, 0, '◆', black)
  put(2, 0, '◆', black)
  for (let r = 3; r <= 8; r++) {
    put(r, 0, r === 5 || r === 7 ? '◆' : '┊', black)
  }
  const blue = { color: BLUE, bold: true }
  const green = { color: GREEN, bold: true }
  const zigzag: [number, number, string][] = [[4, 2, '■'], [5, 3, '╱'], [6, 4, '╱'], [7, 3, '╲'], [8, 2, '■']]
  for (const [row, offset, char] of zigzag) {
    put(row, -offset, char, blue)
    put(row, offset, char === '■' ? '●' : char === '╱' ? '╲' : '╱', green)
  }
  for (const [row, offset] of [[7, -5], [8, -6], [8, -5], [7, 5], [8, 5], [8, 6]] as const) {
    put(row, offset, '▲', { color: PINE })
  }
  put(MAP_ROWS - 1, 0, '⌂', { color: GOLD, bold: true })
  return grid
}

const TERMINAL_MAP = terminalTrailMap()

const SKI_WORDS = ['Carving', 'Schussing', 'Slaloming', 'Traversing', 'Gliding', 'Edging', 'Shredding', 'Waxing skis', 'Riding the lift', 'Scouting the line', 'Skinning up', 'Mogul hopping']
const SKI_PAST = ['Carved', 'Schussed', 'Slalomed', 'Traversed', 'Glided', 'Shredded', 'Skied', 'Shushed']

function pick<T>(list: readonly T[], key: string): T {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (Math.imul(hash, 31) + key.charCodeAt(i)) | 0
  }
  return list[Math.abs(hash) % list.length]!
}

function daysUntilChristmas(now: number): number {
  const today = new Date(now)
  const year = today.getMonth() === 11 && today.getDate() > 25 ? today.getFullYear() + 1 : today.getFullYear()
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((Date.UTC(year, 11, 25) - start) / 86_400_000)
}

function countdown(days: number): string {
  if (days === 0) {
    return 'Merry Christmas!'
  }
  if (days > 358) {
    return 'Happy holidays'
  }
  return `${days} ${days === 1 ? 'day' : 'days'} until Christmas`
}

let daysLeft: number | undefined
let conditions: Conditions | undefined
let pistes: Pistes | undefined
let look: Look = DEFAULT_LOOK

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    daysLeft = daysUntilChristmas(await $.clock.now())
    $.ui.invalidate('ui.render')

    const get = async (url: string) => {
      const answer = await $.http.fetch(url, { timeoutMs: 8000 })
      if (!answer.ok) {
        throw new Error(`${url}: ${answer.status}`)
      }
      return answer.text
    }
    const refresh = async () => {
      const [weather, fixed, live] = await Promise.allSettled([get(WEATHER_URL), get(`${PISTE_MAP}/staticPoiData?lang=en`), get(`${PISTE_MAP}/dynamicPoiData?lang=en`)])
      try {
        conditions = weather.status === 'fulfilled' ? (parseConditions(weather.value) ?? conditions) : conditions
        pistes = fixed.status === 'fulfilled' && live.status === 'fulfilled' ? (parsePistes(fixed.value, live.value) ?? pistes) : pistes
      } catch {
        return
      }
      look = lookFor(conditions, pistes)
      $.ui.invalidate('ui.render')
    }
    void refresh()
    $.clock.every(15 * 60_000, () => void refresh())

    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let result
    try {
      result = await $.theme.set({ ...BASE, style: STYLE, sound: SOUND })
    } catch (error) {
      $.ui.log(String(error))
      try {
        result = await $.theme.set({ ...BASE, style: STYLE })
      } catch (styleError) {
        $.ui.log(String(styleError))
        result = await $.theme.set(BASE)
      }
    }
    if (!result.isDrawn && result.requestId === undefined && e.surface !== 'terminal') {
      $.ui.log(result.reason)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== 'alpine' || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    return (
      <Svg
        source={scene(look)}
        alt="A ski trail map: green, blue and black trails winding through forest down a snowy peak, with a gondola, a chairlift and skiers on the runs"
      />
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    const line = report(conditions, pistes)
    if (e.surface === 'terminal' || e.props.hasSurvey || line === undefined) {
      return next(e)
    }
    const { Text } = $.ui.resolve(e)
    return <Text dimColor>{line}</Text>
  })

  on('ui.render', { component: 'Welcome' }, ($, e, next) => {
    if (e.surface !== 'terminal' || (e.viewport?.columns ?? 0) < 72) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const info: (JSX.Element | null)[] = [
      null,
      <Text>
        <Text bold>Alpine Claude Code</Text>
        <Text dimColor> v{e.props.version}</Text>
      </Text>,
      <Text dimColor>{[e.props.model, e.props.plan].filter(Boolean).join(' · ')}</Text>,
      e.props.cwd === '' ? null : <Text dimColor>{e.props.cwd}</Text>,
      null,
      <Text>
        <Text color={GREEN} bold>●</Text> Sleigh Ride{'    '}
        <Text color={BLUE} bold>■</Text> Edelweiss
      </Text>,
      <Text>
        <Text color={RED} bold>◆</Text> Vin Chaud{'      '}
        <Text bold>◆</Text> Comet{'    '}
        <Text bold>◆◆</Text> Krampus Chute
      </Text>,
      null,
      daysLeft === undefined ? null : <Text dimColor>❄ {countdown(daysLeft)} · all lifts open</Text>,
      null,
    ]
    return (
      <Box flexDirection="column">
        {TERMINAL_MAP.map((row, i) => (
          <Text key={`row-${i}`} wrap="truncate-end">
            {row.map((cell, j) => (
              <Text key={`c-${j}`} color={cell.color} bold={cell.bold} dimColor={cell.dim}>
                {cell.char}
              </Text>
            ))}
            {'   '}
            {info[i] ?? ''}
          </Text>
        ))}
      </Box>
    )
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.maxRows < 1) {
      return next(e)
    }
    daysLeft = daysUntilChristmas(await $.clock.now())
    const { Box, Text } = $.ui.resolve(e)
    const row = (
      <Text wrap="truncate-end">
        <Text color={GREEN} bold>●</Text> <Text color={BLUE} bold>■</Text> <Text color={RED} bold>◆</Text> <Text bold>◆</Text>
        <Text dimColor>  {[report(conditions, pistes) ?? 'Lifts open', daysLeft === undefined ? undefined : countdown(daysLeft)].filter(Boolean).join(' · ')}</Text>
      </Text>
    )
    if (e.props.text === null) {
      return row
    }
    if (e.props.maxRows < 2) {
      return next(e)
    }
    return (
      <Box flexDirection="column">
        {await next(e)}
        {row}
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.message !== null) {
      return next(e)
    }
    return next({ ...e, props: { ...e.props, word: pick(SKI_WORDS, e.props.word) } })
  })

  on('ui.render', { component: 'TurnDuration' }, ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    return next({ ...e, props: { ...e.props, word: pick(SKI_PAST, e.props.word) } })
  })

  on('ui.render', { component: 'Placeholder' }, ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    return next({ ...e, props: { ...e.props, text: 'Drop in: what are we building today?' } })
  })
}
