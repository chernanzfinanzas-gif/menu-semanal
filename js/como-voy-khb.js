/* ============================================================================
   ComoVoyKHB — «Cómo voy»: la pantalla de entrada de Entrenamiento.
   3 de diciembre de 2026 · Carlos HB & Claude.

   Lo pidió Carlos el 1-dic: «quiero mejorar el control y seguimiento de mis
   ejercicios. Está la pestaña de actividades, rampa de entreno, mis avances
   pero me gustaría mejorarlo». Quiso las cuatro cosas: una vista única, ver si
   progresa, la fuerza mejor seguida y la salud junto al entreno; en el móvil y
   en el ordenador por igual. El 3-dic, al empezar a montarlo: «empieza por
   Esta semana, pero debemos tratar de incluir lo que hay en rampa de entreno,
   mis avances y actividad en esta página. Donde mejor venga cada gráfico o
   campo» y «pantalla de entrada desde ya».

   El diseño entero está en el proyecto: claude/como-voy-diseno-1-dic.md.

   ESTA PRIMERA ENTREGA es «Esta semana»:
   · tres frases (va bien · a vigilar · toca), escritas por reglas fijas sobre
     los números: si una regla no se cumple, no sale. Nada inventado;
   · las cifras del día (semáforo de El Plan, VFC, pulso en reposo, forma y
     fatiga, peso y vatios por kilo, sueño);
   · la semana: carga hecha contra la prevista y sesión a sesión;
   · forma y fatiga (lo de Rampa), el progreso en bici (lo de Mis Avances) y la
     salud (lo de Evolución), cada uno con su enlace al detalle;
   · el camino a los 280 W.

   NO DEPENDE DE NADA: recibe los datos ya preparados (los prepara
   `datosComoVoy` en entrenamiento.js, con las mismas funciones que usa El
   Plan, para que los números coincidan) y devuelve HTML. SVG a mano.

     ComoVoyKHB.html({ hoy, sem:{n,de,desde,hasta,carga,descarga},
                       semaforo:{id,nombre,dice}, balance, valor(campo, iso),
                       peso:{kg,f}, dias:[{f, hecho, ses:[{t,min,fam,carga,hecha}]}],
                       sesiones:<rodillo.json>.sesiones, eftp:<rodillo.json>.eftp,
                       inicio:"AAAA-MM-DD" })
   ========================================================================== */

(function (global) {
  "use strict";

  var FTP_OBJETIVO = 280, WKG_OBJETIVO = 3.5;     /* 280 W con 80 kg (plan-zwift, 28-sep-2026) */
  var W_REF = 120, PEND = 1.66;                   /* los mismos que avances-khb.js y eftp.py */
  var MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  var DIAS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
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
  function fechaDe(f) { var p = f.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mas(f, n) { var d = fechaDe(f); d.setDate(d.getDate() + n); return iso(d); }
  function diaCorto(f) { var p = f.split("-"); return (+p[2]) + " " + MES[(+p[1]) - 1]; }
  function media(v) {
    v = v.filter(function (x) { return x != null && !isNaN(x); });
    return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
  }
  function horas(min) { var h = Math.floor(min / 60), m = Math.round(min - h * 60); return h + " h " + dosD(m); }

  /* el tipo de sesión, con la misma regla que analisis_rodillo.py v15 */
  function tipoDe(a) {
    if (a.tipo) return a.tipo;
    if (a.plantilla === "test" || a.ftp_test != null) return "test";
    if (a.plantilla === "vo2") return "series";
    if (a.libre && a.np && a.ftp && a.np / a.ftp >= 0.85) return "fuerte";
    return "base";
  }
  function analizadas(sesiones, desde) {
    var out = [];
    (sesiones || []).forEach(function (s) {
      var a = s.analisis, d = new Date(s.inicio);
      if (!a || a.nada || isNaN(d.getTime())) return;
      var f = iso(d);
      if (desde && f < desde) return;
      out.push({ f: f, a: a, tipo: tipoDe(a), nota: s.nota || null, ef: s.eftp || null, min: s.min || null,
                 eq: a.w != null && a.ppm != null ? a.ppm - (a.w - W_REF) / PEND : null });
    });
    return out.sort(function (p, q) { return p.f < q.f ? -1 : p.f > q.f ? 1 : 0; });
  }

  /* ---------- un gráfico pequeño de líneas ----------
     o = { series:[{pts:[{x,y}], clase, et}], banda:[y0,y1], linea:{y,et}, x0, x1, fmt, alto, minY, ejeX:[{x,et}] } */
  function grafico(o) {
    var W = 520, H = o.alto || 150, M = { l: 34, r: 54, t: 10, b: 22 }, ys = [];
    o.series.forEach(function (S) { S.pts.forEach(function (p) { if (p.y != null) ys.push(p.y); }); });
    if (o.banda) ys.push(o.banda[0], o.banda[1]);
    if (o.linea) ys.push(o.linea.y);
    if (!ys.length || !(o.x1 > o.x0)) return '<p class="cv-sub">Sin datos todavía.</p>';
    var y0 = o.minY != null ? o.minY : Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if (y1 - y0 < 1) { y1 += 1; y0 -= 1; }
    var pad = (y1 - y0) * 0.12; y1 += pad; if (o.minY == null) y0 -= pad;
    function X(v) { return M.l + (v - o.x0) / (o.x1 - o.x0) * (W - M.l - M.r); }
    function Y(v) { return H - M.b - (v - y0) / (y1 - y0) * (H - M.t - M.b); }
    var s = [];
    if (o.banda) s.push('<rect class="cv-banda" x="' + M.l + '" width="' + (W - M.l - M.r) + '" y="' + Y(o.banda[1]).toFixed(1) +
      '" height="' + (Y(o.banda[0]) - Y(o.banda[1])).toFixed(1) + '"/>');
    for (var k = 0; k <= 2; k++) {
      var yv = y0 + (y1 - y0) * (0.08 + 0.42 * k);
      s.push('<line class="cv-grid" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(yv).toFixed(1) + '" y2="' + Y(yv).toFixed(1) + '"/>' +
        '<text class="cv-eje" x="' + (M.l - 5) + '" y="' + (Y(yv) + 3.5).toFixed(1) + '" text-anchor="end">' + o.fmt(yv) + "</text>");
    }
    (o.ejeX || []).forEach(function (e) {
      if (e.x < o.x0 || e.x > o.x1) return;
      s.push('<text class="cv-eje" x="' + X(e.x).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(e.et) + "</text>");
    });
    if (o.linea) s.push('<line class="cv-umbral" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(o.linea.y).toFixed(1) + '" y2="' + Y(o.linea.y).toFixed(1) + '"/>' +
      '<text class="cv-eje cv-umbral-t" x="' + (W - M.r + 4) + '" y="' + (Y(o.linea.y) + 3.5).toFixed(1) + '">' + esc(o.linea.et) + "</text>");
    o.series.forEach(function (S) {
      var pts = S.pts.filter(function (p) { return p.y != null; });
      if (!pts.length) return;
      if (pts.length > 1) s.push('<path class="cv-linea ' + S.clase + '" d="' + pts.map(function (p, i) {
        return (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p.y).toFixed(1); }).join("") + '"/>');
      if (S.puntos) pts.forEach(function (p) {
        s.push('<circle class="cv-dot ' + S.clase + '" cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.5">' +
          (p.et ? "<title>" + esc(p.et) + "</title>" : "") + "</circle>");
      });
      var u = pts[pts.length - 1];
      s.push('<circle class="cv-dot ' + S.clase + '" cx="' + X(u.x).toFixed(1) + '" cy="' + Y(u.y).toFixed(1) + '" r="4"/>' +
        '<text class="cv-fin ' + S.clase + '" x="' + (X(u.x) + 7).toFixed(1) + '" y="' + (Y(u.y) + 4).toFixed(1) + '">' + o.fmt(u.y) + (S.suf || "") + "</text>");
    });
    return '<svg class="cv-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.titulo || "") + '">' + s.join("") + "</svg>";
  }

  /* la VFC de cada noche, con el mismo dibujo que el sueño (Carlos, 3-dic-2026:
     «la VFC, el formato de la pestaña de recuperación: 14 últimos días como el
     sueño»). Una barra por noche; detrás, la banda normal; en rojo, las noches
     por debajo de la banda. */
  function barrasVfc(noches, banda) {
    var W = 520, H = 120, M = { l: 34, r: 54, t: 8, b: 22 }, n = noches.length;
    var vs = noches.map(function (x) { return x.v; }).filter(function (v) { return v != null; });
    if (!vs.length) return '<p class="cv-sub">Sin VFC en estas noches.</p>';
    var mx = Math.max.apply(null, vs.concat(banda ? [banda[1]] : [])) * 1.08, mn = Math.min.apply(null, vs.concat(banda ? [banda[0]] : [])) * 0.6;
    var bw = (W - M.l - M.r) / n;
    function Y(v) { return H - M.b - (v - mn) / (mx - mn) * (H - M.t - M.b); }
    var s = [];
    if (banda) s.push('<rect class="cv-banda" x="' + M.l + '" width="' + (W - M.l - M.r) + '" y="' + Y(banda[1]).toFixed(1) + '" height="' + (Y(banda[0]) - Y(banda[1])).toFixed(1) + '"/>' +
      '<text class="cv-eje" x="' + (W - M.r + 4) + '" y="' + (Y(banda[1]) + 9).toFixed(1) + '">' + banda[1] + "</text>" +
      '<text class="cv-eje" x="' + (W - M.r + 4) + '" y="' + (Y(banda[0]) + 1).toFixed(1) + '">' + banda[0] + "</text>");
    noches.forEach(function (x, i) {
      var x0 = M.l + i * bw + 2;
      if (i % 2 === (n - 1) % 2) s.push('<text class="cv-eje" x="' + (x0 + bw / 2 - 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + (+x.f.slice(8)) + "</text>");
      if (x.v == null) return;
      s.push('<rect class="cv-nvfc' + (banda && x.v < banda[0] ? " corta" : "") + '" x="' + x0.toFixed(1) + '" y="' + Y(x.v).toFixed(1) + '" width="' + (bw - 4).toFixed(1) +
        '" height="' + (H - M.b - Y(x.v)).toFixed(1) + '" rx="2"><title>' + esc(diaCorto(x.f) + ": " + num(x.v, 0) + " ms") + "</title></rect>" +
        '<text class="cv-eje" x="' + (x0 + bw / 2 - 2).toFixed(1) + '" y="' + (Y(x.v) - 3).toFixed(1) + '" text-anchor="middle">' + num(x.v, 0) + "</text>");
    });
    return '<svg class="cv-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="VFC de las últimas noches">' + s.join("") + "</svg>";
  }

  /* barras de las últimas noches: rojas las de menos de 6 horas */
  function barrasSueno(noches) {
    var W = 520, H = 110, M = { l: 34, r: 54, t: 8, b: 22 }, n = noches.length;
    var mx = Math.max.apply(null, noches.map(function (x) { return x.min || 0; }).concat([480]));
    var bw = (W - M.l - M.r) / n;
    function Y(v) { return H - M.b - v / mx * (H - M.t - M.b); }
    var s = ['<line class="cv-umbral" x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + Y(360).toFixed(1) + '" y2="' + Y(360).toFixed(1) + '"/>' +
      '<text class="cv-eje cv-umbral-t" x="' + (W - M.r + 4) + '" y="' + (Y(360) + 3.5).toFixed(1) + '">6 h</text>'];
    noches.forEach(function (x, i) {
      if (x.min == null) return;
      var x0 = M.l + i * bw + 2;
      s.push('<rect class="cv-noche' + (x.min < 360 ? " corta" : "") + '" x="' + x0.toFixed(1) + '" y="' + Y(x.min).toFixed(1) + '" width="' + (bw - 4).toFixed(1) +
        '" height="' + (H - M.b - Y(x.min)).toFixed(1) + '" rx="2"><title>' + esc(diaCorto(x.f) + ": " + horas(x.min)) + "</title></rect>");
      if (i % 2 === (n - 1) % 2) s.push('<text class="cv-eje" x="' + (x0 + bw / 2 - 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + (+x.f.slice(8)) + "</text>");
    });
    return '<svg class="cv-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Sueño de las últimas noches">' + s.join("") + "</svg>";
  }

  function tarjeta(titulo, enlace, cuerpo) {
    return '<section class="cv-tarjeta"><div class="cv-cab"><h3>' + titulo + "</h3>" +
      (enlace ? '<a role="button" tabindex="0" data-bloque="' + enlace[0] + '">' + enlace[1] + "</a>" : "") + "</div>" + cuerpo + "</section>";
  }
  function cifra(et, v, sub, clase) {
    return '<div class="cv-cifra' + (clase ? " " + clase : "") + '"><span class="cv-et">' + et + '</span><span class="cv-v">' + v + "</span>" +
      (sub ? '<span class="cv-csub">' + sub + "</span>" : "") + "</div>";
  }

  /* ---------- la pantalla ---------- */
  function html(o) {
    var hoy = o.hoy || iso(new Date()), V = o.valor || function () { return null; };
    var ses = analizadas(o.sesiones, o.inicio);
    var base = ses.filter(function (s) { return s.tipo === "base" && s.eq != null; });
    var EF = o.eftp || null;
    var ftp = EF && EF.actual && EF.actual.ftp_plan ? EF.actual.ftp_plan : null;
    var sem = o.sem || null, dias = o.dias || [];

    /* ----- las cifras del día ----- */
    function ultimo(campo, atras) {       /* el último valor de los últimos días, con su fecha */
      for (var k = 0; k <= (atras || 3); k++) { var f = mas(hoy, -k), v = V(campo, f); if (v != null) return { v: v, f: f }; }
      return null;
    }
    function mediaDias(campo, desde, n) {
      var v = []; for (var k = 0; k < n; k++) v.push(V(campo, mas(desde, -k)));
      return media(v);
    }
    var vfc7 = ultimo("vfc7"), banda = ultimo("banda"), fcr = ultimo("fcr");
    var fcr30 = fcr ? mediaDias("fcr", mas(fcr.f, -1), 30) : null;
    var ctl = ultimo("ctl"), atl = ultimo("atl");
    /* EL BALANCE, CON LAS ZONAS DE LA APP (las de la gráfica de Forma y fatiga):
       por debajo de −30, riesgo alto; de −30 a −10, óptima (entrenando bien);
       de −10 a +5, zona gris; de +5 a +25, fresco; por encima, transición.
       El de HOY (forma menos fatiga de hoy), el mismo número que da esa gráfica. */
    var balX = ctl && atl ? ctl.v - atl.v : null;
    var bal = balX == null ? null : (balX < 0 ? -Math.round(-balX) : Math.round(balX));
    var zona = balX == null ? null : balX < -30 ? ["rojo", "riesgo alto"] : balX < -10 ? ["verde", "óptima"] :
      balX < 5 ? ["gris", "zona gris"] : balX < 25 ? ["azul", "fresco"] : ["ambar", "transición"];
    var balClase = zona ? zona[0] : "";
    var peso = o.peso || null;
    var wkg = ftp && peso && peso.kg ? ftp / peso.kg : null;
    var noches = [];
    for (var k = 13; k >= 0; k--) { var fn = mas(hoy, -k); noches.push({ f: fn, min: V("sueno_min", fn) }); }
    var ult7 = noches.slice(7).filter(function (x) { return x.min != null; });
    var cortas = ult7.filter(function (x) { return x.min < 360; }).length;
    var anoche = noches[13].min != null ? noches[13] : null;
    var S = o.semaforo || null;

    var cifras = '<div class="cv-cifras">' +
      (S ? cifra("Semáforo", esc(S.nombre), esc(S.dice), "cv-sem-" + S.id)
         : cifra("Semáforo", "—", "sin datos para opinar hoy")) +
      cifra("VFC · media 7 días", vfc7 ? num(vfc7.v, 0) + " ms" : "—",
        vfc7 && banda && banda.v ? (vfc7.v < banda.v[0] ? "Por debajo de tu banda (" : vfc7.v > banda.v[1] ? "Por encima de tu banda (" : "Dentro de tu banda (") +
          banda.v[0] + "–" + banda.v[1] + ")" : "") +
      cifra("Pulso en reposo", fcr ? num(fcr.v, 0) + " ppm" : "—",
        fcr && fcr30 != null ? (Math.abs(fcr.v - fcr30) < 0.5 ? "En tu media de 30 días"
          : num(Math.abs(fcr.v - fcr30), 0) + (fcr.v < fcr30 ? " por debajo" : " por encima") + " de tu media de 30 días") : "") +
      cifra("Forma · fatiga", ctl && atl ? num(ctl.v, 0) + " · " + num(atl.v, 0) : "—",
        bal != null ? '<b class="cv-' + balClase + '">Balance ' + (bal > 0 ? "+" : bal < 0 ? "−" : "") + Math.abs(bal) +
          " · " + zona[1] + "</b>" : "") +
      cifra("Peso · W/kg", peso && peso.kg ? num(peso.kg, 1) + " kg" : "—",
        wkg ? num(wkg, 2) + " W/kg con FTP " + ftp : "") +
      cifra("Sueño", anoche ? horas(anoche.min) : "—",
        ult7.length ? (cortas ? cortas + " de las últimas " + ult7.length + " noches por debajo de 6 h" : "Ninguna noche corta en " + ult7.length + " días") : "",
        anoche && anoche.min < 360 ? "cv-aviso" : "") +
      "</div>";

    /* ----- la semana ----- */
    var lista = [], hecha = 0, prevista = sem ? sem.carga : null;
    dias.forEach(function (d) {
      hecha += d.hecho || 0;
      (d.ses || []).forEach(function (s) { if (!s.sinReloj) lista.push({ d: d, s: s }); });
    });
    var entreno = lista.filter(function (x) { return x.s.fam !== "fuerza" && x.s.fam !== "movilidad"; });
    var fuerza = lista.filter(function (x) { return x.s.fam === "fuerza"; });
    var nHechas = entreno.filter(function (x) { return x.s.hecha; }).length;
    var quedan = entreno.filter(function (x) { return !x.s.hecha && x.d.f >= hoy; });
    var perdidas = entreno.filter(function (x) { return !x.s.hecha && x.d.f < hoy; });
    var pct = prevista ? Math.min(100, Math.round(hecha / prevista * 100)) : 0;
    function diaSem(f) { return DIAS[fechaDe(f).getDay()]; }
    /* CADA SESIÓN HECHA, CON SUS NÚMEROS, Y EL RESUMEN DE LA SEMANA (3-dic-2026,
       Carlos: «puede poner en las fichas de las actividades… un resumen de
       cómo va la semana para hacerlo tan alto como el de forma y fatiga»).
       Los números son los del análisis de la sesión de ese día (rodillo.json):
       rodaje → vatios, pulso, deriva y objetivos; series → vatios y pulso de
       las series; día a tope → mejores 20 minutos. */
    var porDia = {};
    ses.forEach(function (s) { (porDia[s.f] = porDia[s.f] || []).push(s); });
    var gastadas = {};
    function resultado(x) {
      if (!x.s.hecha || (x.s.fam && x.s.fam !== "bici" && x.s.fam !== "rodillo")) return "";
      var l = porDia[x.d.f] || [], k = gastadas[x.d.f] || 0, s = l[k];
      if (!s) return "";
      gastadas[x.d.f] = k + 1;
      var a = s.a, p = [];
      if (s.tipo === "fuerte" || s.tipo === "test") {
        if (s.ef && s.ef.m20) p.push("mejores 20′: " + num(s.ef.m20.w, 0) + " W a " + num(s.ef.m20.ppm, 0) + " ppm");
        if (a.ppm_max != null) p.push("pulso máximo " + num(a.ppm_max, 0));
      } else {
        if (a.w != null && a.ppm != null) p.push(num(a.w, 0) + " W a " + num(a.ppm, 0) + " ppm" + (s.tipo === "series" ? " en las series" : ""));
        if (s.tipo === "base" && a.deriva != null) p.push("deriva " + num(a.deriva, 1) + " %");
        var ob = a.objetivos || [];
        if (ob.length) p.push(ob.filter(function (q) { return q.ok; }).length + " de " + ob.length + " objetivos");
      }
      return p.length ? '<small class="cv-res">' + p.join(" · ") + "</small>" : "";
    }
    var filas = entreno.map(function (x) {
      var cl = x.s.hecha ? "hecha" : x.d.f < hoy ? "perdida" : x.d.f === hoy ? "hoy" : "";
      return '<div class="cv-ses ' + cl + '"><span><b>' + esc(x.s.t) + (x.s.min ? " · " + x.s.min + "′" : "") + "</b>" +
        '<small>' + diaSem(x.d.f) + " " + (+x.d.f.slice(8)) + "</small>" + resultado(x) + "</span><span>" +
        (x.s.hecha ? "Hecho" : x.d.f < hoy ? "Sin hacer" : x.d.f === hoy ? "Hoy" : "Pendiente") +
        (x.s.carga ? " · " + x.s.carga : "") + "</span></div>";
    }).join("");
    var gSemana = tarjeta(sem ? "Semana " + sem.n + (sem.de ? " de " + sem.de : "") + (sem.descarga ? " · descarga" : "") : "Esta semana", ["plan", "Ver El Plan"],
      (sem ? '<div class="cv-barra-t"><span><b>Carga de entrenamiento</b></span><span>' + num(hecha) + " de " + num(prevista) + "</span></div>" +
        '<div class="cv-barra"><i style="width:' + pct + '%"></i></div>' +
        '<p class="cv-sub">' + nHechas + " de " + entreno.length + (entreno.length === 1 ? " sesión hecha" : " sesiones hechas") +
          (quedan.length ? " · " + (quedan.length === 1 ? "queda 1" : "quedan " + quedan.length) : "") +
          (perdidas.length ? " · " + perdidas.length + " sin hacer" : "") + "</p>" +
        '<div class="cv-lista">' + (filas || '<p class="cv-sub">Esta semana no hay sesiones puestas todavía.</p>') + "</div>" +
        (function () {
          var deSem = ses.filter(function (s) { return s.f >= sem.desde && s.f <= sem.hasta; });
          if (!deSem.length) return "";
          var antes = ses.filter(function (s) { return s.f >= mas(sem.desde, -7) && s.f < sem.desde; });
          var b1 = deSem.filter(function (s) { return s.tipo === "base" && s.eq != null; }), b0 = antes.filter(function (s) { return s.tipo === "base" && s.eq != null; });
          var min = deSem.reduce(function (t, s) { return t + (s.min || 0); }, 0);
          var ok = 0, tot = 0;
          deSem.forEach(function (s) { (s.a.objetivos || []).forEach(function (q) { tot++; if (q.ok) ok++; }); });
          var e1 = media(b1.map(function (s) { return s.eq; })), e0 = media(b0.map(function (s) { return s.eq; }));
          var w1 = media(b1.map(function (s) { return s.a.w; })), w0 = media(b0.map(function (s) { return s.a.w; }));
          function caja(et, v, sub) { return "<div><span>" + et + "</span><b>" + v + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>"; }
          return '<p class="cv-sub cv-sep"><b>Cómo va la semana</b></p><div class="cv-resumen">' +
            caja("Tiempo en bici", horas(min), deSem.length + (deSem.length === 1 ? " sesión analizada" : " sesiones analizadas")) +
            (tot ? caja("Objetivos cumplidos", ok + " de " + tot, Math.round(ok / tot * 100) + " %") : "") +
            (w1 != null ? caja("Vatios en los rodajes", num(w1, 0) + " W", w0 != null ? "la semana pasada, " + num(w0, 0) : "") : "") +
            (e1 != null ? caja("Pulso para " + W_REF + " W", num(e1, 0) + " ppm", e0 != null ? "la semana pasada, " + num(e0, 0) : "") : "") +
            "</div>";
        })() +
        (fuerza.length ? '<p class="cv-sub cv-sep"><b>Fuerza</b> · no puntúa en la carga</p><div class="cv-chips">' +
          fuerza.map(function (x) { return '<span class="' + (x.s.hecha ? "hecha" : "") + '">' + esc(String(x.s.t).replace(/^Fuerza\s+/i, "")) +
            " · " + diaSem(x.d.f).slice(0, 3) + (x.s.hecha ? " ✔" : "") + "</span>"; }).join("") + "</div>" : "")
       : '<p class="cv-sub">Hoy no cae en ninguna semana del plan.</p>'));

    /* ----- forma y fatiga (lo de Rampa) ----- */
    var x1 = fechaDe(hoy).getTime(), x0 = x1 - 56 * DIA, sCtl = [], sAtl = [], eje = [];
    for (k = 56; k >= 0; k--) {
      var f = mas(hoy, -k), x = x1 - k * DIA;
      sCtl.push({ x: x, y: V("ctl", f) }); sAtl.push({ x: x, y: V("atl", f) });
      if (k % 14 === 0) eje.push({ x: x, et: diaCorto(f) });
    }
    var c0 = null; sCtl.forEach(function (p) { if (c0 == null && p.y != null) c0 = p.y; });
    /* 3-dic-2026, Carlos: «la curva de Forma y Fatiga puede coger el formato de
       la gráfica que hay ahora en Estado Físico añadiendo el balance». Si la
       app la trae hecha (o.htmlForma: su misma gráfica, tres meses, con el
       balance por zonas debajo), se pone ésa; si no, la sencilla de antes. */
    var gForma = tarjeta("Forma y fatiga", ["rampa", "Ver la rampa"],
      o.htmlForma ? o.htmlForma + '<p class="cv-sub">Los últimos tres meses. La de más tiempo, en Estado Físico.</p>' :
      grafico({ titulo: "Forma y fatiga", x0: x0, x1: x1, ejeX: eje, fmt: function (v) { return num(v, 0); }, minY: 0,
                series: [{ pts: sAtl, clase: "cv-fat" }, { pts: sCtl, clase: "cv-for" }] }) +
      '<div class="cv-leyenda"><span><i class="cv-for"></i>Forma' + (c0 != null && ctl ? ": de " + num(c0, 0) + " a " + num(ctl.v, 0) + " en ocho semanas" : "") + "</span>" +
      '<span><i class="cv-fat"></i>Fatiga' + (atl ? ": " + num(atl.v, 0) + " hoy" : "") + "</span></div>");

    /* ----- bici: ¿progreso? (lo de Mis Avances) ----- */
    var porSem = [], gBici = "";
    if (o.inicio && base.length) {
      var i0 = fechaDe(o.inicio).getTime(), mapa = {};
      base.forEach(function (s) {
        var n = Math.floor(Math.round((fechaDe(s.f).getTime() - i0) / DIA) / 7) + 1;
        (mapa[n] = mapa[n] || []).push(s);
      });
      Object.keys(mapa).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
        var l = mapa[n];
        porSem.push({ n: n, k: l.length, w: media(l.map(function (s) { return s.a.w; })), ppm: media(l.map(function (s) { return s.a.ppm; })),
                      wppm: media(l.map(function (s) { return s.a.w_ppm; })), eq: media(l.map(function (s) { return s.eq; })),
                      der: media(l.map(function (s) { return s.a.deriva; })) });
      });
      var ult4 = porSem.slice(-4), pri = porSem[0], fin = porSem[porSem.length - 1];
      gBici = tarjeta("Bici · ¿progreso?", ["avances", "Ver Mis Avances"],
        '<p class="cv-sub"><b>Pulso para mover ' + W_REF + " W</b> en los rodajes, semana a semana. Bajar es mejorar.</p>" +
        grafico({ titulo: "Pulso a " + W_REF + " W", x0: porSem[0].n - 0.3, x1: Math.max(fin.n, porSem[0].n + 3) + 0.3,
                  ejeX: porSem.filter(function (p, i) { return porSem.length < 9 || (fin.n - p.n) % 2 === 0; }).map(function (p) { return { x: p.n, et: "S" + p.n }; }),
                  fmt: function (v) { return num(v, 0); },
                  series: [{ pts: porSem.map(function (p) { return { x: p.n, y: p.eq, et: "Semana " + p.n + ": " + num(p.eq, 0) + " ppm (" + p.k + (p.k === 1 ? " rodaje)" : " rodajes)") }; }),
                             clase: "cv-for", puntos: true, suf: " ppm" }] }) +
        (pri !== fin ? '<p class="cv-lect">En la semana ' + pri.n + " hacían falta " + num(pri.eq, 0) + " ppm; en la " + fin.n + ", " + num(fin.eq, 0) + ": <b class=\"" +
          (fin.eq < pri.eq ? "cv-verde" : "cv-ambar") + '">' + (fin.eq < pri.eq ? "−" : "+") + num(Math.abs(fin.eq - pri.eq), 0) + " pulsaciones</b> para el mismo trabajo.</p>" : "") +
        '<div class="cv-tabla"><table><thead><tr><th>Semana</th><th>Vatios</th><th>Pulso</th><th>W/ppm</th><th>Pulso a ' + W_REF + " W</th><th>Deriva</th></tr></thead><tbody>" +
        ult4.map(function (p) { return "<tr><th>S" + p.n + " · " + p.k + (p.k === 1 ? " rodaje" : " rodajes") + "</th><td>" + num(p.w, 0) + "</td><td>" + num(p.ppm, 0) +
          "</td><td>" + num(p.wppm, 2) + "</td><td><b>" + num(p.eq, 0) + "</b></td><td>" + (p.der != null ? num(p.der, 1) + " %" : "—") + "</td></tr>"; }).join("") +
        "</tbody></table></div>");
    }

    /* ----- salud junto al entreno (lo de Evolución) ----- */
    var nVfc = noches.map(function (x) { return { f: x.f, v: V("vfc", x.f) }; });
    /* La VFC llega hecha de la app (o.htmlVfc): la gráfica de «Recuperación», 14 días.
       Las barras sólo quedan de reserva, por si la app no pudiera dibujarla. */
    var gSalud = tarjeta("Salud", ["evolucion", "Ver Estado Físico"],
      '<p class="cv-sub"><b>VFC de las últimas 14 noches</b> · cada punto es la media de 7 noches; la franja gris, lo normal en ti</p>' +
      (o.htmlVfc || barrasVfc(nVfc, banda && banda.v ? banda.v : null)) +
      '<p class="cv-sub cv-sep"><b>Sueño de las últimas 14 noches</b> · en rojo, las de menos de 6 horas</p>' + barrasSueno(noches));

    /* ----- hacia los 280 W ----- */
    var gMeta = "";
    if (ftp) {
      var ini = 155, pasos = [], vistoY = null;
      (EF.historia || []).forEach(function (h) {
        if (h.fiable && h.ftp_plan != null && h.ftp_plan !== vistoY) { pasos.push(h); vistoY = h.ftp_plan; }
      });
      var p100 = Math.max(0, Math.min(100, (ftp - ini) / (FTP_OBJETIVO - ini) * 100));
      gMeta = tarjeta("Hacia los " + FTP_OBJETIVO + " W", ["avances", "Ver la FTP"],
        '<div class="cv-barra-t"><span><b>FTP ' + ftp + " W</b></span><span>faltan " + (FTP_OBJETIVO - ftp) + " W</span></div>" +
        '<div class="cv-barra cv-meta"><i style="width:' + p100.toFixed(0) + '%"></i></div>' +
        '<div class="cv-barra-t cv-pie-b"><span>' + ini + " W · declarada</span><span>" + FTP_OBJETIVO + " W</span></div>" +
        (function () {      /* la escalera de la FTP desde que empezó el plan */
          if (!o.inicio || !pasos.length) return "";
          var xa = fechaDe(o.inicio).getTime(), xb = fechaDe(hoy).getTime(), pts = [{ x: xa, y: ini }], y = ini, ej = [];
          pasos.forEach(function (h) { var x = fechaDe(h.fecha).getTime(); pts.push({ x: x, y: y }); pts.push({ x: x, y: h.ftp_plan }); y = h.ftp_plan; ej.push({ x: x, et: diaCorto(h.fecha) }); });
          pts.push({ x: xb, y: y });
          return grafico({ titulo: "FTP", x0: xa, x1: xb, ejeX: [{ x: xa, et: diaCorto(o.inicio) }].concat(ej), alto: 130,
                           linea: { y: FTP_OBJETIVO, et: FTP_OBJETIVO + " W" }, fmt: function (v) { return num(v, 0); }, minY: 140,
                           series: [{ pts: pts, clase: "cv-for", suf: " W" }] });
        })() +
        '<p class="cv-sub">' + pasos.map(function (h) { return "<b>" + h.ftp_plan + " W</b> el " + diaCorto(h.fecha); }).join(" → ") +
          (pasos.length ? ". " : "") + "Sale de tus esfuerzos fuertes en entrenos y carreras, no de un test.</p>" +
        (wkg ? '<p class="cv-sub">Hoy <b>' + num(wkg, 2) + " W/kg</b> (" + ftp + " W con " + num(peso.kg, 1) + " kg). El objetivo, " + FTP_OBJETIVO +
          " W con 80 kg, son " + num(WKG_OBJETIVO, 1).replace(",0", ",0") + " W/kg.</p>" : ""));
    }

    /* ----- el peso, al lado de los 280 W (Carlos, 3-dic-2026) ----- */
    var gPeso = "", PD = o.pesoDatos || null;
    if (o.htmlPeso || (PD && PD.ahora != null)) {
      var fl = function (et, v, ref) {
        if (v == null) return "";
        var d = ref != null ? ref - v : null;      /* ref = ahora; d < 0 es haber bajado */
        return '<div class="cv-ses"><span><b>' + et + "</b></span><span>" + num(v, 1) + " kg" +
          (d != null && Math.abs(d) >= 0.05 ? ' · <b class="' + (d < 0 ? "cv-verde" : "cv-ambar") + '">' + (d < 0 ? "−" : "+") + num(Math.abs(d), 1) + " kg desde entonces</b>" : "") + "</span></div>";
      };
      gPeso = tarjeta("Peso", ["evolucion", "Ver Estado Físico"],
        (PD && PD.ahora != null ? '<div class="cv-barra-t"><span><b>' + num(PD.ahora, 1) + " kg</b> · media de 7 días</span>" +
          (PD.objetivo ? "<span>faltan " + num(Math.max(0, PD.ahora - PD.objetivo), 1) + " kg para " + num(PD.objetivo, 0) + "</span>" : "") + "</div>" : "") +
        (o.htmlPeso || "") +
        /* sin las filas de «hace cuatro semanas» y «al empezar el plan»: Carlos las quitó
           (3-dic-2026) para que la tarjeta mida lo mismo que la de los 280 W */
        "");
    }

    /* ----- las tres frases -----
       Reglas fijas, de la más importante a la menos: sale la primera que se
       cumple. Si ninguna se cumple, se dice que no hay nada, no se rellena. */
    var bien = null, ojo = null, toca = null;
    var ultB = base[base.length - 1], antB = base.slice(-4, -1);
    var subida = null;
    if (EF && EF.historia) {
      var pl = null;
      EF.historia.forEach(function (h) {
        if (h.fiable && h.ftp_plan != null) { if (pl != null && h.ftp_plan > pl && h.fecha >= mas(hoy, -14)) subida = { de: pl, a: h.ftp_plan, f: h.fecha }; pl = h.ftp_plan; }
      });
    }
    var hace4 = porSem.length > 4 ? porSem[porSem.length - 5] : null, ahora = porSem[porSem.length - 1];
    if (subida) bien = "La FTP ha subido de " + subida.de + " a " + subida.a + " W (" + diaCorto(subida.f) + ").";
    else if (hace4 && ahora && ahora.eq <= hace4.eq - 3) bien = "Mueves " + W_REF + " W con " + num(ahora.eq, 0) + " ppm; hace cuatro semanas hacían falta " + num(hace4.eq, 0) + ".";
    else if (ultB && ultB.a.objetivos && ultB.a.objetivos.length && ultB.a.objetivos.every(function (x) { return x.ok; }))
      bien = "El último rodaje (" + diaCorto(ultB.f) + ") cumplió todos sus objetivos.";
    else if (prevista && hecha >= prevista * 0.9) bien = "La carga de la semana está hecha: " + num(hecha) + " de " + num(prevista) + ".";

    var eqRef = antB.length ? media(antB.map(function (s) { return s.eq; })) : null;
    if (S && (S.id === "rojo" || S.id === "ambar")) ojo = "El semáforo está en «" + S.nombre + "»: " + String(S.dice).charAt(0).toLowerCase() + String(S.dice).slice(1) + ".";
    else if (cortas >= 3) ojo = cortas + " de las últimas " + ult7.length + " noches por debajo de 6 horas.";
    else if (vfc7 && banda && banda.v && vfc7.v < banda.v[0]) ojo = "La VFC de 7 días (" + num(vfc7.v, 0) + ") está por debajo de tu banda.";
    else if (ultB && eqRef != null && ultB.eq >= eqRef + 4 && ultB.f >= mas(hoy, -2))
      ojo = "En el rodaje del " + diaCorto(ultB.f) + " el pulso fue " + num(ultB.eq - eqRef, 0) + " por encima de lo tuyo para esos vatios.";
    else if (ultB && ultB.a.deriva != null && ultB.a.deriva >= 5) ojo = "La deriva del último rodaje fue del " + num(ultB.a.deriva, 1) + " %, por encima del 5.";
    else if (balX != null && balX < -30) ojo = "El balance está en " + bal + ": por debajo de −30, riesgo de sobrecarga.";
    else if (perdidas.length) ojo = (perdidas.length === 1 ? "Queda 1 sesión sin hacer" : "Quedan " + perdidas.length + " sesiones sin hacer") + " de días ya pasados.";

    var deHoy = entreno.filter(function (x) { return x.d.f === hoy; });
    var hoyPend = deHoy.filter(function (x) { return !x.s.hecha; });
    function nombres(l) { return l.map(function (x) { return x.s.t + (x.s.min ? " (" + x.s.min + "′)" : ""); }).join(" y "); }
    var sig = entreno.filter(function (x) { return x.d.f > hoy && !x.s.hecha; })[0];
    if (hoyPend.length) toca = "Hoy: " + nombres(hoyPend) + ".";
    else if (deHoy.length) toca = "Lo de hoy está hecho." + (sig ? " Lo siguiente, el " + diaSem(sig.d.f) + ": " + nombres([sig]) + "." : "");
    else if (sig) toca = "Hoy no hay bici. Lo siguiente, el " + diaSem(sig.d.f) + ": " + nombres([sig]) + ".";
    else if (sem) toca = "No queda nada de bici esta semana.";

    function frase(clase, et, t) { return '<div class="cv-frase ' + clase + '"><span>' + et + "</span><p>" + esc(t) + "</p></div>"; }
    var frases = '<div class="cv-frases">' +
      frase("bien", "Va bien", bien || "Sin nada que destacar todavía esta semana.") +
      frase("ojo", "A vigilar", ojo || "Nada fuera de su sitio.") +
      frase("toca", "Toca", toca || "Hoy no cae en ninguna semana del plan.") + "</div>";

    var d = fechaDe(hoy);
    var cab = '<div class="cv-titulo"><h2>Cómo voy</h2><span>' + DIAS[d.getDay()] + " " + d.getDate() + " de " +
      ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][d.getMonth()] + "</span></div>";

    var tab = o.tab === "plan" || o.tab === "fisico" || o.tab === "historico" || o.tab === "graficas" || o.tab === "salud" ? o.tab : "semana";
    var pest = '<div class="cv-pest">' + [["semana", "Esta semana"], ["plan", "Plan Entrenamiento"], ["fisico", "Estado Físico"], ["historico", "Histórico"], ["graficas", "Gráficas"], ["salud", "Salud"]].map(function (p) {
      return '<button type="button" data-cv-tab="' + p[0] + '"' + (p[0] === tab ? ' class="on"' : "") + ">" + p[1] + "</button>"; }).join("") +
      /* el simulador de rodillo: en la misma fila, a la derecha, con su botón propio (Carlos, 3-dic-2026).
         `data-bloque` es el del bloque de siempre: entrenamiento.js lo abre en su pestaña del navegador. */
      (o.simulador ? '<button type="button" class="cv-sim" data-bloque="' + esc(o.simulador) + '">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="6" cy="17" r="3.2"/><circle cx="18" cy="17" r="3.2"/><path d="M6 17l4-8h5l3 8M10 9l3 8M9 6h3"/></svg>' +
        "Simulador de rodillo</button>" : "") + "</div>";
    /* Salud (3-dic-2026): el historial médico y los casos los pinta entrenamiento.js debajo */
    /* Plan Entrenamiento (3-dic-2026): la rampa, las series, las revisiones y el cumplimiento; también debajo */
    /* Estado Físico (3-dic-2026): lo que era Evolución; también lo pinta entrenamiento.js debajo */
    if (tab === "salud" || tab === "plan" || tab === "fisico") return '<div class="cv">' + cab + pest + "</div>";
    if (tab === "historico") return '<div class="cv">' + cab + pest + historico(o) + "</div>";
    /* Gráficas = el rendimiento en bici (lo pone entrenamiento.js con Mis Avances). Las de
       salud que hubo aquí unos días están, completas, en Estado Físico: no se repiten. */
    if (tab === "graficas") return '<div class="cv">' + cab + pest + "</div>";
    /* arriba, a dónde vas (los 280 W y el peso); debajo, la semana y el detalle */
    return '<div class="cv">' + cab + pest + frases + cifras +
      (gMeta || gPeso ? '<div class="cv-rejilla">' + gMeta + gPeso + "</div>" : "") +
      '<div class="cv-rejilla">' + gSemana + gForma + gBici + gSalud + "</div></div>";
  }

  /* ==================== HISTÓRICO ====================
     Todo lo que hay registrado, de un vistazo: totales, año a año, los
     últimos doce meses, el reparto por deporte y las marcas. Sale de la
     lista de actividades que ya junta la app (o.todas). El archivo completo,
     con sus fichas y mapas, va debajo (lo monta entrenamiento.js). */
  var FAMILIA = { Ride: "Bici", VirtualRide: "Rodillo", EBikeRide: "Bici", MountainBikeRide: "Bici", GravelRide: "Bici",
                  Walk: "Caminar", Hike: "Monte", Caminata: "Caminar", Run: "Correr",
                  WeightTraining: "Fuerza", Workout: "Fuerza", Yoga: "Movilidad" };
  var DEP = { sen: "Monte", and: "Caminar", pas: "Caminar", cor: "Correr", bici: "Bici", rod: "Rodillo", fue: "Fuerza" };
  var FAMILIA_MIN = { walking: "Caminar", hiking: "Monte", running: "Correr", cycling: "Bici" };
  function historico(o) {
    var acts = (o.todas || []).filter(function (a) { return a && a.fecha; });
    if (!acts.length) return '<section class="cv-tarjeta"><p class="cv-sub">Trayendo las actividades…</p></section>';
    var T = { n: 0, min: 0, km: 0, des: 0 }, anios = {}, fam = {}, meses = {}, primero = null;
    var hoy = o.hoy || iso(new Date()), mesHoy = hoy.slice(0, 7);
    acts.forEach(function (a) {
      var f = String(a.fecha).slice(0, 10), y = f.slice(0, 4), m = f.slice(0, 7);
      var min = a.min_mov || a.min_total || 0, km = a.km || 0, des = a.desnivel || 0;
      /* lo de 2013-2021 viene del archivo: allí manda `dep` (sen, and, cor…) y el tipo va en minúsculas o vacío */
      var fm = a.rodillo === true ? "Rodillo" : (FAMILIA[a.tipo] || DEP[a.dep] || FAMILIA_MIN[String(a.tipo || "").toLowerCase()] || "Otros");
      if (!primero || f < primero) primero = f;
      T.n++; T.min += min; T.km += km; T.des += des;
      var A = anios[y] = anios[y] || { n: 0, min: 0, km: 0, des: 0 };
      A.n++; A.min += min; A.km += km; A.des += des;
      fam[fm] = fam[fm] || { n: 0, min: 0 }; fam[fm].n++; fam[fm].min += min;
      meses[m] = (meses[m] || 0) + min;
    });
    function top(campo, filtro) {
      var mejor = null;
      acts.forEach(function (a) { if (filtro && !filtro(a)) return; if (a[campo] != null && (!mejor || a[campo] > mejor[campo])) mejor = a; });
      return mejor;
    }
    var cifras = '<div class="cv-cifras">' +
      cifra("Actividades", num(T.n), "desde el " + diaCorto(primero) + " de " + primero.slice(0, 4)) +
      cifra("Horas", num(T.min / 60, 0) + " h", "") +
      cifra("Kilómetros", num(T.km, 0) + " km", "con los del rodillo") +
      cifra("Desnivel", num(T.des, 0) + " m", "") + "</div>";

    var ys = Object.keys(anios).sort(), mxH = Math.max.apply(null, ys.map(function (y) { return anios[y].min; })) || 1;
    var gAnios = tarjeta("Año a año", null,
      '<div class="cv-tabla"><table><thead><tr><th>Año</th><th class="cv-izq">Horas</th><th>Actividades</th><th>Km</th><th>Desnivel</th></tr></thead><tbody>' +
      ys.slice().reverse().map(function (y) { var A = anios[y];
        return "<tr><th>" + y + '</th><td class="cv-izq"><span class="cv-hbar"><i style="width:' + Math.round(A.min / mxH * 100) + '%"></i></span> ' + num(A.min / 60, 0) +
          " h</td><td>" + num(A.n) + "</td><td>" + num(A.km, 0) + "</td><td>" + num(A.des, 0) + " m</td></tr>"; }).join("") +
      "</tbody></table></div>");

    var ms = [], d = fechaDe(mesHoy + "-01");
    for (var k = 11; k >= 0; k--) { var x = new Date(d.getFullYear(), d.getMonth() - k, 1); ms.push(x.getFullYear() + "-" + dosD(x.getMonth() + 1)); }
    var mxM = Math.max.apply(null, ms.map(function (m) { return meses[m] || 0; })) || 1;
    var W = 520, H = 150, bw = (W - 20) / 12;
    var gMeses = tarjeta("Los últimos doce meses", null,
      '<p class="cv-sub">Horas de actividad cada mes.</p>' +
      '<svg class="cv-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Horas por mes">' + ms.map(function (m, i) {
        var v = (meses[m] || 0) / 60, h = (meses[m] || 0) / mxM * (H - 44), x0 = 10 + i * bw;
        return '<rect class="cv-mes' + (m === mesHoy ? " curso" : "") + '" x="' + (x0 + 4).toFixed(1) + '" y="' + (H - 24 - h).toFixed(1) + '" width="' + (bw - 8).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3"/>' +
          '<text class="cv-eje" x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 28 - h).toFixed(1) + '" text-anchor="middle">' + num(v, 0) + "</text>" +
          '<text class="cv-eje" x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + MES[+m.slice(5) - 1] + "</text>";
      }).join("") + "</svg>");

    var fs = Object.keys(fam).sort(function (a, b) { return fam[b].min - fam[a].min; }), mxF = fam[fs[0]].min || 1;
    var gFam = tarjeta("En qué se han ido las horas", null,
      '<div class="cv-tabla"><table><tbody>' + fs.map(function (f) {
        return "<tr><th>" + f + '</th><td class="cv-izq"><span class="cv-hbar"><i style="width:' + Math.round(fam[f].min / mxF * 100) + '%"></i></span> ' +
          num(fam[f].min / 60, 0) + " h</td><td>" + num(fam[f].n) + " veces</td><td>" + Math.round(fam[f].min / T.min * 100) + " %</td></tr>"; }).join("") + "</tbody></table></div>");

    /* las marcas de kilómetros y desnivel, sólo en la calle: fuera el rodillo y lo de Zwift */
    var calle = function (a) { return a.rodillo !== true && a.tipo !== "VirtualRide" && !a.origen_zwift && !/zwift|mywhoosh|simulador/i.test(a.nombre || ""); };
    var marcas = [["La más larga en kilómetros, en la calle", top("km", calle), function (a) { return num(a.km, 1) + " km"; }],
                  ["La de más desnivel, en la calle", top("desnivel", calle), function (a) { return num(a.desnivel, 0) + " m"; }],
                  ["La de más tiempo", top("min_mov"), function (a) { return horas(a.min_mov); }],
                  ["La de más carga", top("esfuerzo"), function (a) { return num(a.esfuerzo, 0) + " puntos"; }]]
      .filter(function (m) { return m[1]; });
    var gMarcas = tarjeta("Marcas", null, '<div class="cv-lista">' + marcas.map(function (m) { var a = m[1], f = String(a.fecha).slice(0, 10);
      return '<div class="cv-ses"><span><b>' + m[0] + "</b><small>" + esc(a.nombre || a.tipo || "") + " · " + diaCorto(f) + " de " + f.slice(0, 4) +
        "</small></span><span><b>" + m[2](a) + "</b></span></div>"; }).join("") + "</div>");

    return cifras + '<div class="cv-rejilla">' + gAnios + gMeses + gFam + gMarcas + "</div>";
  }

  /* ==================== GRÁFICAS ====================
     Las de salud y carga, desde que empezó el plan. Las de la bici (deriva,
     vatios por pulsación, pulso a 120 W, series, FTP…) son las de Mis Avances
     y van debajo (las pone entrenamiento.js con AvancesKHB). */
  function graficas(o, hoy, V, banda) {
    var desde = o.inicio && o.inicio < hoy ? o.inicio : mas(hoy, -90);
    var x1 = fechaDe(hoy).getTime(), x0 = fechaDe(desde).getTime(), n = Math.round((x1 - x0) / DIA), eje = [];
    var paso = Math.max(1, Math.round(n / 5));
    for (var k = n; k >= 0; k -= paso) eje.push({ x: x1 - k * DIA, et: diaCorto(mas(hoy, -k)) });
    function serie(fn) { var p = []; for (var k = n; k >= 0; k--) p.push({ x: x1 - k * DIA, y: fn(mas(hoy, -k)) }); return p; }
    function media7(campo, f) { var v = []; for (var j = 0; j < 7; j++) v.push(V(campo, mas(f, -j))); var m = media(v); return m; }
    function G(tit, sub, opt) { opt.x0 = x0; opt.x1 = x1; opt.ejeX = eje; opt.titulo = tit; return tarjeta(tit, null, '<p class="cv-sub">' + sub + "</p>" + grafico(opt)); }
    var f0 = function (v) { return num(v, 0); }, f1 = function (v) { return num(v, 1); };
    return '<div class="cv-rejilla">' +
      G("Forma y fatiga", "La forma (azul) es lo acumulado en seis semanas; la fatiga (naranja), lo de los últimos siete días.",
        { fmt: f0, minY: 0, series: [{ pts: serie(function (f) { return V("atl", f); }), clase: "cv-fat" }, { pts: serie(function (f) { return V("ctl", f); }), clase: "cv-for" }] }) +
      G("Peso", "Cada pesada, en kilos. Bajar es el objetivo.",
        { fmt: f1, series: [{ pts: serie(function (f) { return V("peso", f); }), clase: "cv-for", suf: " kg" }] }) +
      G("Pulso en reposo", "Media de 7 días. Baja cuando mejora la forma; sube con fatiga, mal sueño o enfermedad.",
        { fmt: f0, series: [{ pts: serie(function (f) { return media7("fcr", f); }), clase: "cv-fat", suf: " ppm" }] }) +
      G("VFC", "Media de 7 días" + (banda && banda.v ? ", sobre tu banda normal (" + banda.v[0] + "–" + banda.v[1] + " ms)." : "."),
        { fmt: f0, banda: banda && banda.v ? banda.v : null, series: [{ pts: serie(function (f) { return V("vfc7", f); }), clase: "cv-vfc", suf: " ms" }] }) +
      G("Sueño", "Horas por noche, media de 7 días. La raya marca las 6 horas.",
        { fmt: f1, linea: { y: 6, et: "6 h" }, series: [{ pts: serie(function (f) { var m = media7("sueno_min", f); return m == null ? null : m / 60; }), clase: "cv-for", suf: " h" }] }) +
      "</div>";
  }

  global.ComoVoyKHB = { html: html };
})(typeof window !== "undefined" ? window : this);
