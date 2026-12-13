import { kinds } from './inner.js'

// The values of the scene, chosen by Anna in the panel of the croquis. The site
// takes the start values; the croquis makes its panel from this list.
// [name, label, least, most, step, start]

const each = kinds.flatMap(([name], at) => [
  [`part${at}`, `${at + 1} ${name}: cubes`, 0, 1, 0.01, 1],
  [`zoom${at}`, 'zoom', 0.1, 5, 0.05, 1],
  [`speed${at}`, 'speed', 0, 5, 0.05, 1],
])

export const groups = {
  Shaders: [
    ['dark', 'dark', 0, 1, 0.01, 0.65],
    ['zoom', 'zoom', 0.05, 2.5, 0.01, 1.19],
    ['speed', 'speed', 0, 4, 0.05, 0.35],
    ['light', 'light', 0, 2, 0.01, 0.72],
    ['warp', 'warp (sines in sines)', 0, 3, 0.01, 0.76],
    ['range', 'number of colors', 0, 4, 0.01, 0.04],
    ['hue', 'color shift', 0, 1, 0.01, 0.74],
    ['drift', 'color shift: speed', 0, 0.3, 0.005, 0.065],
    ['vivid', 'vivid', 0, 2, 0.01, 1],
    ['maskZoom', 'inner light: zoom', 0.1, 5, 0.05, 1.4],
    ['maskSpeed', 'inner light: speed', 0, 5, 0.05, 1.55],
    ['maskSoft', 'inner light: soft edge', 0.02, 1, 0.01, 0.42],
  ],
  'Each shader': each,
  Cubes: [
    ['line', 'line width', 0, 0.2, 0.005, 0.045],
    ['lineLight', 'line light', 0, 2, 0.01, 1],
  ],
  Mushrooms: [
    ['capWide', 'width of a cap', 0.5, 1.4, 0.01, 1.16],
    ['spots', 'points on the cap', 0, 1, 0.01, 0.55],
    ['gills', 'light under the cap', 0, 2, 0.01, 1],
    ['bendy', 'bends in the wind', 0, 1.5, 0.01, 0.28],
    ['stiff', 'springs back', 0.2, 4, 0.1, 1.1],
    ['holds', 'the cap holds on', 0.1, 4, 0.05, 1.3],
    ['mix', 'mushrooms in the mix (again)', 0, 1, 0.01, 0.5],
    ['capPace', 'the caps age faster (×)', 1, 4, 0.1, 2],
  ],
  Grass: [
    ['grass', 'blades', 0, 1, 0.01, 0.6],
    ['grassHigh', 'height', 0.2, 3, 0.05, 1],
    ['grassWide', 'width', 0.2, 3, 0.05, 1],
    ['grassLight', 'light', 0, 2, 0.01, 0.7],
    ['grassBend', 'bends in the wind', 0, 3, 0.05, 1],
  ],
  Floor: [
    ['glow', 'glow of the cubes', 0, 1, 0.01, 0.35],
    ['mirror', 'reflection', 0, 1, 0.01, 0.09],
    ['floor', 'floor light', 0, 2, 0.01, 0.2],
    ['gridGap', 'lines: distance', 1, 24, 0.5, 2.5],
    ['gridWidth', 'lines: width', 0.05, 4, 0.05, 0.55],
    ['gridLight', 'lines: light', 0, 1, 0.005, 0.02],
  ],
  Camera: [
    ['tilt', 'tilt', 15, 90, 1, 41],
    ['turn', 'turn', -70, 70, 1, -18],
    ['lens', 'lens', 0.8, 16, 0.1, 1.7],
    ['away', 'distance of the eye', 0.2, 3, 0.01, 1],
  ],
  Arrival: [
    ['there', 'all there after (s)', 0.5, 40, 0.5, 20],
    ['byWind', 'grows by the wind', 0, 1, 0.01, 0.9],
    ['gust', 'time of a gust (s)', 0.2, 10, 0.1, 1.8],
    ['growPatch', 'size of a gust', 1, 40, 0.5, 7],
    ['lateness', 'start of the last wave', 0, 1, 0.01, 0.6],
    ['unequal', 'unequal length', 0, 1, 0.01, 0.8],
    ['sporeReach', 'a spore warms around it', 0.5, 6, 0.1, 2],
    ['sporeHeat', 'warm enough to start', 0.2, 10, 0.1, 2.5],
  ],
  Rain: [
    ['rain', 'rain', 0, 1, 0.01, 0.34],
    ['rainLast', 'rain or snow at the end', 0, 1, 0.01, 1],
    ['rainFade', 'seconds to get weaker', 1, 300, 1, 60],
    ['rainSpeed', 'speed', 5, 100, 1, 43],
    ['rainLong', 'length of a drop', 0.1, 10, 0.1, 2.5],
    ['rainWide', 'width of a drop', 0.2, 4, 0.1, 1.4],
    ['rainLight', 'light', 0, 1, 0.01, 0.31],
    ['slant', 'pushed by the wind', 0, 1.5, 0.01, 0.2],
    ['sway', 'pushed by the gusts', 0, 1.5, 0.01, 0.3],
    ['swayTime', 'time of a gust (s)', 0.2, 10, 0.1, 2],
    ['swayPatch', 'size of a gust', 1, 60, 1, 16],
    ['wet', 'wet floor', 0, 1, 0.01, 0.42],
  ],
  Snow: [
    ['snowAt', 'the rain turns at (s)', 0, 120, 1, 8],
    ['snowTakes', 'seconds to become snow', 1, 300, 1, 45],
    ['snow', 'flakes', 0, 1, 0.01, 1],
    ['snowSpeed', 'speed', 0.5, 20, 0.1, 3],
    ['snowSlant', 'pushed by the wind', 0, 6, 0.05, 2],
    ['flake', 'size of a flake', 0.02, 0.6, 0.01, 0.3],
    ['flutter', 'flutter', 0, 3, 0.01, 0.8],
    ['flutterTime', 'time of a flutter (s)', 0.3, 6, 0.1, 1.6],
    ['melt', 'seconds to melt', 0.1, 10, 0.1, 1.5],
    ['snowLight', 'light', 0, 1, 0.01, 0.74],
    ['snowHit', 'impact on the water', 0, 1, 0.01, 0.36],
    ['snowSizes', 'different sizes', 0, 1.5, 0.01, 0.15],
    ['snowSoft', 'out of focus near the eye', 0, 1, 0.01, 0.27],
  ],
  Water: [
    ['hit', 'impact of a drop', 0, 3, 0.01, 1.3],
    ['hitWide', 'size of an impact', 0.1, 2, 0.01, 0.35],
    ['waveSpeed', 'speed of the waves', 0.3, 4.5, 0.1, 2.6],
    ['waveCalm', 'the waves calm down', 0, 8, 0.05, 2.6],
    ['bend', 'bends the reflection', 0, 3, 0.01, 1],
    ['bendLines', 'bends the lines', 0, 3, 0.01, 1],
    ['waveLight', 'light on the waves', 0, 2, 0.01, 0.4],
  ],
  Tornado: [
    ['poke', 'force at the start', 0, 10, 0.1, 2.4],
    ['stormGrows', 'force: more each second', 0, 10, 0.1, 2],
    ['stormMost', 'force at most', 0, 30, 0.5, 12],
    ['pokeWide', 'size of the eye at the start', 0.3, 8, 0.1, 1.2],
    ['stormWidens', 'size: more each second', 0, 5, 0.05, 1],
    ['stormWidest', 'size at most', 1, 20, 0.5, 7],
    ['spin', 'turns (the rest goes in)', 0, 1, 0.01, 0.8],
    ['pokeLift', 'up', 0, 1.5, 0.01, 0.45],
    ['stormEnds', 'seconds to calm down', 0.1, 20, 0.1, 6],
    ['stormSnow', 'takes the snow', 0, 3, 0.05, 1],
  ],
  Weight: [
    ['heavy', 'weight at the start', 0.2, 20, 0.1, 2],
    ['airy', 'weight at the end', -0.5, 3, 0.01, 0.25],
    ['fading', 'seconds to get light', 1, 300, 1, 75],
  ],
  Wind: [
    ['force', 'force', 0, 4, 0.05, 0.8],
    ['lift', 'up and down', 0, 1.5, 0.01, 0.35],
    ['liftTime', 'time of a lift (s)', 0.05, 3, 0.05, 0.4],
    ['mean', 'along the direction', 0, 0.8, 0.01, 0.53],
    ['spread', 'random', 0, 0.8, 0.01, 0.37],
    ['share', 'shared by neighbors', 0, 1, 0.01, 0.5],
    ['patch', 'size of a patch', 1, 30, 0.5, 3.5],
    ['beat', 'time of a puff', 0.05, 2, 0.01, 0.05],
    ['off', 'push off center', 0, 1, 0.01, 1],
    ['drag', 'time of that spot', 0.05, 5, 0.05, 1],
    ['uneven', 'uneven floor', 0, 1, 0.01, 0.25],
    ['vary', 'light and heavy', 0, 0.8, 0.01, 0.2],
  ],
}

/** The start value of each name. */
export const starts = Object.fromEntries(Object.values(groups).flat().map(([name, , , , , start]) => [name, start]))
/** The least and the most value of each name. */
export const limits = Object.fromEntries(Object.values(groups).flat().map(([name, , least, most]) => [name, [least, most]]))
