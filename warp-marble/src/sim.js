function buildSim(CANNON, nBalls, course) {
  const V = (x, y, z) => new CANNON.Vec3(x, y, z);
  const G = 26;
  const world = new CANNON.World({ gravity: V(0, -G, 0) });
  world.allowSleep = false;
  world.solver.iterations = 14;
  const mat = new CANNON.Material('m');
  world.addContactMaterial(new CANNON.ContactMaterial(mat, mat, { friction: 0.2, restitution: 0.1 }));

  const R = 0.3, RAIL_Z = 0.19, RH = 0.035;
  const guides = [], hoops = [];
  const statics = [], posts = [], portals = [], outs = [], ins = [], launchers = [], funnels = [], keys = [], bubbles = [];
  // static parts are collected and merged into a few chunk bodies (fast physics); bumpers stay separate
  const pending = [];
  function add(body, rec) { body._kind = rec.kind; body._rec = rec; if (body.type === CANNON.Body.STATIC) pending.push(body); else world.addBody(body); statics.push(Object.assign({ body }, rec)); return body; }
  const colliders = [], cgrid = new Map(), CG = 2;
  function finalizeStatics() {
    for (const b of pending) {
      const k = b._kind, sh = b.shapes[0];
      let c = null;
      if (sh instanceof CANNON.Box && !b._rod && k !== 'rod' && k !== 'guard') c = { type: 'box', c: b.position.clone(), q: b.quaternion.clone(), qi: b.quaternion.inverse(), h: sh.halfExtents.clone(), e: 0.25 };
      else if (sh instanceof CANNON.Cylinder) { const ax = b.quaternion.vmult(V(0, 1, 0)); c = { type: 'cyl', c: b.position.clone(), a: ax, r: sh.radiusTop, hl: sh.height / 2, e: k === 'bumper' ? 0.6 : 0.5, bumper: !!b._bumper, body: b }; }
      if (!c) continue;
      colliders.push(c);
      const ext = c.type === 'box' ? Math.max(c.h.x, c.h.y, c.h.z) + 0.4 : Math.max(c.r, c.hl) + 0.4;
      for (let x = Math.floor((c.c.x - ext) / CG); x <= Math.floor((c.c.x + ext) / CG); x++)
        for (let y = Math.floor((c.c.y - ext) / CG); y <= Math.floor((c.c.y + ext) / CG); y++)
          for (let z = Math.floor((c.c.z - ext) / CG); z <= Math.floor((c.c.z + ext) / CG); z++) { const key = x + ',' + y + ',' + z; if (!cgrid.has(key)) cgrid.set(key, []); cgrid.get(key).push(c); }
    }
    const groups = new Map();
    for (const b of pending) {
      if (b._bumper) { world.addBody(b); continue; }
      const k = Math.floor(b.position.x / 4) + ',' + Math.floor(b.position.y / 4) + ',' + Math.floor(b.position.z / 4);
      if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b);
    }
    for (const list of groups.values()) {
      const chunk = new CANNON.Body({ mass: 0, material: mat });
      for (const b of list) { const sh = b.shapes[0]; sh.material = b.material; sh._rod = !!b._rod; sh._curve = b._curve || 0; sh._acc = b._acc || 1.6; chunk.addShape(sh, b.position.clone(), b.quaternion.clone()); }
      world.addBody(chunk);
    }
  }
  let curveMode = false, accMode = 1.6;
  function rod(a, b, kind, ext) {
    const d = b.vsub(a), L = d.length() + (ext || 0); d.normalize();
    const body = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(V(L / 2, RH, RH)) });
    body.position.copy(a.vadd(b).scale(0.5));
    body.quaternion.setFromVectors(V(1, 0, 0), d);
    body._rod = true; body._curve = curveMode; body._acc = accMode;
    return add(body, { kind: kind || 'rod', len: L });
  }
  // two-rod rail along a polyline (points = rail-top centre line)
  // ---- tracks: the ball rides the centre line of every rail smoothly (no contact rattling) ----
  const tracks = [], tgrid = new Map(), TC = 1.0;
  function addTrack(pts, cap, acc) {
    const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const tr = { pts, S, len: S[S.length - 1], cap: cap || 14, acc: acc || 0, id: tracks.length };
    tracks.push(tr);
    for (let i = 0; i < pts.length - 1; i++) {       // index segments into a coarse grid
      const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.5));
      for (let k = 0; k <= n; k++) { const p = a.vadd(b.vsub(a).scale(k / n)), key = Math.floor(p.x / TC) + ',' + Math.floor(p.y / TC) + ',' + Math.floor(p.z / TC);
        if (!tgrid.has(key)) tgrid.set(key, []); const arr = tgrid.get(key); if (!arr.some(e => e.tr === tr && e.i === i)) arr.push({ tr, i }); }
    }
    return tr;
  }
  function trackAt(tr, s) {
    s = Math.max(0, Math.min(tr.len, s));
    let lo = 0, hi = tr.S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tr.S[m] < s) lo = m; else hi = m; }
    const a = tr.pts[lo], b = tr.pts[hi], L = Math.max(1e-6, tr.S[hi] - tr.S[lo]), f = (s - tr.S[lo]) / L, t = b.vsub(a); t.normalize();
    return { p: a.vadd(b.vsub(a).scale(f)), t };
  }
  function findTrack(q, vel, excl) {
    let best = null;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const arr = tgrid.get((Math.floor(q.x / TC) + dx) + ',' + (Math.floor(q.y / TC) + dy) + ',' + (Math.floor(q.z / TC) + dz)); if (!arr) continue;
      for (const { tr, i } of arr) {
        if (tr === excl) continue;
        const a = tr.pts[i], b = tr.pts[i + 1], ab = b.vsub(a), L2 = ab.lengthSquared(); if (L2 < 1e-9) continue;
        let f = q.vsub(a).dot(ab) / L2; if (f < -0.02 || f > 1.02) continue; f = Math.max(0, Math.min(1, f));
        const c = a.vadd(ab.scale(f)), d = q.distanceTo(c);
        if (d < 0.28 && (!best || d < best.d)) best = { tr, s: tr.S[i] + Math.sqrt(L2) * f, d, t: ab.unit() };
      }
    }
    return best;
  }
  function rail(pts, guard, post, cap) {
    addTrack(pts.map(p => p.vadd(V(0, 0.22, 0))), cap);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], d = q.vsub(p), side = V(-d.z, 0, d.x); side.normalize();
      for (const s of [-1, 1]) {
        const o = side.scale(s * RAIL_Z).vadd(V(0, -RH, 0));
        rod(p.vadd(o), q.vadd(o), 'rod', 0.03);
        if (guard) { const g = side.scale(s * 0.44).vadd(V(0, 0.3, 0)); rod(p.vadd(g), q.vadd(g), 'guard', 0.03); }
      }
    }
    if (post) for (let i = 1; i < pts.length - 1; i += post) posts.push({ x: pts[i].x, z: pts[i].z, y: pts[i].y - 0.08 });
  }
  const line = (a, b, n) => { const out = []; for (let i = 0; i <= n; i++) out.push(a.vadd(b.vsub(a).scale(i / n))); return out; };
  // banked spiral (decreasing angle)
  function helix(cx, cz, HR, th0, turns, y0, drop, poleTop, sgn, cap, bankMax, acc) {
    sgn = sgn || -1; cap = cap || 5.0; bankMax = bankMax || 0.65;
    const N = Math.round(26 * turns * Math.max(1, HR / 1.2)), dth = (turns * 2 * Math.PI) / N;
    const pt = (i, r, dy) => { const th = th0 + sgn * i * dth; return V(cx + r * Math.cos(th), y0 - drop * i / N + dy - RH, cz + r * Math.sin(th)); };
    const bank = (j) => Math.min(bankMax * Math.min(1, j / 4, 0.5 + (N - j) / 8), 0.35 + (bankMax - 0.35) * j / N);
    const P = (j, w) => {
      const bk = bank(j);
      if (w === 0) return pt(j, HR - RAIL_Z * Math.cos(bk), -RAIL_Z * Math.sin(bk));
      if (w === 1) return pt(j, HR + RAIL_Z * Math.cos(bk), RAIL_Z * Math.sin(bk));
      if (w === 2) return pt(j, HR + 0.42, 0.46);
      return pt(j, HR - 0.42, 0.3);
    };
    curveMode = cap; accMode = acc || 1.6;
    for (let i = 0; i < N; i++) for (let w = 0; w < 4; w++) rod(P(i, w), P(i + 1, w), w >= 2 ? 'guard' : 'rod', 0.03);
    { const cps = []; for (let j = 0; j <= N; j++) { const a = P(j, 0), b = P(j, 1), m = a.vadd(b).scale(0.5).vadd(V(0, RH, 0)), bk = bank(j), th = th0 + sgn * j * dth;
        const rad = V(Math.cos(th), 0, Math.sin(th)); cps.push(m.vadd(V(0, 0.22 * Math.cos(bk), 0)).vsub(rad.scale(0.22 * Math.sin(bk)))); }
      addTrack(cps, cap, acc || 1.6); }
    curveMode = false;
    if (poleTop !== undefined) posts.push({ x: cx, z: cz, y: poleTop, pole: true });
    const th1 = th0 + sgn * turns * 2 * Math.PI;
    return { exit: V(cx + HR * Math.cos(th1), y0 - drop, cz + HR * Math.sin(th1)), dir: V(-sgn * Math.sin(th1), 0, sgn * Math.cos(th1)) };
  }
  // warp holes
  function portalOut(p, v, vmax) { portals.push({ kind: 'out', x: p.x, y: p.y, z: p.z, n: v.unit() }); outs.push({ p, v, vmax: vmax || 9 }); return outs.length - 1; }
  function portalIn(p, to, n, r) { portals.push({ kind: 'in', x: p.x, y: p.y, z: p.z, n: n.unit(), rnd: Array.isArray(to) }); ins.push({ p, to, r: r || 0.5 }); }
  // magic launchers: mushrooms (land on top), crystals & cannons (enter a sphere); they toss the ball to the next target
  function launcher(kind, p, targets, T, mode) { const L = { kind, p, targets, T: T || [], k: 0, hit: 9, mode: mode || 'alt' }; launchers.push(L); return L; }
  // magic guided track: the ball is carried along fn(u) (loops, corkscrews), then released along the tangent
  function guide(fn, dur, down, speed, exitDir, opts) {
    opts = opts || {};
    const N = 600, pts = [], S = [0];
    for (let i = 0; i <= N; i++) pts.push(fn(i / N));
    for (let i = 1; i <= N; i++) S.push(S[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const t0 = pts[3].vsub(pts[0]); t0.normalize();
    const g = { fn, dur, down, speed, start: fn(0), end: fn(1), pts, S, len: S[N], t0, exitDir, any: !!opts.any, vis: opts.vis || null, constV: opts.constV || 0, act: 9 };
    guides.push(g); return g;
  }
  function guideAt(g, s) {   // position + unit tangent at arc length s
    let lo = 0, hi = g.S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g.S[m] < s) lo = m; else hi = m; }
    const f = (s - g.S[lo]) / Math.max(1e-6, g.S[hi] - g.S[lo]), a = g.pts[lo], b = g.pts[hi];
    const t = b.vsub(a); t.normalize();
    return { p: a.vadd(b.vsub(a).scale(f)), t };
  }
  // vortex funnel
  function funnel(cx, cy, cz, R0, hole) {
    const prof = (r) => r <= R0 ? cy - 0.2 * (R0 / r - 1) : cy + 0.55 * ((r - R0) / 0.35) ** 2;
    const radii = []; for (let i = 0; i <= 14; i++) radii.push(hole + (R0 - hole) * Math.pow(i / 14, 0.8));
    radii.push(R0 + 0.12, R0 + 0.24, R0 + 0.35);
    const SEG = 48, verts = [], idx = [];
    for (const r of radii) for (let k = 0; k < SEG; k++) { const a = k / SEG * 2 * Math.PI; verts.push(cx + r * Math.cos(a), prof(r), cz + r * Math.sin(a)); }
    for (let i = 0; i < radii.length - 1; i++) for (let k = 0; k < SEG; k++) {
      const a = i * SEG + k, b = i * SEG + (k + 1) % SEG, c = (i + 1) * SEG + k, d = (i + 1) * SEG + (k + 1) % SEG;
      idx.push(a, c, b, b, c, d);
    }
    world.addBody(new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Trimesh(verts, idx) }));
    funnels.push({ verts, idx, cx, cy, cz, R0, hole, prof });
  }

  let P0, TOWER = 12, ringInfo = null; const starIsl = {};
  const towers = [];
  const top = (m) => m.vadd(V(0, 0.55, 0));
  // ---- helpers shared by the new courses ----
  let planeZ = null, wallBoard = false;
  const rockers = [], wheels = [];
  function box(hx, hy, hz, x, y, z, kind, rotZ) {
    const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(V(hx, hy, hz)) });
    b.position.set(x, y, z); if (rotZ) b.quaternion.setFromAxisAngle(V(0, 0, 1), rotZ);
    add(b, { kind, h: [hx, hy, hz] }); return b;
  }
  const pegMat = new CANNON.Material('peg');
  world.addContactMaterial(new CANNON.ContactMaterial(mat, pegMat, { friction: 0.05, restitution: 0.5 }));
  // see-saw switch on the wall: tips toward one side for each ball, alternating per ball's history
  function flipflop2D(x, y) {
    const rk = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionResponse: false });
    rk.addShape(new CANNON.Box(V(0.85, 0.04, 0.3)));
    rk.addShape(new CANNON.Box(V(0.03, 0.22, 0.3)), V(0, 0.26, 0));
    rk.position.set(x, y, 0); rk.quaternion.setFromAxisAngle(V(0, 0, 1), 0.3);
    rk.collisionFilterGroup = 4; rk.collisionFilterMask = 0; world.addBody(rk);
    rk._px = x; rk._py = y; rk._ang = 0.3; rk._target = 0.3;
    rockers.push(rk);
  }
  // turning water wheel with paddles (driven by magic)
  function wheel(x, y, R, n, w) {
    const wb = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, material: mat });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = new CANNON.Quaternion(); q.setFromAxisAngle(V(0, 0, 1), a);
      wb.addShape(new CANNON.Box(V(R * 0.42, 0.05, 0.3)), V(Math.cos(a) * R * 0.58, Math.sin(a) * R * 0.58, 0), q); }
    wb.addShape(new CANNON.Cylinder(0.35, 0.35, 0.6, 12), V(0, 0, 0), (() => { const q = new CANNON.Quaternion(); q.setFromAxisAngle(V(1, 0, 0), Math.PI / 2); return q; })());
    wb.position.set(x, y, 0); wb.angularVelocity.set(0, 0, w); world.addBody(wb); wheels.push(wb);
  }
  // keys rail along x: n coloured keys that ring as the ball passes
  function keyRail(p, q, n, base, notes) {
    rail(line(p, q, Math.max(2, Math.round(Math.abs(q.x - p.x) / 0.9))), true, 3);
    const rot = Math.atan2(q.y - p.y, q.x - p.x), L = q.x - p.x;
    for (let i = 0; i < n; i++) {
      const a = p.x + L * (i + 0.12) / n, b = p.x + L * (i + 0.88) / n, x0 = Math.min(a, b), x1 = Math.max(a, b);
      keys.push({ x0, x1, y: p.y + (q.y - p.y) * (((x0 + x1) / 2) - p.x) / L, z: p.z, i: keys.length, note: notes ? notes[i] : base + i, rot });
    }
  }
  // a catcher sitting at the end of a rail (ball rolls straight into it)
  const catcherAt = (p, targets, mode, T) => { const L = launcher('catch', V(p.x, p.y + 0.25, p.z), targets, T, mode); L.r = 0.95; return L; };
  const tower = (x, z, y1, r, kind) => towers.push({ x, z, y1, r, kind });
  // a magic ride: catches a ball anywhere near its start, carries it, and hands it to a catcher at the end
  function ride(fn, exitDir, vis, targets, mode, constV) {
    const g = guide(fn, 1.5, vis.down || ((p) => V(0, -1, 0)), 4.5, exitDir, { any: true, vis, constV });
    const e = g.end.vadd(exitDir.scale(0.75));
    const C = launcher('catch', e, targets || [], [], mode || 'alt'); C.r = 0.9; C.hidden = true;
    return { g, start: g.start, C };
  }

  if (course === 'candy') {
    // ========== お菓子の国 ==========
    tower(0, 0, 10.4, 1.9, 'cake');
    P0 = portalOut(V(-1.2, 11.2, 3.0), V(3.5, 0, 0), 6.5);
    rail(line(V(-1.05, 10.95, 3.0), V(0, 10.9, 3.0), 2));
    helix(0, 0, 3.0, Math.PI / 2, 1.5, 10.9, 4.0, undefined, -1, 6.6, 0.8);     // exits (0, 6.9, -3) heading -x
    keyRail(V(0, 6.9, -3.0), V(-6.2, 5.6, -3.0), 8, 0);
    const C1 = catcherAt(V(-6.55, 5.55, -3.0), [], 'alt');
    const G1 = V(-9.0, 3.0, 1.5), G2 = V(-4.5, 4.2, 6.5), G3 = V(1.5, 3.4, 8.0), X = V(6.5, 6.6, 5.0);
    C1.targets.push(top(G1));
    const LG1 = launcher('mush', G1, [top(G2)], [0.9]);
    const LG2 = launcher('mush', G2, [top(G3)], [0.9], 'rnd');
    launcher('mush', G3, [X], [0.9]);
    // a) soda bubble → loop → home
    const B1 = { x: 10.0, z: 0.5, y0: 0.4, y1: 10.0, out: V(0, 2, -3) }; bubbles.push(B1);
    rail(line(V(10.0, 9.85, -0.3), V(10.0, 9.65, -2.3), 2), true);
    { const z0 = -2.5, y0 = 9.87, RL = 1.4;
      guide(u => { const f = 2 * Math.PI * u, sm = u * u * (3 - 2 * u); return V(10.0 - 0.7 * sm, y0 + RL * (1 - Math.cos(f)), z0 - RL * Math.sin(f) - 0.9 * u); }, 1.5,
        (p) => { const c = V(p.x, y0 + RL, p.z); const d = p.vsub(c); d.normalize(); return d; }, 4.5); }
    rail(line(V(9.3, 9.65, -3.4), V(9.3, 9.2, -6.4), 3), true);
    const C2 = catcherAt(V(9.3, 9.15, -6.8), [], 'alt');
    // b) gummy hops along the back → donut funnel
    const G4 = V(5.5, 3.2, -8.5), G5 = V(0.0, 4.2, -9.5);
    const DF = { x: -7.0, y: 3.2, z: -7.0 };
    funnel(DF.x, DF.y, DF.z, 1.7, 0.62);
    const dIn = V(DF.x + 0.2, DF.y + 0.4, DF.z + 1.2);
    launcher('mush', G4, [top(G5)], [0.9]);
    const LG5 = launcher('mush', G5, [dIn], [1.0], 'rnd');
    // c) cotton-candy cannon → donut
    const CAN = V(-3.0, 3.6, 10.2);
    launcher('cannon', CAN, [dIn], [1.9]);
    launcher('crystal', X, [V(B1.x, 1.1, B1.z), top(G4), CAN], [0.9, 1.0, 1.1]);
    const HOME = V(8.0, 11.5, -10.5);
    C2.targets.push(HOME, top(G5));
    LG5.targets.push(HOME); LG5.T.push(1.2);
    LG2.targets.push(X); LG2.T.push(1.0);
    portalIn(HOME, P0, V(1, 0.5, -1));
    portalIn(V(DF.x, 2.0, DF.z), P0, V(0, 1, 0), 0.85);
    // donut ferris wheel (vertical, x-y plane at z=4.5)
    { const cx = -11.0, cy = 5.0, cz = 4.5, R = 2.5;
      const FW = ride(u => { const a = -Math.PI / 2 - u * Math.PI; return V(cx + R * Math.cos(a), cy + R * Math.sin(a), cz); }, V(1, 0, 0),
        { type: 'wheel', c: V(cx, cy, cz), R, axis: 'z' }, [], 'alt', 3.2);
      LG1.targets.push(FW.start); LG1.T.push(0.9); LG1.mode = 'alt';
      // licorice zipline down to the front
      const ZA = V(-9.4, 8.6, 6.0), ZB = V(1.0, 5.2, 11.0);
      const ZIP = ride(u => ZA.vadd(ZB.vsub(ZA).scale(u)), (() => { const d = ZB.vsub(ZA); d.y = 0; d.normalize(); return d; })(),
        { type: 'zip', a: ZA, b: ZB, down: () => V(0, 1, 0) }, [top(G3), X], 'alt', 6.5);
      FW.C.targets.push(ZIP.start); FW.C.T.push(0.8); }
    posts.push({ x: DF.x + 2.0, z: DF.z, y: DF.y + 0.5 }, { x: DF.x - 2.0, z: DF.z, y: DF.y + 0.5 }, { x: DF.x, z: DF.z + 2.0, y: DF.y + 0.5 });
    TOWER = 10.4;
  } else if (course === 'sea') {
    // ========== 深海 ==========
    tower(7.0, -6.0, 12.6, 1.0, 'coral'); tower(-8.0, -7.0, 11.6, 0.8, 'coral');
    P0 = portalOut(V(5.8, 12.3, -3.8), V(3.5, 0, 0), 6.5);
    rail(line(V(5.95, 12.05, -3.8), V(7.0, 12.0, -3.8), 2));
    helix(7.0, -6.0, 2.2, Math.PI / 2, 2, 12.0, 6.0, undefined, -1, 6.0, 0.8);    // exits (7, 6, -3.8) heading +x
    rail(line(V(7.0, 6.0, -3.8), V(11.2, 5.3, -3.8), 4), true, 2);
    const J0 = catcherAt(V(11.6, 5.25, -3.8), [], 'alt');
    const J1 = V(10.5, 3.4, 3.0), J2 = V(5.0, 4.6, 8.4), X = V(-1.0, 6.4, 9.6);
    J0.targets.push(top(J1));
    launcher('mush', J1, [top(J2)], [0.9]);
    launcher('mush', J2, [X], [0.9]);
    const WP = { x: 0, y: 3.2, z: 0 };
    funnel(WP.x, WP.y, WP.z, 2.4, 0.62);
    const wIn = V(WP.x + 0.2, WP.y + 0.35, WP.z + 1.9), wIn2 = V(WP.x - 1.9, WP.y + 0.35, WP.z + 0.2);
    // a) bubble → corkscrew → whirlpool
    const B1 = { x: -6.5, z: 6.5, y0: 0.4, y1: 12.5, out: V(0, 2, -3) }; bubbles.push(B1);
    rail(line(V(-6.5, 12.35, 5.7), V(-6.5, 12.1, 3.6), 2), true);
    { const z0 = 3.4, yc = 12.12 - 0.9, L = 5.6, n = 2, rc = 0.9, dr = 1.0;
      const P = (u) => V(-6.5 + rc * Math.sin(2 * Math.PI * n * u), yc - dr * u + rc * Math.cos(2 * Math.PI * n * u), z0 - L * u);
      guide(P, 1.6, (p) => { const u = (z0 - p.z) / L, a = V(-6.5, yc - dr * u, p.z); const d = a.vsub(p); d.normalize(); return d; }, 4.5, V(0, 0, -1)); }
    rail(line(V(-6.5, 10.9, -2.3), V(-6.5, 10.6, -3.6), 2), true);
    const J5 = catcherAt(V(-6.5, 10.55, -4.0), [wIn2], 'alt', [1.2]);
    // b) jelly hops on the left → whirlpool
    const J3 = V(-9.5, 3.0, 1.0), J4 = V(-10.5, 4.2, -4.5);
    launcher('mush', J3, [top(J4)], [0.95]);
    const LJ4 = launcher('mush', J4, [wIn2], [1.1], 'rnd');
    // c) floating ring → coral B spiral → whirlpool
    const R1 = V(-3.0, 11.5, 4.0);
    const P1 = portalOut(V(-9.1, 11.3, -4.8), V(3.5, 0, 0));
    portalIn(R1, P1, V(-1, 1, -1));
    rail(line(V(-8.95, 11.05, -4.8), V(-8.0, 11.0, -4.8), 2));
    const hb = helix(-8.0, -7.0, 2.2, Math.PI / 2, 1.25, 11.0, 4.2, undefined, -1, 5.8, 0.8);  // exits (-5.8, 6.8, -7) heading -z
    rail(line(hb.exit, hb.exit.vadd(hb.dir.scale(2.2)).vadd(V(0, -0.3, 0)), 2), true);
    const J6 = catcherAt(hb.exit.vadd(hb.dir.scale(2.6)).vadd(V(0, -0.35, 0)), [wIn, top(J1)], 'rnd');
    launcher('crystal', X, [V(B1.x, 1.1, B1.z), top(J3), R1], [0.9, 1.0, 0.9], 'rnd');
    LJ4.targets.push(wIn); LJ4.T.push(1.2);
    const P2 = portalOut(V(12.5, 7.5, 5.5), V(0, 0, 0.01));
    portalIn(V(WP.x, 2.0, WP.z), [P0, P2], V(0, 1, 0), 0.85);
    launcher('catch', V(12.5, 5.6, 5.5), [top(J2), X], [1.0, 1.1], 'rnd');
    // octopus arm swing (pivot high above, swings the ball up)
    { const pv = V(2.5, 9.6, -10.6), R = 3.6;
      const SW = ride(u => { const a = -Math.PI / 2 + u * 2.0; return V(pv.x + R * Math.cos(a), pv.y + R * Math.sin(a), pv.z); }, V(0, 0.55, 0.85).unit(),
        { type: 'arm', pivot: pv, R }, [], 'alt', 4.2);
      J5.targets.push(SW.start); J5.T.push(1.2);
      // current tube: a glass tube that snakes along the back to the whirlpool
      const TA = V(3.2, 9.8, -7.6);
      const TUBE = ride(u => V(3.2 - 7.2 * u + 0.8 * Math.sin(u * Math.PI * 2), 9.8 - 3.8 * u + 0.5 * Math.sin(u * Math.PI * 3), -7.6 - 3.9 * u), V(0.15, 0, 1).unit(),
        { type: 'tube' }, [wIn2], 'alt', 6.0);
      SW.C.targets.push(TUBE.start); SW.C.T.push(1.0); }
    posts.push({ x: 2.7, z: 0, y: WP.y + 0.5 }, { x: -2.7, z: 0, y: WP.y + 0.5 }, { x: 0, z: 2.7, y: WP.y + 0.5 }, { x: 0, z: -2.7, y: WP.y + 0.5 });
    TOWER = 12.6;
  } else if (course === 'neon') {
    // ========== ネオン都市 ==========
    tower(-11.5, -7.0, 15.4, 1.2, 'sky'); tower(-8.0, 6.0, 12.5, 1.1, 'sky');
    P0 = portalOut(V(-11.4, 15.6, -7.0), V(3.5, 0, 0), 6.5);
    { const pts = [V(-11.2, 15.35, -7.0), V(-10.2, 15.2, -7.0)];
      for (let i = 1; i <= 10; i++) { const u = i / 10; pts.push(V(-10.2 + 8.0 * u, 15.2 - 6.4 * (u * u * (3 - 2 * u)), -7.0)); }
      pts.push(V(-1.2, 8.75, -7.0), V(-0.4, 8.7, -7.0));
      rail(pts, true);
      posts.push({ x: -9.0, z: -7, y: 14.9 }, { x: -5.5, z: -7, y: 11.9 }, { x: -1.5, z: -7, y: 8.65 }); }
    { const x0 = -0.2, y0 = 8.92, RL = 1.6;
      guide(u => { const f = 2 * Math.PI * u, sm = u * u * (3 - 2 * u); return V(x0 + RL * Math.sin(f) + 1.0 * u, y0 + RL * (1 - Math.cos(f)), -7.0 + 0.7 * sm); }, 1.5,
        (p) => { const c = V(p.x, y0 + RL, p.z); const d = p.vsub(c); d.normalize(); return d; }, 4.5); }
    rail(line(V(0.8, 8.7, -6.3), V(2.8, 8.5, -6.3), 2), true);
    { const x0 = 3.0, yc = 8.72 - 0.9, zc = -6.3, L = 5.4, n = 2, rc = 0.9, dr = 0.8;
      const P = (u) => V(x0 + L * u, yc - dr * u + rc * Math.cos(2 * Math.PI * n * u), zc + rc * Math.sin(2 * Math.PI * n * u));
      guide(P, 1.6, (p) => { const u = (p.x - x0) / L, a = V(p.x, yc - dr * u, zc); const d = a.vsub(p); d.normalize(); return d; }, 4.5, V(1, 0, 0)); }
    keyRail(V(8.6, 7.7, -6.3), V(11.6, 7.3, -6.3), 6, 2);
    const C1 = catcherAt(V(12.0, 7.25, -6.3), [], 'alt');
    const N1 = V(11.0, 3.6, 1.0), N2 = V(7.0, 4.8, 7.5), X = V(0.0, 7.0, 9.6);
    C1.targets.push(top(N1));
    launcher('mush', N1, [top(N2)], [0.9]);
    const LN2 = launcher('mush', N2, [X], [0.9]);
    // a) hologram ring → tower B spiral → home
    const R1 = V(-3.5, 12.0, 8.5);
    const P1 = portalOut(V(-9.2, 12.4, 8.2), V(3.5, 0, 0));
    portalIn(R1, P1, V(-1, 0.5, 0));
    rail(line(V(-9.05, 12.15, 8.2), V(-8.0, 12.1, 8.2), 2));
    const hb = helix(-8.0, 6.0, 2.2, Math.PI / 2, 2, 12.1, 5.6, undefined, -1, 6.0, 0.8);
    rail(line(hb.exit, V(-4.0, 6.2, 8.2), 3), true);
    const C3 = catcherAt(V(-3.6, 6.15, 8.2), [], 'rnd');
    // b) railgun → far home ring
    const RG = V(-5.0, 3.6, 11.0), HOME = V(9.0, 12.5, -11.0);
    launcher('cannon', RG, [HOME], [1.9]);
    // c) neon pads on the left → home
    const N3 = V(-4.0, 3.4, 2.5), N4 = V(-10.0, 4.6, -1.5);
    launcher('mush', N3, [top(N4)], [0.95]);
    const LN4 = launcher('mush', N4, [HOME], [1.4], 'rnd');
    launcher('crystal', X, [R1, RG, top(N3)], [0.9, 0.9, 0.95]);
    C3.targets.push(HOME, top(N1), RG);
    LN4.targets.push(top(N2)); LN4.T.push(1.3);
    LN2.targets.push(top(N3)); LN2.T.push(1.1);
    portalIn(HOME, P0, V(1, 0, -1));
    // maglev lift: a glowing platform carries the ball straight up
    { const LX = 3.0, LZ = 0.5;
      const LIFT = ride(u => V(LX, 1.4 + 10.6 * u, LZ), V(-1, 0, 0), { type: 'lift', x: LX, z: LZ, y0: 1.1, y1: 12.0 }, [R1, HOME], 'alt', 5.0);
      const LN3 = launchers.find(L => L.p.x === N3.x && L.p.z === N3.z);
      LN3.targets.push(LIFT.start); LN3.T.push(0.9);
      // spinning disc: rides 1.25 turns around a turntable and gets flung
      const DC = V(6.2, 5.0, -1.6), DR = 1.5;
      const DISC = ride(u => { const a = Math.PI + u * Math.PI * 2.5; return V(DC.x + DR * Math.cos(a), DC.y + 0.3, DC.z + DR * Math.sin(a)); }, V(0, 0, -1),
        { type: 'disc', c: DC, R: DR }, [top(N1), top(N2)], 'alt', 6.0);
      C3.targets.push(DISC.start); }
  } else if (course === 'wall') {
    // ========== 壁のからくり（玉は壁に沿って2Dで動く） ==========
    planeZ = 0;
    const plank = (a, b, kind) => {
      const d = b.vsub(a), L = d.length(), ang = Math.atan2(d.y, d.x);
      const c = a.vadd(b).scale(0.5), sg = Math.cos(ang) < 0 ? -1 : 1, nx = -Math.sin(ang) * sg, ny = Math.cos(ang) * sg;
      const bd = box(L / 2 + 0.05, 0.06, 0.3, c.x - nx * 0.06, c.y - ny * 0.06, 0, kind || 'plank', ang);
      bd._rod = true; bd._curve = false;
      addTrack([a.vadd(V(nx * 0.3, ny * 0.3, 0)), b.vadd(V(nx * 0.3, ny * 0.3, 0))]);
    };
    const stop = (x, y) => box(0.05, 0.45, 0.3, x, y, 0, 'wood');
    // upper zigzag: three long planks (with a bell row and bumpers) before the original start
    P0 = portalOut(V(-8.7, 26.85, 0), V(3.5, 0, 0), 6.5);
    plank(V(-8.5, 26.6, 0), V(8.0, 25.4, 0)); box(0.06, 0.6, 0.3, 9.05, 25.9, 0, 'wood');
    plank(V(8.9, 24.4, 0), V(-8.0, 23.2, 0)); box(0.06, 0.6, 0.3, -9.05, 23.7, 0, 'wood');
    { const rot = Math.atan2(-1.2, 16.9);
      for (let i = 0; i < 8; i++) { const x0 = -7.6 + i * 2.05, x1 = x0 + 1.8, yy = 22.2 + (21.0 - 22.2) * ((x0 + x1) / 2 + 8.5) / 16.9;
        keys.push({ x0, x1, y: yy, z: 0, i: keys.length, note: 7 + i, rot }); } }
    plank(V(-8.9, 22.2, 0), V(8.0, 21.0, 0)); box(0.06, 0.6, 0.3, 9.05, 21.5, 0, 'wood');
    for (const [x, y] of [[-4.0, 20.3], [1.5, 19.9], [6.0, 20.3]]) { const b = new CANNON.Body({ mass: 0, material: pegMat, shape: new CANNON.Cylinder(0.38, 0.38, 0.6, 20) });
      b.position.set(x, y, 0); b.quaternion.setFromAxisAngle(V(1, 0, 0), Math.PI / 2); b._bumper = true; add(b, { kind: 'bumper', len: 0.6, r: 0.38 }); }
    plank(V(8.9, 18.6, 0), V(-7.9, 17.65, 0)); box(0.06, 0.6, 0.3, -9.05, 17.6, 0, 'wood');
    box(0.06, 4.6, 0.3, 9.05, 21.0, 0, 'wood');
    plank(V(-8.5, 16.6, 0), V(6.6, 15.4, 0));
    stop(7.85, 15.55);
    flipflop2D(7.5, 14.25);
    // left: xylophone plank → peg field
    plank(V(6.8, 13.6, 0), V(-6.0, 12.2, 0));
    { const rot = Math.atan2(-1.4, -12.8);
      for (let i = 0; i < 8; i++) { const a = 6.2 - i * 1.5, x1 = a, x0 = a - 1.3, yy = 13.6 + (12.2 - 13.6) * (6.8 - (x0 + x1) / 2) / 12.8;
        keys.push({ x0, x1, y: yy, z: 0, i: keys.length, note: i, rot }); } }
    stop(-6.95, 12.5);
    box(0.06, 3.2, 0.3, -8.95, 9.4, 0, 'wood');           // left side board
    box(0.06, 2.0, 0.3, -0.85, 9.0, 0, 'wood');           // divider
    for (const [y, xs] of [[11.0, [-7.9, -6.1, -4.3, -2.5]], [10.2, [-7.0, -5.2, -3.4, -1.6]], [9.4, [-7.9, -6.1, -4.3, -2.5]], [8.6, [-7.0, -5.2, -3.4, -1.6]], [7.8, [-7.9, -6.1, -4.3, -2.5]]])
      for (const x of xs) {
        if ((y === 10.2 && x === -5.2) || (y === 8.6 && x === -3.4)) { const b = new CANNON.Body({ mass: 0, material: pegMat, shape: new CANNON.Cylinder(0.38, 0.38, 0.6, 20) });
          b.position.set(x, y, 0); b.quaternion.setFromAxisAngle(V(1, 0, 0), Math.PI / 2); b._bumper = true; add(b, { kind: 'bumper', len: 0.6, r: 0.38 }); continue; }
        const b = new CANNON.Body({ mass: 0, material: pegMat, shape: new CANNON.Cylinder(0.12, 0.12, 0.6, 12) });
        b.position.set(x, y, 0); b.quaternion.setFromAxisAngle(V(1, 0, 0), Math.PI / 2); add(b, { kind: 'peg', len: 0.6, r: 0.12 }); }
    // right: plank → water wheel
    plank(V(8.9, 12.0, 0), V(6.6, 11.6, 0));
    box(0.06, 1.7, 0.3, 9.1, 13.4, 0, 'wood');
    wheel(5.3, 9.4, 1.8, 6, -1.1);
    // V-shaped funnel to the centre
    plank(V(-8.9, 6.6, 0), V(-0.6, 5.0, 0));
    plank(V(8.9, 6.6, 0), V(0.6, 5.0, 0));
    box(0.06, 0.8, 0.3, 9.0, 7.2, 0, 'wood');
    // bottom: plank → loop-the-loop → home
    plank(V(-1.2, 4.0, 0), V(5.3, 3.0, 0));
    stop(-1.35, 4.3);
    { const x0 = 5.5, y0 = 3.22, RL = 1.2;
      guide(u => { const f = 2 * Math.PI * u; return V(x0 + RL * Math.sin(f) + 1.2 * u, y0 + RL * (1 - Math.cos(f)), 0); }, 1.4,
        (p) => { const c = V(p.x, y0 + RL, 0); const d = p.vsub(c); d.normalize(); return d; }, 4.5, V(1, 0, 0)); }
    plank(V(6.75, 3.0, 0), V(8.3, 2.8, 0));
    portalIn(V(8.75, 3.05, 0), P0, V(1, 0, 0), 0.6);
    wallBoard = true;
    TOWER = 17;
  } else {
  // ================= COURSE =================
  // 0) crown of the star tower: start portal → big spiral around the tower
  TOWER = 13.6;
  tower(0, 0, 13.6, 0.9, 'star');
  P0 = portalOut(V(-1.1, 12.7, 2.6), V(3.5, 0, 0), 6.5);
  rail(line(V(-0.95, 12.45, 2.6), V(0, 12.4, 2.6), 2));
  const h1 = helix(0, 0, 2.6, Math.PI / 2, 2, 12.4, 5.0, undefined, -1, 7.0, 0.8);           // exits at (0, 7.4, 2.6) heading +x

  // 1) glockenspiel rail: 8 glowing keys, each rings as the ball passes
  const XS = 0.0, XE = 6.0, YS = 7.4, YE = 6.3, KZ = 2.6;
  rail(line(V(XS, YS, KZ), V(XE, YE, KZ), 8), true, 2, 6.2);
  for (let i = 0; i < 8; i++) { const x0 = 0.4 + i * 0.7; keys.push({ x0, x1: x0 + 0.62, y: YS + (YE - YS) * (x0 + 0.31 - XS) / (XE - XS), z: KZ, i, note: i, rot: Math.atan2(-1.1, 6) }); }

  // 2) mushroom hops around the island → twin-path crystal
  const M1 = V(7.85, 3.6, 2.6), M2 = V(4.9, 4.6, -4.9), X = V(-1.6, 6.6, -6.2), M3 = V(-6.6, 3.1, -2.6);
  const BUB = { x: -6.6, z: 1.6, y0: 0.4, y1: 9.0, out: V(0, 2, 3) };
  bubbles.push(BUB);
  const WR = V(-4.6, 10.2, -7.4);                                      // floating warp ring (sky path)
  const P1 = portalOut(V(9.8, 9.3, -3.3), V(0, 0, -3.5));
  portalIn(WR, P1, V(-3, 1, -1.2));
  const top = (m) => m.vadd(V(0, 0.55, 0));
  const L_M1 = launcher('mush', M1, [top(M2)], [0.9], 'rnd');
  launcher('mush', M2, [X], [0.95]);
  launcher('crystal', X, [top(M3), WR], [0.9, 0.85]);                  // alternates: left hop ↔ sky warp
  const L_M3 = launcher('mush', M3, [V(BUB.x, 1.1, BUB.z)], [0.8], 'rnd');

  // 3a) bubble column → rail → cannon over the tower
  rail(line(V(BUB.x, 8.85, BUB.z + 0.8), V(BUB.x, 8.3, 4.6), 4), true);
  posts.push({ x: BUB.x, z: 3.6, y: 8.5 });
  const CAN = V(BUB.x, 8.5, 5.2);
  const F = { x: 6.4, y: 3.9, z: -1.2 };
  const L_CAN = launcher('cannon', CAN, [V(F.x - 0.2, F.y + 0.35, F.z + 1.15)], [2.1]);

  // 3b) sky path: P1 → small spiral → rail into the funnel side
  rail(line(V(9.8, 9.05, -3.5), V(9.8, 9.0, -5.2), 2));
  const h3 = helix(8.2, -5.2, 1.6, 0, 1.5, 9.0, 4.2, 9.6);           // exits at (6.6, 4.8, -5.2) heading +z
  rail(line(h3.exit, V(7.0, 4.75, -2.45), 4), true);

  // 4) vortex funnel (both paths meet) → home warp under the hole
  funnel(F.x, F.y, F.z, 1.6, 0.62);
  posts.push({ x: F.x + 1.9, z: F.z, y: F.y + 0.5 }, { x: F.x - 1.9, z: F.z, y: F.y + 0.5 }, { x: F.x, z: F.z + 1.9, y: F.y + 0.5 });
  const P2 = portalOut(V(12.0, 10.0, 0.4), V(0, 0, 3.5));
  portalIn(V(F.x, 2.75, F.z), [P2, P0], V(0, 1, 0), 0.85);

  // ================= OUTER RING =================
  // 5) loop-the-loop
  rail(line(V(12.0, 9.75, 0.6), V(12.0, 9.55, 2.8), 2));
  posts.push({ x: 12.0, z: 1.7, y: 9.6 });
  { const x0 = 12.0, y0 = 9.77, z0 = 3.0, RL = 1.5;
    guide(u => { const f = 2 * Math.PI * u, sm = u * u * (3 - 2 * u); return V(x0 + 0.7 * sm, y0 + RL * (1 - Math.cos(f)), z0 + RL * Math.sin(f) + 0.9 * u); }, 1.5,
      (p) => { const c = V(p.x, y0 + RL, p.z); const d = p.vsub(c); d.normalize(); return d; }, 4.5);
    posts.push({ x: 12.35, z: 3.4, y: y0 - 0.3 }); }
  rail(line(V(12.7, 9.55, 4.0), V(12.7, 9.45, 5.0), 2), true);
  helix(10.7, 5.0, 2.0, 0, 0.25, 9.45, 0.5, undefined, 1, 6.2, 0.8);              // turn → heading -x at z=7
  // 6) second glockenspiel (descending scale)
  rail(line(V(10.7, 8.95, 7.0), V(2.0, 7.6, 7.0), 10), true, 2, 6.2);
  for (let i = 0; i < 8; i++) { const x1 = 10.2 - i * 0.85, x0 = x1 - 0.75; keys.push({ x0, x1, y: 8.95 + (7.6 - 8.95) * (10.7 - (x0 + x1) / 2) / 8.7, z: 7.0, i: 8 + i, note: 7 - i - 8, rot: Math.atan2(1.35, 8.7) }); }
  // 7) mushroom parade around the front and left
  const M4 = V(0.0, 4.6, 7.0), M5 = V(-4.6, 5.4, 8.4), M6 = V(-9.4, 4.2, 6.2), M7 = V(-11.4, 5.6, 1.2), X2 = V(-11.0, 8.0, -3.8);
  launcher('mush', M4, [top(M5)], [0.9]);
  launcher('mush', M5, [top(M6)], [0.9]);
  const L_M6 = launcher('mush', M6, [top(M7)], [0.85], 'rnd');
  launcher('mush', M7, [X2], [0.8]);
  // 8) three-way crystal
  const W3 = V(-8.2, 12.6, -1.0), B2 = { x: -9.6, z: -7.6, y0: 0.4, y1: 10.5, out: V(0, 2, -3) };
  bubbles.push(B2);
  const P4 = portalOut(V(12.6, 8.4, -3.2), V(0, 0, 0.01));
  const M8 = V(-4.6, 3.4, -10.6), M9 = V(0.2, 4.4, -12.4), M10 = V(4.6, 3.6, -12.4);
  launcher('crystal', X2, [W3, V(B2.x, 1.1, B2.z), top(M8)], [0.9, 0.85, 0.95]);
  // 8a) sky ring → moon tower spiral
  // 8a) sky ring → the big steep slider (feel the speed!)
  const P3 = portalOut(V(12.5, 14.8, -11.0), V(-3.5, 0, 0));
  portalIn(W3, P3, V(1, 1, -1));
  { const pts = [V(12.3, 14.55, -11.0), V(11.2, 14.4, -11.0)];
    for (let i = 1; i <= 10; i++) { const u = i / 10; pts.push(V(11.2 - 6.4 * u, 14.4 - 5.2 * (u * u * (3 - 2 * u)), -11.0)); }
    pts.push(V(3.8, 9.12, -11.0), V(2.6, 9.05, -11.0));
    rail(pts, true);
    posts.push({ x: 11.6, z: -11, y: 14.35 }, { x: 8.0, z: -11, y: 11.6 }, { x: 4.5, z: -11, y: 9.1 }); }
  portalIn(V(2.15, 9.27, -11.0), [P0, P4], V(-1, 0, 0));
  
  // 8b) bubble 2 → turn → corkscrew → home
  rail(line(V(B2.x, 10.35, -8.4), V(B2.x, 10.15, -9.6), 2), true);
  helix(-8.1, -9.6, 1.5, Math.PI, 0.25, 10.15, 0.4, undefined, 1, 5.8, 0.8);        // → heading +x at z=-11.1
  { const x0 = -7.9, yc = 10.17 - 0.9, zc = -11.1, L = 5.4, n = 2, rc = 0.9, dr = 0.8;
    const P = (u) => V(x0 + L * u, yc - dr * u + rc * Math.cos(2 * Math.PI * n * u), zc + rc * Math.sin(2 * Math.PI * n * u));
    guide(P, 1.6, (p) => { const u = (p.x - x0) / L, a = V(p.x, yc - dr * u, zc); const d = a.vsub(p); d.normalize(); return d; }, 4.5, V(1, 0, 0));
    posts.push({ x: x0 + L / 2, z: zc, y: yc - 0.4 - rc - 0.2 }); }
  rail(line(V(-2.45, 9.15, -11.1), V(-0.9, 8.95, -11.1), 2), true);
  portalIn(V(-0.45, 9.2, -11.1), P0, V(1, 0, 0));
  // 8c) mushroom hops along the back → fly into the home ring
  const L_M8 = launcher('mush', M8, [top(M9)], [0.9]);
  launcher('mush', M9, [top(M10)], [0.85]);
  const HC = V(8.2, 7.6, -13.0);
  launcher('mush', M10, [HC], [0.9]);
  portalIn(HC, P0, V(1, 0, -0.2));

  // ================= CROSS-LINKS (the course becomes a web) =================
  L_M1.targets.push(top(M5));                 // inner keys → jump straight to the outer mushroom parade
  L_M3.targets.push(top(M6));                 // inner left mushroom → outer left
  L_CAN.targets.push(top(M4)); L_CAN.T.push(1.5);   // cannon: funnel ↔ outer front mushroom (alternating)
  L_M6.targets.push(V(B2.x, 1.1, B2.z));      // outer left → bubble 2 shortcut
  L_M8.targets.push(X);                       // back mushroom → back into the inner crystal (loop!)
  // golden dice crystal on the right: random 3-way, fed from the moon spiral
  const X3 = V(12.6, 6.2, -3.2);
  const L_X3 = launcher('crystal', X3, [top(M1), top(M2), V(F.x + 0.2, F.y + 0.4, F.z - 1.1)], [], 'rnd');

  }

  // ======== extension stage: a floating side island with its own mechanisms and forks ========
  const EXT = { star: [-20, 0, 'zip', 'arm'], candy: [20, 2, 'lift', 'tube'], sea: [0, 20, 'wheel', 'disc'], neon: [20, 2, 'arm', 'wheel'] }[course];
  if (EXT) {
    const [cx, cz, rideA, rideB] = EXT, O = (x, y, z) => V(cx + x, y, cz + z);
    for (const p of ins) { if (p.to === P0) p.to = -1; else if (Array.isArray(p.to)) p.to = p.to.map(x => x === P0 ? -1 : x); }
    const PE = portalOut(O(-4.7, 14.2, -3.0), V(3.5, 0, 0), 7); starIsl.PE = PE;
    for (const p of ins) { if (p.to === -1) p.to = PE; else if (Array.isArray(p.to)) p.to = p.to.map(x => x === -1 ? PE : x); }
    // 1) bell rail down to the first fork
    keyRail(O(-4.5, 13.95, -3.0), O(2.4, 13.0, -3.0), 8, 4);
    const K1 = catcherAt(O(2.8, 12.95, -3.0), [], 'alt');
    // merge: vortex funnel → home
    const FX = cx - 3.6, FZ = cz + 0.6, FY = 3.6;
    funnel(FX, FY, FZ, 1.6, 0.62);
    const fIn = V(FX + 0.2, FY + 0.4, FZ + 1.2), fIn2 = V(FX + 1.2, FY + 0.4, FZ - 0.2);
    portalIn(V(FX, 2.2, FZ), P0, V(0, 1, 0), 0.85);
    posts.push({ x: FX + 1.9, z: FZ, y: FY + 0.5 }, { x: FX - 1.9, z: FZ, y: FY + 0.5 }, { x: FX, z: FZ - 1.9, y: FY + 0.5 });
    // a library of rides placed in the stage
    function makeRide(kind, slot) {
      const sx = slot === 0 ? 0 : 0, base = slot === 0 ? O(4.2, 0, -0.5) : O(3.0, 0, 3.6);
      if (kind === 'zip') { const a = base.vadd(V(0.4, 11.0, -1.5)), b = base.vadd(V(-6.0, 7.2, 2.0)); const d = b.vsub(a); d.y = 0; d.normalize();
        return ride(u => a.vadd(b.vsub(a).scale(u)), d, { type: 'zip', a, b, down: () => V(0, 1, 0) }, [], 'alt', 6.0); }
      if (kind === 'arm') { const pv = base.vadd(V(-1.0, 11.0, 0)), R = 3.4;
        return ride(u => { const a = -Math.PI / 2 - u * 2.1; return V(pv.x + R * Math.cos(a), pv.y + R * Math.sin(a), pv.z); }, V(-0.6, 0.8, 0).unit(), { type: 'arm', pivot: pv, R }, [], 'alt', 4.2); }
      if (kind === 'lift') { const x = base.x, z = base.z;
        return ride(u => V(x, 1.6 + 9.4 * u, z), V(-1, 0, 0), { type: 'lift', x, z, y0: 1.3, y1: 11.0 }, [], 'alt', 4.6); }
      if (kind === 'tube') { const a = base.vadd(V(0.5, 9.5, 0));
        return ride(u => V(a.x - 6.5 * u, a.y - 4.0 * u + 0.5 * Math.sin(u * Math.PI * 4), a.z + 1.6 * Math.sin(u * Math.PI * 2)), V(-1, 0, 0), { type: 'tube' }, [], 'alt', 5.5); }
      if (kind === 'wheel') { const c = base.vadd(V(0, 6.0, 0)), R = 2.4;
        return ride(u => { const a = -Math.PI / 2 - u * Math.PI; return V(c.x + R * Math.cos(a), c.y + R * Math.sin(a), c.z); }, V(1, 0, 0), { type: 'wheel', c, R, axis: 'z' }, [], 'alt', 3.2); }
      if (kind === 'disc') { const c = base.vadd(V(0, 6.0, 0)), R = 1.5;
        return ride(u => { const a = Math.PI + u * Math.PI * 2.5; return V(c.x + R * Math.cos(a), c.y + 0.3, c.z + R * Math.sin(a)); }, V(0, 0, -1), { type: 'disc', c, R }, [], 'alt', 6.0); }
    }
    // 2a) route A: a ride, then a fork (funnel directly, or a bonus hop)
    const RA = makeRide(rideA, 0);
    // 2b) route B: hop pads → a second ride
    const B1 = O(4.6, 4.6, 4.2), B2 = O(-0.8, 6.2, 5.2);
    const RB = makeRide(rideB, 1);
    const LB1 = launcher('mush', B1, [top(B2)], [0.9]);
    const LB2 = launcher('mush', B2, [RB.start, fIn], [1.0, 1.0], 'alt');
    K1.targets.push(RA.start, top(B1)); K1.T.push(1.0, 1.0);
    RA.C.targets.push(fIn2, top(B2)); RA.C.mode = 'rnd';
    RB.C.targets.push(fIn, fIn2); RB.C.mode = 'alt';
    ringInfo = { ext: { cx, cz } };
  }
  const insBefore = ins.slice();
  // ================= STAR ISLAND: three new floating islands =================
  if (course === 'star') {
    const tourOuts = [];
    const ON = (c) => (x, y, z) => V(c[0] + x, y, c[1] + z);
    const holdL = (kind, p, targets, hold, mode) => { const L = launcher(kind, p, targets, [], mode || 'alt'); L.hold = hold; L.r = 0.8; return L; };
    const TW = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];   // twinkle twinkle little star

    // ---------- 月の浜 (front, z=+24) ----------
    { const O = ON([0, 24]);
      const PS = portalOut(O(-6.3, 12.6, 0), V(3.5, 0, 0)); tourOuts.push(PS);
      keyRail(O(-6.1, 12.35, 0), O(4.2, 10.4, 0), 14, 0, TW);                              // [10] music-box hill
      const RL = holdL('roulette', O(6.6, 8.2, 2.2), [], 1.6, 'rnd');                       // [6] shooting-star roulette
      catcherAt(O(4.6, 10.35, 0), [RL.p], 'alt', [0.7]);
      // [3] moon elevator → [11] bubble drift
      const MOON = ride(u => O(3.0, 1.6 + 10.0 * u, 6.2), V(-1, 0, 0), { type: 'moon', x: 3.0, z: 30.2, y0: 1.3, y1: 11.6 }, [], 'alt', 4.0);
      const DR = ride(u => O(1.6 - 8.4 * u + 0.6 * Math.sin(u * 9), 11.9 - 4.0 * u + 0.4 * Math.sin(u * 13), 6.2 - 2.2 * Math.sin(u * Math.PI)), V(-1, 0, 0),
        { type: 'drift' }, [], 'alt', 2.4);
      MOON.C.targets.push(DR.start); MOON.C.T.push(0.6);
      // [4] milky way slider
      const MW = ride(u => O(-1.0 - 6.0 * u + 0.9 * Math.sin(u * Math.PI * 3), 9.6 - 5.2 * u, 3.6 - 3.0 * u + 1.2 * Math.sin(u * Math.PI * 2)), V(-0.6, 0, -0.8).unit(),
        { type: 'milky' }, [], 'alt', 6.0);
      // [16] race: waits for two balls, then both run side by side
      const LA = ride(u => O(-6.6 + 11.0 * u, 6.0 - 2.6 * u + 0.35 * Math.sin(u * Math.PI * 4), -4.2), V(1, 0, 0), { type: 'lane', hue: 330 }, [], 'alt', 5.5);
      const LB = ride(u => O(-6.6 + 11.0 * u, 6.0 - 2.6 * u + 0.35 * Math.sin(u * Math.PI * 4 + 1.5), -3.0), V(1, 0, 0), { type: 'lane', hue: 190 }, [], 'alt', 5.5);
      LA.g.randV = LB.g.randV = [4.2, 7.0];
      const RACE = holdL('race', O(-7.4, 6.6, -3.6), [], 3.0); RACE.lanes = [LA.g, LB.g];
      // [7] weight gate: two balls together open the secret way, one ball takes the plain way
      const HOME_S = O(7.0, 4.2, -5.0);
      portalIn(HOME_S, P0, V(1, 0, 0), 0.7);
      const SCALE = holdL('scale', O(1.6, 4.0, -7.2), [], 5.0);
      // [9] dawn switch ring
      const DAWN = holdL('dawn', O(-2.0, 9.6, -2.2), [SCALE.p], 0.01); DAWN.r = 0.7;
      // [1] shooting-star slider to the planet garden
      const MA = O(7.6, 12.4, -2.5), MB = V(19.0, 8.0, 5.5);
      const MET = ride(u => { const p = MA.vadd(MB.vsub(MA).scale(u)); p.y += 2.2 * Math.sin(u * Math.PI); return p; }, MB.vsub(MA).unit(), { type: 'meteor' }, [], 'alt', 8.0);
      RL.targets.push(MOON.start, MW.start, RACE.p, MET.start, DAWN.p);
      DR.C.targets.push(SCALE.p); MW.C.targets.push(RACE.p);
      LA.C.targets.push(SCALE.p); LB.C.targets.push(SCALE.p);
      starIsl.scale = SCALE; starIsl.metC = MET.C; starIsl.homeS = HOME_S; }

    // ---------- 惑星の庭 (right, x=+24) ----------
    { const O = ON([24, 0]);
      const PEo = portalOut(O(-2.5, 9.6, -1.4), V(0, 0, 3.5)); tourOuts.push(PEo);
      // [5] planet swing-by: three-quarter orbit, leaves much faster
      const R5 = 2.5, SB = ride(u => { const a = Math.PI - u * 1.5 * Math.PI; return O(R5 * Math.cos(a), 9.3 - 0.8 * u, R5 * Math.sin(a)); }, V(-1, 0, 0),
        { type: 'planet', c: O(0, 9.0, 0), R: R5 }, [], 'alt', 3.5);
      SB.g.vEnd = 9.0;
      starIsl.metC.targets.push(SB.start); starIsl.metC.T.push(1.0);
      // [8] warp maze: five floating rings, each throws the ball to another ring (or out)
      const N = [O(-3.0, 7.0, -4.5), O(0.5, 9.5, -5.5), O(3.5, 7.5, -3.5), O(4.5, 10.0, 0.5), O(1.5, 7.0, 3.5)];
      const M = N.map(p => { const L = launcher('maze', p, [], [], 'rnd'); L.r = 0.7; return L; });
      SB.C.targets.push(M[0].p);
      // [15] black hole: spiral inward, then pops out of the star tower (white hole)
      const BC = O(-1.0, 4.0, 2.5);
      const BH = ride(u => { const a = u * 3 * Math.PI * 2, r = 3.0 * (1 - u) + 0.25; return V(BC.x + r * Math.cos(a), BC.y + 1.6 * (1 - u), BC.z + r * Math.sin(a)); }, V(0, -1, 0),
        { type: 'blackhole', c: BC }, [], 'alt', 4.0);
      BH.g.vEnd = 10;
      BH.C.r = 0.01; BH.C.hidden = true; BH.C.targets.push(BC.vadd(V(0, -0.9, 0)));
      portalIn(BC.vadd(V(0, -0.9, 0)), P0, V(0, 1, 0), 0.8); ins[ins.length - 1].keep = true; portals[portals.length - 1].keep = true;
      const E = BH.start;
      M[0].targets.push(M[1].p, M[2].p); M[1].targets.push(M[3].p, M[2].p, E); M[2].targets.push(M[4].p, M[0].p);
      M[3].targets.push(E, M[4].p); M[4].targets.push(E, M[1].p); }

    // ---------- 星座の丘 (back, z=-24) ----------
    { const O = ON([0, -24]);
      const PN = portalOut(O(-6.2, 13.6, 0), V(3.5, 0, 0)); tourOuts.push(PN);
      // [2] constellation: hop from star to star, drawing the lines
      const SP = [O(-4.6, 12.9, 0), O(-1.6, 14.2, 2.2), O(1.6, 12.8, 3.4), O(4.6, 13.8, 1.0), O(5.4, 11.8, -2.2), O(2.8, 10.6, -4.2)];
      const SL = SP.map((p, i) => { const L = launcher('star', p, [], [0.75], 'alt'); L.r = 0.85; L.idx = i; return L; });
      for (let i = 0; i < 5; i++) SL[i].targets.push(SP[i + 1]);
      // [12] stardust falls: little dishes tip the ball down one by one
      const DP = [O(0.6, 8.8, -5.6), O(-1.0, 7.6, -6.2), O(0.6, 6.4, -6.8), O(-1.0, 5.2, -7.4), O(0.6, 4.0, -8.0)];
      const DL = DP.map(p => holdL('dish', p, [], 0.45));
      SL[5].targets.push(DP[0]);
      for (let i = 0; i < 4; i++) { DL[i].targets.push(DP[i + 1]); DL[i].T = [0.5]; }
      // [13] domino tower → [14] cannon → trapeze
      const DOM = holdL('domino', O(-3.2, 3.2, -6.4), [], 2.2); DOM.dom = { a: O(-2.4, 0, -6.4), b: O(5.6, 0, -6.4) };
      DL[4].targets.push(DOM.p); DL[4].T = [0.7];
      const CAN2 = O(-5.4, 3.6, -2.0);
      DOM.targets.push(CAN2); DOM.T = [0.9];
      const pv = O(3.2, 14.6, 4.6), RT = 3.6;
      const TRA = ride(u => { const a = -Math.PI / 2 - u * 2.2; return V(pv.x + RT * Math.cos(a), pv.y + RT * Math.sin(a), pv.z); }, V(-0.6, 0.8, 0).unit(),
        { type: 'arm', pivot: pv, R: RT, trapeze: true }, [], 'alt', 4.4);
      launcher('cannon', CAN2, [TRA.start], [1.4]);
      // [9] secret: at dawn the rainbow bridge carries the ball home over the sky; otherwise the plain ring
      const HN = O(-6.0, 9.5, 5.0);
      portalIn(HN, P0, V(-1, 0, 0), 0.7);
      const RB0 = O(-2.4, 13.8, 5.0), RB1 = V(-2.0, 15.0, -8.0);
      const RBW = ride(u => { const p = RB0.vadd(RB1.vsub(RB0).scale(u)); p.y += 4.0 * Math.sin(u * Math.PI); return p; }, V(0, 0, 1), { type: 'rainbow' }, [], 'alt', 6.5);
      const WH = V(0, 17.6, 0); portalIn(WH, P0, V(0, -1, 0), 0.7); RBW.C.targets.push(WH);
      TRA.C.targets.push(RBW.start, HN); TRA.C.mode = 'secret';
      starIsl.scale.targets.push(TRA.start, starIsl.homeS); }      // weight gate: 2 balls → trapeze island, 1 ball → home
    starIsl.outs = tourOuts;
  }
  if (course === 'star' && starIsl.outs) {
    const PEi = outs.length; // placeholder
    for (const p of insBefore) {
      if (p.to === starIsl.PE) p.to = [starIsl.PE, ...starIsl.outs];
      else if (Array.isArray(p.to) && p.to.includes(starIsl.PE)) p.to = p.to.flatMap(x => x === starIsl.PE ? [starIsl.PE, ...starIsl.outs] : [x]);
    }
  }
  // ======== star: replace warps with throws (pon pads) and landing cups ========
  let cupOf = null;
  if (course === 'star') {
    cupOf = outs.map((o, i) => { const L = launcher('cup', o.p, [], [], 'alt'); L.out = o; L.r = 0.9; L.outIdx = i; return L; });
    const kept = [];
    for (const p of ins) {
      if (p.keep) { kept.push(p); continue; }
      const to = Array.isArray(p.to) ? p.to : [p.to];
      const L = launcher('pon', p.p, to.map(i => cupOf[i].p), [], 'rnd'); L.r = (p.r || 0.5) + 0.15; L.ponTo = to; L.n = p.n || V(0, 1, 0);
    }
    ins.length = 0; ins.push(...kept);
    const keepPortals = portals.filter(p => p.keep); portals.length = 0; portals.push(...keepPortals);
  }
  finalizeStatics();
  // ================= BALLS =================
  const balls = [], events = [];
  function startWarp(b, from, to, delay) {
    b._w = { t: -(delay || 0), from: from.clone(), to, sp: b.velocity.length() };
    b._hold = null; b._bub = false; b._g = null; b._lastG = null; b._tgt = null; b._trk = null; b._fun = null; b._wh = null; b._aim = null; b._spin = null; b._gw = null; b._wait = null;
    b.collisionFilterGroup = 0; b.collisionFilterMask = 0;
  }
  for (let i = 0; i < nBalls; i++) {
    const b = new CANNON.Body({ mass: 1, material: mat, shape: new CANNON.Sphere(R), linearDamping: 0.01, angularDamping: 0.01 });
    b.shapes[0].material = mat; b._ball = true; b._hist = new Map(); b.collisionFilterGroup = 2; b.position.copy(outs[P0].p); b._keys = new Set();
    balls.push(b);
    startWarp(b, outs[P0].p, P0, i * 1.3);
  }
  // each ball remembers which way it went at every fork, and prefers the ways it has used least
  function choose(b, key, n, rnd) {
    if (n === 1) return 0;
    const c = b._hist.get(key) || new Array(n).fill(0);
    const m = Math.min(...c), opts = []; for (let i = 0; i < n; i++) if (c[i] === m) opts.push(i);
    const j = rnd ? opts[Math.floor(Math.random() * opts.length)] : opts[0];
    c[j]++; b._hist.set(key, c); return j;
  }
  // is something already heading to / using the spot p?  (keeps balls from arriving back-to-back)
  function busyAt(p, self) {
    for (const o of balls) {
      if (o === self || o._w) continue;
      if (o._g && o._g.g.start.distanceTo(p) < 1.2 && o._g.s < o._g.g.len) return true;
      if (o._aim && o._aimT < 3 && o._aim.distanceTo(p) < 1.2) return true;
      if (o._spin && o._spin.L.p.distanceTo(p) < 1.2) return true;
      if (o._gw && o._gw.g.start.distanceTo(p) < 1.2) return true;
      if (o.position.distanceTo(p) < 1.1) return true;
    }
    return false;
  }
  function pick(b, L) {
    const n = L.targets.length; if (L.mode === 'secret') return dawn > 0 ? 0 : 1;
    let j = choose(b, L, n, L.mode === 'rnd');
    if (n > 1 && busyAt(L.targets[j], b)) { const alt = []; for (let i = 0; i < n; i++) if (i !== j && !busyAt(L.targets[i], b)) alt.push(i); if (alt.length) j = alt[Math.floor(Math.random() * alt.length)]; }
    return j;
  }
  // catch the ball smoothly, swing it round the launcher (speeding up), and let go exactly along the throw
  function windUp(b, L) {
    const j = pick(b, L), tgt = L.targets[j], q = b.position, c = L.p;
    const T = L.T[j] || Math.min(1.9, Math.max(0.85, 0.55 + c.distanceTo(tgt) / 11));
    const vt = V((tgt.x - c.x) / T, (tgt.y - c.y) / T + 0.5 * G * T, (tgt.z - c.z) / T), vs = vt.length();
    let u1 = V(tgt.x - c.x, 0, tgt.z - c.z); if (u1.length() < 0.05) u1 = V(1, 0, 0); u1.normalize(); const u2 = V(0, 1, 0);
    const vh = vt.dot(u1), vy = vt.y, rr = L.kind === 'star' ? 0.62 : L.kind === 'pon' ? 0 : 0.42;
    const rel = q.vsub(c), phi0 = Math.atan2(rel.dot(u2), rel.dot(u1)), phiR = Math.atan2(-vh, vy);
    let dphi = phiR - phi0; while (dphi <= 0.6) dphi += 2 * Math.PI;
    const D = L.kind === 'star' ? 0.75 : L.kind === 'pon' ? 0.14 : L.hidden ? 0.22 : 0.42;
    if (L.kind === 'star') dphi += 2 * Math.PI;
    const k = Math.max(1e-6, rr * dphi / D), a = rr ? Math.min(3, b.velocity.length() / k) : 0, e = rr ? Math.min(3, vs / k) : 0;
    b._spin = { L, j, T, c: c.clone(), u1, u2, rr, phi0, dphi, D, a, e, t: 0, off: null };
    b._spin.off = q.vsub(spinAt(b._spin, 0));
    if (L.kind === 'pon') { const n = V(L.n.x, L.n.y, L.n.z); n.normalize(); b._spin.n = n; b._spin.TR = Math.max(0.035, Math.min(0.12, 2 * 0.5 / vs)); b._spin.off0 = q.vsub(L.p.vadd(n.scale(R * 0.9))); } b._trk = null; b._aim = null; b._tgt = null; b._fun = null;
    L.wind = D; L.windT = 0; events.push({ type: 'grab', kind: L.kind, i: launchers.indexOf(L) });
  }
  function spinAt(S, s) {
    const f = (s ** 3 - 2 * s * s + s) * S.a + (-2 * s ** 3 + 3 * s * s) + (s ** 3 - s * s) * S.e, ph = S.phi0 + S.dphi * f;
    return S.c.vadd(S.u1.scale(S.rr * Math.cos(ph))).vadd(S.u2.scale(S.rr * Math.sin(ph)));
  }
  function toss(b, L, jf) {
    const j = jf !== undefined ? jf : pick(b, L); L.k++;
    const tgt = L.targets[j], q = b.position;
    const T = L.T[j] || Math.min(1.9, Math.max(0.85, 0.55 + q.distanceTo(tgt) / 11));
    L.last = j; b._tgt = tgt; b._aim = tgt; b._aimT = 0; b._fromL = L; b._trk = null; b._lastTrk = null;
    b.velocity.set((tgt.x - q.x) / T, (tgt.y - q.y) / T + 0.5 * G * T, (tgt.z - q.z) / T);
    b.angularVelocity.set(0, 0, 0);
    b.collisionFilterGroup = 2; b.collisionFilterMask = L.kind === 'pon' ? 0 : 1; b._air = 0;   // fly through other balls while airborne (pon: through everything at first)
    L.hit = 0; b._lastL = L; b._lastT = 0; b._lastG = null; events.push({ type: L.kind, i: launchers.indexOf(L), b: balls.indexOf(b) });
  }

  let vmin = 3.5, laps = 0, resets = 0, dawn = 0;
  const VMAX = 5.5, H = 1 / 120; let acc = 0;
  const onRod = new Set(), onCurve = new Set();
  function step(dt) {
    acc += Math.min(dt, 0.1);
    while (acc >= H) {
      for (const b of balls) { b._pp = b._pp || new CANNON.Vec3(); b._pq = b._pq || new CANNON.Quaternion(); b._pp.copy(b.position); b._pq.copy(b.quaternion); }
      for (const rk of rockers) {
        rk._ang += (rk._target - rk._ang) * Math.min(1, H * 14); rk.quaternion.setFromAxisAngle(V(0, 0, 1), rk._ang);
        for (const b of balls) {
          const dx = b.position.x - rk._px, dy = b.position.y - rk._py;
          if (!b._w && Math.abs(dx) < 0.5 && dy > 0.2 && dy < 1.1 && b._rkT !== rk) {
            const side = choose(b, rk, 2, false) === 0 ? -1 : 1;
            b._rkT = rk; rk._target = -0.3 * side;
            b.position.set(rk._px, rk._py + 0.6, b.position.z);
            b.velocity.set(side * 2.6, 0.4, 0); b.angularVelocity.set(0, 0, 0);
            events.push({ type: 'flip', side });
          }
          if (b._rkT === rk && Math.hypot(dx, dy) > 2.0) b._rkT = null;
        }
      }
      if (planeZ !== null) for (const b of balls) if (!b._w && !b._g) { b.velocity.z += (-(b.position.z - planeZ) * 80 - b.velocity.z * 12) * H; }
      world.step(H); acc -= H;
      // balls rolling free bump softly off each other (no overlapping)
      { const fr = balls.filter(b => !(b._w || b._hold || b._g || b._trk || b._spin || b._gw || b._wait || b._fun || b._wh || (b._aim && b._aimT < 3)));
        for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) {
          const A = fr[i], B = fr[j], d = A.position.vsub(B.position), L = d.length();
          if (L < 2 * R && L > 1e-5) { const n = d.scale(1 / L), k = (2 * R - L) / 2; A.position.vadd(n.scale(k), A.position); B.position.vsub(n.scale(k), B.position);
            const rv = A.velocity.vsub(B.velocity).dot(n); if (rv < 0) { const imp = n.scale(-rv * 0.9); A.velocity.vadd(imp, A.velocity); B.velocity.vsub(imp, B.velocity); } } } }
      // ===== our own motion for every ball (no physics engine): flight, bounces, funnels, wheels =====
      for (const b of balls) {
        if (b._w || b._hold || b._g || b._trk || b._spin || b._gw || b._wait) continue;
        const q = b.position, v = b.velocity;
        if (b._fun) {                                   // swirl down a funnel: tighter circle, faster spin
          const F = b._fun, f = F.f;
          for (const o of balls) if (o !== b && o._fun && o._fun.f === f && o.position.distanceTo(q) < 2.4 * R && o._fun.r < F.r + 0.05) { F.vt *= 0.94; F.th -= F.dir * 0.01; }   // let the ball ahead go first
          F.vt = Math.min(9, F.vt + 2.2 * H); F.r -= (0.3 + 0.7 * (f.R0 - F.r) / f.R0) * H; F.th += F.dir * F.vt / Math.max(0.3, F.r) * H;
          const y = f.prof(Math.max(f.hole, F.r)) + 0.3;
          const np = V(f.cx + F.r * Math.cos(F.th), y, f.cz + F.r * Math.sin(F.th));
          v.copy(np.vsub(q).scale(1 / H)); q.copy(np);
          if (F.r <= f.hole * 0.85) { b._fun = null; q.set(f.cx + Math.cos(F.th) * 0.15, y - 0.2, f.cz + Math.sin(F.th) * 0.15); v.set(0, -3, 0); }
          continue;
        }
        if (b._wh) {                                    // carried by a water-wheel paddle
          const W = b._wh, c = W.wb.position, w = W.wb.angularVelocity.z;
          W.th += w * H; const np = V(c.x + W.r * Math.cos(W.th), c.y + W.r * Math.sin(W.th), 0);
          v.copy(np.vsub(q).scale(1 / H)); q.copy(np);
          if ((w < 0 && W.th <= W.end) || (w > 0 && W.th >= W.end)) { b._wh = null; b._whT = 0; }
          continue;
        }
        b._whT = (b._whT || 0) + H;
        v.y -= G * H;
        if (planeZ !== null) v.z = -(q.z - planeZ) * 6;
        q.vadd(v.scale(H), q);
        // bounce off boxes, pegs and bumpers
        const key = Math.floor(q.x / CG) + ',' + Math.floor(q.y / CG) + ',' + Math.floor(q.z / CG), list = cgrid.get(key);
        if (list && !(b._aim && b._aimT < 3)) for (const c of list) {
          let n = null, depth = 0;
          if (c.type === 'box') {
            const lp = c.qi.vmult(q.vsub(c.c)), cl = V(Math.max(-c.h.x, Math.min(c.h.x, lp.x)), Math.max(-c.h.y, Math.min(c.h.y, lp.y)), Math.max(-c.h.z, Math.min(c.h.z, lp.z)));
            const d = lp.vsub(cl), dist = d.length();
            if (dist < R) {
              let nl;
              if (dist > 1e-6) nl = d.scale(1 / dist);
              else { const px = c.h.x - Math.abs(lp.x), py = c.h.y - Math.abs(lp.y), pz = c.h.z - Math.abs(lp.z); nl = px < py && px < pz ? V(Math.sign(lp.x), 0, 0) : py < pz ? V(0, Math.sign(lp.y), 0) : V(0, 0, Math.sign(lp.z)); }
              n = c.q.vmult(nl); depth = R - dist;
            }
          } else {
            const w2 = q.vsub(c.c), al = w2.dot(c.a);
            if (Math.abs(al) <= c.hl + 0.05) { const rad = w2.vsub(c.a.scale(al)), dist = rad.length(); if (dist < c.r + R && dist > 1e-6) { n = rad.scale(1 / dist); depth = c.r + R - dist; } }
          }
          if (n) {
            q.vadd(n.scale(depth), q);
            const vn = v.dot(n);
            if (vn < 0) { v.vsub(n.scale((1 + c.e) * vn), v); v.scale(0.92, v); }
            if (c.bumper && (b._bumpT || 9) > 0.2) { v.vadd(n.scale(5), v); b._bumpT = 0; c.body._hit = 0; events.push({ type: 'bump' }); }
          }
        }
        b._bumpT = (b._bumpT || 0) + H;
        // drop into a funnel → start swirling
        for (const f of funnels) {
          const dx = q.x - f.cx, dz = q.z - f.cz, r = Math.hypot(dx, dz);
          if (r < f.R0 + 0.3 && r > f.hole && v.y < 1.5) {
            const rr = Math.min(r, f.R0 - 0.05), surf = f.prof(rr) + 0.3;
            if (q.y < surf + 0.25 && q.y > surf - 0.8) {
              const cr = dx * v.z - dz * v.x, hs = Math.hypot(v.x, v.z);
              b._fun = { f, r: rr, th: Math.atan2(dz, dx), dir: cr >= 0 ? 1 : -1, vt: Math.max(2.8, Math.min(6, hs * 0.8)) };
              b._aim = null; b._tgt = null; events.push({ type: 'swirl' }); break;
            }
          }
        }
        // land on a turning water wheel
        if (!b._fun) for (const wb of wheels) {
          const c = wb.position, dx = q.x - c.x, dy = q.y - c.y, d = Math.hypot(dx, dy), w = wb.angularVelocity.z;
          if (d < 1.9 && d > 0.6 && v.y < 0 && (b._whT || 9) > 0.6) {
            const th = Math.atan2(dy, dx), down = -Math.PI / 2;
            let end = down; if (w < 0) { while (end > th) end -= 2 * Math.PI; if (th - end > 1.5 * Math.PI) end += 2 * Math.PI; } else { while (end < th) end += 2 * Math.PI; if (end - th > 1.5 * Math.PI) end -= 2 * Math.PI; }
            b._wh = { wb, r: Math.min(1.5, d), th, end }; events.push({ type: 'wheel' }); break;
          }
        }
      }
      for (const L of launchers) { L.hit += H; if (L.windT !== undefined) L.windT += H; }
      for (const g of guides) g.act += H;
      for (const o of outs) if (o._outT !== undefined) o._outT += H;
      dawn = Math.max(0, dawn - H);
      onRod.clear(); onCurve.clear(); for (const b of balls) { b._cap = 99; b._acc = 0; }
      for (const c of world.contacts) {
        const [bb, o] = c.bi._ball ? [c.bi, c.sj] : [c.bj, c.si];
        if (bb._ball && !(c.bi._ball && c.bj._ball)) { bb._tgt = null; }
        if (bb._ball && o._rod) { onRod.add(bb); if (o._curve) { onCurve.add(bb); bb._cap = Math.min(bb._cap || 99, o._curve); bb._acc = Math.max(bb._acc || 0, o._acc || 1.6); } }
      }
      for (const b of balls) {
        const q = b.position;
        // --- warping ---
        if (b._w) {
          const w = b._w, o = outs[w.to];
          w.t += H;
          q.copy(o.p); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b._pp.copy(o.p);
          const clear = balls.every(c => c === b || c._w || c.position.distanceTo(o.p) > 1.0);
          if (w.t > 0.6 && clear && !(o._outT > -1 && o._outT < 1.0)) { o._outT = 0; b._w = null; b.collisionFilterGroup = 2; b.collisionFilterMask = -1;
            const ov = o.v.length(); b.velocity.copy(ov < 0.5 ? o.v : o.v.scale(Math.min(o.vmax, Math.max(ov, w.sp || 0)) / ov)); }
          continue;
        }
        // --- waiting for a one-seat ride (trapeze, zipline, lift) ---
        if (b._gw) {
          const W = b._gw, g = W.g; W.t += H;
          const s = Math.min(1, W.t / 0.3), e = 1 - (1 - s) * (1 - s);
          const qi = balls.filter(o => o._gw && o._gw.g === g && o._gw.t > W.t).length, dst = g.start.vsub(g.t0.scale(0.55 * qi));
          W.k = W.k === undefined ? qi : W.k + (qi - W.k) * Math.min(1, H * 6);
          const p = W.p0.vadd(W.v0.scale(0.3 * (s - e) * 0.5)).vadd(g.start.vsub(g.t0.scale(0.55 * W.k)).vsub(W.p0).scale(e * e * (3 - 2 * e)));
          b.velocity.copy(p.vsub(q).scale(1 / H)); q.copy(p);
          const first = qi === 0 ? b : null;
          if (s >= 1 && first === b && W.k < 0.05 && g.act > 0.6 && !balls.some(o => o._g && o._g.g === g)) {
            b._gw = null; b._g = { g, s: 0, v0: 3.5, off: V(0, 0, 0), rv: g.randV ? g.randV[0] + Math.random() * (g.randV[1] - g.randV[0]) : 0 };
            b.collisionFilterGroup = 0; b.collisionFilterMask = 0; events.push({ type: 'guide' });
          }
          continue;
        }
        // --- swung round a launcher before the throw ---
        if (b._spin && b._spin.L.kind === 'pon') {       // trampoline: sink deep with the ball, then spring it up
          const S = b._spin, L = S.L, n = S.n, DS = 0.26, DEEP = 0.5; S.t += H;
          let d, base = L.p.vadd(n.scale(R * 0.9));
          if (S.t < DS) { const s = S.t / DS; d = DEEP * Math.sin(s * Math.PI / 2); const w = 1 - s, sm = w * w * (3 - 2 * w); base = base.vadd(S.off0.scale(sm)); }
          else if (!S.go) { d = DEEP; if (!(S.t < DS + 4 && busyAt(L.targets[S.j], b))) { S.go = S.t; } }
          if (S.go) { const s = Math.min(1, (S.t - S.go) / S.TR); d = DEEP * (1 - s * s); }
          L.depth = d;
          const p = base.vsub(n.scale(d)); b.velocity.copy(p.vsub(q).scale(1 / H)); q.copy(p);
          if (S.go && S.t - S.go >= S.TR) { b._spin = null; L.depth = 0; toss(b, L, S.j); }
          continue;
        }
        if (b._spin) {
          const S = b._spin; S.t += H; const s = Math.min(1, S.t / S.D);
          let p = spinAt(S, s); if (S.off) { const w = Math.max(0, 1 - s / 0.35), sm = w * w * (3 - 2 * w); p = p.vadd(S.off.scale(sm)); }
          b.velocity.copy(p.vsub(q).scale(1 / H)); q.copy(p);
          if (s >= 1 && !(S.L.kind === 'pon' && S.t < S.D + 4 && busyAt(S.L.targets[S.j], b))) { b._spin = null; toss(b, S.L, S.j); }
          continue;
        }
        // --- second ball of a pair: wait on the pan until the way is clear ---
        if (b._wait) {
          const W = b._wait; W.w += H; b.velocity.set(0, 0, 0); b._pp.copy(q);
          if (W.w > 0.8 && (W.w > 6 || !busyAt(W.t, b))) { b._wait = null; const L = W.L, keep = L.targets; L.k = 0; L.targets = [W.t]; toss(b, L); L.targets = keep; }
          continue;
        }
        // --- held in the cannon ---
        if (b._hold) {
          const L = b._hold; b.velocity.set(0, 0, 0); b._holdT += H;
          if (L.kind === 'roulette') { const a = b._holdT * 9 + (L.spin || 0); q.set(L.p.x + 0.75 * Math.cos(a), L.p.y + 0.12, L.p.z + 0.75 * Math.sin(a)); }
          else if (L.kind === 'scale' || L.kind === 'race') { const k = L.queue.indexOf(b); q.set(L.p.x + (k ? 0.7 : -0.7), L.p.y, L.p.z); }
          else q.copy(L.p);
          b._pp.copy(q);
          if (L.kind === 'scale' || L.kind === 'race') {
            if (L.queue.length >= 2 || (L.queue[0] === b && b._holdT > L.hold)) {
              const pair = L.queue.splice(0, 2), two = pair.length === 2;
              pair.forEach((bb, k) => {
                bb._hold = null;
                if (L.kind === 'race') { const g = L.lanes[two ? k : Math.floor(Math.random() * 2)]; bb.position.copy(g.start); bb.velocity.copy(g.t0.scale(4)); bb._lastG = null; }
                else { const t = L.targets[two ? 0 : 1]; if (k === 1) { bb._wait = { L, t, w: 0 }; return; } L.k = 0; const keep = L.targets; L.targets = [t]; toss(bb, L); L.targets = keep; }
              });
              events.push({ type: L.kind, n: pair.length, i: launchers.indexOf(L) }); L.hit = 0; L.load = 0;
            }
          } else if (b._holdT > (L.hold || 0.5) && (b._holdT > 5 || !L.targets.some(t => busyAt(t, b)))) { b._hold = null; toss(b, L); }
          continue;
        }
        // --- guided tracks ---
        if (b._g) {
          const G2 = b._g, g = G2.g;
          // energy-like speed: slows climbing, speeds up falling (never stalls)
          const yy = guideAt(g, G2.s).p.y;
          const v = G2.rv ? G2.rv : g.vEnd ? (g.constV + (g.vEnd - g.constV) * Math.min(1, G2.s / g.len)) : g.constV ? g.constV : Math.min(10, Math.sqrt(Math.max(9, G2.v0 * G2.v0 - 2 * 16 * (yy - g.start.y))) + 0.35 * G2.s);
          G2.s += v * H;
          const at = guideAt(g, Math.min(G2.s, g.len)), blend = Math.max(0, 1 - G2.s / 1.2);
          q.copy(at.p.vadd(G2.off.scale(blend))); g.act = 0; g.ballPos = q; g.prog = G2.s / g.len;
          b.velocity.copy(at.t.scale(v));
          if (G2.s >= g.len) { if (g.exitDir) b.velocity.copy(g.exitDir.scale(v)); b._g = null; b.collisionFilterGroup = 2; b.collisionFilterMask = -1; }
          continue;
        }
        let guided = false;
        for (const g of guides) if (g.any ? q.distanceTo(g.start) < 0.85 && b._lastG !== g && !(b._tgt && b._lastT < 3 && g.start.distanceTo(b._tgt) > 1.2) : q.distanceTo(g.start) < 0.6 && b.velocity.dot(g.t0) > 0.5) {
          b._lastG = g; b._tgt = null; b._trk = null; b._aim = null; b._fun = null;
          if (g.vis && (g.vis.type === 'arm' || g.vis.type === 'zip' || g.vis.type === 'lift') && (g.act < 0.6 || balls.some(o => o !== b && (o._g && o._g.g === g || o._gw && o._gw.g === g)))) {
            b._gw = { g, t: 0, p0: q.clone(), v0: b.velocity.clone() }; guided = true; break;   // ride is busy: wait at the start, it comes back for you
          }
          b._g = { g, s: 0, v0: Math.max(3.5, b.velocity.length()), off: q.vsub(g.start), rv: g.randV ? g.randV[0] + Math.random() * (g.randV[1] - g.randV[0]) : 0 };
          b.collisionFilterGroup = 0; b.collisionFilterMask = 0; events.push({ type: 'guide' }); guided = true; break;
        }
        if (guided) continue;
        b._lastT = (b._lastT || 0) + H; b._aimT = (b._aimT || 0) + H;
        for (const c of world.contacts) { const o = c.bi === b ? c.bj : c.bj === b ? c.bi : null; if (o && o._bumper && (b._bumpT || 9) > 0.2) { const d = b.position.vsub(o.position); d.z = 0; d.normalize(); b.velocity.vadd(d.scale(5), b.velocity); b._bumpT = 0; o._hit = 0; events.push({ type: 'bump' }); } }
        b._bumpT = (b._bumpT || 0) + H;
        if (b._air !== undefined && b._air !== null) { b._air += H; if (b._air > 0.45 && b.collisionFilterMask === 0 && !(b._fromL && b._fromL.kind === 'pon')) b.collisionFilterMask = 1; if (onRod.has(b) || b._air > 2.5) { b.collisionFilterMask = -1; b._air = null; b._tgt = null; } }
        // --- ride the track ---
        if (!b._trk && !b._fun && !b._wh && !(b._aim && b._aimT < 3)) {
          const vl = b.velocity.length(), hit = findTrack(q, b.velocity, b._lastTrk);
          if (hit && b.velocity.y < 3 && (vl < 0.5 || b.velocity.dot(hit.t) > -0.3 * vl) ) {
            b._trk = { tr: hit.tr, s: hit.s, v: Math.max(vmin * 0.6, Math.abs(b.velocity.dot(hit.t)), vl * 0.8) }; b._lastTrk = null;
            b.collisionFilterMask = 0; b._air = null; b._tgt = null;
          }
        }
        if (b._trk) {
          const T = b._trk, tr = T.tr, at = trackAt(tr, T.s);
          T.v += -18.6 * at.t.y * H + (tr.acc || 0) * H;                         // gravity along the slope (rolling ball)
          if (T.v < vmin && at.t.y <= 0.02) T.v = Math.min(vmin, T.v + 9 * H);   // magic rails never crawl
          T.v = Math.max(1.2, Math.min(tr.cap, T.v));
          for (const o of balls) if (o !== b && o._trk && o._trk.tr === tr) { const gap = o._trk.s - T.s; if (gap > 0 && gap < 1.6) T.v = Math.max(0.4, Math.min(T.v, o._trk.v + (gap - 1.0) * 5)); }
          T.s += T.v * H;
          const at2 = trackAt(tr, T.s);
          q.copy(at2.p); b.velocity.copy(at2.t.scale(T.v)); b.angularVelocity.set(0, 0, 0);
          if (T.s >= tr.len) { b._trk = null; b._lastTrk = tr; b._lastTrkT = 0; b.collisionFilterMask = -1; }
        } else if (b._lastTrk) { b._lastTrkT = (b._lastTrkT || 0) + H; if (b._lastTrkT > 0.25) b._lastTrk = null; }
        // --- magic rails: never crawl, never run away ---
        const sp = b.velocity.length();
        b._railT = onRod.has(b) ? (b._railT || 0) + H : 0;
        if (onRod.has(b) && b._railT > 0.15 && (b._air === null || b._air === undefined) && sp > 0.05 && b._psp && b.velocity.y <= 0.15 * sp && sp < b._psp - 0.01 && sp > b._psp * 0.8) {
          // smooth ride: rail joints must not knock speed off (keeps the ball from rattling)
          const keep = b._psp - 1.0 * H; b.velocity.scale(keep / sp, b.velocity);
        }
        const sp2 = b.velocity.length();
        if (onRod.has(b) && sp2 > 0.05) {
          const cap = onCurve.has(b) ? b._cap : 14;            // straight & steep: let it fly; spirals: keep it on
          if (sp2 < vmin) { if (b.velocity.y <= 0.02 * sp2) b.velocity.scale(Math.min(vmin, sp2 + 9 * H) / sp2, b.velocity); }
          else if (sp2 > cap) b.velocity.scale(cap / sp2, b.velocity);
          else if (onCurve.has(b)) b.velocity.scale(Math.min(cap, sp2 + (b._acc || 1.6) * H) / sp2, b.velocity);   // spirals: gently speed up
        }
        b._psp = onRod.has(b) ? b.velocity.length() : 0;
        // --- warp in ---
        let warped = false;
        for (const p of ins) if (q.distanceTo(p.p) < p.r) {
          const to = Array.isArray(p.to) ? p.to[choose(b, p, p.to.length, true)] : p.to;
          startWarp(b, q, to); events.push({ type: 'warp', to }); if (to === P0) laps++; warped = true; break;
        }
        if (warped) continue;
        // --- launchers ---
        for (const L of launchers) {
          if (b._lastL === L && b._lastT < 0.3) continue;
          if (b._tgt && b._lastT < 3 && L.p.distanceTo(b._tgt) > 1.2) continue;   // a thrown ball only lands where it was aimed
          if (L.kind === 'mush') {
            const dx = q.x - L.p.x, dz = q.z - L.p.z, dy = q.y - L.p.y;
            if (dx * dx + dz * dz < 1.25 * 1.25 && dy > -0.3 && dy < 0.9 && b.velocity.y < 0.5) { q.y = L.p.y + 0.6; toss(b, L); }
          } else if (q.distanceTo(L.p) < (L.r || 0.6)) {
            if (L.kind === 'cup' && !(b._aim && b._aimT < 4 && b._aim.distanceTo(L.p) < 1.2)) continue;
            if (L.kind === 'cup') {      // land softly, then roll out onto the next track
              b._trk = null;
              const o = L.out, ov = o.v.length(), sp = b.velocity.length();
              q.copy(o.p); b.velocity.copy(ov < 0.5 ? o.v : o.v.scale(Math.min(o.vmax, Math.max(ov, sp * 0.45)) / ov)); b.angularVelocity.set(0, 0, 0);
              b._tgt = null; b._aim = null; b._air = null; b.collisionFilterMask = -1; b._lastL = L; b._lastT = 0; L.hit = 0;
              if (L.outIdx === P0) laps++;
              events.push({ type: 'cup', i: launchers.indexOf(L) }); break;
            }
            if (L.kind === 'cannon' || L.hold) {
              b._hold = L; b._holdT = 0; L.spin = Math.random() * 6; b._trk = null; b._aim = null; b._fun = null;
              if (L.kind === 'scale' || L.kind === 'race') { L.queue = L.queue || []; if (!L.queue.includes(b)) L.queue.push(b); L.load = L.queue.length; }
              events.push({ type: L.kind === 'cannon' ? 'load' : 'hold', kind: L.kind, i: launchers.indexOf(L) });
              if (L.kind === 'dawn') dawn = 9;
            }
            else if (L.kind === 'crystal') { q.copy(L.p); toss(b, L); }
            else windUp(b, L);
          }
        }
        if (b._hold) continue;
        // --- bubble column ---
        let inBub = false;
        for (const bc of bubbles) {
          if (Math.hypot(q.x - bc.x, q.z - bc.z) < 0.7 && q.y > bc.y0 && q.y < bc.y1) {
            inBub = true; if (!b._bub) { b._bub = bc; events.push({ type: 'bubble' }); }
            b.velocity.set((bc.x - q.x) * 3, 2.8, (bc.z - q.z) * 3); b.angularVelocity.scale(0.95, b.angularVelocity);
          }
        }
        if (!inBub && b._bub) { if (q.y >= b._bub.y1 - 0.05) b.velocity.copy(b._bub.out); b._bub = false; }
        // --- funnel: soften landings so balls always swirl down ---
        for (const f of funnels) {
          const r = Math.hypot(q.x - f.cx, q.z - f.cz);
          if (r < f.R0 + 0.4 && q.y < f.cy + 1.0 && q.y > f.cy - 0.8 && !(b._air !== null && b._air !== undefined && b._air < 0.6 && b.velocity.y > 0)) {
            const hs = Math.hypot(b.velocity.x, b.velocity.z);
            if (hs > 4.2) { b.velocity.x *= 4.2 / hs; b.velocity.z *= 4.2 / hs; }
          }
        }
        // --- glockenspiel keys ---
        for (const k of keys) {
          const on = q.x > k.x0 && q.x < k.x1 && Math.abs(q.z - k.z) < 0.4 && Math.abs(q.y - k.y - 0.25) < 0.4;
          if (on && !b._keys.has(k.i)) { b._keys.add(k.i); k.hit = 0; events.push({ type: 'key', i: k.i }); }
          if (!on && b._keys.has(k.i) && (q.x < k.x0 - 0.3 || q.x > k.x1 + 0.3 || q.y < k.y - 1)) b._keys.delete(k.i);
        }
        // --- lost? warp home ---
        if (q.y < -1.4 || Math.hypot(q.x, q.z) > 42) { if (globalThis.__dbg) console.log('LOST from', b._fromL && b._fromL.kind, b._fromL && b._fromL.p.toString(), 'tgt', b._tgt && b._tgt.toString()); startWarp(b, q, P0); resets++; }
      }
      for (const k of keys) k.hit = (k.hit ?? 9) + H;
    }
  }
  return { alpha: () => acc / H, world, statics, posts, portals, launchers, funnels, keys, bubbles, guides, balls, events, step, R, TOWER, towers, get ring() { return ringInfo; }, get dawn() { return dawn; }, starIsl, rockers, wheels, get wallBoard() { return wallBoard; }, course: course || 'star',
    setSpeed: v => { vmin = v; }, get laps() { return laps; }, get resets() { return resets; } };
}
if (typeof module !== 'undefined') module.exports = buildSim;
