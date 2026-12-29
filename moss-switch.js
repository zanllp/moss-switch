/**
 * <moss-switch checked aria-label="花园"></moss-switch>
 * 引入此脚本即可使用。通过 checked / disabled 控制状态，监听 change 读取当前值。
 * 用 CSS 设置组件宽度，高度按草床比例确定。蕨叶和阴影会伸出点击区域。
 *
 * Geometry uses design units. X points right, Y towards the front of the
 * bed and Z up. Each frame is rendered from the sun, then from the camera,
 * then through the water surface. No source images or external libraries.
 */
(() => {
  'use strict';
  // The same file works as a classic script and a side-effect import. Only
  // browsers register an element, including when both adapters are imported.
  if (typeof customElements === 'undefined' || customElements.get('moss-switch')) return;

  const W = 744,
    H = 432,
    SKEW = 0.385;
  const OFF = 216,
    ON = 527;
  const TAU = 2 * Math.PI;
  const { sin, cos, sqrt, hypot, abs, pow, max, min } = Math;
  const clamp = (t, low = 0, high = 1) => max(low, min(t, high));
  const mix = (a, b, t) => a + (b - a) * t;
  const add = (v, w) => [v[0] + w[0], v[1] + w[1], v[2] + w[2]];
  const mul = (v, t) => [v[0] * t, v[1] * t, v[2] * t];
  const lerp = (v, w, t) => v.map((a, i) => mix(a, w[i], t));
  const polar = (angle, r, z = 0) => [cos(angle) * r, sin(angle) * r, z];
  const offset = (v, angle, r, z = 0) => add(v, polar(angle, r, z));
  const curve = ([a, b, c], t) => lerp(lerp(a, b, t), lerp(b, c, t), t);
  const at = (x, y, z) => [x, y + SKEW * z, z];
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));

  // Each instance stores two bent ribbons, one hydrated and one wilted.
  // Sharing a root within a plant lets a whole rosette open together.
  const MOSS = 0,
    STEM = 1,
    PINNA = 2,
    CLOVER = 3,
    PETAL = 4,
    POLLEN = 5,
    BLADE = 6;
  function seedGarden() {
    let seed = 65403;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const range = (a, b) => mix(a, b, rand());
    const blades = [],
      leaves = [],
      blooms = [];
    function sprout(batch, kind, wet, dry, root, tone = 1, variation = 0, delay = 0) {
      for (const patch of [wet, dry]) {
        for (const v of patch) batch.push(v[0], v[1], v[2]);
      }
      batch.push(kind, rand(), tone, variation, root[0], root[1], delay, rand());
    }

    // Rounded shoulders of the turf. Tufts around the perimeter lean out.
    const surface = (x, y) => {
      const dx = x - clamp(x, 200, 544),
        dy = y - 228;
      const d = hypot(dx, dy);
      const grain = sin(x * 0.083 + y * 0.06) + sin(x * 0.214 - y * 0.104) * 0.6 + sin(x * 0.042 - y * 0.071);
      const roll = clamp((d - 104) / 35);
      const z = 11 + 42 * sqrt(1 - roll * roll) + 1.54 * grain;
      return { d, z, facing: Math.atan2(dy, dx), roll };
    };
    function tuft(x, y) {
      const { d, z, facing, roll } = surface(x, y);
      if (d > 138.9) return;
      const patch =
        0.5 +
        0.18 * sin(x * 0.042 + y * 0.06) +
        0.12 * sin(y * 0.112 - x * 0.088) +
        0.08 * sin(x * 0.19 + y * 0.16);
      const tint = range(0.56, 1.22) * (0.67 + 0.52 * patch);
      const baseZ = z - range(2, 6);
      const a0 = TAU * rand();
      const len = range(6.1, 14.3) * (1.14 - 0.26 * patch) * (1 - 0.49 * roll * roll);
      const count = 6 + Math.floor(rand() * 6);
      for (let k = 0; k < count; k++) {
        const angle = a0 + k * 2.39996 + range(-0.31, 0.31);
        const root = [x + range(-1, 1), y + range(-1, 1), baseZ + range(-0.7, 0.7)];
        const l = len * range(0.72, 1.35),
          reach = l * range(0.24, 0.93);
        const rise = sqrt(l * l - reach * reach);
        const out = polar(facing, roll * roll * l * 0.49, -roll * roll * l * 0.24);
        const m = add(offset(root, angle + 0.23, reach * 0.34, rise * 0.77 + 1.4), mul(out, 0.6));
        const tip = add(offset(root, angle, reach, rise), out);
        const width = range(0.61, 1.48) * (1.12 - (0.23 * reach) / l);
        const side = polar(angle + 1.57 + range(-0.53, 0.53), width, range(-0.4, 0.4));
        const bend = angle + range(-0.52, 0.52);
        const dm = add(offset(root, bend, reach * 0.8, l * 0.94), mul(out, 0.4));
        const end = add(offset(root, angle, l * range(0.65, 1.11), range(-0.23, 0.66) * l), out);
        const drySide = polar(angle + 1.57, width * range(0.49, 0.875), side[2]);
        sprout(
          blades,
          MOSS,
          [root, m, tip, side],
          [root, dm, end, drySide],
          root,
          tint * range(0.78, 1.26),
          patch,
          range(-0.27, 0.27)
        );
      }
    }
    for (let i = 0; i < 15200; i++) tuft(range(62, 682), range(90, 366));

    // The front face is steep. Fill it with shorter outward-facing shoots.
    for (let i = 0; i < 1750; i++) {
      const angle = rand() * TAU,
        r = range(134.5, 138.9);
      const straight = rand() < 0.45;
      const x = straight ? range(200, 544) : (cos(angle) < 0 ? 200 : 544) + r * cos(angle);
      const y = straight ? 228 + (rand() < 0.5 ? -r : r) : 228 + r * sin(angle);
      tuft(x, y);
    }

    // Occasional longer grass blades break up the soft carpet.
    for (let i = 0; i < 480; i++) {
      const x = range(82, 663),
        y = range(105, 343);
      const { z, d } = surface(x, y);
      if (d > 110) continue;
      const root = [x, y, z - 2];
      const n = range(3, 7);
      for (let j = 0; j < n; j++) {
        const a = range(0, TAU),
          l = range(9, 22);
        const side = polar(a + 1.57, range(0.55, 1.35), 0.5);
        sprout(
          blades,
          BLADE,
          [root, offset(root, a + 0.3, l * 0.17, l * 0.95), offset(root, a, l * 0.67, l * 0.63), side],
          [root, offset(root, a - 0.18, l * 0.5, l * 0.59), offset(root, a, l * 0.78, 1), mul(side, 0.57)],
          root,
          range(0.66, 1.03),
          0,
          range(-0.2, 0.3)
        );
      }
    }

    function stem(wet, dry, root, width, tone, delay) {
      const [a, , b] = wet;
      const angle = Math.atan2(b[1] - a[1] - (b[2] - a[2]) * SKEW, b[0] - a[0]);
      const side = polar(angle + 1.57, width);
      const [d, , e] = dry;
      const bend = Math.atan2(e[1] - d[1] - (e[2] - d[2]) * SKEW, e[0] - d[0]);
      sprout(leaves, STEM, [...wet, side], [...dry, polar(bend + 1.57, width * 0.92)], root, tone, 0, delay);
    }

    function fern(x, y, tx, ty, bow, count, width, depth, tone) {
      const base = at(x, y, depth),
        end = at(tx, ty, depth + range(13, 26));
      const [dx, dy] = [tx - x, ty - y];
      const l = hypot(dx, dy),
        side = [-dy / l, dx / l, 0];
      const arc = [base, add(lerp(base, end, 0.51), add(mul(side, bow), [0, 0, 15])), end];
      const root = [base[0], base[1], min(55, base[2])];
      const down = [
        root,
        add(root, [dx * 0.24 + bow * 0.3, dy * 0.23, 17]),
        add(root, [dx * 0.5, dy * 0.33, 2]),
      ];
      const delay = range(-0.22, 0.15);
      stem(arc, down, root, 0.82, tone, delay);
      for (let j = 0; j < count; j++) {
        for (const s of [-1, 1]) {
          const t = 0.06 + (0.93 * (j + (s < 0 ? 0.36 : 0.04))) / count;
          const a = curve(arc, t),
            dir = mul(add(curve(arc, t + 0.008), mul(a, -1)), 125 / l);
          const normal = [-dir[1], dir[0], range(-0.25, 0.18)];
          const size = width * pow(1 - t, 0.66) * (0.82 + 0.35 * sin(t * 4.2)) * range(0.85, 1.15);
          const step = add(mul(dir, 0.33 + 0.37 * t), mul(normal, s));
          const m = add(a, add(mul(step, size * 0.62), [0, 0, size * 0.24]));
          const b = add(a, add(mul(step, size), mul(dir, size * 0.47)));
          const spread = mul([step[1], -step[0], range(-0.45, 0.45)], (0.62 + 0.112 * size) * range(0.8, 1.13));
          const d = curve(down, t);
          const dry = [d, add(d, mul(step, size * 0.16)), add(d, mul(step, size * 0.33)), mul(spread, 0.32)];
          sprout(leaves, PINNA, [a, m, b, spread], dry, root, tone * range(0.74, 1.1), t, delay);
        }
      }
    }
    [
      [174, 137, 142, 23, -1, 15, 20, 65, 1.19],
      [165, 125, 201, 47, -5, 11, 16, 66, 1.19],
      [151, 129, 89, 75, 1, 10, 14, 63, 1.04],
      [176, 128, 244, 90, -19, 12, 17, 69, 1.21],
      [302, 132, 290, 46, -4, 14, 14, 65, 1.17],
      [357, 119, 385, 44, -14, 12, 12, 64, 0.89],
      [376, 88, 410, 50, -13, 8, 10, 67, 0.95],
      [413, 125, 432, 49, -12, 13, 14, 65, 0.87],
      [180, 312, 227, 281, -13, 9, 14, 61, 1.07],
      [258, 312, 200, 290, 11, 10, 14, 60, 1.14],
      [341, 310, 391, 274, -23, 10, 12, 61, 0.88],
      [371, 286, 408, 294, -23, 8, 12, 63, 0.83],
      [453, 270, 475, 234, -18, 8, 13, 60, 1.04],
      [507, 301, 560, 267, -23, 10, 15, 62, 1.06],
      [588, 262, 627, 227, -16, 10, 11, 60, 0.91],
      [624, 174, 625, 119, -13, 10, 12, 60, 0.8],
      [463, 176, 503, 113, -22, 10, 15, 65, 0.86],
      [114, 195, 74, 158, 13, 10, 11, 59, 0.88],
    ].forEach(p => fern(...p));

    function clover(x, y, length, start, shade, z, count = 3) {
      const node = at(x, y, z),
        root = [x + range(-9, 9), node[1] + range(1, 16), 48];
      const dryNode = add(root, [range(-8, 9), range(-8, 4), 12]);
      const delay = range(-0.1, 0.25);
      stem(
        [root, lerp(root, node, 0.5), node],
        [root, add(dryNode, [-5, 0, 6]), dryNode],
        root,
        1,
        shade,
        delay
      );
      for (let i = 0; i < count; i++) {
        const a = start + (TAU * i) / count + range(-0.12, 0.12),
          l = length * range(0.95, 1.21);
        const tip = offset(node, a, l, range(-3, 11));
        const mid = offset(node, a + 0.09, l * 0.57, range(6, 12));
        const axis = polar(a + 1.57, l * range(0.36, 0.48), l * range(-0.16, 0.15));
        const dry = [
          dryNode,
          offset(dryNode, a - 0.32, l * 0.28, 6),
          offset(dryNode, a, l * 0.44, -1),
          mul(axis, 0.29),
        ];
        sprout(leaves, CLOVER, [node, mid, tip, axis], dry, root, shade * range(0.78, 1.14), 0, delay);
      }
    }
    [
      [152, 220, 32, -1.63, 0.97, 75],
      [145, 166, 30, -0.65, 0.84, 72],
      [211, 175, 28, -1.08, 0.91, 73],
      [137, 262, 22, -0.79, 0.98, 73],
      [195, 254, 23, 0.49, 0.92, 69],
      [218, 211, 20, -0.72, 0.89, 70],
      [326, 146, 32, -0.84, 0.93, 79],
      [348, 180, 31, -0.24, 0.96, 77],
      [405, 199, 26, -0.5, 0.94, 73],
      [433, 141, 32, -1.92, 0.78, 76],
      [458, 163, 29, -0.59, 0.83, 74],
      [476, 202, 32, -0.32, 0.84, 72],
      [522, 231, 32, -1.93, 0.75, 76],
      [543, 162, 32, -1.64, 0.88, 71],
      [567, 189, 26, 0.26, 0.81, 70],
      [563, 244, 29, -1.19, 0.94, 70],
      [599, 178, 26, -0.36, 0.77, 71],
      [463, 259, 24, -1.01, 0.84, 71],
      [352, 267, 19, 0.36, 0.74, 69],
      [279, 197, 19, -1.35, 0.91, 69],
      [287, 266, 15, -1.09, 0.7, 67],
    ].forEach(p => clover(...p));

    // Daisies, periwinkles and a handful of small apricot blossoms. The
    // last triple, when present, is the position and size of a spent bud.
    function flower(x, y, r, color, lobes, spent) {
      const h = 87 + r * 0.34 + range(-2.6, 3.3),
        center = at(x, y, h);
      const [sx, sy, sr] = spent || [x, y + 13, 0.8];
      const end = at(sx, sy, spent ? 76 : 54);
      const foot = at(sx + range(-22, -15), sy + range(-38, -28), spent ? 67 : 54);
      const root = at(x + range(-6, 7), y + 12, 48);
      const delay = range(0.08, 0.24) - (y < 108 ? 0.85 : 0),
        phase = rand() * TAU;
      const axisX = range(-0.27, 0.26),
        axisY = range(-0.17, 0.24);
      const tilt = range(-0.37, 0.42);
      const tone = range(0.91, 1.035);
      const stemTop = add(center, [0, 0, -1.3]);
      stem(
        [root, add(lerp(root, center, 0.64), [-3, -4, 0]), stemTop],
        [foot, add(end, [-7, -19, 13]), end],
        root,
        spent ? 1.62 : max(0.62, r * 0.056),
        tone,
        delay
      );
      const point = (a, l, z) => offset(center, a, l, z + l * (cos(a) * axisX + sin(a) * axisY));
      const layers = color === 0 && r > 17 ? 2 : 1;
      for (let layer = 0; layer < layers; layer++) {
        const n = layer ? Math.floor(lobes * 0.72) : lobes;
        for (let i = 0; i < n; i++) {
          const a = phase + (TAU * i) / n + range(-0.072, 0.072) + layer * 0.22;
          const l = r * range(0.88, 1.08) * (layer ? 0.86 : 1);
          const w = l * (color === 0 || color === 3 ? 0.216 : 0.395) * range(0.9, 1.12);
          const off = layer ? -0.15 * r : 0;
          const base = point(a, r * 0.09, off);
          const m = point(a + 0.055, l * 0.53, off - l * 0.095);
          const tip = point(a, l, off + l * range(-0.02, 0.21));
          const side = polar(a + 1.57, w, w * (axisY * cos(a) - axisX * sin(a) + range(-0.3, 0.3)));

          const down = [tilt, 0.8, -0.7];
          const around = [cos(a), sin(a) * 0.44, sin(a) * 0.78];
          const dmid = add(end, add(mul(around, sr * 0.65), mul(down, sr * 0.39)));
          const dtip = add(end, add(mul(around, sr * range(0.5, 0.73)), mul(down, sr * range(0.88, 1.13))));
          const dside = mul([-sin(a), cos(a) * 0.44, cos(a) * 0.78], sr * 0.255);
          sprout(
            blooms,
            PETAL,
            [base, m, tip, side],
            [end, dmid, dtip, dside],
            center,
            tone * range(0.94, 1.06),
            color,
            delay
          );
        }
      }
      const radius = r * (color === 0 ? 0.301 : 0.255);
      const disk = (p, size) => [p, add(p, [0, 0, size * 0.32]), add(p, [size, 0, 0]), [0, size * 0.94, 0]];
      sprout(
        blooms,
        POLLEN,
        disk(add(center, [0, 0, 0.56]), radius),
        disk(end, sr * 0.329),
        center,
        tone,
        color,
        delay
      );
    }
    [
      [115, 139, 27, 0, 12, [113, 166, 12]],
      [183, 110, 22, 0, 11],
      [232, 128, 14, 0, 10],
      [247, 103, 10, 3, 9],
      [285, 114, 16, 2, 6],
      [330, 96, 23, 0, 11, [315, 118, 12]],
      [392, 92, 19, 0, 10],
      [193, 178, 24, 0, 11, [202, 207, 15]],
      [277, 169, 23, 0, 12],
      [285, 207, 11, 2, 7],
      [318, 212, 12, 0, 10],
      [392, 168, 17, 1, 5],
      [96, 201, 15, 0, 10],
      [118, 231, 11, 0, 10],
      [149, 248, 18, 1, 5],
      [198, 244, 13, 0, 10],
      [229, 227, 13, 0, 10],
      [191, 276, 17, 0, 11],
      [298, 239, 18, 1, 5],
      [330, 271, 11, 3, 10, [309, 276, 10]],
      [379, 235, 21, 0, 11],
      [236, 288, 7, 2, 6],
      [442, 179, 9, 0, 10, [495, 298, 10]],
      [483, 242, 14, 1, 5],
      [516, 110, 13, 0, 11, [555, 136, 16]],
      [562, 218, 16, 0, 11, [565, 224, 16]],
      [603, 164, 13, 0, 10, [600, 164, 13]],
    ].forEach(p => flower(...p));
    // Understory visible between the larger leaves and below the bead.
    [
      [248, 188, 27, -1.83, 0.74, 68],
      [258, 221, 25, 0.34, 0.69, 67],
      [295, 219, 24, -0.29, 0.81, 69],
      [196, 201, 22, -0.56, 0.79, 65],
      [124, 173, 21, -1.02, 0.86, 67],
      [160, 253, 24, 0.86, 0.84, 69],
      [184, 167, 22, -1.35, 0.87, 69],
      [297, 157, 22, 0.04, 0.83, 67],
      [233, 148, 17, 0.18, 0.75, 67],
      [496, 176, 27, -1.12, 0.61, 67],
      [470, 212, 22, 0.86, 0.68, 65],
      [551, 185, 26, 0.42, 0.74, 68],
      [570, 231, 27, -0.61, 0.77, 70],
      [509, 214, 25, 0.24, 0.66, 66],
    ].forEach(p => clover(...p));

    // A few spore-bearing shoots and low star-shaped tufts catch the light
    // above the carpet. Their curled dry stems remain among the straw.
    for (let i = 0; i < 780; i++) {
      const x = range(67, 675),
        y = range(99, 360);
      const { d, z, facing, roll } = surface(x, y);
      if (d > 134) continue;
      const p = [x, y, z + 4];
      const a = rand() * TAU;
      const tall = rand() < 0.13,
        length = tall ? range(9, 20) : range(4, 9);
      const direction = tall ? a : facing;
      const tip = offset(p, direction, length * 0.58, length * (1 - 0.4 * roll));
      const dm = offset(p, a - 0.29, length * 0.56, length * 0.93);
      const dt = offset(p, a, length * 1.11, range(0.42, 0.73) * length);
      const m = offset(p, direction - 0.17, length * 0.16, length * 0.68);
      stem([p, m, tip], [p, dm, dt], p, tall ? 0.41 : 0.55, 0.91, 0);
      const count = tall ? 1 : 7;
      const tone = range(0.83, 1.35);
      for (let j = 0; j < count; j++) {
        const t = tall ? 1 : 0.36 + j * 0.085;
        const here = curve([p, m, tip], t);
        const dry = curve([p, dm, dt], t);
        const heading = a + j * 2.4;
        const side = polar(heading + 1.57, tall ? 0.9 : 1.05, 0.32);
        const l = tall ? range(1.5, 3) : range(2.6, 5);
        sprout(
          blades,
          PINNA,
          [here, offset(here, heading, l * 0.69, 1), offset(here, heading - 0.1, l, l * 0.61), side],
          [
            dry,
            offset(dry, heading, l * 0.4, 1.1),
            offset(dry, heading + 0.25, l * 0.76, -0.42),
            mul(side, 0.43),
          ],
          p,
          tone,
          t,
          0
        );
      }
    }

    return [
      { data: new Float32Array(blades), across: 2, along: 4 },
      { data: new Float32Array(leaves), across: 8, along: 12 },
      { data: new Float32Array(blooms), across: 18, along: 13 },
    ];
  }

  const GARDEN_VERTEX = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 grid;
  layout(location=1) in vec3 base;
  layout(location=2) in vec3 control;
  layout(location=3) in vec3 tip;
  layout(location=4) in vec3 widthAxis;
  layout(location=5) in vec3 dryBase;
  layout(location=6) in vec3 dryControl;
  layout(location=7) in vec3 dryTip;
  layout(location=8) in vec3 dryAxis;
  layout(location=9) in vec4 info;
  layout(location=10) in vec4 bud;
  uniform bool lightPass;
  uniform float front;
  uniform vec4 motion;     // droplet x, speed, time and pressure
  out vec3 world;
  out vec2 uv;
  flat out vec4 material;
  flat out float water;

  void main() {
    int kind=int(info.x);
    float s=grid.x, t=grid.y, seed=info.y;
    float ripple = sin(bud.y*.056+sin(bud.x*.07))*10.0 + cos(bud.y*.173+bud.x*.12)*4.4;
    float wave = front - bud.x + ripple - bud.z * 70.;
    float life = smoothstep(-73., 73., wave);
    float grow = smoothstep(-42., 60., wave);
    if (kind==0 || kind==6) grow = life;
    vec3 a=mix(dryBase,base,grow);
    vec3 b=mix(dryControl,control,grow);
    vec3 c=mix(dryTip,tip,grow);
    vec3 axis=mix(dryAxis,widthAxis,grow);
    vec3 p=mix(mix(a,b,t),mix(b,c,t),t);
    float breadth=1.;
    float tilt=0.;
    float bell=sqrt(max(0.,4.*t*(1.-t)));
    if (kind==0 || kind==6) {
      breadth=(.32+1.26*sqrt(t))*(1.-t*t);
      if(kind==6) breadth=(1.-t)*(.7+t);
      tilt=abs(s)*-.41;
    } else if (kind==1) {
      breadth=1.-.46*t;
      tilt=-.7*abs(s);
    } else if (kind==2) {
      breadth=bell*(1.-t*.74)*1.35;
      tilt=-.39*abs(s)+s*t*.56;
    } else if (kind==3) {
      float u=t*.951;
      breadth=sqrt(4.*u*(1.-u))*(.56+.884*u);
      // A shallow cleft, a folded midrib and curved edges on each leaflet.
      p-=(c-a)*pow(t,4.)*(.116*exp(-9.*s*s)+.091*pow(abs(s),5.));
      tilt=.355*abs(s)-.208*s*s*s*s+.08*sin(t*5.+seed*10.)*s;
    } else if (kind==4) {
      breadth=bell*(.53+.77*t);
      if(info.w==1. || info.w==2.) breadth*=.75+.37*t;
      p-=(c-a)*(.07*pow(t,3.)*exp(-9.*s*s));
      tilt=.29*s*s+.12*sin(7.*s+seed*8.)*t;
    }
    if(kind==5) {
      p=a+((c-a)*cos(s*3.14159265)+axis*sin(s*3.14159265))*t
         +(b-a)*sqrt(max(0.,1.-t*t));
    } else {
      p+=axis*s*breadth;
      p.z+=tilt*length(axis)*breadth;
    }

    // Soft deflection directly below the moving bead and a small rebound.
    vec2 delta=(p.xy-vec2(0.,.385)*p.z-vec2(motion.x,199.))/vec2(108.,100.);
    float influence=max(1.-dot(delta,delta),0.);
    float speed=clamp(motion.y/580.,-1.,1.);
    // The flower heads are pushed into the clover as the bead rolls over
    // them. The center and every petal use the same point of contact.
    if(kind==4 || kind==5) {
      vec2 center=(bud.xy-vec2(motion.x,233.))/vec2(116.,104.);
      float pressure=max(motion.w,smoothstep(0.,.84,abs(speed)));
      float fold=(1.-smoothstep(.69,1.11,length(center)))*pressure*grow;
      p.xy=mix(p.xy,bud.xy,fold*.63);
      p.z-=42.*fold;
    }
    float height=smoothstep(42.,96.,p.z);
    p.z-=height*influence*influence*(6.5+abs(speed)*5.);
    p.x+=height*influence*speed*4.7;
    float spring=sin(10.7*grow-3.)*grow*(1.-grow);
    p.x+=height*spring*7.;
    float breeze=sin(motion.z*3.+bud.x*.034+bud.y*.023);
    p.x+=height*height*breeze*(.6+1.6*abs(speed))*life;
    vec2 projection = lightPass ? p.xy + p.z*vec2(.48,.54) : p.xy-vec2(0.,.385)*p.z;
    gl_Position=vec4(projection/vec2(372.,216.)-1.,.98-p.z/82.,1.);
    world=p;
    uv=grid;
    material=info;
    water=life;
  }`;

  const LIGHT_FRAGMENT = `#version 300 es
  precision highp float;
  void main(){}
  `;

  const GARDEN_FRAGMENT = `#version 300 es
  precision highp float;
  precision highp sampler2DShadow;
  in vec3 world;
  in vec2 uv;
  flat in vec4 material;
  flat in float water;
  uniform sampler2DShadow sunlight;
  out vec4 color;
  float random(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float occlusion(vec3 p,float cosine) {
    vec2 loc=(p.xy+p.z*vec2(.48,.54))/vec2(744.,432.);
    float bias=.32+.68*(1.-cosine);
    float depth=.99-(p.z+bias)/164.;
    vec2 r=vec2(1./744.,1./432.);
    float shade=0.;
    vec2 d=vec2(.458,.888);
    for (int i=0;i<8;i++) {
      shade+=texture(sunlight,vec3(loc+d*r*(.23+float(i)*.192),depth));
      d=mat2(-.73737,.67549,-.67549,-.73737)*d;
    }
    return shade*.125;
  }
  void main(){
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    vec3 view=normalize(vec3(0.,.385,1.));
    if(dot(n,view)<0.) n=-n;
    vec3 sun=normalize(vec3(-.48,-.54,1.));
    float diffuse=max(0.,dot(n,sun));
    float sky=clamp(n.z*.54+.46,0.,1.);
    float shade=occlusion(world,diffuse);
    float spec=max(0.,dot(n,normalize(sun+view)));
    float flecks=random(floor(world.xy*3.));
    int kind=int(material.x);
    float s=uv.x, t=uv.y;
    float seed=material.y, tone=material.z, style=material.w;
    vec3 wet, dry;
    float light=.33+.26*sky + (.26+.46*diffuse)*shade;
    float shine=pow(spec,16.)*shade;
    if(kind==0 || kind==6) {
      wet=mix(vec3(.062,.158,.009),vec3(.371,.567,.064),seed*.8+style*.2);
      wet=mix(wet,vec3(.56,.684,.198),t*t*t*.48);
      dry=mix(vec3(.184,.102,.057),vec3(.808,.645,.425),.02+.97*seed);
      float center=1.-abs(s);
      light*=(.24+.90*sqrt(t))*(.88+.2*center+.06*flecks);
      light*=.91+.14*clamp((world.z-12.)/50.,0.,1.);
      light*=1.-.108*water*smoothstep(313.,367.,world.y-.385*world.z);
      if(kind==6) wet*=vec3(1.18,1.21,1.5);
      shine*=.092;
    } else if(kind==1) {
      wet=vec3(.38,.52,.112);
      dry=vec3(.725,.533,.251);
      light*=.88+.19*(1.-abs(s));
      shine*=.051;
    } else if(kind==2) {
      wet=mix(vec3(.125,.327,.01),vec3(.46,.659,.119),.39*seed+.47*t+.22*style);
      dry=vec3(.445,.27,.101);
      light*=.73+.34*t+.09*exp(-70.*s*s);
      wet=mix(wet,vec3(.589,.667,.341),.46*smoothstep(.59,1.,style));
      shine*=.103;
    } else if(kind==3) {
      wet=mix(vec3(.177,.405,.034),vec3(.419,.622,.122),seed);
      dry=vec3(.502,.319,.137);
      float vein=abs(sin((t-.35*abs(s)+.047*s*s)*24.));
      wet+=vec3(.052,.045,.014)*pow(vein,18.);
      wet+=vec3(.105,.098,.043)*exp(-380.*s*s);
      wet+=vec3(.135,.153,.086)*pow(abs(s),12.);
      light*=.58+.45*sqrt(t)+.022*flecks;
      shine*=.155;
    } else if(kind==4) {
      wet=vec3(.967,.95,.878);
      if(style==1.) wet=mix(vec3(.578,.37,.762),vec3(.839,.788,.987),sqrt(t));
      if(style==2.) wet=mix(vec3(.957,.493,.197),vec3(1.,.859,.538),t);
      if(style==3.) wet=vec3(.99,.878,.722);
      dry=vec3(.953,.877,.777);
      float veins=.019*sin(s*18.+t*2.)+.009*sin(s*38.);
      light=.448+.193*sky+(.14+.232*diffuse)*shade;
      light*=.78+.22*smoothstep(.01,.64,t)+veins+.025*flecks;
      light*=.96+.04*pow(abs(s),7.);
      shine*=.042;
    } else {
      wet=mix(vec3(.791,.493,.068),vec3(.918,.71,.236),seed*.27+.38);
      dry=vec3(.461,.29,.104);
      float pollen=random(floor((world.xy+world.z*.3)*1.55));
      light=(.76+.27*pollen+.085*flecks)*(.42+.55*light)*(1.-.153*t*t);
      shine*=.074;
    }
    vec3 albedo=mix(dry,wet,water);
    color=vec4(albedo*(light*tone)+shine*vec3(1.,.967,.813),1.);
  }`;

  const SCREEN_VERTEX = `#version 300 es
  precision highp float;
  out vec2 coords;
  void main(){
    vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    coords=vec2(corner.x,1.-corner.y);
    gl_Position=vec4(corner*2.-1.,0.,1.);
  }`;
  const SCREEN_FRAGMENT = `#version 300 es
  precision highp float;
  in vec2 coords;
  out vec4 color;
  uniform sampler2D turf;
  uniform vec4 drop;       // center + radii
  uniform vec4 flow;       // velocity, time, splash, pressure
  uniform float front;
  const vec2 size=vec2(744.,432.);
  const vec3 white=vec3(1.,.993,.964);
  const vec3 eye=vec3(0.,0.,-1.);
  float sq(float x) { return x*x; }
  float sat(float x) { return clamp(x,0.,1.); }
  vec4 over(vec4 a,vec4 b) { return a + b*(1.-a.a); }
  float pill(vec2 p) {
    p-=vec2(372.,216.);
    p.x=max(abs(p.x)-172.,0.);
    return length(p)-138.;
  }
  float hash(vec2 p) {
    vec3 p3=fract(p.xyx*.1031);
    p3+=dot(p3, p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p) {
    vec2 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  // Flattening the bead spreads the caustic over a wider area.
  float pressure() {
    return max(flow.w,smoothstep(0.,630.,abs(flow.x)));
  }
  float focusing(vec2 p) {
    float a=noise(p*vec2(.068,.132));
    float b=noise(p*.254+8.*a);
    return .43+.71*a+.43*b+.24*exp(-67.*sq(a-.49));
  }
  // Premultiplied output leaves the surrounding surface up to the page.
  vec4 table(vec2 p) {
    float d=pill(p-vec2(11.,21.));
    float close=pill(p-vec2(4.,10.));
    float shade=.141*exp(-sq(max(0.,d)/24.))+.19*exp(-sq(max(0.,close)/10.));
    float glow=0.;
    vec2 spot=p-drop.xy-vec2(77.,164.);
    spot.x+=.32*spot.y;
    float halo=exp(-sq(spot.x/47.)-sq(spot.y/29.));
    if(halo>.001) glow=sat(halo*(focusing(spot*.85)*1.66-.81))*(1.-.92*pressure());
    return over(vec4(vec3(1.,.957,.823)*glow,glow),vec4(vec3(.17,.136,.116)*shade,shade));
  }
  vec4 bed(vec2 p,float lod) {
    vec3 soil=mix(vec3(.116,.066,.029),vec3(.042,.086,.013),smoothstep(-70.,70.,front-p.x));
    vec4 garden=textureLod(turf,p/size,lod);
    float fill=(1.-smoothstep(-2.,1.,pill(p)))*(1.-garden.a);
    return garden+vec4(soil*fill,fill);
  }
  // Reflect the rectangular panes of a sunlit room in the curved surface.
  // Each panel has a local tangent plane in reflection space.
  float pane(vec3 ray,vec2 pos,vec2 dimensions,float angle,float feather) {
    vec3 n=vec3(pos,sqrt(max(0.,1.-dot(pos,pos))));
    vec3 center=reflect(eye,n);
    vec3 ex=normalize(vec3(1.-2.*n.x*n.x,-2.*n.x*n.y,-2.*n.x*n.z));
    vec3 ey=cross(center,ex);
    float distance=dot(ray,center);
    vec2 hit=vec2(dot(ex,ray),dot(ey,ray))/max(.01,distance);
    hit=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*hit;
    float corner=.53*min(dimensions.x,dimensions.y);
    vec2 box=abs(hit)-dimensions+corner;
    float sd=length(max(box,vec2(0.)))+min(max(box.x,box.y),0.)-corner;
    return (1.-smoothstep(-feather,feather,sd))*smoothstep(.05,.35,distance);
  }
  vec3 reflections(vec3 ray,vec2 q,float speed) {
    vec3 light=vec3(0.);
    float path=(drop.x-527.)/311.;
    vec2 ripple=vec2(sin(26.*q.y+13.*q.x),sin(34.*q.x-21.*q.y))*.009;
    ripple+=.026*vec2(cos(10.*q.x+6.*q.y),sin(9.*q.x+14.*q.y));
    float jitter=.034*speed+.011*flow.z;
    ray=normalize(ray+vec3(ripple+vec2(.11*path+jitter,.032*speed),0.));
    float sky=pane(ray,vec2(.62,-.58),vec2(.82,.235),.93,.131);
    light+=vec3(.67,.77,.79)*sky*.235;
    light+=white*.63*pane(ray,vec2(.374,-.37),vec2(.323,.107),-.065,.028);
    light+=vec3(1.,.978,.803)*.86*pane(ray,vec2(-.41,-.46),vec2(.116,.089),-.24,.021);
    float key=pane(ray,vec2(-.307,.034),vec2(.202,.13),.38,.039);
    float leg=pane(ray,vec2(-.382,.092),vec2(.058,.16),.39,.041);
    light+=white*.648*max(key,leg);
    float flank=pane(ray,vec2(-.909,.319),vec2(.437,.082),-.34,.044);
    light+=vec3(.936,.97,1.)*flank*(.83-.56*smoothstep(.345,.395,q.y));
    light+=vec3(.72,.756,.845)*.41*pane(ray,vec2(-.688,.682),vec2(.427,.102),-.71,.051);
    light+=white*.61*pane(ray,vec2(.472,.796),vec2(.387,.069),1.095,.033);
    light+=white*.92*pane(ray,vec2(.789,.519),vec2(.225,.044),.075,.031);
    light+=white*.58*pane(ray,vec2(.787,.464),vec2(.16,.02),.051,.022);
    float sweep=exp(-sq((q.y+.14*q.x-.142)/.126)-sq((q.x+.89)/.217));
    light+=vec3(.68,.775,.88)*sweep*pressure()*.72;
    float ribbon=exp(-sq((q.y+.603-.13*q.x*q.x)/.013)-sq((q.x+.11)/.247));
    light+=white*.263*ribbon;
    float speck=length((q-vec2(.083,.165))/vec2(.066,.032));
    light+=white*.46*exp(-sq((speck-1.)/.19))*smoothstep(.15,.201,q.y);
    return min(light,vec3(.97));
  }

  vec3 waterGlass(vec2 q,float r,float speed) {
    float z=sqrt(max(.0001,1.-r*r));
    vec3 normal=normalize(vec3(q*vec2(112.,107.)/drop.zw,z));
    vec3 ray=refract(eye,normal,1./1.333);
    vec2 bend=ray.xy/(-ray.z)*(.69+.69*z)*drop.zw;
    vec2 hit=drop.xy+q*drop.zw+bend;
    float rim=smoothstep(.7,1.,r);
    vec2 split=bend*(.002+.008*rim);
    float lod=1.15+rim*.72+abs(speed)*.58;
    vec3 body=bed(hit,lod).rgb;
    body.r=bed(hit+split,lod).r;
    body.b=bed(hit-split,lod).b;
    body*=mix(vec3(.602,.659,.664),vec3(.474,.512,.492),rim);
    body+=vec3(.022,.026,.041);

    // At grazing angles an inverted sliver of the illuminated ground
    // appears along the lower meniscus.
    vec2 mirror=drop.xy+q*drop.zw*(1.47-.53*smoothstep(.81,1.,r));
    mirror.x+=2.4*sin(51.*q.x+6.*q.y);
    mirror.y+=2.75*sin(36.*q.x-6.*q.y);
    float bounce=smoothstep(.51,.91,q.y)*smoothstep(.72,.942,r);
    vec3 rebound=bed(mirror,1.1).rgb*vec3(1.92,1.75,.93);
    body=mix(body,rebound,bounce*.93*(1.-.72*sat(abs(speed)+flow.w)));
    float edge=pow(1.-z,2.33);
    float fresnel=.006+.284*rim+.44*edge;
    float lower=smoothstep(.34,.96,q.y);
    float movement=sat(abs(speed)+.91*flow.w);
    float shine=.63+.17*sin(q.x*7.7+q.y*3.4)+.20*cos(q.x*3.4-q.y*4.);
    shine+=.31*smoothstep(.71,.97,-q.y);
    vec3 air=mix(vec3(.893,.877,.801),vec3(.795,.856,.941),lower);
    float reflectance=fresnel*shine*(1.-lower*.79);
    reflectance+=movement*(.12*rim+.65*lower*smoothstep(.73,.917,r));
    body=mix(body,air,sat(reflectance));
    vec3 room=reflections(reflect(eye,normal),q,speed);
    body=1.-(1.-body)*(1.-room);
    float lip=exp(-sq((r-.989)/.012));
    body+=white*(.16+.084*shine)*lip*smoothstep(.6,.98,-q.y);
    body*=1.-.54*smoothstep(.969,1.,r)*smoothstep(.12,.85,q.y);
    return body;
  }

  vec4 bead(vec4 base,vec2 p,vec2 offset,vec2 radii,float tilt,float separate) {
    vec2 center=drop.xy+offset*separate;
    vec2 dims=radii*(.24+.76*separate);
    vec2 q=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*(p-center)/dims;
    float r=length(q);
    if(r>1.6) return base;
    base.rgb*=.72+.28*smoothstep(.7,1.22,length(q-.21));
    if(r>1.13) return base;
    float z=sqrt(max(0.,1.-r*r));
    vec2 projected=center+(p-center)*(.45+z*.2);
    vec4 beneath=bed(projected,1.26);
    vec3 inside=beneath.rgb*.79+(1.-beneath.a)*vec3(.578,.549,.517);
    float light=smoothstep(.14,.97,r)*(.49-.4*q.x);
    light+=.85*exp(-sq((q.x+.44)/.29)-sq((q.y+.54)/.215));
    light+=.47*exp(-sq((q.x-.57)/.16)-sq((q.y-.43)/.41));
    light+=.68*smoothstep(.61,.966,q.y);
    vec3 glass=mix(inside,vec3(.97,.965,.911),sat(light));
    glass*=1.-.26*smoothstep(.865,1.08,r);
    return mix(base,vec4(glass,1.),1.-smoothstep(.923,1.061,r));
  }

  void main(){
    vec2 p=coords*size;
    vec2 q=(p-drop.xy)/drop.zw;
    float v=clamp(flow.x/610.,-1.,1.);
    float speed=abs(v);
    q.x-=.061*v*(q.y*q.y-.3);
    q.x/=(1.+.062*q.y+.017*q.y*q.y-.031*q.x*v);
    q.y+=.014*sin(q.x*4.1+.27)*(.46+speed)-.018*q.x;
    float r=length(q);
    vec4 g=bed(p,.88);
    float contact=1.-smoothstep(.7,1.33,length((p-drop.xy-vec2(7.,11.))/drop.zw));
    g.rgb*=1.-.46*contact;
    vec2 focus=p-drop.xy-vec2(51.,94.);
    float spread=1.+.53*pressure();
    float caustic=exp(-sq(focus.x/(57.*spread))-sq((focus.y+.26*focus.x)/(31.*spread)));
    if(caustic>.001){
      float sparkle=caustic*max(0.,focusing(focus)*1.4-.61)*(1.-.82*pressure());
      g.rgb*=1.+vec3(1.82,1.39,.41)*sparkle;
      g.rgb+=g.a*vec3(.12,.105,.032)*sparkle;
    }
    float split=smoothstep(459.,525.,drop.x)*(1.-flow.w*.37);
    if (split>.47 && q.x>.41) {
      float outwards=split+.134*flow.z;
      g=bead(g,p,vec2(157.,-17.),vec2(7.7,9.7),-.36,outwards);
      g=bead(g,p,vec2(123.,-58.),vec2(5.2,6.5),-.51,split+.185*flow.z);
      g=bead(g,p,vec2(127.,15.),vec2(12.,14.6),-.23,split+.091*flow.z);
    }
    if (r<1.008) {
      vec3 glass=waterGlass(q,r,v);
      g=mix(g,vec4(glass,1.),1.-smoothstep(.994,1.008,r));
    }
    color=over(g,table(p));
  }`;

  function renderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
    if (!gl) throw new Error('Moss Switch requires WebGL 2');
    const disposers = [];
    function resource(type) {
      const object = gl['create' + type]();
      disposers.push(() => gl['delete' + type](object));
      return object;
    }
    function link(vertex, fragment) {
      const program = resource('Program');
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      const uniforms = {};
      for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const { name } = gl.getActiveUniform(program, i);
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      return { program, uniforms };
    }
    const light = link(GARDEN_VERTEX, LIGHT_FRAGMENT);
    const garden = link(GARDEN_VERTEX, GARDEN_FRAGMENT);
    const view = link(SCREEN_VERTEX, SCREEN_FRAGMENT);
    function makeBatch({ data, across, along }) {
      const vao = resource('VertexArray');
      gl.bindVertexArray(vao);
      const points = [],
        indices = [];
      for (let y = 0; y <= along; y++) {
        for (let x = 0; x <= across; x++) {
          const i = points.length / 2;
          points.push((x / across) * 2 - 1, y / along);
          if (x < across && y < along) {
            const j = i + across + 1;
            indices.push(i, i + 1, j, j, i + 1, j + 1);
          }
        }
      }
      const attr = (idx, n, stride, offset, divisor = 0) => {
        gl.enableVertexAttribArray(idx);
        gl.vertexAttribPointer(idx, n, gl.FLOAT, false, stride * 4, offset * 4);
        gl.vertexAttribDivisor(idx, divisor);
      };
      gl.bindBuffer(gl.ARRAY_BUFFER, resource('Buffer'));
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
      attr(0, 2, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, resource('Buffer'));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, resource('Buffer'));
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (let i = 0; i < 8; i++) attr(i + 1, 3, 32, i * 3, 1);
      attr(9, 4, 32, 24, 1);
      attr(10, 4, 32, 28, 1);
      gl.bindVertexArray(null);
      const count = data.length / 32;
      return () => {
        gl.bindVertexArray(vao);
        gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, count);
      };
    }
    const batches = seedGarden().map(makeBatch);

    // Directional depth map, then a supersampled color/depth buffer for the lens.
    const T = gl.TEXTURE_2D,
      FB = gl.FRAMEBUFFER,
      scale = 3;
    const w = W * scale,
      h = H * scale;
    function target(shadow) {
      const fb = resource('Framebuffer');
      gl.bindFramebuffer(FB, fb);
      const image = resource('Texture');
      gl.bindTexture(T, image);
      gl.texStorage2D(T, shadow ? 1 : 8, shadow ? gl.DEPTH_COMPONENT24 : gl.RGBA8, w, h);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, shadow ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (shadow) {
        gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        gl.framebufferTexture2D(FB, gl.DEPTH_ATTACHMENT, T, image, 0);
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
      } else {
        gl.framebufferTexture2D(FB, gl.COLOR_ATTACHMENT0, T, image, 0);
        const depth = resource('Renderbuffer');
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(FB, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      }
      if (gl.checkFramebufferStatus(FB) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Incomplete framebuffer');
      gl.bindFramebuffer(FB, null);
      gl.bindTexture(T, null);
      return { fb, image };
    }
    const shadow = target(true),
      plants = target(false);
    function draw(state) {
      const { front, x, y, rx, ry, velocity, time, splash, press } = state;
      gl.enable(gl.DEPTH_TEST);
      gl.viewport(0, 0, w, h);
      for (const pass of [light, garden]) {
        const casting = pass === light;
        gl.bindFramebuffer(FB, casting ? shadow.fb : plants.fb);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(pass.program);
        const u = pass.uniforms;
        gl.uniform1i(u.lightPass, casting);
        gl.uniform4f(u.motion, x, velocity, time, press);
        gl.uniform1f(u.front, front);
        gl.bindTexture(T, casting ? null : shadow.image);
        if (!casting) gl.uniform1i(u.sunlight, 0);
        for (const drawBatch of batches) drawBatch();
      }
      gl.bindVertexArray(null);
      gl.bindFramebuffer(FB, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(view.program);
      const u = view.uniforms;
      gl.bindTexture(T, plants.image);
      gl.generateMipmap(T);
      gl.uniform1i(u.turf, 0);
      gl.uniform1f(u.front, front);
      gl.uniform4f(u.drop, x, y, rx, ry);
      gl.uniform4f(u.flow, velocity, time, splash, press);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { draw, dispose: () => disposers.forEach(fn => fn()) };
  }

  class MossSwitch extends HTMLElement {
    static observedAttributes = ['checked', 'disabled'];

    #canvas;
    #scene;
    #observer;
    #pointer;
    #preventClick = false;
    #frame = 0;
    #last = 0;
    #state;

    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>
          :host {
            position:relative; display:inline-block; vertical-align:middle;
            width:636px; aspect-ratio:636/292; border-radius:999px;
            user-select:none; touch-action:pan-y; cursor:pointer;
            -webkit-tap-highlight-color:transparent;
          }
          :host(:focus-visible) {outline:3px solid #3b5b28; outline-offset:10px}
          :host([disabled]) {cursor:default}
          :host(:active:not([disabled])) {cursor:grabbing}
          /* Leave room outside the hit area for fern tips and the cast shadow. */
          canvas {
            position:absolute; pointer-events:none;
            left:-8.490566%; top:-23.972603%;
            width:116.981132%; height:147.945205%;
          }
        </style>
        <canvas aria-hidden="true"></canvas>`;
      this.#canvas = root.querySelector('canvas');
      this.#observer = new ResizeObserver(() => this.#resize());
      this.addEventListener('pointerdown', e => this.#start(e));
      this.addEventListener('pointermove', e => this.#move(e));
      this.addEventListener('pointerup', e => this.#release(e.pointerId));
      this.addEventListener('pointercancel', e => this.#release(e.pointerId, true));
      this.addEventListener('lostpointercapture', e => this.#release(e.pointerId, true));
      this.addEventListener('click', e => {
        if (this.disabled || (this.#preventClick && e.detail > 0)) return;
        this.#commit(!this.checked);
      });
      this.addEventListener('keydown', e => {
        if (this.disabled || e.repeat) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.click();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          this.#commit(e.key === 'ArrowRight');
        }
      });
    }

    connectedCallback() {
      this.setAttribute('role', 'switch');
      if (!this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
        this.setAttribute('aria-label', '苔藓开关');
      }
      this.#reflect();
      this.#state = {
        x: this.checked ? ON : OFF,
        velocity: 0,
        stretch: 0,
        stretchV: 0,
        time: 0,
        splash: 0,
        press: 0,
        front: this.checked ? ON + 146 : -80,
      };
      this.#scene = renderer(this.#canvas);
      this.#observer.observe(this);
      this.#resize();
    }

    disconnectedCallback() {
      this.#observer.disconnect();
      cancelAnimationFrame(this.#frame);
      this.#frame = this.#last = 0;
      this.#pointer = null;
      this.#scene?.dispose();
      this.#scene = null;
    }

    get checked() {
      return this.hasAttribute('checked');
    }
    set checked(value) {
      this.toggleAttribute('checked', !!value);
    }
    get disabled() {
      return this.hasAttribute('disabled');
    }
    set disabled(value) {
      this.toggleAttribute('disabled', !!value);
    }

    attributeChangedCallback() {
      if (!this.isConnected) return;
      this.#reflect();
      if (this.disabled && this.#pointer) this.#release(this.#pointer.id, true);
      this.#wake();
    }

    #reflect() {
      this.tabIndex = this.disabled ? -1 : 0;
      this.setAttribute('aria-checked', String(this.checked));
      this.setAttribute('aria-disabled', String(this.disabled));
    }
    #commit(value) {
      if (this.checked === value) return;
      this.checked = value;
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
    #resize() {
      if (!this.#scene) return;
      const box = this.#canvas.getBoundingClientRect();
      if (!box.width) return;
      const dpr = max(2, window.devicePixelRatio);
      const w = Math.round(box.width * dpr),
        h = Math.round(box.height * dpr);
      if (w !== this.#canvas.width || h !== this.#canvas.height) {
        this.#canvas.width = w;
        this.#canvas.height = h;
      }
      this.#paint();
    }

    #start(e) {
      if (this.disabled || !e.isPrimary || e.button !== 0 || this.#pointer) return;
      this.#preventClick = false;
      this.setPointerCapture(e.pointerId);
      const box = this.#canvas.getBoundingClientRect();
      const x = ((e.clientX - box.left) * W) / box.width;
      const bead = this.#state.x;
      this.#pointer = {
        id: e.pointerId,
        start: x,
        box,
        dragging: false,
        target: bead,
        offset: abs(x - bead) <= 118 ? bead - x : 0,
      };
      this.#wake();
    }
    #move(e) {
      const p = this.#pointer;
      if (p?.id !== e.pointerId) return;
      const x = ((e.clientX - p.box.left) * W) / p.box.width;
      if (!p.dragging && abs(x - p.start) < 3) return;
      p.dragging = true;
      const raw = x + p.offset;
      const bound = clamp(raw, OFF, ON);
      p.target = bound + Math.tanh((raw - bound) / 62) * 8;
      this.#wake();
    }
    #release(id, cancel = false) {
      const p = this.#pointer;
      if (p?.id !== id) return;
      this.#pointer = null;
      this.#preventClick = p.dragging || cancel;
      if (p.dragging) {
        // A quick flick can leave the much stiffer drag spring moving faster
        // than the settling spring can stop within the remaining distance.
        const next = cancel ? this.checked : p.target > (ON + OFF) / 2;
        const s = this.#state;
        const limit = 210 + 3.4 * abs((next ? ON : OFF) - s.x);
        s.velocity = clamp(s.velocity, -limit, limit);
        if (!cancel) this.#commit(next);
      }
      this.#wake();
    }

    #wake() {
      if (!this.#scene || this.#frame) return;
      this.#last = performance.now();
      this.#frame = requestAnimationFrame(now => this.#tick(now));
    }
    #tick(now) {
      const s = this.#state,
        pointer = this.#pointer;
      const drag = Boolean(pointer?.dragging);
      const endpoint = this.checked ? ON : OFF;
      const target = drag ? pointer.target : endpoint;
      const growthFront = (x, velocity) => {
        // The last stretch of the track dries the turf underneath the drop.
        // Use the same curve when held still, released, or dragged backwards.
        const life = !drag && this.checked ? 1 : smooth((x - OFF) / 41);
        const lead = drag ? 132 : 146 + clamp(velocity * 0.065, -73, 0);
        return mix(-80, x + lead, life);
      };
      const elapsed = clamp((now - this.#last) / 1000, 0.001, 0.0667);
      this.#last = now;
      const steps = Math.ceil(elapsed * 180),
        dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        // Independent damped springs give the body mass and let its outline
        // keep oscillating briefly after the center has reached the stop.
        const k = drag ? 1650 : 58,
          damping = drag ? 74 : 11.2;
        s.velocity += ((target - s.x) * k - damping * s.velocity) * dt;
        const old = s.x;
        s.x += s.velocity * dt;
        if (!drag && (s.x - target) * (old - target) < 0) s.splash = min(1, abs(s.velocity) / 115);
        s.splash *= Math.exp(-dt * 5);
        s.press += ((pointer ? 1 : 0) - s.press) * (1 - Math.exp(-dt * 18));
        const stress = clamp(abs(s.velocity) / 790 + s.press, 0, 1.12) - 0.39 * s.splash;
        s.stretchV += ((stress - s.stretch) * 335 - 20 * s.stretchV) * dt;
        s.stretch += s.stretchV * dt;
        const front = growthFront(s.x, s.velocity);
        const response = front < 150 || s.front < 140 ? 8.7 : 21;
        s.front += (front - s.front) * (1 - Math.exp(-dt * response));
        s.time += dt;
      }
      const restingFront = growthFront(target, 0);
      const settled =
        abs(target - s.x) < 0.08 &&
        abs(s.velocity) < 0.71 &&
        abs(s.stretchV) < 0.027 &&
        abs(s.press - Number(!!pointer)) < 0.002 &&
        s.splash < 0.004 &&
        abs(s.front - restingFront) < 0.34;
      if (settled) {
        s.x = target;
        s.velocity = s.stretchV = s.splash = 0;
        s.press = pointer ? 1 : 0;
        s.stretch = s.press;
        s.front = restingFront;
      }
      this.#paint();
      this.#frame = settled ? 0 : requestAnimationFrame(t => this.#tick(t));
    }
    #paint() {
      const s = this.#state;
      this.#scene.draw({ ...s, y: 199 + 4 * s.stretch, rx: 112 + 17 * s.stretch, ry: 107 - 4 * s.stretch });
    }
  }
  customElements.define('moss-switch', MossSwitch);
})();
