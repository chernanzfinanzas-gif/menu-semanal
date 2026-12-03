/* Generador de vehículos del simulador (2-dic-2026, Carlos: «los vehículos, coches, tractor, tren… a ver si hacemos un generador bueno también, de la calidad de esto»).
   Cada vehículo sale de una semilla. Diseños genéricos, sin marcas ni logotipos. Carrocería: perfil lateral extruido con bisel (cantos redondeados),
   habitáculo aparte con lunas superpuestas (quedan los pilares), ruedas con neumático y llanta, faros, pilotos, espejos y matrícula en blanco.
   Medidas en metros: x a lo largo (morro en +x), y arriba, z a lo ancho. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  function rng(s) { let a = (Math.imul(s | 0, 2654435761) >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (R, a, b) => a + (b - a) * R(), elige = (R, L) => L[Math.floor(R() * L.length) % L.length];
  const pesa = (R, L) => { const t = L.reduce((s, x) => s + x[1], 0); let u = R() * t; for (const x of L) { if ((u -= x[1]) <= 0) return x[0]; } return L[0][0]; };

  /* ---------- materiales (compartidos) ---------- */
  const M = {}, mat = (k, f) => M[k] || (M[k] = f());
  const pintura = hex => mat('p' + hex, () => new THREE.MeshPhongMaterial({ color: hex, shininess: 70, specular: 0x555555 }));
  const plano = hex => mat('l' + hex, () => new THREE.MeshLambertMaterial({ color: hex }));
  const cristal = () => mat('cristal', () => new THREE.MeshPhongMaterial({ color: 0x1c2630, shininess: 120, specular: 0x8899aa, side: THREE.DoubleSide }));
  const brillo = hex => mat('b' + hex, () => new THREE.MeshPhongMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, shininess: 100 }));
  const cromo = () => mat('cromo', () => new THREE.MeshPhongMaterial({ color: 0xb8bcc2, shininess: 110, specular: 0xffffff }));
  const goma = () => mat('goma', () => new THREE.MeshLambertMaterial({ color: 0x1b1b1d }));
  const plastico = () => mat('plast', () => new THREE.MeshLambertMaterial({ color: 0x26282b }));

  /* 2-dic (Carlos: «deben tener faros y que en el atardecer/noche iluminen»): faros y pilotos compartidos; de noche se encienden todos a la vez */
  const faro = () => mat('faro', () => new THREE.MeshPhongMaterial({ color: 0xeeeeea, emissive: 0xfff2d2, emissiveIntensity: 0.12, shininess: 120 }));
  const piloto = () => mat('piloto', () => new THREE.MeshPhongMaterial({ color: 0x9e1218, emissive: 0xff1a12, emissiveIntensity: 0.12, shininess: 90 }));
  let NOCHE = false, texHaz = null;
  function hazTex() { if (texHaz) return texHaz; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), g = x.createRadialGradient(N * 0.04, N / 2, 2, N * 0.3, N / 2, N * 0.72);   /* luz que nace en los faros (izquierda = atrás) y se apaga hacia delante */ g.addColorStop(0, 'rgba(255,240,205,1)'); g.addColorStop(0.5, 'rgba(255,230,180,0.45)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); return texHaz = new THREE.CanvasTexture(cv); }
  const matHaz = () => mat('haz', () => new THREE.MeshBasicMaterial({ color: 0xfff0cc, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const matManchon = () => mat('manchon', () => new THREE.MeshBasicMaterial({ map: hazTex(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  function haces(G, x, y, zs, ancho) { const H = new THREE.Group(); H.userData.haz = true; H.visible = NOCHE;
    if (false) for (const z of zs) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7, 16, 1, true), matHaz());   /* sin conos en el aire: parecían tubos; sólo la luz en el asfalto, como el foco de la bici */ c.rotation.z = Math.PI / 2 + 0.07; c.position.set(x + 3.5, y - 0.2, z); H.add(c); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, ancho * 2.1), matManchon()); m.rotation.x = -Math.PI / 2; m.position.set(x + 4.4, 0.03, 0);   /* 2-dic (Carlos: «esa luz es lateral, debe ser como el foco de mi bici»): estaba girada 90°; ahora, alargada hacia delante */ H.add(m); G.add(H); }
  function ponerNoche(on, raiz) { NOCHE = !!on; faro().emissiveIntensity = on ? 2.2 : 0.12; piloto().emissiveIntensity = on ? 1.6 : 0.12; if (raiz) raiz.traverse(o => { if (o.userData && o.userData.haz) o.visible = NOCHE; }); }
  const caja = (G, w, h, d, m, x, y, z, ry) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); if (ry) b.rotation.y = ry; G.add(b); return b; };
  function extruir(pts, prof, m, bisel, z0) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, (z0 == null ? -prof / 2 : z0)); return new THREE.Mesh(g, m); }
  function cuadro(a, b, c, d, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return new THREE.Mesh(g, m); }
  function rueda(G, x, z, r, ancho, llanta, lado, cubos) { const W = new THREE.Group();
    const n = new THREE.Mesh(new THREE.CylinderGeometry(r, r, ancho, 22), goma()); n.rotation.x = Math.PI / 2; W.add(n);
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, ancho + 0.012, 18), llanta); ll.rotation.x = Math.PI / 2; W.add(ll);
    const cu = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r * 0.16, ancho + 0.03, 10), plastico()); cu.rotation.x = Math.PI / 2; W.add(cu);
    for (let k = 0; k < (cubos || 5); k++) { const a = k / (cubos || 5) * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.1, r * 0.42, 0.02), plastico()); b.position.set(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, lado * (ancho / 2 + 0.008)); b.rotation.z = a - Math.PI / 2; W.add(b); }
    W.position.set(x, r, z); G.add(W); return W; }

  /* ---------- turismos ---------- */
  const TIPOS = {
    utilitario: { n: 'Utilitario', L: [3.7, 4.05], W: [1.65, 1.75], H: [1.42, 1.52], rw: 0.29, cola: 'hatch', puertas: [3, 5] },
    compacto:   { n: 'Compacto', L: [4.2, 4.4], W: [1.76, 1.82], H: [1.42, 1.5], rw: 0.31, cola: 'hatch', puertas: [5] },
    berlina:    { n: 'Berlina', L: [4.6, 4.9], W: [1.8, 1.86], H: [1.42, 1.48], rw: 0.32, cola: 'maletero', puertas: [4] },
    ranchera:   { n: 'Ranchera', L: [4.6, 4.85], W: [1.8, 1.85], H: [1.47, 1.53], rw: 0.32, cola: 'familiar', puertas: [5] },
    suv:        { n: 'SUV', L: [4.3, 4.65], W: [1.82, 1.9], H: [1.6, 1.72], rw: 0.36, cola: 'hatch', puertas: [5], alto: true, moldura: true },
    monovol:    { n: 'Furgoneta mixta', L: [4.3, 4.6], W: [1.8, 1.86], H: [1.8, 1.9], rw: 0.31, cola: 'caja', puertas: [5] },
    todoterreno:{ n: 'Todoterreno', L: [4.2, 4.8], W: [1.82, 1.9], H: [1.82, 1.95], rw: 0.38, cola: 'caja', puertas: [3, 5], alto: true, moldura: true, rueda: true, cuadrado: true },
    furgon:     { n: 'Furgoneta de reparto', L: [4.9, 5.5], W: [1.95, 2.05], H: [2.2, 2.45], rw: 0.33, cola: 'caja', puertas: [3], furgon: true },   /* 2-dic (Carlos: «como mucho una furgoneta»; camiones no) */
    pickup:     { n: 'Pick-up', L: [5.1, 5.4], W: [1.82, 1.88], H: [1.75, 1.82], rw: 0.37, cola: 'caja', puertas: [4], alto: true, pickup: true },
  };
  const COLORES = [[0xf2f2f0, 30], [0x8f9499, 14], [0x55595e, 7], [0x16181b, 12], [0xc3c6c9, 12], [0x1f3f73, 6], [0x2f5d9a, 3], [0xa31f1f, 6], [0x6b1820, 2], [0x2f4a35, 2], [0xc9b893, 2], [0xd26a1d, 1.5], [0xe0c23a, 1], [0x3f8fb0, 1.5]];

  function turismo(semilla, tipo) {
    const R = rng(semilla), T = TIPOS[tipo], G = new THREE.Group();
    const L = entre(R, T.L[0], T.L[1]), W = entre(R, T.W[0], T.W[1]), H = entre(R, T.H[0], T.H[1]), rw = T.rw * entre(R, 0.97, 1.04), col = pesa(R, COLORES), P = pintura(col), cuadrado = !!T.cuadrado;
    const gc = T.alto ? 0.22 : 0.14, yb = gc + 0.1, hb = T.furgon ? 1.2 : H * (T.alto ? 0.6 : 0.62), xf = L / 2, xr = -L / 2;
    const batalla = L * entre(R, 0.6, 0.64), xfw = batalla / 2 + L * 0.03, xrw = -batalla / 2 + L * 0.03, ra = rw + 0.06;
    // dónde empieza y acaba el habitáculo
    const xA = xf - L * (T.furgon ? 0.17 : T.pickup ? 0.3 : cuadrado ? 0.24 : tipo === 'monovol' ? 0.2 : 0.32), capoF = T.furgon ? 1.02 : H * (cuadrado ? 0.6 : tipo === 'monovol' ? 0.57 : T.alto ? 0.58 : 0.53);
    const xC = T.pickup ? xA - L * 0.36 : T.cola === 'maletero' ? xr + L * 0.24 : xr + 0.12, maleteroY = hb + 0.04;
    const parab = T.furgon ? 0.55 : cuadrado ? 0.22 : tipo === 'monovol' ? 0.75 : entre(R, 0.62, 0.8), xRF = xA - parab, xRB = T.cola === 'maletero' ? xC + 0.55 : T.cola === 'hatch' ? xC + entre(R, 0.35, 0.6) : xC + 0.06;
    // carrocería baja (perfil lateral con pasos de rueda)
    const arco = (cx) => { const s = Math.max(-0.95, Math.min(0.95, (yb - rw) / ra)), t1 = Math.asin(s), out = []; for (let k = 0; k <= 12; k++) { const t = t1 + (Math.PI - 2 * t1) * k / 12; out.push([cx + ra * Math.cos(t), rw + ra * Math.sin(t)]); } return out; };
    const pts = [[xf - 0.12, yb], ...arco(xfw), ...arco(xrw), [xr + 0.1, yb], [xr, yb + 0.18],
      ...(T.pickup ? [[xr, hb], [xC, hb]] : T.cola === 'maletero' ? [[xr + 0.04, maleteroY - 0.06], [xr + 0.25, maleteroY], [xC, hb]] : [[xr + 0.02, hb]]),
      [xA, hb], [(xA + xf) / 2, (hb + capoF) / 2 + 0.03], [xf - 0.16, capoF], [xf - 0.05, capoF - 0.05], [xf + 0.02, capoF - 0.17], [xf + 0.04, yb + 0.25], [xf + 0.02, yb + 0.12]];   /* morro romo y capó alto (antes, cuña) */
    const cuerpo = extruir(pts, W - 0.12, P, 0.06); G.add(cuerpo);
    // habitáculo
    const cab = [[xA, hb - 0.02], [xRF, H - 0.07], [(xRF + xRB) / 2, H - 0.04], [xRB, H - 0.07], [xC + (T.cola === 'hatch' ? 0.02 : 0), hb - 0.02]].map(p => [p[0], p[1]]), anchoC = W * (cuadrado ? 0.9 : 0.82) - 0.12;
    G.add(extruir(cab, anchoC, P, 0.05));
    // lunas laterales (dejan los pilares) a cada lado
    const zL = anchoC / 2 + 0.051, ins = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const v0 = [xA - 0.12, hb + 0.06], v1 = [xRF - 0.05, H - 0.13], v2 = [xRB + (T.cola === 'maletero' ? 0.08 : 0.12), H - 0.13], v3 = [xC + (T.cola === 'maletero' ? 0.16 : 0.2), hb + 0.06];
    const nP = elige(R, T.puertas), xB = T.furgon ? xA - 1.15 : (v0[0] + v3[0]) / 2 + (nP === 3 ? -0.25 : 0.05);
    for (const sg of [-1, 1]) { const z = sg * zL;
      const tramo = (a, b, c, d) => { const m = cuadro([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z], cristal()); G.add(m); };
      if (T.furgon) { tramo(v0, [v0[0] - 0.1, H * 0.78], [xB + 0.06, H * 0.78], [xB + 0.06, v0[1]]); caja(G, 0.012, H * 0.7, 0.01, plastico(), xB - 1.2, H * 0.45, sg * (W / 2 + 0.004)); }   /* furgoneta: ventanilla sólo en la puerta del conductor; puerta corredera marcada */
      else { tramo(v0, v1, [xB + 0.06, v1[1]], [xB + 0.06, v0[1]]); tramo([xB - 0.06, v0[1]], [xB - 0.06, v2[1]], v2, v3); }
      // espejo
      caja(G, 0.08, 0.1, 0.16, P, xA - 0.08, hb + 0.08, sg * (W / 2 + 0.02));
      // manillas y líneas de puertas
      for (const xm of nP === 3 ? [xB + 0.3] : [xB + 0.35, xB - 0.65]) caja(G, 0.14, 0.03, 0.02, plastico(), xm, hb - 0.12, sg * (W / 2 + 0.005));
      caja(G, 0.012, hb - yb - 0.1, 0.01, plastico(), xB + 0.06, (hb + yb) / 2 + 0.02, sg * (W / 2 + 0.004)); if (nP !== 3) caja(G, 0.012, hb - yb - 0.1, 0.01, plastico(), xB - 0.95, (hb + yb) / 2 + 0.02, sg * (W / 2 + 0.004));
      if (T.moldura) caja(G, L * 0.92, 0.12, 0.02, plastico(), 0, yb + 0.06, sg * (W / 2 + 0.004));
    }
    // parabrisas y luneta (sobre las caras inclinadas)
    const lado = anchoC / 2 - 0.06, sobre = (a, b, off) => { const d = new V3(b[0] - a[0], b[1] - a[1], 0).normalize(), n = new V3(d.y, -d.x, 0).multiplyScalar(off); return [a[0] + n.x, a[1] + n.y, b[0] + n.x, b[1] + n.y]; };
    { const [ax, ay, bx, by] = sobre([xA - 0.05, hb + 0.03], [xRF + 0.02, H - 0.08], 0.062); G.add(cuadro([ax, ay, -lado], [ax, ay, lado], [bx, by, lado], [bx, by, -lado], cristal())); }
    { const [ax, ay, bx, by] = sobre([xRB - 0.02, H - 0.08], [xC + 0.05, hb + 0.04], 0.062); G.add(cuadro([ax, ay, lado], [ax, ay, -lado], [bx, by, -lado], [bx, by, lado], cristal())); }
    // morro: calandra, faros; cola: pilotos, matrícula
    const fH = capoF - 0.12;
    caja(G, 0.04, 0.14, W * 0.42, plastico(), xf + 0.03, fH - 0.1, 0);
    for (const sg of [-1, 1]) { caja(G, 0.12, 0.15, W * 0.24, faro(), xf + 0.025, fH + 0.01, sg * W * 0.31); caja(G, 0.1, 0.14, W * 0.21, piloto(), xr - 0.04, (T.cola === 'maletero' ? maleteroY : hb) - 0.15, sg * W * 0.35); }
    haces(G, xf + 0.05, fH, [-W * 0.32, W * 0.32], W);
    caja(G, 0.02, 0.11, 0.52, plano(0xf2f2f2), xf + 0.045, yb + 0.12, 0); caja(G, 0.02, 0.11, 0.52, plano(0xf2f2f2), xr - 0.03, yb + 0.25, 0);
    caja(G, 0.08, 0.12, W - 0.1, plastico(), xf + 0.01, yb + 0.02, 0); caja(G, 0.08, 0.12, W - 0.1, plastico(), xr - 0.01, yb + 0.02, 0);
    if (T.pickup) { const caj = new THREE.Group(); caja(caj, 0.06, 0.45, W - 0.14, P, xr + 0.04, hb + 0.2, 0); caja(caj, xC - xr, 0.45, 0.06, P, (xC + xr) / 2, hb + 0.2, (W - 0.14) / 2); caja(caj, xC - xr, 0.45, 0.06, P, (xC + xr) / 2, hb + 0.2, -(W - 0.14) / 2); caja(caj, xC - xr - 0.1, 0.02, W - 0.2, plastico(), (xC + xr) / 2, hb - 0.02, 0); G.add(caj); }
    if (T.rueda) { const g = new THREE.Group(); rueda(g, 0, 0, rw, 0.24, plano(0x4a4c50), 1); g.rotation.y = Math.PI / 2; g.position.set(xr - 0.16, hb * 0.55 - rw, 0); G.add(g); }
    if (T.alto && R() < 0.5) for (const sg of [-1, 1]) caja(G, L * 0.5, 0.04, 0.04, cromo(), xRF - (xRF - xRB) / 2, H + 0.04, sg * anchoC * 0.38);   // barras de techo
    // ruedas
    const llanta = R() < 0.6 ? cromo() : plano(elige(R, [0x2a2c30, 0x8a8e94, 0x5a5d62])), ancR = T.alto ? 0.26 : 0.22;
    for (const x of [xfw, xrw]) for (const sg of [-1, 1]) rueda(G, x, sg * (W / 2 - ancR / 2 - 0.02), rw, ancR, llanta, sg);
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const nombreColor = { 0xf2f2f0: 'blanco', 0x8f9499: 'gris', 0x55595e: 'gris oscuro', 0x16181b: 'negro', 0xc3c6c9: 'plata', 0x1f3f73: 'azul marino', 0x2f5d9a: 'azul', 0xa31f1f: 'rojo', 0x6b1820: 'granate', 0x2f4a35: 'verde', 0xc9b893: 'beige', 0xd26a1d: 'naranja', 0xe0c23a: 'amarillo', 0x3f8fb0: 'azul celeste' }[col];
    G.userData.params = { tipo: T.n, largo: L, ancho: W, alto: H, puertas: nP, color: nombreColor };
    return G;
  }

  /* ---------- tractor ---------- */
  function ruedaTractor(G, x, z, r, ancho, llanta, lado) { const W = new THREE.Group();
    const n = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, ancho, 26), goma()); n.rotation.x = Math.PI / 2; W.add(n);
    const nt = Math.round(r * 26); for (let k = 0; k < nt; k++) { const a = k / nt * Math.PI * 2; for (const sgz of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.1, ancho * 0.48), goma()); t.position.set(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96, sgz * ancho * 0.25); t.rotation.z = a; t.rotation.y = sgz * 0.45; W.add(t); } }   // tacos en espiga
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, ancho * 0.7, 20), llanta); ll.rotation.x = Math.PI / 2; W.add(ll);
    const cu = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, ancho * 0.9, 12), plastico()); cu.rotation.x = Math.PI / 2; cu.position.z = lado * 0.05; W.add(cu);
    W.position.set(x, r, z); G.add(W); return W; }
  const COL_TRACTOR = [[0xb3261e, 3], [0x3b7a3b, 3], [0x1f4f9a, 2], [0xd8641e, 1.5], [0x9aa0a6, 1], [0x6b2a1e, 0.6]];
  function tractor(semilla, apero) {
    const R = rng(semilla), G = new THREE.Group(), col = pesa(R, COL_TRACTOR), P = pintura(col), techo = R() < 0.5 ? pintura(0xeeeeea) : P;
    const rr = entre(R, 0.72, 0.9), rf = rr * entre(R, 0.58, 0.66), wb = entre(R, 2.25, 2.6), xr0 = -0.9, xf0 = xr0 + wb, via = entre(R, 0.82, 0.9), llanta = R() < 0.5 ? plano(0x9aa0a6) : R() < 0.5 ? plano(0xe8e6df) : P;
    // capó
    const xF = xf0 + 0.55, yB = 0.72, yT = entre(R, 1.6, 1.8), anch = entre(R, 0.78, 0.92);
    G.add(extruir([[-0.35, yB], [xF, yB], [xF + 0.06, yT - 0.32], [xF - 0.14, yT], [-0.35, yT + 0.04]], anch, P, 0.05));
    caja(G, 0.05, yT - yB - 0.42, anch * 0.8, plastico(), xF + 0.09, yB + (yT - yB) * 0.42, 0);   // calandra
    for (let k = 0; k < 6; k++) caja(G, 0.02, 0.025, anch * 0.78, plano(0x3a3c40), xF + 0.12, yB + 0.12 + k * 0.1, 0);
    caja(G, xF - xr0 + 0.2, 0.35, 0.55, plastico(), (xF + xr0) / 2, 0.55, 0);   // bastidor y motor
    for (const sg of [-1, 1]) caja(G, 0.08, 0.12, 0.2, faro(), xF + 0.06, yT - 0.42, sg * anch * 0.33);
    // cabina
    const c0 = -1.5, c1 = -0.3, fl = 1.42, top = entre(R, 2.75, 2.95), cw = entre(R, 1.2, 1.35);
    caja(G, c1 - c0 + 0.2, 0.12, cw + 0.15, plastico(), (c0 + c1) / 2, fl, 0);   // suelo
    for (const [x, z] of [[c0, -cw / 2], [c0, cw / 2], [c1, -cw / 2], [c1, cw / 2]]) caja(G, 0.07, top - fl, 0.07, plastico(), x, (fl + top) / 2, z);
    const vid = mat('vidTr', () => new THREE.MeshPhongMaterial({ color: 0x9fb4c0, transparent: true, opacity: 0.32, shininess: 120, side: THREE.DoubleSide, depthWrite: false }));
    caja(G, c1 - c0, top - fl - 0.1, 0.01, vid, (c0 + c1) / 2, (fl + top) / 2, cw / 2); caja(G, c1 - c0, top - fl - 0.1, 0.01, vid, (c0 + c1) / 2, (fl + top) / 2, -cw / 2);
    caja(G, 0.01, top - fl - 0.1, cw, vid, c1 + 0.01, (fl + top) / 2, 0); caja(G, 0.01, top - fl - 0.6, cw, vid, c0 - 0.01, (fl + top) / 2 + 0.25, 0);
    G.add(Object.assign(extruir([[c0 - 0.15, top], [c1 + 0.2, top], [c1 + 0.12, top + 0.14], [c0 - 0.08, top + 0.16]], cw + 0.2, techo, 0.03), {}));   // techo
    caja(G, 0.45, 0.12, 0.45, plastico(), (c0 + c1) / 2 - 0.15, fl + 0.45, 0); caja(G, 0.08, 0.5, 0.45, plastico(), (c0 + c1) / 2 - 0.4, fl + 0.7, 0);   // asiento
    { const v = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16), plastico()); v.position.set(c1 - 0.2, fl + 0.85, 0); v.rotation.y = Math.PI / 2; v.rotation.x = 0.6; G.add(v); }
    for (const sg of [-1, 1]) caja(G, 0.1, 0.1, 0.16, faro(), c1 + 0.1, top + 0.06, sg * cw * 0.35);   // faros de trabajo
    { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, top - yT + 0.3, 10), plano(0x3a3c40)); e.position.set(-0.15, (yT + top + 0.3) / 2, anch * 0.3); G.add(e); }   // escape
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12), mat('rotativo', () => new THREE.MeshPhongMaterial({ color: 0xff8c1a, emissive: 0xff7a00, emissiveIntensity: 0.4 }))); b.position.set((c0 + c1) / 2, top + 0.22, -cw * 0.3); G.add(b); }
    // guardabarros traseros
    for (const sg of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.08, rr + 0.08, 0.55, 20, 1, true, -Math.PI * 0.05, Math.PI * 0.62), P); f.rotation.x = Math.PI / 2; f.rotation.y = 0; f.position.set(xr0, rr, sg * (via + 0.02)); f.material = P; f.geometry.rotateY(0); const g2 = new THREE.Group(); g2.add(f); G.add(f); f.rotation.z = Math.PI * 0.2; }
    // ruedas
    for (const sg of [-1, 1]) { ruedaTractor(G, xr0, sg * via, rr, 0.5, llanta, sg); ruedaTractor(G, xf0, sg * (via - 0.12), rf, 0.32, llanta, sg); }
    caja(G, 0.2, 0.15, 0.3, plastico(), xr0 - rr * 0.6, 0.75, 0);   // enganche
    haces(G, xF + 0.1, yT - 0.42, [-anch * 0.33, anch * 0.33], 1.5);
    // aperos
    const ap = apero === 'todos' || !apero ? elige(R, ['solo', 'remolque', 'remolque', 'arado', 'pala']) : apero, colA = pesa(R, [[0xb3261e, 2], [0x3b7a3b, 1], [0x5a6b7a, 2], [0x8a6a3a, 1], [0xc9c3b4, 1]]);
    if (ap === 'remolque') { const PA = pintura(colA), x0 = xr0 - rr - 0.6, x1 = x0 - entre(R, 3.4, 4.6), y0 = 1.05, hs = entre(R, 0.5, 0.9);
      caja(G, x0 - x1, 0.1, 2.2, PA, (x0 + x1) / 2, y0, 0); caja(G, x0 - x1, hs, 0.06, PA, (x0 + x1) / 2, y0 + hs / 2, 1.1); caja(G, x0 - x1, hs, 0.06, PA, (x0 + x1) / 2, y0 + hs / 2, -1.1); caja(G, 0.06, hs, 2.2, PA, x0, y0 + hs / 2, 0); caja(G, 0.06, hs, 2.2, PA, x1, y0 + hs / 2, 0);
      if (R() < 0.5) caja(G, x0 - x1 - 0.2, hs * 0.6, 2.0, plano(elige(R, [0xc9a54a, 0x8a6a3a, 0x6b6b5a])), (x0 + x1) / 2, y0 + hs * 0.55, 0);   // carga (paja, tierra, piedra)
      caja(G, xr0 - rr * 0.6 - x0 + 0.2, 0.1, 0.12, plastico(), (x0 + xr0 - rr * 0.6) / 2, 0.75, 0);   // lanza
      const xe = (x0 + x1) / 2 - 0.2; for (const sg of [-1, 1]) for (const dx of R() < 0.5 ? [0] : [-0.55, 0.55]) rueda(G, xe + dx, sg * 1.0, 0.46, 0.32, plano(0x9aa0a6), sg, 6);
      for (const sg of [-1, 1]) caja(G, 0.05, 0.1, 0.2, piloto(), x1 - 0.03, y0 + 0.1, sg * 0.9); }
    if (ap === 'arado') { const PA = pintura(colA), x0 = xr0 - rr - 0.3; caja(G, 0.15, 0.15, 2.2, PA, x0 - 0.2, 0.75, 0); caja(G, 1.8, 0.12, 0.14, PA, x0 - 1.1, 0.65, 0.2);
      for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18), cromo()); d.position.set(x0 - 0.4 - k * 0.45, 0.35, -0.6 + k * 0.38); d.rotation.x = Math.PI / 2; d.rotation.y = 0.35; d.rotation.z = 0.25; G.add(d); caja(G, 0.06, 0.4, 0.06, PA, x0 - 0.4 - k * 0.45, 0.58, -0.6 + k * 0.38); } }
    if (ap === 'pala') { const PA = P; for (const sg of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.1), PA); b.position.set(xf0 + 0.3, 1.1, sg * (anch / 2 + 0.12)); b.rotation.z = -0.38; G.add(b); }
      const xb = xF + 0.9; caja(G, 0.08, 0.6, 2.1, plano(0x6a6d72), xb + 0.3, 0.45, 0); caja(G, 0.55, 0.06, 2.1, plano(0x6a6d72), xb + 0.05, 0.16, 0); }
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData.params = { tipo: 'Tractor', apero: { solo: 'solo', remolque: 'con remolque', arado: 'con arado', pala: 'con pala' }[ap], color: { 0xb3261e: 'rojo', 0x3b7a3b: 'verde', 0x1f4f9a: 'azul', 0xd8641e: 'naranja', 0x9aa0a6: 'gris', 0x6b2a1e: 'granate' }[col] };
    return G;
  }

  /* ---------- moto ---------- */
  const COL_MOTO = [[0x16181b, 4], [0xf2f2f0, 2], [0xa31f1f, 2], [0x1f4f9a, 1.5], [0x8f9499, 1.5], [0xd26a1d, 1], [0x2f4a35, 0.8], [0xe0c23a, 0.6]];
  function moto(semilla, tipo) {
    const R = rng(semilla), G = new THREE.Group(), t = tipo === 'todas' || !tipo ? elige(R, ['scooter', 'naked', 'naked', 'trail']) : tipo, col = pesa(R, COL_MOTO), P = pintura(col);
    const rFr = t === 'scooter' ? 0.24 : t === 'trail' ? 0.38 : 0.31, rRe = t === 'scooter' ? 0.24 : t === 'trail' ? 0.34 : 0.31, wb = t === 'scooter' ? 1.3 : t === 'trail' ? 1.52 : 1.42, xR = -wb / 2, xF2 = wb / 2;
    rueda(G, xR, 0, rRe, t === 'scooter' ? 0.12 : 0.17, plano(0x3a3c40), 1, 5); rueda(G, xF2, 0, rFr, t === 'scooter' ? 0.12 : 0.12, plano(0x3a3c40), 1, 5);
    const yS = t === 'trail' ? 0.9 : t === 'scooter' ? 0.78 : 0.82, yM = t === 'trail' ? 1.22 : t === 'scooter' ? 1.12 : 1.08, xM = xF2 - (t === 'scooter' ? 0.25 : 0.32);
    if (t === 'scooter') { G.add(extruir([[xR + 0.1, 0.45], [xF2 - 0.35, 0.3], [xF2 - 0.3, 0.38], [xR + 0.35, 0.42], [xR - 0.05, 0.75], [xR - 0.15, 0.7]], 0.36, P, 0.04));
      G.add(extruir([[xF2 - 0.45, 0.33], [xF2 - 0.18, 0.4], [xF2 - 0.2, 1.05], [xF2 - 0.35, 1.0]], 0.42, P, 0.04)); }
    else { G.add(extruir([[-0.2, yS - 0.05], [0.35, yS - 0.1], [0.45, yS + 0.08], [0.05, yS + 0.18], [-0.22, yS + 0.08]], 0.3, P, 0.04));   // depósito
      caja(G, 0.55, 0.4, 0.3, plano(0x4a4c50), 0.05, 0.5, 0); { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 10), cromo()); e.position.set(xR + 0.2, 0.42, 0.17); e.rotation.z = Math.PI / 2 - 0.25; G.add(e); }
      G.add(extruir([[xR - 0.12, yS + 0.05], [xR + 0.1, yS - 0.05], [-0.15, yS - 0.02], [-0.15, yS + 0.06], [xR + 0.1, yS + 0.12]], 0.22, P, 0.03)); }   // colín
    caja(G, t === 'scooter' ? 0.65 : 0.5, 0.08, 0.28, plastico(), t === 'scooter' ? xR + 0.35 : -0.38, yS + 0.08, 0);   // asiento
    for (const sg of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, yM - rFr, 8), cromo()); h.position.set((xF2 + xM) / 2, (yM + rFr) / 2, sg * 0.08); h.rotation.z = Math.atan2(xF2 - xM, yM - rFr); G.add(h); }   // horquilla
    { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, t === 'trail' ? 0.85 : 0.7, 8), plastico()); m.rotation.x = Math.PI / 2; m.position.set(xM - 0.05, yM + 0.05, 0); G.add(m); }   // manillar
    { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.08, 14), faro()); f.rotation.z = Math.PI / 2; f.position.set(xM + 0.1, yM - 0.08, 0); G.add(f); }
    caja(G, 0.04, 0.05, 0.12, piloto(), xR - 0.13, yS + 0.08, 0);
    if (t === 'trail') G.add(extruir([[xM + 0.05, yM - 0.2], [xM + 0.18, yM - 0.15], [xM + 0.05, yM + 0.25], [xM - 0.05, yM + 0.2]], 0.36, P, 0.02));
    for (const sg of [-1, 1]) caja(G, 0.5, 0.03, 0.03, plano(0x3a3c40), xF2 - 0.05 + 0.0, rFr + 0.15, sg * 0.0);   // guardabarros (aprox.)
    const conPiloto = R() < 0.7;
    if (conPiloto) { const ropa = plano(elige(R, [0x23262b, 0x3a3f47, 0x5a3a2a, 0x2a3a5a, 0x6a6d72])), casco = pintura(elige(R, [0x16181b, 0xf2f2f0, 0xa31f1f, 0x1f4f9a, 0x8f9499])), pant = plano(elige(R, [0x23262b, 0x2a3a5a, 0x3a3f47]));
      const xs = t === 'scooter' ? xR + 0.42 : -0.38, ys = yS + 0.12, inc = t === 'scooter' ? 0.05 : t === 'naked' ? 0.35 : 0.2;
      const tor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.38), ropa); tor.position.set(xs + Math.sin(inc) * 0.31, ys + Math.cos(inc) * 0.31, 0); tor.rotation.z = -inc; G.add(tor);
      const cab = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), casco); cab.position.set(xs + Math.sin(inc) * 0.7, ys + Math.cos(inc) * 0.7, 0); G.add(cab);
      caja(G, 0.05, 0.1, 0.2, cristal(), xs + Math.sin(inc) * 0.7 + 0.13, ys + Math.cos(inc) * 0.7, 0);
      for (const sg of [-1, 1]) { const mu = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.15), pant); mu.position.set(xs + 0.18, ys + 0.02, sg * 0.16); G.add(mu);
        const pi = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), pant); pi.position.set(xs + 0.4, ys - 0.22, sg * 0.2); pi.rotation.z = 0.25; G.add(pi);
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), ropa), a = new V3(xs + Math.sin(inc) * 0.55, ys + Math.cos(inc) * 0.55, sg * 0.2), b = new V3(xM - 0.05, yM + 0.05, sg * 0.3), d = b.clone().sub(a); br.scale.set(1, d.length() / 0.1, 1); br.position.copy(a.clone().add(b).multiplyScalar(0.5)); br.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); G.add(br); } }
    haces(G, xM + 0.15, yM - 0.08, [0], 0.8);
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData.params = { tipo: { scooter: 'Scooter', naked: 'Moto de carretera', trail: 'Trail' }[t], piloto: conPiloto ? 'con piloto' : 'aparcada' };
    return G;
  }

  const ZONAS = [['todos', 'Todos'], ...Object.entries(TIPOS).map(([k, t]) => [k, t.n])];
  window.VehGen = { util: { rng, entre, elige }, turismo, tractor, moto, ponerNoche, TIPOS, CATEGORIAS: [
    { id: 'turismos', nombre: 'Turismos', desc: 'Utilitario, compacto, berlina, ranchera, SUV, furgoneta mixta, todoterreno y pick-up. Colores en la proporción de la calle; sin marcas.', zonas: ZONAS, n: 24, columnas: 6, separacion: 7,
      crear: (s, z) => turismo(s, z === 'todos' || !TIPOS[z] ? Object.keys(TIPOS)[s % Object.keys(TIPOS).length] : z), etiquetas: {} },
    { id: 'tractores', nombre: 'Tractores', desc: 'Tractor con cabina, ruedas de tacos y rotativo; solo o con remolque, arado o pala. Colores genéricos, sin marcas.', zonas: [['todos', 'Todos'], ['solo', 'Solo'], ['remolque', 'Con remolque'], ['arado', 'Con arado'], ['pala', 'Con pala']], n: 12, columnas: 4, separacion: 14, crear: (s, z) => tractor(s, z), etiquetas: {} },
    { id: 'motos', nombre: 'Motos', desc: 'Scooter, moto de carretera y trail; la mayoría con piloto.', zonas: [['todas', 'Todas'], ['scooter', 'Scooter'], ['naked', 'Carretera'], ['trail', 'Trail']], n: 18, columnas: 6, separacion: 3.5, crear: (s, z) => moto(s, z), etiquetas: {} },
  ] };

  /* botón Noche de la galería: baja la luz de la escena y enciende faros */
  addEventListener('load', () => { const b = document.getElementById('noche'); if (!b) return; let luces = null;
    b.onclick = () => { const g = window.__galeria && __galeria.grupo; if (!g) return; const esc = g.parent; if (!luces) { luces = []; esc.traverse(o => { if (o.isLight) luces.push([o, o.intensity]); }); luces.fondo = esc.background.clone(); luces.niebla = esc.fog.color.clone(); }
      const on = !NOCHE; ponerNoche(on, esc); for (const [l, i] of luces) l.intensity = on ? i * (l.isDirectionalLight ? 0.04 : 0.12) : i; esc.background.copy(on ? new THREE.Color(0x0b1220) : luces.fondo); esc.fog.color.copy(on ? new THREE.Color(0x0b1220) : luces.niebla); b.textContent = on ? 'Día' : 'Noche'; }; });
})();
