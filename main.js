// The ink man and the dotted portrait. No libraries.
// Scenes move with scroll: each gets p, 0 when it enters the screen and 1 when it is well in view.
(() => {
  const root = document.documentElement;
  if (window.PORTRAIT) root.classList.add('js'); // hides the still photo once the dots can replace it
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#121219', ORANGE = '#FF4F1F', YELLOW = '#FFD21F', BLUE = '#2B5BFF', WHITE = '#fff';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const part = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- pen ---------- */
  let x, seed = 1, K = INK, A = ORANGE, P = WHITE, G = '#999';
  const rnd = (a = 1, b = 0) => b + (a - b) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const curve = (pts, n = 9) => {
    const out = [], L = pts.length, at = i => pts[clamp(i, 0, L - 1)];
    for (let i = 0; i < L - 1; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n, u = t * t, v = u * t, q = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v);
        out.push([q(0), q(1)]);
      }
    }
    out.push(pts[L - 1]);
    return out;
  };
  const ink = (pts, w, col = K) => {
    const ph = rnd(6);
    x.strokeStyle = col;
    for (let i = 1; i < pts.length; i += 7) { // seven short pieces share one stroke, which keeps scrolling light
      x.lineWidth = w * (1 + .16 * Math.sin((i + 3) / 11 + ph));
      x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]);
      for (let k = i; k < Math.min(i + 7, pts.length); k++) x.lineTo(pts[k][0], pts[k][1]);
      x.stroke();
    }
  };
  const pen = (w, col, ...pts) => ink(curve(pts), w, col);
  const ring = (cx, cy, r, w, col = K) => {
    const o = [], ph = rnd(6);
    for (let i = 0; i <= 54; i++) { const a = i / 54 * 6.4, q = r * (1 + .016 * Math.sin(a * 3 + ph)); o.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    ink(o, w, col);
  };
  const disc = (cx, cy, r, col = K) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, Math.max(0, r), 0, 7); x.fill(); };
  const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); };
  const word = (t, X, Y, size, col = K, align = 'left') => { x.font = `600 ${size}px "Shantell Sans","Segoe Print",cursive`; x.fillStyle = col; x.textAlign = align; x.fillText(t, X, Y); };
  const at = (X, Y, k, f) => { x.save(); x.translate(X, Y); x.scale(k, k); f(); x.restore(); };
  const ground = (W, y, w = 7) => pen(w, K, [-20, y], [W * .3, y - 3], [W * .65, y + 3], [W + 20, y - 1]);

  /* ---------- the man: feet at 0,0 and about 145 tall ---------- */
  const joint = (a, b, len, side) => { // where the knee or elbow goes
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, len * len - d * d / 4));
    return [(a[0] + b[0]) / 2 - dy / d * h * side, (a[1] + b[1]) / 2 + dx / d * h * side];
  };
  const man = (X, Y, k, o = {}) => at(X, Y, k, () => {
    const { walk = 0, step = 0, dir = 1, hip = [0, -58], neck = [0, -104], feet = [[-15, 0], [17, 0]], hands } = o;
    const s = Math.sin(walk), c = Math.cos(walk);
    const foot = (f, q, l) => [mix(f[0], hip[0] + q * 27 * dir, step), f[1] - Math.max(0, l) * 13 * step];
    const fa = foot(feet[0], s, c), fb = foot(feet[1], -s, -c);
    pen(8.5, K, hip, joint(hip, fa, 30.3, -dir), fa);
    pen(8.5, K, hip, joint(hip, fb, 30.3, -dir), fb);
    pen(9, K, hip, neck);
    const sh = [neck[0], neck[1] + 6], hs = hands || [[neck[0] - s * 22 * step - 12, -62], [neck[0] + s * 22 * step + 14, -62]];
    hs.forEach(h => pen(7.5, K, sh, joint(sh, h, 28, dir), h));
    disc(neck[0] + (neck[0] - hip[0]) * .42, neck[1] - 23, 16);
  });

  /* ---------- scenes ---------- */
  const S = {};

  S.leads = {
    loop: [3.4, 1500], h: 380, c: [WHITE, YELLOW, INK, '#777'],
    init(s) {
      s.msgs = []; s.count = 0;
      s.btn = [...s.el.querySelectorAll('.ch')];
      s.btn.forEach((b, i) => b.addEventListener('click', () => { s.msgs.push({ i, d: 0 }); s.dirty = true; wake(); }));
    },
    size(s) { s.btn.forEach((b, i) => b.style.top = (this.y(i) - 8) * s.k + 'px'); },
    y: i => 70 + i * 82,
    draw(s, p, dt) {
      const W = s.W, g = 356, small = W < 900, k = small ? 1.3 : 1.75, m = ease(part(p, 0, .72)), end = W * .47;
      const l = s.l || 0;
      if (s.fresh) { s.fresh = false; if (s.count >= 12) s.count = 0; [2, 0, 3, 1].forEach((i, n) => s.msgs.push({ i, d: -42 * n })); }
      const kx = mix(W * .24, end, m) - Math.abs(Math.sin(l * Math.PI * 4)) * 9, ky = small ? 246 : 204, hx = W - (small ? 78 : 120), hw = small ? 58 : 70;
      ground(W, g);
      const paths = [0, 1, 2, 3].map(i => {
        const Y = this.y(i), w = [14, 10, 16, 12][i], late = small ? [mix(Y, ky, .1) + 5, .8] : [mix(Y, ky, .42) - w * .5, .92];
        return curve([[-20, Y], [kx * .16, Y - 4], [kx * .42, Y + w], [kx * .66, late[0]], [kx * .88, mix(Y, ky, late[1])], [kx, ky]], 14);
      });
      paths.forEach(q => ink(q, 5.5));
      const gold = curve([[kx, ky], [mix(kx, hx, .3), ky + 8], [mix(kx, hx, .65), ky - 2], [hx - hw, ky + 3]], 26);
      const shown = gold.slice(0, 1 + Math.round(part(p, .7, 1) * (gold.length - 1)));
      man(kx - 10 * k, g, k, { hip: [40, -55], neck: [66, -92], feet: [[-14, 0], [76, 0]], step: (1 - m) * .85 * (m > 0 ? 1 : 0), walk: kx * .055, hands: [[10, -(g - ky) / k + 2], [13, -(g - ky) / k - 2]] });
      if (shown.length > 1) ink(shown, 9, A);
      disc(kx, ky, 17);
      const t = 118, b = 252;
      poly([[hx - hw, t], [hx + hw, t], [hx + hw, b], [hx - hw, b]], P);
      pen(6.5, K, [hx, b], [hx, g]);
      ink([[hx - hw, t], [hx + hw, t - 2], [hx + hw + 2, b], [hx - hw, b + 2], [hx - hw, t]], 7);
      ink([[hx - hw - 14, t + 5], [hx, t - 58], [hx + hw + 14, t + 3]], 7);
      const z = small ? 27 : 33;
      word('Sales', hx, t + 56, z, K, 'center'); word(s.count ? `${s.count} new` : 'team', hx, t + 98, z, s.count ? A : K, 'center');
      const len = paths[0].length;
      s.msgs = s.msgs.filter(q => {
        q.d += dt * 95; if (q.d < 0) return true;
        const a = paths[q.i], on = q.d < len, pt = on ? a[q.d | 0] : gold[Math.min(gold.length - 1, (q.d - len) | 0)];
        disc(pt[0], pt[1], 13, A);
        if (q.d - len < gold.length) return true;
        s.count++; return false;
      });
      return s.msgs.length > 0;
    },
  };

  // Outfits are drawn on the man's own measurements, so the same drawing hangs on the rail and fits him.
  const line = (pts, col, w = 3.4) => { poly(pts, col); ink([...pts, pts[0]], w); };
  const sleeve = (u, col) => { for (const [w, c, e] of [[15.5, K, 0], [9.5, col, 1.2]]) pen(w, c, [u * 11, -97], [u * 22, -84], [u * (27 - e * .4), -74 - e]); };
  const OUTFIT = [
    () => { // saree
      sleeve(1, YELLOW); sleeve(-1, YELLOW); line([[-14, -102], [14, -102], [14, -72], [-14, -72]], YELLOW);
      line([[-15, -72], [15, -72], [28, -3], [-28, -3]], BLUE); pen(5, YELLOW, [-25, -9], [0, -8], [25, -9]);
      for (const d of [-7, 0, 7]) pen(2, K, [d * .6, -62], [d * 1.5, -16]);
      line([[15, -68], [-7, -103], [-18, -101], [-27, -44], [-15, -40], [-9, -76], [13, -58]], BLUE); pen(4, YELLOW, [-26, -48], [-16, -44]);
    },
    () => { // kurta
      sleeve(1, ORANGE); sleeve(-1, ORANGE); line([[-16, -103], [16, -103], [18, -70], [25, -28], [-25, -28], [-18, -70]], ORANGE);
      pen(2.6, K, [0, -102], [0, -74]); for (const y of [-94, -86, -78]) disc(4.5, y, 1.9); pen(2.6, K, [18, -44], [16, -29]); pen(2.6, K, [-18, -44], [-16, -29]);
    },
    () => { // dress
      line([[-15, -103], [-6, -97], [6, -97], [15, -103], [13, -70], [35, -22], [12, -18], [-12, -18], [-35, -22], [-13, -70]], WHITE); pen(5, BLUE, [-13, -70], [0, -68], [13, -70]);
      for (const [X, Y] of [[-12, -52], [6, -46], [-20, -33], [0, -31], [19, -34]]) disc(X, Y, 3, BLUE);
    },
  ];
  // The story plays by itself once it is in view: pick an outfit, go into the trial room, come out wearing it.
  S.tryon = {
    h: 400, c: [INK, WHITE, YELLOW, INK],
    init(s) {
      s.pick = 0; s.prev = -1; s.t = 0; s.on = false; s.picks = s.el.closest('section, header').querySelectorAll('.picks button');
      s.wear = i => {
        clearTimeout(s.next); s.next = 0;
        s.picks.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
        if (s.pick !== i || !s.on) { if (s.t > .6) s.prev = s.pick; if (s.prev === i) s.prev = -1; s.from = s.X; s.pick = i; s.t = 0; s.on = true; }
        s.dirty = true; wake();
      };
      s.picks.forEach((b, i) => b.addEventListener('click', () => s.wear(i)));
    },
    draw(s, p, dt) {
      const W = s.W, g = 376, sm = W < 900, c = W / 606, k = sm ? 1.65 * Math.min(1.08, c) : 1.95, r0 = sm ? 18 * c : W * .06, r1 = sm ? 258 * c : W * .4, ry = 58, rx = sm ? 364 * c : W * .59, hw = sm ? 74 * Math.min(1.1, c) : 104, out = sm ? 520 * c : W * .8;
      if (p > .4) s.on = true;
      if (p === 0) { clearTimeout(s.next); s.next = 0; s.on = false; s.t = 0; s.prev = -1; s.from = undefined; }
      if (s.on) s.t = still ? 1 : Math.min(1, s.t + dt / 4.8);
      const u = s.t, slot = i => [mix(r0, r1, (i + .5) / 3), ry + 40], rk = k * .8, [hx, hy] = slot(s.pick), at0 = Math.max(hx - 36 * k, 34);
      const start = s.from ?? -90, go = ease(part(u, 0, .2)), take = ease(part(u, .2, .27)), walkIn = ease(part(u, .27, .45)), shut = ease(part(u, .46, .52)) * (1 - ease(part(u, .68, .74))), walkOut = ease(part(u, .74, .92));
      const changed = u > .6, worn = changed ? s.pick : s.prev, X = s.X = u < .24 ? mix(start, at0, go) : u < .6 ? mix(at0, rx, walkIn) : mix(rx, out, walkOut);
      const moving = (go > 0 && go < 1) || (walkIn > 0 && walkIn < 1) || (walkOut > 0 && walkOut < 1), busy = shut > .9 ? Math.sin(u * 150) : 0, hold = take > 0 && !changed;

      // rail
      pen(7, K, [r0, g], [r0 + 2, ry]); pen(7, K, [r1, g], [r1 - 2, ry]); pen(7, K, [r0 - 10, ry], [r1 + 10, ry - 2]);
      OUTFIT.forEach((d, i) => {
        const [a, b] = slot(i); pen(4, K, [a, ry], [a, b - 16]); pen(4, K, [a, b - 16], [a - 15 * rk, b], [a + 15 * rk, b], [a, b - 16]);
        if (i !== worn && !(i === s.pick && (hold || changed))) at(a, b + 103 * rk, rk, d);
      });
      // trial room
      const top = 62, room = [[rx - hw, g], [rx - hw, top], [rx + hw, top], [rx + hw, g]];
      poly(room, ORANGE);
      const guy = () => {
        man(X + busy * 3, g, k, { dir: start > at0 && u < .2 ? -1 : 1, step: moving ? 1 : shut > .9 ? .35 : 0, walk: shut > .9 ? u * 110 : X * .05, hands: hold ? (worn >= 0 ? [[36, -100]] : [[-26, -62], [36, -100]]) : worn >= 0 ? [] : moving ? undefined : [[-30, -60], [30, -60]] });
        if (worn >= 0) at(X + busy * 3, g, k, () => { // arms that follow the sleeves exactly
          for (const v of hold ? [-1] : [-1, 1]) pen(7.5, K, [v * 11, -97], [v * 22, -84], [v * 28, -72], [v * 33, -58]);
          OUTFIT[worn]();
        });
        if (hold) { const a = mix(hx, X + 36 * k, take), b = mix(hy, g - 94 * k, take); at(a, b + 103 * rk * .9, rk * .9, OUTFIT[s.pick]); }
      };
      const inside = u > .45 && u < .74;
      if (inside) { x.save(); x.beginPath(); x.rect(rx - hw, 0, hw * 2, g + 8); x.clip(); guy(); x.restore(); }
      for (const side of [-1, 1]) { // curtain, short enough to see his feet
        const w = hw * mix(.2, 1.02, shut), e = rx + side * (hw - w) + busy * 4 * side, b = g - 34, a = rx + side * hw;
        line([[a, top], [e, top], [e + busy * 3, (top + b) / 2], [e, b], [a, b]], WHITE, 5);
        for (let i = 1; i < 4; i++) { const c = mix(a, e, i / 4); pen(2.6, K, [c, top + 8], [c + busy * 2, (top + b) / 2], [c, b - 5]); }
      }
      ink(room, 8); pen(10, K, [rx - hw - 12, top], [rx + hw + 12, top]);
      word('Trial room', rx, 42, sm ? 26 : 32, K, 'center');
      ground(W, g);
      if (!inside) guy();
      if (u > .94) for (const [a, b] of [[-.9, -.45], [0, -1], [.9, -.45]]) pen(4.5, ORANGE, [X + a * 27 * k, g - 127 * k + b * 25 * k], [X + a * 35 * k, g - 127 * k + b * 32 * k]);
      // then the next outfit, round and round, only while someone is looking
      if (s.on && u === 1 && !still && !s.next) s.next = setTimeout(() => {
        s.next = 0; const b = s.el.getBoundingClientRect();
        if (b.bottom > 0 && b.top < innerHeight) s.wear((s.pick + 1) % 3); else s.dirty = true;
      }, 2200);
      return s.on && u < 1;
    },
  };

  S.search = {
    loop: [4.6, 2600], h: 470, c: [INK, ORANGE, YELLOW, '#B48D06'],
    init(s) {
      seed = 5; s.stack = [...Array(16)].map((_, i) => [rnd(1), rnd(.09, -.09), i]);
      s.over = null; s.lx = null;
      s.el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { s.over = (e.clientX - s.el.getBoundingClientRect().left) / s.k; s.dirty = true; wake(); } });
      s.el.addEventListener('pointerleave', () => { s.over = null; s.dirty = true; wake(); });
    },
    draw(s, p, dt) {
      const W = s.W, g = 444, r = 106, far = W - 250, hit = W * .33, goal = s.over == null ? mix(far, hit, s.l ? 1 - ease(Math.sin(s.l * Math.PI)) : ease(part(p, .15, .95))) : clamp(s.over, r + 10, far);
      const old = s.lx ?? goal; s.lx = still ? goal : mix(old, goal, 1 - Math.exp(-dt * 9));
      const L = s.lx, ly = 154, hot = Math.abs(L - hit) < 34;
      ground(W, g);
      for (const [q, a, i] of s.stack) {
        const w = 220, X = W * .06 + q * W * .24, Y = g - 10 - i * 17;
        at(X, Y, 1, () => { x.rotate(a); const b = [[0, 0], [w, 0], [w, -15], [0, -15]]; poly(b, P); ink([...b, b[0]], 3.8); });
      }
      const mx = L + 206, speed = Math.abs(L - old) / Math.max(dt, .001), st = clamp(speed / 260);
      disc(L, ly, r, P);
      x.save(); x.beginPath(); x.arc(L, ly, r - 5, 0, 7); x.clip();
      const slide = hot ? 0 : (L * .6) % 27;
      for (let i = -1; i < 8; i++) { const on = hot && i === 3, y = ly - 84 + i * 27 + slide; pen(on ? 14 : 6, on ? A : G, [L - 74, y], [L, y + 2], [L + [74, 38, 62][(i + 3) % 3], y]); }
      x.restore();
      ring(L, ly, r, 11);
      pen(16, K, [L + r * .71, ly + r * .71], [L + 136, ly + 136]);
      man(mx, g, 1.75, { neck: [-2, -104], dir: -1, step: st, walk: L * .05, hands: [[(L + 136 - mx) / 1.75, (ly + 136 - g) / 1.75], [(L + 124 - mx) / 1.75, (ly + 124 - g) / 1.75]] });
      if (hot) word('Found it!', L, 30, 34, K, 'center');
      return Math.abs(L - goal) > .5;
    },
  };

  // Bugs 0 to 10 are the kind fixed rules look for. 11 to 14 are logic bugs only the AI sees.
  const MISS = { rules: [11, 12, 13, 14], ai: [4], both: [] };
  const SAY = {
    rules: ['11/15', 'Rules miss 4: SQL injection, a shared default list, a loop that stops early and a divide by zero.'],
    ai: ['14/15', 'The AI misses 1: a file read with no error handling.'],
    both: ['15/15', 'Together they catch every bug, with no false alarms.'],
  };
  S.bugs = {
    loop: [3.4, 2600], h: 470, c: [WHITE, YELLOW, BLUE, '#fff'],
    init(s) {
      seed = 8; s.mode = 'both'; s.flip = 1; s.bug = [...Array(15)].map(() => ({ a: rnd(.8, -.8), x: 0 })); s.picks = s.el.closest('section, header').querySelectorAll('.picks button');
      s.picks.forEach(b => b.addEventListener('click', () => {
        s.mode = b.dataset.mode; s.flip = 0; s.bug.forEach(q => q.x = 0);
        s.picks.forEach(o => o.setAttribute('aria-pressed', o === b));
        score.textContent = SAY[s.mode][0]; result.textContent = SAY[s.mode][1]; s.dirty = true; wake();
      }));
    },
    draw(s, p, dt) {
      const W = s.W, g = 444, x0 = W > 1000 ? W * .42 : Math.min(330, W * .42), gap = Math.min(150, (W - x0 - 62) / 4), f = s.flip = still ? 1 : Math.min(1, s.flip + dt * .9);
      const l = s.l || 0, order = Math.min(f, part(p, .25, 1), !l ? 1 : l < .16 ? 1 - l / .16 : (l - .16) / .84), swing = Math.sin(order * 22) * .16 * (order < 1 && order > 0 ? 1 : 0);
      ground(W, g);
      s.bug.forEach((q, i) => {
        const X = x0 + (i % 5) * gap, Y = 118 + (i / 5 | 0) * 108, caught = !MISS[s.mode].includes(i), done = caught ? part(order * 16, i * .95, i * .95 + 1.6) : 0;
        at(X, Y, 1, () => {
          x.rotate(q.a + (1 - done) * Math.sin(p * 16 + i) * .25);
          for (const u of [-1, 1]) for (const d of [-12, 0, 12]) pen(3.4, K, [d * .8, u * 7], [d * 1.2, u * 18], [d * 1.7, u * 27]);
          x.scale(1.45, 1); disc(0, 0, 14);
        });
        if (done > 0) pen(5.5, A, [X - 34, Y + 28], [mix(X - 34, X + 34, done), mix(Y + 28, Y - 30, done)]);
        if (done > .5) { const e = (done - .5) * 2; pen(5.5, A, [X - 32, Y - 28], [mix(X - 32, X + 34, e), mix(Y - 28, Y + 28, e)]); }
      });
      const mx = mix(-60, Math.max(96, x0 - 234), ease(part(p, 0, .4))), k = 1.7, hand = [50, -114];
      at(mx + hand[0] * k, g + hand[1] * k, k, () => {
        x.rotate(.5 + swing); pen(5.5, K, [0, 16], [0, -54]); ring(0, -78, 24, 5);
        for (const d of [-12, 0, 12]) { const q = 24 - Math.abs(d) * .45; pen(1.8, K, [d, -78 - q], [d, -78 + q]); pen(1.8, K, [-q, -78 + d], [q, -78 + d]); }
      });
      man(mx, g, k, { neck: [6, -104], feet: [[-25, 0], [25, 0]], step: 1 - part(p, .3, .4), walk: mx * .07, hands: [[50, -116], [46, -104]] });
      return f < 1;
    },
  };

  S.gate = {
    loop: [8.5, 700], h: 400, c: [INK, ORANGE, WHITE, '#B4B6C2'],
    draw(s, p) {
      const W = s.W, g = 372, sm = W < 900, n = sm ? 3 : 5, gap = sm ? 46 : 74, first = sm ? 124 : 384, gx = sm ? 206 : 540, post = sm ? 262 : 640, split = sm ? 350 : 872, bw = sm ? 136 : 222, bx = W - bw - (sm ? 14 : 108);
      const rounds = 2, c = (s.l || clamp(p * 1.12 - .06)) * rounds, n0 = Math.min(rounds - 1, c | 0), q = c - n0, open = ease(part(q, .02, .18)) * (1 - ease(part(q, .62, .8)));
      ground(W, g);
      const box = [[6, 'Model A'], [152, 'Model B'], [286, 'Model C']], go = n0 % 2;
      box.forEach(([y, t], i) => {
        const off = i === 2, lit = !off && i === go && q > .7 && q < .98, col = off ? G : K;
        pen(5.5, col, [split, 238], [mix(split, bx, .45), mix(238, y + 44, .3)], [bx - 10, y + 44]);
        const b = [[bx, y], [bx + bw, y + 2], [bx + bw + 2, y + 86], [bx, y + 88]];
        poly(b, lit ? A : P); ink([...b, b[0]], 5.5, col); word(t, bx + bw / 2, y + 56, sm ? 27 : 35, off ? '#8A8C9A' : K, 'center');
      });
      const cx = mix(split, bx, .5), cy = mix(238, 330, .42); pen(7, A, [cx - 20, cy - 20], [cx + 20, cy + 20]); pen(7, A, [cx + 20, cy - 20], [cx - 20, cy + 20]);
      const shift = ease(part(q, .6, .95));
      for (let i = 1; i <= n + 1; i++) man(first - i * gap + shift * gap, g, sm ? .78 : .88, { step: shift > 0 && shift < 1 ? .8 : 0, walk: shift * 9 });
      const go1 = part(q, .14, .62), ax = mix(first, split - 14, go1), fly = part(q, .62, .74), back = part(q, .76, 1), road = curve([[split, 300], [split + 4, 238], [mix(split, bx, .45), mix(238, box[go][0] + 44, .3)], [bx - 10, box[go][0] + 44]], 20);
      if (fly === 0) man(ax, g, sm ? .78 : .88, { step: go1 > 0 && go1 < 1 ? 1 : 0, walk: ax * .085 });
      else if (fly < 1) disc(...road[Math.round(fly * (road.length - 1))], 14, A);
      man(gx, g, sm ? 1.35 : 1.7, { hands: open > .5 ? [[-14, -62], [44, -112]] : [[-42, -106], [26, -64]] });
      pen(11, K, [post, g], [post, 140]);
      at(post, 150, 1, () => {
        x.rotate(-open * 1.2); const l = sm ? 84 : 214; pen(8, K, [0, 0], [l, -4]);
        for (let i = 0; i < (sm ? 2 : 5); i++) pen(14, A, [24 + i * 38, -1], [40 + i * 38, -1]);
      });
      if (back > 0) { // the answer goes home, over the gate
        const home = curve([[bx - 10, box[go][0] + 44], [split, 190], [post, 84], [gx, 66], [mix(gx, first, .6), 120], [first, sm ? 214 : 196]], 20), e = Math.round(ease(back) * (home.length - 1));
        for (let i = Math.max(0, e - 34); i < e; i += 8) disc(...home[i], 3.5, BLUE);
        disc(...home[e], 14 * (1 - part(q, .97, 1)), BLUE);
      }
    },
  };

  // An image goes in, the network reads it layer by layer, and the heat map shows where it looked.
  S.scan = {
    loop: [6.4, 3000], h: 430, c: [INK, YELLOW, ORANGE, INK],
    init(s) { seed = 12; s.cells = [...Array(25)].map((_, i) => [(i % 5 + .5 + rnd(.28, -.28)) / 5, ((i / 5 | 0) + .5 + rnd(.28, -.28)) / 5, .05 + rnd(.028)]); },
    slide(s, X, Y, a, heat) {
      const b = [[X, Y], [X + a, Y], [X + a, Y + a], [X, Y + a]], hot = [X + a * .62, Y + a * .4];
      poly(b, WHITE); x.save(); x.beginPath(); x.rect(X, Y, a, a); x.clip();
      if (heat > 0) for (const [r, col] of [[.42, '#FFE98A'], [.31, YELLOW], [.2, ORANGE], [.1, '#D4210B']]) { x.beginPath(); x.fillStyle = col; x.ellipse(hot[0], hot[1], a * r * heat, a * r * .82 * heat, .5, 0, 7); x.fill(); }
      for (const [u, v, r] of s.cells) {
        const near = Math.hypot(u - .62, v - .4) < .24, q = a * r * (near ? 1.45 : 1);
        x.lineWidth = 2.4; x.strokeStyle = K; x.beginPath(); x.ellipse(X + u * a, Y + v * a, q, q * .84, u * 6, 0, 7); x.stroke(); disc(X + u * a, Y + v * a, q * (near ? .5 : .32), near ? K : BLUE);
      }
      x.restore(); ink([...b, b[0]], 6);
      return hot;
    },
    draw(s, p) {
      const W = s.W, g = 402, c = Math.min(1.2, W / 652), go = ease(part(p, 0, .3)), l = s.l || 0, off = 1 - part(l, 0, .1), read = l ? part(l, .14, .36) : part(p, .12, .34), think = l ? (l < .12 ? off : part(l, .34, .62)) : part(p, .32, .62), heat = ease(l ? Math.max(off, part(l, .6, .84)) : part(p, .6, .86)), point = ease(l ? Math.max(off, part(l, .74, .92)) : part(p, .72, .92));
      ground(W, g);
      at((W - 652 * c) * .6, g, c, () => {
        for (const [a, b, y] of [[48, 152, -80], [352, 506, -92]]) { pen(6, K, [a, y], [a - 8, 0]); pen(6, K, [b, y], [b + 8, 0]); }
        this.slide(s, 30, -216, 138, 0);
        if (read > 0 && read < 1) pen(6, ORANGE, [30, -216 + 138 * read], [168, -216 + 138 * read]);
        [150, 128, 104, 80, 56].forEach((h, i) => { // the layers, each smaller than the last
          const X = 192 + i * 25, on = think > i / 5, b = [[X, -147 - h / 2], [X + 15, -147 - h / 2], [X + 15, -147 + h / 2], [X, -147 + h / 2]];
          poly(b, on ? YELLOW : WHITE); ink([...b, b[0]], 4.5);
        });
        const hot = this.slide(s, 332, -288, 196, heat);
        word('Image', 99, -230, 25, K, 'center'); word('VGGNet-19', 250, -236, 25, K, 'center'); word('Where it looked', 430, -302, 25, K, 'center');
        const X = mix((W - (W - 652 * c) * .6) / c + 80, 596, go), k = 1.42, hand = [mix(-30, -33, point), mix(-64, -112, point)];
        man(X, 0, k, { dir: -1, step: go < 1 ? 1 : 0, walk: X * .06, hands: go < 1 ? undefined : [hand, [26, -62]] });
        if (point > 0) pen(5, K, [X + hand[0] * k, hand[1] * k], [mix(X + hand[0] * k, hot[0] + 12, point), mix(hand[1] * k, hot[1] + 8, point)]);
      });
    },
  };

  S.peak = {
    loop: [4.5, 900], h: 860, c: [INK, WHITE, YELLOW, INK],
    vh: s => s.w < 820 ? 690 : s.w < 1280 ? 860 : 1080,
    draw(s, p) {
      const W = s.W, big = s.w >= 1280, sm = s.w < 820, px = sm ? W * .62 : Math.max(W - 400, W * .66), py = sm ? 375 : big ? 520 : 376, up = ease(part(p, .05, .85));
      disc(px, mix(s.VH + 120, py - 36, up), sm ? 236 : 300, ORANGE);
      const h = [[-px - 30, 434], [-Math.max(670, px * .7), 428], ...(px > 1150 ? [.75, .5, .25].map(q => [-460 - (Math.max(670, px * .7) - 460) * q, 428 - 94 * (1 - q) ** 2.2]).filter((_, n) => px > 1900 || n === 1) : []), [-460, 334], [-330, 274], [-230, 194], [-120, 74], [-30, 6], [55, -4], [130, 6], [190, 84], [270, 194], [360, 244], [550, 314], [900, 360]];
      const line = curve(h.map(([a, b]) => [px + a, py + b]), 14);
      poly([...line, [W + 60, s.VH + 40], [-60, s.VH + 40]], YELLOW); ink(line, 9);
      pen(6, K, [px - 62, py + 56], [px - 30, py + 80], [px, py + 56], [px + 30, py + 84], [px + 70, py + 60], [px + 110, py + 82], [px + 142, py + 60]);
      const t = ease(part(p, .12, .78)), X = mix(px - (sm ? 330 : 500), px, t), Y = line.reduce((m, q) => Math.abs(q[0] - X) < Math.abs(m[0] - X) ? q : m)[1], f = ease(part(p, .76, 1)), k = 1.7, top = py - 316;
      pen(8.5, K, [px + 72, py], [px + 72, top]);
      const fy = mix(py - 70, top, f), l = s.l || 0, air = Math.sin(l * Math.PI), flap = k => Math.sin(l * Math.PI * 10 - k) * 9 * air, wv = Math.sin(f * 9) * 5;
      if (f > 0) poly([[px + 75, fy], [px + 130, fy + 8 + wv + flap(1)], [px + 178, fy + 28 + flap(2.2)], [px + 128, fy + 46 + wv + flap(1)], [px + 75, fy + 54]], A);
      man(X, Y + 2, k, { step: t > 0 && t < 1 ? 1 : 0, walk: X * .055, neck: [t < 1 ? 8 : 0, -104], hands: t < 1 ? undefined : [[-50 + Math.sin(l * Math.PI * 8) * 11 * air, -146 + Math.abs(Math.sin(l * Math.PI * 8)) * 3 * air], [40, -112]] });
    },
  };

  // The last scene: the work is done and he sleeps on the name. Come close and he wakes up and waves.
  S.night = {
    loop: [7, 60], h: 400, vh: s => s.el.clientHeight, c: [WHITE, YELLOW, INK, '#B4B6C6'],
    init(s) {
      s.w0 = 0; s.up = false; s.clock = 0; if (still) return;
      const awake = ms => { s.up = true; clearTimeout(s.nap); s.nap = setTimeout(() => { s.up = false; wake(); }, ms); wake(); };
      s.el.addEventListener('pointermove', e => { const b = s.el.getBoundingClientRect(); if (e.pointerType === 'mouse' && Math.hypot(e.clientX - b.left - s.hx + 60 * s.u, e.clientY - b.top - s.hy + 60 * s.u) < 190 * s.u) awake(1600); });
      s.el.addEventListener('pointerdown', () => awake(3600));
    },
    size(s) { // find the top of the letters, so he always lies exactly on them
      const p = s.el.parentElement.querySelector('.giant'), b = s.el.getBoundingClientRect(), f = parseFloat(getComputedStyle(p).fontSize), first = p.querySelector('span').getBoundingClientRect(), c = s.cv.getContext('2d');
      c.font = `900 ${f}px "Libre Franklin",sans-serif`; s.two = p.children[2].getBoundingClientRect().left < first.right;
      s.u = f / 212; s.hx = first.left - b.left + f * (s.two ? 2.42 : 3.1); s.hy = p.querySelector('i').getBoundingClientRect().bottom - b.top - c.measureText('h').actualBoundingBoxAscent + 1;
    },
    draw(s, p, dt) {
      const W = s.W, l = s.l, T = Math.PI * 2, to = s.up ? 1 : 0, small = s.two, rise = ease(part(p, 0, .9));
      s.w0 = still ? 0 : mix(s.w0, to, 1 - Math.exp(-dt * 6)); if (Math.abs(s.w0 - to) < .004) s.w0 = to; s.clock += dt;
      const w = s.w0, mr = small ? 30 : 50, mx = W - (small ? 46 : 110), my = mix(s.VH * .7, small ? 46 : 104, rise);
      for (let i = 0; i < (small ? 12 : 22); i++) { const a = (i * .618 + .07) % 1, b = (i * .37 + .11) % 1; disc(a * W, 18 + b * s.hy * .8, (1.1 + (i % 4) * .4) * (1 + .5 * Math.sin(l * T * (1 + i % 3) + i)), G); }
      disc(mx, my, mr + 5, INK); disc(mx, my, mr, YELLOW); disc(mx + mr * .4, my - mr * .28, mr * .88, INK);
      const size = small ? 23 : Math.max(24, 36 * s.u), tx = small ? 22 : s.hx + 62 * s.u, ty = small ? s.hy - 150 * s.u : s.hy - 104 * s.u;
      x.globalAlpha = rise * clamp(1 - w * 2); word('Boring work: done.', tx, ty, size); x.globalAlpha = clamp(w * 2 - 1); word(small ? 'Hi there!' : 'Hi! Need something?', tx, ty, size); x.globalAlpha = 1;
      at(s.hx, s.hy, s.u, () => {
        const breath = Math.sin(l * T * 2) * 5 * (1 - w), ang = mix(Math.PI, Math.PI * .54, ease(w)), on = d => [Math.cos(ang) * d, -Math.sin(ang) * d], to2 = (a, b) => [mix(a[0], b[0], w), mix(a[1], b[1], w)];
        // pillow: it stays where his head was
        x.save(); x.translate(-182, -9); x.rotate(-.06); poly(curve([[-45, 0], [-54, -15], [-26, -19], [0, -21], [26, -19], [54, -15], [47, 0], [54, 15], [26, 19], [0, 20], [-26, 19], [-54, 15], [-45, 0]]), YELLOW); x.restore();
        const mixed = w < .5 ? INK : 'transparent', neck = on(138), sh = on(122), head = to2([-174, -30], on(176)), wave = Math.sin(s.clock * 11) * 17;
        if (w < .999) { x.globalAlpha = 1 - w; pen(11, K, [-122, -10], [-140, -44], [-163, -80 - breath * .5], [-192, -54], [-200, -34]); x.globalAlpha = 1; } // arm behind his head
        pen(13, K, [0, -6], [34, -50], [72, -3]); pen(13, K, [0, -6], [52, -7], [112, -5]);
        pen(14, K, [0, -6], to2([-66, -11 - breath], on(70)), to2([-138, -10], neck));
        if (w > .001) { // awake: one hand on the knee, the other one waves
          x.globalAlpha = w; pen(11, K, sh, [sh[0] + 34, sh[1] + 34], [34, -54]); pen(11, K, sh, [sh[0] - 44, sh[1] + 6], [sh[0] - 62 + wave, sh[1] - 58]); x.globalAlpha = 1;
        }
        disc(head[0], head[1], 31, mixed); disc(head[0], head[1], 26);
        if (w < .5) for (let i = 0; i < 3; i++) { const t = (l * 2 + i / 3) % 1; x.globalAlpha = Math.sin(t * Math.PI) * (1 - w * 2); word('z', -138 + t * 86 + Math.sin(t * 7) * 7, -74 - t * 104, 26 + t * 30, YELLOW); x.globalAlpha = 1; }
      });
      return to === 1 || w !== to;
    },
  };

  /* ---------- run only when something changes ---------- */
  const scenes = [...document.querySelectorAll('.scene')].map(el => {
    const s = { el, def: S[el.dataset.scene], cv: el.querySelector('canvas'), p: -1, dirty: true, l: 0, tm: 0, run: false };
    s.def.init?.(s); return s;
  });
  const push = document.querySelector('.push'), pusher = document.getElementById('pusher'), sun = document.querySelector('.sun'), orb = document.querySelector('.orb');
  const tools = [...document.querySelectorAll('.tools li')], intro = { t: still || !pusher ? 1 : 0 }, inner = document.body.classList.contains('inner');
  const [score, result] = ['score', 'result'].map(i => document.getElementById(i));
  let vh = innerHeight, max = 1;

  const prep = (cv, w, h, most = 2) => { const d = Math.min(most, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d); return d; };
  const resize = () => {
    vh = innerHeight; max = Math.max(1, root.scrollHeight - vh);
    for (const s of scenes) {
      s.w = s.el.clientWidth; const h = s.el.clientHeight;
      s.VH = s.def.vh ? s.def.vh(s) : s.def.h; s.k = h / s.VH; s.W = s.w / s.k; s.H = h;
      s.d = prep(s.cv, s.w, h, 1.5); s.dirty = true; s.def.size?.(s);
    }
    if (pusher) { intro.d = prep(pusher, pusher.clientWidth, pusher.clientHeight); intro.dirty = true; }
    Face.size(); wake();
  };

  const drawPusher = () => {
    const l = intro.l || 0, slip = !l ? 0 : l < .3 ? ease(l / .3) : 1 - ease(part(l, .38, .92)), t = ease(intro.t), w = pusher.clientWidth, k = pusher.clientHeight / 161;
    push.style.transform = `translateX(${(1 - t) * Math.min(innerWidth * .3, 420) + slip * Math.min(innerWidth * .06, 72)}px)`;
    x = pusher.getContext('2d'); x.setTransform(intro.d * k, 0, 0, intro.d * k, 0, 0); x.clearRect(0, 0, w / k, 170); x.lineCap = x.lineJoin = 'round';
    [K, A, P, G] = [INK, INK, ORANGE, INK]; seed = 31;
    const rest = l ? ease(Math.max(1 - part(l, 0, .08), part(l, .92, 1))) : ease(part(intro.t, .93, 1)), walking = l ? l > .36 && l < .92 : intro.t < .93;
    man(mix(90, 62, rest), 152, .92, { dir: -1, hip: [mix(0, 0, rest), mix(-50, -58, rest)], neck: [mix(-34, 0, rest), mix(-94, -104, rest)], feet: [[mix(44, -15, rest), 0], [mix(4, 17, rest), 0]], step: walking ? .9 : 0, walk: l ? -l * 22 : -intro.t * 26, hands: rest > 0 ? [[mix(-74, -26, rest), mix(-76, -60, rest)], [mix(-74, 34, rest), mix(-100, -138, rest)]] : [[-74, -76], [-74, -100]] });
  };

  let raf = 0, last = 0;
  const frame = now => {
    raf = 0; const dt = Math.min(.05, (now - (last || now - 16)) / 1000); last = now; let more = false;
    const y = scrollY, hero = sun ? clamp((vh - sun.parentElement.getBoundingClientRect().bottom) / vh, 0, 1.2) : 0;
    if (sun && !still) sun.style.transform = `translate(${hero * -34}%, ${hero * 46}%)`;
    if (intro.t < 1) { intro.t = Math.min(1, intro.t + dt / 2); intro.dirty = true; more = true; }
    if (pusher && !still && intro.t === 1) {
      if (intro.run) { intro.l += dt / 2.6; intro.dirty = more = true; if (intro.l >= 1) { intro.l = 0; intro.run = false; } }
      else if (!intro.tm && y < vh * .5) intro.tm = setTimeout(() => { intro.tm = 0; if (scrollY < vh * .5) { intro.l = .001; intro.run = true; wake(); } }, 3600);
    }
    if (intro.dirty) { drawPusher(); intro.dirty = false; }
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom < -60 || r.top > vh + 60) continue;
      const a = vh * .96, b = Math.max(mix((vh - r.height) / 2, vh - r.height, .6), r.top + y - max); let goal = still ? 1 : clamp((a - r.top) / Math.max(60, a - b));
      if (inner && !still) { s.play = Math.min(1, (s.play || 0) + dt / 3.4); goal = s.play; if (s.play < 1) more = true; } // a project page plays its drawing once on arrival
      const was = s.p; s.p = was < 0 || still ? goal : mix(was, goal, 1 - Math.exp(-dt * 10)); if (Math.abs(s.p - goal) < .0008) s.p = goal;
      // once most of a scene is on screen it plays to the end by itself, wherever the visitor stops
      const seen = (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh);
      if (seen > .78 && !still && goal < 1) { s.p = Math.min(1, Math.max(s.p, (was < 0 ? 0 : was) + dt * .5)); goal = 1; }
      const loop = s.def.loop; // [seconds it plays, milliseconds it rests]: every scene starts again by itself while it is on screen
      if (loop && !still) {
        if (s.p < .999) { clearTimeout(s.tm); s.tm = s.l = 0; s.run = false; }
        else if (s.run) { s.l += dt / loop[0]; if (s.l >= 1) { s.l = 0; s.run = false; s.dirty = true; } }
        if (s.p >= .999 && !s.run && !s.tm) s.tm = setTimeout(() => { s.tm = 0; if (s.p >= .999) { s.run = true; s.fresh = true; wake(); } }, loop[1]);
      }
      if (s.p === was && !s.dirty && !s.busy && !s.run) continue;
      x = s.cv.getContext('2d'); x.setTransform(s.d * s.k, 0, 0, s.d * s.k, 0, 0); x.clearRect(0, 0, s.W, s.VH); x.lineCap = x.lineJoin = 'round';
      [K, A, P, G] = s.def.c; seed = 31; s.dirty = false;
      s.busy = s.def.draw(s, s.p, dt); if (s.busy || s.run || s.p !== goal) more = true;
    }
    if (orb && !still) { const r = orb.parentElement.getBoundingClientRect(), q = clamp((vh - r.top) / (vh + r.height)); orb.style.transform = `translate(${(1 - q) * -38}vw, ${mix(-20, 130, q)}%)`; }
    tools.forEach(li => li.classList.toggle('on', still || li.getBoundingClientRect().top < vh * .72));
    if (Face.draw(dt)) more = true;
    if (more) raf = requestAnimationFrame(frame); else last = 0;
  };
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- portrait made of dots that move away from the pointer ---------- */
  const Face = (() => {
    if (!window.PORTRAIT) return { size() {}, draw: () => false }; // the still photo stays
    const cv = document.getElementById('portrait'), D = window.PORTRAIT, bytes = Uint8Array.from(atob(D.dots), c => c.charCodeAt(0)), v = new Uint16Array(bytes.buffer), n = v.length / 3;
    const hx = new Float32Array(n), hy = new Float32Array(n), r = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      hx[i] = v[i * 3] / 10; hy[i] = v[i * 3 + 1] / 10; r[i] = v[i * 3 + 2] / 100;
      px[i] = hx[i]; py[i] = hy[i];
    }
    const sizes = new Map();
    for (let i = 0; i < n; i++) { const w = Math.round(r[i] * 8) / 4; if (!sizes.has(w)) sizes.set(w, []); sizes.get(w).push(i); }
    const skin = new Image(); let ok = false, dirty = true, mx = -9999, my = -9999, d = 1, g;
    skin.onload = () => { ok = dirty = true; rest = null; wake(); };
    skin.onerror = () => { root.classList.remove('js'); cv.remove(); g = null; };
    skin.src = 'assets/silhouette.png';
    const move = e => { const b = cv.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width * D.w; my = (e.clientY - b.top) / b.height * D.h; dirty = true; wake(); };
    if (!still) { cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); for (const t of ['pointerleave', 'pointerup', 'pointercancel']) cv.addEventListener(t, () => { mx = my = -9999; dirty = true; wake(); }); }
    let rest = null;
    const paint = (c, X, Y, b) => {
      c.setTransform(cv.width / D.w, 0, 0, cv.height / D.h, 0, 0);
      if (ok) c.drawImage(skin, 0, 0, D.w, D.h);
      // a round-capped line of no length is a dot; small batches draw much faster than one huge path
      c.strokeStyle = INK; c.lineCap = 'round';
      for (const [w, ids] of sizes) {
        let k = 0; c.lineWidth = w; c.beginPath();
        for (const i of ids) {
          if (b && (X[i] < b[0] - 12 || X[i] > b[2] + 12 || Y[i] < b[1] - 12 || Y[i] > b[3] + 12)) continue;
          c.moveTo(X[i], Y[i]); c.lineTo(X[i] + .01, Y[i]);
          if (++k % 300 === 0) { c.stroke(); c.beginPath(); }
        }
        c.stroke();
      }
    };
    return {
      size() { d = prep(cv, cv.clientWidth, cv.clientHeight); g = cv.getContext('2d'); rest = null; dirty = true; },
      draw(dt) {
        if (!ok || !dirty || !g || scrollY > vh * 1.3) return false;
        const R = 150, h = Math.min(2, dt * 60); let e = 0;
        for (let i = 0; i < n; i++) {
          let ax = (hx[i] - px[i]) * .05, ay = (hy[i] - py[i]) * .05; const dx = px[i] - mx, dy = py[i] - my, q = dx * dx + dy * dy;
          if (q < R * R) { const l = Math.sqrt(q) || 1, f = (1 - l / R) * 1.5; ax += dx / l * f; ay += dy / l * f; }
          vx[i] = (vx[i] + ax * h) * .8; vy[i] = (vy[i] + ay * h) * .8; px[i] += vx[i] * h; py[i] += vy[i] * h;
          e = Math.max(e, Math.abs(vx[i]) + Math.abs(vy[i]), Math.abs(hx[i] - px[i]) * .02);
        }
        if (still) e = 0;
        if (e <= .03 && mx < -9000) { px.set(hx); py.set(hy); vx.fill(0); vy.fill(0); } // land exactly in place
        // only the part that moved is redrawn; the rest comes from a saved picture of the resting dots
        let x0 = D.w, y0 = D.h, x1 = 0, y1 = 0;
        for (let i = 0; i < n; i++) if (Math.abs(px[i] - hx[i]) + Math.abs(py[i] - hy[i]) > .4) {
          x0 = Math.min(x0, hx[i], px[i]); y0 = Math.min(y0, hy[i], py[i]); x1 = Math.max(x1, hx[i], px[i]); y1 = Math.max(y1, hy[i], py[i]);
        }
        const box = [x0 - 16, y0 - 16, x1 + 16, y1 + 16], part = ok && (box[2] - box[0]) * (box[3] - box[1]) < D.w * D.h * .6;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
        if (part) {
          if (!rest) { rest = document.createElement('canvas'); rest.width = cv.width; rest.height = cv.height; paint(rest.getContext('2d'), hx, hy); }
          g.drawImage(rest, 0, 0);
          if (x1 > x0) {
            const k = cv.width / D.w, a = Math.max(0, Math.floor(box[0] * k)), b = Math.max(0, Math.floor(box[1] * k)), w = Math.ceil(box[2] * k) - a, l = Math.ceil(box[3] * k) - b;
            g.save(); g.beginPath(); g.rect(a, b, w, l); g.clip(); g.clearRect(a, b, w, l); paint(g, px, py, box); g.restore();
          }
        } else paint(g, px, py);
        dirty = e > .03 || !ok; return e > .03;
      },
    };
  })();

  // menu links glide; the wheel and touchpad are left alone
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const to = document.querySelector(a.getAttribute('href')); if (!to || still) return;
    e.preventDefault(); to.scrollIntoView({ behavior: 'smooth' }); history.pushState(null, '', a.hash); to.tabIndex = -1; to.focus({ preventScroll: true });
  }));
  // on a computer, email links open Gmail in a new tab; phones keep the normal link, which opens their mail app
  const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (!phone) document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
    const m = new URL(a.href), q = new URLSearchParams({ view: 'cm', fs: '1', to: m.pathname, su: m.searchParams.get('subject') || '', body: m.searchParams.get('body') || '' });
    a.href = 'https://mail.google.com/mail/?' + q; a.target = '_blank'; a.rel = 'noopener';
  });
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const was = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = b.dataset.copy; return; }
    setTimeout(() => { b.textContent = was; }, 2000);
  }));
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', resize);
  document.fonts?.ready.then(resize);
  resize();
})();
