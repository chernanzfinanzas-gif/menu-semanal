// Puntos de prueba de la versión (Carlos, 2-dic: «tener que ver circuitos enteros, cada prueba son minutos y minutos»).
// Tecla P: lista de sitios; ↑ ↓ eligen, Enter lleva allí, Esc cierra. Cada punto dice QUÉ mirar. Se rehace en cada versión.
window.PUNTOS_PRUEBA = { version: 'R30c', puntos: [
  { n: 'Retiro, entrando por la Puerta de Alcalá', a: [40.4199, -3.6887], b: [40.4110, -3.6825], mira: 'Árboles en todo el parque; el camino de tierra se ve bajo la bici; en los cruces de tierra no hay círculos de asfalto.' },
  { n: 'Palacio de Cristal', a: [40.4155, -3.6840], b: [40.4118, -3.6805], mira: 'El estanque está al este del palacio, delante de su entrada, con agua; la bici no pasa por dentro.' },
  { n: 'Cuesta de Moyano', a: [40.40955, -3.6918], b: [40.40985, -3.6889], mira: 'Casetas de libros contra la verja del Botánico; sin casas de pueblo detrás ni enfrente.' },
  { n: 'Sigüenza, salida', a: [41.0705, -2.6370], b: [41.0930, -2.5930], mira: 'Árboles y casas del pueblo; la carretera sin escalones.' },
  { n: 'Majaelrayo', a: [41.1130, -3.2990], b: [41.1270, -3.3050], mira: 'Árboles, matorral y animales de monte.' }
] };
(function(){
  let caja = null, i = 0;
  function pintar(){ const P = PUNTOS_PRUEBA.puntos; caja.innerHTML = '<div style="font:800 22px \'Barlow Condensed\',sans-serif;letter-spacing:.04em;margin-bottom:10px">PUNTOS DE PRUEBA · ' + PUNTOS_PRUEBA.version + '</div>'
    + P.map((p, k) => '<div style="padding:10px 12px;border-radius:8px;margin:4px 0;' + (k === i ? 'background:#26303b;border:2px solid #c6f432' : 'border:2px solid transparent') + '"><div style="font-weight:700;font-size:17px">' + (k + 1) + '. ' + p.n + '</div><div style="font-size:14px;color:#c5ccd3;margin-top:3px">Mirar: ' + p.mira + '</div></div>').join('')
    + '<div style="font-size:13px;color:#8b96a1;margin-top:10px">↑ ↓ elegir · Enter ir · Esc cerrar</div>'; }
  function abrir(){ if (!window.PUNTOS_PRUEBA) return; if (!caja) { caja = document.createElement('div'); caja.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99999;width:640px;max-width:92vw;background:#12161b;color:#e9edf1;border:1px solid #2a323c;border-radius:14px;padding:22px;font-family:Inter,system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)'; document.body.appendChild(caja); } caja.hidden = false; pintar(); }
  function cerrar(){ if (caja) caja.hidden = true; }
  async function ir(p){ cerrar(); try { await cargarMundo(); const a = nodoCercano(p.a[0], p.a[1]).i, b = nodoCercano(p.b[0], p.b[1]).i; const P = document.getElementById('portada'); if (P) P.hidden = true; await rodarLibre(a, b);
      const avisa = () => { if (typeof aviso3d === 'function') aviso3d('🔎 ' + p.n + ': ' + p.mira, 9000); }; setTimeout(avisa, 6000); setTimeout(avisa, 20000); } catch (e) { alert('No he podido ir a «' + p.n + '»: ' + e.message); } }
  document.addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    const abierta = caja && !caja.hidden;
    if (!abierta) { if (e.key === 'p' || e.key === 'P') { e.preventDefault(); e.stopImmediatePropagation(); abrir(); } return; }
    e.preventDefault(); e.stopImmediatePropagation(); const N = PUNTOS_PRUEBA.puntos.length;
    if (e.key === 'ArrowDown') { i = (i + 1) % N; pintar(); } else if (e.key === 'ArrowUp') { i = (i + N - 1) % N; pintar(); }
    else if (e.key === 'Enter') ir(PUNTOS_PRUEBA.puntos[i]); else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') cerrar();
    else if (/^[1-9]$/.test(e.key) && +e.key <= N) { i = +e.key - 1; ir(PUNTOS_PRUEBA.puntos[i]); } }, true);
})();
