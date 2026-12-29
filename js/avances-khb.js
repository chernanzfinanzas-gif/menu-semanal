/* ============================================================================
   AvancesKHB — «Mis Avances»: cómo evoluciono DENTRO DE ESTE PLAN.
   1 de octubre de 2026 · Carlos HB & Claude.

   Lo pidió Carlos: «una pestaña Mis Avances con gráficos de cómo mejora
   potencia media, deriva y más cosas», y enseguida lo precisó: «es la
   evolución de este plan, no tener en cuenta el pasado. El pasado sirve para
   ver cómo fue y cómo estoy respecto a entonces, pero lo que me interesa es
   cómo evoluciono en este plan».

   Así que:
   · El eje de tiempo empieza el primer día del plan (DATOS_PLAN.rampa[0]).
   · Cada punto es una sesión de rodillo ANALIZADA (analisis_rodillo.py, que
     viaja en rodillo.json): deriva, vatios por pulsación, potencia, pulso,
     cadencia y objetivos cumplidos, todo medido con la misma regla.
   · El pasado entra como UNA línea discontinua de referencia: el mejor mes de
     rodillo antes del plan (mediana de vatios por pulsación, mín. 4 sesiones).
   · Carga de cada semana: la hecha (todas las actividades) contra la de la rampa.
   · FTP: la declarada, la de cada test cuando lo haya, y el objetivo.

   3-dic-2026 · ADAPTADA A COMO SE TRABAJA AHORA. Carlos, al ver una deriva del
   26,2 % (la carrera del Cerro de San Pedro) y la FTP parada en el test: «ya
   cambiamos a que el cálculo de ftp se hiciera con esfuerzos de determinadas
   características en mis entrenamientos y carreras. Pues hay que adaptar todas
   las tarjetas a como trabajamos».
   · Cada sesión tiene TIPO (lo pone analisis_rodillo.py v15; `tipoDe` lo deduce
     si el análisis es anterior): base, series, fuerte (carrera o salida a tope)
     o test.
   · Deriva, vatios por pulsación, pulso y vatios y cadencia: SOLO las de base.
   · Series, carreras y esfuerzos fuertes: tarjeta propia.
   · FTP: la del plan, que sale del eFTP (`eftp` de rodillo.json, eftp.py). Ya
     no hay tests; si no llega `eftp`, se cae a lo de antes (los tests).

   NO DEPENDE DE NADA: recibe los datos y devuelve HTML. Sin librerías: SVG a
   mano, con su tooltip (<title>) y su tabla de datos debajo de cada gráfico.

     AvancesKHB.html({ sesiones: <rodillo.json>.sesiones,
                       actividades: <salud.json>.actividades,
                       eftp: <rodillo.json>.eftp,
                       plan: DATOS_PLAN, hoy: "AAAA-MM-DD" })
   ========================================================================== */

(function (global) {
  "use strict";

  /* 26-dic-2026: cuando la ficha del simulador pregunta (KHB_API.rendimiento, en entrenamiento.js), `grafico` y `tarjeta`
     apuntan aquí lo que pintan: los mismos puntos, líneas y textos, como datos. No se calcula nada distinto. */
  var REC_AV = null;
  function sinEtq(t) { return String(t == null ? "" : t).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim(); }

  /* El objetivo lo fijó Carlos (plan-zwift, 28-sep-2026): 280 W con 75-80 kg. */
  var FTP_OBJETIVO = 280;
  var MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  var DIA = 86400000;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
    });
  }
  function num(v, dec) {
    if (v == null || isNaN(v)) return "—";
    return Number(v).toLocaleString("es-ES", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  }
  function dosD(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + dosD(d.getMonth() + 1) + "-" + dosD(d.getDate()); }
  function fechaDe(s) { var d = new Date(s); return isNaN(d.getTime()) ? null : d; }
  function diaCorto(f) { var p = f.split("-"); return (+p[2]) + " " + MES[(+p[1]) - 1]; }
  function msDe(f) { var p = f.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
  function mediana(v) {
    v = v.filter(function (x) { return x != null && !isNaN(x); }).sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    var m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  function esRodillo(a) { return a && (a.rodillo === true || a.tipo === "VirtualRide"); }

  /* ---------- los datos ---------- */
  /* El tipo de sesión. Desde el análisis v15 viene escrito; para los
     anteriores se deduce con la misma regla que usa analisis_rodillo.py. */
  function tipoDe(a) {
    if (a.tipo) return a.tipo;
    if (a.plantilla === "test" || a.ftp_test != null) return "test";
    if (a.plantilla === "vo2") return "series";
    if (a.libre && a.np && a.ftp && a.np / a.ftp >= 0.85) return "fuerte";
    return "base";
  }
  var TIPO_ET = { base: "de base", series: "de series", fuerte: "a tope", test: "test" };
  /* 29-dic-2026 · RODAJE DESPUÉS DE UNA CARRERA. Carlos, el día que subió el FTP a 221 en Cotos y luego rodó dos veces
     más: «considera solo el rodaje después de dos carreras de hoy, parece que he empeorado el día que mejor lo he
     hecho». Un rodaje hecho el mismo día DESPUÉS de un esfuerzo duro va con el pulso y las piernas cargados: no se
     compara con los rodajes de base. Esfuerzo duro = sesión de series, a tope o test, o cualquiera (aunque no tenga
     análisis, como las carreras) con un bloque de pulso alto (`eftp.bloques`). Lleva `tras: true` y sale de deriva,
     vatios por pulsación, pulso y cadencia; sigue contando en horas, carga y sesiones. */
  function esDura(s) {
    var a = s.analisis, e = s.eftp;
    if (a && !a.nada && tipoDe(a) !== "base") return true;
    return !!(e && e.bloques && (e.bloques.length > 0 || e.bloques > 0));   /* `bloques` es una lista de [vatios, pulso] */
  }
  function sesionesDelPlan(sesiones, inicio) {
    var out = [], duro = {};
    (sesiones || []).forEach(function (s) {
      var d = fechaDe(s.inicio);
      if (!d || !esDura(s)) return;
      var f = iso(d);
      if (duro[f] == null || d.getTime() < duro[f]) duro[f] = d.getTime();
    });
    (sesiones || []).forEach(function (s) {
      var a = s.analisis, d = fechaDe(s.inicio);
      if (!a || a.nada || !d) return;
      var f = iso(d);
      if (f < inicio) return;
      var ok = 0, tot = 0;
      (a.objetivos || []).forEach(function (o) { tot++; if (o.ok) ok++; });
      var tipo = tipoDe(a), ruta = s.ruta ? String(s.ruta).split(" desde ")[0] : "";
      out.push({ f: f, t: d.getTime(), a: a, ok: ok, tot: tot, min: s.min, tipo: tipo, ef: s.eftp || null,
                 tras: tipo === "base" && duro[f] != null && d.getTime() > duro[f],
                 nombre: tipo === "fuerte" ? "A tope" + (ruta ? " · " + ruta : "")
                       : a.libre ? "Sesión libre" + (ruta ? " · " + ruta : "") : (a.sesion || "Rodillo") });
    });
    return out.sort(function (p, q) { return p.t - q.t; });
  }

  /* El mejor mes de rodillo ANTES del plan: la referencia de «cómo estaba». */
  function referencia(actividades, inicio) {
    var porMes = {};
    (actividades || []).forEach(function (a) {
      var f = String(a.fecha || "").slice(0, 10);
      if (!f || f >= inicio || !esRodillo(a)) return;
      if ((a.min_mov || 0) < 30 || !a.pot_media || !a.pulso_med) return;
      (porMes[f.slice(0, 7)] = porMes[f.slice(0, 7)] || []).push(a);
    });
    var mejor = null;
    Object.keys(porMes).forEach(function (m) {
      var l = porMes[m];
      if (l.length < 4) return;
      var wp = mediana(l.map(function (a) { return a.pot_media / a.pulso_med; }));
      if (!mejor || wp > mejor.wppm) {
        mejor = { mes: m, n: l.length, wppm: wp,
                  w: mediana(l.map(function (a) { return a.pot_media; })),
                  ppm: mediana(l.map(function (a) { return a.pulso_med; })),
                  rpm: mediana(l.map(function (a) { return a.cadencia; })) };
      }
    });
    if (mejor) {
      var p = mejor.mes.split("-");
      mejor.et = MES[(+p[1]) - 1] + " " + p[0];
    }
    return mejor;
  }

  function semanasDelPlan(plan, actividades, hoy) {
    var r = (plan && plan.rampa) || [];
    return r.map(function (w) {
      var hecha = 0, n = 0;
      (actividades || []).forEach(function (a) {
        var f = String(a.fecha || "").slice(0, 10);
        if (f >= w.desde && f <= w.hasta && a.esfuerzo != null) { hecha += a.esfuerzo; n++; }
      });
      return { n: w.n, desde: w.desde, hasta: w.hasta, prevista: w.carga, hecha: hecha, act: n,
               /* 16-dic-2026: sólo si la nota EMPIEZA por «descarga». La semana 13 dice «tres semanas y la cuarta de descarga» y salía sombreada como si lo fuera. */
               descarga: /^\s*DESCARGA/i.test(w.nota || ""), test: /test/i.test(w.nota || ""),
               curso: hoy >= w.desde && hoy <= w.hasta, futura: hoy < w.desde };
    });
  }

  /* La FTP declarada sale de la tarea del plan («Poner la FTP en 155 W…»). */
  function ftpDeclarada(plan, inicio) {
    var t = ((plan && plan.tareas) || []).filter(function (x) { return x.id && /^ftp\d+/.test(x.id); })[0];
    var w = t ? +String(t.id).replace(/\D/g, "") : null;
    return w ? { w: w, f: inicio } : null;
  }

  /* ---------- un gráfico de línea, un solo eje ----------
     o = { id, puntos:[{x:ms, y, f, et}], dom:[ms0, ms1], umbral:{y, et, malo:"arriba"|"abajo"},
           ref:{y, et}, banda:[y0,y1,et], semanas, fmt(y), suf, dec, minY, maxY } */
  /* El ancho del dibujo se decide al pintar: a 640 en un móvil las letras
     quedaban de 5 px. En pantalla estrecha se dibuja a 360 y se lee igual. */
  var W = 640, H = 190, M = { l: 44, r: 58, t: 14, b: 30 };
  function medidas() {
    var estrecha = global.innerWidth && global.innerWidth < 620;
    W = estrecha ? 360 : 640; H = estrecha ? 200 : 190;
    M = estrecha ? { l: 36, r: 50, t: 14, b: 30 } : { l: 44, r: 58, t: 14, b: 30 };
  }

  function grafico(o) {
    /* baja · 10-oct-2026: sin puntos el dibujo salía con NaN por todas partes */
    var pts = (o.puntos || []).filter(function (p) { return p && p.y != null && isFinite(p.y) && isFinite(p.x); });
    o.puntos = pts;
    if (REC_AV) {
      var dec = 0; try { var mu = String(o.fmt ? o.fmt(1.23456) : "1").match(/[.,](\d+)/); dec = mu ? mu[1].length : 0; } catch (eD) {}
      REC_AV.g.push({ t: sinEtq(o.titulo), dom: o.dom || null, suf: o.suf || "", dec: dec,
        p: pts.map(function (p) { return [p.x, Math.round(p.y * 1000) / 1000, p.f || "", sinEtq(p.et || ""), p.mal ? 1 : 0]; }),
        um: o.umbral ? { y: o.umbral.y, et: sinEtq(o.umbral.et) } : null, ref: o.ref ? { y: o.ref.y, et: sinEtq(o.ref.et) } : null,
        esc: (o.escalones || []).map(function (e) { return [e.x, e.y]; }),
        meta: (o.meta || []).map(function (e) { return [e.x, e.y]; }), metaEt: sinEtq(o.metaEt || ""),
        banda: o.banda ? [o.banda[0], o.banda[1], sinEtq(o.banda[2])] : null, minY: o.minY != null ? o.minY : null, maxY: o.maxY != null ? o.maxY : null, rangoMin: o.rangoMin || null,
        sem: (o.semanas || []).filter(function (w) { return w && (w.descarga || w.test) && w.desde && w.hasta; })
                               .map(function (w) { return [msDe(w.desde), msDe(w.hasta) + DIA, w.test && w.descarga ? "descarga · test" : w.test ? "test" : "descarga"]; }) });
    }
    var ys = pts.map(function (p) { return p.y; });
    if (o.umbral) ys.push(o.umbral.y);
    if (o.ref) ys.push(o.ref.y);
    if (o.banda) ys.push(o.banda[0], o.banda[1]);
    if (o.extra) ys = ys.concat(o.extra);
    if (o.meta) o.meta.forEach(function (e) { ys.push(e.y); });
    ys = ys.filter(function (v) { return v != null && isFinite(v); });
    if (!ys.length || !o.dom || !(o.dom[1] > o.dom[0])) return '<p class="av-sub">Sin datos todavía.</p>';
    var y0 = o.minY != null ? o.minY : Math.min.apply(null, ys);
    var y1 = o.maxY != null ? o.maxY : Math.max.apply(null, ys);
    if (y1 - y0 < (o.rangoMin || 1)) { var c = (y0 + y1) / 2; y0 = c - (o.rangoMin || 1) / 2; y1 = c + (o.rangoMin || 1) / 2; }
    var pad = (y1 - y0) * 0.12; y0 -= pad; y1 += pad;
    var x0 = o.dom[0], x1 = o.dom[1];
    function X(v) { return M.l + (v - x0) / (x1 - x0) * (W - M.l - M.r); }
    function Y(v) { return H - M.b - (v - y0) / (y1 - y0) * (H - M.t - M.b); }
    var s = [];
    /* las semanas de descarga y de test, como fondo: dicen por qué un punto cae */
    (o.semanas || []).forEach(function (w) {
      var a = msDe(w.desde), b = msDe(w.hasta) + DIA;
      if (b < x0 || a > x1) return;
      if (w.descarga || w.test) {
        s.push('<rect class="av-desc" x="' + X(Math.max(a, x0)).toFixed(1) + '" y="' + M.t + '" width="' +
          (X(Math.min(b, x1)) - X(Math.max(a, x0))).toFixed(1) + '" height="' + (H - M.t - M.b) + '"/>' +
          '<text class="av-desc-t" x="' + (X(Math.max(a, x0)) + 4).toFixed(1) + '" y="' + (M.t + 10) + '">' +
          (w.test && w.descarga ? "descarga · test" : w.test ? "test" : "descarga") + "</text>");
      }
    });
    /* la revisión de cada semana: raya discontinua en el lunes siguiente, que
       es cuando empieza a mandar lo decidido. Tocarla enseña la decisión. */
    (o.semanas || []).forEach(function (w) {
      if (!w.rev || !w.hasta) return;
      var xr = msDe(w.hasta) + DIA;
      if (xr < x0 || xr > x1) return;
      var xx = X(xr).toFixed(1);
      s.push('<g class="av-rev' + (w.rev.pendiente ? " pte" : "") + '"><title>' +
        esc("Revisión de la semana " + w.n + ": " + w.rev.resumen) + "</title>" +
        '<line x1="' + xx + '" x2="' + xx + '" y1="' + M.t + '" y2="' + (H - M.b) + '"/>' +
        '<rect x="' + (X(xr) - 1).toFixed(1) + '" y="' + (M.t - 2) + '" width="44" height="14" rx="3"/>' +
        '<text x="' + (X(xr) + 3).toFixed(1) + '" y="' + (M.t + 8) + '">Rev. S' + w.n + "</text></g>");
    });
    /* rejilla: tres valores en el eje y */
    for (var k = 0; k <= 2; k++) {
      var yv = y0 + pad + (y1 - y0 - 2 * pad) * k / 2;
      s.push('<line class="av-grid" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(yv).toFixed(1) + '" y2="' + Y(yv).toFixed(1) + '"/>' +
        '<text class="av-eje" x="' + (M.l - 6) + '" y="' + (Y(yv) + 3.5).toFixed(1) + '" text-anchor="end">' + o.fmt(yv) + "</text>");
    }
    /* eje x: el lunes de cada semana del plan, con su número */
    (o.semanas || []).forEach(function (w) {
      var a = msDe(w.desde);
      if (a < x0 || a > x1) return;
      s.push('<line class="av-tick" x1="' + X(a).toFixed(1) + '" x2="' + X(a).toFixed(1) + '" y1="' + (H - M.b) + '" y2="' + (H - M.b + 4) + '"/>' +
        '<text class="av-eje" x="' + X(a).toFixed(1) + '" y="' + (H - M.b + 15) + '" text-anchor="middle">S' + w.n + "</text>" +
        '<text class="av-eje av-eje2" x="' + X(a).toFixed(1) + '" y="' + (H - M.b + 26) + '" text-anchor="middle">' + diaCorto(w.desde) + "</text>");
    });
    if (o.banda) {
      s.push('<rect class="av-banda" x="' + M.l + '" width="' + (W - M.l - M.r) + '" y="' + Y(o.banda[1]).toFixed(1) +
        '" height="' + (Y(o.banda[0]) - Y(o.banda[1])).toFixed(1) + '"/>' +
        '<text class="av-et-der" x="' + (W - M.r + 4) + '" y="' + (Y((o.banda[0] + o.banda[1]) / 2) + 3).toFixed(1) + '">' + o.banda[2] + "</text>");
    }
    if (o.meta && o.meta.length) {   /* un objetivo que cambia por semanas: escalones discontinuos */
      var dm = "";
      o.meta.forEach(function (e, i) {
        var xa = X(Math.max(e.x, x0)), xb = X(i + 1 < o.meta.length ? o.meta[i + 1].x : x1);
        dm += (i ? "L" : "M") + xa.toFixed(1) + " " + Y(e.y).toFixed(1) + "L" + xb.toFixed(1) + " " + Y(e.y).toFixed(1);
      });
      var ultm = o.meta[o.meta.length - 1];
      s.push('<path class="av-umbral" fill="none" d="' + dm + '"/>' +
        '<text class="av-et-der av-umbral-t" x="' + (W - M.r + 4) + '" y="' + (Y(ultm.y) + 3).toFixed(1) + '">' + (o.metaEt || "objetivo") + "</text>");
    }
    if (o.umbral) {
      s.push('<line class="av-umbral" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(o.umbral.y).toFixed(1) + '" y2="' + Y(o.umbral.y).toFixed(1) + '"/>' +
        '<text class="av-et-der av-umbral-t" x="' + (W - M.r + 4) + '" y="' + (Y(o.umbral.y) + 3).toFixed(1) + '">' + o.umbral.et + "</text>");
    }
    if (o.ref) {
      s.push('<line class="av-ref" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(o.ref.y).toFixed(1) + '" y2="' + Y(o.ref.y).toFixed(1) + '"/>' +
        '<text class="av-et-der av-ref-t" x="' + (W - M.r + 4) + '" y="' + (Y(o.ref.y) + 3).toFixed(1) + '">' + o.ref.et + "</text>");
    }
    if (o.escalones) {               /* la FTP: un valor que dura hasta el siguiente */
      var d = "";
      o.escalones.forEach(function (e, i) {
        var xa = X(Math.max(e.x, x0)), xb = X(i + 1 < o.escalones.length ? o.escalones[i + 1].x : x1);
        d += (i ? "L" : "M") + xa.toFixed(1) + " " + Y(e.y).toFixed(1) + "L" + xb.toFixed(1) + " " + Y(e.y).toFixed(1);
      });
      s.push('<path class="av-linea" d="' + d + '"/>');
      /* 14-dic-2026 (Carlos: «ese 185 W encima de la línea está mal»). El número
         grande era el del último PUNTO (la estimación del último día fuerte, 185),
         pintado encima de la línea del plan (195): parecía que la FTP era 185.
         Con escalones, el número que se escribe es el de la LÍNEA, al final de
         ella; los puntos se quedan sin número (lo dan al pasar por encima). */
      var eU = o.escalones[o.escalones.length - 1];
      if (eU) s.push('<text class="av-et-pt" text-anchor="end" x="' + (X(x1) - 4).toFixed(1) + '" y="' + (Y(eU.y) - 8).toFixed(1) + '">' + o.fmt(eU.y) + (o.suf || "") + "</text>");
    } else if (pts.length > 1) {
      s.push('<path class="av-linea" d="' + pts.map(function (p, i) {
        return (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p.y).toFixed(1);
      }).join("") + '"/>');
    }
    pts.forEach(function (p, i) {
      var ult = i === pts.length - 1;
      s.push('<g class="av-pt' + (p.mal ? " av-mal" : "") + '"><circle class="av-hit" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="12"/>' +
        '<circle class="av-dot" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="4.5"/>' +
        "<title>" + esc(diaCorto(p.f) + " · " + p.et + ": " + o.fmt(p.y) + (o.suf || "")) + "</title></g>" +
        (ult && !o.escalones ? '<text class="av-et-pt" x="' + (X(p.x) + 8).toFixed(1) + '" y="' + (Y(p.y) - 8).toFixed(1) + '">' + o.fmt(p.y) + (o.suf || "") + "</text>" : ""));
    });
    if (!pts.length && !o.escalones) {
      s.push('<text class="av-vacio" x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle">Sin sesiones analizadas todavía</text>');
    }
    return '<svg class="av-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.titulo) + '">' + s.join("") + "</svg>";
  }

  function tabla(cab, filas) {
    return '<details class="av-datos"><summary>Ver los datos</summary><table><thead><tr>' +
      cab.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" +
      filas.map(function (f) { return "<tr>" + f.map(function (c, i) { return (i ? "<td>" : "<th>") + c + (i ? "</td>" : "</th>"); }).join("") + "</tr>"; }).join("") +
      "</tbody></table></details>";
  }

  function tarjeta(titulo, sub, cuerpo, pie) {
    if (REC_AV) { REC_AV.c.push({ t: sinEtq(titulo), sub: sinEtq(sub), pie: sinEtq(pie), g: REC_AV.g }); REC_AV.g = []; }
    return '<section class="av-tarjeta"><h3>' + titulo + "</h3>" +
      (sub ? '<p class="av-sub">' + sub + "</p>" : "") + cuerpo +
      (pie ? '<p class="av-pie">' + pie + "</p>" : "") + "</section>";
  }

  function cambio(a, b, dec, suf, mejorSiBaja) {
    if (a == null || b == null) return "";
    var d = b - a;
    if (Math.abs(d) < Math.pow(10, -(dec || 0)) / 2) return '<span class="av-igual">igual</span>';
    var bien = mejorSiBaja ? d < 0 : d > 0;
    return '<span class="' + (bien ? "av-mejor" : "av-peor") + '">' + (d > 0 ? "+" : "−") + num(Math.abs(d), dec) + (suf || "") + "</span>";
  }

  /* ---------- EL FANTASMA: tú en tu subida anterior ----------
     Carlos, 1-oct-2026: «x meses antes de tu tope estabas en este punto…
     ahora estás aquí». Comprobado ese día que hoy está más bajo que en
     cualquier momento desde 2021, así que no se busca «cuándo estuve así»:
     se ALINEA POR SEMANAS desde el inicio de cada subida. La de 2022 empieza
     con su primer rodillo, el 18-nov-2021 (antes no hay rodillo: comprobado
     en el archivo 2013-2021). Las semanas 1-10 de entonces no tienen vatios:
     el reloj grababa sin el potenciómetro; el primero es del 31-ene-2022.
     LOS VATIOS DE ENTONCES SE CORRIGEN: se midieron con pedales Assioma y
     Carlos estima que marcaban un 10 % más que la Kickr Bike. Es SU
     estimación, sin medir: se mide con una sesión con los pedales montados
     en la Kickr, y entonces se cambia FACTOR y nada más. */
  var FANTASMA = { inicio: "2021-11-18", et: "2022", factor: 0.90,
    aviso: "Vatios de 2022 (pedales Assioma) corregidos −10 %: estimación tuya, sin medir todavía." };

  function esBici(a) { return a && (a.rodillo === true || a.tipo === "VirtualRide" || a.tipo === "Ride"); }

  /* v713 · 4-dic-2026 (Carlos: «¿este gráfico está bien?»). Las semanas de «ahora»
     se cortaban cada 7 días desde el 18-sep, que fue viernes: iban de viernes a
     jueves y no coincidían con las del plan (S1 del 18 al 27-sep, y luego de lunes
     a domingo). El viernes salía una semana nueva a cero. Con sem2 (el lunes en
     que empieza la S2) las semanas son LAS DEL PLAN. */
  function semanaDe(f, inicio, sem2) {
    var d = msDe(f);
    if (sem2 && msDe(sem2) > msDe(inicio)) {
      if (d < msDe(inicio)) return 0;
      if (d < msDe(sem2)) return 1;
      return Math.floor(Math.round((d - msDe(sem2)) / DIA) / 7) + 2;
    }
    return Math.floor(Math.round((d - msDe(inicio)) / DIA) / 7) + 1;
  }

  function porSemanas(acts, curvas, inicio, factor, nSem, sem2) {
    var i0 = msDe(inicio), out = [];
    for (var k = 1; k <= nSem; k++) out.push({ k: k, min: 0, n: 0, wp: [], dia: {}, m20: null });
    (acts || []).forEach(function (a) {
      if (!esBici(a)) return;
      var f = String(a.fecha || "").slice(0, 10);
      if (!f) return;
      /* M16 · 10-oct-2026: días enteros redondeados antes de partir en semanas;
         con el cambio de hora a un jueves de verano le faltaba una hora y caía
         en la semana anterior. */
      var k = semanaDe(f, inicio, sem2);
      if (k < 1 || k > nSem) return;
      var s = out[k - 1];
      s.n++; s.min += a.min_mov || 0;
      /* 29-dic-2026 (Carlos: «¿y no poner el mejor del día?… ver ese dato cuando he batido en 15 W mi FTP no es muy
         esclarecedor»): antes entraban todas las de 30 min o más y se cogía la del medio; el día de la carrera de Cotos
         la carrera (26 min) quedaba fuera y el rodar suelto de después tiraba hacia abajo. Ahora cada DÍA aporta un
         valor, el mejor de sus actividades de 20 min o más, y la semana es la mediana de sus días. Igual en los dos años. */
      if (a.pot_media && a.pulso_med && (a.min_mov || 0) >= 20) { var wpA = a.pot_media * factor / a.pulso_med; if (!(s.dia[f] >= wpA)) s.dia[f] = wpA; }
      var c = curvas && a.id && curvas[a.id];
      if (c && c["1200"]) s.m20 = Math.max(s.m20 || 0, c["1200"] * factor);
    });
    out.forEach(function (s) { s.wp = Object.keys(s.dia).map(function (d) { return s.dia[d]; }); s.wppm = mediana(s.wp); s.h = s.min / 60; });
    return out;
  }

  /* gráfico por semanas de la subida, dos series en el mismo eje */
  function graficoSem(o) {
    var ser = o.series, K = o.K, ys = [];
    ser.forEach(function (S) { S.puntos.forEach(function (p) { if (p.y != null) ys.push(p.y); }); });
    if (!ys.length) return '<p class="av-sub">Sin datos todavía.</p>';
    var y0 = o.minY != null ? o.minY : Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (y1 - y0 < (o.rangoMin || 1)) { var c = (y0 + y1) / 2; y0 = c - o.rangoMin / 2; y1 = c + o.rangoMin / 2; if (o.minY != null) { y0 = o.minY; } }
    var pad = (y1 - y0) * 0.12; y1 += pad; if (o.minY == null) y0 -= pad;
    function X(k) { return M.l + (k - 1) / (K - 1) * (W - M.l - M.r); }
    function Y(v) { return H - M.b - (v - y0) / (y1 - y0) * (H - M.t - M.b); }
    var s = [];
    for (var g = 0; g <= 2; g++) {
      var yv = y0 + (y1 - y0) * (g / 2) * 0.9 + (g ? 0 : 0);
      s.push('<line class="av-grid" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(yv).toFixed(1) + '" y2="' + Y(yv).toFixed(1) + '"/>' +
        '<text class="av-eje" x="' + (M.l - 6) + '" y="' + (Y(yv) + 3.5).toFixed(1) + '" text-anchor="end">' + o.fmt(yv) + "</text>");
    }
    var paso = K > 16 ? 4 : K > 8 ? 2 : 1;
    for (var k = 1; k <= K; k += paso) {
      s.push('<text class="av-eje" x="' + X(k).toFixed(1) + '" y="' + (H - M.b + 15) + '" text-anchor="middle">' + k + "</text>");
    }
    s.push('<text class="av-eje av-eje2" x="' + ((M.l + W - M.r) / 2) + '" y="' + (H - M.b + 27) + '" text-anchor="middle">semana de la subida</text>');
    if (o.hoyK) {
      s.push('<line class="av-hoy" x1="' + X(o.hoyK).toFixed(1) + '" x2="' + X(o.hoyK).toFixed(1) + '" y1="' + M.t + '" y2="' + (H - M.b) + '"/>' +
        '<text class="av-desc-t" x="' + (X(o.hoyK) + 3).toFixed(1) + '" y="' + (M.t + 9) + '">hoy</text>');
    }
    ser.forEach(function (S) {
      var tramos = [], cur = [];
      S.puntos.forEach(function (p) { if (p.y == null) { if (cur.length) tramos.push(cur); cur = []; } else cur.push(p); });
      if (cur.length) tramos.push(cur);
      tramos.forEach(function (t) {
        /* v713: la semana sin acabar no se une con línea continua */
        if (S.abierta && t.length > 1 && t[t.length - 1].k === S.abierta) {
          var a = t[t.length - 2], b = t[t.length - 1];
          s.push('<path class="' + S.clase + '" style="stroke-dasharray:3 4;opacity:.7" d="M' + X(a.k).toFixed(1) + " " + Y(a.y).toFixed(1) +
            "L" + X(b.k).toFixed(1) + " " + Y(b.y).toFixed(1) + '"/>');
          t = t.slice(0, -1);
        }
        if (t.length > 1) s.push('<path class="' + S.clase + '" d="' + t.map(function (p, i) {
          return (i ? "L" : "M") + X(p.k).toFixed(1) + " " + Y(p.y).toFixed(1); }).join("") + '"/>');
      });
      var ult = null;
      S.puntos.forEach(function (p) {
        if (p.y == null) return; ult = p;
        s.push('<g><circle class="av-hit" cx="' + X(p.k).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="10"/>' +
          '<circle class="' + S.clase + '-dot" cx="' + X(p.k).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (S.clase === "av-fant" ? 3 : 4.5) + '"' +
          (S.abierta === p.k ? ' style="fill:#fff;stroke:var(--azul,#2f5c8a)"' : "") + '/>' +
          "<title>" + esc(S.nombre + " · semana " + p.k + ": " + o.fmt(p.y) + (o.suf || "") + (S.abierta === p.k ? " (semana sin acabar)" : "")) + "</title></g>");
      });
      if (ult) s.push('<text class="av-et-pt ' + S.clase + '-t" x="' + (X(ult.k) + 7).toFixed(1) + '" y="' + (Y(ult.y) + 4).toFixed(1) + '">' + S.nombre +
        (S.abierta === ult.k ? " (semana sin acabar)" : "") + "</text>");
    });
    return '<svg class="av-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.titulo) + '">' + s.join("") + "</svg>";
  }

  function htmlFantasma(o, inicioPlan, hoy, sem2) {
    if (!o.todas || !o.todas.length) return "";
    var F = FANTASMA;
    var hoyK = semanaDe(hoy, inicioPlan, sem2);
    var K = Math.max(hoyK + 6, 12);
    var ent = porSemanas(o.todas, o.curvas, F.inicio, F.factor, 120);
    var aho = porSemanas(o.todas, o.curvas, inicioPlan, 1, K, sem2);
    if (!ent.some(function (s) { return s.n; })) return "";
    var entK = ent.slice(0, K);
    function serie(lista, campo, hasta) {
      return lista.map(function (s) { return { k: s.k, y: (hasta && s.k > hasta) ? null : (s[campo] != null && (campo !== "h" || s.n || s.k <= hasta) ? s[campo] : null) }; });
    }
    var leyenda = '<div class="av-leyenda"><span><i class="av-l-hecha"></i>Ahora (desde el ' + diaCorto(inicioPlan) + ")</span>" +
      '<span><i class="av-l-fant"></i>' + F.et + " (desde el " + diaCorto(F.inicio) + " de 2021)</span></div>";
    var g1 = graficoSem({ titulo: "Vatios por pulsación", K: K, hoyK: hoyK, fmt: function (v) { return num(v, 2); }, rangoMin: 0.3,
      series: [{ nombre: F.et, clase: "av-fant", puntos: serie(entK, "wppm") },
               { nombre: "ahora", clase: "av-ahora", puntos: serie(aho, "wppm", hoyK) }] });
    var g2 = graficoSem({ titulo: "Horas de bici por semana", K: K, hoyK: hoyK, fmt: function (v) { return num(v, 0); }, suf: " h", rangoMin: 4, minY: 0,
      series: [{ nombre: F.et, clase: "av-fant", puntos: entK.map(function (s) { return { k: s.k, y: s.h }; }) },
               { nombre: "ahora", clase: "av-ahora", abierta: hoyK, puntos: aho.map(function (s) { return { k: s.k, y: s.k <= hoyK ? s.h : null }; }) }] });
    var g3 = graficoSem({ titulo: "Mejores 20 minutos", K: K, hoyK: hoyK, fmt: function (v) { return num(v, 0); }, suf: " W", rangoMin: 40,
      series: [{ nombre: F.et, clase: "av-fant", puntos: serie(entK, "m20") },
               { nombre: "ahora", clase: "av-ahora", puntos: serie(aho, "m20", hoyK) }] });

    /* la comparación en palabras, en la última semana con dato de las dos */
    var txt = [], primeroEnt = null;
    for (var i = 0; i < ent.length; i++) if (ent[i].wppm != null) { primeroEnt = ent[i]; break; }
    var ultAho = null;
    aho.forEach(function (s) { if (s.k <= hoyK && s.wppm != null) ultAho = s; });
    if (ultAho) {
      var mismo = ent[ultAho.k - 1];
      if (mismo && mismo.wppm != null) {
        txt.push("En la semana " + ultAho.k + " de " + F.et + " ibas a " + num(mismo.wppm, 2) + " vatios por pulsación; ahora, a " + num(ultAho.wppm, 2) + ".");
      } else if (primeroEnt) {
        txt.push("En la semana " + ultAho.k + " de " + F.et + " todavía no medías vatios. El primer dato de entonces es de la semana " +
          primeroEnt.k + ": " + num(primeroEnt.wppm, 2) + " vatios por pulsación. Ahora, en la semana " + ultAho.k + ": " + num(ultAho.wppm, 2) + ".");
      }
    }
    var hAho = aho.slice(0, hoyK).reduce(function (t, s) { return t + s.h; }, 0);
    var hEnt = ent.slice(0, hoyK).reduce(function (t, s) { return t + s.h; }, 0);
    txt.push("Horas de bici acumuladas hasta esta semana: " + num(hAho, 1) + " h ahora, " + num(hEnt, 1) + " h en " + F.et + ".");
    for (var j = 0; j < ent.length; j++) {
      if (ent[j].m20 != null && ent[j].m20 * 0.95 >= FTP_OBJETIVO) {
        var d0 = new Date(msDe(F.inicio)), d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + (ent[j].k - 1) * 7);
        txt.push("Aquella subida llegó a una FTP de " + FTP_OBJETIVO + " (ya corregida) en la semana " + ent[j].k +
          " (" + MES[d.getMonth()] + " " + d.getFullYear() + "): algo más de un año.");
        break;
      }
    }
    return tarjeta("Tú ahora y tú en " + F.et,
      "Las dos subidas alineadas por semanas desde su primer día (las de ahora son las semanas del plan, de lunes a domingo). No es para competir con aquel: es para ver si el ritmo de mejora se parece. Vatios por pulsación: de cada día, su mejor actividad de 20 minutos o más; de la semana, el día del medio. " +
      F.aviso,
      leyenda +
      '<h4 class="av-h4">Vatios por pulsación</h4>' + g1 +
      '<h4 class="av-h4">Horas de bici por semana</h4>' + g2 +
      '<h4 class="av-h4">Mejores 20 minutos</h4>' + g3 +
      '<p class="av-sub av-nota20">Tus mejores 20 minutos sólo son tu tope en las semanas con un esfuerzo fuerte (el test del 3 nov, una carrera); en las demás salen de rodajes suaves y no se comparan.</p>' +
      '<p class="av-lect">' + txt.join(" ") + "</p>" +
      tabla(["Semana", F.et + " W/ppm", "ahora W/ppm", F.et + " h", "ahora h", F.et + " 20′", "ahora 20′"],
        entK.map(function (s, i) { var a = aho[i];
          return [String(s.k), num(s.wppm, 2), a && a.k <= hoyK ? num(a.wppm, 2) : "", num(s.h, 1), a && a.k <= hoyK ? num(a.h, 1) : "",
                  num(s.m20, 0), a && a.k <= hoyK ? num(a.m20, 0) : ""]; })), "");
  }

  /* ---------- la pantalla ---------- */
  /* ============ TIEMPO EN ZONAS DE PULSO  ·  29-dic-2026 ============
     Carlos, con la pantalla de totales de Intervals delante: «¿podemos pintar el
     tiempo en zonas de frecuencia cardiaca para saber el dato? Con algo similar a
     esta captura y selector de fechas».
     · El dato YA venía: cada actividad de salud.json trae `min_zonas`, los minutos
       en cada una de las 7 zonas de pulso, contados por Intervals con el umbral
       que tuviera puesto ese día (161 desde el 29-dic-2026; antes, 164). Aquí no
       se recalcula nada: se suma.
     · La fuerza queda fuera, como en Intervals (no es trabajo cardiovascular).
     · Es la única tarjeta con botones: periodo (esta semana, 4 semanas, este plan,
       este año, todo, o dos fechas a mano) y qué se cuenta (todo, bici, a pie).
       Lo elegido se recuerda mientras la app esté abierta.
     · No pasa por `tarjeta()`: así no viaja a la ficha del simulador, que sólo
       sabe pintar gráficas. */
  var ZP = { acts: [], hoy: "", inicio: "", per: "plan", desde: "", hasta: "", tipo: "todo" };
  var ZP_NOM = ["Recuperación", "Aeróbica", "Tempo", "Bajo el umbral", "Sobre el umbral", "Capacidad aeróbica", "Anaeróbica"];
  var ZP_PER = [["sem", "Esta semana"], ["4s", "4 semanas"], ["plan", "Este plan"], ["anio", "Este año"], ["todo", "Todo"]];
  var ZP_TIPO = [["todo", "Todo"], ["bici", "Bici"], ["pie", "A pie"]];
  function zpDia(a) { return String(a.fecha || "").slice(0, 10); }
  function zpVale(a) { return a && a.min_zonas && a.min_zonas.length && a.tipo !== "WeightTraining"; }
  function zpEsBici(a) { return a.rodillo === true || a.tipo === "VirtualRide" || a.tipo === "Ride"; }
  function zpHM(min) {
    min = Math.round(min || 0);
    var h = Math.floor(min / 60), m = min % 60;
    return h ? h + " h " + dosD(m) + " min" : m + " min";
  }
  function zpRango() {
    var hoy = ZP.hoy, con = ZP.acts.filter(zpVale).map(zpDia).sort(), primero = con[0] || hoy;
    if (ZP.per === "fechas") {
      var d = ZP.desde || primero, h = ZP.hasta || hoy;
      return d <= h ? [d, h] : [h, d];
    }
    if (ZP.per === "sem") { var t = new Date(msDe(hoy)); return [iso(new Date(t.getTime() - ((t.getDay() + 6) % 7) * DIA)), hoy]; }
    if (ZP.per === "4s") return [iso(new Date(msDe(hoy) - 27 * DIA)), hoy];
    if (ZP.per === "anio") return [hoy.slice(0, 4) + "-01-01", hoy];
    if (ZP.per === "todo") return [primero, hoy];
    return [ZP.inicio || primero, hoy];
  }
  function zpDentro() {
    var r = zpRango(), d0 = r[0], d1 = r[1];
    var acts = ZP.acts.filter(function (a) {
      if (!zpVale(a)) return false;
      var f = zpDia(a);
      if (f < d0 || f > d1) return false;
      return ZP.tipo === "todo" || (ZP.tipo === "bici") === zpEsBici(a);
    });
    var z = [0, 0, 0, 0, 0, 0, 0], tot = 0;
    acts.forEach(function (a) { for (var i = 0; i < 7; i++) { var v = +a.min_zonas[i] || 0; z[i] += v; tot += v; } });
    var max = Math.max.apply(null, z) || 1;
    var pc = function (v) { return tot ? num(v / tot * 100, 1) + " %" : "—"; };
    var bot = function (lista, attr, sel) {
      return lista.map(function (b) {
        return '<button type="button" class="zp-b' + (b[0] === sel ? " on" : "") + '" ' + attr + '="' + b[0] + '">' + b[1] + "</button>";
      }).join("");
    };
    var h = '<div class="zp-ctl">' + bot(ZP_PER, "data-zp-per", ZP.per) + "</div>" +
      '<div class="zp-ctl"><label>Del <input type="date" data-zp-f="desde" value="' + d0 + '" max="' + ZP.hoy + '"></label>' +
      '<label>al <input type="date" data-zp-f="hasta" value="' + d1 + '" max="' + ZP.hoy + '"></label>' +
      '<span class="zp-sep"></span>' + bot(ZP_TIPO, "data-zp-tipo", ZP.tipo) + "</div>";
    if (!acts.length) return h + '<p class="av-sub">No hay actividades con pulso entre el ' + diaCorto(d0) + " y el " + diaCorto(d1) + ".</p>";
    h += '<p class="zp-tot"><b>' + zpHM(tot) + "</b> con pulso en " + acts.length + (acts.length === 1 ? " actividad" : " actividades") +
      " · del " + diaCorto(d0) + (d0.slice(0, 4) !== d1.slice(0, 4) ? " de " + d0.slice(0, 4) : "") + " al " + diaCorto(d1) + (d0.slice(0, 4) !== d1.slice(0, 4) ? " de " + d1.slice(0, 4) : "") + "</p>";
    h += '<div class="zp-filas">' + z.map(function (v, i) {
      return '<div class="zp-fila"><span class="zp-z">Z' + (i + 1) + '</span><span class="zp-n">' + ZP_NOM[i] + "</span>" +
        '<span class="zp-barra"><i class="zp-c' + (i + 1) + '" style="width:' + (v / max * 100).toFixed(1) + '%"></i></span>' +
        '<span class="zp-t">' + (v ? zpHM(v) : "—") + '</span><span class="zp-p">' + (v ? pc(v) : "") + "</span></div>";
    }).join("") + "</div>";
    var g = [["Suave · Z1 y Z2", z[0] + z[1], "zp-c2"], ["Medio · Z3 y Z4", z[2] + z[3], "zp-c4"], ["Fuerte · Z5 o más", z[4] + z[5] + z[6], "zp-c5"]];
    h += '<div class="zp-res">' + g.map(function (x) {
      return '<div class="zp-fila"><span class="zp-n zp-ng">' + x[0] + '</span><span class="zp-barra"><i class="' + x[2] + '" style="width:' +
        (tot ? x[1] / tot * 100 : 0).toFixed(1) + '%"></i></span><span class="zp-t">' + zpHM(x[1]) + '</span><span class="zp-p">' + pc(x[1]) + "</span></div>";
    }).join("") + "</div>";
    /* los datos: actividad a actividad si el periodo es corto; por meses si es largo */
    var largo = (msDe(d1) - msDe(d0)) / DIA > 62, filas;
    if (largo) {
      var mes = {};
      acts.forEach(function (a) { var k = zpDia(a).slice(0, 7); if (!mes[k]) mes[k] = [0, 0, 0, 0, 0, 0, 0]; for (var i = 0; i < 7; i++) mes[k][i] += +a.min_zonas[i] || 0; });
      filas = Object.keys(mes).sort().reverse().map(function (k) {
        return [MES[+k.slice(5, 7) - 1] + " " + k.slice(0, 4)].concat(mes[k].map(function (v) { return v ? num(v, 0) : "·"; }));
      });
    } else {
      filas = acts.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (a) {
        return [diaCorto(zpDia(a)) + " · " + esc(String(a.nombre || a.tipo || "").replace(/^Simulador · /, ""))].concat(a.min_zonas.slice(0, 7).map(function (v) { return +v ? num(v, 0) : "·"; }));
      });
    }
    h += tabla([largo ? "Mes (minutos)" : "Actividad (minutos)", "Z1", "Z2", "Z3", "Z4", "Z5", "Z6", "Z7"], filas);
    return h;
  }
  function htmlZonas(o, inicio, hoy) {
    ZP.acts = o.actividades || []; ZP.hoy = hoy; ZP.inicio = inicio;
    if (!ZP.acts.some(zpVale)) return "";
    return '<section class="av-tarjeta"><h3>Tiempo en zonas de pulso</h3>' +
      '<p class="av-sub">Cuánto rato has pasado en cada zona. Elige el periodo y qué se cuenta.</p>' +
      '<div class="av-zonas">' + zpDentro() + "</div>" +
      '<p class="av-pie">Las zonas y sus cortes son los de Intervals, que los cuenta con el umbral de pulso que tuviera puesto cada día. ' +
      "La fuerza no entra. El pulso tarda en subir: en esfuerzos cortos marca menos zona de la que dicen los vatios.</p></section>";
  }
  if (global.document && !global.__zpZonas) {
    global.__zpZonas = true;
    var zpPinta = function (el) {
      var caja = el.closest ? el.closest(".av-zonas") : null;
      if (!caja) return;
      var ab = caja.querySelector(".av-datos"), abierta = !!(ab && ab.open);
      caja.innerHTML = zpDentro();
      if (abierta) { ab = caja.querySelector(".av-datos"); if (ab) ab.open = true; }
    };
    global.document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-zp-per],[data-zp-tipo]") : null;
      if (!b) return;
      if (b.hasAttribute("data-zp-per")) ZP.per = b.getAttribute("data-zp-per"); else ZP.tipo = b.getAttribute("data-zp-tipo");
      zpPinta(b);
    });
    global.document.addEventListener("change", function (ev) {
      var i = ev.target;
      if (!i || !i.getAttribute || !i.getAttribute("data-zp-f") || !/^\d{4}-\d\d-\d\d$/.test(i.value || "")) return;
      var r = zpRango();
      ZP.desde = r[0]; ZP.hasta = r[1]; ZP.per = "fechas";
      ZP[i.getAttribute("data-zp-f")] = i.value;
      zpPinta(i);
    });
  }


  function html(o) {
    var plan = o.plan || {}, r = plan.rampa || [];
    if (!r.length) return '<p class="nota-peque">No encuentro la rampa del plan (datos/plan.js).</p>';
    var hoy = o.hoy || iso(new Date());
    medidas();
    var inicio = r[0].desde, fin = r[r.length - 1].hasta;
    if (o.todo) {                                              /* P129 (ficha del simulador): desde la primera sesión analizada, aunque sea de un plan anterior */
      (o.sesiones || []).forEach(function (s) { var d0 = fechaDe(s.inicio); if (s.analisis && !s.analisis.nada && d0 && iso(d0) < inicio) inicio = iso(d0); });
    }
    var ses = sesionesDelPlan(o.sesiones, inicio);
    /* SIN REFERENCIA DEL PASADO RECIENTE (Carlos, 1-oct-2026): «no compares la
       subida de 2026… fue de sobreesfuerzo y no sé si todo lo que tengo ahora
       tiene que ver con esa fatiga… olvida 2026». La comparación con el pasado
       queda sólo en el fantasma de 2022. `referencia()` se conserva por si se
       pide otra vez, pero no se usa. */
    var ref = null;
    var sem = semanasDelPlan(plan, o.actividades, hoy);
    var actual = sem.filter(function (w) { return w.curso; })[0];
    /* la ventana: desde el principio del plan hasta una semana después de hoy,
       con un mínimo de cuatro semanas para que dos puntos no ocupen todo */
    var x0 = msDe(inicio), x1 = Math.max(msDe(hoy) + 7 * DIA, x0 + 28 * DIA);
    if (!o.todo && x1 > msDe(fin) + DIA) x1 = msDe(fin) + DIA;   /* P129: para la ficha, la ventana no se corta donde acaba la rampa */
    var dom = [x0, x1];
    var semVis = sem.filter(function (w) { return msDe(w.desde) <= x1; });

    /* 10-nov-2026, Carlos: «la deriva de la sesión de ftp también se va mucho y
       lo mismo hay que sacar el test». El test no es un rodillo de base: su
       deriva, sus vatios y su pulso no se comparan con los demás. Queda en el
       recuento, en las horas y en la FTP; fuera de deriva, W/ppm, potencia,
       pulso y cadencia. */
    /* 3-dic-2026: y lo mismo las series y las carreras o salidas a tope. Aquí
       sólo entran las de base (rodajes, la larga, la grupeta, la libre suave):
       se compara lo mismo con lo mismo. Lo demás tiene su tarjeta. */
    var sesZ = ses.filter(function (s) { return s.tipo === "base" && !s.tras; });   /* 29-dic-2026: sin los rodajes de después de una carrera */
    var sesF = ses.filter(function (s) { return s.tipo !== "base"; });
    var prim = sesZ[0], ult = sesZ[sesZ.length - 1];
    var horas = ses.reduce(function (t, s) { return t + (s.min || 0); }, 0) / 60;
    var ftpD = ftpDeclarada(plan, inicio);
    var tests = ses.filter(function (s) { return s.a.ftp_test; });
    /* LA FTP DEL PLAN (3-dic-2026). Desde el 29-nov no sale de un test: la da
       eftp.py con los esfuerzos fuertes de entrenos y carreras, y viaja en
       rodillo.json («eftp»: actual + historia día a día). Antes del primer día
       fiable (el test del 3-nov, que calibró) vale la declarada. */
    var EF = o.eftp || null, efH = [], efPasos = [], efPts = [];
    if (EF && EF.historia) {
      var visto = {};
      /* 16-dic-2026 (Carlos: «y el esfuerzo de FTP me ha puesto el último»). Dos
         carreras el mismo día dejan dos entradas con la misma fecha (197 y 175)
         y aquí se quedaba la última. El dato del día es el MEJOR: antes el
         fiable que el orientativo y, entre iguales, el más alto. La FTP del
         plan sí es la de la última entrada del día. */
      EF.historia.forEach(function (h) {
        if (!h || !h.fecha || h.fecha < inicio) return;
        var v0 = visto[h.fecha];
        var mejor = !v0 || (!!h.fiable && !v0.fiable) || (!!h.fiable === !!v0.fiable && (h.eftp || 0) > (v0.eftp || 0));
        var c = {}, k, base = mejor ? h : v0;
        for (k in base) if (base.hasOwnProperty(k)) c[k] = base[k];
        if (h.ftp_plan != null) c.ftp_plan = h.ftp_plan;
        visto[h.fecha] = c;
      });
      efH = Object.keys(visto).sort().map(function (k) { return visto[k]; });
      var dentro = false, ultY = null;
      efH.forEach(function (h) {
        if (h.fiable && h.eftp != null) {
          dentro = true;
          efPts.push({ x: msDe(h.fecha), y: h.eftp, f: h.fecha,
                       et: /^calibra/.test(h.nota || "") ? "20 minutos a tope (calibra)" : "esfuerzos fuertes" });
        }
        if (dentro && h.ftp_plan != null && h.ftp_plan !== ultY) {
          efPasos.push({ x: msDe(h.fecha), y: h.ftp_plan, f: h.fecha }); ultY = h.ftp_plan;
        }
      });
    }
    var conEf = efPasos.length > 0;
    var ftpAhora = conEf ? ((EF.actual && EF.actual.ftp_plan) || efPasos[efPasos.length - 1].y)
      : tests.length ? tests[tests.length - 1].a.ftp_test : (ftpD ? ftpD.w : null);
    var nTipo = {};
    ses.forEach(function (s) { nTipo[s.tipo] = (nTipo[s.tipo] || 0) + 1; });
    var reparto = ["base", "series", "fuerte", "test"].filter(function (k) { return nTipo[k]; })
      .map(function (k) { return nTipo[k] + " " + (k === "test" ? (nTipo[k] === 1 ? "test" : "tests") : TIPO_ET[k]); }).join(" · ");

    /* --- cifras de cabecera --- */
    function cifra(et, v, sub) {
      return '<div class="av-cifra"><span class="av-et">' + et + '</span><span class="av-v">' + v + "</span>" +
        (sub ? '<span class="av-csub">' + sub + "</span>" : "") + "</div>";
    }
    var cab = '<div class="av-cifras">' +
      cifra("Semana del plan", actual ? actual.n + " de " + r.length : "—",
            actual ? [actual.descarga ? "descarga" : "", actual.test ? "con test" : "", "empezó el " + diaCorto(inicio)]
              .filter(Boolean).join(" · ") : "") +
      cifra("Sesiones analizadas", ses.length + (ses.length === 1 ? " sesión" : " sesiones"), num(horas, 1) + " h" + (reparto ? "<br>" + reparto : "")) +
      cifra("Deriva · último rodaje", ult && ult.a.deriva != null ? num(ult.a.deriva, 1) + " %" : "—",
            prim && ult && prim !== ult && prim.a.deriva != null && ult.a.deriva != null
              ? "al empezar " + num(prim.a.deriva, 1) + " % · " + cambio(prim.a.deriva, ult.a.deriva, 1, " pt", true) : "objetivo &lt; 5 %") +
      cifra("Vatios por pulsación · último rodaje", ult ? num(ult.a.w_ppm, 2) : "—",
            (prim && ult && prim !== ult && prim.a.w_ppm != null && ult.a.w_ppm != null ? "al empezar " + num(prim.a.w_ppm, 2) + " · " + cambio(prim.a.w_ppm, ult.a.w_ppm, 2, "", false) : "") +
            (ref ? (prim && ult && prim !== ult && prim.a.w_ppm != null ? "<br>" : "") + "en " + ref.et + ": " + num(ref.wppm, 2) : "")) +
      cifra("FTP", ftpAhora ? ftpAhora + " W" : "—",
            (conEf ? "por tus esfuerzos fuertes · desde el " + diaCorto(efPasos[efPasos.length - 1].f)
              : tests.length ? "medida en test" : "declarada, sin test") + " · objetivo " + FTP_OBJETIVO + " W") +
      "</div>";

    var P = function (campo, fmtMal) {
      return sesZ.filter(function (s) { return s.a[campo] != null; }).map(function (s) {
        return { x: s.t, y: s.a[campo], f: s.f, et: s.nombre, mal: fmtMal ? fmtMal(s) : false };
      });
    };
    /* 4-oct-2026: cada semana lleva su revisión, si la hay, para marcar en los
       gráficos el lunes en que empieza a mandar lo que se decidió. */
    var revPorN = {};
    (o.revisiones || []).forEach(function (r) { revPorN[r.n] = r; });
    var semFondo = semVis.map(function (w) {
      var r = revPorN[w.n];
      if (!r) return w;
      var c = {}; for (var k in w) if (w.hasOwnProperty(k)) c[k] = w[k];
      c.rev = { pendiente: r.pendiente, resumen: resumenRev(r) };
      return c;
    });

    var gDeriva = tarjeta("Deriva cardiaca",
      "Cuánto sube el pulso de la primera a la segunda mitad del bloque principal con los mismos vatios. Bajar es mejorar.",
      grafico({ titulo: "Deriva", puntos: P("deriva", function (s) { return s.a.deriva >= 5; }), dom: dom,
                umbral: { y: 5, et: "5 %" }, semanas: semFondo, fmt: function (v) { return num(v, 1); }, suf: " %", rangoMin: 4, minY: 0 }) +
      tabla(["Sesión", "Deriva", "Pulso 1.ª mitad", "2.ª mitad"],
            sesZ.map(function (s) { return [diaCorto(s.f) + " · " + esc(s.nombre), num(s.a.deriva, 1) + " %", num(s.a.ppm_1, 0), num(s.a.ppm_2, 0)]; })),
      "Por debajo del 5 % es base aeróbica sólida para esa potencia. Sólo salen los rodajes de base (los de cada día, el largo y la grupeta), sin calentamiento ni vuelta a la calma. Un rodaje hecho el mismo día después de una carrera o de series no entra: va con el pulso cargado. " +
      "Las series, las carreras y las salidas a tope no salen aquí: con vatios que cambian, partir la sesión en dos mitades no mide deriva. Los minutos de rampa tampoco cuentan.");

    var gEf = tarjeta("Vatios por pulsación",
      "Potencia media dividida por el pulso medio del bloque principal: cuánto trabajo saca el corazón de cada latido. Subir es mejorar. Sólo rodajes de base, y no los de después de una carrera el mismo día. Ojo: sube también sólo con subir los vatios, y baja al bajarlos; la tarjeta de abajo quita ese efecto.",
      grafico({ titulo: "Vatios por pulsación", puntos: P("w_ppm"), dom: dom, semanas: semFondo,
                ref: ref ? { y: ref.wppm, et: ref.et } : null, fmt: function (v) { return num(v, 2); }, rangoMin: 0.2 }) +
      tabla(["Sesión", "W/ppm", "W", "ppm"],
            sesZ.map(function (s) { return [diaCorto(s.f) + " · " + esc(s.nombre), num(s.a.w_ppm, 2), num(s.a.w, 0), num(s.a.ppm, 0)]; })),
      ref ? "La línea gris es tu mejor mes de rodillo antes del plan (" + ref.et + ", " + ref.n +
        " sesiones, " + num(ref.w, 0) + " W a " + num(ref.ppm, 0) + " ppm). Está medida sobre la sesión entera, así que es una referencia aproximada." : "");

    /* 3-dic-2026, Carlos, sobre las dos gráficas de vatios y pulso: «no tienen
       sentido… solo vale lo de vatios/ppm… en esas gráficas no se ve la mejora».
       Tenía razón: los vatios los pone el plan y el pulso suelto no dice a
       cuántos vatios iba. Pero vatios/ppm también engaña: sube solo con subir
       los vatios (el pulso no parte de cero). En las semanas 4-7 bajó de 0,88 a
       0,81 sin que él empeorase: sólo se bajaron los vatios.
       UNA gráfica que quita eso: el pulso que haría falta para mover SIEMPRE
       los mismos 120 W. Se lleva cada rodaje a 120 W con la misma pendiente
       que usa el cálculo de la FTP (eftp.py, PEND = 1,66 W por pulsación). Si
       se cambia allí, se cambia aquí. Medido: 131 ppm en la S2, 114 en la S11. */
    var W_REF = 120, PEND = 1.66;
    var eq = function (s) { return s.a.w != null && s.a.ppm != null ? s.a.ppm - (s.a.w - W_REF) / PEND : null; };
    var ptsEq = sesZ.filter(function (s) { return eq(s) != null; })
      .map(function (s) { return { x: s.t, y: eq(s), f: s.f, et: s.nombre }; });
    var eq1 = ptsEq.length ? ptsEq[0].y : null, eqN = ptsEq.length ? ptsEq[ptsEq.length - 1].y : null;
    var gPulso = tarjeta("Pulso para mover " + W_REF + " W",
      "A cuántas pulsaciones irías si todos los rodajes fueran a " + W_REF + " W. Así se comparan entre sí aunque el plan suba o baje los vatios. Bajar es mejorar.",
      grafico({ titulo: "Pulso a " + W_REF + " W", puntos: ptsEq, dom: dom, semanas: semFondo,
                fmt: function (v) { return num(v, 0); }, suf: " ppm", rangoMin: 15 }) +
      (eq1 != null && ptsEq.length > 1 ? '<p class="av-sub">Al empezar, ' + num(eq1, 0) + " ppm; en el último rodaje, " + num(eqN, 0) + " ppm: " +
        cambio(eq1, eqN, 0, " ppm", true) + ".</p>" : "") +
      tabla(["Sesión", "W", "ppm", "W/ppm", "Pulso a " + W_REF + " W"],
            sesZ.map(function (s) { return [diaCorto(s.f) + " · " + esc(s.nombre), num(s.a.w, 0), num(s.a.ppm, 0), num(s.a.w_ppm, 2), num(eq(s), 0)]; })),
      "Sólo rodajes de base, sin calentamiento ni vuelta a la calma y sin los minutos de rampa; los de después de una carrera el mismo día no entran. Es una cuenta, no una medida: supone que cada pulsación de más o de menos vale " +
      String(PEND).replace(".", ",") + " W, la misma regla con que se calcula tu FTP.");

    /* 5-oct-2026: Carlos quiere recuperar la cadencia y hacerla costumbre (86
       en feb-mar 2022 y en nov-2023; 66 en 2026). Objetivo de cada semana,
       el MISMO que pone zwift/generar_zwift.py (CADENCIA_SEMANA): 80 en la S3
       y +2 por semana hasta 86. Si se cambia allí, se cambia aquí. */
    var cadObj = function (n) { return n < 3 ? null : ({ 3: 80, 4: 82, 5: 84 })[n] || 86; };
    var metaCad = semVis.filter(function (w) { return cadObj(w.n); })
      .map(function (w) { return { x: msDe(w.desde), y: cadObj(w.n) }; });
    var gCad = tarjeta("Cadencia habitual",
      "Las vueltas por minuto en el bloque principal de los rodajes de base, sin contar los minutos de técnica. La línea discontinua es el objetivo de cada semana: subir 2 rpm por semana hasta 86, tu cadencia de 2022.",
      grafico({ titulo: "Cadencia", puntos: P("rpm", function (s) {
                  var obj = s.a.previsto && s.a.previsto.cad;
                  return obj ? s.a.rpm < obj - 0.5 : s.a.rpm < 80; }), dom: dom, semanas: semFondo,
                meta: metaCad, metaEt: "objetivo", fmt: function (v) { return num(v, 0); }, suf: " rpm", rangoMin: 20 }), "");

    /* objetivos cumplidos: una barra por sesión con ficha prevista */
    /* 10-nov-2026, Carlos: «no tiene sentido ver todas como tablas. Se podría
       agrupar por semanas las semanas pasadas». Las semanas acabadas van en UNA
       barra cada una (suma de lo cumplido de todas sus sesiones), en otro color;
       la semana en curso sigue sesión a sesión. */
    var conObj = ses.filter(function (s) { return s.tot; });
    var gruposObj = (function () {
      var out = [], porSem = {};
      conObj.forEach(function (s) {
        var w = sem.filter(function (x) { return s.f >= x.desde && s.f <= x.hasta; })[0];
        if (w && !w.curso && !w.futura) {
          var g = porSem[w.n];
          if (!g) { g = porSem[w.n] = { sem: w, ok: 0, tot: 0, n: 0, fallos: {} }; out.push(g); }
          g.ok += s.ok; g.tot += s.tot; g.n++;
          (s.a.objetivos || []).forEach(function (x) { if (!x.ok) g.fallos[x.que] = (g.fallos[x.que] || 0) + 1; });
        } else out.push({ s: s, ok: s.ok, tot: s.tot });
      });
      return out;
    })();
    var barras = gruposObj.length ? (function () {
      var bw = 26, gap = 14, w = Math.max(320, gruposObj.length * (bw + gap) + 40), h = 120, base = 92;
      var svg = gruposObj.map(function (g, i) {
        var x = 20 + i * (bw + gap), hOk = g.ok / g.tot * 70, hNo = 70 - hOk;
        var et = g.sem ? "S" + g.sem.n : diaCorto(g.s.f);
        var tit = g.sem ? "Semana " + g.sem.n + " (" + g.n + (g.n === 1 ? " sesión" : " sesiones") + "): " + g.ok + " de " + g.tot + " objetivos"
                        : diaCorto(g.s.f) + " · " + g.s.nombre + ": " + g.ok + " de " + g.tot + " objetivos";
        return '<g><rect class="av-bno" x="' + x + '" y="' + (base - 70) + '" width="' + bw + '" height="' + Math.max(0, hNo - 1) + '" rx="3"/>' +
          '<rect class="av-bok' + (g.sem ? " av-agr" : "") + '" x="' + x + '" y="' + (base - hOk) + '" width="' + bw + '" height="' + hOk + '" rx="3"/>' +
          '<text class="av-et-pt" x="' + (x + bw / 2) + '" y="' + (base - 74) + '" text-anchor="middle">' +
            (g.sem ? Math.round(g.ok / g.tot * 100) + "%" : g.ok + "/" + g.tot) + "</text>" +
          '<text class="av-eje" x="' + (x + bw / 2) + '" y="' + (base + 14) + '" text-anchor="middle">' + et + "</text>" +
          "<title>" + esc(tit) + "</title></g>";
      }).join("");
      return '<svg class="av-svg-bar" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Objetivos cumplidos">' + svg + "</svg>";
    })() : '<p class="av-sub">Todavía no hay sesiones con ficha prevista.</p>';
    var gObj = tarjeta("Objetivos cumplidos",
      "Potencia, techo de pulso, deriva, cadencia de la semana, minutos a 100 rpm y carga: cuántos se cumplieron de los que ponía cada sesión. " +
      "Las semanas acabadas van juntas en una barra; la semana en curso, sesión a sesión.",
      (gruposObj.some(function (g) { return g.sem; }) ? '<div class="av-leyenda"><span><i class="av-l-agr"></i>Semana entera</span><span><i class="av-l-hecha"></i>Sesión de esta semana</span></div>' : "") +
      barras + (gruposObj.length ? tabla(["Semana o sesión", "Cumplidos", "Lo que falló"],
        gruposObj.map(function (g) {
          if (g.sem) {
            var f = Object.keys(g.fallos).map(function (k) { return esc(k) + (g.fallos[k] > 1 ? " (" + g.fallos[k] + ")" : ""); });
            return ["S" + g.sem.n + " · " + diaCorto(g.sem.desde) + " · " + g.n + (g.n === 1 ? " sesión" : " sesiones"),
                    g.ok + " de " + g.tot, f.length ? "✘ " + f.join(" · ") : "✔ todo"];
          }
          var mal = (g.s.a.objetivos || []).filter(function (x) { return !x.ok; }).map(function (x) { return esc(x.que); });
          return [diaCorto(g.s.f) + " · " + esc(g.s.nombre), g.ok + " de " + g.tot, mal.length ? "✘ " + mal.join(" · ") : "✔ todo"];
        })) : ""), "");

    /* CARGA SEMANAL · dos métricas (4-oct-2026). Carlos: «una carga de
       entrenamiento, que es la que mide, y otra métrica de dato para mí, que es
       la carga total (sumando fuerza y paseos de relax)».
       · entrenamiento (barra llena): lo que cuenta El Plan contra la rampa; el %
         es éste, igual que en El Plan.
       · total (barra gris de fondo): todo lo que marcó el reloj.
       · prevista (contorno discontinuo): lo que pedía la rampa.
       Si la app no pasa `cargasDe`, se cae a la suma de todo (lo de antes). */
    sem.forEach(function (w) {
      var c = (!w.futura && o.cargasDe) ? o.cargasDe(w.desde, w.hasta) : null;
      w.entreno = c ? c.entreno : (w.futura ? 0 : w.hecha);
      w.total = c ? c.total : w.hecha;
      w.paseos = c && c.paseos != null ? c.paseos : null;
      w.fuerza = c && c.fuerza != null ? c.fuerza : null;
    });
    var semHasta = sem.filter(function (w) { return !w.futura; });
    /* 10-nov-2026, Carlos: «la carga de cada semana igual se podría agrupar por
       el mes a mes vencido y cambiar el color para indicar que mide semanas o
       meses». Cada mes ya acabado va en UNA barra, de otro color; la semana va
       al mes en que empieza. Para que la barra de un mes se pueda poner al lado
       de las semanas, su altura es la MEDIA por semana de ese mes; el % es el
       del mes entero (todo lo hecho contra todo lo previsto). Las semanas del
       mes en curso y las dos siguientes siguen una a una. */
    var MESL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    var mesHoy = hoy.slice(0, 7);
    var meses = [], porMes = {};
    semHasta.forEach(function (w) {
      var m = w.desde.slice(0, 7);
      if (m >= mesHoy) return;
      var g = porMes[m];
      if (!g) { g = porMes[m] = { mes: m, sem: [], prevista: 0, entreno: 0, total: 0, paseos: 0, fuerza: 0 }; meses.push(g); }
      g.sem.push(w); g.prevista += w.prevista || 0; g.entreno += w.entreno || 0; g.total += w.total || 0;
      g.paseos += w.paseos || 0; g.fuerza += w.fuerza || 0;
    });
    meses.forEach(function (g) {
      var k = g.sem.length;
      g.esMes = true; g.n = k; g.nom = MESL[+g.mes.slice(5, 7) - 1];
      g.medPrev = g.prevista / k; g.medEnt = g.entreno / k; g.medTot = g.total / k;
    });
    var semSueltas = sem.filter(function (w) { return w.desde.slice(0, 7) >= mesHoy; });
    var cargaSvg = (function () {
      var sueltas = semSueltas.slice(0, Math.max(semSueltas.filter(function (w) { return !w.futura; }).length + 2, 2));
      var lista = meses.map(function (g) {
        return { esMes: true, g: g, prevista: g.medPrev, entreno: g.medEnt, total: g.medTot, n: g.nom.slice(0, 3) };
      }).concat(sueltas);
      var max = Math.max.apply(null, lista.map(function (w) { return Math.max(w.prevista || 0, w.entreno || 0, w.total || 0); })) || 1;
      var bw = 34, gap = 18, w = lista.length * (bw + gap) + 30, h = 164, base = 118, alto = 92;
      return '<svg class="av-svg-bar" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Carga semanal">' +
        lista.map(function (s) {
          var i = lista.indexOf(s), x = 15 + i * (bw + gap);
          var hp = s.prevista / max * alto, he = s.entreno / max * alto, ht = s.total / max * alto;
          var pct = s.prevista ? Math.round(s.entreno / s.prevista * 100) : null;
          if (s.esMes) {
            var g = s.g;
            return "<g>" +
              '<rect class="av-total" x="' + x + '" y="' + (base - ht) + '" width="' + bw + '" height="' + ht + '" rx="3"/>' +
              '<rect class="av-prev" x="' + x + '" y="' + (base - hp) + '" width="' + bw + '" height="' + hp + '" rx="3"/>' +
              '<rect class="av-hecha av-mes" x="' + (x + 7) + '" y="' + (base - he) + '" width="' + (bw - 14) + '" height="' + he + '" rx="3"/>' +
              '<text class="av-et-pt" x="' + (x + bw / 2) + '" y="' + (base - Math.max(hp, he, ht) - 5) + '" text-anchor="middle">' + pct + " %</text>" +
              '<text class="av-eje" x="' + (x + bw / 2) + '" y="' + (base + 14) + '" text-anchor="middle">' + s.n + "</text>" +
              '<text class="av-eje av-eje2" x="' + (x + bw / 2) + '" y="' + (base + 25) + '" text-anchor="middle">' + g.n + " sem.</text>" +
              "<title>" + esc(g.nom.charAt(0).toUpperCase() + g.nom.slice(1) + " (S" + g.sem[0].n + "–S" + g.sem[g.sem.length - 1].n + "): entrenamiento " +
                num(g.entreno) + " de " + Math.round(g.prevista) + " · total " + num(g.total) + " · por semana " + num(g.medEnt) + " de " + num(g.medPrev)) + "</title></g>";
          }
          var top = Math.max(hp, he, s.futura ? 0 : ht);
          return "<g>" +
            (s.futura ? "" : '<rect class="av-total" x="' + x + '" y="' + (base - ht) + '" width="' + bw + '" height="' + ht + '" rx="3"/>') +
            '<rect class="av-prev" x="' + x + '" y="' + (base - hp) + '" width="' + bw + '" height="' + hp + '" rx="3"/>' +
            (s.futura ? "" : '<rect class="av-hecha' + (s.curso ? " av-curso" : "") + '" x="' + (x + 7) + '" y="' + (base - he) + '" width="' + (bw - 14) + '" height="' + he + '" rx="3"/>') +
            (s.futura ? "" : '<text class="av-et-pt" x="' + (x + bw / 2) + '" y="' + (base - top - 5) + '" text-anchor="middle">' + pct + " %</text>") +
            '<text class="av-eje" x="' + (x + bw / 2) + '" y="' + (base + 14) + '" text-anchor="middle">S' + s.n + "</text>" +
            '<text class="av-eje av-eje2" x="' + (x + bw / 2) + '" y="' + (base + 25) + '" text-anchor="middle">' +
              (s.descarga ? "desc." : s.test ? "test" : s.curso ? "en curso" : "") + "</text>" +
            (revPorN[s.n] ? '<g class="av-rev-bar' + (revPorN[s.n].pendiente ? " pte" : "") + '"><title>' +
              esc("Revisión de la semana " + s.n + ": " + resumenRev(revPorN[s.n])) + "</title>" +
              '<rect x="' + (x + 3) + '" y="' + (base + 29) + '" width="' + (bw - 6) + '" height="13" rx="3"/>' +
              '<text x="' + (x + bw / 2) + '" y="' + (base + 39) + '" text-anchor="middle">rev.</text></g>' : "") +
            "<title>" + esc("Semana " + s.n + " (" + diaCorto(s.desde) + "): " + (s.futura ? "prevista " + s.prevista :
              "entrenamiento " + num(s.entreno) + " de " + s.prevista + " · total " + num(s.total) + (s.curso ? " (en curso)" : ""))) + "</title></g>";
        }).join("") + "</svg>";
    })();
    var gCarga = tarjeta("Carga de cada semana",
      "Dos medidas. La de <b>entrenamiento</b> es la que cuenta contra la rampa, igual que El Plan: bici, correr y las caminatas de entreno. " +
      "La <b>total</b> es todo lo que marcó el reloj, con la fuerza y los paseos de relax. Los meses ya acabados van en una barra cada uno, en verde: " +
      "su altura es la media por semana de ese mes, para poder compararla con las semanas de ahora.",
      '<div class="av-leyenda">' + (meses.length ? '<span><i class="av-l-mes"></i>Mes (media por semana)</span>' : "") +
      '<span><i class="av-l-hecha"></i>Semana</span><span><i class="av-l-total"></i>Total</span><span><i class="av-l-prev"></i>Prevista</span></div>' +
      cargaSvg + tabla(["Mes o semana", "Prevista", "Entrenamiento", "%", "Total", "Paseos", "Fuerza"],
        meses.map(function (g) {
          return ["<b>" + g.nom.charAt(0).toUpperCase() + g.nom.slice(1) + "</b> · S" + g.sem[0].n + "–S" + g.sem[g.sem.length - 1].n + " (" + g.n + " sem.)",
                  Math.round(g.prevista), num(g.entreno), g.prevista ? Math.round(g.entreno / g.prevista * 100) + " %" : "—", num(g.total),
                  g.sem.some(function (w) { return w.paseos != null; }) ? num(g.paseos) : "—",
                  g.sem.some(function (w) { return w.fuerza != null; }) ? num(g.fuerza) : "—"];
        }).concat(semSueltas.filter(function (w) { return !w.futura; }).map(function (s) {
          return ["S" + s.n + " · " + diaCorto(s.desde) + (s.curso ? " (en curso)" : ""), s.prevista, num(s.entreno),
                  s.prevista ? Math.round(s.entreno / s.prevista * 100) + " %" : "—", num(s.total),
                  s.paseos != null ? num(s.paseos) : "—", s.fuerza != null ? num(s.fuerza) : "—"];
        }))),
      "El % es el de entrenamiento, el mismo que da El Plan. Entrenamiento + paseos + fuerza = total. La semana en curso se va llenando; las de descarga piden menos a propósito.");

    /* SERIES, CARRERAS Y ESFUERZOS A TOPE (3-dic-2026). Lo que no es base. Dos
       medidas que sí se pueden seguir: los mejores 20 minutos de los días a
       tope (test, carreras, salidas fuertes) y los vatios medios de las series.
       Los mejores 5/10/20 de cada día los calcula eftp.py (s.eftp). */
    var w20 = function (s) { return s.ef && s.ef.m20 ? s.ef.m20.w : s.a.mmp20; };
    var aTope = sesF.filter(function (s) { return s.tipo !== "series" && w20(s) != null; });
    var series = sesF.filter(function (s) { return s.tipo === "series" && s.a.w != null; });
    var mm = function (s, k) { var m = s.ef && s.ef[k]; return m ? num(m.w, 0) : "—"; };
    var gFuerte = sesF.length ? tarjeta("Series, carreras y esfuerzos a tope",
      "Lo que no es rodaje de base. Aquí no hay deriva: se mira cuántos vatios salen cuando aprietas, que es de donde sale tu FTP.",
      (aTope.length ? '<p class="av-sub av-subgraf">Mejores 20 minutos de los días a tope</p>' +
        grafico({ titulo: "Mejores 20 minutos", puntos: aTope.map(function (s) { return { x: s.t, y: w20(s), f: s.f, et: s.nombre }; }),
                  dom: dom, semanas: semFondo, fmt: function (v) { return num(v, 0); }, suf: " W", rangoMin: 40 }) : "") +
      (series.length ? '<p class="av-sub av-subgraf">Vatios medios de las series</p>' +
        grafico({ titulo: "Series", puntos: series.map(function (s) { return { x: s.t, y: s.a.w, f: s.f, et: s.nombre }; }),
                  dom: dom, semanas: semFondo, fmt: function (v) { return num(v, 0); }, suf: " W", rangoMin: 30 }) : "") +
      tabla(["Sesión", "Vatios", "Pulso medio · máx.", "Mejores 5′ · 10′ · 20′", "Pulso al final de los 20′"],
            sesF.map(function (s) {
              var m20 = s.tipo !== "series" && s.ef && s.ef.m20;
              /* en el test, los vatios y el pulso «del bloque» mezclan el calentamiento largo: no se enseñan */
              return [diaCorto(s.f) + " · " + esc(s.nombre),
                      s.tipo === "test" ? "—" : num(s.a.w, 0) + " W" + (s.tipo === "series" ? " en las series" : ""),
                      s.tipo === "test" ? "—" : num(s.a.ppm, 0) + " · " + num(s.a.ppm_max, 0),
                      s.tipo === "series" ? "—" : [mm(s, "m5"), mm(s, "m10"), mm(s, "m20")].join(" · "),
                      m20 && m20.ppm2 != null ? num(m20.ppm2, 0) : "—"]; })),
      "En las series, los vatios y el pulso son los de las propias series, sin los 10 segundos de subida. " +
      "En los días a tope, los de la parte principal; los mejores 5, 10 y 20 minutos se buscan en toda la sesión.") : "";

    /* VO2 DE CARRERA (16-dic-2026, v728). Carlos: «me da igual que sea preciso o
       no, que lo llamemos VO2max o de otra forma, pero que use la carrera y los
       cinco minutos mejores de la carrera… con la potencia y el peso de la
       carrera», «contando sólo las carreras» y «puede haber más de una carrera
       a la semana». Un punto por CARRERA: sus mejores 5 minutos (los da eftp.py,
       s.eftp.m5) entre el peso de ese día (la última pesada hasta entonces),
       con la fórmula de siempre para pasar vatios por kilo a consumo de oxígeno:
       10,8 × W/kg + 7. No es un VO2máx de laboratorio —los 5 minutos salen de
       dentro de una subida más larga, no de un esfuerzo de 5 a muerte—: es el
       mismo cálculo cada vez, para seguirlo.
       QUÉ ES UNA CARRERA: una salida del simulador que no es una sesión KHB con
       ficha (ni test, ni series, ni rodaje) y en la que el pulso de la segunda
       mitad de esos 5 minutos llega a 10 pulsaciones del umbral. Un rodar libre
       suave no llega; una carrera, sí. */
    var umbVo2 = (EF && EF.actual && EF.actual.umbral) || 158;
    var pesosVo2 = (o.pesos || []).filter(function (p) { return p && p.f && +p.kg > 30; })
      .sort(function (p, q) { return p.f < q.f ? -1 : p.f > q.f ? 1 : 0; });
    var pesoDe = function (f) {
      var r = null, i;
      for (i = 0; i < pesosVo2.length; i++) { if (pesosVo2[i].f <= f) r = pesosVo2[i]; else break; }
      return r || pesosVo2[0] || null;
    };
    var carreras = [];
    (o.sesiones || []).forEach(function (s) {
      var e = s.eftp, m5 = e && e.m5, d = fechaDe(s.inicio), a = s.analisis || {};
      if (!m5 || !m5.w || !d) return;
      var f = iso(d);
      if (f < inicio) return;
      if (s.app && s.app !== "simulador") return;
      if (a.sesion || a.plantilla || a.tipo === "test" || a.tipo === "series" || a.tipo === "base") return;
      if (!(m5.ppm2 >= umbVo2 - 10)) return;
      var p = pesoDe(f);
      if (!p) return;
      var wkg = m5.w / p.kg;
      carreras.push({ t: d.getTime(), f: f, ruta: s.ruta ? String(s.ruta).split(" desde ")[0].split(" (")[0] : "Carrera",
                      w: m5.w, ppm: m5.ppm2, kg: +p.kg, fPeso: p.f, wkg: wkg, v: 10.8 * wkg + 7 });
    });
    carreras.sort(function (p, q) { return p.t - q.t; });
    /* DOS CARRERAS EL MISMO DÍA (pasó el 16-dic): la segunda sale ya cansado y
       no mide lo mismo. Al gráfico va la mejor de cada día; en la tabla están
       todas, y la que no entra lo dice. Carreras en días distintos de la misma
       semana entran las dos. */
    var mejorDia = {};
    carreras.forEach(function (c) { if (!mejorDia[c.f] || c.v > mejorDia[c.f].v) mejorDia[c.f] = c; });
    carreras.forEach(function (c) { c.fuera = mejorDia[c.f] !== c; });
    var carrG = carreras.filter(function (c) { return !c.fuera; });
    var cPri = carrG[0], cUlt = carrG[carrG.length - 1];
    var gVo2 = carreras.length ? tarjeta("VO2 de carrera",
      "Los mejores 5 minutos de cada carrera y tu peso de ese día, convertidos en un solo número. No es un VO2máx de laboratorio: es siempre la misma cuenta, para seguirla carrera a carrera. Sube si salen más vatios o si pesas menos.",
      grafico({ titulo: "VO2 de carrera", puntos: carrG.map(function (c) { return { x: c.t, y: c.v, f: c.f, et: c.ruta }; }),
                dom: dom, semanas: semFondo, fmt: function (v) { return num(v, 1); }, suf: "", rangoMin: 6 }) +
      tabla(["Carrera", "Mejores 5′", "Pulso al final", "Peso", "W/kg", "VO2 de carrera"],
            carreras.map(function (c) {
              return [diaCorto(c.f) + " · " + esc(c.ruta) + (c.fuera ? " (otra carrera del mismo día: no va al gráfico)" : ""), num(c.w, 0) + " W", num(c.ppm, 0),
                      num(c.kg, 1) + " kg" + (c.fPeso !== c.f ? " (" + diaCorto(c.fPeso) + ")" : ""),
                      num(c.wkg, 2), num(c.v, 1)]; })) +
      (carrG.length > 1
        ? '<p class="av-sub">Del ' + diaCorto(cPri.f) + " al " + diaCorto(cUlt.f) + ": de " + num(cPri.v, 1) + " a " + num(cUlt.v, 1) +
          " (" + num(cPri.w, 0) + " → " + num(cUlt.w, 0) + " W, " + num(cPri.kg, 1) + " → " + num(cUlt.kg, 1) + " kg).</p>"
        : '<p class="av-sub">Con una sola carrera todavía no hay tendencia.</p>'),
      "VO2 de carrera = 10,8 × vatios por kilo + 7 (ml/kg/min). El peso es el de la última pesada hasta el día de la carrera; entre paréntesis, de qué día es si no es el mismo.") : "";

    /* FTP: escalones (declarada, luego la del plan cada vez que cambia) y el objetivo */
    var esc0 = ftpD ? [{ x: x0, y: ftpD.w }] : [];
    var ptsFtp;
    if (conEf) {
      efPasos.forEach(function (p) { esc0.push({ x: p.x, y: p.y }); });
      ptsFtp = efPts;
    } else {
      tests.forEach(function (t) { esc0.push({ x: t.t, y: t.a.ftp_test }); });
      ptsFtp = tests.map(function (t) { return { x: t.t, y: t.a.ftp_test, f: t.f, et: "test" }; });
    }
    var umbralPpm = EF && EF.actual && EF.actual.umbral;
    var pasoIni = conEf ? efPasos[0] : null, pasoUlt = conEf ? efPasos[efPasos.length - 1] : null;
    var gFtp = tarjeta("FTP",
      conEf ? "La potencia que podrías sostener una hora. Ya no depende de un test: sale de tus esfuerzos fuertes en entrenos y carreras " +
        "(5, 10 o 20 minutos a tope con el pulso cerca del umbral" + (umbralPpm ? ", hoy " + umbralPpm + " ppm" : "") + "). " +
        "Los días de rodaje sólo pueden subirla, nunca bajarla. Hasta el " + diaCorto(pasoIni.f) + " era la declarada (" + (ftpD ? ftpD.w : "—") + " W)."
      : "La potencia que podrías sostener una hora. Hasta el primer test es la declarada (" + (ftpD ? ftpD.w : "—") +
        " W); cada test la mide de verdad (el 95 % de los mejores 20 minutos).",
      grafico({ titulo: "FTP", puntos: ptsFtp,
                escalones: esc0, dom: dom, semanas: semFondo, umbral: { y: FTP_OBJETIVO, et: "objetivo" },
                extra: ftpD ? [ftpD.w] : [], fmt: function (v) { return num(v, 0); }, suf: " W", minY: 100 }) +
      (conEf ? tabla(["Día", "Estimación del día", "De dónde sale", "FTP del plan"],
        efH.filter(function (h) { return h.eftp != null; }).map(function (h) {
          return [diaCorto(h.fecha), num(h.eftp, 0) + " W",
                  h.fiable ? (/^calibra/.test(h.nota || "") ? "20 minutos a tope: calibra" : "esfuerzos fuertes: cuenta") : "rodaje: sólo orientativa",
                  h.fecha >= pasoIni.f && h.ftp_plan != null ? num(h.ftp_plan, 0) + " W" : (ftpD ? ftpD.w + " W (declarada)" : "—")]; })) : "") +
      /* baja · 10-oct-2026: pasado el objetivo decía «faltan -10 W» */
      (ftpAhora ? (ftpAhora >= FTP_OBJETIVO
        ? '<p class="av-sub">Con ' + ftpAhora + " W ya has llegado al objetivo de " + FTP_OBJETIVO +
          " W" + (ftpAhora > FTP_OBJETIVO ? " y lo pasas en " + (ftpAhora - FTP_OBJETIVO) + " W" : "") + ".</p>"
        : '<p class="av-sub">Con ' + ftpAhora + " W, para llegar a " + FTP_OBJETIVO + " faltan " +
        (FTP_OBJETIVO - ftpAhora) + " W (" + Math.round((FTP_OBJETIVO / ftpAhora - 1) * 100) + " %). " +
        (conEf ? (pasoUlt !== pasoIni ? "Del " + diaCorto(pasoIni.f) + " al " + diaCorto(pasoUlt.f) + " ha pasado de " + pasoIni.y + " a " + pasoUlt.y + " W. " : "") +
                 "Los puntos son los días con esfuerzo fuerte; la línea, la FTP con la que trabaja el plan."
               : "La fecha del objetivo se pone con dos tests: el primero da el punto de partida y el segundo, la velocidad de mejora.") + "</p>") : ""),
      "");

    var aviso = ses.length < 3 ? '<p class="av-aviso">Con ' + ses.length + (ses.length === 1 ? " sesión" : " sesiones") +
      " todavía no hay tendencia: los gráficos se van llenando con cada sesión. Una sesión suelta dice cómo fue ese día, no hacia dónde vas.</p>" : "";

    var gFant = htmlFantasma(o, inicio, hoy, r[1] ? r[1].desde : null);
    var gRev = htmlRevisiones(o.revisiones, o.revisionesEstado);
    /* 3-dic-2026: «Cómo voy» reparte estas tarjetas entre dos pestañas (Plan
       Entrenamiento y Gráficas). `o.partes` dice cuáles y en qué orden; sin
       él, todas, como siempre. */
    var PARTES = { cab: cab, aviso: aviso, rev: gRev, fant: gFant, deriva: gDeriva, ef: gEf, pulso: gPulso, cad: gCad,
                   fuerte: gFuerte, vo2: gVo2, obj: gObj, carga: gCarga, ftp: gFtp,
                   zonas: o.partes && o.partes.indexOf("zonas") < 0 ? "" : htmlZonas(o, r[0].desde, hoy) };   /* 29-dic-2026: tiempo en zonas de pulso */
    var orden = o.partes || ["cab", "aviso", "rev", "fant", "deriva", "ef", "pulso", "cad", "fuerte", "vo2", "obj", "carga", "zonas", "ftp"];
    return '<div class="av">' + orden.map(function (k) { return PARTES[k] || ""; }).join("") + "</div>";
  }

  /* ==================== MIS REVISIONES  ·  4-oct-2026 ====================
     Carlos: «una biblioteca en Mis Avances, un bloque Mis revisiones con un
     histórico de estas revisiones». Opción B (texto, no PDF): cada semana su
     veredicto, sus números y su decisión; la última abierta, las demás
     plegadas; el texto entero desplegable y un botón para imprimir o guardar
     en PDF. Los datos los sube `revisiones_semana.py` a datos/revisiones.json
     del privado. */
  function enLinea(t) {
    return esc(t)
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>")
      .replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");   // \x60 = comilla invertida: literal, el comprobador de publicar.py se confunde
  }

  /* Markdown justo para lo que escribo en las revisiones: títulos, párrafos,
     listas (dos niveles), tablas y la raya. */
  function md2html(md, sinTitulo) {
    var ls = String(md || "").replace(/\r/g, "").split("\n"), out = [], i = 0, par = [];
    function cierraPar() { if (par.length) { out.push("<p>" + enLinea(par.join(" ")) + "</p>"); par = []; } }
    while (i < ls.length) {
      var l = ls[i];
      if (/^\s*$/.test(l)) { cierraPar(); i++; continue; }
      var h = /^(#{1,4})\s+(.*)$/.exec(l);
      if (h) {
        cierraPar();
        if (!(sinTitulo && h[1].length === 1)) out.push("<h" + (h[1].length + 2) + ">" + enLinea(h[2]) + "</h" + (h[1].length + 2) + ">");
        i++; continue;
      }
      if (/^---+\s*$/.test(l)) { cierraPar(); out.push("<hr>"); i++; continue; }
      if (/^\s*\|/.test(l)) {
        cierraPar();
        var filas = [];
        while (i < ls.length && /^\s*\|/.test(ls[i])) { filas.push(ls[i]); i++; }
        var celdas = filas.map(function (f) { return f.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); }); });
        var cab = celdas[0], cuerpo = celdas.slice(1).filter(function (c) { return !/^:?-{2,}:?$/.test(c[0] || ""); });
        out.push('<div class="rev-tabla"><table><thead><tr>' + cab.map(function (c) { return "<th>" + enLinea(c) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + cuerpo.map(function (f) {
            return "<tr>" + f.map(function (c) { return "<td>" + enLinea(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>");
        continue;
      }
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        cierraPar();
        var html = "", nivel = -1, tipos = [];
        while (i < ls.length && /^\s*([-*]|\d+\.)\s+/.test(ls[i])) {
          var m = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(ls[i]);
          var n = Math.min(2, Math.floor(m[1].length / 2)), tipo = /\d/.test(m[2]) ? "ol" : "ul";
          if (n > nivel) {
            while (nivel < n) { nivel++; tipos.push(tipo); html += "<" + tipo + ">"; }
          } else {
            html += "</li>";
            while (nivel > n) { html += "</" + tipos.pop() + "></li>"; nivel--; }
          }
          html += "<li>" + enLinea(m[3]);
          i++;
        }
        html += "</li>";
        while (nivel > 0) { html += "</" + tipos.pop() + "></li>"; nivel--; }
        html += "</" + tipos.pop() + ">";
        out.push(html);
        continue;
      }
      par.push(l.trim()); i++;
    }
    cierraPar();
    return out.join("");
  }

  /* la decisión en una línea: su primera viñeta, sin marcas */
  function resumenRev(r) {
    if (r.pendiente || !r.decision) return "decisión pendiente.";
    var l = String(r.decision).split("\n").filter(function (x) { return /\S/.test(x); })[0] || "";
    l = l.replace(/^\s*([-*]|\d+\.)\s+/, "").replace(/\*\*|\x60/g, "");
    return l.length > 160 ? l.slice(0, 157) + "…" : l;
  }

  function rango(s) {
    return diaCorto(s.desde) + (s.hasta ? " – " + diaCorto(s.hasta) : "");
  }

  function chipsRev(s) {
    var x = s.numeros || {}, b = x.base || {}, ch = [];
    function c(et, v, sub) { if (v != null && v !== "") ch.push('<span class="rev-chip"><i>' + et + "</i><b>" + v + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</span>"); }
    c("VFC", x.vfc != null ? num(x.vfc, 1) : null, b.vfc ? "base " + num(b.vfc, 1) : "");
    c("Reposo", x.fcr != null ? num(x.fcr, 1) : null, b.fcr ? "base " + num(b.fcr, 1) : "");
    c("Sueño", x.sueno_h != null ? num(x.sueno_h, 1) + " h" : null, "");
    c("Peso", x.peso != null ? num(x.peso, 1) : null, x.peso_antes != null ? cambio(x.peso_antes, x.peso, 1, " kg", true) : "");
    c("Tensión", x.tension ? x.tension[0] + "/" + x.tension[1] : null, "base 105/64");
    if (x.carga && x.carga[0] != null) c("Carga", x.carga[0] + " de " + x.carga[1], Math.round(x.carga[0] / x.carga[1] * 100) + " %");
    var bici = x.bici || [];
    if (bici.length) c("Deriva", bici.map(function (z) { return z.deriva != null ? num(z.deriva, 1) : "—"; }).join(" · ") + " %",
                       bici.length + (bici.length === 1 ? " rodillo" : " rodillos") + " de 40' o más");
    return ch.length ? '<div class="rev-chips">' + ch.join("") + "</div>" : "";
  }

  function tarjetaRev(s, abierta) {
    var estado = s.pendiente ? '<span class="rev-estado pte">Decisión pendiente</span>' : '<span class="rev-estado ok">Decidida</span>';
    var cuerpo =
      (s.veredicto ? '<p class="rev-ver"><b>Veredicto:</b> ' + enLinea(s.veredicto) + "</p>" : "") +
      chipsRev(s) +
      (s.decision && !s.pendiente ? '<div class="rev-dec"><h4>' + enLinea(s.decision_titulo || "Decisión") + "</h4>" + md2html(s.decision) + "</div>" : "") +
      '<details class="rev-todo"><summary>Leer la revisión entera</summary><div class="rev-md">' + md2html(s.md, true) + "</div></details>" +
      '<button type="button" class="rev-imp" data-rev-imprimir="' + s.n + '">Imprimir o guardar en PDF</button>';
    var cab = '<span class="rev-tit">Semana ' + s.n + " · " + rango(s) + "</span>" + estado;
    return abierta
      ? '<article class="rev rev-abierta" data-rev="' + s.n + '"><div class="rev-cab">' + cab + "</div>" + cuerpo + "</article>"
      : '<details class="rev" data-rev="' + s.n + '"><summary class="rev-cab">' + cab + "</summary>" + cuerpo + "</details>";
  }

  /* PLEGABLE (4-oct-2026, Carlos: «debe ser colapsable, que solo se vea título y
     explicación»). Cerrada por defecto; si la abre, se queda abierta aunque la
     pantalla se repinte al llegar datos (se recuerda en esta sesión). */
  var SUB_REV = "Lo que pasó cada semana y lo que decidimos para la siguiente.";
  function plegable(cuerpo, pie) {
    var abierta = false;
    try { abierta = global.sessionStorage && global.sessionStorage.getItem("khb-rev-abierta") === "1"; } catch (e) {}
    return '<section class="av-tarjeta rev-bloque"><details class="rev-plegable"' + (abierta ? " open" : "") + ">" +
      '<summary><h3>Mis revisiones</h3><p class="av-sub">' + SUB_REV + "</p></summary>" +
      cuerpo + (pie ? '<p class="av-pie">' + pie + "</p>" : "") + "</details></section>";
  }

  function htmlRevisiones(revs, estado) {
    if (!revs || !revs.length) {
      var porque = estado === "cargando" || estado === "nada" ? "Trayendo las revisiones…"
        : "Todavía no hay revisiones en el repositorio privado. Suben solas desde el portátil unos minutos después de escribirse.";
      return plegable('<p class="av-sub">' + porque + "</p>", "");
    }
    var orden = revs.slice().sort(function (a, b) { return b.n - a.n; });
    var filas = orden.map(function (s) {
      var x = s.numeros || {}, bici = x.bici || [];
      var der = bici.filter(function (z) { return z.deriva != null; }).map(function (z) { return z.deriva; });
      return ["S" + s.n + " · " + diaCorto(s.desde),
              x.vfc != null ? num(x.vfc, 1) : "—", x.fcr != null ? num(x.fcr, 1) : "—",
              x.sueno_h != null ? num(x.sueno_h, 1) : "—", x.peso != null ? num(x.peso, 1) : "—",
              x.tension ? x.tension[0] + "/" + x.tension[1] : "—",
              der.length ? num(Math.max.apply(null, der), 1) + " %" : "—",
              s.pendiente ? "pendiente" : "decidida"];
    });
    var tablaSem = '<div class="rev-tabla rev-hist"><table><thead><tr><th>Semana</th><th>VFC</th><th>Reposo</th><th>Sueño h</th>' +
      "<th>Peso</th><th>Tensión</th><th>Peor deriva</th><th>Decisión</th></tr></thead><tbody>" +
      filas.map(function (f) { return "<tr>" + f.map(function (c, i) { return (i ? "<td>" : "<th>") + c + (i ? "</td>" : "</th>"); }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div>";
    return plegable(
      tablaSem + '<div class="rev-lista">' + orden.map(function (s, i) { return tarjetaRev(s, i === 0); }).join("") + "</div>",
      "Base de comparación: marzo a junio de 2026 (VFC 62,9 · reposo 46,7 · tensión 105/64). Con fármaco, la VFC y el pulso no se concluyen.");
  }

  /* IMPRIMIR UNA SOLA REVISIÓN: se marca su tarjeta, se abre entera y se
     imprime solo ella (la hoja de estilos de impresión oculta todo lo demás).
     «Guardar como PDF» sale en el mismo diálogo de impresión. */
  if (global.document && !global.__revImprimir) {
    global.__revImprimir = true;
    global.document.addEventListener("toggle", function (ev) {
      var d = ev.target;
      if (!d || !d.classList || !d.classList.contains("rev-plegable")) return;
      try { global.sessionStorage.setItem("khb-rev-abierta", d.open ? "1" : "0"); } catch (e) {}
    }, true);
    global.document.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-rev-imprimir]") : null;
      if (!b) return;
      var caja = b.closest(".rev");
      if (!caja) return;
      if (caja.tagName === "DETAILS") caja.open = true;
      var todo = caja.querySelector(".rev-todo"); if (todo) todo.open = true;
      caja.classList.add("rev-print");
      global.document.body.classList.add("av-print");
      var fin = function () {
        caja.classList.remove("rev-print");
        global.document.body.classList.remove("av-print");
        global.removeEventListener("afterprint", fin);
      };
      global.addEventListener("afterprint", fin);
      setTimeout(function () { global.print(); setTimeout(fin, 1500); }, 50);
    });
  }

  global.AvancesKHB = { grabar: function (f) { REC_AV = { g: [], c: [] }; var r; try { f(); } catch (e) {} r = REC_AV.c; REC_AV = null; return r; },
    html: html, _md: md2html, _revisiones: htmlRevisiones, _referencia: referencia, _sesiones: sesionesDelPlan, FANTASMA: FANTASMA };
})(this);
