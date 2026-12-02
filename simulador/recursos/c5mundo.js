/* PRUEBA RED · mundo C5 dentro del simulador (1-dic-2026).
   Lo mismo que la página 3D C5 (terreno IGN plegado a la carretera, carretera suave con color por firme, cruces fundidos),
   dibujado en la escena de la v399. Coordenadas C5: X este, Y norte (metros desde M.origen); en la v399: x este, z = -norte, desde el inicio de la ruta. */
window.C5 = (function () {
  const RAIZ = 'terreno/', C = { listo: false, luz: 0.68 };   /* luz: la v399 ilumina ~1,5 veces más que la C5 (1,25 + 2,1 frente a 0,9 + 1,4) */
  const SUPC = { 0: 0xa8443a, 1: 0x4a5058, 2: 0xc9b99a, 3: 0x6e737a, 4: 0xb08a5a, 5: 0x4a5058 }, ANCHO = { 0: 1.4, 1: 3.4, 2: 2.0, 3: 3.4, 4: 1.8, 5: 3.4 };
  let M, RED, CIMAS, A, DONDE, G = null, escenaAct = null;
  const PAQ = new Map(), SEGS = new Map(), PZ = 4000, MARG = 70, HLOC = new Map(), HC = 20, TALUD = 14, NUDOS = new Map();
  const LEJ = new Map(), MED = new Map(), CER = new Map(), VIA = new Map(), REHACER = new Set();
  let PLAN_MEDIO, PLAN_CERCA, PLAN_LEJOS;
  /* R16 (Carlos: «la carretera no parece muy suavizada»): la red trae un punto cada ~6 m; en las curvas cerradas el borde interior salía a tramos rectos.
     Donde la carretera gira, se añaden puntos por una curva suave (Catmull-Rom) cada ~1,5 m; los extremos (cruces) no se mueven */
  function suavizarRed(R) { let antes = 0, despues = 0; const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
    const giro = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1], l = Math.hypot(x1, y1) * Math.hypot(x2, y2) || 1; return Math.acos(Math.max(-1, Math.min(1, (x1 * x2 + y1 * y2) / l))); };
    for (const e of R.aristas) { const P = e.p, n = P.length; antes += n; if (n < 3) { despues += n; continue; } const out = [];
      for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)]; out.push(b);
        const g = Math.max(i > 0 ? giro(a, b, c) : 0, i + 2 < n ? giro(b, c, d) : 0); if (g < 0.1) continue;
        const L = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.min(8, Math.ceil(L / 1.5)); for (let k = 1; k < m; k++) { const t = k / m; out.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), b[2] + (c[2] - b[2]) * t, b[3]]); } }
      out.push(P[n - 1]); e.p = out; despues += out.length; }
    C.suavizado = [antes, despues]; }
  C.cargar = async function () { if (C.prom) return C.prom; C.prom = (async () => {
    M = await (await fetch(RAIZ + 'meta.json')).json(); RED = await (await fetch(RAIZ + 'red.json')).json(); suavizarRed(RED);
    try { CIMAS = await (await fetch(RAIZ + 'cimas.json')).json(); } catch (e) { CIMAS = []; }
    /* R14 · guía de puntos (IGN + OSM + agua): carteles del horizonte, carteles al pasar y lo que cuentan los narradores. Si no está, siguen las 259 cimas */
    try { const GU = await (await fetch(RAIZ + 'guia.json')).json(); if (Array.isArray(GU) && GU.length) { C.guia = GU; const ESTILO = { 'montaña': 'pico', puerto: 'puerto', collado: 'puerto', cuesta: 'cuesta' };
        CIMAS = GU.filter(o => ESTILO[o.t]).map(o => [o.n, o.z, o.xy[0], o.xy[1], ESTILO[o.t]]);
        const CEL = 2000; C.guiaCel = new Map(); for (const o of GU) { const k = Math.floor(o.xy[0] / CEL) + '_' + Math.floor(o.xy[1] / CEL); let L = C.guiaCel.get(k); if (!L) C.guiaCel.set(k, L = []); L.push(o); }
        C.guiaCerca = (X, Y, r) => { const out = [], a0 = Math.floor((X - r) / CEL), a1 = Math.floor((X + r) / CEL), b0 = Math.floor((Y - r) / CEL), b1 = Math.floor((Y + r) / CEL);
          for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const o of (C.guiaCel.get(a + '_' + b) || [])) { const d = Math.hypot(o.xy[0] - X, o.xy[1] - Y); if (d <= r) out.push([d, o]); } return out.sort((p, q) => p[0] - q[0]); }; } } catch (e) { C.errorGuia = String(e).slice(0, 200); }
    DONDE = new Map(); for (const [paq, idx] of Object.entries(M.paquetes)) for (const [k, v] of Object.entries(idx)) DONDE.set(k, [paq, v[0], v[1]]);
    A = RED.aristas.map((a, i) => { const D = [0]; for (let k = 1; k < a.p.length; k++) D.push(D[k - 1] + Math.hypot(a.p[k][0] - a.p[k - 1][0], a.p[k][1] - a.p[k - 1][1])); return { i, P: a.p, D, L: D[D.length - 1] }; });
    for (const e of A) { const P = e.P; for (let i = 0; i < P.length - 1; i++) { const s = [P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], ANCHO[P[i][3]] || 3, P[i][3]];
      const x0 = Math.floor((Math.min(s[0], s[3]) - MARG) / PZ), x1 = Math.floor((Math.max(s[0], s[3]) + MARG) / PZ), y0 = Math.floor((Math.min(s[1], s[4]) - MARG) / PZ), y1 = Math.floor((Math.max(s[1], s[4]) + MARG) / PZ);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const k = gx + '_' + gy; if (!SEGS.has(k)) SEGS.set(k, []); SEGS.get(k).push(s); } } }
    for (const a of RED.aristas) for (const [k, i] of [[a.a, 0], [a.b, a.p.length - 1]]) { const p = a.p[i], w = ANCHO[p[3]] || 3, o = NUDOS.get(String(k)); const gk = GRUPO[p[3]] || 'asf'; if (!o) NUDOS.set(String(k), { x: p[0], y: p[1], z: p[2], w, n: 1, gs: new Set([gk]) }); else { o.n++; if (w > o.w) o.w = w; o.gs.add(gk); } }   /* R30: se guarda el firme de cada calle que llega al cruce */
    PLAN_MEDIO = new Set(M.medio.map(c => c[0] + '_' + c[1])); PLAN_CERCA = new Set(M.cerca.map(c => c[0] + '_' + c[1])); PLAN_LEJOS = new Set(M.lejos);
    G = new THREE.Group(); G.name = 'mundoC5'; C.G = G; C.listo = true; })(); return C.prom; };
  // ---- puntos de la carretera C5 (para que la ruta vaya exactamente por ella) ----
  C.ll = (X, Y) => [M.origen[0] + Y / M.ky, M.origen[1] + X / M.kx];
  C.xy = (la, lo) => [(lo - M.origen[1]) * M.kx, (la - M.origen[0]) * M.ky];   /* R14 */
  /* R15 · la altura del suelo QUE SE VE (rejilla de 5 m con la carretera y el agua encajadas, los mismos triángulos que la malla de cerca),
     para apoyar gente, bancos, farolas y carteles. Se prepara al montar la ruta: las rejillas de 1 km a menos de 300 m de ella */
  const SUE = new Map();
  C.prepararSuelo = async pts => { const ks = new Set(); for (const [x, y] of pts) for (const dx of [-300, 0, 300]) for (const dy of [-300, 0, 300]) ks.add(Math.floor((x + dx) / 1000) + '_' + Math.floor((y + dy) / 1000));
    for (let i = 0; i < pts.length; i += 150) { try { await aguaZona(pts[i][0], pts[i][1]); } catch (e) {} }
    for (const k of ks) if (!SUE.has(k) && PLAN_CERCA.has(k)) { const g = await rejilla('c' + k); SUE.set(k, g ? { z: g.z, p: new Map() } : null); } };
  let TRS = null; C.aC5s = (x, z) => { if (!TRS || TRS.f !== v3.aXZ) { const o = v3.aXZ(M.origen[0], M.origen[1]), ex = v3.aXZ(M.origen[0], M.origen[1] + 1 / M.kx), ny = v3.aXZ(M.origen[0] + 1 / M.ky, M.origen[1]); TRS = { f: v3.aXZ, ox: o.x, oz: o.z, sx: ex.x - o.x, sz: -(ny.z - o.z) }; }
    return [(x - TRS.ox) / TRS.sx, -(z - TRS.oz) / TRS.sz]; };   /* como C.aC5, pero sin esperar a que el mundo esté colocado en la escena */
  C.sueloC5 = (x, y) => { const ix = Math.floor(x / 1000), iy = Math.floor(y / 1000), s = SUE.get(ix + '_' + iy); if (!s) return null;
    const fx = (x - ix * 1000) / 5, fy = (y - iy * 1000) / 5, i = Math.min(199, Math.floor(fx)), j = Math.min(199, Math.floor(fy)), u = fx - i, v = fy - j;
    const H = (a, b) => { const kk = b * 201 + a; let h = s.p.get(kk); if (h === undefined) { h = plegar(ix * 1000 + a * 5, iy * 1000 + b * 5, s.z[kk]); s.p.set(kk, h); } return h; };
    const ha = H(i, j), hb = H(i + 1, j), hc = H(i, j + 1), hd = H(i + 1, j + 1);
    return u + v <= 1 ? ha + u * (hb - ha) + v * (hc - ha) : hd + (1 - u) * (hc - hd) + (1 - v) * (hb - hd); };
  C.tramo = (ti, f0, f1) => { const e = A && A[ti]; if (!e) return null; const d0 = f0 * e.L, d1 = f1 * e.L, out = [], sg = d1 >= d0 ? 1 : -1;
    const idx = []; for (let k = 0; k < e.D.length; k++) { const d = e.D[k]; if ((sg > 0 && d > d0 + 0.5 && d < d1 - 0.5) || (sg < 0 && d < d0 - 0.5 && d > d1 + 0.5)) idx.push(k); } if (sg < 0) idx.reverse();
    for (const k of idx) { const p = e.P[k], [la, lo] = C.ll(p[0], p[1]); out.push([+la.toFixed(7), +lo.toFixed(7), +p[2].toFixed(2), p[3]]); } return out; };   /* R12: 4.º dato = firme */
  /* encaja un punto en la carretera C5 más cercana (≤ 15 m): para que las rutas del catálogo vayan por el mundo C5 */
  C.ajustar = (la, lo, lim) => { if (!M) return null; const X = (lo - M.origen[1]) * M.kx, Y = (la - M.origen[0]) * M.ky, k = Math.floor(X / PZ) + '_' + Math.floor(Y / PZ);
    const L = hashPieza(k).get(Math.floor(X / HC) * 100003 + Math.floor(Y / HC)); if (!L) return null; let best = null, bd = lim || 15;
    for (const s of L) { const dx = s[3] - s[0], dy = s[4] - s[1], l2 = dx * dx + dy * dy || 1; let t = ((X - s[0]) * dx + (Y - s[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s[0] + dx * t, py = s[1] + dy * t, d = Math.hypot(X - px, Y - py); if (d < bd) { bd = d; best = [px, py, s[2] + (s[5] - s[2]) * t]; } }
    if (!best) return null; const [a, b] = C.ll(best[0], best[1]); return { lat: a, lon: b, ele: best[2], d: bd }; };
  C.alturaEn = (la, lo) => { if (!M) return null; const X = (lo - M.origen[1]) * M.kx, Y = (la - M.origen[0]) * M.ky, c = carreteraCerca(X, Y); return c && c.d < 2.5 ? c.z : null; };
  // ---- agua (R11): láminas con su nivel IGN y cauces con ancho y fondo; por piezas de 20 km ----
  const AG = { indice: null, piezas: new Map(), lam: new Map(), porPieza: new Map(), dibujadas: new Map(), mat: null, matR: null };
  async function aguaIndice() { if (AG.indice) return AG.indice; try { AG.indice = new Set(await (await fetch(RAIZ + 'agua/indice.json')).json()); } catch (e) { AG.indice = new Set(); } return AG.indice; }
  /* R13 (Carlos: «los ríos igual necesitan el mismo suavizado»): el cauce sale del relieve en una rejilla de 15 m y va a escalones.
     Media de 5 puntos (unos 60 m) y dos pasadas de recorte de esquinas: curva continua, mismos extremos; el fondo sigue bajando */
  function suaveCauce(P) { if (!P || P.length < 4) return P; const n = P.length;
    let Q = P.map((p, i) => { const r = Math.min(2, i, n - 1 - i); let x = 0, y = 0, z = 0, m = 0; for (let k = i - r; k <= i + r; k++) { x += P[k][0]; y += P[k][1]; z += P[k][2]; m++; } return [x / m, y / m, z / m]; });
    for (let pas = 0; pas < 2; pas++) { const R = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1];
        R.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75]); }
      R.push(Q[Q.length - 1]); Q = R; }
    return Q; }
  function aguaPieza(k) { if (AG.piezas.has(k)) return AG.piezas.get(k); const pr = (async () => { const ind = await aguaIndice(); if (!ind.has(k)) return null;
      try { const d = await (await fetch(RAIZ + 'agua/' + k + '.json')).json();
        for (const l of d.laminas) if (!AG.lam.has(l.id)) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of l.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } l.bb = [x0, y0, x1, y1]; AG.lam.set(l.id, l); }
        for (const c of d.cauces) if (!AG.lam.has(c.id)) { c.p = suaveCauce(c.p); AG.lam.set(c.id, c); }   /* R13: sin los escalones de la rejilla de 15 m */
        return d; } catch (e) { return null; } })(); AG.piezas.set(k, pr); return pr; }
  async function aguaZona(x, y) { const L = 20000, a = Math.floor(x / L), b = Math.floor(y / L), esp = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) esp.push(aguaPieza((a + dx) + '_' + (b + dy))); await Promise.all(esp); }
  // índice por pieza de 4 km: láminas que la tocan y tramos de cauce en celdas de 25 m
  function aguaDe(k) { if (AG.porPieza.has(k)) return AG.porPieza.get(k); const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ - 60, y0 = iy * PZ - 60, x1 = (ix + 1) * PZ + 60, y1 = (iy + 1) * PZ + 60;
    const lam = [], celdas = new Map(), CC = 25;
    for (const o of AG.lam.values()) { if (o.bb) { if (o.bb[2] < x0 || o.bb[0] > x1 || o.bb[3] < y0 || o.bb[1] > y1) continue; lam.push(o); continue; }
      const P = o.p; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) continue;
        const sg = [a[0], a[1], a[2], b[0], b[1], b[2], o.w], m = o.w + 10;
        for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / CC); gx <= Math.floor((Math.max(a[0], b[0]) + m) / CC); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - m) / CC); gy <= Math.floor((Math.max(a[1], b[1]) + m) / CC); gy++) { const kk = gx * 100003 + gy; let Lc = celdas.get(kk); if (!Lc) celdas.set(kk, Lc = []); Lc.push(sg); } } }
    const o = { lam, celdas }; AG.porPieza.set(k, o); return o; }
  function dentroPol(x, y, P) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  function enLamina(x, y, l) { if (x < l.bb[0] || x > l.bb[2] || y < l.bb[1] || y > l.bb[3] || !dentroPol(x, y, l.p)) return false; for (const h of (l.h || [])) if (dentroPol(x, y, h)) return false; return true; }
  // el terreno bajo el agua: dentro de una lámina, 0,8 m bajo su nivel; en un cauce, 0,4 m bajo su fondo (con talud de 8 m)
  function plegarAgua(x, y, h) { const W = aguaDe(Math.floor(x / PZ) + '_' + Math.floor(y / PZ));
    for (const l of W.lam) if (enLamina(x, y, l)) { h = Math.min(h, l.z - 0.8); break; }
    const Lc = W.celdas.get(Math.floor(x / 25) * 100003 + Math.floor(y / 25)); if (!Lc) return h;
    for (const s2 of Lc) { const dx = s2[3] - s2[0], dy = s2[4] - s2[1], l2 = dx * dx + dy * dy || 1; let t = ((x - s2[0]) * dx + (y - s2[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s2[0] - dx * t, y - s2[1] - dy * t), zc = s2[2] + (s2[5] - s2[2]) * t, w = s2[6];
      if (d <= w + 0.5) h = Math.min(h, zc - 0.4); else if (d < w + 8) { let u = (d - w - 0.5) / 7.5; u = u * u * (3 - 2 * u); h = Math.min(h, (zc - 0.4) * (1 - u) + h * u); } }
    return h; }
  function matAgua() { if (!AG.mat) { AG.mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x3b6e8c).multiplyScalar(C.luz * 1.15), toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); } return AG.mat; }
  // dibujo del agua de una pieza de 4 km: las láminas una sola vez (aunque toquen varias piezas) y las cintas de los cauces que caen dentro
  function hacerAgua(k, grupo) { const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ, y0 = iy * PZ, W = aguaDe(k), dentro = (x, y) => x >= x0 - 6 && x < x0 + PZ + 6 && y >= y0 - 6 && y < y0 + PZ + 6;
    for (const l of W.lam) { if (AG.dibujadas.has(l.id)) { AG.dibujadas.get(l.id).n++; continue; }
      const sh = new THREE.Shape(l.p.map(([x, y]) => new THREE.Vector2(x, y))); for (const hh of (l.h || [])) sh.holes.push(new THREE.Path(hh.map(([x, y]) => new THREE.Vector2(x, y))));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, matAgua()); m.position.y = l.z; m.userData.lam = l.id; G.add(m); AG.dibujadas.set(l.id, { m, n: 1 }); }
    const pos = [], idx = [];
    for (const o of AG.lam.values()) { if (o.bb) continue; const P = o.p; let tira = []; const cerrar = () => { if (tira.length > 1) { const base = pos.length / 3; tira.forEach(([p, nx, ny], i) => { pos.push(p[0] + nx, p[2] - 0.15, -(p[1] + ny), p[0] - nx, p[2] - 0.15, -(p[1] - ny)); if (i < tira.length - 1) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); } tira = []; };
      for (let i = 0; i < P.length; i++) { const p = P[i]; if (!dentro(p[0], p[1])) { cerrar(); continue; } const q = P[Math.min(P.length - 1, i + 1)], a = P[Math.max(0, i - 1)]; const dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1; tira.push([p, -dy / l * o.w, dx / l * o.w]); }
      cerrar(); }
    if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, matAgua()); grupo.add(m); }
    grupo.userData.lams = W.lam.map(l => l.id); }
  function soltarAgua(grupo) { for (const id of ((grupo && grupo.userData.lams) || [])) { const o = AG.dibujadas.get(id); if (!o) continue; if (--o.n <= 0) { G.remove(o.m); o.m.geometry.dispose(); AG.dibujadas.delete(id); } } }
  C.agua = AG;
  // ---- rejillas ----
  function paquete(nom) { if (!PAQ.has(nom)) { PAQ.set(nom, fetch(RAIZ + 'paq/' + nom).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); if (PAQ.size > 16) PAQ.delete(PAQ.keys().next().value); } return PAQ.get(nom); }
  async function rejilla(clave) { const d = DONDE.get(clave); if (!d) return null; const buf = await paquete(d[0]); if (!buf) return null;
    const bmp = await createImageBitmap(new Blob([buf.slice(d[1], d[1] + d[2])], { type: 'image/png' })), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data, h = new Float32Array(c.width * c.height);
    for (let i = 0; i < h.length; i++) h[i] = (px[i * 4] * 65536 + px[i * 4 + 1] * 256 + px[i * 4 + 2]) / 256 - 32768;
    if (clave[0] === 'c' && c.width === 201) alisarCiudad(clave.slice(1), h);   /* R24 (Carlos: «en Madrid… alisar el terreno»): el relieve trae escalones de ~20 m que en la ciudad, sobre pavimento, se ven como ondas */
    return { w: c.width, h: c.height, z: h }; }
  function alisarCiudad(k, h) { const [ix, iy] = k.split('_').map(Number), N = 201, B = 3; if (!isFinite(ix) || !isFinite(iy)) return;
    const den = new Uint8Array(N * N); let hay = 0; for (let j = B; j < N - B; j++) for (let i = B; i < N - B; i++) if (enCiudad(ix * 1000 + i * 5, iy * 1000 + j * 5)) { den[j * N + i] = 1; hay++; }
    if (!hay) return; let z = h;
    for (let pase = 0; pase < 3; pase++) { const o = z.slice(); for (let j = B; j < N - B; j++) for (let i = B; i < N - B; i++) { const q = j * N + i; if (!den[q]) continue; let s2 = 0, n2 = 0; for (let dj = -B; dj <= B; dj++) for (let di = -B; di <= B; di++) { s2 += z[q + dj * N + di]; n2++; } o[q] = s2 / n2; } z = o; }
    h.set(z); }
  function hashPieza(k) { if (HLOC.has(k)) return HLOC.get(k); const H = new Map(); for (const s of (SEGS.get(k) || [])) {
      const x0 = Math.floor((Math.min(s[0], s[3]) - MARG) / HC), x1 = Math.floor((Math.max(s[0], s[3]) + MARG) / HC), y0 = Math.floor((Math.min(s[1], s[4]) - MARG) / HC), y1 = Math.floor((Math.max(s[1], s[4]) + MARG) / HC);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const kk = gx * 100003 + gy; let L = H.get(kk); if (!L) H.set(kk, L = []); L.push(s); } }
    HLOC.set(k, H); return H; }
  function carreteraCerca(x, y, sinPuente) { const k = Math.floor(x / PZ) + '_' + Math.floor(y / PZ); const L = hashPieza(k).get(Math.floor(x / HC) * 100003 + Math.floor(y / HC)); if (!L) return null; let best = null, bd = 1e9;
    for (const s of L) { if (sinPuente && (s[7] === 3 || s[7] === 5)) continue; const dx = s[3] - s[0], dy = s[4] - s[1], l2 = dx * dx + dy * dy || 1; let t = ((x - s[0]) * dx + (y - s[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t); if (d < bd) { bd = d; best = { d, z: s[2] + (s[5] - s[2]) * t, w: s[6], sup: s[7] }; } } return best; }
  /* R20j (Carlos: «las escaleras cuando la casa queda elevada quedan fatal, ¿se puede hacer en el terreno una explanada en el punto más bajo para que la casa encaje sin escaleras?»):
     explanadas bajo las casas. Cada una: rectángulo (centro, eje, medias medidas) a una altura; dentro, el suelo a esa altura; alrededor, talud de 45° que sólo REBAJA (no rellena) en 6 m. Nunca bajo la carretera */
  const PADS = new Map(), PADC = 40, TAL_P = 4; let nPads = 0;
  function padAltura(x, y, h) { if (!nPads) return h; const L = PADS.get(Math.floor(x / PADC) * 100003 + Math.floor(y / PADC)); if (!L) return h;
    /* R21k (Carlos: «o hacemos rebajes mayores o cambiamos de criterio y lo que hay que hacer es rellenar el terreno desde el punto más alto»): la explanada está a la altura de la casa;
       alrededor, terraplén que RELLENA lo que queda más bajo y talud que rebaja lo que queda más alto, los dos con pendiente 0,6 en 8 m */
    /* R21t (Carlos: «plataformas paralelas a la carretera: primera fila a la altura de la carretera; en ladera, segunda fila en otra plataforma; entre ellas muro de piedra»):
       las plataformas «bancal» dejan el suelo PLANO a su altura; si un punto cae en varias, manda la casa más cercana; fuera de ellas el terreno no se toca (el escalón lo tapa el muro) */
    { let bq = null, bd = 1e9; for (const p of L) { if (!p.bancal) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux; if (Math.abs(a) > p.ha || Math.abs(b) > p.hb) continue;
        const dc = Math.hypot(Math.max(0, Math.abs(a) - p.ha0), Math.max(0, Math.abs(b) - p.hb0)); if (dc < bd) { bd = dc; bq = p; } }
      const cR = carreteraCerca(x, y), junto = !!(cR && cR.d < cR.w + 6);   /* R21u (Carlos: plataforma tapando la calzada): la malla va cada 5 m; un punto subido junto a la calzada tiende un triángulo por ENCIMA del asfalto. A menos de 6 m de una calzada la plataforma sólo puede BAJAR el terreno */
      if (bq && bq.hueco) return Math.min(h, bq.h);   /* R23: hueco bajo el puente: aquí sí se baja el suelo bajo la calzada (la calzada es su propia malla y queda como tablero) */
      if (bq) { if (cR && cR.d < cR.w + 0.3) return h; if (C.protegerRuta && TRS) { const sx = TRS.ox + x * TRS.sx, sz = TRS.oz - y * TRS.sz; if (C.protegerRuta(sx, sz)) return h; } return Math.min(h, bq.h); }   /* R21u (Carlos: «en la plaza no puede haber una elevación»): la plataforma sólo REBAJA, nunca rellena; por el lado bajo asoma el zócalo de la casa */
      /* R21t-b: escalón pequeño (menos de 1,2 m): rampa suave de tierra en 6 m alrededor, sin muro; si es mayor, el terreno no se toca y lo cierra el muro de piedra */
      let rq = null, rd = 1e9; for (const p of L) { if (!p.bancal) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux, d = Math.hypot(Math.max(0, Math.abs(a) - p.ha), Math.max(0, Math.abs(b) - p.hb)); if (d < 6 && d < rd) { rd = d; rq = p; } }
      if (rq && (Math.abs(h - rq.h) < 1.2 || L.some(q => q !== rq && q.bancal && Math.abs(q.h - rq.h) < 2.5 && Math.hypot(q.x - rq.x, q.y - rq.y) < Math.max(rq.ha, rq.hb) + Math.max(q.ha, q.hb) + 8 && Math.abs(h - q.h) < Math.abs(h - rq.h) + 2.5))) {   /* R21t-d: entre casas de la misma manzana, rampa aunque el escalón con el monte sea mayor */ const c = carreteraCerca(x, y); if (!(c && c.d < c.w + 0.3)) { const r = rq.h + (h - rq.h) * rd / 6; return Math.min(h, r); } } }
    let dentro = null, sube = -Infinity, baja = Infinity, corte = Infinity; for (const p of L) { const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux, ea = Math.max(0, Math.abs(a) - p.ha), eb = Math.max(0, Math.abs(b) - p.hb), d = Math.hypot(ea, eb);
      if (p.corteSolo) { if (d < 3) corte = Math.min(corte, p.h + d * 1.0); continue; }   /* R21s (Carlos: «quitar monte a los lados de la casa para no dejar ventanas tapadas»): sólo se REBAJA lo que queda más alto que la casa, en 3 m alrededor con talud 1:1; nunca se rellena */
      if (d === 0) dentro = dentro == null ? p.h : Math.max(dentro, p.h); else if (d < TAL_P) { sube = Math.max(sube, p.h - d * 0.6); baja = Math.min(baja, p.h + d * 0.6); } }
    if (dentro == null && sube === -Infinity && corte === Infinity) return h; const c = carreteraCerca(x, y); if (c && c.d < c.w + 6) return h;   /* R21q (Carlos: «no puede haber este muro en una calle de pueblo»): junto a las calles (6 m) el terreno no se toca: si no, salían dientes junto al asfalto */
    /* R21n (Carlos: «la carretera se rompe… una losa gris lisa tapa la carretera y al ciclista»): la calzada de TU ruta se respeta siempre, aunque esa carretera del mundo aún no esté cargada */
    if (C.protegerRuta && TRS) { const sx = TRS.ox + x * TRS.sx, sz = TRS.oz - y * TRS.sz; if (C.protegerRuta(sx, sz)) return h; }
    if (dentro == null && sube === -Infinity) return corte < h ? Math.max(h - 3, corte) : h;   /* R21s: rebaje de como mucho 3 m */
    const r = dentro != null ? dentro : Math.min(Math.max(h, sube), Math.max(baja, sube));
    return Math.max(h - 1, Math.min(h + 1, r)); }   /* R21q (pueblo real): el terreno se retoca como mucho 1 m (lo demás lo tapa el zócalo o queda metido en la cuesta) */   /* R21n: como mucho 3,5 m arriba o abajo (los taludes enormes de las naves en cuesta daban triángulos negros) */
  /* R21e (Carlos: «atravesando edificio»): ¿cae este punto de la escena sobre una carretera del mundo C5 (no sólo la de tu ruta)? Los túneles no cuentan */
  C.enCarretera = (x, z, holg) => { if (!C.aC5s || !M) return false; const [X, Y] = C.aC5s(x, z), c = carreteraCerca(X, Y); return !!c && c.sup !== 5 && c.d < c.w + (holg || 0); };
  /* R21t: la calle más cercana a un punto de la escena: cuánto falta hasta su borde (m) y su altura */
  C.calleInfo = (x, z) => { if (!C.aC5s || !M) return null; const [X, Y] = C.aC5s(x, z), [X1, Y1] = C.aC5s(x + 1, z), lu = Math.hypot(X1 - X, Y1 - Y) || 1, c = carreteraCerca(X, Y, true); if (!c || c.sup === 5) return null; return { dist: (c.d - c.w) / lu, z: c.z }; };
  C.allanar = L => { if (!L || !L.length || !C.aC5s) return 0; const tocados = new Map(); (C.padsHechos = C.padsHechos || []).push(...L.slice(0, 400));
    for (const q of L) { const [X, Y] = C.aC5s(q.x, q.z), [X1, Y1] = C.aC5s(q.x + q.ux, q.z + q.uz), lu = Math.hypot(X1 - X, Y1 - Y) || 1, ux = (X1 - X) / lu, uy = (Y1 - Y) / lu;
      const p = { x: X, y: Y, ux, uy, ha: q.ha * lu, hb: q.hb * lu, h: q.h, corteSolo: !!q.corteSolo, bancal: !!q.bancal, hueco: !!q.hueco, via: !!q.via, ha0: (q.ha0 || 0) * lu, hb0: (q.hb0 || 0) * lu }, R = Math.hypot(p.ha, p.hb) + TAL_P + (p.via ? 16 : 0); nPads++;
      for (let gx = Math.floor((X - R) / PADC); gx <= Math.floor((X + R) / PADC); gx++) for (let gy = Math.floor((Y - R) / PADC); gy <= Math.floor((Y + R) / PADC); gy++) { const kk = gx * 100003 + gy; let A = PADS.get(kk); if (!A) PADS.set(kk, A = []); A.push(p); }
      // lo ya dibujado (rejillas de 5 m de cerca) y la altura en memoria
      for (let ix = Math.floor((X - R) / 1000); ix <= Math.floor((X + R) / 1000); ix++) for (let iy = Math.floor((Y - R) / 1000); iy <= Math.floor((Y + R) / 1000); iy++) { const k = ix + '_' + iy, m = CER.get(k), su = SUE.get(k);
        const i0 = Math.max(0, Math.floor((X - R - ix * 1000) / 5)), i1 = Math.min(200, Math.ceil((X + R - ix * 1000) / 5)), j0 = Math.max(0, Math.floor((Y - R - iy * 1000) / 5)), j1 = Math.min(200, Math.ceil((Y + R - iy * 1000) / 5));
        if (su && su.p) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) su.p.delete(j * 201 + i);
        if (m && m.isMesh) { const pa = m.geometry.attributes.position, A = pa.array; let n = 0;
          let BI = m.userData.bordeIdx; if (!BI) { BI = m.userData.bordeIdx = new Map(); const nx = 201, ny = 201, L = []; for (let i = 0; i < nx; i++) L.push(i); for (let j = 1; j < ny; j++) L.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) L.push((ny - 1) * nx + i); for (let j = ny - 2; j > 0; j--) L.push(j * nx); L.forEach((v, k) => BI.set(v, k)); BI.nb = L.length; }
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = j * 201 + i, o = v * 3, h0 = A[o + 1], h1 = padAltura(ix * 1000 + i * 5, iy * 1000 + j * 5, h0); if (Math.abs(h1 - h0) > 0.01) { A[o + 1] = h1; n++;
              const k = BI.get(v); if (k !== undefined) { const b0 = (201 * 201 + k) * 3, b1 = (201 * 201 + BI.nb + k) * 3; A[b1 + 1] += h1 - A[b0 + 1]; A[b0 + 1] = h1; } } }   /* R21b (Carlos: «hay una raya ahí»): la faldilla del borde baja con su vértice; si no, asomaba como una raya */
          if (n) tocados.set(m, (tocados.get(m) || 0) + n); } } }
    for (const q of L) { if (!q.via) continue; const [X, Y] = C.aC5s(q.x, q.z), R = 40; for (let ix = Math.floor((X - R) / 1000); ix <= Math.floor((X + R) / 1000); ix++) for (let iy = Math.floor((Y - R) / 1000); iy <= Math.floor((Y + R) / 1000); iy++) {
        const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)), t = md && md.userData && md.userData.trozos ? md.userData.trozos.get(ix + '_' + iy) : null; if (!t || !t.isMesh) continue; const P = t.geometry.attributes.position, A = P.array; let n = 0;
        for (let v = 0; v < P.count; v++) { const x = A[v * 3], y = -A[v * 3 + 2]; if (Math.abs(x - X) > R || Math.abs(y - Y) > R) continue; const h1 = padGrueso(x, y, A[v * 3 + 1]); if (h1 < A[v * 3 + 1] - 0.01) { A[v * 3 + 1] = h1; n++; } }
        if (n) tocados.set(t, (tocados.get(t) || 0) + n); } }   /* R26: la trinchera de la vía también en las piezas de media distancia ya dibujadas */
    for (const m of tocados.keys()) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
    let t = 0; for (const n of tocados.values()) t += n; return t; };
  function plegar(x, y, h) { return padAltura(x, y, plegar0(x, y, h)); }
  function plegar0(x, y, h) { h = plegarAgua(x, y, h); let c = carreteraCerca(x, y); if (!c || c.sup === 5) return h;
    if (c.sup === 3) { const n = carreteraCerca(x, y, true); if (n && n.d < n.w + 1.2 + TALUD) c = n; else return Math.min(h, c.z - 4 + Math.max(0, c.d - c.w - 6) * 0.7); }
    const nucleo = c.w + 1.2; if (c.d <= nucleo) return c.z - 0.12;   /* carretera manda sobre el agua */ if (c.d >= nucleo + TALUD) return h; let t = (c.d - nucleo) / TALUD; t = t * t * (3 - 2 * t); return (c.z - 0.12) * (1 - t) + h * t; }
  /* R26 (Carlos: «falta la vía y la catenaria»): las piezas de media distancia (puntos cada 25 m) no recogían la trinchera de 9 m de la vía y la tapaban; ahí el terreno baja a la vía en 12 m más a cada lado */
  function padGrueso(x, y, h) { if (!nPads) return h; const L = PADS.get(Math.floor(x / PADC) * 100003 + Math.floor(y / PADC)); if (!L) return h; let r = h;
    for (const p of L) { if (!p.via) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux; if (Math.abs(a) < p.ha + 12 && Math.abs(b) < p.hb + 12) r = Math.min(r, p.h); } return r; }
  function plegarGrueso(x, y, h) { return padGrueso(x, y, plegarGrueso0(x, y, h)); }
  function plegarGrueso0(x, y, h) { h = plegarAgua(x, y, h); let c = carreteraCerca(x, y); if (!c || c.sup === 5) return h;
    if (c.sup === 3) { const n = carreteraCerca(x, y, true); if (n && n.d < n.w + 25) c = n; else return Math.min(h, c.z - 4 + Math.max(0, c.d - c.w - 25) * 0.5); }
    return Math.min(plegar(x, y, h), c.z - 0.6 + Math.max(0, c.d - c.w - 25) * 0.5); }
  // ---- mallas (idénticas a la C5) ----
  const fotograma = () => new Promise(r => requestAnimationFrame(r));
  /* R19 · usos del suelo (CORINE 2018 + OSM + especie por altitud, con correcciones puntuales encima): el color del terreno según lo que hay y la estación */
  const US = { ind: null, p: new Map(), est: null };
  async function usosIndice() { if (US.ind) return US.ind; try { const d = await (await fetch(RAIZ + 'usos/indice.json')).json(); US.ind = new Set(d.piezas); } catch (e) { US.ind = new Set(); } return US.ind; }
  function usoPieza(k) { if (US.p.has(k)) return US.p.get(k); const pr = (async () => { const ind = await usosIndice(); if (!ind.has(k)) return null;
      try { const b = await (await fetch(RAIZ + 'usos/' + k + '.png')).blob(), bmp = await createImageBitmap(b), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(c.width * c.height);
        for (let i = 0; i < d.length; i++) d[i] = px[i * 4]; const o = { d, w: c.width }; US.p.set(k, o); return o; } catch (e) { C.errorUsos = String(e).slice(0, 200); return null; } })();
    US.p.set(k, pr); return pr; }
  async function usosZona(x, y) { const a = Math.floor(x / 20000), b = Math.floor(y / 20000), L = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) L.push(usoPieza((a + dx) + '_' + (b + dy))); await Promise.all(L); }
  function claseEn(x, y) { const a = Math.floor(x / 20000), b = Math.floor(y / 20000), o = US.p.get(a + '_' + b); if (!o || !o.d) return 0;
    const i = Math.min(800, Math.max(0, Math.round((x - a * 20000) / 25))), j = Math.min(800, Math.max(0, Math.round((y - b * 20000) / 25))); return o.d[j * 801 + i]; }
  C.claseEn = claseEn;
  /* paleta por estación: [primavera, verano, otoño, invierno] */
  /* paleta por estación [primavera, verano, otoño, invierno] (decidido con Carlos, 1-dic):
     pastos verdes en invierno y primavera (en primavera con flores), secos en verano; caducos de colores en otoño y pelados en invierno; pinos y encinas siempre verdes */
  const PAL = { 1: [[.66, .60, .56]], 2: [[.62, .60, .60]],
    3: [[.44, .66, .24], [.90, .76, .40], [.62, .47, .33], [.46, .58, .30]],      // cereal: verde, dorado, arado, sembrado
    4: [[.36, .66, .24], [.44, .66, .26], [.56, .58, .30], [.42, .56, .30]],      // huerta / regadío
    5: [[.58, .58, .36], [.68, .60, .40], [.60, .56, .38], [.56, .54, .38]],      // olivar / viña (tierra con matas)
    6: [[.36, .68, .22], [.78, .70, .38], [.44, .64, .26], [.38, .60, .28]],      // pradera
    7: [[.46, .68, .26], [.84, .74, .42], [.56, .64, .32], [.46, .60, .30]],      // pastizal
    8: [[.40, .52, .28], [.56, .54, .34], [.48, .48, .30], [.42, .48, .32]],      // matorral
    9: [[.24, .38, .18]],                                                            // encinar (siempre verde)
    10: [[.42, .64, .24], [.80, .70, .40], [.54, .62, .32], [.44, .60, .30]],     // dehesa (pasto bajo encinas)
    11: [[.36, .60, .20], [.26, .48, .18], [.74, .50, .18], [.48, .40, .32]],     // robledal: verde, verde oscuro, ocre-naranja, pelado
    12: [[.36, .60, .20], [.26, .48, .18], [.74, .50, .18], [.48, .40, .32]],
    13: [[.16, .32, .16], [.16, .31, .16], [.16, .31, .16], [.15, .29, .17]],    // pino silvestre
    14: [[.24, .38, .18], [.26, .38, .18], [.25, .37, .18], [.23, .35, .19]],    // pinar bajo
    15: [[.26, .48, .20], [.22, .42, .18], [.52, .44, .20], [.30, .34, .24]],    // mixto
    16: [[.34, .64, .24], [.32, .56, .22], [.82, .70, .20], [.50, .46, .36]],     // ribera: chopos amarillos en otoño
    17: [[.56, .54, .51]], 18: [[.48, .60, .34], [.70, .66, .44], [.58, .58, .40], [.55, .58, .40]],
    19: [[.30, .42, .45]], 20: [[.34, .62, .26], [.40, .58, .28], [.48, .54, .28], [.36, .54, .30]] };
  const FLORES = new Set([6, 7, 10, 18, 20]), FLOR = [[.95, .85, .25], [.95, .95, .92], [.66, .45, .80], [.90, .60, .25]];
  function estacionN() { let m = new Date().getMonth(); try { if (typeof mesDeEstacion === 'function') m = mesDeEstacion(); } catch (e) {} return m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; }
  const ruido = (x, y) => { const s = Math.sin(x * 0.0123 + y * 0.0457) * 43758.5453 + Math.sin(x * 0.031 - y * 0.017) * 12345.67; return s - Math.floor(s); };
  /* 2-dic (Carlos: «vestir nuestros paisajes… suelo con textura»): dentro de los pueblos el suelo no es gris: entre casas hay patios de tierra, hierba, huertos y eras, en manchas */
  const URB = [[[.56, .49, .37], [.62, .54, .40], [.58, .50, .38], [.54, .48, .37]], [[.44, .58, .28], [.70, .63, .40], [.54, .58, .32], [.46, .54, .32]], [[.36, .56, .24], [.40, .56, .26], [.48, .52, .30], [.44, .48, .32]], [[.64, .58, .46], [.70, .63, .48], [.66, .60, .47], [.62, .57, .46]]];
  /* R24 (Carlos: «pavimentado en ciudades - Madrid, Segovia, en núcleo urbano, que no tengan campo en mitad de las calles»): en las 46 ciudades grandes, el suelo urbano es pavimento (asfalto y losa de granito en manchas); parques y descampados siguen con su color */
  let NUC = null; const PAV = [[.44, .45, .47], [.60, .59, .56], [.52, .52, .52]];
  function nucleos() { if (NUC) return NUC; const L = window.RECURSOS_SIM && RECURSOS_SIM.nucleosGrandes; if (!L || !C.aC5s || typeof v3 === 'undefined' || !v3.aXZ) return null;
    try { NUC = L.map(([n, la, lo, pop]) => { const q = v3.aXZ(la, lo), [X, Y] = C.aC5s(q.x, q.z), q2 = v3.aXZ(la + 0.001, lo), [X2, Y2] = C.aC5s(q2.x, q2.z), lu = Math.hypot(X2 - X, Y2 - Y) / 111; return { x: X, y: Y, r2: Math.pow((pop > 1e6 ? 12000 : pop > 1e5 ? 3500 : pop > 4e4 ? 2500 : 1800) * lu, 2) }; }); } catch (e) { NUC = null; } return NUC; }
  const enCiudad = (x, y) => { const N = nucleos(); if (!N) return false; for (const c of N) if ((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) < c.r2) return true; return false; };
  C.enCiudadXZ = (x, z) => { if (!C.aC5s) return false; const [X, Y] = C.aC5s(x, z); return enCiudad(X, Y); };
  function colorDe(cl, est, x, y) { if ((cl === 1 || cl === 2) && x != null && enCiudad(x, y)) { const q = ruido(x * 0.02 + 5.3, y * 0.02 - 2.1); return PAV[q < 0.45 ? 0 : q < 0.8 ? 1 : 2]; }
    if ((cl === 1 || cl === 2) && x != null) { const q = ruido(x * 0.013 + 3.1, y * 0.013 - 1.7), q2 = ruido(x * 0.05, y * 0.05), L = cl === 2 ? URB[q < 0.6 ? 3 : 0] : URB[q < 0.38 ? 0 : q < 0.72 ? 1 : q2 < 0.5 ? 2 : 3]; return L[Math.min(est, 3)]; }
    const p = PAL[cl]; if (!p) return null; return p[Math.min(est, p.length - 1)]; }
  function colorSuelo(x, y, h, col, k) { const est = US.est == null ? (US.est = estacionN()) : US.est;
    /* mezcla suave entre las 4 celdas de 25 m que rodean el punto: sin escalones en los bordes de las manchas */
    const a = Math.floor(x / 20000), b = Math.floor(y / 20000), o = US.p.get(a + '_' + b); let r = 0, g = 0, bl = 0, w = 0;
    if (o && o.d) { const fx = (x - a * 20000) / 25, fy = (y - b * 20000) / 25, i0 = Math.max(0, Math.min(799, Math.floor(fx))), j0 = Math.max(0, Math.min(799, Math.floor(fy))), u = Math.min(1, Math.max(0, fx - i0)), v = Math.min(1, Math.max(0, fy - j0));
      for (const [di, dj, ww] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) { const c = colorDe(o.d[(j0 + dj) * 801 + i0 + di], est, x, y); if (!c || ww <= 0) continue; r += c[0] * ww; g += c[1] * ww; bl += c[2] * ww; w += ww; } }
    if (w < 0.05) { const t = Math.min(1, Math.max(0, (h - 500) / 1800)); r = 0.36 + 0.30 * t; g = 0.45 + 0.20 * t; bl = 0.27 + 0.33 * t; } else { r /= w; g /= w; bl /= w; }
    const n = ruido(x, y), f = 0.93 + 0.14 * n; r *= f; g *= f; bl *= f;     // un poco de variación, como el campo de verdad
    if (est === 0 && o && o.d) { const cl = o.d[Math.round((y - b * 20000) / 25) * 801 + Math.round((x - a * 20000) / 25)];   /* flores de primavera: motas de color en prados y pastos */
      if (FLORES.has(cl)) { const q = ruido(x * 3.7 + 11, y * 3.7 - 7); if (q > 0.86) { const fl = FLOR[Math.floor(ruido(x * 0.05, y * 0.05) * 4) % 4], t = (q - 0.86) / 0.14 * 0.75; r += (fl[0] - r) * t; g += (fl[1] - g) * t; bl += (fl[2] - bl) * t; } } }
    /* nieve: en invierno desde 1.600 m (±150 m según la ladera), blanco total hacia 1.750 m; en primavera, restos por encima de 2.000 m */
    const cotaN = est === 3 ? 1600 + 300 * (ruido(x * 0.0021, y * 0.0021) - 0.5) : est === 0 ? 2000 + 200 * (ruido(x * 0.004, y * 0.004) - 0.5) : 1e9, sN = Math.min(1, Math.max(0, (h - cotaN) / 150)) * (est === 0 ? Math.min(1, Math.max(0, (ruido(x * 0.05, y * 0.05) - 0.45) * 3)) : 1);
    if (sN > 0) { r += (1.42 - r) * sN; g += (1.46 - g) * sN; bl += (1.56 - bl) * sN; }   /* R19b: la nieve más luminosa que el resto (compensa el atenuador del suelo) y algo azulada en sombra */
    col[k] = r * C.luz; col[k + 1] = g * C.luz; col[k + 2] = bl * C.luz; }
  /* cambiar de estación: se vuelve a pintar el terreno ya cargado (sin rehacer mallas) */
  C.repintarSuelo = () => { US.est = estacionN(); const todas = []; for (const m of CER.values()) if (m && m.isMesh) todas.push(m);
    for (const m of MED.values()) if (m && m.isGroup) m.children.forEach(x => todas.push(x)); for (const o of LEJ.values()) if (o && o.m) todas.push(o.m);
    for (const m of todas) { const P = m.geometry.getAttribute('position'), Cc = m.geometry.getAttribute('color'); if (!P || !Cc) continue; const a = Cc.array;
      for (let q = 0; q < P.count; q++) colorSuelo(P.getX(q), -P.getZ(q), P.getY(q), a, q * 3); Cc.needsUpdate = true; } };
  setInterval(() => { try { if (US.est != null && estacionN() !== US.est) C.repintarSuelo(); } catch (e) {} }, 1500);
  /* 2-dic (Carlos: «suelo con textura»): grano de detalle sobre el color del terreno (tierra, matas pequeñas, piedrecillas), a dos escalas;
     fuerte de cerca y se apaga a lo lejos. Se calcula con la posición del mundo: no hace falta rehacer las mallas */
  let TEX_DET = null;
  function texDetalle() { if (TEX_DET) return TEX_DET; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); let sd = 7;
    const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    x.fillStyle = 'rgb(200,200,200)'; x.fillRect(0, 0, N, N);
    const punto = (px, py, r, v, a) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.globalAlpha = a; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(px + ox, py + oy, r, r * (0.6 + R() * 0.6), R() * 3, 0, Math.PI * 2); x.fill(); } };
    for (let i = 0; i < 90; i++) punto(R() * N, R() * N, 10 + R() * 26, 150 + R() * 100, 0.22);      // manchas
    for (let i = 0; i < 1400; i++) punto(R() * N, R() * N, 0.8 + R() * 2.2, R() < 0.5 ? 110 + R() * 60 : 225 + R() * 30, 0.55);   // grano
    for (let i = 0; i < 160; i++) { const px = R() * N, py = R() * N; x.globalAlpha = 0.5; x.strokeStyle = 'rgb(120,120,120)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py - 3 - R() * 5); x.stroke(); }   // briznas
    x.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return TEX_DET = t; }
  function conDetalle(m) { m.onBeforeCompile = sh => { sh.uniforms.detMap = { value: texDetalle() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPdet;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPdet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPdet;\nuniform sampler2D detMap;').replace('#include <color_fragment>', `#include <color_fragment>
        { float dCam = length(vWPdet - cameraPosition); float k = clamp(1.0 - dCam / 260.0, 0.0, 1.0);
          float a = texture2D(detMap, vWPdet.xz * 0.28).r, b = texture2D(detMap, vWPdet.xz * 0.009 + 0.37).r, k2 = clamp(1.0 - dCam / 900.0, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.55 + 0.55 * a, 0.75 * k) * mix(1.0, 0.82 + 0.22 * b, 0.5 * k2); }`); };   /* R24: la escala grande (antes cada 22 m) se veía como ondas de lejos: ahora cada 110 m, más suave y apagada a 900 m */
    m.customProgramCacheKey = () => 'sueloDet2'; return m; }
  async function malla(nx, ny, f, offset, falda) { const pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3), idx = []; let tt = performance.now();
    for (let j = 0; j < ny; j++) { if (performance.now() - tt > 5) { await fotograma(); tt = performance.now(); } for (let i = 0; i < nx; i++) { const [x, y, h] = f(i, j), k = (j * nx + i) * 3; pos[k] = x; pos[k + 1] = h; pos[k + 2] = -y;
      colorSuelo(x, y, h, col, k); } }
    await fotograma();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, b, c, b, d, c); }
    const P2 = Array.from(pos), C2 = Array.from(col), borde = [];
    for (let i = 0; i < nx; i++) borde.push(i); for (let j = 1; j < ny; j++) borde.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) borde.push((ny - 1) * nx + i); for (let j = ny - 2; j > 0; j--) borde.push(j * nx);
    const base = nx * ny, nb = borde.length;
    borde.forEach(v => { P2.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); C2.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); });
    borde.forEach(v => { P2.push(pos[v * 3], pos[v * 3 + 1] - falda, pos[v * 3 + 2]); C2.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); });
    for (let k = 0; k < nb; k++) { const a = base + k, b = base + (k + 1) % nb, a2 = base + nb + k, b2 = base + nb + (k + 1) % nb; idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P2), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C2), 3)); g.setIndex(idx); g.computeVertexNormals();
    { const nr = g.attributes.normal.array; borde.forEach((v, k) => { for (const w of [base + k, base + nb + k]) { nr[w * 3] = nr[v * 3]; nr[w * 3 + 1] = nr[v * 3 + 1]; nr[w * 3 + 2] = nr[v * 3 + 2]; } }); }
    const m = new THREE.Mesh(g, conDetalle(new THREE.MeshLambertMaterial({ vertexColors: true, toneMapped: false, polygonOffset: !!offset, polygonOffsetFactor: offset || 0, polygonOffsetUnits: (offset || 0) * 4 }))); m.receiveShadow = true; return m; }
  function quitar(m) { if (!m || !m.isObject3D) return; G.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const medCargada = (x, y) => { const m = MED.get(Math.floor(x / PZ) + '_' + Math.floor(y / PZ)); return m && m !== 'cargando'; };
  async function cargarLejos(ix, iy) { const k = ix + '_' + iy; if (LEJ.has(k)) return; LEJ.set(k, 'cargando'); await usoPieza(k); const g = await rejilla('l' + k); if (!g) { LEJ.set(k, 'nada'); return; } LEJ.set(k, { g, m: null }); await hacerLejos(k); }
  async function hacerLejos(k) { const o = LEJ.get(k); if (!o || !o.g) return; const [ix, iy] = k.split('_').map(Number);
    const m2 = await malla(101, 101, (i, j) => { const x = ix * 20000 + i * 200, y = iy * 20000 + j * 200; let h = o.g.z[j * 101 + i];
      if (medCargada(x, y)) { let dent = 1e9; const kx = Math.floor(x / PZ), ky = Math.floor(y / PZ), fx = x - kx * PZ, fy = y - ky * PZ;
        if (!MED.get((kx - 1) + '_' + ky) || MED.get((kx - 1) + '_' + ky) === 'cargando') dent = Math.min(dent, fx); if (!MED.get((kx + 1) + '_' + ky) || MED.get((kx + 1) + '_' + ky) === 'cargando') dent = Math.min(dent, PZ - fx);
        if (!MED.get(kx + '_' + (ky - 1)) || MED.get(kx + '_' + (ky - 1)) === 'cargando') dent = Math.min(dent, fy); if (!MED.get(kx + '_' + (ky + 1)) || MED.get(kx + '_' + (ky + 1)) === 'cargando') dent = Math.min(dent, PZ - fy);
        if (dent > 200) h -= 60 * Math.min(1, (dent - 200) / 800); }
      return [x, y, h]; }, 4, 80); if (o.m) quitar(o.m); o.m = m2; G.add(o.m); }
  function marcarLejos(ix, iy) { const x0 = ix * PZ - 1200, x1 = (ix + 1) * PZ + 1200, y0 = iy * PZ - 1200, y1 = (iy + 1) * PZ + 1200;
    for (let a = Math.floor(x0 / 20000); a <= Math.floor(x1 / 20000); a++) for (let b = Math.floor(y0 / 20000); b <= Math.floor(y1 / 20000); b++) REHACER.add(a + '_' + b); }
  async function cargarMedio(ix, iy) { const k = ix + '_' + iy; if (MED.has(k) || !PLAN_MEDIO.has(k)) return; MED.set(k, 'cargando'); await usoPieza(Math.floor(ix * PZ / 20000) + '_' + Math.floor(iy * PZ / 20000)); const g = await rejilla('m' + k); if (!g) { MED.delete(k); return; }
    const grupo = new THREE.Group(); grupo.userData.trozos = new Map();
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const i0 = cx * 40, j0 = cy * 40;
      const m = await malla(41, 41, (i, j) => { const x = ix * PZ + (i0 + i) * 25, y = iy * PZ + (j0 + j) * 25; return [x, y, plegarGrueso(x, y, g.z[(j0 + j) * 161 + i0 + i])]; }, 2, 60);
      const ck = (ix * 4 + cx) + '_' + (iy * 4 + cy); grupo.add(m); grupo.userData.trozos.set(ck, m); if (CER.get(ck) && CER.get(ck).isMesh) m.visible = false; }
    grupo.userData.g = g; G.add(grupo); MED.set(k, grupo); await fotograma(); hacerVia(k); marcarLejos(ix, iy); }
  async function cargarCerca(ix, iy) { const k = ix + '_' + iy; if (CER.has(k) || !PLAN_CERCA.has(k)) return; CER.set(k, 'cargando'); await usoPieza(Math.floor(ix * 1000 / 20000) + '_' + Math.floor(iy * 1000 / 20000)); const g = await rejilla('c' + k); if (!g) { CER.delete(k); return; }
    const m = await malla(201, 201, (i, j) => { const x = ix * 1000 + i * 5, y = iy * 1000 + j * 5; return [x, y, plegar(x, y, g.z[j * 201 + i])]; }, 0, 40);
    G.add(m); CER.set(k, m); const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)); if (md && md.userData) { const t = md.userData.trozos.get(k); if (t) t.visible = false; } }
  /* texturas del firme: las mismas imágenes y el mismo dibujo que la v399 (asfalto con bordes y raya central, carril bici rojo, tierra, grava) */
  const GRUPO = { 0: 'cb', 1: 'asf', 2: 'grava', 3: 'asf', 4: 'tierra', 5: 'asf' }, REP = { asf: 12, asfSin: 12, cb: 12, grava: 6, tierra: 6 };
  let MATF = null, matfProm = null;
  function texturasFirme() { if (matfProm) return matfProm; matfProm = (async () => { const R = window.RECURSOS_SIM && RECURSOS_SIM.texturas, im = {};
      if (R) for (const k of ['asfalto', 'carrilbici', 'tierra', 'grava']) if (R[k]) { try { const x = new Image(); x.src = R[k]; await x.decode(); im[k] = x;
        if ((k === 'asfalto' || k === 'carrilbici') && typeof limpiarGrietas === 'function') { try { im[k] = limpiarGrietas(x); } catch (e) {} } } catch (e) {} }   /* R10: como la v399, sin las grietas largas de la foto (al repetirla salían como rayas) */
      const lienzo = (img, conLineas, rojo) => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d');
        if (img) { const tw = 256 / 4.6 * 3, th = 1024 / 12 * 3; for (let y = 0; y < 1024; y += th) for (let x = 0; x < 256; x += tw) g.drawImage(img, x, y, tw, th); } else { g.fillStyle = rojo ? '#a8443a' : '#4a5058'; g.fillRect(0, 0, 256, 1024); }
        if (!rojo) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 0, 256, 1024); }
        if (conLineas) { g.fillStyle = '#ececec'; g.fillRect(7, 0, 7, 1024); g.fillRect(256 - 14, 0, 7, 1024); g.fillStyle = '#f2f2f2'; g.fillRect(128 - 4, 0, 8, 1024 * 0.45); }
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
      const suelto = (img, col) => { if (!img) return lienzo(null, false, false); const t = new THREE.Texture(img); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
      const mat = (map, ofs) => new THREE.MeshLambertMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(C.luz + 0.12), toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: ofs, polygonOffsetUnits: ofs * 4 });
      MATF = { asf: mat(lienzo(im.asfalto || im.tierra, true, false), -2), asfSin: mat(lienzo(im.asfalto || im.tierra, false, false), -2), cb: mat(lienzo(im.carrilbici || im.asfalto, true, true), -2),
               grava: mat(suelto(im.grava), -2), tierra: mat(suelto(im.tierra), -2), nudo: mat(lienzo(im.asfalto || im.tierra, false, false), -3) };
      C.texturas = Object.keys(im); return MATF; })(); return matfProm; }
  async function hacerVia(k) { const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ, y0 = iy * PZ, dentro = (x, y) => x >= x0 - 6 && x < x0 + PZ + 6 && y >= y0 - 6 && y < y0 + PZ + 6;
    const MF = await texturasFirme(); if (!MED.has(k)) return; const G2 = {}, grupo = new THREE.Group();
    const geo = gk => G2[gk] || (G2[gk] = { pos: [], uv: [], idx: [] });
    for (const e of A) { const P = e.P, na = NUDOS.get(String(RED.aristas[e.i].a)), nb = NUDOS.get(String(RED.aristas[e.i].b)), cruA = na && na.n >= 3, cruB = nb && nb.n >= 3;
      let tira = [], gkT = null; const cerrar = () => { if (tira.length > 1) { const g = geo(gkT), base = g.pos.length / 3, rep = REP[gkT] || 12;
          tira.forEach(([p, nx, ny, d], i) => { g.pos.push(p[0] + nx, p[2] + 0.03, -(p[1] + ny), p[0] - nx, p[2] + 0.03, -(p[1] - ny)); g.uv.push(0, d / rep, 1, d / rep); if (i < tira.length - 1) { const q = base + i * 2; g.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); } tira = []; };
      for (let i = 0; i < P.length; i++) { const p = P[i]; if (!dentro(p[0], p[1])) { cerrar(); continue; }
        let gk = GRUPO[p[3]] || 'asf'; if (gk === 'asf' && ((cruA && e.D[i] < 10) || (cruB && e.L - e.D[i] < 10))) gk = 'asfSin';
        const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)]; let dx = q[0] - o[0], dy = q[1] - o[1]; const l = Math.hypot(dx, dy) || 1, w = ANCHO[p[3]] || 3, item = [p, -dy / l * w, dx / l * w, e.D[i]];
        if (gkT !== null && gk !== gkT && tira.length) { tira.push(item); cerrar(); }   /* el cambio de firme comparte el punto: sin huecos */
        gkT = gk; tira.push(item); }
      cerrar(); }
    for (const gk in G2) { const g = G2[gk]; if (!g.idx.length) continue; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); bg.setIndex(g.idx); bg.computeVertexNormals();
      const m = new THREE.Mesh(bg, MF[gk] || MF.asf); m.receiveShadow = true; grupo.add(m); }
    for (const [, o] of NUDOS) if (o.n >= 2 && o.x >= x0 && o.x < x0 + PZ && o.y >= y0 && o.y < y0 + PZ) { const cg = new THREE.CircleGeometry(o.w + 0.6, 28); cg.rotateX(-Math.PI / 2);
      { const P2 = cg.attributes.position, uv = cg.attributes.uv; for (let q = 0; q < P2.count; q++) uv.setXY(q, P2.getX(q) / (2 * 3.4) + 0.5, P2.getZ(q) / 12); }
      const sinAsf = o.gs && ![...o.gs].some(g => /^asf/.test(g)), gT = sinAsf ? [...o.gs][0] : null; const m = new THREE.Mesh(cg, (gT && MF[gT]) || MF.nudo); m.position.set(o.x, o.z + 0.035, -o.y); grupo.add(m); }   /* R30 (Carlos: «círculos de asfalto en la tierra del Retiro»): si ninguna calle del cruce es de asfalto, el cruce lleva el firme de sus calles */
    try { hacerAgua(k, grupo); } catch (e) { C.errorAgua = String(e).slice(0, 200); }
    if (!MED.has(k)) return; G.add(grupo); VIA.set(k, grupo); }
  let ocupado = false;
  async function gestionar(x, y) { if (ocupado) return; ocupado = true;
    try { await aguaZona(x, y); await usosZona(x, y); const cx = Math.floor(x / 1000), cy = Math.floor(y / 1000), colc = [];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) colc.push([Math.hypot(dx, dy), cx + dx, cy + dy]); colc.sort((a, b) => a[0] - b[0]);
      for (const [, a, b] of colc) await cargarCerca(a, b);
      const mx = Math.floor(x / PZ), my = Math.floor(y / PZ), cola = [];
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) cola.push([Math.hypot(dx, dy), mx + dx, my + dy]); cola.sort((a, b) => a[0] - b[0]);
      let n = 0; for (const [d, a, b] of cola) if (!MED.has(a + '_' + b) && PLAN_MEDIO.has(a + '_' + b)) { await cargarMedio(a, b); if (++n >= (d < 1.5 ? 2 : 1)) break; }
      const lx = Math.floor(x / 20000), ly = Math.floor(y / 20000), coll = [];
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (PLAN_LEJOS.has((lx + dx) + '_' + (ly + dy)) && !LEJ.has((lx + dx) + '_' + (ly + dy))) coll.push([Math.hypot(dx, dy), lx + dx, ly + dy]);
      coll.sort((a, b) => a[0] - b[0]); for (const [, a, b] of coll.slice(0, 3)) await cargarLejos(a, b);
      for (const [k, m] of CER) { if (m === 'cargando') continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * 1000 + 500 - x, iy * 1000 + 500 - y) > 2600) { quitar(m); CER.delete(k); const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)); if (md && md.userData) { const t = md.userData.trozos.get(k); if (t) t.visible = true; } } }
      for (const [k, m] of MED) { if (m === 'cargando') continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * PZ + 2000 - x, iy * PZ + 2000 - y) > 14000) { quitar(m); MED.delete(k); soltarAgua(VIA.get(k)); quitar(VIA.get(k)); VIA.delete(k); AG.porPieza.delete(k); HLOC.delete(k); marcarLejos(ix, iy); } }
      for (const [k, o] of LEJ) { if (!o || !o.m) continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * 20000 + 10000 - x, iy * 20000 + 10000 - y) > 90000) { quitar(o.m); LEJ.delete(k); } }
      for (const k of [...REHACER]) { REHACER.delete(k); if (LEJ.get(k) && LEJ.get(k).g) await hacerLejos(k); }
      C.estado = [...CER.values()].filter(m => m.isMesh).length + ' cerca · ' + [...MED.values()].filter(m => m.isObject3D).length + ' medio · ' + [...LEJ.values()].filter(o => o && o.m).length + ' lejos';
    } finally { ocupado = false; } }
  // ---- enganche a la escena de la v399: mismo sitio, sólo cambia el origen ----
  function colocar() { const esc = v3.escena; if (!esc || !v3.aXZ) return false;
    if (escenaAct !== esc) { if (G.parent) G.parent.remove(G); esc.add(G); escenaAct = esc; }
    const o = v3.aXZ(M.origen[0], M.origen[1]), ex = v3.aXZ(M.origen[0], M.origen[1] + 1 / M.kx), ny = v3.aXZ(M.origen[0] + 1 / M.ky, M.origen[1]);
    G.position.set(o.x, 0, o.z); G.scale.set(ex.x - o.x, 1, -(ny.z - o.z)); return true; }
  C.aC5 = (x, z) => [(x - G.position.x) / G.scale.x, -(z - G.position.z) / G.scale.z];
  /* lo que la v399 dibuja de suelo, agua y carreteras (piezas grandes, de más de 300 m) se oculta: lo dibuja la C5. El cielo, detrás de todo. */
  function ocultarViejo() { const esc = v3.escena; let n = 0;
    esc.traverse(o => { if (o === G || o.userData.c5v !== undefined) return; for (let q = o.parent; q; q = q.parent) if (q === G || q.userData.c5v === 'queda') return;
      if (!(o.isMesh || o.isInstancedMesh)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry; if (!g) return;
      if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, ancho = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * Math.max(o.scale.x, o.scale.z);
      if (m && m.type === 'MeshBasicMaterial' && ancho > 3000) { m.depthWrite = false; o.renderOrder = -10; o.userData.c5v = 'cielo'; return; }
      if (ancho > 300) { o.visible = false; o.userData.c5v = 'oculto'; n++; } else o.userData.c5v = 'queda'; });
    const cam = v3.cam; if (cam.far < 90000) { cam.far = 90000; cam.updateProjectionMatrix(); }
    /* R17: la bruma según el tiempo elegido (antes era siempre 9–50 km y la lluvia no quitaba vista) */
    if (esc.fog && esc.fog.isFog) { const t = (document.getElementById('lluvia3d') || {}).value || 'no', B = { no: [9000, 50000], nubes: [3000, 26000], si: [120, 3200], niebla: [8, 260] }[t] || [9000, 50000];
      esc.fog.near = B[0]; esc.fog.far = B[1]; C.vista = B[1];
      if ((t === 'si' || t === 'niebla') && esc.background && esc.background.isColor) esc.fog.color.copy(esc.background);   /* sin raya en el horizonte */
      for (const sl of (v3.siluetas || [])) if (sl && sl.m) sl.m.visible = B[1] > 20000;   /* el horizonte pintado no tiene bruma: con lluvia o niebla, fuera */
      const moja = t === 'si'; if (MATF) for (const k in MATF) { const m = MATF[k]; if (!m || !m.color) continue; if (m.userData.c0 == null) m.userData.c0 = m.color.getHex(); m.color.setHex(m.userData.c0); if (moja) m.color.multiplyScalar(0.62); } }   /* asfalto mojado, como en la v399 */
    if (n) C.ocultos = (C.ocultos || 0) + n; }
  setInterval(() => { if (!C.listo || typeof v3 === 'undefined' || !v3.activo || !v3.cam || !v3.escena || !v3.c5) return; if (!colocar()) return; ocultarViejo();
    const [X, Y] = C.aC5(v3.cam.position.x, v3.cam.position.z); C.dondeC5 = [Math.round(X), Math.round(Y)]; gestionar(X, Y).catch(e => { C.error = String(e && e.stack || e).slice(0, 300); }); }, 400);

  // ---- carteles de cimas (como la C5: sólo las que se ven de verdad, mirando el relieve en memoria) ----
  let CAPA = null, CART = null, turno = 0;
  function alturaMem(x, y) { const mk = Math.floor(x / PZ) + '_' + Math.floor(y / PZ), md = MED.get(mk);
    if (md && md.userData && md.userData.g) { const [ix, iy] = mk.split('_').map(Number), fx = (x - ix * PZ) / 25, fy = (y - iy * PZ) / 25, g = md.userData.g; return g.z[Math.min(160, Math.round(fy)) * 161 + Math.min(160, Math.round(fx))]; }
    const lk = Math.floor(x / 20000) + '_' + Math.floor(y / 20000), o = LEJ.get(lk);
    if (o && o.g) { const [ix, iy] = lk.split('_').map(Number), fx = (x - ix * 20000) / 200, fy = (y - iy * 20000) / 200; return o.g.z[Math.min(100, Math.round(fy)) * 101 + Math.min(100, Math.round(fx))]; }
    return null; }
  function seVe(cx, cy, cz, px, py, pz) { const D = Math.hypot(px - cx, py - cy), n = Math.max(2, Math.floor(D / 150)), K = 0.87 / (2 * 6371000), pzEf = pz - D * D * K;
    for (let i = 2; i < n - 1; i++) { const s = i / n, x = cx + (px - cx) * s, y = cy + (py - cy) * s, h = alturaMem(x, y); if (h == null) continue;
      const d = D * s, hEf = h - d * d * K, linea = cz + (pzEf - cz) * s; if (hEf > linea + 3) return false; }
    return true; }
  function carteles() { if (!CIMAS || !CIMAS.length) return;
    if (!CAPA) { CAPA = document.createElement('div'); CAPA.id = 'c5carteles'; CAPA.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden';
      const st = document.createElement('style'); st.textContent = '#c5carteles .cartel{position:absolute;transform:translate(-50%,-100%);background:#ffffffe8;color:#11161c;font:13px system-ui,sans-serif;padding:2px 7px;border-radius:4px;white-space:nowrap}#c5carteles .cartel:after{content:"";position:absolute;left:50%;top:100%;width:1px;height:14px;background:#fff}#c5carteles .cartel.puerto,#c5carteles .cartel.cuesta{background:#ffd33de8}';
      document.head.appendChild(st); document.body.appendChild(CAPA);
      CART = CIMAS.map(c => { const el = document.createElement('div'); el.className = 'cartel' + (c[4] === 'puerto' ? ' puerto' : c[4] === 'cuesta' ? ' cuesta' : ''); el.textContent = c[4] === 'cuesta' ? c[0] : c[0] + ', ' + Math.round(c[1]).toLocaleString('es-ES') + ' m'; el.style.display = 'none'; CAPA.appendChild(el); return { c, el, v: new THREE.Vector3() }; }); }
    const cam = v3.cam, lienzo = v3.r && v3.r.domElement; if (lienzo && CAPA.parentElement !== lienzo.parentElement) { CAPA.style.position = 'absolute'; lienzo.insertAdjacentElement('afterend', CAPA); }
    const R0 = lienzo ? lienzo.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }, PR = CAPA.parentElement && CAPA.parentElement !== document.body ? CAPA.parentElement.getBoundingClientRect() : { left: 0, top: 0 };
    const R = { left: R0.left - PR.left, top: R0.top - PR.top, width: R0.width, height: R0.height };
    const vivo = !!(v3.activo && lienzo && R.width > 0 && lienzo.offsetParent !== null); CAPA.style.display = vivo ? '' : 'none'; if (!vivo) return;
    const [cx, cy] = C.aC5(cam.position.x, cam.position.z), cz = cam.position.y;
    for (let n = 0; n < CART.length; n++) { const k = CART[n], X = k.c[2], Y = k.c[3], dist = Math.hypot(X - cx, Y - cy), lim = Math.min(k.c[4] === 'puerto' ? 3000 : k.c[4] === 'cuesta' ? 1200 : 30000, (C.vista || 50000) * 0.7);   /* R17: con niebla o lluvia, sólo los nombres de lo que se ve */ let ver = dist < lim && dist > 150, p;
      if (ver) { k.v.set(X, k.c[1] + 25, -Y); G.localToWorld(k.v); p = k.v.project(cam); ver = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; }
      if (ver) { if (k.vis === undefined || ((n + turno) % 4 === 0)) k.vis = seVe(cx, cy, cz, X, Y, k.c[1] + 25); ver = k.vis; }
      if (ver) { k.el.style.left = (R.left + (p.x + 1) / 2 * R.width) + 'px'; k.el.style.top = (R.top + (1 - p.y) / 2 * R.height - 14) + 'px'; }
      k.ver = ver; if (ver) { k.sx = (p.x + 1) / 2 * R.width; k.sy = (1 - p.y) / 2 * R.height; } }
    /* R14: sin amontonarse: gana la más alta (los puertos y cuestas, siempre); como mucho 12 en pantalla */
    const vis = CART.filter(k => k.ver).sort((a, b) => ((b.c[4] !== 'pico') - (a.c[4] !== 'pico')) || (b.c[1] - a.c[1])), puestos = [];
    for (const k of vis) { k.w = k.w || (k.el.textContent.length * 7.4 + 16); const ok = puestos.length < 10 && !puestos.some(q => Math.abs(q.sx - k.sx) < (q.w + k.w) / 2 + 10 && Math.abs(q.sy - k.sy) < 28); if (ok) puestos.push(k); k.ver = ok; }
    for (const k of CART) { const v = !!k.ver; if (k.mostrado !== v) { k.el.style.display = v ? 'block' : 'none'; k.mostrado = v; } }
    turno++; }
  setInterval(() => { try { if (typeof v3 !== 'undefined' && v3.charcos) v3.charcos.visible = !!(typeof llueve === 'function' && llueve()); } catch (e) {} }, 500);   /* R10: charcos sólo cuando llueve */
  setInterval(() => { try { if (C.listo && typeof v3 !== 'undefined' && v3.c5 && v3.cam && G.parent) carteles(); else if (CAPA) CAPA.style.display = 'none'; } catch (e) { C.errorCarteles = String(e).slice(0, 200); } }, 100);
  setTimeout(() => { if (typeof THREE !== 'undefined') C.cargar().catch(e => { C.error = 'cargar: ' + e.message; }); }, 1500);
  return C; })();
