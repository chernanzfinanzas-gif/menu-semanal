/* Generador de vegetación del simulador (2-dic-2026, Carlos: «hacer un catálogo para que los árboles y arbustos no sean todos iguales, como las casas»).
   Cada ejemplar sale de una semilla: misma semilla, mismo árbol. Copa por «envoltura» (esfera, paraguas, cono, columna, ovoide, llorón) rellena de bolas
   de hoja irregulares; ramas desde el tronco hasta las bolas. Dos mallas por ejemplar (corteza y hoja; flores aparte), con color por vértice,
   pensado para repartirlo luego en el simulador con instancias. Estación: primavera, verano, otoño, invierno (los caducos, sin hoja). */
(function () {
  'use strict';
  const V3 = THREE.Vector3, REDONDO = true, TARJETAS = true;   /* 2-dic, Carlos: «¿podemos probar con copas algo más redondeadas?»: bolas lisas (sombreado suave), menos deformadas, más grandes y menos */
  function rng(s) { let a = (Math.imul(s | 0, 2654435761) >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (R, a, b) => a + (b - a) * R(), elige = (R, L) => L[Math.floor(R() * L.length) % L.length];
  const hash3 = (x, y, z, s) => { let h = Math.imul(Math.round(x * 997) ^ Math.imul(Math.round(y * 991), 73856093) ^ Math.imul(Math.round(z * 983), 19349663) ^ Math.imul(s, 83492791), 2654435761); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ---------- montador: junta piezas por material, con color por vértice (por cara, para el aspecto facetado) ---------- */
  class Montador {
    constructor(R) { this.R = R; this.P = { corteza: [], hoja: [], flor: [] }; }
    add(tipo, g, col, varia, fCol) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), base = new THREE.Color(col), t = new THREE.Color();
      for (let i = 0; i < n; i += 3) { const k = 1 + (this.R() - 0.5) * (varia == null ? 0.12 : varia); for (let j = 0; j < 3 && i + j < n; j++) { if (fCol) t.copy(fCol(p.getX(i + j), p.getY(i + j), p.getZ(i + j))); else t.copy(base); c[(i + j) * 3] = Math.min(1, t.r * k); c[(i + j) * 3 + 1] = Math.min(1, t.g * k); c[(i + j) * 3 + 2] = Math.min(1, t.b * k); } }
      const r = new THREE.BufferGeometry(); r.setAttribute('position', p.clone()); r.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.normal) r.setAttribute('normal', g.attributes.normal.clone()); this.P[tipo].push(r); }
    cil(a, b, r0, r1, col, seg, fCol) { const d = b.clone().sub(a), L = d.length(); if (L < 0.02) return; const g = new THREE.CylinderGeometry(Math.max(0.008, r1), Math.max(0.01, r0), L, seg || 6, 1, false); g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); this.add('corteza', g, col, 0.1, fCol); }
    bola(c, rx, ry, rz, col, det, irr, tipo) { const g = new THREE.IcosahedronGeometry(1, det == null ? (REDONDO ? 2 : 1) : det), p = g.attributes.position, s = Math.floor(this.R() * 1e6);
      const nr = new Float32Array(p.count * 3), suave = REDONDO && (tipo || 'hoja') === 'hoja';
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (irr == null ? 0.28 : irr) * (suave ? 0.4 : 1) * (hash3(x, y, z, s) - 0.5) * 2; p.setXYZ(i, c.x + x * rx * k, c.y + y * ry * k, c.z + z * rz * k);
        const nx = x / rx, ny = y / ry, nz = z / rz, l = Math.hypot(nx, ny, nz) || 1; nr[i * 3] = nx / l; nr[i * 3 + 1] = ny / l; nr[i * 3 + 2] = nz / l; }
      if (suave) g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); else g.deleteAttribute('normal');
      this.add(tipo || 'hoja', g, col, suave ? 0.04 : 0.16); }
    cono(a, r, h, col, seg, tipo, dir) { const g = new THREE.ConeGeometry(r, h, seg || 5, 1, true); g.translate(0, h / 2, 0); if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize())); g.translate(a.x, a.y, a.z); this.add(tipo || 'hoja', g, col, 0.18); }
    tarjeta(c, sz, col, tipo, centro, R, colgante) { if (!this.P['hoja_' + tipo]) this.P['hoja_' + tipo] = [];
      for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(sz, sz); g.rotateY(k * Math.PI / 3 + R() * 0.6); if (colgante) { g.rotateZ(Math.PI); g.scale(0.7, 1.5, 0.7); } else { g.rotateX(entre(R, -0.9, 0.9)); g.rotateZ(entre(R, -0.5, 0.5)); } g.translate(c.x, c.y, c.z);
        const p = g.attributes.position, nr = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const d = new V3(p.getX(i) - centro.x, (p.getY(i) - centro.y) * 1.3 + 0.3, p.getZ(i) - centro.z).normalize(); nr[i * 3] = d.x; nr[i * 3 + 1] = d.y; nr[i * 3 + 2] = d.z; }
        g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); const ng = g.toNonIndexed(), cc = new Float32Array(ng.attributes.position.count * 3), cl = new THREE.Color(col).multiplyScalar(entre(R, 0.9, 1.08)); for (let i = 0; i < cc.length; i += 3) { cc[i] = cl.r; cc[i + 1] = cl.g; cc[i + 2] = cl.b; }
        const r = new THREE.BufferGeometry(); r.setAttribute('position', ng.attributes.position); r.setAttribute('normal', ng.attributes.normal); r.setAttribute('uv', ng.attributes.uv); r.setAttribute('color', new THREE.BufferAttribute(cc, 3)); this.P['hoja_' + tipo].push(r); } }
    hacer() { const G = new THREE.Group();
      for (const [k, L] of Object.entries(this.P)) { if (!L.length) continue; let n = 0; for (const g of L) n += g.attributes.position.count; const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
        for (const g of L) { pos.set(g.attributes.position.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
        const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('color', new THREE.BufferAttribute(col, 3));
        if (k.startsWith('hoja_')) { const uv = new Float32Array(n * 2); let q = 0; for (const g of L) { uv.set(g.attributes.uv.array, q * 2); q += g.attributes.uv.count; } r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
        if (L.every(g => g.attributes.normal)) { const nrm = new Float32Array(n * 3); let q = 0; for (const g of L) { nrm.set(g.attributes.normal.array, q * 3); q += g.attributes.normal.count; } r.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); } else r.computeVertexNormals();
        const mt = k.startsWith('hoja_') ? matHoja(k.slice(5)) : MAT[k], m = new THREE.Mesh(r, mt); if (mt.userData.sombra) m.customDepthMaterial = mt.userData.sombra; m.castShadow = true; m.receiveShadow = true; m.name = k; G.add(m); }
      return G; }
  }
  /* 2-dic (Carlos: «redondeadas quedan incluso más irreales»; propuesta aceptada: «me parece»): la copa con TARJETAS de ramilla con hojas y huecos transparentes.
     Cinco dibujos de ramilla hechos en un lienzo, en grises claros: el color lo pone el vértice (especie y estación) */
  const TEX = {};
  function texHoja(tipo) { if (TEX[tipo]) return TEX[tipo]; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), R = rng(tipo.length * 7919 + 17);
    const gris = l => { const v = Math.round(255 * l); return `rgb(${v},${v},${v})`; };
    const hoja = (px, py, ang, L, A, l) => { x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = gris(l); x.beginPath();
      if (tipo === 'lobulada') { for (let k = 0; k <= 20; k++) { const t = k / 20, w = A * Math.sin(Math.PI * t) * (0.75 + 0.25 * Math.cos(t * Math.PI * 8)); x.lineTo(t * L, -w); } for (let k = 20; k >= 0; k--) { const t = k / 20, w = A * Math.sin(Math.PI * t) * (0.75 + 0.25 * Math.cos(t * Math.PI * 8)); x.lineTo(t * L, w); } }
      else x.ellipse(L / 2, 0, L / 2, A, 0, 0, Math.PI * 2);
      x.fill(); x.strokeStyle = gris(l * 0.8); x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.9, 0); x.stroke(); x.restore(); };
    const ramilla = (px, py, ang, L, g, prof) => { const qx = px + Math.cos(ang) * L, qy = py + Math.sin(ang) * L; x.strokeStyle = gris(0.42); x.lineWidth = Math.max(1, g); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
      const n = tipo === 'aguja' ? 0 : Math.round(L / (tipo === 'redonda' ? 9 : tipo === 'escama' ? 6 : 14));
      for (let k = 1; k <= n; k++) { const t = k / (n + 1), hx = px + (qx - px) * t, hy = py + (qy - py) * t;
        for (const sg of [-1, 1]) { const a2 = ang + sg * entre(R, 0.6, 1.1);
          if (tipo === 'redonda') hoja(hx, hy, a2, entre(R, 14, 20), entre(R, 5, 7), entre(R, 0.62, 1));
          else if (tipo === 'lobulada') hoja(hx, hy, a2, entre(R, 26, 38), entre(R, 9, 13), entre(R, 0.6, 1));
          else if (tipo === 'ovalada') hoja(hx, hy, a2, entre(R, 24, 32), entre(R, 9, 12), entre(R, 0.62, 1));
          else if (tipo === 'estrecha') hoja(hx, hy, a2, entre(R, 22, 32), entre(R, 2.5, 4), entre(R, 0.65, 1));
          else if (tipo === 'escama') hoja(hx, hy, a2 * 0.6 + ang * 0.4, entre(R, 10, 16), entre(R, 4, 6), entre(R, 0.6, 1)); } }
      if (tipo === 'aguja') for (let k = 0; k < 3; k++) { const t = 0.55 + k * 0.2, hx = px + (qx - px) * t, hy = py + (qy - py) * t; for (let j = 0; j < 26; j++) { const a2 = ang + entre(R, -1.4, 1.4), L2 = entre(R, 22, 38); x.strokeStyle = gris(entre(R, 0.6, 1)); x.lineWidth = 1.6; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + Math.cos(a2) * L2, hy + Math.sin(a2) * L2); x.stroke(); } }
      if (prof > 0) for (let k = 0; k < 2; k++) ramilla(px + (qx - px) * entre(R, 0.35, 0.7), py + (qy - py) * entre(R, 0.35, 0.7), ang + (k ? 1 : -1) * entre(R, 0.4, 0.8), L * entre(R, 0.5, 0.7), g * 0.6, prof - 1);
      else if (tipo !== 'aguja') { if (tipo === 'lobulada' || tipo === 'redonda') hoja(qx, qy, ang, tipo === 'lobulada' ? 30 : 16, tipo === 'lobulada' ? 11 : 6, 0.9); } };
    ramilla(N / 2, N * 0.98, -Math.PI / 2 + entre(R, -0.15, 0.15), N * 0.55, 4, 2);
    for (let k = 0; k < 2; k++) ramilla(N / 2, N * 0.9, -Math.PI / 2 + (k ? 0.75 : -0.75), N * 0.38, 2.5, 1);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return TEX[tipo] = t; }
  const MATH = {};
  function matHoja(tipo) { if (MATH[tipo]) return MATH[tipo]; const map = texHoja(tipo), m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide });
    m.userData.sombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.45, side: THREE.DoubleSide }); return MATH[tipo] = m; }
  const MAT = { corteza: new THREE.MeshLambertMaterial({ vertexColors: true }), hoja: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !REDONDO }), flor: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }) };

  /* ---------- colores ---------- */
  const mezcla = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
  function tinte(R, hex, v) { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL((h.h + (R() - 0.5) * (v || 0.03) + 1) % 1, Math.max(0, Math.min(1, h.s * entre(R, 0.85, 1.12))), Math.max(0, Math.min(1, h.l * entre(R, 0.88, 1.12)))); return c.getHex(); }

  /* ---------- especies ----------
     hoja: color por estación (null = sin hoja); flor: [estación, color, cuánto] ; copa: forma; corteza: color */
  const ESP = {
    encina:      { n: 'Encina', alto: [5, 10], ancho: [1.1, 1.5], fuste: [0.28, 0.4], copa: 'esfera', dens: 1.2, troncos: [1, 3], incl: 0.12, corteza: 0x5e5853, hoja: { pri: 0x56603e, ver: 0x4f5a3a, oto: 0x4e5838, inv: 0x4a5436 }, bola: 0.2 },
    quejigo:     { n: 'Quejigo', alto: [6, 12], ancho: [0.8, 1.1], fuste: [0.25, 0.4], copa: 'ovoide', dens: 0.9, troncos: [1, 1], incl: 0.1, corteza: 0x6d665c, hoja: { pri: 0x7d9443, ver: 0x637a37, oto: 0x9b7f3e, inv: 0x8a6c3c }, bola: 0.18, marcescente: true },
    melojo:      { n: 'Roble melojo', alto: [8, 15], ancho: [0.6, 0.9], fuste: [0.3, 0.45], copa: 'ovoide', dens: 0.85, troncos: [1, 1], incl: 0.08, corteza: 0x5b554d, hoja: { pri: 0x86a04a, ver: 0x5d7a35, oto: 0xb0843a, inv: null }, bola: 0.17 },
    haya:        { n: 'Haya', alto: [15, 25], ancho: [0.55, 0.8], fuste: [0.3, 0.42], copa: 'ovoide', dens: 1.4, troncos: [1, 1], incl: 0.04, corteza: 0x9c988e, hoja: { pri: 0x9cc552, ver: 0x4f7a2e, oto: 0xb5612a, inv: null }, bola: 0.15 },   /* 2-dic (Carlos: «el haya es como el roble?»): hayedos de Tejera Negra y Montejo */
    fresno:      { n: 'Fresno', alto: [8, 14], ancho: [0.7, 1.0], fuste: [0.3, 0.45], copa: 'esfera', dens: 0.8, troncos: [1, 2], incl: 0.06, corteza: 0x77736a, hoja: { pri: 0x8fae4c, ver: 0x6f8f3a, oto: 0xc9b145, inv: null }, bola: 0.15 },
    olmo:        { n: 'Olmo', alto: [12, 20], ancho: [0.6, 0.8], fuste: [0.3, 0.42], copa: 'jarron', dens: 0.9, troncos: [1, 1], incl: 0.05, corteza: 0x5a5148, hoja: { pri: 0x7a9a40, ver: 0x56702f, oto: 0xb29a3a, inv: null }, bola: 0.15 },
    silvestre:   { n: 'Pino silvestre', alto: [13, 20], ancho: [0.38, 0.52], fuste: [0.55, 0.68], copa: 'silvestre', dens: 1.6, troncos: [1, 1], incl: 0.04, corteza: 0x8c7f74, cortezaAlta: 0xd9773f, hoja: { pri: 0x456447, ver: 0x3f5a42, oto: 0x3e5840, inv: 0x3a533d }, bola: 0.2 },
    pinonero:    { n: 'Pino piñonero', alto: [9, 15], ancho: [0.8, 1.15], fuste: [0.55, 0.68], copa: 'paraguas', dens: 1, troncos: [1, 1], incl: 0.1, corteza: 0x7a5f4c, hoja: { pri: 0x4f6b33, ver: 0x47622f, oto: 0x46602f, inv: 0x435b2e }, bola: 0.13 },
    resinero:    { n: 'Pino resinero', alto: [12, 20], ancho: [0.35, 0.5], fuste: [0.5, 0.62], copa: 'conoIrregular', dens: 1, troncos: [1, 1], incl: 0.05, corteza: 0x5e4a3e, hoja: { pri: 0x3d5730, ver: 0x37512c, oto: 0x36502b, inv: 0x344c2a }, bola: 0.14 },
    chopo:       { n: 'Chopo', alto: [15, 25], ancho: [0.35, 0.5], fuste: [0.3, 0.4], copa: 'ovoideAlto', dens: 1.6, troncos: [1, 1], incl: 0.03, corteza: 0x8e8a80, hoja: { pri: 0x8bb04a, ver: 0x5f8a35, oto: 0xd9b83a, inv: null }, bola: 0.12 },
    lombardo:    { n: 'Chopo lombardo', alto: [18, 28], ancho: [0.14, 0.2], fuste: [0.06, 0.12], copa: 'columna', dens: 1.7, troncos: [1, 1], incl: 0.02, corteza: 0x7e7a70, hoja: { pri: 0x86ab47, ver: 0x5a8433, oto: 0xd2b23a, inv: null }, bola: 0.4 },
    sauce:       { n: 'Sauce', alto: [6, 12], ancho: [0.9, 1.3], fuste: [0.22, 0.35], copa: 'lloron', dens: 1.4, troncos: [1, 2], incl: 0.12, corteza: 0x6b6358, hoja: { pri: 0x9db25a, ver: 0x8a9c58, oto: 0xb7ae52, inv: null }, bola: 0.14 },
    sabina:      { n: 'Sabina albar', alto: [4, 9], ancho: [0.55, 0.85], fuste: [0.12, 0.25], copa: 'conoRedondo', dens: 1.3, troncos: [1, 3], incl: 0.15, corteza: 0x7a6a5c, hoja: { pri: 0x435440, ver: 0x3d4f3a, oto: 0x3d4e39, inv: 0x3b4b38 }, bola: 0.2 },
    enebro:      { n: 'Enebro', alto: [1.5, 4], ancho: [0.5, 0.9], fuste: [0, 0.05], copa: 'arbusto', dens: 1.2, troncos: [1, 1], incl: 0.1, corteza: 0x6b5d50, hoja: { pri: 0x4d6248, ver: 0x485c43, oto: 0x475a42, inv: 0x445640 }, bola: 0.28 },
    cipres:      { n: 'Ciprés', alto: [8, 18], ancho: [0.12, 0.18], fuste: [0.02, 0.06], copa: 'columna', dens: 1.2, troncos: [1, 1], incl: 0.02, corteza: 0x5a4c40, hoja: { pri: 0x2f4a2c, ver: 0x2c472a, oto: 0x2c4629, inv: 0x2a4428 }, bola: 0.45 },
    olivo:       { n: 'Olivo', alto: [3.5, 6.5], ancho: [1.0, 1.4], fuste: [0.25, 0.4], copa: 'esfera', dens: 0.95, troncos: [1, 3], incl: 0.2, retorcido: true, corteza: 0x6f665b, hoja: { pri: 0x7f8b5c, ver: 0x7a8658, oto: 0x788456, inv: 0x748053 }, bola: 0.2 },
    almendro:    { n: 'Almendro', alto: [3.5, 6], ancho: [0.9, 1.2], fuste: [0.25, 0.35], copa: 'esfera', dens: 0.75, troncos: [1, 1], incl: 0.15, corteza: 0x5a4e46, hoja: { pri: 0x86a04f, ver: 0x6f8a44, oto: 0xa08a45, inv: null }, flor: ['pri', 0xf3dde4, 1], bola: 0.18 },
    frutal:      { n: 'Frutal (manzano, peral)', alto: [3, 5.5], ancho: [0.9, 1.2], fuste: [0.3, 0.4], copa: 'esfera', dens: 0.85, troncos: [1, 1], incl: 0.1, corteza: 0x5e544a, hoja: { pri: 0x7fa346, ver: 0x5e8436, oto: 0xb0903e, inv: null }, flor: ['pri', 0xfbf6f0, 0.8], fruto: ['ver', 0xb83a2a, 0.25], bola: 0.18 },
  };
  const MATAS = {
    jara:      { n: 'Jara pringosa', alto: [1, 2.3], ancho: [0.7, 1.1], hoja: { pri: 0x3f5634, ver: 0x435332, oto: 0x3f4e30, inv: 0x3b4a2e }, flor: ['pri', 0xfaf7f0, 0.9], forma: 'mata', tallo: 0x5a4a3e },
    retama:    { n: 'Retama', alto: [1.2, 2.5], ancho: [0.8, 1.3], hoja: { pri: 0x7e9440, ver: 0x7a8a3e, oto: 0x758540, inv: 0x6f7f3c }, flor: ['pri', 0xf0c63a, 1], forma: 'escoba', tallo: 0x6f7a40 },
    piorno:    { n: 'Piorno', alto: [0.6, 1.3], ancho: [1.0, 1.6], hoja: { pri: 0x6b7d3c, ver: 0x66763a, oto: 0x5f6e38, inv: 0x5a6936 }, flor: ['pri', 0xf2cc33, 1.2], forma: 'cojin', tallo: 0x5e6a3a },
    romero:    { n: 'Romero', alto: [0.5, 1.2], ancho: [0.8, 1.3], hoja: { pri: 0x5c6c50, ver: 0x5f6d52, oto: 0x5b6a4f, inv: 0x58664c }, flor: ['pri', 0x9fb0e0, 0.6], forma: 'mata', tallo: 0x6a5c4c },
    tomillo:   { n: 'Tomillo', alto: [0.15, 0.4], ancho: [1.5, 2.5], hoja: { pri: 0x6b7356, ver: 0x737552, oto: 0x6e7050, inv: 0x676a4e }, flor: ['pri', 0xe6d0e6, 0.7], forma: 'cojin', tallo: 0x6a5c4c },
    cantueso:  { n: 'Cantueso', alto: [0.3, 0.7], ancho: [1.0, 1.5], hoja: { pri: 0x67715a, ver: 0x6d7356, oto: 0x676d52, inv: 0x62684f }, flor: ['pri', 0x7a4a9a, 1], forma: 'cojin', tallo: 0x6a5c4c },
    aulaga:    { n: 'Aulaga', alto: [0.4, 1], ancho: [1.0, 1.5], hoja: { pri: 0x55663a, ver: 0x5f6a3c, oto: 0x5a643a, inv: 0x566038 }, flor: ['pri', 0xf5d23a, 0.9], forma: 'cojin', tallo: 0x5e5a3e },
    zarza:     { n: 'Zarza', alto: [0.8, 2], ancho: [1.4, 2.2], hoja: { pri: 0x4f7036, ver: 0x3f5d2e, oto: 0x6a4a34, inv: 0x5a4636 }, fruto: ['ver', 0x2a1830, 0.6], forma: 'maraña', tallo: 0x5a3e40 },
    escaramujo:{ n: 'Rosal silvestre', alto: [1, 2.2], ancho: [0.8, 1.2], hoja: { pri: 0x6a8f42, ver: 0x587a3a, oto: 0x8a6a38, inv: null }, flor: ['pri', 0xf2c0cc, 0.6], fruto: ['oto', 0xc8321e, 0.7], forma: 'mata', tallo: 0x6a4a3a },
    brezo:     { n: 'Brezo', alto: [0.5, 1.5], ancho: [0.8, 1.2], hoja: { pri: 0x4f5a3e, ver: 0x55603f, oto: 0x5a5a3e, inv: 0x50573c }, flor: ['ver', 0xb76a9a, 0.8], forma: 'mata', tallo: 0x5a4a3e },
    hierba:    { n: 'Mata de hierba', alto: [0.25, 0.6], ancho: [0.4, 0.8], hoja: { pri: 0x7d9a45, ver: 0xb9a866, oto: 0x9a9a5a, inv: 0x8a8a5e }, forma: 'hierba', tallo: 0x7d9a45 },
  };
  const TIPO_HOJA = { encina: 'redonda', quejigo: 'lobulada', melojo: 'lobulada', haya: 'ovalada', fresno: 'estrecha', olmo: 'redonda', silvestre: 'aguja', pinonero: 'aguja', resinero: 'aguja', chopo: 'lobulada', lombardo: 'lobulada', sauce: 'estrecha', sabina: 'escama', enebro: 'escama', cipres: 'escama', olivo: 'estrecha', almendro: 'estrecha', frutal: 'lobulada' };
  const ESTACION = { primavera: 'pri', verano: 'ver', otono: 'oto', invierno: 'inv' };

  /* ---------- copa por envoltura: puntos dentro de la forma ---------- */
  function puntosCopa(R, forma, H, W, y0, n) {
    const P = [], h = H - y0;
    for (let i = 0; i < n * 6 && P.length < n; i++) {
      const a = R() * Math.PI * 2, u = R(), v = Math.pow(R(), 0.6);   // v: hacia la superficie
      let x, y, z, r;
      switch (forma) {
        case 'paraguas': { y = y0 + h * (0.55 + 0.45 * Math.pow(u, 0.7)); r = W / 2 * v * Math.sqrt(1 - Math.pow((y - y0 - h * 0.55) / (h * 0.48), 2) * 0.6); break; }
        case 'columna': { y = y0 + h * u; r = W / 2 * v * Math.sin(Math.PI * Math.min(0.98, 0.08 + u * 0.92)) * (1 - u * 0.35); break; }
        case 'conoIrregular': case 'conoRedondo': { y = y0 + h * Math.pow(u, 0.85); const t = (y - y0) / h; r = W / 2 * v * (forma === 'conoRedondo' ? Math.sin(Math.PI * (0.15 + t * 0.85)) * (1.05 - t * 0.4) : (1 - t * 0.8)); break; }
        case 'ovoideAlto': { y = y0 + h * u; const t = u; r = W / 2 * v * Math.sin(Math.PI * Math.min(1, 0.05 + t)) * (1 - t * 0.25); break; }
        case 'jarron': { y = y0 + h * Math.pow(u, 0.8); const t = (y - y0) / h; r = W / 2 * v * (0.35 + 0.65 * Math.sin(Math.PI * 0.5 * Math.min(1, t * 1.3))) * (t > 0.85 ? (1 - t) / 0.15 * 0.6 + 0.4 : 1); break; }
        case 'lloron': { y = y0 + h * u; const t = u; r = W / 2 * v * Math.sin(Math.PI * (0.1 + t * 0.85)); break; }
        case 'ovoide': { y = y0 + h * u; const t = u; r = W / 2 * v * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) * (1.05 - t * 0.2); break; }
        default: { y = y0 + h * u; const t = u; r = W / 2 * v * Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.96)); }   // esfera
      }
      x = Math.cos(a) * r; z = Math.sin(a) * r; P.push(new V3(x, y, z));
    }
    return P;
  }

  /* ---------- árbol ---------- */
  function arbol(semilla, clave, est) {
    const R = rng(semilla), E = ESP[clave], B = new Montador(R), st = ESTACION[est] || 'ver';
    const H = entre(R, E.alto[0], E.alto[1]), W = H * entre(R, E.ancho[0], E.ancho[1]), fuste = H * entre(R, E.fuste[0], E.fuste[1]);
    const nT = Math.round(entre(R, E.troncos[0], E.troncos[1] + 0.49)), rT = Math.max(0.08, H * 0.028 * (clave === 'olivo' || clave === 'encina' ? 1.6 : 1) / Math.sqrt(nT));
    const colHoja = E.hoja[st] == null ? null : tinte(R, E.hoja[st], 0.025), seco = E.marcescente && st === 'inv', corteza = tinte(R, E.corteza, 0.02);
    const fColCort = E.cortezaAlta ? (x, y) => mezcla(corteza, E.cortezaAlta, (y / H - 0.3) / 0.25) : null;
    const lean = new V3(entre(R, -1, 1), 0, entre(R, -1, 1)).normalize().multiplyScalar(entre(R, 0, E.incl));
    // troncos
    const cimas = [];
    for (let t = 0; t < nT; t++) {
      const ab = nT > 1 ? new V3(Math.cos(t / nT * 6.28 + R()), 0, Math.sin(t / nT * 6.28 + R())).multiplyScalar(entre(R, 0.15, 0.35)) : new V3();
      let p = new V3(ab.x * 0.3, 0, ab.z * 0.3); const dir = new V3(0, 1, 0).add(lean).add(ab).normalize(), seg = E.retorcido ? 4 : 2, Lf = fuste * (nT > 1 ? entre(R, 0.75, 1) : 1);
      for (let s = 0; s < seg; s++) { const d = dir.clone().add(new V3(entre(R, -1, 1), 0, entre(R, -1, 1)).multiplyScalar(E.retorcido ? 0.35 : 0.08)).normalize(), q = p.clone().add(d.multiplyScalar(Lf / seg / Math.max(0.5, dir.y)));
        const r0 = rT * (1 - s / seg * 0.3) * (E.retorcido && s === 0 ? 1.5 : 1), r1 = rT * (1 - (s + 1) / seg * 0.3); B.cil(p, q, r0, r1, corteza, E.retorcido ? 7 : 6, fColCort); p = q; }
      cimas.push({ p, r: rT * 0.7 });
    }
    const top = cimas[0].p.clone(); if (nT > 1) { top.set(0, 0, 0); for (const c of cimas) top.add(c.p); top.multiplyScalar(1 / nT); }
    // pinos con fuste largo: el tronco sigue hasta arriba (con ramillas secas abajo)
    if (/silvestre|resinero/.test(clave)) { const a = cimas[0].p, b = new V3(lean.x * H, H * 0.97, lean.z * H); B.cil(a, b, rT * 0.7, rT * 0.15, corteza, 6, fColCort);
      for (let k = 0; k < 5; k++) { const y = entre(R, H * 0.25, fuste), ang = R() * 6.28, q = new V3(lean.x * y, y, lean.z * y); B.cil(q, q.clone().add(new V3(Math.cos(ang), entre(R, -0.3, 0.1), Math.sin(ang)).multiplyScalar(entre(R, 0.4, 1.1))), 0.04, 0.01, 0x5a5048, 4); } }
    if (clave === 'pinonero') { const n = Math.round(entre(R, 3, 5.4)); for (let k = 0; k < n; k++) { const ang = k / n * 6.28 + R(), q = top.clone().add(new V3(Math.cos(ang) * W * entre(R, 0.18, 0.3), H * entre(R, 0.12, 0.2), Math.sin(ang) * W * entre(R, 0.18, 0.3))); B.cil(top, q, rT * 0.6, rT * 0.3, corteza, 6); cimas.push({ p: q, r: rT * 0.3 }); } }
    // copa
    const formas = { esfera: 'esfera', ovoide: 'ovoide', ovoideAlto: 'ovoideAlto', paraguas: 'paraguas', columna: 'columna', conoIrregular: 'conoIrregular', conoRedondo: 'conoRedondo', jarron: 'jarron', lloron: 'lloron', silvestre: 'paraguas', arbusto: 'conoRedondo' };
    const y0 = clave === 'silvestre' ? fuste * 0.98 : /encina|olivo|almendro|frutal/.test(clave) ? fuste * 0.95 : clave === 'pinonero' ? fuste * 1.05 : /cipres|lombardo|enebro/.test(clave) ? H * 0.03 : fuste * 0.8, Hc = clave === 'silvestre' ? H : H;
    const nB = Math.round((TARJETAS ? 1.1 : REDONDO ? 0.7 : 1) * (clave === 'silvestre' ? 12 : /cipres|lombardo/.test(clave) ? 16 : 22) * E.dens * entre(R, 0.85, 1.15) * Math.min(1.6, Math.max(0.7, W / 5)));
    const P = puntosCopa(R, formas[E.copa], Hc, W, y0, nB).map(p => p.add(new V3(lean.x * p.y, 0, lean.z * p.y)));
    if (clave === 'silvestre') P.forEach(p => { p.y = Math.min(H * 0.97, p.y); });
    // ramas hasta las bolas (las principales gruesas; con poca hoja o sin ella se ven)
    const sinHoja = colHoja == null && !seco, nR = sinHoja ? P.length : Math.min(P.length, /cipres|lombardo|enebro/.test(clave) ? 0 : 9);
    for (let i = 0; i < nR; i++) { const q = P[i], c = cimas[i % cimas.length].p, mid = c.clone().lerp(q, 0.5).add(new V3(0, entre(R, 0, 0.6), 0));
      const rr = Math.max(0.03, rT * (sinHoja ? 0.32 : 0.45)); B.cil(c, mid, rr, rr * 0.7, corteza, 5); B.cil(mid, q, rr * 0.7, rr * 0.3, corteza, 4);
      if (sinHoja) for (let k = 0; k < 3; k++) { const d = q.clone().sub(c).normalize().add(new V3(entre(R, -0.7, 0.7), entre(R, -0.1, 0.6), entre(R, -0.7, 0.7))).normalize(); B.cil(q, q.clone().add(d.multiplyScalar(entre(R, 0.5, 1.3) * Math.sqrt(H / 8))), rr * 0.25, 0.01, corteza, 3); } }
    if (/cipres|lombardo/.test(clave)) B.cil(new V3(), new V3(lean.x * H, H * 0.9, lean.z * H), rT * 0.8, rT * 0.2, corteza, 5);
    // hojas
    const rb = Math.max(0.5, W * E.bola * entre(R, 0.9, 1.1) * (TARJETAS ? 1 : REDONDO ? 1.22 : 1));
    if (colHoja != null || seco) { const base = seco ? tinte(R, E.hoja.inv, 0.02) : colHoja, yMin = Math.min(...P.map(p => p.y)), yMax = Math.max(...P.map(p => p.y)) || 1;
      for (const p of P) { const t = (p.y - yMin) / Math.max(0.1, yMax - yMin), sombra = 0.8 + 0.28 * t, c = new THREE.Color(tinte(R, base, 0.02)).multiplyScalar(sombra).getHex();
        let rx = rb * entre(R, 0.75, 1.25), ry = rx * (E.copa === 'paraguas' || E.copa === 'silvestre' ? entre(R, 0.45, 0.6) : E.copa === 'columna' ? entre(R, 1.3, 1.8) : entre(R, 0.75, 1)), rz = rx * entre(R, 0.8, 1.2);
        if (E.copa === 'lloron' && TARJETAS) { const ctr = new V3(0, (yMin + yMax) / 2, 0); for (let j = 0; j < 9; j++) { const q = p.clone().add(new V3(entre(R, -0.6, 0.6) * rx, -entre(R, 0, 2.6) * ry, entre(R, -0.6, 0.6) * rz)); if (q.y < 1.2) continue;
            B.tarjeta(q, Math.max(1.2, rx * 1.1), new THREE.Color(c).multiplyScalar(0.8 + 0.3 * Math.min(1, (q.y - yMin + 2) / Math.max(1, yMax - yMin + 2))).getHex(), 'estrecha', ctr, R, true); } continue; }   /* 2-dic (Carlos: «los de ribera están un poco faltos de hojas»): sauce con ramillas colgando */
        if (E.copa === 'lloron') { B.bola(p, rx * 0.8, ry * 1.6, rz * 0.8, c, 1, 0.3); B.bola(p.clone().add(new V3(0, -ry * 1.3, 0)), rx * 0.5, ry * 1.2, rz * 0.5, c, 1, 0.35); continue; }
        if (TARJETAS) { const ctr = new V3(0, (yMin + yMax) / 2, 0), nT2 = E.copa === 'columna' ? 8 : clave === 'chopo' ? 9 : 7; for (let j = 0; j < nT2; j++) { const d = new V3(entre(R, -1, 1), entre(R, -1, 1), entre(R, -1, 1)).normalize(), q = p.clone().add(new V3(d.x * rx * 0.75, d.y * ry * 0.75, d.z * rz * 0.75)), prof = q.clone().sub(ctr).length() / Math.max(1, W / 2);
            B.tarjeta(q, Math.max(1.1, rx * 1.15), new THREE.Color(c).multiplyScalar(0.72 + 0.38 * Math.min(1, prof)).getHex(), TIPO_HOJA[clave] || 'redonda', ctr, R); } continue; }
        if (seco) B.bola(p, rx * 0.8, ry * 0.8, rz * 0.8, c, 1, 0.45); else B.bola(p, rx, ry, rz, c, 1, E.copa === 'columna' ? 0.15 : 0.3); }
      // flores / frutos
      for (const [k, col, cuanto] of [E.flor, E.fruto].filter(Boolean)) { if (k !== st) continue; for (const p of P) for (let j = 0; j < Math.round(4 * cuanto); j++) { const d = new V3(entre(R, -1, 1), entre(R, -0.3, 1), entre(R, -1, 1)).normalize().multiplyScalar(rb * entre(R, 0.8, 1.05)); B.bola(p.clone().add(d), 0.12, 0.12, 0.12, col, 0, 0.2, 'flor'); } }
    }
    const G = B.hacer(); G.userData.params = { especie: E.n, altura: H, ancho: W, troncos: nT, estacion: est, hojas: colHoja == null && !seco ? 'sin hoja' : seco ? 'hoja seca (se queda en invierno)' : 'con hoja' }; return G;
  }
  // almendro en flor: primavera temprana, la copa entera blanco-rosada
  ESP.almendro.hoja.pri = 0xeacdd6;

  /* ---------- matas ---------- */
  function mata(semilla, clave, est) {
    const R = rng(semilla), E = MATAS[clave], B = new Montador(R), st = ESTACION[est] || 'ver';
    const H = entre(R, E.alto[0], E.alto[1]), W = H * entre(R, E.ancho[0], E.ancho[1]) * (E.forma === 'cojin' ? 1.4 : 1), col = E.hoja[st] == null ? null : tinte(R, E.hoja[st], 0.03), tallo = tinte(R, E.tallo, 0.02);
    const centros = [];
    if (E.forma === 'escoba' || E.forma === 'hierba') {   // varitas desde la base
      const n = Math.round(entre(R, E.forma === 'hierba' ? 14 : 22, E.forma === 'hierba' ? 24 : 36));
      for (let i = 0; i < n; i++) { const a = R() * 6.28, inc = entre(R, 0.05, E.forma === 'hierba' ? 0.7 : 0.45), d = new V3(Math.cos(a) * inc, 1, Math.sin(a) * inc).normalize(), base = new V3(Math.cos(a) * W * 0.08, 0, Math.sin(a) * W * 0.08), L = H * entre(R, 0.6, 1.1);
        const flor = E.flor && E.flor[0] === st && R() < 0.75, c = flor ? mezcla(col, E.flor[1], entre(R, 0.5, 0.9)).getHex() : new THREE.Color(col || tallo).multiplyScalar(entre(R, 0.85, 1.1)).getHex();
        B.cono(base, E.forma === 'hierba' ? 0.035 : 0.06, L, c, 3, 'hoja', d); }
    } else {
      const n = Math.round(entre(R, 5, 9) * (E.forma === 'maraña' ? 1.5 : 1));
      for (let i = 0; i < n; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * W * 0.32, y = E.forma === 'cojin' ? H * entre(R, 0.35, 0.6) : H * entre(R, 0.35, 0.75); centros.push(new V3(Math.cos(a) * rr, y, Math.sin(a) * rr)); }
      for (const c of centros) B.cil(new V3(c.x * 0.2, 0, c.z * 0.2), c, 0.03, 0.015, tallo, 4);
      const TH = { jara: 'estrecha', cantueso: 'estrecha', romero: 'aguja', aulaga: 'aguja', tomillo: 'escama', brezo: 'escama', piorno: 'escama', zarza: 'lobulada', escaramujo: 'redonda' }[clave];
      if (col != null && TARJETAS && TH) { const ctr = new V3(0, H * 0.35, 0); for (const c of centros) { const r = (E.forma === 'cojin' ? W * 0.3 : W * 0.26) * entre(R, 0.8, 1.2); for (let j = 0; j < 6; j++) { const q = c.clone().add(new V3(entre(R, -0.5, 0.5) * r, entre(R, -0.3, 0.4) * r, entre(R, -0.5, 0.5) * r)); if (q.y < 0.05) q.y = 0.05 + R() * 0.1;
            B.tarjeta(q, Math.max(0.35, r * 1.3), new THREE.Color(tinte(R, col, 0.02)).multiplyScalar(0.8 + 0.3 * Math.min(1, q.y / H)).getHex(), TH, ctr, R); } } }   /* 2-dic (Carlos: «me encantan estos árboles»): las matas, también con tarjetas */
      else if (col != null) for (const c of centros) { const r = (E.forma === 'cojin' ? W * 0.3 : W * 0.26) * entre(R, 0.8, 1.2), t = c.y / H; B.bola(c, r, (E.forma === 'cojin' ? H * 0.55 : r * entre(R, 0.7, 0.95)), r * entre(R, 0.85, 1.15), new THREE.Color(tinte(R, col, 0.02)).multiplyScalar(0.85 + 0.2 * t).getHex(), 1, E.forma === 'maraña' ? 0.45 : 0.32); }
      else for (const c of centros) for (let k = 0; k < 4; k++) { const d = new V3(entre(R, -1, 1), entre(R, 0, 1), entre(R, -1, 1)).normalize(); B.cil(c, c.clone().add(d.multiplyScalar(W * 0.3)), 0.02, 0.006, tallo, 3); }
      for (const [k, fc, cuanto] of [E.flor, E.fruto].filter(Boolean)) { if (k !== st || col == null) continue; for (const c of centros) for (let j = 0; j < Math.round(14 * cuanto); j++) { const d = new V3(entre(R, -1, 1), entre(R, -0.1, 1), entre(R, -1, 1)).normalize().multiplyScalar(W * entre(R, 0.18, 0.3)), fr = Math.min(0.06, Math.max(0.02, W * 0.025)); B.bola(c.clone().add(d), fr, fr, fr, fc, 0, 0.2, 'flor'); }   /* flores pequeñas y más (antes, terrones) */ }
    }
    const G = B.hacer(); G.userData.params = { especie: E.n, altura: H, ancho: W, estacion: est, flor: E.flor && E.flor[0] === st ? 'en flor' : '—' }; return G;
  }

  const ZONAS_EST = [['verano', 'Verano'], ['primavera', 'Primavera'], ['otono', 'Otoño'], ['invierno', 'Invierno']];
  const cat = (id, nombre, desc, lista, f, sep, n) => ({ id, nombre, desc, zonas: ZONAS_EST, n: n || 24, columnas: 6, separacion: sep, crear: (s, est) => (f || arbol)(s, lista[s % lista.length], est), etiquetas: { estacion: 'Estación' } });
  window.VegGen = { util: { rng, entre, elige }, ESP, MATAS, arbol, mata, CATEGORIAS: [
    cat('encinar', 'Encinas y quejigos', 'Encinar y dehesa (bajo 950 m): encina de copa redonda y ancha, a veces con varios pies; quejigo, que guarda la hoja seca en invierno.', ['encina', 'encina', 'quejigo'], null, 16),
    cat('robledal', 'Robles, hayas, fresnos y olmos', 'Robledal de melojo (desde 950 m), hayedos (Tejera Negra, Montejo: cobrizos en otoño), fresnedas de prado y olmos de pueblo. Sin hoja en invierno.', ['melojo', 'haya', 'melojo', 'fresno', 'olmo'], null, 18),
    cat('pinar', 'Pinos', 'Pino silvestre (desde 1.000 m, tronco naranja arriba), piñonero (copa de paraguas) y resinero (más oscuro y cónico).', ['silvestre', 'silvestre', 'pinonero', 'resinero'], null, 18),
    cat('ribera', 'Ribera', 'Junto a ríos y arroyos: chopo, chopo lombardo (en hilera en las cunetas) y sauce.', ['chopo', 'lombardo', 'sauce', 'chopo'], null, 16),
    cat('sabinar', 'Sabinas, enebros y cipreses', 'Sabinar de los páramos de Guadalajara y Soria, enebro de cumbre y ladera, ciprés de cementerio y ermita.', ['sabina', 'sabina', 'enebro', 'cipres'], null, 12),
    cat('cultivos', 'Olivos, almendros y frutales', 'Olivar y almendral del sur y del Tajuña; frutales de huerta. El almendro, en flor en primavera.', ['olivo', 'olivo', 'almendro', 'frutal'], null, 12),
    cat('matorral', 'Matorral', 'Jara, retama, piorno (cumbres), romero, tomillo, cantueso, aulaga, brezo, zarza y rosal silvestre. Con flor en su estación.', Object.keys(MATAS).filter(k => k !== 'hierba'), mata, 5, 30),
    cat('hierba', 'Matas de hierba', 'Matas sueltas para cunetas, pastizal y secano: verdes en primavera, pajizas en verano.', ['hierba'], mata, 2.5, 30),
  ] };
})();
