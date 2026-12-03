/* entrenamiento.js — pestaña «Entrenamiento» y su primer bloque, «El Plan».
   Se monta sola: crea su pestaña, su vista y sus estilos, para no tocar más que
   una línea de index.html. Lee datos/plan.js y guarda en el estado normal de la
   app (Almacen), así viaja con la sincronización de GitHub.

   Dos niveles:
     Entrenamiento → índice de bloques (botones con logo)
     El Plan       → la semana con sus casillas, con «‹ Entrenamiento» para volver
   18-sep-2026. */
(function (global) {
  "use strict";

  var U = global.Util, A = global.Almacen, P = global.DATOS_PLAN;
  var DIA_LARGO = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  /* el icono de «ver histórico», que abre la gráfica emergente */
  var ICONO_GRAF = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 17l5-6 4 4 7-8"/></svg>';

  var MES_CORTO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DIA_CORTO = ["D", "L", "M", "X", "J", "V", "S"];
  var MIN_SESION = 20;      // minutos a partir de los cuales el reloj marca el día como hecho
  var irAlPlan = false;     // el arranque pide El Plan en vez de la portada
  var bloque = "portada";   // "portada" | "plan"
  var diaSel = null;        // día abierto en la tarjeta; null = hoy
  var lunesVista = null;    // lunes de la semana que se enseña abajo; null = la de hoy

  /* Casos: los dos filtros de la rejilla. null = «todos». Se quedan puestos
     mientras dure la sesión, que es lo que uno espera al volver atrás. */
  var casoFam = null, casoCausa = null;

  /* La flecha de «volver». Estaba declarada dentro de htmlEvolucion y de
     htmlPlan, así que fuera de esas dos funciones no existía: usarla desde
     Actividad lanzaba ReferenceError y el bloque no llegaba a pintarse. Aquí
     arriba la ven todos. */
  var FLECHA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M15 5l-7 7 7 7"/></svg>';

  var BLOQUES = [
    { id: "plan", nombre: "El Plan", img: "iconos/khb/3-pesas-corredor.webp",
      pie: "Lo que toca hoy, con sus casillas, y la semana entera a la vista.", listo: true },
    /* SEGUNDO, al lado de El Plan. Lo pidió Carlos al verlo montado: el plan y
       su rampa se miran juntos, y Actividad —que es el archivo de lo hecho— baja
       a la segunda fila. Con dos columnas quedan tres filas de dos. */
    { id: "rampa", nombre: "Rampa de Entreno", img: "iconos/khb/12-zwift.webp",
      pie: "A dónde va el plan y por qué: la rampa, la curva prevista y los puntos clave.", listo: true },
    { id: "evolucion", nombre: "Evolución", img: "iconos/khb/1-arbol-pulso.webp",
      pie: "Cómo voy: peso y cintura, VFC, pulso en reposo, sueño y vatios por kilo.", listo: true },
    /* MIS AVANCES  ·  1-oct-2026. Carlos: «una pestaña Mis Avances con gráficos
       de cómo mejora potencia media, deriva y más cosas… es la evolución de
       este plan». Al lado de Evolución: Evolución es el cuerpo (peso, VFC,
       sueño), Avances es el rendimiento sesión a sesión dentro del plan. */
    { id: "avances", nombre: "Mis Avances", img: "iconos/khb/10-bici.webp",
      pie: "Cómo evoluciono en este plan: deriva, vatios por pulsación, potencia, cadencia, carga y FTP.", listo: true },
    { id: "actividad", nombre: "Actividad", img: "iconos/khb/6-zapatillas.webp",
      pie: "Qué he hecho: el archivo entero, año por año y mes por mes, con su mini mapa.", listo: true },
    { id: "casos", nombre: "Casos", img: "iconos/khb/9-podio.webp",
      pie: "Qué pasó aquella vez: los episodios medidos, uno a uno.", listo: true },
    { id: "material", nombre: "Material y movimientos", img: "iconos/khb/7-yoga.webp",
      pie: "Lo que hay en casa y qué se puede hacer con ello, músculo a músculo.", listo: true },
    /* HISTORIAL MÉDICO  ·  29-sep-2026. Carlos: «quiero registrar mis patologías y
       tratamientos con las recomendaciones y así me puedes ofrecer la medicación
       diaria en el plan». Los datos NO van en el código (el repositorio del
       código es público): viven en datos/historial-medico.json del privado. */
    { id: "historial", nombre: "Historial médico", img: "iconos/khb/14-historial.webp",
      pie: "Patologías, tratamientos con sus fechas, recomendaciones, pruebas y citas.", listo: true },
    /* SIMULADOR DE RODILLO  ·  19-nov-2026 (v681). Carlos: va en el menú de
       Entrenamiento y solo en el ORDENADOR («no hay mapas ni datos, es para
       entrenar con la bici desde el ordenador»). No pinta nada aquí: abre
       simulador/ en una pestaña propia, porque el Bluetooth de la bici, el
       pulsómetro y los Zwift Play necesitan la página entera para él. */
    /* 19-nov, v682: también en móvil y tablet. Allí el simulador va en MODO
       LIGERO (sin el 3D de 64 MB: mapa, perfil, datos, rivales y tramos) y el
       3D enseña un vídeo de demostración. Carlos: «para salir de un apuro». */
    { id: "simulador", nombre: "Simulador de rodillo", img: "iconos/khb/11-montana.webp", abre: "simulador/",
      pie: enOrdenador() ? "Puertos y rutas en 3D con la Kickr: rivales, tramos cronometrados y resumen de cada salida."
                         : "Rueda con la Kickr desde aquí: mapa, perfil, rivales y tramos (el 3D, en el ordenador).", listo: true }
  ];
  /* «solo en el ordenador»: ratón y pantalla ancha. En el móvil la tarjeta no sale. */
  function enOrdenador() {
    try { return window.matchMedia("(pointer: fine) and (min-width: 1000px)").matches; } catch (e) { return false; }
  }

  /* ==================== ESTILOS ==================== */

  function inyectarEstilos() {
    if (document.getElementById("estilos-entreno")) return;
    var s = document.createElement("style");
    s.id = "estilos-entreno";
    s.textContent = [
      ":root{--azul:#2f5c8a;--azul-hondo:#133253;--azul-claro:#eaf0f6;--azul-borde:#cfdcea}",
      /* ---- historial médico y medicación del día (v272) ---- */
      ".tarjeta h2 .ent-cuenta{margin-left:10px}",
      ".med-hora{margin:10px 0 4px;font-size:13px;font-weight:700;color:var(--azul-hondo)}",
      ".med-toma{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--azul-borde)}",
      ".med-toma:last-child{border-bottom:0}",
      ".med-toma input{margin-top:3px;width:20px;height:20px;flex-shrink:0}",
      ".med-toma.hecha .med-n{text-decoration:line-through;opacity:.6}",
      ".med-n{font-weight:600}",
      ".med-nota{display:block;font-size:12px;color:#6b7c8d;margin-top:2px}",
      ".med-nota.ojo{color:#9a3b1e}",
      ".med-quedan{display:inline-block;font-size:11px;background:var(--azul-claro);border:1px solid var(--azul-borde);" +
        "border-radius:9px;padding:0 7px;margin-left:6px;font-weight:600;color:var(--azul-hondo)}",
      ".med-quedan.fin{background:#fdf1e3;border-color:#efcf9f;color:#8a5a12}",
      ".med-cita{background:#fdf1e3;border:1px solid #efcf9f;border-radius:8px;padding:7px 10px;margin:6px 0;font-size:14px;color:#6b4a10}",
      ".hm-pat{border:1px solid var(--azul-borde);border-radius:10px;padding:10px 12px;margin:8px 0}",
      ".hm-pat h3{margin:0 0 4px;font-size:15px}",
      ".hm-est{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;border-radius:8px;" +
        "padding:1px 7px;margin-left:6px;background:var(--azul-claro);color:var(--azul-hondo);vertical-align:middle}",
      ".hm-est.activa{background:#fdeaea;color:#9a2b2b}",
      ".hm-lista{margin:4px 0 0;padding-left:18px}",
      ".hm-lista li{margin:3px 0}",
      ".hm-docs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}",
      /* informes y analíticas (v451) */
      ".inf-grupo{border:1px solid var(--azul-borde);border-radius:10px;padding:4px 12px;margin:8px 0}",
      ".inf-grupo>summary{cursor:pointer;font-weight:700;color:var(--azul-hondo);padding:6px 0;font-size:15px}",
      ".inf-n{display:inline-block;font-size:11px;background:var(--azul-claro);border:1px solid var(--azul-borde);border-radius:9px;padding:0 7px;margin-left:6px;font-weight:600}",
      ".inf-item{border-top:1px solid var(--azul-borde);padding:9px 0}",
      ".inf-cab{font-size:14px}",
      ".inf-quien{color:#6b7c8d;font-size:12px;white-space:nowrap}",
      ".caso-abrir.inf-anal{background:#5d7b97}",
      ".hm-avisos{background:#fdeaea;border:1px solid #efb8b8;border-radius:10px;padding:10px 12px}",
      ".hm-avisos b{color:#9a2b2b}",
      ".hm-tabla{width:100%;border-collapse:collapse;font-size:13px}",
      ".hm-tabla td,.hm-tabla th{padding:5px 6px;border-bottom:1px solid var(--azul-borde);text-align:left;vertical-align:top}",
      ".hm-tabla th{font-size:11px;text-transform:uppercase;color:#6b7c8d}",
      ".cf-tabla td.sube{color:#9a2b2b;font-weight:700}",
      ".cf-tabla td.num,.cf-tabla th.num{text-align:right;white-space:nowrap}",
      ".hm-num{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}",
      /* ---- material y movimientos ---- */
      ".mat-linea{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;" +
        "padding:9px 0;border-bottom:1px solid var(--azul-borde)}",
      ".mat-linea:last-of-type{border-bottom:0}",
      ".mat-txt{flex:1;min-width:0}",
      ".mat-da{font-size:12px;color:#6b7c8d;margin-top:2px}",
      ".mat-bot{display:flex;gap:6px;flex-shrink:0}",
      ".mat-form{background:var(--azul-claro);border:1px solid var(--azul-borde);" +
        "border-radius:10px;padding:12px;margin:8px 0}",
      ".mat-caps{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px}",
      ".mat-cap{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:400}",
      ".mov-tit{margin:16px 0 6px;color:var(--azul-hondo);font-size:14px;" +
        "text-transform:uppercase;letter-spacing:.04em}",
      ".mov-linea{padding:8px 0;border-bottom:1px solid var(--azul-borde)}",
      ".mov-linea:last-child{border-bottom:0}",
      ".mov-no{opacity:.5}",
      ".mov-musc{font-size:12px;color:#6b7c8d;margin-top:2px}",
      ".mov-ojo{color:#b06a16}",
      ".mov-falta{font-size:12px;color:#b03030;margin-top:2px}",
      /* Las rutinas: filas anchas, que lo que importa es el nombre y cuándo. */
      ".mv-fila{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;" +
        "padding:12px 0;border-bottom:1px solid var(--azul-borde);background:none;border:0;" +
        "border-bottom:1px solid var(--azul-borde);text-align:left;cursor:pointer;" +
        "font:inherit;color:inherit}",
      ".mv-fila:last-child{border-bottom:0}",
      ".mv-fila-n{font-size:1.02rem;color:var(--azul-hondo);font-weight:700}",
      ".mv-fila-d{font-size:12px;color:var(--gris)}",
      ".mv-hoy{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#2e7d5b}",
      /* Los shorts son verticales: 9/16, y con tope para que quepa en pantalla. */
      ".vid-caja{position:relative;width:100%;max-width:340px;aspect-ratio:9/16;max-height:66vh;" +
        "margin:10px auto;border-radius:12px;overflow:hidden;background:#000}",
      ".vid-caja iframe{position:absolute;inset:0;width:100%;height:100%;border:0}",
      "@media (prefers-color-scheme:dark){.mat-da,.mov-musc{color:#9fb0c1}}",
      /* la pestaña: azul siempre, más fuerte cuando está abierta */
      '#pestanas [data-vista="entreno"]{color:#7d9cbb}',
      '#pestanas [data-vista="entreno"].activa{color:var(--azul);border-bottom-color:var(--azul)}',
      '#pestanas [data-vista="entreno"] .corta{display:none}',
      /* el menú nuevo (3-dic-2026): los tres botones de Cocina, escondidos */
      "nav.pestanas button.p-oculta{display:none!important}",
      ".sub-cocina{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}",
      ".sub-cocina button{padding:8px 16px;border-radius:999px;border:1px solid var(--borde);background:var(--blanco);" +
        "color:var(--gris);font-weight:600;font-size:.9rem}",
      ".sub-cocina button.on{background:var(--verde);border-color:var(--verde);color:#fff}",
      /* el aviso de rutas esperando, encima del archivo de actividad */
      ".ent-rn{margin:10px 0 14px}",
      ".ent-rn-ok{font-size:.85rem;color:var(--tenue,#7d8a99);margin:6px 0 12px}",
      ".ent-rn-hay{border:1px solid rgba(45,120,190,.35);border-left:4px solid var(--azul,#2d78be);" +
        "border-radius:8px;padding:10px 12px;background:rgba(45,120,190,.06)}",
      ".ent-rn-hay p{margin:0 0 6px}",
      ".ent-rn-hay ul{margin:6px 0 0;padding-left:18px;font-size:.9rem}",
      ".ent-rn-hay li{margin:2px 0}",
      ".ent-rn-hay .nota-peque{margin:8px 0 0}",
      /* ---- hasta dónde llega cada medida ---- */
      ".evo-frescura{margin:18px 0 0;border:1px solid var(--azul-borde);border-radius:10px;" +
        "padding:10px 14px;background:#fff}",
      ".evo-frescura.toca{border-color:rgba(179,64,47,.45);border-left:4px solid #b3402f}",
      ".evo-frescura summary{cursor:pointer;font-weight:600;color:var(--azul);font-size:.92rem}",
      ".evo-frescura p{font-size:.88rem;line-height:1.5;margin:10px 0}",
      ".evo-chip{background:#b3402f;color:#fff;border-radius:999px;padding:1px 8px;" +
        "font-size:.72rem;font-weight:600;margin-left:6px;white-space:nowrap}",
      ".evo-tabla-frescura{width:100%;border-collapse:collapse;font-size:.85rem;margin:8px 0}",
      ".evo-tabla-frescura th{text-align:left;font-weight:600;color:var(--tenue,#7d8a99);" +
        "font-size:.78rem;padding:4px 8px 4px 0;border-bottom:1px solid var(--azul-borde)}",
      ".evo-tabla-frescura td{padding:5px 8px 5px 0;border-bottom:1px solid var(--azul-claro)}",
      ".evo-tabla-frescura td:nth-child(3){color:var(--tenue,#7d8a99);font-size:.8rem}",
      ".evo-tabla-frescura td:last-child{color:var(--tenue,#7d8a99);font-size:.8rem}",
      ".evo-tabla-frescura tr.evo-toca td{color:#b3402f}",
      "p.nota-peque.evo-toca{color:#b3402f}",
      /* ---- la pestaña Casos ---- */
      ".casos-filtros{margin:4px 0 14px}",
      ".casos-fila{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}",
      ".casos-eti{font-size:.82rem;color:var(--tenue,#7d8a99);margin-right:2px}",
      ".ent-chip{border:1px solid var(--azul-borde);background:#fff;color:var(--azul-hondo);" +
        "border-radius:999px;padding:5px 11px;font-size:.86rem;cursor:pointer;line-height:1.2}",
      ".ent-chip .n{opacity:.55;font-size:.78rem;margin-left:3px}",
      ".ent-chip.si{background:var(--azul);border-color:var(--azul);color:#fff}",
      ".ent-chip.si .n{opacity:.8}",
      ".casos-rejilla{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}",
      ".caso{border:1px solid var(--azul-borde);border-radius:10px;padding:13px 14px;background:#fff;" +
        "display:flex;flex-direction:column}",
      /* los dos de referencia llevan el filo azul: son los que hay que abrir primero */
      ".caso.destacado{border-left:4px solid var(--azul)}",
      ".caso.pendiente{background:var(--azul-claro);border-style:dashed}",
      ".caso-alto{display:flex;justify-content:space-between;gap:8px;font-size:.76rem;" +
        "text-transform:uppercase;letter-spacing:.04em;color:var(--tenue,#7d8a99)}",
      ".caso-fam{font-weight:600;color:var(--azul)}",
      ".caso h3{margin:6px 0 0;font-size:1.05rem;line-height:1.25}",
      ".caso-sub{margin:1px 0 0;font-size:.9rem;color:var(--tenue,#7d8a99)}",
      ".caso-trata{margin:9px 0 0;font-size:.92rem;line-height:1.45}",
      ".caso-coste{display:flex;flex-wrap:wrap;gap:4px 14px;margin:10px 0 0;padding:8px 10px;" +
        "background:var(--azul-claro);border-radius:7px;font-size:.86rem}",
      ".caso-coste b{color:var(--azul-hondo)}",
      ".caso-causas{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 0}",
      ".caso-causa{border:1px solid var(--azul-borde);background:transparent;color:var(--tenue,#7d8a99);" +
        "border-radius:999px;padding:2px 9px;font-size:.78rem;cursor:pointer}",
      ".caso-causa.si{background:var(--azul);border-color:var(--azul);color:#fff}",
      ".caso-pie{display:flex;align-items:center;gap:10px;margin:13px 0 0;padding-top:11px;" +
        "border-top:1px solid var(--azul-borde);margin-top:auto}",
      ".caso-abrir{background:var(--azul);color:#fff;border:0;border-radius:7px;padding:7px 14px;" +
        "font-size:.9rem;cursor:pointer}",
      ".caso-abrir[disabled]{opacity:.6;cursor:default}",
      /* enviar por correo (v448): mismo tamaño que «abrir», en blanco */
      ".caso-enviar{background:#fff;color:var(--azul);border:1px solid var(--azul);border-radius:7px;" +
        "padding:6px 12px;font-size:.9rem;cursor:pointer}",
      ".caso-enviar[disabled]{opacity:.6;cursor:default}",
      ".hm-doc{display:inline-flex;gap:4px;align-items:center}",
      ".caso-pags,.caso-espera{font-size:.82rem;color:var(--tenue,#7d8a99)}",
      ".casos-como{margin:18px 0 0;border:1px solid var(--azul-borde);border-radius:10px;" +
        "padding:10px 14px;background:#fff}",
      ".casos-como summary{cursor:pointer;font-weight:600;color:var(--azul);font-size:.92rem}",
      ".casos-como ol,.casos-como ul{margin:10px 0;padding-left:20px;font-size:.9rem;line-height:1.5}",
      ".casos-como li{margin:3px 0}",
      ".casos-como pre{background:var(--azul-claro);border-radius:7px;padding:10px 12px;" +
        "overflow-x:auto;font-size:.8rem;line-height:1.45;margin:6px 0}",
      "@media(max-width:767px){",
      '  #pestanas [data-vista="entreno"].activa{border-top-color:var(--azul)}',
      '  #pestanas [data-vista="entreno"] .larga{display:none}',
      '  #pestanas [data-vista="entreno"] .corta{display:inline}',
      "}",
      /* mientras estás dentro, la sección entera se viste de azul */
      "body.en-entreno header.barra{background:var(--azul-hondo)}",
      "body.en-entreno nav.pestanas button.activa{color:var(--azul);border-bottom-color:var(--azul)}",
      "@media(max-width:767px){body.en-entreno nav.pestanas button.activa{border-top-color:var(--azul)}}",
      "#vista-entreno .tarjeta{border-top:3px solid var(--azul)}",
      "#vista-entreno h2{color:var(--azul-hondo)}",
      /* índice de bloques */
      ".ent-bloques{display:grid;grid-template-columns:1fr;gap:10px}",
      "@media(min-width:620px){.ent-bloques{grid-template-columns:1fr 1fr}}",
      ".ent-bloque{display:flex;gap:15px;align-items:center;text-align:left;width:100%;font:inherit;color:inherit;",
      "  cursor:pointer;padding:16px;border-radius:14px;border:1px solid var(--azul-borde);",
      "  background:linear-gradient(180deg,#fff 0%,#eef3f8 100%);",
      "  box-shadow:inset 0 1px 0 #fff, 0 6px 0 -2px #d7e2ee, 0 12px 20px rgba(19,50,83,.15);",
      "  transform:translateY(0);transition:transform .12s ease, box-shadow .12s ease}",
      ".ent-bloque:hover{transform:translateY(-2px);",
      "  box-shadow:inset 0 1px 0 #fff, 0 8px 0 -2px #d7e2ee, 0 16px 26px rgba(19,50,83,.2)}",
      ".ent-bloque:active{transform:translateY(4px);",
      "  box-shadow:inset 0 1px 0 #fff, 0 2px 0 -1px #d7e2ee, 0 4px 9px rgba(19,50,83,.18)}",
      ".ent-bloque:focus-visible{outline:2px solid var(--azul);outline-offset:3px}",
      ".ent-bloque img{width:60px;height:60px;flex:none;border-radius:12px;background:#fff;",
      "  box-shadow:0 1px 3px rgba(19,50,83,.18)}",
      ".ent-bloque .n{font-size:1.12rem;font-weight:700;color:var(--azul-hondo);display:block;",
      "  text-shadow:0 1px 0 rgba(255,255,255,.9)}",
      ".ent-bloque small{color:var(--gris);display:block;margin-top:3px;line-height:1.35}",
      ".ent-bloque.pendiente{cursor:default;opacity:.55;border-color:var(--borde);",
      "  background:var(--gris-claro);box-shadow:inset 0 1px 0 #fff, 0 2px 0 -1px var(--borde);transform:none}",
      "@media(prefers-reduced-motion:reduce){.ent-bloque{transition:none}.ent-bloque:hover{transform:none}}",
      ".ent-pronto{font-size:.66rem;letter-spacing:.06em;text-transform:uppercase;color:var(--gris);",
      "  border:1px solid var(--borde);border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:1px}",
      /* volver a Entrenamiento: botón grande */
      ".ent-atras{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;",
      "  margin:0 0 14px;padding:15px 16px;border:0;border-radius:14px;cursor:pointer;",
      "  font:inherit;font-size:1.02rem;font-weight:700;color:#fff;letter-spacing:.01em;",
      "  background:linear-gradient(180deg,#39699a 0%,var(--azul-hondo) 100%);",
      "  box-shadow:inset 0 1px 0 rgba(255,255,255,.28), 0 5px 0 -1px #0d2540, 0 12px 20px rgba(19,50,83,.28);",
      "  transition:transform .12s ease, box-shadow .12s ease}",
      ".ent-atras:hover{transform:translateY(-1px);",
      "  box-shadow:inset 0 1px 0 rgba(255,255,255,.28), 0 6px 0 -1px #0d2540, 0 14px 24px rgba(19,50,83,.32)}",
      ".ent-atras:active{transform:translateY(4px);",
      "  box-shadow:inset 0 1px 0 rgba(255,255,255,.2), 0 1px 0 -1px #0d2540, 0 3px 7px rgba(19,50,83,.3)}",
      ".ent-atras:focus-visible{outline:3px solid #7d9cbb;outline-offset:2px}",
      ".ent-atras svg{flex:none}",
      ".ent-atras.abajo{margin:4px 0 8px}",
      "@media(prefers-reduced-motion:reduce){.ent-atras{transition:none}.ent-atras:hover{transform:none}}",
      /* volver al día de hoy: enlace discreto */
      ".ent-volver{background:none;border:0;color:var(--azul);font:inherit;font-weight:600;",
      "  padding:4px 0;margin-bottom:8px;cursor:pointer}",
      /* la franja: semáforo y avisos, en ranuras distintas */
      ".ent-franja{display:flex;gap:8px;align-items:stretch;margin-bottom:12px}",
      /* más específico a propósito: esta media query va antes que la regla base de .ent-sem */
      "@media(max-width:520px){.ent-franja{flex-direction:column}.ent-franja .ent-sem{flex:none}}",
      /* 190 px Y NO 138  ·  24-sep-2026. El mock del 23 de septiembre lo dejó
         escrito: «la ranura de 138 px se queda corta; con el porqué dentro
         necesita unos 190, o el texto se parte raro en el móvil». Las dos cifras
         del porqué —fatiga contra forma y las dos últimas noches— sí se montaron
         en su día; la ranura se quedó sin ensanchar y el aviso se perdió de vista
         hasta que Carlos se acordó de él. */
      ".ent-sem{flex:0 0 190px;background:var(--blanco);border:1px solid var(--borde);",
      "  border-left:4px solid var(--gris);border-radius:var(--radio);padding:11px 13px;",
      "  display:flex;flex-direction:column;gap:2px}",
      ".ent-sem b{font-size:1.05rem;color:var(--tinta)}",
      ".ent-sem.apagado b{color:var(--gris)}",
      ".ent-sem.ambar{border-left-color:var(--ambar);background:var(--ambar-fondo)}",
      ".ent-sem.ambar b{color:var(--ambar)}",
      /* los otros tres estados, para cuando el semáforo se calibre (15-oct) */
      ".ent-sem.verde{border-left-color:var(--verde);background:var(--verde-claro)}",
      ".ent-sem.verde b{color:var(--verde)}",
      ".ent-sem.rojo{border-left-color:var(--rojo);background:var(--rojo-fondo)}",
      ".ent-sem.rojo b{color:var(--rojo)}",
      ".ent-sem.azulsem{border-left-color:var(--azul);background:var(--azul-claro)}",
      ".ent-sem.azulsem b{color:var(--azul)}",
      /* encendido, la ranura de 138 px se queda corta: con el porqué dentro el
         texto se parte mal. A 190 respira, y en móvil pasa a ancho completo. */
      ".ent-sem.encendido{flex:0 0 190px}",
      "@media(max-width:520px){.ent-franja .ent-sem.encendido{flex:none}}",
      /* el porqué: dos cifras, rótulo arriba y número debajo. En línea se pisaban.
         El rótulo lleva alto de dos líneas para que los números queden alineados
         («Fatiga vs forma» ocupa dos y «Dos noches» una). */
      ".sem-razon{display:flex;gap:12px;margin-top:8px;padding-top:8px;",
      "  border-top:1px solid rgba(31,42,36,.10)}",
      ".sem-razon>div{flex:1;min-width:0}",
      ".sem-razon .q{display:block;font-size:.6rem;letter-spacing:.04em;text-transform:uppercase;",
      "  color:var(--gris);font-weight:700;line-height:1.25;margin-bottom:4px;min-height:2.5em}",
      ".sem-razon .n{display:block;font-size:1.02rem;font-weight:700;color:var(--tinta);line-height:1}",
      /* TU NORMAL, debajo del balance. Sin esto el número de arriba no se puede
         leer: −15 no dice nada si no se sabe que tu normal es −13,5. */
      ".sem-razon .s{display:block;font-size:.62rem;font-weight:600;color:var(--gris);",
      "  line-height:1;margin-top:4px}",
      /* las alternativas, botones y no texto: si hay que apuntarlo a mano, no se
         apunta. Tocando uno, la sesión del día queda cambiada. */
      ".sem-ofrece{background:var(--blanco);border:1px solid var(--borde);",
      "  border-radius:var(--radio);padding:11px 13px;margin-bottom:12px}",
      ".sem-ofrece .et2{font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;",
      "  color:var(--gris);font-weight:700;display:block;margin-bottom:6px}",
      ".sem-ofrece button{display:block;width:100%;text-align:left;font:inherit;font-size:.85rem;",
      "  background:var(--blanco);border:1px solid var(--borde);border-radius:9px;",
      "  padding:8px 11px;margin-bottom:5px;color:var(--tinta);cursor:pointer}",
      ".sem-ofrece button:hover,.sem-ofrece button:focus-visible{border-color:var(--azul-borde);",
      "  box-shadow:0 1px 6px rgba(47,92,138,.10);outline:none}",
      ".sem-ofrece button.puesta{border-color:var(--verde-borde);background:var(--verde-claro)}",
      ".sem-ofrece button b{font-weight:700}",
      ".sem-ofrece button small{display:block;color:var(--gris);font-size:.76rem;margin-top:1px}",
      ".sem-ofrece .nota{font-size:.76rem;color:var(--gris);margin:4px 0 0;line-height:1.35}",
      ".sem-ofrece .deshacer{font-size:.75rem;color:var(--azul);font-weight:700;",
      "  background:none;border:0;padding:4px 0;width:auto;margin:2px 0 0;cursor:pointer}",
      ".ent-avisos{flex:1 1 200px;background:var(--blanco);border:1px solid var(--borde);",
      "  border-radius:var(--radio);padding:11px 13px;display:flex;flex-direction:column;gap:6px}",
      ".ent-franja .et{font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;",
      "  color:var(--gris);font-weight:700}",
      ".ent-franja small{font-size:.78rem;color:var(--gris);line-height:1.35;display:block}",
      ".ent-franja small.ok{color:var(--gris)}",
      ".ent-aviso b{display:block;font-size:.85rem;color:var(--tinta);margin-top:2px}",
      ".ent-aviso .niv{display:inline-block;font-size:.64rem;font-weight:700;letter-spacing:.06em;",
      "  text-transform:uppercase;border-radius:999px;padding:1px 7px;",
      "  color:var(--azul);border:1px solid var(--azul-borde);background:var(--azul-claro)}",
      ".ent-aviso.atencion .niv{color:var(--ambar);border-color:#eccf9a;background:var(--ambar-fondo)}",
      ".ent-aviso.consulta .niv{color:var(--rojo);border-color:#e3b4ab;background:var(--rojo-fondo)}",
      ".ent-aviso + .ent-aviso{border-top:1px solid var(--borde);padding-top:6px}",
      ".ent-avisos.pulsable{cursor:pointer;text-align:left;transition:border-color .15s,box-shadow .15s}",
      ".ent-avisos.pulsable:hover,.ent-avisos.pulsable:focus-visible{border-color:var(--azul-borde);",
      "  box-shadow:0 1px 6px rgba(47,92,138,.10);outline:none}",
      ".av-mas{font-size:.72rem;color:var(--azul);font-weight:700;margin-top:2px}",
      ".av-grupo{font-size:.74rem;letter-spacing:.07em;text-transform:uppercase;color:var(--gris);",
      "  font-weight:700;margin:14px 0 6px}",
      ".av-grupo.callados{margin-top:20px}",
      ".av-callados{list-style:none;padding:0;margin:6px 0 0;display:flex;flex-direction:column;gap:4px}",
      ".av-callados li{font-size:.8rem;color:var(--gris)}",
      ".av-callados b{color:var(--tinta);margin-right:5px}",
      /* el pase que ya se aplicó, arriba de El Plan */
      ".pase-aplicado{background:var(--blanco);border:1px solid var(--borde);border-left:3px solid var(--azul);",
      "  border-radius:var(--radio);padding:11px 13px;margin-bottom:12px;cursor:pointer;",
      "  display:flex;flex-direction:column;gap:3px}",
      ".pase-aplicado:hover,.pase-aplicado:focus-visible{box-shadow:0 1px 6px rgba(47,92,138,.10);outline:none}",
      ".pase-aplicado .et{font-size:.68rem;letter-spacing:.09em;text-transform:uppercase;",
      "  color:var(--gris);font-weight:700}",
      ".pase-aplicado b{font-size:.88rem;color:var(--tinta);line-height:1.35}",
      ".pase-aplicado small{font-size:.76rem;color:var(--gris);line-height:1.35}",
      ".pase-aplicado.ok{border-left-color:var(--verde,#2f6b47)}",
      ".pase-aplicado.ojo{border-left-color:var(--ambar);background:var(--ambar-fondo)}",
      ".pase-aplicado.parar{border-left-color:var(--rojo);background:var(--rojo-fondo)}",
      /* cabecera del plan */
      ".ent-cab{display:flex;gap:14px;align-items:center;flex-wrap:wrap}",
      ".ent-cab img{width:64px;height:64px;flex:none;border-radius:10px;background:#fff}",
      ".ent-cab .centro{flex:1 1 180px;min-width:0}",
      ".ent-cab h2{margin:2px 0 4px}",
      ".ent-etq{font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--azul);font-weight:700}",
      ".ent-racha{flex:none;text-align:center;background:var(--azul-claro);border:1px solid var(--azul-borde);",
      "  border-radius:var(--radio);padding:10px 16px;min-width:92px}",
      ".ent-racha b{display:block;font-size:1.7rem;line-height:1;color:var(--azul-hondo)}",
      ".ent-racha span{font-size:.72rem;color:var(--gris)}",
      /* casillas */
      ".ent-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}",
      ".ent-item{display:flex;gap:12px;align-items:flex-start;padding:11px 4px;border-bottom:1px solid var(--borde);cursor:pointer}",
      ".ent-lista li:last-child .ent-item{border-bottom:0}",
      ".ent-fuera-tit{margin:10px 0 2px;font-size:.8em;font-weight:600;opacity:.7}",
      ".ent-fuera .ent-item{padding-left:6px;border-left:3px solid #7b61c9}",
      ".ent-item input{width:24px;height:24px;flex:none;margin-top:1px;accent-color:var(--azul)}",
      ".ent-item .txt{min-width:0}",
      ".ent-item b{font-weight:600;display:block}",
      ".ent-item small{color:var(--gris);display:block;margin-top:2px;line-height:1.35}",
      ".ent-item.hecho b{text-decoration:line-through;color:var(--gris)}",
      ".ent-sello{display:inline-block;font-size:.66rem;letter-spacing:.06em;text-transform:uppercase;",
      "  color:var(--azul);border:1px solid var(--azul-borde);background:var(--azul-claro);",
      "  border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:1px}",
      ".ent-sello.tarea{color:var(--ambar);border-color:#eccf9a;background:var(--ambar-fondo)}",
      /* medidas */
      /* rejilla: columnas fijas por ancho, para que las medidas queden repartidas
         en filas parejas y no ocho arriba y una sola abajo */
      /* TRES POR FILA EN EL MÓVIL  ·  24-sep-2026 (Carlos: «haría las métricas más
         estrechas, sobra mucho en todas; lo ideal es que en móvil entren tres por
         fila»). Eran dos, y con nombres de una palabra el hueco se desperdiciaba.
         Caben tres si la casilla adelgaza: rótulo más pequeño, menos relleno en el
         campo y el hueco entre columnas a 6 px. El campo se queda en 40 px de
         alto, que sigue siendo un objetivo cómodo para el dedo. */
      ".ent-medidas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:14px}",
      "@media(min-width:620px){.ent-medidas{grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}}",
      "@media(min-width:980px){.ent-medidas{grid-template-columns:repeat(7,minmax(0,1fr));gap:10px}}",
      /* OCHO EN UNA FILA  ·  1-oct-2026. Carlos: «reducir los cuadros de datos un
         poco nos reducirá una línea de pantalla». Y es exacto: «Hoy toca medir»
         son OCHO casillas —peso, las dos tensiones, pulso, ECG, brazo, muslo y
         gemelo— y con siete columnas la octava se caía sola a una segunda fila,
         gastando una línea entera para una casilla. En pantalla ancha caben las
         ocho. */
      "@media(min-width:1140px){.ent-medidas{grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}}",
      /* 4-oct-2026: con el IMC al lado del peso, las obligatorias pueden ser
         nueve; en pantalla muy ancha caben las nueve en una fila. */
      "@media(min-width:1280px){.ent-medidas{grid-template-columns:repeat(9,minmax(0,1fr));gap:8px}}",
      /* en columna: el rótulo crece hasta igualar al vecino más alto, así las
         cajas de la fila quedan alineadas aunque el texto ocupe dos líneas */
      ".ent-medida{display:flex;flex-direction:column;min-width:0;max-width:280px;width:100%}",
      ".ent-medida input{width:100%;padding:6px 4px;border:1px solid var(--borde);border-radius:9px;" +
        "font:inherit;font-size:.9rem;text-align:center}",
      ".ent-medida input:focus{outline:2px solid var(--azul);outline-offset:1px;border-color:var(--azul)}",
      ".ent-medida.puesta input{border-color:var(--azul);background:var(--azul-claro)}",
      ".ent-medida span{display:flex;flex:1 0 auto;align-items:flex-start;gap:3px;",
      "  font-size:.68rem;color:var(--gris);margin-bottom:3px;line-height:1.2;overflow-wrap:anywhere}",
      ".ent-medida .hoy{flex:none;font-style:normal;font-size:.62rem;font-weight:700;letter-spacing:.06em;",
      "  text-transform:uppercase;color:var(--azul);border:1px solid var(--azul-borde);",
      "  background:var(--azul-claro);border-radius:999px;padding:0 6px;line-height:1.5}",
      ".ent-medida.toca input{border-color:var(--azul)}",
      /* ALINEADAS POR FILAS · 30-sep-2026. Carlos: «intenta alinear las casillas».
         El hueco que sobraba en una casilla se lo comía el título y la caja
         bajaba; con el texto de dos líneas de la tensión, las de al lado
         quedaban a otra altura. Con subgrid, título, caja y texto de debajo
         son tres filas comunes a toda la fila de casillas. */
      "@supports (grid-template-rows:subgrid){" +
        ".ent-medidas{row-gap:0}" +
        ".ent-medida{display:grid;grid-row:span 3;grid-template-rows:subgrid;row-gap:0;margin-bottom:8px}" +
        ".ent-medida span{align-self:end}" +
        ".ent-medida small{align-self:start}}",
      ".ent-medida small{display:block;margin-top:2px;font-size:.6rem;color:var(--gris);line-height:1.2}",
      /* botones de guía y su ventana */
      ".ent-mas{margin-top:10px;background:none;border:1px dashed var(--azul-borde);color:var(--azul);",
      "  border-radius:10px;padding:8px 12px;font:inherit;font-size:.83rem;font-weight:600;cursor:pointer;width:100%}",
      ".ent-mas:hover{border-style:solid}",
      /* un solo banner de ayuda: se abre si hace falta y no estorba si no */
      ".ent-ayuda{display:flex;align-items:center;gap:10px;width:100%;margin-top:14px;text-align:left;",
      "  border:1px solid var(--azul-borde);background:var(--azul-claro);color:var(--azul-hondo);",
      "  border-radius:12px;padding:11px 13px;font:inherit;cursor:pointer}",
      ".ent-ayuda:hover{border-color:var(--azul)}",
      ".ent-ayuda .i{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;",
      "  width:26px;height:26px;border-radius:50%;background:var(--azul);color:#fff;font-weight:700}",
      ".ent-ayuda .t{flex:1 1 auto;min-width:0}",
      ".ent-ayuda .t b{display:block;font-size:.92rem}",
      ".ent-ayuda .t small{display:block;color:var(--gris);font-size:.76rem;margin-top:1px}",
      ".ent-ayuda .v{flex:0 0 auto;color:var(--azul);font-size:1.15rem;line-height:1}",
      /* acordeón dentro de la ventana de ayuda */
      ".gu-i{border:1px solid var(--borde);border-radius:10px;margin-top:8px;overflow:hidden}",
      ".gu-i[open]{border-color:var(--azul-borde)}",
      ".gu-i > summary{list-style:none;cursor:pointer;padding:11px 13px;font-weight:600;font-size:.92rem;",
      "  color:var(--azul-hondo);display:flex;align-items:center;gap:8px}",
      ".gu-i > summary::-webkit-details-marker{display:none}",
      ".gu-i > summary::after{content:'+';margin-left:auto;color:var(--azul);font-weight:700}",
      ".gu-i[open] > summary{background:var(--azul-claro)}",
      ".gu-i[open] > summary::after{content:'\\2212'}",
      ".gu-c{padding:2px 13px 13px}",
      ".gu-c .pasos{margin:0;padding-left:20px;font-size:.9rem;line-height:1.45}",
      ".gu-c .pasos li{margin-bottom:5px}",
      ".ent-dibujo{display:flex;justify-content:center;padding:10px 0 4px;color:var(--azul)}",
      ".ent-fallos{margin-top:10px;padding:11px 13px;border-radius:10px;background:var(--ambar-fondo);",
      "  border:1px solid #eccf9a;font-size:.88rem;line-height:1.4}",
      ".ent-estim{margin-top:12px;padding:12px 14px;border-radius:12px;background:var(--azul-claro);",
      "  border:1px solid var(--azul-borde);color:var(--azul-hondo);font-size:.95rem}",
      ".ent-estim small{display:block;margin-top:4px;color:var(--gris);font-size:.8rem;line-height:1.35}",
      ".ent-estim + .ent-estim{margin-top:8px}",
      ".ent-subt{margin:16px 0 8px;font-size:1rem;color:var(--azul-hondo);",
      "  display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}",
      ".ent-subt.suave{color:var(--gris);font-weight:600;font-size:.92rem;margin-top:18px}",
      ".ent-subt .ent-cuenta{font-size:.72rem;font-weight:600;color:var(--gris);",
      "  border:1px solid var(--borde);border-radius:999px;padding:2px 9px}",
      /* las obligatorias del día se ven de un vistazo, aunque estén vacías */
      ".ent-medidas.obligatorias .ent-medida input{border-color:var(--azul-borde);background:#fbfdff}",
      ".ent-medidas.obligatorias .ent-medida.puesta input{background:var(--azul-claro)}",
      /* verde = llega sola; amarillo = a mano (29-sep-2026) */
      ".ent-medidas .ent-medida.llega input{border-color:#6bb77b;background:#eef8f0}",
      ".ent-medidas .ent-medida.amano input{border-color:#e2b93b;background:#fff7dc}",
      ".ent-medidas .ent-medida.llega.puesta input,.ent-medidas .ent-medida.amano.puesta input{border-width:2px;font-weight:700}",
      ".ent-origen{display:flex;flex-wrap:wrap;gap:6px 16px;margin:-2px 0 8px;font-size:.72rem;color:var(--gris)}",
      ".ent-origen span{display:inline-flex;align-items:center;gap:6px}",
      ".ent-origen u{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid}",
      ".ent-origen u.llega{background:#eef8f0;border-color:#6bb77b}",
      ".ent-origen u.amano{background:#fff7dc;border-color:#e2b93b}",
      /* importar el csv del tensiómetro */
      ".ent-tension{margin-top:14px;padding:11px 13px;border:1px dashed var(--azul-borde);",
      "  border-radius:12px;background:#fbfdff}",
      ".ent-mini-file{display:inline-block;cursor:pointer}",
      ".ent-mini-file input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}",
      ".ent-mini-file span{display:inline-block;border:1px solid var(--azul-borde);background:var(--azul-claro);",
      "  color:var(--azul-hondo);border-radius:999px;padding:7px 14px;font-size:.84rem;font-weight:600}",
      ".ent-mini-file:hover span{border-color:var(--azul)}",
      ".ent-tension small{display:block;margin-top:7px;font-size:.76rem;color:var(--gris)}",
      /* el parte de la noche */
      ".ent-parte h2{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}",
      ".ent-parte h2 .ent-cuenta{font-size:.68rem;font-weight:600;color:var(--gris);",
      "  border:1px solid var(--borde);border-radius:999px;padding:2px 9px}",
      ".ent-obs{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}",
      ".ent-dia-obs{padding:9px 0;border-bottom:1px solid var(--borde)}",
      ".ent-dia-obs:last-child{border-bottom:0}",
      ".ent-dia-obs b{display:inline-block;min-width:52px;font-size:.82rem;color:var(--azul-hondo);",
      "  text-transform:capitalize}",
      ".ent-dia-obs .ms{font-size:.82rem;color:var(--azul)}",
      ".ent-dia-obs small{display:block;margin:3px 0 0 52px;font-size:.82rem;color:var(--gris);line-height:1.4}",
      ".ent-obs-dice{margin:8px 0 0;font-size:.8rem;line-height:1.45;color:var(--gris);",
      "  border-left:3px solid var(--azul-borde);padding-left:9px}",
      ".ent-obs + .ent-obs-dice{margin-top:10px}",
      ".ent-nota{margin-top:10px}",
      ".ent-preg{margin-top:12px}",
      ".ent-preg .n{display:block;font-size:.78rem;color:var(--gris);margin-bottom:5px}",
      ".ent-preg .ops{display:flex;flex-wrap:wrap;gap:6px}",
      ".ent-ficha{border:1px solid var(--borde);background:#fff;color:var(--tinta);border-radius:999px;",
      "  padding:8px 14px;font:inherit;font-size:.86rem;cursor:pointer}",
      ".ent-ficha:hover{border-color:var(--azul)}",
      ".ent-ficha.puesta{background:var(--azul);border-color:var(--azul);color:#fff;font-weight:600}",
      ".ent-preg .pista{display:block;margin-top:6px;font-size:.76rem;color:var(--gris);line-height:1.4}",
      ".ent-nota{width:100%;border:1px solid var(--borde);border-radius:10px;padding:9px 10px;font:inherit;",
      "  font-size:.9rem;resize:vertical}",
      ".ent-nota:focus{outline:2px solid var(--azul);outline-offset:1px;border-color:var(--azul)}",
      ".ent-mini{border:1px solid var(--azul-borde);background:var(--azul-claro);color:var(--azul-hondo);",
      "  border-radius:999px;padding:3px 10px;font:inherit;font-size:.76rem;font-weight:600;cursor:pointer}",
      /* el pase de la semana */
      ".pase{border-top:3px solid var(--azul)}",
      ".pase-etq{font-size:.7rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;",
      "  color:var(--azul);border:1px solid var(--azul-borde);background:var(--azul-claro);",
      "  border-radius:999px;padding:3px 10px}",
      ".pase-ver{margin:10px 0 4px;padding:13px 15px;border-radius:12px;background:var(--azul-claro);",
      "  border:1px solid var(--azul-borde)}",
      ".pase-ver b{display:block;font-size:1.15rem;color:var(--azul-hondo)}",
      ".pase-ver small{display:block;margin-top:4px;font-size:.85rem;line-height:1.45;color:var(--tinta)}",
      ".pase-ver .prov{display:block;margin-top:6px;font-style:normal;font-size:.74rem;color:var(--gris)}",
      ".pase-subir .pase-ver{background:#eef5f0;border-color:#c3ddcd}",
      ".pase-subir .pase-ver b{color:#2f6b47}",
      ".pase-bajar .pase-ver,.pase-parar .pase-ver{background:var(--ambar-fondo);border-color:#eccf9a}",
      ".pase-bajar .pase-ver b,.pase-parar .pase-ver b{color:#8a5a12}",
      ".pase-barra{position:relative;height:10px;border-radius:999px;background:var(--borde);",
      "  overflow:hidden;margin:6px 0 10px}",
      ".pase-barra i{display:block;height:100%;border-radius:999px;background:var(--azul)}",
      ".pase-barra i.ok{background:#2f6b47}",
      ".pase-barra i.medio{background:var(--ambar)}",
      ".pase-barra i.bajo{background:#b3402f}",
      ".pase-barra .obj{position:absolute;top:-2px;bottom:-2px;left:76.9%;width:2px;background:var(--azul-hondo);opacity:.55}",
      ".pase-fallo{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;padding:8px 0;",
      "  border-bottom:1px solid var(--borde)}",
      ".pase-fallo:last-of-type{border-bottom:0}",
      ".pase-fallo b{min-width:52px;font-size:.82rem;color:var(--azul-hondo);text-transform:capitalize}",
      ".pase-fallo span{font-size:.84rem;color:var(--gris)}",
      ".pase-fallo.salud span{color:#b3402f}",
      ".pase-fallo.agenda span{color:var(--ambar)}",
      ".pase-fallo small{flex:1 1 100%;margin-left:52px;font-size:.8rem;color:var(--gris)}",
      /* la rejilla del pase: tres columnas en escritorio, una en el movil */
      ".pase-rejilla{display:grid;gap:12px 24px;grid-template-columns:1fr;margin-top:14px}",
      "@media(min-width:820px){.pase-rejilla{grid-template-columns:1fr 1fr 1fr}}",
      ".pase-bloque{min-width:0}",
      ".pase-bloque .evo-sub{margin:0 0 6px}",
      ".pase-dato{background:var(--azul-claro);border:1px solid var(--azul-borde);",
      "  border-radius:10px;padding:8px 11px;margin-bottom:7px}",
      ".pase-dato span{display:block;font-size:.68rem;text-transform:uppercase;letter-spacing:.04em;",
      "  color:var(--azul);font-weight:700}",
      ".pase-dato b{display:block;font-size:1.05rem;color:var(--azul-hondo);line-height:1.3;",
      "  font-variant-numeric:tabular-nums}",
      ".pase-dato small{display:block;font-size:.72rem;color:var(--gris);line-height:1.35}",
      /* el dato que no se puede leer —con corticoide— apagado y con el borde
         de guiones: el numero esta, pero no significa lo que parece */
      ".pase-dato.flojo{background:var(--gris-claro);border-color:#d3dbd7;border-style:dashed}",
      ".pase-dato.flojo span,.pase-dato.flojo b{color:var(--gris)}",
      ".pase-prox{margin:4px 0 0;font-size:.9rem;line-height:1.5;padding:11px 13px;border-radius:11px;",
      "  background:var(--azul-claro);border:1px solid var(--azul-borde);color:var(--azul-hondo)}",
      /* evolución: las series largas */
      /* ---- Rampa de Entreno (23-sep-2026) ---- */
      ".ramp-datos{display:flex;gap:9px;flex-wrap:wrap}",
      ".ramp-dato{flex:1 1 118px;background:var(--azul-claro);border:1px solid var(--azul-borde);",
      "  border-radius:10px;padding:8px 11px}",
      ".ramp-dato span{display:block;font-size:.68rem;text-transform:uppercase;letter-spacing:.04em;",
      "  font-weight:700;color:var(--gris)}",
      ".ramp-dato b{display:block;font-size:1.28rem;line-height:1.2;color:var(--azul-hondo);",
      "  font-variant-numeric:tabular-nums}",
      ".ramp-dato.v b{color:var(--verde)}",
      ".ramp-dato small{display:block;font-size:.72rem;color:var(--gris);line-height:1.3;margin-top:1px}",
      ".ramp-dato small em{font-style:normal;font-weight:700}",
      ".ramp-dato small em.mas{color:var(--verde)}",
      ".ramp-dato small em.menos{color:#8a6110}",
      ".ramp-rep{display:inline-block;font-size:.62rem;font-weight:700;color:#8a6110;background:var(--ambar-fondo);",
      "  border-radius:5px;padding:0 4px;margin-left:3px;vertical-align:1px}",
      ".ramp-bien{margin-top:10px;background:var(--verde-claro);border:1px solid var(--verde-borde);",
      "  border-radius:10px;padding:9px 12px;font-size:.82rem;line-height:1.5}",
      ".ramp-hb{display:inline-flex;flex-direction:column;align-items:flex-end;gap:2px}",
      ".ramp-hb small{color:var(--gris);font-size:.7rem}",
      ".ramp-hb i{position:relative;display:block;width:56px;height:5px;background:#e8edf2;border-radius:3px}",
      ".ramp-hb i u{position:absolute;left:0;top:0;bottom:0;border-radius:3px}",
      ".ramp-hb i s{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--azul-hondo)}",
      ".ramp-svg{display:block;width:100%;height:auto;overflow:visible;max-width:100%}",
      ".ramp-sub{margin:13px 0 3px;font-size:.82rem;font-weight:700;color:var(--azul-hondo)}",
      ".ramp-sub small{font-weight:400;color:var(--gris)}",
      ".ramp-aviso{margin-top:10px;background:var(--ambar-fondo);border:1px solid #efd9a8;",
      "  border-radius:10px;padding:9px 12px;font-size:.82rem;line-height:1.5}",
      ".ramp-aviso b{color:#8a6110}",
      ".ramp-aviso.mal{background:var(--rojo-fondo);border-color:#e8c3bd}",
      ".ramp-aviso.mal b{color:var(--rojo)}",
      /* la tabla puede desbordar en movil: se desliza sola en vez de apretarse */
      ".ramp-tabla{overflow-x:auto;-webkit-overflow-scrolling:touch}",
      ".ramp-tabla table{width:100%;border-collapse:collapse;font-size:.84rem;min-width:380px}",
      ".ramp-tabla th{text-align:left;font-size:.66rem;text-transform:uppercase;letter-spacing:.04em;",
      "  color:var(--gris);font-weight:700;padding:0 8px 5px 0;border-bottom:1px solid var(--borde);white-space:nowrap}",
      ".ramp-tabla td{padding:5px 8px 5px 0;border-bottom:1px solid #f1f4f6;white-space:nowrap}",
      ".ramp-tabla td.d,.ramp-tabla th.d{text-align:right;font-variant-numeric:tabular-nums}",
      ".ramp-tabla td.b{font-weight:700;color:var(--azul-hondo)}",
      ".ramp-tabla td.g{color:var(--gris)}",
      ".ramp-tabla td.t{color:var(--gris);font-size:.78rem}",
      ".ramp-tabla tr.desc{background:var(--verde-claro)}",
      ".ramp-tabla tr.desc td.b{color:var(--verde)}",
      ".ramp-tabla tr.ahora td{box-shadow:inset 0 -2px 0 var(--azul)}",
      ".ramp-tabla tr.sep td{text-align:center;color:var(--gris);font-size:.73rem;font-style:italic;",
      "  padding:7px 0;background:#fafbfc}",
      ".ramp-regla{display:flex;gap:10px;padding:9px 0;border-bottom:1px solid #f1f4f6}",
      ".ramp-regla:last-child{border-bottom:0}",
      ".ramp-regla>b{flex:none;width:22px;height:22px;border-radius:50%;background:var(--azul);",
      "  color:#fff;display:flex;align-items:center;justify-content:center;font-size:.76rem}",
      ".ramp-regla p{margin:0;font-size:.86rem;line-height:1.5}",
      ".ramp-regla p em{font-style:normal;color:var(--azul-hondo);font-weight:600}",
      ".ramp-pases{display:grid;grid-template-columns:1fr;gap:8px}",
      "@media(min-width:640px){.ramp-pases{grid-template-columns:1fr 1fr}}",
      ".ramp-pase{border:1px solid var(--borde);border-left:4px solid var(--borde);border-radius:9px;",
      "  padding:8px 11px;font-size:.83rem}",
      ".ramp-pase b{color:var(--azul-hondo)}",
      ".ramp-pase .f{color:var(--gris);font-size:.74rem;margin-left:6px}",
      ".ramp-pase .v{display:inline-block;margin-left:7px;font-weight:700;font-size:.76rem}",
      ".ramp-pase small{display:block;color:var(--gris);margin-top:3px;line-height:1.4}",
      ".ramp-pase em{display:inline-block;margin-top:4px;font-style:normal;font-size:.72rem;",
      "  font-weight:700;color:var(--gris)}",
      ".ramp-pase.subir{border-left-color:var(--verde)} .ramp-pase.subir .v{color:var(--verde)}",
      ".ramp-pase.repetir{border-left-color:var(--ambar)} .ramp-pase.repetir .v{color:var(--ambar)}",
      ".ramp-pase.bajar,.ramp-pase.parar{border-left-color:var(--rojo)}",
      ".ramp-pase.bajar .v,.ramp-pase.parar .v{color:var(--rojo)}",
      ".ramp-chat{display:inline-block;text-decoration:none;text-align:center}",
      ".evo-rangos{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}",
      /* el interruptor de las noches: mismo botón, pero suelto bajo la leyenda */
      ".evo-rangos.noches{margin:6px 0 2px}",
      /* el panel de la noche: una fila por medida, con el rótulo a la izquierda
         y todas las gráficas empezando en la misma x para que la columna valga */
      ".panel-noche{margin:0 0 4px}",
      ".m12-panel{margin:4px 0}",
      ".m12-fila{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:6px;border-top:1px solid #eef2f5}",
      ".m12-fila>b{font-size:.72rem;font-weight:600;color:#3d554a;line-height:1.15}",
      ".m12-fila>b small{display:block;font-weight:400;color:#8a9a92;font-size:.64rem}",
      ".m12-fila.confirma>b{color:#8a9a92}",
      ".m12-svg{display:block;width:100%;height:auto}",
      ".m12-fechas{display:flex;justify-content:space-between;margin:2px 0 0 102px;font-size:.68rem;color:#667a70}",
      ".ent-aviso .m12-ver{display:inline-block;margin-top:4px;font-size:.75rem;padding:3px 10px}",
      ".fila-noche{display:grid;grid-template-columns:82px 1fr;align-items:center;gap:8px;margin:0 0 2px}",
      ".fila-noche>b{font-size:.72rem;font-weight:600;color:#3d554a;text-align:right;line-height:1.15}",
      ".fila-noche>b small{display:block;font-weight:400;color:#8a9a92;font-size:.66rem}",
      ".fila-noche .graf-caja{margin:0}",
      ".fila-noche .graf-pie{display:none}",
      ".sin-noche{font-size:.7rem;color:#a4b0aa;font-style:italic;margin:6px 0;line-height:1.35}",
      ".fechas-noche{display:flex;justify-content:space-between;font-size:.72rem;color:#667a70;margin:0}",
      ".noches-vfc{font-size:.78rem}",
      ".evo-r{border:1px solid var(--borde);background:#fff;color:var(--gris);border-radius:999px;",
      "  padding:6px 13px;font:inherit;font-size:.78rem;font-weight:600;cursor:pointer}",
      ".evo-r.activo{background:var(--azul);border-color:var(--azul);color:#fff}",
      ".evo-t{border-top:3px solid var(--azul)}",
      ".evo-cab{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}",
      ".evo-cab h2{flex:1 1 auto;margin:0}",
      ".evo-v{font-size:1.25rem;font-weight:700;color:var(--azul-hondo)}",
      ".evo-u{font-size:.72rem;color:var(--gris)}",
      ".evo-pie{margin:2px 0 10px}",
      /* sin tope de ancho: la grafica ocupa la caja entera y el lienzo se
         calcula para esa medida, asi que la letra sale igual en todas */
      ".evo-svg{display:block;width:100%;height:auto;overflow:visible}",
      /* el mando de periodo de cada tarjeta: va en la misma linea que su
         titulo y en formato corto, para no robar altura */
      ".rangos-graf{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:0 0 9px}",
      ".rangos-graf .evo-r{padding:3px 9px;font-size:.7rem}",
      ".evo-f{border:1px solid var(--borde);background:#fff;color:var(--azul-hondo);",
      "  border-radius:999px;width:24px;height:24px;padding:0;display:inline-flex;",
      "  align-items:center;justify-content:center;font:inherit;font-size:.9rem;",
      "  font-weight:700;line-height:1;cursor:pointer}",
      ".evo-f:disabled{opacity:.28;cursor:default}",
      ".evo-f:not(:disabled):hover{border-color:var(--azul);color:var(--azul)}",
      ".evo-tramo{margin:0 0 8px;font-size:.76rem;color:var(--gris)}",
      ".evo-tramo b{color:var(--azul-hondo)}",
      ".evo-hoy{border:0;background:none;padding:0 0 0 4px;font:inherit;font-size:.76rem;",
      "  color:var(--azul);text-decoration:underline;cursor:pointer}",
      ".evo-sub{margin:16px 0 6px;font-size:.86rem;font-weight:700;color:var(--azul-hondo)}",
      ".evo-ley{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;font-size:.72rem;color:var(--gris)}",
      ".evo-ley span{display:inline-flex;align-items:center;gap:5px}",
      ".evo-ley i{width:12px;height:3px;border-radius:2px;display:inline-block}",
      /* CUADRADOS PARA LAS TIRAS (Carlos, 8-nov-2026: «deberia ser un cuadrado
         como el del semaforo y el sueno»). La rayita de 12x3 es la muestra de
         una LINEA; la tira son cuadrados, y la leyenda tiene que enseñar la
         misma forma que hay en el dibujo o no se reconoce. */
      ".evo-ley.cuadros i{width:11px;height:11px;border-radius:2.5px}",
      ".evo-nota{margin:10px 0 0;font-size:.82rem;line-height:1.45;color:var(--tinta)}",
      ".evo-vacio{border:1px dashed var(--azul-borde);background:var(--azul-claro);border-radius:11px;",
      "  padding:16px 14px;text-align:center}",
      ".evo-vacio b{display:block;font-size:.88rem;color:var(--azul-hondo)}",
      ".evo-vacio small{display:block;margin-top:5px;font-size:.78rem;color:var(--gris)}",
      ".ent-refresco{float:right;border:1px solid var(--azul-borde);background:var(--azul-claro);",
      "  color:var(--azul-hondo);border-radius:999px;padding:4px 11px;font:inherit;font-size:.72rem;",
      "  font-weight:600;cursor:pointer}",
      ".ent-refresco:hover{border-color:var(--azul)}",
      /* guías de sesión */
      ".ent-soltar{border:0;background:none;padding:0 0 0 4px;font:inherit;font-size:.78rem;",
      "  color:var(--azul);text-decoration:underline;cursor:pointer}",
      ".ent-soltar:hover{color:var(--azul-hondo)}",
      ".ent-comose{margin-left:8px;border:1px solid var(--azul-borde);background:var(--azul-claro);",
      "  color:var(--azul-hondo);border-radius:999px;padding:2px 9px;font:inherit;font-size:.68rem;",
      "  font-weight:700;letter-spacing:.02em;cursor:pointer;vertical-align:1px}",
      ".ent-comose:hover{border-color:var(--azul)}",
      ".ses-reglas{margin-top:10px;padding:11px 13px;border-radius:11px;background:var(--azul-claro);",
      "  border:1px solid var(--azul-borde)}",
      ".ses-reglas b{display:block;font-size:.85rem;color:var(--azul-hondo);margin-bottom:4px}",
      /* la rutina dentro de la emergente: sin tarjeta, que la emergente ya lo es */
      ".mod-bloque{margin-bottom:12px}",
      /* la ficha de la salida, bajo el tablero */
      ".salida-ficha{display:flex;gap:12px;align-items:center;margin-top:10px;padding:10px 12px;" +
        "border:1px solid var(--azul-borde);border-radius:12px;background:var(--azul-claro)}",
      ".salida-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
      ".salida-txt .et{font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:#6b7c8d}",
      ".salida-txt b{font-size:.98rem}",
      ".salida-ficha .btn{flex:0 0 auto}",
      ".salida-ficha.pasada{border-color:var(--ambar);background:var(--ambar-fondo)}",
      ".salida-pasa{font-size:.78rem;color:#8a5a12;font-weight:600}",
      /* el balance de la semana, justo antes de la salida (3-oct-2026) */
      ".bal-sem{margin-top:10px;padding:10px 12px;border:1px solid var(--borde);border-radius:12px;background:#fafbfc}",
      ".bal-sem .et{display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:#6b7c8d;margin-bottom:4px}",
      ".bal-sem .et small{text-transform:none;letter-spacing:0;font-weight:400}",
      ".bal-sem .fila{display:flex;gap:10px;padding:4px 0;border-top:1px solid #eef1f4;font-size:.88rem;line-height:1.4}",
      ".bal-sem .fila:first-of-type{border-top:0}",
      ".bal-sem .fila > span:first-child{flex:0 0 118px;color:#6b7c8d}",
      ".bal-sem .fila > span:last-child{flex:1;min-width:0}",
      ".bal-sem .falta{font-size:.82rem;color:#8a5a12;font-weight:600;margin:2px 0 4px}",
      ".bal-sem .v{color:#1f7a4d;font-weight:700}.bal-sem .a{color:#9a6400;font-weight:700}.bal-sem .r{color:#b0413e;font-weight:700}",
      "@media(max-width:420px){.bal-sem .fila{flex-direction:column;gap:0}.bal-sem .fila > span:first-child{flex:none}}",
      /* v364: semáforo, reparto de nutrientes y pérdida teórica */
      ".bal-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}",
      ".bal-semaf{display:flex;align-items:center;gap:8px;flex:0 0 auto}",
      ".bal-luces{display:flex;flex-direction:column;gap:3px;padding:4px;background:#2b3138;border-radius:8px}",
      ".bal-luces i{display:block;width:12px;height:12px;border-radius:50%;background:#4a525b}",
      ".bal-luces i.on.lr{background:#e0524e;box-shadow:0 0 6px #e0524e}.bal-luces i.on.la{background:#f0a92a;box-shadow:0 0 6px #f0a92a}.bal-luces i.on.lv{background:#2fae6a;box-shadow:0 0 6px #2fae6a}",
      ".bal-semaf b{font-size:.92rem;line-height:1.15}.bal-semaf small{display:block;font-size:.72rem;color:#6b7c8d;font-weight:400}",
      ".bal-sem .sec{border-top:1px solid #eef1f4;padding:7px 0 5px}",
      ".bal-sem .sec:first-of-type{border-top:0}",
      ".bal-sem .tit{font-size:.78rem;color:#6b7c8d;margin-bottom:3px}",
      ".bal-sem .big{font-size:1.05rem;font-weight:700}",
      ".bal-barra{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:5px 0 3px;background:#eef1f4}",
      ".bal-barra i{display:block;height:100%}.bal-barra .bp{background:#4a7fc1}.bal-barra .bg{background:#e0a03a}.bal-barra .bh{background:#8fbf6a}",
      ".bal-macros{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:4px}",
      ".bal-macros div{font-size:.8rem;line-height:1.35;border-left:3px solid #ccd3da;padding-left:6px}",
      ".bal-macros div.p{border-color:#4a7fc1}.bal-macros div.g{border-color:#e0a03a}.bal-macros div.h{border-color:#8fbf6a}",
      ".bal-macros b{display:block;font-size:.9rem}",
      ".bal-veredicto{font-size:.84rem;margin-top:5px}",
      ".bal-prog{height:8px;border-radius:4px;background:#eef1f4;overflow:hidden;margin:5px 0 2px;position:relative}",
      ".bal-prog i{display:block;height:100%;border-radius:4px}.bal-prog i.v{background:#2fae6a}.bal-prog i.a{background:#f0a92a}.bal-prog i.r{background:#e0524e}",
      ".bal-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
      ".bal-dos > div{background:#fff;border:1px solid #eef1f4;border-radius:8px;padding:6px 8px}",
      ".bal-nada{font-size:.88rem;color:#6b7c8d;font-style:italic}",
      "@media(max-width:420px){.bal-macros{grid-template-columns:1fr}.bal-dos{grid-template-columns:1fr}}",
      /* la emergente */
      ".sal-modos{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}",
      "@media (min-width:520px){.sal-modos{grid-template-columns:1fr 1fr}}",
      ".sal-modo{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;" +
        "padding:9px 11px;border:1px solid var(--azul-borde);border-radius:10px;background:var(--blanco);" +
        "font:inherit;color:inherit;cursor:pointer}",
      ".sal-modo span{font-size:.78rem;color:#6b7c8d}",
      ".sal-modo.elegido{border-color:var(--azul);background:var(--azul-claro);box-shadow:inset 0 0 0 1px var(--azul)}",
      ".sal-et{margin:12px 0 4px;font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:#6b7c8d}",
      ".sal-horas{display:flex;flex-wrap:wrap;gap:6px}",
      ".sal-hora{padding:7px 12px;border:1px solid var(--azul-borde);border-radius:999px;background:var(--blanco);" +
        "font:inherit;color:inherit;cursor:pointer}",
      ".sal-hora.elegido{border-color:var(--azul);background:var(--azul);color:#fff}",
      /* días no hábiles, ámbar y avisos de reparto */
      ".ent-dia.nohabil{background:repeating-linear-gradient(135deg,#f4f6f8,#f4f6f8 6px,#eceff3 6px,#eceff3 12px);" +
        "border-color:#d7dde4;color:#8b97a4}",
      ".ent-dia.nohabil .q{font-style:italic}",
      ".ent-dia.ambar{background:var(--ambar-fondo);border-color:var(--ambar)}",
      ".resc{display:flex;flex-direction:column;gap:3px;margin-top:10px;padding:10px 12px;border-radius:12px;border:1px solid}",
      ".resc .et{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;font-weight:700}",
      ".resc.ambar{background:var(--ambar-fondo);border-color:var(--ambar)}",
      ".resc.ambar .et{color:#8a5a12}",
      ".resc.rojo{background:var(--rojo-fondo);border-color:var(--rojo)}",
      ".resc.rojo .et{color:var(--rojo)}",
      ".resc .btn{align-self:flex-start;margin-top:6px}",
      ".av-reparto{margin-top:10px;display:flex;flex-direction:column;gap:6px}",
      ".av-linea{padding:8px 11px;border-radius:10px;background:var(--azul-claro);" +
        "border:1px solid var(--azul-borde);font-size:.82rem}",
      ".av-linea b{display:block;color:var(--azul-hondo)}",
      ".av-linea span{color:#6b7c8d}",
      ".prev-graf{margin:8px 0 4px}",
      ".prev-graf .gses{display:block;width:100%;height:132px;background:#fbfcfd;border:1px solid #e3e7ea;border-radius:6px}",
      ".dia-bl.quitado{text-decoration:line-through;opacity:.55}",
      ".ent-dia{position:relative}",
      /* la agenda: letra pequeña, alineada a la izquierda, debajo de los bloques */
      ".ent-dia .agenda{width:100%;display:flex;flex-direction:column;gap:2px;margin-top:3px;text-align:left}",
      ".ent-dia .agenda span{font-size:.62rem;line-height:1.2;color:#4f6274;overflow-wrap:anywhere}",
      ".ent-dia .agenda b{font-weight:700;color:var(--azul-hondo)}",
      ".ent-dia .agenda .cumple{font-weight:700;color:#7a5a12}",
      /* LA MOVILIDAD, CON LA MISMA PINTA QUE UN BLOQUE  ·  5-oct-2026.
         Carlos: «no podría parecerse más a los bloques de ejercicio, con
         recuadro que cambia a color verde al hacerse». Misma caja, mismo
         tamaño y mismo redondeo que `.dia-bl`, pero en gris: así se ve que es
         de la misma familia y a la vez que no es uno de los bloques del plan
         (no se arrastra ni se mueve de día). Al marcarla se llena de verde,
         que es lo que hace legible la racha en los siete días.
         Verde PLENO y no el claro: el claro ya es el color del bloque `largo`,
         y una movilidad hecha parecería una salida larga. */
      ".ent-dia .dia-mov{display:block;width:100%;margin-top:3px;padding:3px 4px;" +
        "font-size:.66rem;font-weight:650;line-height:1.2;text-align:center;" +
        "border:1px solid var(--borde);background:var(--gris-claro);color:var(--gris);" +
        "border-radius:7px;overflow-wrap:anywhere}",
      ".ent-dia .dia-mov.hecha{background:var(--verde);border-color:var(--verde);color:#fff}",
      /* EL PIE SIEMPRE ABAJO DEL TODO, el punto pegado a la izquierda y la carga a
         la derecha. Antes iba justo debajo del último bloque, así que en una fila
         con días de distinto número de bloques los puntos quedaban a alturas
         distintas y no se podían comparar de un vistazo. (Carlos, 24-sep-2026.) */
      ".ent-dia .pie{display:flex;align-items:flex-end;justify-content:space-between;" +
        "width:100%;gap:4px;margin-top:auto;padding-top:6px}",
      ".ent-dia .dc{display:flex;flex-direction:column;align-items:flex-end;line-height:1;gap:1px}",
      ".ent-dia .dc b{font-size:.72rem;font-weight:800;color:var(--azul-hondo)}",
      ".ent-dia .dc i{font-size:.52rem;font-style:normal;font-weight:700;letter-spacing:.06em;" +
        "text-transform:uppercase;color:var(--gris)}",
      ".ent-dia.ok .dc b{color:var(--verde)}",
      /* «fuerza» en vez de un cero: mismo sitio, mismo tamaño que el rótulo de
         carga, y en el morado de los bloques de fuerza para que se reconozca de
         un vistazo como lo que es. */
      ".ent-dia .dc.solo-fuerza i{font-size:.58rem;color:var(--morado,#6b4fa0)}",
      ".sem-carga{display:block;font-size:.68rem;font-weight:700;color:var(--gris);" +
        "text-transform:uppercase;letter-spacing:.05em;margin-top:2px}",
      /* LA × DE NO DISP, más grande y más roja  ·  24-sep-2026 (Carlos).
         Apagada, rojo claro y a media tinta: se ve que está pero no compite con
         los bloques. Puesta, rojo oscuro, a tamaño completo y en negrita: ese día
         hay que verlo desde el otro lado de la habitación. */
      ".ent-dia .cab{display:flex;align-items:flex-start;justify-content:space-between;" +
        "width:100%;gap:4px}",
      ".ent-dia .fecha{display:flex;flex-direction:column;align-items:flex-start;line-height:1.1}",
      ".dia-nd{display:flex;flex-direction:column;align-items:flex-end;" +
        "line-height:1;gap:0;padding:0;border:0;background:transparent;cursor:pointer}",
      ".dia-nd b{font-size:17px;color:#e07a6e;font-weight:800}",
      ".dia-nd span{font-size:8px;letter-spacing:.03em;color:#e07a6e;text-transform:uppercase;font-weight:800}",
      ".dia-nd:hover b,.dia-nd:hover span{color:#c0392b}",
      ".dia-nd.puesto b{font-size:20px;color:#a5271a;font-weight:900}",
      ".dia-nd.puesto span{font-size:9px;color:#a5271a;font-weight:900;letter-spacing:.04em}",
      ".nohab-caja{margin:10px 0;padding:10px 12px;border:1px dashed var(--azul-borde);border-radius:12px}",
      ".nohab-caja summary{cursor:pointer;font-size:.86rem;color:var(--azul-hondo);font-weight:600}",
      ".nohab-caja.puesto{display:block;border-style:solid;background:#f4f6f8}",
      ".nohab-caja.puesto b{display:block}",
      ".nohab-caja .nota-peque{display:block;margin:4px 0 0}",
      ".nohab-bot{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}",
      ".sal-cuenta{margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--azul-claro);font-size:.95rem}",
      ".mod-bloque:last-of-type{margin-bottom:0}",
      ".aviso.en-modal{margin-top:12px}",
      ".ses-reglas ul{margin:0;padding-left:18px;font-size:.86rem;line-height:1.5}",
      ".ses-bloque{margin-top:14px}",
      ".ses-bloque h3{display:flex;align-items:baseline;gap:8px;margin:0 0 5px;font-size:.95rem;",
      "  color:var(--azul-hondo)}",
      ".ses-bloque h3 .min{font-size:.7rem;font-weight:600;color:var(--gris);border:1px solid var(--borde);",
      "  border-radius:999px;padding:1px 8px}",
      ".ses-bloque ol{margin:0;padding-left:20px;font-size:.88rem;line-height:1.5}",
      ".ses-bloque li{margin-bottom:4px}",
      /* tendencia: chispa y punto de color */
      ".chispa{display:inline-flex;align-items:center;line-height:0}",
      ".chispa.vacia{width:74px;height:20px;border-bottom:1px dashed var(--borde)}",
      ".tend-punto{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;",
      "  flex:none;vertical-align:1px}",
      "button.ent-fila{display:flex;align-items:center;gap:8px}",
      "button.ent-fila .ch{flex:none;display:none}",
      "@media(min-width:420px){button.ent-fila .ch{display:inline-flex}}",
      ".ent-estim.con-tend{border-left:3px solid var(--azul-borde)}",
      ".ent-estim.t-bien{border-left-color:#2f6b47}",
      ".ent-estim.t-mal{border-left-color:#b3402f}",
      ".ent-estim.t-plano{border-left-color:#8aa0b5}",
      ".ent-estim.t-nada{border-left-color:#c7cfcb}",
      ".ent-estim.t-exceso{border-left-color:#5b3a7e}",
      ".ent-estim.t-exceso .est-tend{color:#5b3a7e}",
      /* Mi estado: el mismo rectángulo, con el valor grande y la barra */
      ".est-tarj{display:block;width:100%;text-align:left;font:inherit}",
      "button.est-tarj{cursor:pointer;-webkit-appearance:none}",
      "button.est-tarj:hover,button.est-tarj:focus-visible{background:#e2ebf4;outline:none}",
      ".est-tarj .est-cab{align-items:flex-start;gap:9px}",
      ".est-tarj .est-txt{flex:1 1 auto;min-width:0}",
      ".est-tarj .est-txt b{display:block;line-height:1.25}",
      ".est-tarj .est-txt small{display:block;margin-top:3px;color:var(--gris);",
      "  font-size:.78rem;line-height:1.3}",
      ".est-tarj .chispa{margin-top:3px}",
      ".est-tarj .est-val{flex:none;font-size:1.2rem;font-weight:700;line-height:1.15;",
      "  color:var(--azul-hondo);font-variant-numeric:tabular-nums;text-align:right}",
      ".est-tarj .est-val .est-fecha{display:block;margin-top:2px;font-size:.68rem;font-weight:600;",
      "  color:var(--gris);white-space:nowrap}",
      ".est-barra{margin-top:9px;height:6px;border-radius:999px;background:#dfe7ee;",
      "  position:relative;overflow:visible}",
      ".est-barra i{position:absolute;top:0;bottom:0;left:0;border-radius:999px}",
      ".est-barra .marca{position:absolute;top:-3px;bottom:-3px;width:2px;",
      "  background:var(--azul-hondo);opacity:.55;border-radius:1px}",
      ".est-pie{display:flex;justify-content:space-between;gap:8px;margin-top:4px;",
      "  font-size:.68rem;color:var(--gris)}",
      ".est-pie span:nth-child(2){flex:1 1 auto;text-align:center}",
      "@media(max-width:400px){.est-tarj .est-val{font-size:1.05rem}}",
      ".est-cab{display:flex;align-items:center;gap:10px;justify-content:space-between}",
      ".est-cab b{flex:1 1 auto;min-width:0}",
      ".est-tend{display:block;margin-top:6px;font-style:normal;font-size:.72rem;font-weight:700;",
      "  letter-spacing:.03em;text-transform:uppercase;color:var(--gris)}",
      ".ent-estim.t-bien .est-tend{color:#2f6b47}",
      ".ent-estim.t-mal .est-tend{color:#b3402f}",
      /* la ventanita de las gráficas */
      ".graf-caja{position:relative}",
      ".graf-tip{position:absolute;display:none;pointer-events:none;background:var(--azul-hondo);",
      "  color:#fff;border-radius:8px;padding:5px 9px;font-size:.74rem;line-height:1.25;white-space:nowrap;",
      "  box-shadow:0 2px 8px rgba(19,50,83,.25);z-index:3}",
      ".graf-tip b{display:block;font-size:.84rem}",
      ".graf-tip span{opacity:.75}",
      ".graf-guia{position:absolute;display:none;top:0;bottom:16px;width:1px;background:var(--azul);",
      "  opacity:.35;pointer-events:none;z-index:2}",
      ".graf-pie{margin:6px 0 0;font-size:.76rem;line-height:1.45;color:var(--gris)}",
      /* el histórico emergente */
      ".ent-ver{margin-left:2px;border:0;background:none;color:var(--azul);cursor:pointer;padding:0 1px;",
      "  line-height:0;vertical-align:-1px;opacity:.75}",
      ".ent-ver:hover{opacity:1}",
      "button.ent-fila{width:100%;text-align:left;background:none;font:inherit;cursor:pointer}",
      "button.ent-fila:hover{background:var(--azul-claro)}",
      "button.ent-fila .n{display:flex;align-items:center;gap:4px;color:var(--azul-hondo)}",
      ".hist-graf{margin:10px 0 6px}",
      ".hist-filas{border-top:1px solid var(--borde);padding-top:4px}",
      ".hist-n{font-size:.72rem;color:var(--gris);padding:8px 0 0}",
      ".hist-pie{margin:12px 0 0;font-size:.85rem;line-height:1.45;color:var(--gris)}",
      /* filas de Mi estado */
      ".ent-fila{display:flex;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px solid var(--borde)}",
      ".ent-fila:last-of-type{border-bottom:0}",
      ".ent-fila .n{flex:1 1 auto;font-size:.86rem;min-width:0}",
      ".ent-fila .v{flex:none;font-size:.95rem;font-weight:700;color:var(--azul-hondo);font-variant-numeric:tabular-nums}",
      ".ent-fila .c{flex:none;width:118px;text-align:right;font-size:.7rem;color:var(--gris)}",
      ".ent-fila.apagada{background:var(--gris-claro)}",
      ".ent-fila.apagada .n,.ent-fila.apagada .v{color:var(--gris)}",
      "@media(max-width:420px){.ent-fila .c{width:96px}}",
      /* semana */
      ".ent-navsem{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}",
      ".ent-navsem h2{margin:0;flex:1;text-align:center}",
      ".ent-navsem .btn{flex:none}",
      ".ent-navsem .btn.icono{min-width:56px;height:52px;padding:0 12px;font-size:34px;font-weight:700;line-height:1;border-radius:12px}",
      ".ent-navizq,.ent-navder{display:flex;gap:6px;flex:0 0 auto}",
      ".ent-navder{min-width:118px;justify-content:flex-end}",
      ".ent-navsem .btn.hoy{height:52px;padding:0 14px;font-size:.95rem;font-weight:700;border-radius:12px;border-color:var(--azul,#2c5d8f);color:var(--azul,#2c5d8f)}",
      ".ent-navsem .btn.hoy.en-hoy{opacity:.45}",
      "@media(max-width:520px){.ent-navder{min-width:0}.ent-navsem .btn.hoy{padding:0 10px}}",
      ".ent-semana{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}",
      ".ent-dia{background:var(--gris-claro);border:1px solid var(--borde);border-radius:10px;padding:7px 4px;",
      "  text-align:center;min-height:86px;display:flex;flex-direction:column;gap:3px;align-items:center;cursor:pointer}",
      ".ent-dia:hover{border-color:var(--azul-borde)}",
      ".ent-dia:focus-visible{outline:2px solid var(--azul);outline-offset:2px}",
      /* verde cumplido · rojo sin cumplir · ámbar lo que cae fuera del plan ·
         azul lo vigente y lo pendiente */
      ".ent-dia.ok{background:#eef5f0;border-color:#bcd6c6}",
      ".ent-dia.fallo{background:var(--rojo-fondo);border-color:#e3b4ab}",
      ".ent-dia.fuera{background:var(--ambar-fondo);border-color:#eccf9a}",
      ".ent-dia.pend{background:var(--azul-claro);border-color:var(--azul-borde)}",
      ".ent-dia.hoy{border-color:var(--azul);background:var(--azul-claro);box-shadow:inset 0 -3px 0 var(--azul)}",
      ".ent-dia.sel{border-color:var(--azul);border-width:2px;background:var(--azul-claro)}",
      /* LA LETRA Y EL NÚMERO, MÁS GRANDES Y LOS DOS EN NEGRITA (23-sep-2026,
         Carlos). El número iba en gris y dos tallas por debajo de la letra,
         y es justo el dato que se busca al mirar la tira. */
      ".ent-dia .d{font-weight:700;font-size:.95rem;color:var(--azul-hondo);line-height:1.1}",
      ".ent-dia .f{font-size:.86rem;font-weight:700;color:var(--azul-hondo);line-height:1.1}",
      ".ent-dia .q{font-size:.64rem;color:var(--gris);line-height:1.25;overflow-wrap:anywhere}",
      /* ---- EL TABLERO DE BLOQUES (24-sep-2026) ----
         La casilla del dia deja de enumerar las sesiones en texto y pasa a
         llevar los bloques, que se pueden coger y soltar en otro dia. */
      ".ent-dia .q.bloques{width:100%;font-size:inherit}",
      ".dia-bl{display:block;width:100%;margin-top:3px;padding:3px 4px;font:inherit;",
      "  font-size:.66rem;font-weight:650;line-height:1.2;text-align:center;cursor:pointer;",
      "  border:1px solid var(--azul-borde);background:var(--azul-claro);color:var(--azul-hondo);",
      "  border-radius:7px}",
      ".dia-bl:first-child{margin-top:1px}",
      ".dia-bl:hover{border-color:var(--azul)}",
      ".dia-bl.largo{background:var(--verde-claro);border-color:var(--verde-borde);color:var(--verde)}",
      ".dia-bl.fuerza{background:#f3eefb;border-color:#ddcdf3;color:#5a2b8f}",
      /* HECHO  ·  5-oct-2026. Carlos: «los bloques de ejercicio podrían
         marcarse como hechos como la movilidad, cuando se encuentre la
         actividad del reloj o se marque manual si no apareció». El dato ya
         existía (`sesionHecha` ya mira las dos cosas) y solo faltaba verlo en
         la tira. Va DESPUES de `.largo` y `.fuerza`: misma especificidad, así
         que manda el orden y el verde tapa al color de tipo. El nombre del
         bloque sigue diciendo qué era. */
      ".dia-bl.hecho{background:var(--verde);border-color:var(--verde);color:#fff}",
      ".dia-bl.hecho:hover{border-color:var(--verde)}",
      ".dia-bl.elegido{outline:2px solid var(--azul);outline-offset:1px}",
      ".dia-bl.llevando{opacity:.4}",
      ".dia-bl{-webkit-user-drag:element}",
      ".ent-dia.encima{border-color:var(--azul);border-width:2px;background:var(--azul-claro);",
      "  box-shadow:0 0 0 3px rgba(47,92,138,.14)}",
      ".bl-bandeja.encima{border-color:var(--azul);border-style:solid;background:var(--azul-claro)}",
      ".bl-bandeja{border:1px dashed var(--azul-borde);background:#fafcfe;border-radius:11px;",
      "  padding:9px 11px;margin:10px 0}",
      ".bl-bandeja.vacia{opacity:.75}",
      ".bl-pista{font-size:.74rem;color:var(--gris);font-style:italic}",
      ".arrastrando-bloque .bl-bandeja{opacity:1;border-style:solid;border-color:var(--azul);",
      "  background:var(--azul-claro);box-shadow:0 0 0 3px rgba(47,92,138,.12)}",
      ".arrastrando-bloque .bl-pista{color:var(--azul);font-style:normal;font-weight:600}",
      ".bl-bandeja .et{display:block;font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;",
      "  color:var(--gris);font-weight:700;margin-bottom:6px}",
      /* La ficha de una salida dentro de la emergente: que haga su scroll
         propio y no empuje la ventana fuera de la pantalla. (1-oct-2026.) */
      ".ficha-act-hueco{max-height:72vh;overflow:auto;-webkit-overflow-scrolling:touch}",
      ".ficha-act-hueco .khb-archivo{margin:0}",
      ".bl-chips{display:flex;gap:6px;flex-wrap:wrap}",
      ".bl-chips .dia-bl{display:inline-block;width:auto;margin-top:0;font-size:.72rem;padding:4px 10px}",
      ".bl-moviendo{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0;",
      "  padding:9px 12px;border-radius:10px;background:var(--azul-claro);",
      "  border:1px solid var(--azul-borde);font-size:.84rem;color:var(--azul-hondo)}",
      ".bl-quitar,.bl-cancela{border:1px solid var(--azul-borde);background:var(--blanco);",
      "  border-radius:999px;padding:3px 11px;font:inherit;font-size:.74rem;font-weight:600;",
      "  color:var(--azul-hondo);cursor:pointer}",
      ".bl-quitar:hover,.bl-cancela:hover{border-color:var(--azul)}",
      /* EL PUNTO, CON ARO BLANCO Y UN VERDE MÁS VIVO (23-sep-2026, Carlos:
         «no distingo el verde oscuro de un azul oscuro»). Y no era su vista:
         el verde de antes, #2f6b47, contra el azul del día de hoy, #2f5c8a,
         da un contraste de 1,10 — o sea, la misma luminosidad y sólo el tono
         para separarlos. Por debajo de 3 no los distingue nadie con poca luz.
         #34a853 sube esa separación a 2,28 sin perder contra los fondos.
         El aro blanco hace más que el cambio de color: despega el punto de
         cualquier fondo, sea del color que sea. */
      ".ent-dia .p{width:11px;height:11px;border-radius:50%;background:var(--borde);" +
        "margin-top:auto;flex:none;box-shadow:0 0 0 1.5px #fff}",
      ".ent-dia.ok .p{background:#34a853}",
      ".ent-dia.fallo .p{background:#d0492f}",
      ".ent-dia.fuera .p{background:#e0a93c}",
      ".ent-dia.pend .p{background:var(--azul-borde)}",
      ".ent-dia.hoy.ok .p{background:#34a853}",       /* hoy sigue azul, pero el punto ya dice que está hecho */
      ".ent-dia.fuera .q,.ent-dia.fuera .f{color:#8a7448}",
      ".ent-talla{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}",
      ".ent-talla select{padding:7px 9px;border:1px solid var(--borde);border-radius:10px;font:inherit}",
      "@media(max-width:520px){.ent-semana{grid-template-columns:repeat(4,1fr)}.ent-cab img{width:52px;height:52px}}",
      ".ent-semlinea{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between;" +
        "font-size:.82rem;color:var(--gris);margin:-4px 0 10px;padding:6px 10px;background:var(--azul-claro);" +
        "border:1px solid var(--azul-borde);border-radius:10px}",
      ".ent-semlinea .info{flex:1 1 260px;min-width:0;line-height:1.35}",
      ".ent-semlinea .info b{color:var(--azul-hondo)}",
      ".ent-semlinea .ctrl{display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap;flex:0 1 auto;max-width:100%}",
      ".ent-semlinea label{display:flex;align-items:center;gap:6px;white-space:nowrap;margin:0}",
      ".ent-semlinea select{width:auto;max-width:100%;padding:3px 6px;border:1px solid var(--borde);border-radius:8px;font:inherit;font-size:.8rem;margin:0}",
      ".ent-semlinea .racha-mini b{color:var(--azul-hondo)}",
      "@media(max-width:520px){.ent-franja .ent-avisos{flex:none}}",
      /* ---- el aviso de la revisión de Garmin (v271) ---- */
      ".aviso-garmin{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#fdf3dc;border:1px solid #efd08a;color:#5c4200;font-size:.88rem;line-height:1.4}",
      ".aviso-garmin span{display:block;margin-top:3px}.aviso-garmin small{display:block;margin-top:5px;color:#7a6330}",
      ".manana,.revision-claude{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#fff;border:1px solid #d8e2ec;font-size:.9rem;line-height:1.4}",
      ".manana{border-left:4px solid #e0a82e}.manana.completa{border-left-color:#3f9a5b}.revision-claude{border-left:4px solid #3b6ea5}",
      ".manana-cab{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}.manana-cab span{font-size:.78rem;color:#6b7785}",
      ".manana.completa .manana-cab span{color:#2f7a47;font-weight:600}",
      ".manana ul{list-style:none;margin:0;padding:0}.manana li{padding:3px 0;display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}",
      ".manana li small{color:#6b7785}.manana .marca{width:1.1em;text-align:center;font-weight:700}",
      ".manana li.ok .marca{color:#2f7a47}.manana li.no .marca{color:#b8871d}.manana li.no b{color:#7a5a10}",
      ".manana-pie{margin:6px 0 0;font-size:.75rem;color:#8a95a1}",
      ".manana.futura{border-left-color:#9fb3c8;background:#fafcfe}.manana.futura li .marca{color:#9fb3c8}.manana.futura li b{color:#3d4b5a;font-weight:600}",
      ".manana.futura.al-final{margin-top:12px}",
      /* ---- recordatorios del día (v549) ---- */
      ".recordatorios ul{list-style:none;margin:0 0 8px;padding:0}",
      ".recordatorios li{display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-bottom:1px solid #eef2f6}",
      ".recordatorios li>span{flex:1;min-width:0}.recordatorios li b{font-weight:600}.recordatorios li small{display:block;color:#6b7785;font-size:.78rem}",
      ".recordatorios li.rec-cong b{color:#1f4a78}",
      ".rec-tick{flex:0 0 22px;width:22px;height:22px;border:1.5px solid #9fb3c8;border-radius:6px;background:#fff;color:#2f7a47;font-weight:700;line-height:1;padding:0;cursor:pointer}",
      ".recordatorios li.hecho b,.recordatorios li.hecho small{color:#9aa5b1;text-decoration:line-through}.recordatorios li.hecho .rec-tick{border-color:#3f9a5b;background:#eaf6ee}",
      ".rec-quitar{flex:0 0 auto;border:0;background:none;color:#9aa5b1;font-size:1.1rem;cursor:pointer;padding:0 4px}",
      ".rec-nuevo{display:flex;gap:6px}.rec-nuevo input{flex:1;min-width:0;padding:6px 8px;border:1px solid #c9d3dc;border-radius:8px;font:inherit;font-size:.88rem}",
      ".manana .marca{flex:0 0 1.1em}.manana.futura li{flex-wrap:nowrap}",   /* v545: un texto largo se parte en su sitio, sin dejar la marca sola */
      ".manana-prueba{margin-top:8px;padding:7px 9px;border-radius:8px;background:#eaf2fb;color:#1f4a78}",
      ".revision-claude p{margin:5px 0}.rev-aviso{padding:6px 8px;border-radius:8px;background:#fdf3dc;color:#5c4200}",
      /* ---- la ayuda de cada gráfica de Evolución (v270) ---- */
      ".evo-info{flex:none;width:26px;height:26px;border-radius:50%;border:1px solid var(--azul-borde);background:var(--azul-claro);" +
        "color:var(--azul-hondo);font:700 .85rem/1 inherit;cursor:pointer;padding:0;margin-left:8px;align-self:center}",
      ".info-evo h3{font-size:.92rem;margin:14px 0 6px;color:var(--azul-hondo)}",
      ".info-evo ul{margin:0;padding-left:18px}.info-evo li{margin:3px 0;font-size:.86rem;line-height:1.45}",
      ".info-como{width:100%;border-collapse:collapse;font-size:.86rem}",
      ".info-como td{padding:6px 4px;border-bottom:1px solid #e6ecf2;vertical-align:top}",
      ".info-como td:first-child{color:#556}.info-como td:last-child{text-align:right;font-weight:600;white-space:nowrap}",
      ".info-como tr.ojo td{background:#fdf3dc}.info-como tr.ojo td:last-child{color:#8a5a00}",
      ".info-como small{display:block;font-weight:400;color:#667;white-space:normal}",
      ".info-cardio{margin:12px 0 0;padding:8px 10px;border-radius:8px;background:#f3f6f9;font-size:.82rem;line-height:1.4}",
      /* ---- el ECG en papel (v269) ---- */
      ".ecg-papel{display:block;width:100%;height:auto;background:#fff;border:1px solid #f0caca;border-radius:4px;margin:6px 0}",
      ".ecg-cab{font-size:.8rem;line-height:1.45;color:#333;margin:0 0 6px}",
      ".ecg-cab b{color:#111}",
      ".ecg-pie{font-size:.74rem;line-height:1.4;color:#555;margin:6px 0 0}",
      ".ecg-btn{display:block;width:100%;margin-top:10px}",
      "#ecg-imprimir{display:none}",
      ".cardio-caja{border:1px solid #e6c3bb;background:#fdf5f3;border-radius:8px;padding:8px 10px;margin:4px 0 10px}",
      ".cardio-caja.marcada{border-color:#9cc7a8;background:#f1f8f3}",
      ".cardio-caja textarea{width:100%;box-sizing:border-box;margin:6px 0;font:inherit;font-size:.85rem}",
      ".cardio-bot{display:flex;gap:8px;flex-wrap:wrap}",
      ".cardio-lista{margin:4px 0 8px;padding-left:18px;font-size:.88rem;line-height:1.5}",
      ".cardio-lista .enlace{background:none;border:0;padding:0;color:#2f5c8a;text-decoration:underline;cursor:pointer;font:inherit}",
      ".cardio-tab th,.cardio-tab td{font-size:.8rem;padding:2px 6px;text-align:left;vertical-align:top}",
      /* ---- las cuatro casillas de la variabilidad (v340) ---- */
      ".vfc-casillas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px;margin:8px 0 2px;font-size:.78rem}",
      ".vfc-casillas span{display:block;line-height:1.3}",
      ".vfc-casillas i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px;border:1px solid rgba(0,0,0,.08)}",
      ".vfc-casillas small{display:block;color:var(--gris);font-size:.7rem;margin-left:18px}",
      /* ---- la tensión en papel (v295) ---- */
      ".ten-svg{display:block;width:100%;height:auto;background:#fff;border:1px solid #e3e7ee;border-radius:4px;margin:4px 0 8px}",
      ".ten-h{font-size:.85rem;margin:12px 0 4px}",
      ".ten-res{width:100%;border-collapse:collapse;font-size:.8rem;margin:4px 0 8px}",
      ".ten-res td{padding:3px 6px;border-bottom:1px solid #eef0f4;vertical-align:top}.ten-res td:first-child{color:#556;width:44%}",
      ".ten-tab{width:100%;border-collapse:collapse;font-size:.74rem}",
      ".ten-tab th,.ten-tab td{border:1px solid #e3e7ee;padding:3px 5px;text-align:left;vertical-align:top}",
      ".ten-tab th{background:#f3f6f9;font-weight:600}",
      ".ten-ley{font-size:.72rem;color:#556;margin:0 0 6px}.ten-ley i{display:inline-block;width:8px;height:8px;border-radius:50%;margin:0 4px 0 8px}",
      ".ten-ley i.gu{width:14px;height:0;border-radius:0;border-top:2px dashed #d9a441;vertical-align:middle}",
      ".ten-med{font-size:.8rem;margin:2px 0 6px;padding-left:18px}",
      ".ten-per{display:flex;gap:6px;margin:0 0 8px}",
      "#ten-imprimir{display:none}",
      "@media print{body.imprime-ten>*:not(#ten-imprimir){display:none!important}" +
        "body.imprime-ten #ten-imprimir{display:block;font-family:Arial,sans-serif;color:#000}" +
        "body.imprime-ten{background:#fff!important}" +
        "#ten-imprimir .ten-svg{border:0;page-break-inside:avoid}#ten-imprimir .ten-tab tr{page-break-inside:avoid}" +
        "#ten-imprimir .ecg-cab{font-size:9pt}#ten-imprimir .ecg-pie{font-size:8pt}}",
      "@media print{body.imprime-ecg>*:not(#ecg-imprimir){display:none!important}" +
        "body.imprime-ecg #ecg-imprimir{display:block;font-family:Arial,sans-serif;color:#000}" +
        "body.imprime-ecg{background:#fff!important}" +
        "#ecg-imprimir .ecg-papel{width:256mm;border:0;border-radius:0;margin:0 0 3mm;page-break-inside:avoid}" +
        "#ecg-imprimir .ecg-cab{font-size:9pt}#ecg-imprimir .ecg-pie{font-size:8pt}" +
        "#ecg-imprimir{page:ecgapaisado}@page ecgapaisado{size:A4 landscape;margin:9mm}@page{size:A4;margin:10mm}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ==================== ESTRUCTURA ==================== */

  var ICONO = '<svg class="ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/></svg>';

  function inyectarHtml() {
    var nav = document.getElementById("pestanas");
    if (nav && !nav.querySelector('[data-vista="entreno"]')) {
      var b = document.createElement("button");
      b.setAttribute("data-vista", "entreno");
      b.innerHTML = ICONO + '<span class="larga">Entrenamiento</span><span class="corta">Entreno</span>';
      /* LA PRIMERA DE LA BARRA, decisión de Carlos del 21-sep-2026: el orden es
         Entrenamiento · Recetas · Menú · Despensa · Compra · Ajustes, de lo que
         se mira a diario a lo que se toca de vez en cuando. Antes se metía
         delante de «Ajustes», que la dejaba la penúltima. */
      nav.insertBefore(b, nav.firstElementChild || null);
    }
    if (!document.getElementById("vista-entreno")) {
      var sec = document.createElement("section");
      sec.className = "vista";
      sec.id = "vista-entreno";
      (document.querySelector("main") || document.body).appendChild(sec);
    }
  }

  /* ==================== ALMACÉN GRANDE PARA LAS CACHÉS (10-oct-2026, v523) ====================
     Las copias de salud, actividades, trazos, monte, curva… vivían en
     localStorage, que tiene unos 5 MB para TODA la web y se llenó: el 10-oct
     el menú (0,35 MB) ya no cabía y salió la franja roja. Ahora van a
     IndexedDB, que tiene cientos de MB.
     · Se lee de memoria (como antes, sin esperar): al abrir la app se cargan
       todas de IndexedDB y, mientras tanto, se sigue leyendo de localStorage.
     · Al terminar de cargar se MUDAN: lo que quede en localStorage se copia a
       IndexedDB y se borra de localStorage, que queda libre para el menú.
     · Si el navegador no tiene IndexedDB o falla, todo sigue como antes
       (localStorage), sin romper nada. Son copias: si se pierden, se bajan. */
  var CacheGrande = (function () {
    var BD = "khb-caches", ALM = "c";
    var RE = /^khb-(salud-cache|salud-hist|archivo-actividad|act-hist|trazos-strava|curva|rodillo|revisiones|monte|ecg|tension-correo|historial|ecg-ultimo|rev-garmin|diario-salud|agenda|fuerza|casos|nombres|rutas-nuevas|rutas-indice)-v\d+$/;
    var mem = {}, db = null, listo = false, esperando = [];

    function fin() {
      listo = true;
      var l = esperando; esperando = [];
      l.forEach(function (f) { try { f(); } catch (e) {} });
    }
    function poner(k, v) {
      if (!db) { try { localStorage.setItem(k, v); } catch (e) {} return; }
      try {
        var tx = db.transaction(ALM, "readwrite");
        tx.objectStore(ALM).put(v, k);
      } catch (e) { try { localStorage.setItem(k, v); } catch (e2) {} }
    }
    function quitar(k) {
      if (db) { try { db.transaction(ALM, "readwrite").objectStore(ALM).delete(k); } catch (e) {} }
      try { localStorage.removeItem(k); } catch (e) {}
    }
    function mudar() {
      if (db) {
        var claves = [];
        try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k)) claves.push(k); } } catch (e) {}
        claves.forEach(function (k) {
          var v = null;
          try { v = localStorage.getItem(k); } catch (e) {}
          if (v != null && !(k in mem)) { mem[k] = v; poner(k, v); }
          try { localStorage.removeItem(k); } catch (e) {}
        });
      }
      fin();
    }
    function precargar() {
      try {
        if (!global.indexedDB) { fin(); return; }
        var rq = indexedDB.open(BD, 1);
        rq.onupgradeneeded = function () { try { rq.result.createObjectStore(ALM); } catch (e) {} };
        rq.onerror = function () { fin(); };
        rq.onblocked = function () { fin(); };
        rq.onsuccess = function () {
          db = rq.result;
          try {
            var cur = db.transaction(ALM, "readonly").objectStore(ALM).openCursor();
            cur.onsuccess = function () {
              var c = cur.result;
              if (c) { mem[c.key] = c.value; c.continue(); } else mudar();
            };
            cur.onerror = function () { mudar(); };
          } catch (e) { mudar(); }
        };
      } catch (e) { fin(); }
    }
    precargar();

    return {
      getItem: function (k) {
        if (k in mem) return mem[k];
        try { return localStorage.getItem(k); } catch (e) { return null; }
      },
      setItem: function (k, v) { mem[k] = v; poner(k, v); },
      removeItem: function (k) { delete mem[k]; quitar(k); },
      listo: function () { return listo; },
      alListo: function (f) { if (listo) f(); else esperando.push(f); }
    };
  })();

  /* ==================== salud.json ====================
     Vive en el mismo repositorio privado y con la misma clave que ya usa la app
     para sincronizarse. No se guarda dentro del estado —son 128 KB y viajarían
     en cada sincronización—: se queda en su propia caché de este aparato. */

  var Salud = {
    CLAVE: "khb-salud-cache-v1",
    RUTA: "datos/salud.json",
    /* Las dos horas eran el último sitio donde se esperaba por esperar: se
       publicaban datos nuevos y este fichero —el que más se mueve, el que trae
       lo de hoy— seguía enseñando la copia vieja. Ahora manda la HUELLA, como
       en los otros cinco: si el fichero publicado es el mismo, no se pide
       aunque hayan pasado días; si ha cambiado, se pide aunque acabe de
       traerse. Las dos horas sólo se usan si no se pudo preguntar. */
    FRESCO_MIN: 120,          // sólo cuando no hay huella (sin conexión)
    datos: null,
    sha: null,
    traidoEl: null,
    estado: "nada",           // nada · cargando · ok · error · sin-config

    cfg: function () { return (A.estado.config && A.estado.config.github) || {}; },
    configurado: function () { var c = this.cfg(); return !!(c.usuario && c.repo && c.token); },

    deB64: function (base) {
      var bin = atob(String(base).replace(/\s/g, "")), by = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
      return new TextDecoder("utf-8").decode(by);
    },

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (j && j.datos) {
          this.datos = j.datos; this.traidoEl = j.traidoEl; this.sha = j.sha || null;
          this.estado = "ok"; return true;
        }
      } catch (e) {}
      return false;
    },

    aCache: function () {
      try {
        CacheGrande.setItem(this.CLAVE, JSON.stringify(
          { traidoEl: this.traidoEl, sha: this.sha, datos: this.datos }));
      } catch (e) { /* si no cabe, se vive sin caché */ }
    },

    caducado: function () {
      var viva = Firmas.de(this.RUTA);
      if (viva) return this.sha !== viva;          // la huella manda sobre el reloj
      if (!this.traidoEl) return true;
      return (Date.now() - new Date(this.traidoEl).getTime()) > this.FRESCO_MIN * 60000;
    },

    cargar: function (forzar, alTerminar) {
      var self = this;
      if (!this.configurado()) {
        if (!this.datos) this.estado = "sin-config";          // con caché seguimos pintando lo que hay
        if (alTerminar) alTerminar(false);
        return;
      }
      if (this.estado === "cargando") return;
      /* antes de decidir si hace falta pedirlo, se pregunta qué hay publicado */
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(forzar, alTerminar); }); return; }
      if (!forzar && this.datos && !this.caducado()) { if (alTerminar) alTerminar(false); return; }
      this.estado = "cargando";
      var c = this.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) {
          if (r.status === 404) { self.estado = "error"; self.motivo = "No hay datos/salud.json en el repositorio"; throw 0; }
          if (!r.ok) { self.estado = "error"; self.motivo = "GitHub respondió " + r.status; throw 0; }
          return r.json();
        })
        .then(function (j) {
          self.datos = JSON.parse(self.deB64(j.content));
          self.sha = j.sha || Firmas.de(self.RUTA);
          self.traidoEl = new Date().toISOString();
          self.estado = "ok";
          self.aCache();
          /* EL MENÚ TAMBIÉN ESPERA ESTO · 14-nov-2026
             Carlos: «hoy he caminado una hora por la tarde y no cuenta las
             calorías en el día a día». Las calorías del ejercicio se calculan
             en vivo desde lo que midió el reloj, y eso entra aquí, con
             salud.json, uno o dos segundos DESPUÉS de que el menú se haya
             pintado. Nadie avisaba al otro lado de la app: la vista se quedaba
             con la copia guardada —la de antes del paseo— y no se repintaba
             hasta el siguiente arranque. Con el aviso, el día a día se repinta
             en cuanto llega la actividad de hoy. */
          try { global.dispatchEvent(new Event("khb-salud-al-dia")); } catch (eAv) {}
          if (alTerminar) alTerminar(true);
        })
        .catch(function () {
          if (self.estado !== "error") { self.estado = self.datos ? "ok" : "error"; self.motivo = "Sin conexión"; }
          if (alTerminar) alTerminar(false);
        });
    },

    dia: function (iso) {
      var d = this.datos;
      return (d && d.dias && d.dias[iso]) || null;
    },

    /* Actividades medidas de ese día. Fuente única: intervals. */
    actividades: function (iso) {
      var d = this.datos, fuera = [];
      if (!d || !d.actividades) return fuera;
      d.actividades.forEach(function (a) {
        if (String(a.fecha || "").slice(0, 10) === iso) fuera.push(a);
      });
      return fuera;
    },

    base: function (campo) {
      var p = this.datos && this.datos.meta && this.datos.meta.parametros;
      return p ? p[campo] : null;
    },

    /* Tramo con fármaco: los hitos marcan el inicio y dura la pauta + 14 días */
    conFarmaco: function (iso) {
      /* La pauta tiene fecha de fin en el puente (14 a 28 de septiembre): el día
         que termina dejan de sombrearse las filas y desaparece la nota. */
      var t = P.tratamientos || [];
      if (t.length) {
        for (var j = 0; j < t.length; j++) {
          if (t[j].desde && iso >= t[j].desde && (!t[j].hasta || iso <= t[j].hasta)) return true;
        }
        return false;
      }
      var d = this.datos;
      if (!d || !d.hitos) return false;
      for (var i = 0; i < d.hitos.length; i++) {
        var h = d.hitos[i];
        if (h.tipo === "tratamiento_inicio" && iso >= h.fecha && iso <= U.sumarDias(h.fecha, 28)) return true;
      }
      return false;
    },

    /* Siembra: trae a la app los pesos de la báscula.
       Criterio de Carlos (19-sep-2026): EL DATO ES EL DE INTERVALS. Si lo tecleado
       a mano difiere de lo que midió la báscula, gana intervals y se corrige solo;
       lo tecleado sirve para verlo antes de que llegue, no para discutirle. */
    sembrarPesos: function () {
      var d = this.datos, n = 0;
      if (!d || !d.dias) return 0;
      var hay = {};
      (A.estado.pesos || []).forEach(function (p) { hay[p.f] = p.kg; });
      Object.keys(d.dias).sort().forEach(function (f) {
        var v = d.dias[f] && d.dias[f].peso;
        if (!v) return;
        if (hay[f] === undefined || Math.abs(hay[f] - v) > 0.05) { A.anotarPeso(f, v); n++; }
      });
      return n;
    }
  };

  /* ==================== ESTADO ==================== */

  function ent() {
    var e = A.estado;
    if (!e.entreno) e.entreno = { v: 1, checks: {}, medidas: {}, talla: {} };
    if (!e.entreno.checks) e.entreno.checks = {};
    if (!e.entreno.medidas) e.entreno.medidas = {};
    if (!e.entreno.talla) e.entreno.talla = {};
    if (!e.entreno.ajuste) e.entreno.ajuste = {};
    if (!e.entreno.largo) e.entreno.largo = {};   // la salida declarada, por semana
    if (!e.entreno.noHabil) e.entreno.noHabil = {};   // días que no se pueden entrenar
    if (!e.entreno.quitados) e.entreno.quitados = {}; // bloques retirados con motivo
    if (!e.entreno.tomas) e.entreno.tomas = {};       // medicación tomada: {iso: {id@hora: ms}}
    return e.entreno;
  }

  /* ---------- EL AJUSTE DEL DÍA ----------
     Cuando el semáforo rebaja y se acepta la alternativa, la sesión de hoy queda
     cambiada. Se guarda como { i, t, min, descanso }: `i` es LA POSICIÓN de la
     sesión sustituida, y eso no es un detalle — las marcas de hecho se guardan
     como "s0", "s1"… por posición, así que si el ajuste cambiara el número de
     sesiones o su orden, la casilla marcada pasaría a leer otra sesión. Sustituye
     una por otra, en su sitio, y no toca las demás. */
  function ajusteDe(iso) { return ent().ajuste[iso] || null; }

  function ponerAjuste(iso, aj) {
    if (aj) ent().ajuste[iso] = aj; else delete ent().ajuste[iso];
    A.guardar("entreno");
  }

  /* marca: true = hecha · "no" = NO hecha · nada = lo que diga el reloj.
     El «no» se guarda CON LA HORA en que se puso —{v:"no", t:<ms>}— porque un
     «no» de las nueve de la mañana no puede desmentir una caminata de las seis
     de la tarde. Los «no» antiguos, que son la cadena "no" sin hora, siguen
     valiendo y siguen mandando siempre. */
  function marcaDe(iso, id) { var d = ent().checks[iso]; return d ? d[id] : undefined; }
  function valorMarca(m) { return (m && typeof m === "object") ? m.v : m; }
  function horaMarca(m) { return (m && typeof m === "object" && m.t) ? m.t : null; }
  function marcado(iso, id) { return valorMarca(marcaDe(iso, id)) === true; }

  function marcar(iso, id, valor) {
    var c = ent().checks;
    if (!c[iso]) c[iso] = {};
    if (valor === true) c[iso][id] = true;
    else if (valor === "no") c[iso][id] = { v: "no", t: Date.now() };
    else delete c[iso][id];
    if (c[iso] && !Object.keys(c[iso]).length) delete c[iso];
    A.guardar("entreno");
  }

  /* ---------- observaciones del día ----------
     Los motivos que explican por qué un día se sale de la raya. Viven en el
     estado de la app, así que viajan en la sincronización de siempre: no hace
     falta teclear nada en intervals, que es justo lo que no se hacía. */
  function obsDe(iso) {
    var o = ent().obs;
    return (o && o[iso]) || null;
  }

  function motivosDe(iso) {
    var d = obsDe(iso);
    return (d && d.m) || [];
  }

  function tieneObs(iso, v) { return motivosDe(iso).indexOf(v) >= 0; }

  /* ---------- COMER FUERA Y PESO  ·  12-oct-2026 (v533) ----------
     Carlos: «cada vez que no respeto la dieta, comida fuera de casa con sal, el
     peso sube mucho… una casilla de "comer fuera", así podemos poner cifras a la
     sensación: cuando como fuera aumento más de 1 kg». La casilla ya existía:
     la ficha «Comí distinto» de las observaciones. Y la toma marcada «fuera» en
     el plan dice lo mismo sin tocar nada más. Cualquiera de las dos hace que el
     día cuente como episodio.
     Qué se mide (lo acordado en claude/comer-fuera-y-peso.md):
       subida  = peso de la mañana siguiente − peso de la mañana de ese día
       pico    = el máximo de los 3 días siguientes
       vuelta  = días hasta volver a 0,3 kg o menos sobre el peso de antes
       sal     = la del día según lo apuntado (o la estimación de fuera)
     La regla de Carlos («más de 1 kg») se contrasta con la MEDIANA cuando haya
     4-5 episodios: hasta entonces se enseñan las cifras sueltas. */
  var TOMAS_NOMBRE = { desayuno: "desayuno", almuerzo: "almuerzo", comida: "comida", merienda: "merienda", cena: "cena" };

  function fueraDia(iso) {
    var d = (A.estado.plan || {})[iso];
    var tomas = d && d.fuera ? d.fuera.slice() : [];
    var ficha = tieneObs(iso, "comida");
    return (tomas.length || ficha) ? { tomas: tomas, ficha: ficha } : null;
  }

  function episodioFuera(iso, hoy) {
    var f = fueraDia(iso);
    if (!f) return null;
    var antes = pesoDe(iso), sig = pesoDe(U.sumarDias(iso, 1));
    var pico = null, picoF = null, vuelta = null;
    for (var i = 1; i <= 3; i++) {
      var fi = U.sumarDias(iso, i);
      if (fi > hoy) break;
      var p = pesoDe(fi);
      if (p != null && (pico == null || p > pico)) { pico = p; picoF = fi; }
    }
    if (antes != null) {
      for (var j = 1; j <= 14; j++) {
        var fj = U.sumarDias(iso, j);
        if (fj > hoy) break;
        var pj = pesoDe(fj);
        if (pj != null && pj <= antes + 0.3) { vuelta = j; break; }
      }
    }
    /* la sal solo si hay una toma «fuera»: con la ficha sola, salDia sumaría lo
       planificado en casa y saldría una cifra baja que no es la de ese día */
    var sal = null;
    if (f.tomas.length) { try { sal = A.salDia ? A.salDia(iso) : null; } catch (e) { sal = null; } }
    return {
      f: iso, tomas: f.tomas, ficha: f.ficha, antes: antes, sig: sig,
      subida: antes != null && sig != null ? sig - antes : null,
      pico: pico, picoF: picoF, vuelta: vuelta, sal: sal,
      seguido: !!fueraDia(U.sumarDias(iso, -1)),
      nota: (obsDe(iso) || {}).nota || ""
    };
  }

  /* todos los episodios de los últimos «dias» días, del más reciente al más viejo */
  function episodiosFuera(hoy, dias) {
    var out = [];
    for (var i = 1; i <= (dias || 120); i++) {
      var e = episodioFuera(U.sumarDias(hoy, -i), hoy);
      if (e) out.push(e);
    }
    return out;
  }

  function _medianaN(v) {
    v = v.filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    var m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  function nombreTomas(e) {
    if (e.tomas.length) return e.tomas.map(function (t) { return TOMAS_NOMBRE[t] || t; }).join(" y ");
    return "comí distinto";
  }

  /* La tarjeta: una fila por episodio. Sale solo si hay alguno en 120 días. */
  function htmlComerFuera(dia) {
    var eps = episodiosFuera(dia, 120);
    if (!eps.length) return "";
    var subidas = eps.map(function (e) { return e.subida; }).filter(function (x) { return x != null; });
    var med = _medianaN(subidas), masDe1 = subidas.filter(function (x) { return x > 1; }).length;
    var h = '<div class="tarjeta"><h2>Comer fuera y peso</h2>';
    h += '<p class="ent-nota"><small>Cuenta como episodio un día con una toma marcada «fuera» en el plan o con ' +
      "la ficha «Comí distinto». Subida: peso del día siguiente menos el de esa mañana. Vuelta: días hasta " +
      "quedar a 0,3 kg o menos del peso de antes.</small></p>";
    if (subidas.length) {
      h += "<p><b>" + subidas.length + (subidas.length === 1 ? " episodio medido" : " episodios medidos") + "</b>" +
        (subidas.length >= 4
          ? " · mediana de la subida " + signo(med, 2) + " kg · " + masDe1 + " de " + subidas.length + " por encima de 1 kg"
          : " · con " + subidas.length + " todavía no hay mediana fiable: hacen falta 4 o 5") + "</p>";
    }
    h += '<table class="hm-tabla cf-tabla"><tr><th>Día</th><th>Toma</th><th class="num">Sal</th>' +
      '<th class="num">Antes</th><th class="num">Subida</th><th class="num">Pico 3 d</th><th class="num">Vuelta</th></tr>';
    eps.forEach(function (e) {
      h += "<tr><td>" + U.esc(U.etiquetaFecha(e.f)) + (e.seguido ? " <small>(seguido)</small>" : "") + "</td>" +
        "<td>" + U.esc(nombreTomas(e)) + (e.nota ? "<br><small>«" + U.esc(e.nota) + "»</small>" : "") + "</td>" +
        '<td class="num">' + (e.sal != null && e.sal > 0 ? num(e.sal, 1) + " g" : "—") + "</td>" +
        '<td class="num">' + (e.antes != null ? num(e.antes, 2) : "—") + "</td>" +
        '<td class="num' + (e.subida != null && e.subida > 1 ? " sube" : "") + '">' +
          (e.subida != null ? signo(e.subida, 2) : "—") + "</td>" +
        '<td class="num">' + (e.pico != null && e.antes != null ? signo(e.pico - e.antes, 2) : "—") + "</td>" +
        '<td class="num">' + (e.vuelta != null ? e.vuelta + (e.vuelta === 1 ? " día" : " días") :
          (e.antes != null ? "aún no" : "—")) + "</td></tr>";
    });
    h += "</table></div>";
    return h;
  }


  function alternarObs(iso, v) {
    var e = ent();
    if (!e.obs) e.obs = {};
    if (!e.obs[iso]) e.obs[iso] = { m: [] };
    var d = e.obs[iso], i = d.m.indexOf(v);
    if (i >= 0) d.m.splice(i, 1); else d.m.push(v);
    d.hora = new Date().toTimeString().slice(0, 5);
    if (!d.m.length && !d.nota) delete e.obs[iso];
    A.guardar("entreno");
  }

  function anotarNotaObs(iso, texto) {
    var e = ent();
    if (!e.obs) e.obs = {};
    if (!e.obs[iso]) e.obs[iso] = { m: [] };
    var d = e.obs[iso];
    if (texto) d.nota = texto; else delete d.nota;
    d.hora = new Date().toTimeString().slice(0, 5);
    if (!d.m.length && !d.nota) delete e.obs[iso];
    A.guardar("entreno");
  }

  /* el motivo, tal como está definido en el puente */
  function motivo(v) {
    var l = (P.observaciones && P.observaciones.motivos) || [];
    for (var i = 0; i < l.length; i++) if (l[i].v === v) return l[i];
    return null;
  }

  /* días seguidos, hacia atrás, con algún motivo de ese efecto */
  function rachaObs(iso, efectos) {
    var n = 0;
    for (var i = 0; i < 21; i++) {
      var f = U.sumarDias(iso, -i), hay = false;
      motivosDe(f).forEach(function (v) {
        var m = motivo(v);
        if (m && efectos.indexOf(m.efecto) >= 0) hay = true;
      });
      if (hay) n++; else break;
    }
    return n;
  }

  function medida(iso, id) { var d = ent().medidas[iso]; return d ? d[id] : null; }

  function anotarMedida(iso, id, valor) {
    if (id === "peso") {
      if (valor === "" || valor == null) return;
      A.anotarPeso(iso, parseFloat(valor));
      return;
    }
    var m = ent().medidas;
    if (!m[iso]) m[iso] = {};
    if (valor === "" || valor == null) delete m[iso][id]; else m[iso][id] = valor;
    if (m[iso] && !Object.keys(m[iso]).length) delete m[iso];
    A.guardar("entreno");
  }

  function pesoDe(iso) {
    var l = A.estado.pesos || [];
    for (var i = 0; i < l.length; i++) if (l[i].f === iso) return l[i].kg;
    return null;
  }

  /* Valor de cualquier medida ese día: el peso vive en el histórico de la app */
  function valorDe(iso, id) { return id === "peso" ? pesoDe(iso) : medida(iso, id); }

  /* Último valor de esa medida hasta esa fecha, sea peso o cinta */
  function ultimoValor(id, iso) {
    if (id === "peso") { var p = ultimoPeso(iso); return p ? { v: p.kg, f: p.f } : null; }
    return ultimaMedida(iso, id);
  }

  /* El último peso anotado hasta esa fecha (la lista viene ordenada) */
  function ultimoPeso(iso) {
    var l = A.estado.pesos || [], ult = null;
    for (var i = 0; i < l.length; i++) if (l[i].f <= iso) ult = l[i];
    return ult;
  }

  /* La última medida de ese tipo hasta esa fecha */
  function ultimaMedida(iso, id) {
    var m = ent().medidas, mejor = null;
    for (var f in m) if (f <= iso && m[f][id] !== undefined && m[f][id] !== "") {
      if (!mejor || f > mejor.f) mejor = { f: f, v: parseFloat(m[f][id]) };
    }
    return mejor;
  }

  /* El último dato de la báscula que ha bajado de intervals hasta esa fecha.
     Llegan salteados: la báscula solo manda el día que te pesas con ella. */
  function ultimoDeSalud(campo, iso) {
    var d = Salud.datos, mejor = null;
    if (!d || !d.dias) return null;
    for (var f in d.dias) {
      if (f > iso) continue;
      var v = d.dias[f][campo];
      if (v === undefined || v === null || v === "") continue;
      if (!mejor || f > mejor.f) mejor = { f: f, v: v };
    }
    return mejor;
  }

  /* Grasa estimada con la cinta (fórmula de la Marina de EE. UU., en cm) */
  function grasaPorCinta(iso) {
    var cfg = P.grasaCinta;
    if (!cfg) return null;
    var cin = ultimaMedida(iso, "cintura"), cue = ultimaMedida(iso, "cuello");
    if (!cin || !cue) return null;
    var altura = (A.estado.perfil && A.estado.perfil.altura) || cfg.altura_cm;
    var dif = cin.v - cue.v;
    if (!(dif > 0) || !(altura > 0)) return null;
    var pct = 495 / (1.0324 - 0.19077 * (Math.log(dif) / Math.LN10) + 0.15456 * (Math.log(altura) / Math.LN10)) - 450;
    if (!isFinite(pct) || pct <= 0 || pct >= 70) return null;
    var peso = ultimoPeso(iso);
    return {
      pct: Math.round(pct * 10) / 10,
      cintura: cin.v, cuello: cue.v, fecha: (cin.f > cue.f ? cin.f : cue.f),
      magra: peso ? Math.round(peso.kg * (1 - pct / 100) * 10) / 10 : null,
      peso: peso ? peso.kg : null
    };
  }

  /* ==================== TENSIÓN: TOMAS ====================
     Dos fuentes que se suman: lo que tecleas en la tarjeta del día y lo que
     llega del CSV del tensiómetro. Una toma es una toma, venga de donde venga;
     lo único que no se admite es contar dos veces la misma. */

  function tomasImportadas() {
    var e = ent();
    if (!e.tension) e.tension = [];
    return e.tension;
  }

  function claveToma(t) {
    return t.f + "|" + (t.h || "") + "|" + t.sis + "/" + t.dia;
  }

  /* Todas las tomas entre dos fechas, ordenadas. Las tecleadas a mano cuentan
     como una toma del día, sin hora. */
  function tomasTension(desde, hasta) {
    var out = [], vistas = {};
    /* las que ya venían en salud.json, del export que sembramos en su día */
    var sd = Salud.datos;
    if (sd && sd.tension) {
      sd.tension.forEach(function (x) {
        var f = String(x.fecha || "").slice(0, 10);
        if (!f || f < desde || f > hasta) return;
        var t = { f: f, h: String(x.fecha || "").slice(11, 16), sis: Math.round(x.sis),
                  dia: Math.round(x.dia), pul: x.pulso ? Math.round(x.pulso) : null,
                  arr: !!x.arritmia, fib: !!x.afib, origen: x.origen || "omron" };
        if (!(t.sis > 0) || !(t.dia > 0)) return;
        var k = claveToma(t);
        if (vistas[k]) return;
        vistas[k] = 1;
        vistas["d" + t.f + "|" + t.sis + "/" + t.dia] = 1;
        out.push(t);
      });
    }
    /* las que baja del correo el portátil (datos/tension.json, 28-sep-2026) */
    var tc = TensionCorreo.datos && TensionCorreo.datos.tomas;
    if (tc) {
      tc.forEach(function (x) {
        var f = String(x.fecha || "").slice(0, 10);
        if (!f || f < desde || f > hasta) return;
        var t = { f: f, h: String(x.fecha || "").slice(11, 16), sis: Math.round(x.sis),
                  dia: Math.round(x.dia), pul: x.pulso ? Math.round(x.pulso) : null,
                  arr: !!x.arritmia, fib: !!x.afib, origen: "correo" };
        if (!(t.sis > 0) || !(t.dia > 0)) return;
        var k = claveToma(t);
        if (vistas[k]) return;
        vistas[k] = 1;
        vistas["d" + t.f + "|" + t.sis + "/" + t.dia] = 1;
        out.push(t);
      });
    }
    tomasImportadas().forEach(function (t) {
      if (t.f < desde || t.f > hasta) return;
      var k = claveToma(t);
      if (vistas[k]) return;
      vistas[k] = 1;
      vistas["d" + t.f + "|" + t.sis + "/" + t.dia] = 1;
      out.push(t);
    });
    /* 30-sep-2026: lo tecleado solo cuenta como toma los días en que el
       tensiómetro no mandó nada. Carlos tecleaba la MEDIA de sus tomas, y se
       sumaba como una toma más («s/h» en el informe), torciendo las medias. */
    var conAparato = {};
    out.forEach(function (x) { conAparato[x.f] = 1; });
    var m = ent().medidas;
    for (var f in m) {
      if (f < desde || f > hasta) continue;
      if (conAparato[f]) continue;
      var s = parseFloat(m[f].sistolica), d = parseFloat(m[f].diastolica), p = parseFloat(m[f].pulso);
      if (!(s > 0) || !(d > 0)) continue;
      var t2 = { f: f, h: "", sis: Math.round(s), dia: Math.round(d), pul: p > 0 ? Math.round(p) : null, origen: "mano" };
      var k2 = claveToma(t2), kDia = t2.f + "|" + t2.sis + "/" + t2.dia;
      /* si esa misma cifra ya vino del aparato ese día —aunque con su hora—,
         es la misma toma tecleada a mano: no se cuenta dos veces */
      if (vistas[k2] || vistas["d" + kDia]) continue;
      vistas[k2] = 1;
      out.push(t2);
    }
    return out.sort(function (a, b) {
      return (a.f + (a.h || "")) < (b.f + (b.h || "")) ? -1 : 1;
    });
  }

  /* LA TENSIÓN DE LA MAÑANA · 30-sep-2026. Carlos: «cuando llegue lo de
     OMRON debe ponerse el valor medio» y «pon la de la mañana». Media de las
     tomas del aparato (no las tecleadas) de antes de las 12:00 de ese día. */
  var TENS_CAMPO = { sistolica: "sis", diastolica: "dia", pulso: "pul" };
  function tensionManana(iso) {
    var t = tomasTension(iso, iso).filter(function (x) {
      return x.origen !== "mano" && x.h && x.h < "12:00";
    });
    if (!t.length) return null;
    var s = 0, d = 0, p = 0, np = 0;
    t.forEach(function (x) { s += x.sis; d += x.dia; if (x.pul) { p += x.pul; np++; } });
    return { sis: Math.round(s / t.length), dia: Math.round(d / t.length),
             pul: np ? Math.round(p / np) : null, n: t.length, h1: t[0].h, h2: t[t.length - 1].h };
  }
  /* la última mañana con tomas del aparato hasta ese día (para el «último …») */
  function ultimaTensionManana(iso) {
    var t = tomasTension(U.sumarDias(iso, -90), iso).filter(function (x) {
      return x.origen !== "mano" && x.h && x.h < "12:00";
    });
    if (!t.length) return null;
    var f = t[t.length - 1].f;
    return { f: f, m: tensionManana(f) };
  }

  function mediaTension(desde, hasta) {
    var t = tomasTension(desde, hasta);
    if (!t.length) return null;
    var s = 0, d = 0, p = 0, np = 0;
    t.forEach(function (x) {
      s += x.sis; d += x.dia;
      if (x.pul) { p += x.pul; np++; }
    });
    return { sis: s / t.length, dia: d / t.length, pul: np ? p / np : null, n: t.length,
             alta: (s / t.length) >= 135 || (d / t.length) >= 85 };   // umbral en casa (v270)
  }

  /* 29-oct-2026: una tensión diaria (media de todas las tomas del día), para
     poder calcular sobre ella una franja de referencia como la del VFC. La
     cuenta de vfcConFranja machaca el valor si hay dos tomas el mismo día en
     vez de promediarlas, así que hace falta esto antes de pasársela. */
  function serieTensionDiaria(campo, v) {
    var t = tomasTension(v.desde, v.hasta), porDia = {}, out = [];
    t.forEach(function (x) {
      var val = campo === "dia" ? x.dia : x.sis;
      if (!(val > 0)) return;
      if (!porDia[x.f]) porDia[x.f] = { s: 0, n: 0 };
      porDia[x.f].s += val; porDia[x.f].n++;
    });
    for (var f in porDia) out.push({ f: f, v: porDia[f].s / porDia[f].n });
    return out.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
  }

  /* ---------- el CSV del tensiómetro ----------
     Los exports de Omron cambian de columnas según la versión y el idioma, así
     que no se asume un formato: se busca cada dato por el nombre de su columna
     y, si no hay cabecera reconocible, por la forma de los números. */

  function partirLinea(linea, sep) {
    var out = [], act = "", dentro = false;
    for (var i = 0; i < linea.length; i++) {
      var c = linea.charAt(i);
      if (c === '"') { dentro = !dentro; continue; }
      if (c === sep && !dentro) { out.push(act); act = ""; continue; }
      act += c;
    }
    out.push(act);
    return out.map(function (x) { return x.replace(/^\s+|\s+$/g, ""); });
  }

  function normaliza(s) {
    return String(s).toLowerCase()
      .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
      .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u").replace(/\s+/g, " ");
  }

  /* ¿ESTA CASILLA DEL CSV DICE QUE SÍ?  ·  5-oct-2026.
     OMRON connect escribe «Detectado» en «Se detectó latido arrítmico» y en
     «Posible AFib»; cuando no salta, deja la casilla vacía o con un guion.
     El criterio de antes buscaba 1 / si / yes / true / x, y en «Detectado» no
     hay nada de eso: por eso NINGÚN aviso del aparato llegó nunca a la app.
     Además buscaba la «x» en cualquier parte, así que un «Máximo» —o cualquier
     texto con equis— daba un aviso falso. Ahora cada forma va anclada. */
  function avisoMarcado(v) {
    var s = normaliza(v == null ? "" : v).trim();
    if (!s || s === "-" || s === "--" || s === "0" || s === "no" || s === "false" || s === "n") return false;
    if (/no detectad|not detected|sin detect/.test(s)) return false;
    return /detectad|detected|^1$|^si$|^s$|^yes$|^y$|^true$|^x$/.test(s);
  }

  /* Meses escritos, que es como los manda el tensiómetro: "18 sep. 2026".
     Se admiten tres o cuatro letras y el nombre entero, en español e inglés. */
  var MESES_TXT = {
    ene: 1, enero: 1, jan: 1, january: 1,
    feb: 2, febrero: 2, february: 2,
    mar: 3, marzo: 3, march: 3,
    abr: 4, abril: 4, apr: 4, april: 4,
    may: 5, mayo: 5,
    jun: 6, junio: 6, june: 6,
    jul: 7, julio: 7, july: 7,
    ago: 8, agosto: 8, aug: 8, august: 8,
    sep: 9, sept: 9, septiembre: 9, september: 9,
    oct: 10, octubre: 10, october: 10,
    nov: 11, noviembre: 11, november: 11,
    dic: 12, diciembre: 12, dec: 12, december: 12
  };

  /* "18/09/2026", "2026-09-18", "18.09.2026", "18 sep. 2026" → "2026-09-18" */
  function fechaDeTexto(txt) {
    var t = String(txt).replace(/^\s+|\s+$/g, "");
    var m = t.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (m) return m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2);
    m = t.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
    if (m) return m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2);

    var n = normaliza(t).replace(/\./g, " ").replace(/,/g, " ");
    /* día mes año: «18 sep 2026» */
    m = n.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (m && MESES_TXT[m[2]]) {
      return m[3] + "-" + ("0" + MESES_TXT[m[2]]).slice(-2) + "-" + ("0" + m[1]).slice(-2);
    }
    /* mes día año: «sep 18 2026» */
    m = n.match(/([a-z]+)\s+(\d{1,2})\s+(\d{4})/);
    if (m && MESES_TXT[m[1]]) {
      return m[3] + "-" + ("0" + MESES_TXT[m[1]]).slice(-2) + "-" + ("0" + m[2]).slice(-2);
    }
    return null;
  }

  function horaDeTexto(txt) {
    var m = String(txt).match(/(\d{1,2}):(\d{2})/);
    if (!m) return "";
    var h = parseInt(m[1], 10);
    if (/p\.?\s?m/i.test(txt) && h < 12) h += 12;
    if (/a\.?\s?m/i.test(txt) && h === 12) h = 0;
    return ("0" + h).slice(-2) + ":" + m[2];
  }

  function leerCsvTension(texto) {
    var lineas = String(texto).replace(/\r/g, "").split("\n").filter(function (l) { return l.replace(/[\s,;]/g, "").length; });
    if (!lineas.length) return { tomas: [], error: "El fichero está vacío." };

    /* separador: el que más aparece en la primera línea */
    var sep = ",", mejor = 0;
    [",", ";", "\t"].forEach(function (s) {
      var n = lineas[0].split(s).length;
      if (n > mejor) { mejor = n; sep = s; }
    });
    if (mejor < 2) return { tomas: [], error: "No parece un CSV: no encuentro columnas." };

    /* cabecera: se busca en las cinco primeras líneas */
    var cab = -1, col = {};
    for (var i = 0; i < Math.min(5, lineas.length) && cab < 0; i++) {
      var campos = partirLinea(lineas[i], sep).map(normaliza), c = {};
      campos.forEach(function (n, j) {
        /* M1 · 10-oct-2026: «Día y hora» es la FECHA, no la diastólica */
        var esFecha = /fecha|date|dia y hora|hora|time|measurement/.test(n);
        if (c.sis === undefined && !esFecha && /sist|systol|sys|alta|superior/.test(n)) c.sis = j;
        else if (c.dia === undefined && !esFecha && /diast|dia\b|baja|inferior/.test(n)) c.dia = j;
        else if (c.pul === undefined && /puls|heart|hr\b|lpm|bpm|frecuencia/.test(n)) c.pul = j;
        if (c.fec === undefined && /fecha|date|dia y hora|measurement/.test(n)) c.fec = j;
        if (c.hor === undefined && /hora|time/.test(n) && !/fecha|date/.test(n)) c.hor = j;
        if (c.arr === undefined && /irregul|arritm|ihb/.test(n)) c.arr = j;
        if (c.fib === undefined && /afib|fibril/.test(n)) c.fib = j;
      });
      if (c.sis !== undefined && c.dia !== undefined) { cab = i; col = c; }
    }

    var tomas = [], malas = 0;
    for (var k = (cab >= 0 ? cab + 1 : 0); k < lineas.length; k++) {
      var f = partirLinea(lineas[k], sep);
      var fecha = null, hora = "", sis = null, dia = null, pul = null, arr = false, fib = false;

      if (cab >= 0) {
        fecha = fechaDeTexto(f[col.fec !== undefined ? col.fec : 0]);
        hora = horaDeTexto(f[col.hor !== undefined ? col.hor : (col.fec !== undefined ? col.fec : 0)]);
        sis = parseFloat(String(f[col.sis]).replace(",", "."));
        dia = parseFloat(String(f[col.dia]).replace(",", "."));
        if (col.pul !== undefined) pul = parseFloat(String(f[col.pul]).replace(",", "."));
        if (col.arr !== undefined) arr = avisoMarcado(f[col.arr]);
        if (col.fib !== undefined) fib = avisoMarcado(f[col.fib]);
      } else {
        /* sin cabecera: fecha en algún campo y los dos primeros números con
           pinta de tensión (60-260 y 30-160) */
        for (var j = 0; j < f.length && !fecha; j++) fecha = fechaDeTexto(f[j]);
        for (var j2 = 0; j2 < f.length && !hora; j2++) hora = horaDeTexto(f[j2]);
        var nums = [];
        f.forEach(function (x) {
          var n = parseFloat(String(x).replace(",", "."));
          if (!isNaN(n) && n >= 25 && n <= 260 && !/[-\/:]/.test(String(x))) nums.push(n);
        });
        if (nums.length >= 2) { sis = nums[0]; dia = nums[1]; if (nums.length > 2) pul = nums[2]; }
      }

      if (!fecha || !(sis >= 60 && sis <= 260) || !(dia >= 30 && dia <= 160) || dia >= sis) { malas++; continue; }
      tomas.push({ f: fecha, h: hora, sis: Math.round(sis), dia: Math.round(dia),
                   pul: (pul >= 30 && pul <= 220) ? Math.round(pul) : null,
                   arr: !!arr, fib: !!fib, origen: "omron" });   // A2: la FA ya se guarda
    }
    return { tomas: tomas, malas: malas, conCabecera: cab >= 0 };
  }

  /* mete las tomas nuevas en el almacén; devuelve el recuento */
  function importarTomas(tomas) {
    var lista = tomasImportadas(), hay = {}, nuevas = 0, marcadas = 0;
    lista.forEach(function (t) { hay[claveToma(t)] = t; });
    tomas.forEach(function (t) {
      var k = claveToma(t);
      if (hay[k]) {
        /* A2: las tomas importadas antes del arreglo no traían la FA; al volver
           a cargar el mismo CSV se completa la marca sin duplicar la toma */
        if (t.fib && !hay[k].fib) { hay[k].fib = true; marcadas++; }
        return;
      }
      hay[k] = t;
      lista.push(t);
      nuevas++;
    });
    lista.sort(function (a, b) { return (a.f + (a.h || "")) < (b.f + (b.h || "")) ? -1 : 1; });
    if (nuevas || marcadas) A.guardar("entreno");
    return { nuevas: nuevas, repetidas: tomas.length - nuevas, total: lista.length };
  }

  /* ==================== EL PLAN: CÁLCULO ==================== */

  function diasEntre(a, b) { return Math.round((U.desdeISO(b) - U.desdeISO(a)) / 86400000); }

  /* ==================== LA RAMPA ES UNA COLA, NO UN CALENDARIO ====================
     El calendario dice QUÉ SEMANA es; el pase dice POR QUÉ PELDAÑO vas. Si una
     semana se queda corta, el lunes siguiente no sube: repite. Así la rampa
     avanza cuando avanzas tú, y nadie tiene que llevar la cuenta de memoria. */

  /* el hueco del calendario en el que cae un día, y qué peldaño le tocaría
     si todo hubiese ido bien */
  function tramoNatural(iso) {
    /* LA ÚLTIMA FILA ESCRITA NO SE ACABA (29-sep-2026). Antes se exigía
       `iso <= r.hasta` también en ella, y la 13 acaba el 20 de diciembre: el
       crucero nunca pasaba de esa semana y el 21 El Plan habría dicho «Fuera del
       plan», aunque `peldano()` sabe seguir hasta julio. Ahora las filas
       escritas valen por sus fechas y la última abre el crucero, una semana por
       hueco. Si mañana se escriben más semanas en plan.js, la última pasa a ser
       la nueva y todo sigue solo (antes estaba atado al número 13). */
    var ult = P.rampa.length - 1;
    for (var i = 0; i < P.rampa.length; i++) {
      var r = P.rampa[i];
      if (i < ult) {
        if (iso >= r.desde && iso <= r.hasta) return { i: i, desde: r.desde, hasta: r.hasta };
        continue;
      }
      if (iso >= r.desde) {
        var k = Math.floor(diasEntre(r.desde, U.lunesDe(iso)) / 7);     // crucero: una semana por hueco
        return { i: i + k, desde: U.lunesDe(iso), hasta: U.sumarDias(U.lunesDe(iso), 6) };
      }
    }
    return null;
  }

  /* el contenido de un peldaño; pasado el 13 se genera el crucero */
  function peldano(idx) {
    if (idx < 0) idx = 0;
    if (idx < P.rampa.length - 1) {
      var r = P.rampa[idx];
      return { n: r.n, carga: r.carga, talla: r.talla, nota: r.nota, notaFecha: r.notaFecha, criterio: r.criterio };
    }
    /* EL CRUCERO, pasada la semana 13.
       ANTES: repetía la carga de la 13 para siempre. O sea que la rampa se paraba
       en 400 y ahí se quedaba hasta el fin de los tiempos, con una descarga cada
       cuarta semana. Nadie lo había mirado porque hasta hoy la 13 caía en
       diciembre y quedaba lejos.
       AHORA: sigue subiendo `crucero.paso` puntos por semana de construcción
       hasta `crucero.techo`, y la cuarta semana baja sobre la ÚLTIMA DE
       CONSTRUCCIÓN, no sobre la anterior —si no, dos descargas seguidas se
       comerían la una a la otra y la rampa se desinflaría sola.
       Los números y el porqué están en datos/plan.js, junto a `crucero`. */
    var base = P.rampa[P.rampa.length - 1], k = idx - (P.rampa.length - 1);
    var cru = P.crucero || {};
    var paso = cru.paso || 0;
    var techo = cru.techo || base.carga;
    var fDesc = cru.descarga || 0.65;
    var carga = base.carga, ultima = base.carga, descarga = false;
    for (var j = 1; j <= k; j++) {
      descarga = (j % 4) === 3;                                         // tres de construcción y la cuarta baja
      if (descarga) {
        carga = Math.round(ultima * fDesc);
      } else {
        carga = Math.min(ultima + paso, techo);
        ultima = carga;
      }
    }
    if (k === 0) { carga = base.carga; descarga = false; }
    return { n: base.n + k, carga: carga,
             talla: descarga ? (cru.tallaDescarga || "B") : "A",
             nota: descarga ? "Descarga" : base.nota };
  }

  function registroPase() { var e = ent(); if (!e.pase) e.pase = {}; return e.pase; }

  /* cuántos peldaños te has quedado atrás por los pases ya aplicados */
  function desfaseHasta(desde) {
    var reg = registroPase(), suma = 0;
    for (var k in reg) if (k < desde) suma += (reg[k].d || 0);
    return suma;
  }

  /* ==================== LA DESCARGA NO SE CORRE SI YA TOCA ====================
     Carlos, 29-sep-2026: «me parece bien lo del 90 % y que la descarga no corra».
     Con la cola, repetir una semana corre toda la rampa, descarga incluida, y
     salen cuatro semanas de carga seguidas antes de descansar. Normalmente no
     pasa nada: la semana repetida fue floja (por debajo del 95 %) y hace de
     medio descanso. Pero si las TRES semanas anteriores al hueco de la descarga
     llegaron al 90 % de lo que pedían —la repetida se quedó en el 90-94 %, o el
     pase repitió por falta de datos del reloj— la descarga SE QUEDA EN SU FECHA.
     La semana de carga que desplaza va justo después, y la rampa sigue igual de
     retrasada: descansar a tiempo no adelanta nada, sólo cambia el orden. */
  var DESCARGA_FIJA = 0.90;
  function huecoRampa(i) {
    var d = (i === 0) ? P.rampa[0].desde : U.sumarDias(P.rampa[1].desde, 7 * (i - 1));
    return { i: i, desde: d, hasta: (i === 0) ? P.rampa[0].hasta : U.sumarDias(d, 6) };
  }
  function esDescargaIdx(idx) { return /^\s*descarga/i.test((peldano(idx) || {}).nota || ""); }
  var memoHueco = {}, memoFirma = "";
  function firmaHueco() {
    var reg = registroPase(), n = 0, sd = 0;
    for (var k in reg) { n++; sd += (reg[k].d || 0); }
    return U.hoyISO() + "|" + n + "|" + sd + "|" + (Salud.traidoEl || "") + "|" + (Salud.datos ? 1 : 0);
  }
  function descargaFija(t) {
    var des = desfaseHasta(t.desde);
    if (des >= 0 || t.i < 3 || !esDescargaIdx(t.i) || esDescargaIdx(t.i + des)) return false;
    var hoy = U.hoyISO();
    for (var k = 1; k <= 3; k++) {
      var tA = huecoRampa(t.i - k);
      if (tA.hasta > hoy) return false;                   // aún no se sabe cómo acaba
      var iA = idxHueco(tA);
      if (esDescargaIdx(iA)) return false;                // ya hubo descanso dentro
      var c = cargaSemana(tA.desde, tA.hasta), obj = peldano(iA).carga;
      if (c === null || !obj || c / obj < DESCARGA_FIJA) return false;
    }
    return true;
  }
  /* el peldaño que toca en un hueco del calendario: la cola del pase, salvo
     que la descarga se quede en su fecha */
  function idxHueco(t) {
    var f = firmaHueco();
    if (f !== memoFirma) { memoHueco = {}; memoFirma = f; }
    if (memoHueco[t.desde] !== undefined) return memoHueco[t.desde];
    var des = desfaseHasta(t.desde), r = t.i + des;
    if (des < 0) {
      if (descargaFija(t)) r = t.i;
      else {
        for (var j = 1; j <= -des && j <= t.i; j++) {
          var tD = huecoRampa(t.i - j);
          if (desfaseHasta(tD.desde) <= -j && descargaFija(tD)) { r = t.i + des - 1; break; }
        }
      }
    }
    memoHueco[t.desde] = r;
    return r;
  }
  /* LA CARGA DEL PELDAÑO EN EL HUECO DONDE CAE (1-oct-2026). La semana 1 dura
     diez días (arrancó un viernes) y su 196 es para diez. Si el pase la hace
     repetir en un hueco de siete, pedir 196 en siete días era pedir MÁS que la
     semana 2 (160): repetir salía más duro que subir. Se ajusta a los días. */
  function diasHueco(i) {
    return (i === 0) ? (diasEntre(P.rampa[0].desde, P.rampa[0].hasta) + 1) : 7;
  }
  function cargaHueco(ix, i) {
    var c = peldano(ix).carga, dP = diasHueco(ix), dH = diasHueco(i);
    return dP === dH ? c : Math.round(c * dH / dP);
  }

  /* la nota que se enseña: la que viaja siempre; la de fecha, sólo en su hueco */
  function notaDe(p, enSuFecha) {
    return [p.nota, enSuFecha ? p.notaFecha : ""].filter(function (x) { return !!x; }).join(". ");
  }

  function semanaDe(iso) {
    var t = tramoNatural(iso);
    if (!t) return null;
    var des = desfaseHasta(t.desde), ix = idxHueco(t), p = peldano(ix);
    return { n: p.n, desde: t.desde, hasta: t.hasta, carga: cargaHueco(ix, t.i), talla: p.talla,
             /* la nota que viaja va siempre; la atada a una fecha, sólo si la
                semana cae en su hueco del calendario original */
             nota: notaDe(p, ix === t.i), criterio: p.criterio,
             natural: peldano(t.i).n, desfase: des, idx: ix,
             descargaFija: des < 0 && ix === t.i };
  }

  function tallaDe(sem) { return ent().talla[sem.desde] || sem.talla; }

  /* LA SALIDA LARGA NO SE PROGRAMA. Carlos, 23-sep-2026: «la actividad larga
     tampoco va a seguir un plan fijo… pueden ser 4 seguidas de montaña,
     alternancia, solo bici. Depende de los planes que aparezcan. Igual un día
     sale un fin de semana en montaña y se hacen dos rutas».
     Así que aquí no se dice qué hacer: se dice lo que hay, y el domingo el pase
     mira lo que costó y ajusta la semana siguiente. Antes esto alternaba monte y
     bici por si el número de semana era par — que además ni alternaba, porque las
     descargas son todas pares y se saltan. Fuera. */
  function textoDiaGrande(sem) {
    var o = (P.salidaLarga && P.salidaLarga.texto) || "Salida larga, la que surja";
    var r = P.salidaLarga && P.salidaLarga.orientacion;
    if (r) for (var i = 0; i < r.length; i++) if (sem.n <= r[i].hasta) return o + " · " + r[i].texto;
    return o;
  }

  /* RECUPERADA el 23-sep-2026. La publicación de las 9:41 de esa mañana borró esta
     función dejando los SIETE sitios que la llaman, y la app dejó de arrancar: como
     `htmlPortada` la usa, petaba al montar la portada y no había ni vídeo ni botón
     «Entrar». Restaurada literal desde la copia de las 8:04 que guarda el buzón; el
     diff de funciones confirma que fue lo ÚNICO que se perdió en esa publicación. */
  /* ==================== EL BOLSILLO DE LA SEMANA Y SU REPARTO ====================
     El plan dice QUÉ BLOQUES tiene la semana y cuánto pesa cada uno; los días
     los pone Carlos. Los tamaños salen del objetivo de esa semana, que es la
     regla 3 de la rampa —«las sesiones se escalan desde el objetivo»— y llevaba
     desde el 23 de septiembre escrita y sin hacer.
     (Carlos, 24-sep-2026.) */
  /* ==================== LA SALIDA LARGA, DECLARADA ====================
     El plan propone un modo y unas horas; Carlos los cambia si sabe a dónde va.
     Con eso se calcula lo que paga el bloque, y los cinco rodillos se dimensionan
     con lo que queda. Es la regla que él pidió: «el bloque de montaña o outdoor se
     puede poner como estimación y en función de eso repartir los otros cinco».
     (24-sep-2026.) */
  function cfgLargo() { return (P.bolsillo && P.bolsillo.largo) || {}; }

  function modoLargo(id) {
    var ms = cfgLargo().modos || [], i;
    for (i = 0; i < ms.length; i++) if (ms[i].id === id) return ms[i];
    for (i = 0; i < ms.length; i++) if (ms[i].id === cfgLargo().pordefecto) return ms[i];
    return ms[0] || null;
  }

  function topeLargo(m) {
    var c = cfgLargo();
    return (m && m.topeHoras) || c.topeHoras || 6;
  }

  /* lo que paga una salida: horas por el ritmo MEDIDO de ese terreno */
  function puntosLargo(m, horas) {
    if (!m || !(horas > 0) || !(m.ph > 0)) return 0;
    return Math.round(horas * m.ph);
  }

  /* LAS HORAS QUE LA APP PROPONE: las que hacen falta para pagar su trozo del
     presupuesto de bici en ese terreno, redondeadas a media hora, con su tope y
     con un suelo de una hora —una salida larga de media hora no es una salida.
     En montaña el tope muerde casi siempre, y ahí está la gracia: la salida paga
     lo que paga y lo que falte se lo comen los rodillos. Es lo que Carlos eligió
     con las dos opciones delante y los números a la vista. */
  function horasPropuestas(m, ptsBici) {
    var tope = topeLargo(m);
    if (!m || !(m.ph > 0)) return Math.min(2, tope);
    var h = Math.round((ptsBici * (cfgLargo().cuota || 0.30) / m.ph) * 2) / 2;
    if (!(h >= 1)) h = 1;
    return Math.min(h, tope);
  }

  /* las horas que se pueden elegir para un modo: de 1 h a su tope, de media en
     media. La montaña tiene el mismo tope que lo demás; el rodillo, tres horas. */
  function horasPosibles(m) {
    var out = [], tope = topeLargo(m), h;
    for (h = 1; h <= tope + 0.001; h += 0.5) out.push(Math.round(h * 2) / 2);
    return out;
  }

  /* lo declarado para una semana, o la propuesta si no hay nada declarado */
  /* 4-oct-2026: el reparto bici/caminar va POR FECHA. Desde la semana 3 los
     paseos de relax salen de la carga y todo el presupuesto es bici
     (`bolsillo.cuotaDesde` en datos/plan.js). Las semanas viejas no cambian. */
  function cuotaBiciDe(sem) {
    var B0 = P.bolsillo || {}, c = B0.cuota || {}, cd = B0.cuotaDesde || {};
    Object.keys(cd).sort().forEach(function (f) { if (sem && sem.desde >= f) c = cd[f]; });
    return (c && typeof c.bici === "number") ? c.bici : 0.85;
  }

  function largoDe(sem) {
    var g = (ent().largo || {})[sem.desde];
    var m = modoLargo(g && g.modo);
    if (!m) return null;
    var ptsBici = (sem.carga || 0) * cuotaBiciDe(sem);
    var horas = (g && g.horas > 0) ? Math.min(g.horas, topeLargo(m)) : horasPropuestas(m, ptsBici);
    return { modo: m, horas: horas, pts: puntosLargo(m, horas), suyo: !!(g && g.modo) };
  }

  function ponerLargo(sem, modo, horas) {
    var e = ent();
    if (!modo) delete e.largo[sem.desde];
    else e.largo[sem.desde] = { modo: modo, horas: horas || 0 };
    cacheBolsillo = {};
    A.guardar("entreno");
  }

  var cacheBolsillo = {};
  /* el bloque que se está moviendo: { desde, bid }. Dos toques —el bloque y
     luego el día— en vez de arrastrar, que en el móvil es un suplicio. */
  var bloqueSel = null;

  /* El nombre corto que cabe en la casilla de un día.
     Los bloques de una semana ESCRITA A MANO conservan su propio texto —hasta
     la primera coma—, que es como se leía la tira antes: «Fuerza A»,
     «Caminar a buen paso», «Descanso». Los que genera la rampa sí se abrevian,
     porque son siempre los mismos cuatro. */
  function cortoBloque(s) {
    if (s.corto) return s.corto + (s.min >= 120 ? " " + horasTxt(Math.round(s.min / 30) / 2) : (s.min ? " " + s.min + "'" : ""));   // v696: las sesiones de la semana del simulador
    if (s.dia) {
      var t = String(s.t || "").split(",")[0];
      return t + (s.min ? " " + s.min + "'" : "");
    }
    var n = s.largo ? "Larga"
      : (s.fam === "bici" ? "Bici"
      : (s.fam === "caminar" ? "Andar"
      : (s.fam === "fuerza"
          ? ("Fza " + String(s.t).replace(/^fuerza\s*/i, "").split(/[,\s]/)[0]).replace(/\s+$/, "")
          : s.t.split(" ")[0])));
    /* A PARTIR DE DOS HORAS, EN HORAS. La salida larga salía como «360'» y eso
       no lo lee nadie de un vistazo en una casilla del tablero. */
    if (s.min >= 120) return n + " " + horasTxt(Math.round(s.min / 30) / 2);
    return n + (s.min ? " " + s.min + "'" : "");
  }

  function bolsilloDe(sem) {
    var B = P.bolsillo;
    if (!B || !sem || !sem.desde) return null;
    var gL = (ent().largo || {})[sem.desde];
    var clave = sem.desde + "|" + sem.carga + "|" + tallaDe(sem) +
                "|" + (gL ? gL.modo + ":" + gL.horas : "-") +
                "|" + firmaNoHabil(sem);
    if (cacheBolsillo[clave]) return cacheBolsillo[clave];

    var rit = P.ritmos || {}, out = [], num = 0;

    /* LAS SEMANAS ESCRITAS A MANO TAMBIÉN SON BLOQUES  ·  24-sep-2026
       Los diez días del 18 al 27 de septiembre están escritos uno a uno en
       `excepciones`: el corticoide, sin bici, a pie. Si el bolsillo los pisara
       con lo que manda la rampa, la semana dejaría de ser la que el plan dice.
       Pero tampoco tiene sentido que sean lo único de la app que no se puede
       mover. Así que el bolsillo de esas semanas se hace CON ESAS MISMAS
       LÍNEAS: dicen exactamente lo mismo, y cada una se queda de partida en su
       día, pero ya se pueden arrastrar como las demás. */
    var conMano = [], fx = sem.desde;
    while (fx <= sem.hasta) {
      if ((P.excepciones || {})[fx]) conMano.push(fx);
      fx = U.sumarDias(fx, 1);
    }
    if (conMano.length) {
      conMano.forEach(function (d) {
        (P.excepciones[d] || []).forEach(function (x) {
          out.push({ id: "b" + num, t: x.t, min: x.min, fam: familia(x.t), dia: d });
          num++;
        });
      });
      cacheBolsillo[clave] = out;
      return out;
    }
    var vBici = (rit.bici && rit.bici.v) || 45, vCam = (rit.caminar && rit.caminar.v) || 25;

    /* ===== LA IDENTIDAD DE UN BLOQUE ES LO QUE ES, NO SU SITIO EN LA COLA =====
       1-oct-2026. Es el fallo que Carlos vio como «se ha cambiado solo… ha
       cambiado los entrenamientos de fuerza», y costó media tarde encontrarlo
       porque no lo provoca nada que él haga.

       Hasta hoy el id era `b0, b1, b2…`: el número de orden en que se generan,
       que es salida, rodillos, caminatas y LA FUERZA AL FINAL. Y la colocación
       en días se guarda por ese id, en `ent().reparto`.

       Así que bastaba con que apareciera un rodillo más —medido: con 7 días
       hábiles y salida de 35 puntos, al pasar la carga de 160 a 165 los rodillos
       van de 3 a 4— para que todo lo de detrás se corriera un puesto. El día que
       guardaba «b4 = Fuerza A» pasaba a tener el rodillo nuevo, Fuerza A
       aterrizaba en el día de Fuerza B, y B en el de C. Nadie había tocado nada.
       Y la fuerza se llevaba SIEMPRE el golpe, por ir la última de la fila.

       Ahora cada bloque se llama por lo que es: `largo`, `rod-1`, `cam-2`,
       `fza-A`. Un rodillo que aparece o desaparece ya no mueve a los demás, y
       Fuerza B se queda donde tú la pusiste.

       `idv` es el id viejo, y sólo vive para que `migrarIdsBloques` pueda
       traducir lo que ya estaba guardado. */
    function idEstable(fam, texto, i, extra) {
      if (extra && extra.largo) return "largo";
      /* la fuerza diaria repite rutina en la semana: A-1 y A-2 no pueden compartir id */
      if (fam === "fuerza" && extra && extra.fz) return "fza-" + extra.fz;
      if (fam === "fuerza") {
        var letra = String(texto).replace(/^fuerza\s*/i, "").split(/[,\s]/)[0];
        if (letra) return "fza-" + letra.toUpperCase();
      }
      var raiz = fam === "bici" ? "rod" : (fam === "caminar" ? "cam" : fam);
      return raiz + "-" + (i + 1);
    }
    function mete(fam, texto, n, min, extra) {
      for (var i = 0; i < n; i++) {
        var b = { id: idEstable(fam, texto, i, extra), idv: "b" + num,
                  t: texto, min: min, fam: fam };
        num++;
        if (extra) for (var k in extra) if (extra.hasOwnProperty(k)) b[k] = extra[k];
        out.push(b);
      }
    }
    /* cuántos bloques y de cuánto, para gastar `pts` sin pasar del máximo por
       bloque ni bajar del mínimo. Si no llega ni para uno del mínimo, cero. */
    /* CUÁNTOS BLOQUES Y DE CUÁNTO. Se prefieren MUCHOS bloques medianos a
       pocos largos: la semana que pidió Carlos son cinco rodillos, no uno de
       dos horas y media. Así que se hacen tantos como quepan a la duración
       mínima, con el tope de `cfg.n`, y los minutos se reparten entre ellos.
       En las semanas bajas salen menos bloques, y van apareciendo según sube
       el objetivo hasta llegar a los cinco. */
    /* CUÁNTOS DÍAS HAY PARA REPARTIR. Con días no hábiles marcados, mantener los
       cinco rodillos sería meter dos en el mismo día una y otra vez. Se hacen
       menos bloques y más largos, que es lo coherente con repartir toda la carga
       en menos días. (24-sep-2026.) */
    var nHab = Math.max(1, diasHabilesDe(sem).length);

    function trocear(pts, ph, cfg, tope) {
      if (!(pts > 0) || !ph) return { n: 0, min: 0 };
      var minT = pts / ph * 60;
      /* LO QUE SOBRA NO SE TIRA. Antes, si el resto no llegaba al bloque mínimo
         se perdía entero: Carlos probó la semana del 28 con dos horas de puerto,
         sobraban 35 minutos de rodillo y la app le quitaba TODA la bici de
         diario. Ahora, si pasa del `suelo`, se hace un bloque corto. */
      if (minT < cfg.min) {
        if (cfg.suelo && minT >= cfg.suelo) return { n: 1, min: Math.round(minT / 5) * 5 };
        return { n: 0, min: 0 };
      }
      var maxN = Math.min(cfg.n, tope || cfg.n);
      var n = Math.max(1, Math.min(maxN, Math.floor(minT / cfg.min)));
      var m = Math.round(minT / n / 5) * 5;
      if (m > cfg.max) m = cfg.max;
      if (m < cfg.min) m = cfg.min;
      return { n: n, min: m };
    }

    var carga = sem.carga || 0;
    var ptsBici = carga * cuotaBiciDe(sem);
    var ptsCam = carga - ptsBici;

    /* EL LARGO SE SIRVE PRIMERO Y CON SU PRECIO MEDIDO. Ya NO está fuera de la
       carga —Carlos, 24-sep-2026: «si un sábado me machaco con la bici es carga,
       quiera o no»— y ya NO se paga a ritmo de bici: se declara el modo y las
       horas, y la fórmula medida dice lo que vale. Los rodillos se dimensionan
       con lo que quede, que es lo que él pidió.
       El caso duro y elegido a sabiendas: seis horas de montaña pagan ~137 de los
       595 puntos de bici de la semana 27, así que quedan 458 para los rodillos y
       la semana se va a más de veinte horas. Se le puso delante con los números
       y eligió repartirlo todo. */
    /* ===== LAS SESIONES QUE DE VERDAD ESTAN EN ZWIFT  ·  16-nov-2026 =====
       Carlos, mirando El Plan y Zwift a la vez: «si miras el plan hay bloques
       de 45 minutos, en zwift son de 55 minutos, 35 minutos».

       Habia DOS planes a la vez. La formula de aqui abajo repartia el
       presupuesto de la rampa en bloques iguales (5 rodillos de 45'), y la
       revision del domingo escribia en los .zwo otra cosa (3 de 55', uno de
       35' y el largo). Los totales cuadraban —240 contra 237— pero ni los
       minutos ni el numero de sesiones, asi que cada dia salia «por encima»
       aunque hubiera hecho exactamente lo que tocaba.

       Ahora `zwift/generar_zwift.py` escribe `datos/semana-zwift.js` cada vez
       que monta los KHB, y si ese fichero es de ESTA semana, manda el. Si no
       lo hay, o es de otra semana, se calcula como siempre: la formula sigue
       siendo la red de seguridad.

       Los ids son los mismos que da `idEstable` (`largo`, `rod-1`…), asi que
       el reparto de dias que Carlos ya tenia hecho no se mueve. La fuerza NO
       entra aqui: la sigue poniendo la plantilla, mas abajo. */
    var SZ = global.SEMANA_ZWIFT;
    if (SZ && SZ.desde === sem.desde && SZ.sesiones && SZ.sesiones.length) {
      SZ.sesiones.forEach(function (x) {
        /* 29-nov-2026 (v696, Carlos: «no ha modificado el plan de la semana que viene»):
           cada sesión trae su DÍA del plan y su nombre corto («🏁 Carrera»). Con el
           día, la app la coloca donde dice la revisión y no por el orden de siempre. */
        out.push({ id: x.id, idv: "b" + num, t: x.t, min: x.min,
                   fam: x.fam || "bici", pts: x.pts, largo: !!x.largo, zwift: true,
                   dia: x.dia || undefined, corto: x.corto || undefined });
        num++;
      });
    } else {
      var L = largoDe(sem);
      var ptsLargo = 0;
      /* SI NO HAY SALIDA NI RODILLO LARGO no se mete bloque: el presupuesto entero
         se reparte entre los rodillos de diario. */
      if (L && L.modo.fam) {
        ptsLargo = L.pts;
        var minLargo = Math.max(15, Math.round(L.horas * 60 / 5) * 5);
        /* `pts` es su precio propio, que costeSesion respeta. Conserva la familia
           «bici» para el color y el reparto, y la marca `largo` para que al buscarle
           actividad medida le valga igual una ruta de monte que un rodillo. */
        mete("bici", L.modo.fam === "rodillo" ? "Rodillo largo" : B.textos.largo,
             1, minLargo, { largo: true, pts: ptsLargo, modo: L.modo.id });
      }

      /* el largo, si lo hay, ya ocupa un día: a los rodillos les quedan nHab-1 */
      var topeRod = Math.max(1, nHab - (ptsLargo > 0 ? 1 : 0));
      /* el mínimo del rodillo va por fecha (4-oct-2026): las semanas pasadas no se rehacen */
      var cfgRod = {}, kR, mdR = B.rodillo.minDesde || {};
      for (kR in B.rodillo) if (B.rodillo.hasOwnProperty(kR)) cfgRod[kR] = B.rodillo[kR];
      Object.keys(mdR).sort().forEach(function (f) { if (sem.desde >= f) cfgRod.min = mdR[f]; });
      var rod = trocear(Math.max(0, ptsBici - ptsLargo), vBici, cfgRod, topeRod);
      mete("bici", B.textos.rodillo, rod.n, rod.min);
      var cam = trocear(ptsCam, vCam, B.caminata, nHab);
      mete("caminar", B.textos.caminata, cam.n, cam.min);
    }
    /* la fuerza NO se recorta por días: comparte día con el rodillo sin problema,
       que es lo que hacen las plantillas de siempre. */
    /* LA FUERZA POR FECHA (27-oct-2026). Desde el 2-nov va de lunes a viernes,
       pegada a la bici, y las tres rutinas se turnan sin reiniciar la semana:
       la semana 7 abre con A, la 8 con C, la 9 con B… (5 bloques por semana
       sobre 3 rutinas). Las semanas anteriores siguen con su A, B, C. */
    var cfgF = {}, kF, fdF = B.fuerzaDesde || {};
    for (kF in B.fuerza) if (B.fuerza.hasOwnProperty(kF)) cfgF[kF] = B.fuerza[kF];
    Object.keys(fdF).sort().forEach(function (f) {
      if (sem.desde >= f) { cfgF.desdeFecha = f; for (var k2 in fdF[f]) if (fdF[f].hasOwnProperty(k2)) cfgF[k2] = fdF[f][k2]; }
    });
    if (cfgF.diaria && cfgF.turno && cfgF.turno.length) {
      /* semanas de calendario desde que empezó el turno (no el número del plan, que
         se mueve con el desfase) */
      var semT = Math.round((new Date(sem.desde + "T12:00:00") - new Date(cfgF.desdeFecha + "T12:00:00")) / 604800000);
      var nT = cfgF.turno.length, arranque = ((semT * cfgF.n) % nT + nT) % nT;
      var vistas = {};
      for (var iF = 0; iF < cfgF.n; iF++) {
        var nomF = cfgF.turno[(arranque + iF) % nT];
        var letraF = String(nomF).replace(/^fuerza\s*/i, "").split(/[,\s]/)[0].toUpperCase();
        vistas[letraF] = (vistas[letraF] || 0) + 1;
        mete("fuerza", nomF, 1, cfgF.min, { diaria: true, orden: iF, fz: letraF + "-" + vistas[letraF] });
      }
    } else {
      (cfgF.nombres || []).slice(0, cfgF.n).forEach(function (nom) {
        mete("fuerza", nom, 1, cfgF.min);
      });
    }

    cacheBolsillo[clave] = out;
    return out;
  }

  function diasDe(sem) {
    var out = [], f = sem.desde;
    while (f <= sem.hasta) { out.push(f); f = U.sumarDias(f, 1); }
    return out;
  }

  /* ==================== LOS DÍAS NO HÁBILES  ·  24-sep-2026 ====================
     Carlos: «si no hay salida y no puedo moverla de día que reparta esa carga en
     los cinco días disponibles. Y esta frase trae una mejora: marcar días como no
     hábiles por la razón que sea». Y luego: «o cuentan como descanso o se pueden
     clasificar así».

     Así que un día no hábil ES DESCANSO: no se le pone nada y no cuenta como
     incumplido. La carga de la semana NO baja —decisión suya, la misma que tomó
     con la salida larga—: se reparte entre los días que queden, aunque salgan
     sesiones largas. Si marca el sábado y el domingo, los cinco de diario cargan
     con todo.

     MOTIVOS: son etiquetas, no reglas. Ninguno cambia el cálculo; están para que
     dentro de un mes se sepa por qué aquella semana fue rara. */
  var MOTIVOS_NOHABIL = [
    { id: "viaje",   n: "Viaje" },
    { id: "social",  n: "Compromiso" },
    { id: "trabajo", n: "Trabajo" },
    { id: "medico",  n: "Médico" },
    { id: "otro",    n: "Otra cosa" }
  ];

  function noHabilDe(iso) { return ent().noHabil[iso] || null; }

  /* DÍA DE VIAJE  ·  v555, 19-oct-2026. Carlos: «marco los días como viaje y esa
     mañana no se pide ni tensión, ni ECG, ni peso, ni medidas»; el tensiómetro
     es mucho trasto para llevarlo. Vale el «no disponible» con motivo «Viaje»
     o la ficha «Viaje» de «¿Algo que haya afectado hoy?». La recogida de la nube
     (v20) lee lo mismo del estado y no lo pide en la lista de la mañana. */
  function diaDeViaje(iso) {
    var n = noHabilDe(iso);
    if (n && n.m === "viaje") return true;
    var o = (ent().obs || {})[iso];
    return !!(o && (o.m || []).indexOf("viaje") >= 0);
  }

  function ponerNoHabil(iso, motivo) {
    var e = ent();
    var antes = e.noHabil[iso] || null;
    if (motivo) e.noHabil[iso] = { m: motivo, t: Date.now() };
    else delete e.noHabil[iso];
    /* SELLAR TAMBIÉN EL QUITAR  ·  6-oct-2026. Carlos: «quitado el día no
       disponible... sale guardando mucho tiempo, y una vez guardado vuelve el
       día no disponible».

       Es el mismo agujero que el de la bandeja, en otro campo: quitar la marca
       BORRA la clave, y la fusión con el repositorio suma las claves de los dos
       lados, así que lo borrado aquí volvía de allí. Un borrado no se puede
       contar si no queda constancia de él; por eso la hora se apunta en las dos
       operaciones, poner y quitar, y la fusión mira esa hora. */
    if (!e.noHabilSello) e.noHabilSello = {};
    e.noHabilSello[iso] = new Date().toISOString();
    cacheBolsillo = {};
    /* AL DESMARCAR, LO QUE SE FUE VUELVE  ·  28-sep-2026.
       Carlos marcó sin querer el domingo 27 como no disponible: la caminata de
       65' se fue a otro día y al desmarcarlo no volvió. Ahora al marcar se
       apunta QUÉ se movió (`mov`), y al desmarcar se devuelve. */
    if (!motivo) {
      var nDev = restaurarDia(iso, antes && antes.mov);
      if (nDev && U.toast) U.toast(nDev === 1 ? "1 bloque devuelto a su día" : nDev + " bloques devueltos a su día");
      A.guardar("entreno");
      return;
    }
    /* AL MARCARLO, LOS BLOQUES DE ESE DÍA SE RECOLOCAN SOLOS. Es lo que eligió
       Carlos: la app los reparte en los días hábiles que queden y él retoca lo que
       no le cuadre. Se guarda el reparto entero para que el movimiento sea real y
       no una recolocación que se rehace distinta en cada pintada. */
    var sem = semanaDe(iso);
    if (motivo && sem) {
      var b = bolsilloDe(sem) || [], mapa = repartoDe(sem) || {}, movidos = 0;
      var mov = [];
      b.forEach(function (x) {
        if (mapa[x.id] !== iso) return;
        var d = mejorDiaPara(sem, mapa, x);
        mapa[x.id] = d;
        mov.push(x.id);
        if (d) movidos++;
      });
      e.noHabil[iso].mov = mov;
      repartoGuardado()[sem.desde] = mapa;
      sellarReparto(sem.desde);
      if (movidos && U.toast) U.toast(movidos === 1 ? "1 bloque movido" : movidos + " bloques movidos");
    }
    A.guardar("entreno");
  }

  /* Devuelve a su día los bloques que se le quitaron al marcarlo no disponible.
     Si se sabe cuáles (`ids`, apuntados desde el 28-sep), esos. Si no —marcas
     de antes de este arreglo—, los que el reparto de partida pone en ese día. */
  function restaurarDia(iso, ids) {
    var sem = semanaDe(iso);
    if (!sem) return 0;
    var b = bolsilloDe(sem) || [];
    if (!b.length) return 0;
    var mapa = repartoDe(sem) || {}, n = 0, quiere = {};
    if (ids && ids.length) ids.forEach(function (id) { quiere[id] = true; });
    else {
      var prop = repartoPropuesto(sem, b);
      b.forEach(function (x) { if (prop[x.id] === iso) quiere[x.id] = true; });
    }
    b.forEach(function (x) {
      if (quiere[x.id] && mapa[x.id] !== iso) { mapa[x.id] = iso; n++; }
    });
    if (n) { repartoGuardado()[sem.desde] = mapa; sellarReparto(sem.desde); }
    return n;
  }

  /* Lo que tiene un día, para preguntar antes de quitárselo. */
  function bloquesDeDia(iso) {
    var sem = semanaDe(iso);
    if (!sem) return [];
    var b = bolsilloDe(sem) || [], mapa = repartoDe(sem) || {};
    return b.filter(function (x) { return mapa[x.id] === iso; });
  }

  /* ¿DE VERDAD?  ·  28-sep-2026. Marcar un día no disponible le quita el plan,
     y la × está pegada a la fecha: se pulsa sin querer. Se pregunta siempre. */
  function confirmaNoHabil(iso) {
    var bl = bloquesDeDia(iso), d = U.desdeISO(iso);
    var txt = "¿Marcar el " + DIA_LARGO[d.getDay()] + " " + U.etiquetaFecha(iso) + " como NO DISPONIBLE?";
    if (bl.length) {
      txt += "\n\nSe quitará el plan de ese día: " +
        bl.map(function (x) { return cortoBloque(x); }).join(", ") +
        ".\nLa app lo pasará a otros días de la semana. Si luego lo desmarcas, vuelve.";
    } else {
      txt += "\n\nEse día no tiene nada planificado.";
    }
    return window.confirm(txt);
  }

  function diasHabilesDe(sem) {
    return diasDe(sem).filter(function (f) { return !noHabilDe(f); });
  }

  /* los días no hábiles de una semana, para la clave de caché del bolsillo */
  function firmaNoHabil(sem) {
    var o = [];
    diasDe(sem).forEach(function (f) { var n = noHabilDe(f); if (n) o.push(f + ":" + n.m); });
    return o.join(",");
  }

  /* ==================== QUITAR UN BLOQUE CON MOTIVO ====================
     Carlos, 23-sep-2026: «lo de quitar un bloque con motivo está bien para saber
     y registrar qué pasó después, pero a nivel de cumplimiento sería un
     incumplimiento igual». Eso es exactamente lo que hace: guarda el porqué y
     cuenta como no hecho. No es una forma de salvar la semana. */
  var MOTIVOS_BLOQUE = [
    { id: "tiempo",    n: "El tiempo" },
    { id: "cansancio", n: "Cansado" },
    { id: "molestia",  n: "Molestia" },
    { id: "agenda",    n: "No me dio la vida" },
    { id: "otro",      n: "Otra cosa" }
  ];

  function quitadosDe(sem) {
    var q = ent().quitados[sem.desde];
    if (!q) { q = {}; ent().quitados[sem.desde] = q; }
    return q;
  }

  function quitadoDe(sem, bid) { return quitadosDe(sem)[bid] || null; }

  function ponerQuitado(sem, bid, motivo) {
    var q = quitadosDe(sem);
    if (motivo) q[bid] = { m: motivo, t: Date.now() };
    else delete q[bid];
    A.guardar("entreno");
  }

  /* El reparto de partida: lo gordo separado y el último día de la semana
     libre. Si no toca nada, la semana funciona igual que antes. */
  function repartoPropuesto(sem, b) {
    /* SOLO EN DÍAS HÁBILES. Un día marcado como no hábil es descanso y no recibe
       nada; su carga se la reparten los que quedan. (24-sep-2026.) */
    var dias = diasHabilesDe(sem);
    if (!dias.length) dias = diasDe(sem);            // semana entera bloqueada: no se pierde nada
    var n = dias.length, mapa = {};
    var huecos = Math.max(1, n - 1);                 // el último día se deja libre
    var ordRod = [0, 3, 1, 4, 2, 5], ordCam = [2, 5, 1, 4, 0, 3], ordFue = [0, 3, 1];
    var iR = 0, iC = 0, iF = 0, huerfanos = [];
    /* M5 · 10-oct-2026: con el orden fijo [0, 3, 1] la Fuerza A caía el lunes
       y la C el martes TODAS las semanas, y la propia app avisaba «dos días
       seguidos de fuerza». Ahora la fuerza busca, por orden, el primer día que
       no tenga ya fuerza ni la tenga al lado; si no hay, el orden de siempre. */
    var diasFuerza = {};
    function diaParaFuerza() {
      var cand = [0, 2, 4, 1, 3, 5];
      for (var q = 0; q < cand.length; q++) {
        var d = dias[cand[q] % huecos];
        if (!d || diasFuerza[d]) continue;
        if (diasFuerza[U.sumarDias(d, -1)] || diasFuerza[U.sumarDias(d, 1)]) continue;
        return d;
      }
      return dias[ordFue[iF % ordFue.length] % huecos];
    }
    b.forEach(function (x) {
      /* si el bloque viene de una línea escrita a mano, arranca en SU día */
      if (x.dia && !noHabilDe(x.dia)) { mapa[x.id] = x.dia; if (x.fam === "fuerza") diasFuerza[x.dia] = 1; return; }
      /* SI SU DÍA SE HA MARCADO COMO NO DISPONIBLE no entra en el reparto por
         orden —que va por índices y en una semana larga puede caer en un día ya
         pasado—: se aparta y al final se le busca el hueco que menos carga lleve
         de hoy en adelante. */
      if (x.dia) { huerfanos.push(x); return; }
      if (x.largo) { mapa[x.id] = dias[Math.max(0, n - 2)]; return; }
      if (x.fam === "caminar") { mapa[x.id] = dias[ordCam[iC++ % ordCam.length] % huecos]; return; }
      /* fuerza diaria: un bloque por día, de lunes a viernes, en su orden. Se
         salta el día del largo (n-2) para no cargar el sábado. */
      if (x.fam === "fuerza" && x.diaria) {
        var sitios = dias.filter(function (d, k) { return n < 3 || k !== n - 2; });
        var dD = sitios[(x.orden || 0) % sitios.length];
        mapa[x.id] = dD; diasFuerza[dD] = 1; return;
      }
      if (x.fam === "fuerza") { var dF = diaParaFuerza(); iF++; mapa[x.id] = dF; diasFuerza[dF] = 1; return; }
      mapa[x.id] = dias[ordRod[iR++ % ordRod.length] % huecos];
    });
    huerfanos.forEach(function (x) { mapa[x.id] = mejorDiaPara(sem, mapa, x); });
    return mapa;
  }

  /* LA SALIDA DE LA SEMANA, A LA VISTA Y EDITABLE.
     Antes aquí salía una orientación fija por número de semana —«monte de 15-18
     km, o bici de 60-70»— que no dependía de nada y no servía para calcular.
     Ahora se declara y de ahí salen los cinco rodillos. */
  /* ==================== EL BALANCE DE LA SEMANA (3-oct-2026) ====================
     Carlos: «en cada semana se podría poner información de la nutrición media
     lograda esa semana y las kcal de ejercicio hecho, el déficit calórico
     conseguido y con la media de peso de 7 días hacer una valoración respecto la
     semana anterior. Mientras la semana no esté acabada el valor es variable;
     cuando acabe la semana se fija». Es «una estadística rápida para ir hacia
     atrás en el plan y ver cómo cumplimos los objetivos de déficit calórico y si
     se correspondió con pérdida de peso». NADA MÁS: rechazó cintura, magra, sal…

     Sus reglas: si no están apuntados los 7 días de comida se avisa de cuántos
     faltan, sale igual el ejercicio hecho, el déficit dice «no se puede
     calcular» y el peso sigue saliendo. Con la semana en curso sólo cuentan
     como «faltan» los días ya pasados; hoy no se juzga.

     Un día está APUNTADO si se cerró a mano o si tiene todo lo planificado
     marcado como comido. El déficit es lo gastado (gasto de base + ejercicio
     medido entero + lo apuntado a mano al 70 %, como en todo el plan; lo
     PREVISTO no cuenta: no se hizo) menos lo comido.

     Se FIJA como el pase: semana cerrada, tres días de margen para que lleguen
     los datos, los del reloj hasta el domingo y la app ya sincronizada. */
  function diaComidaApuntada(f) {
    if (A.diaCerrado && A.diaCerrado(f)) return true;
    return !!(A.hayComidoAlgo && A.hayComidoAlgo(f) && A.sinMarcar && A.sinMarcar(f) === 0);
  }
  function pesoMedio(desde, hasta) {
    /* baja · 10-oct-2026: también los pesos tecleados a mano en la app; si el
       mismo día hay los dos, manda el de la báscula */
    var d = (Salud.datos && Salud.datos.dias) || {}, s = 0, n = 0, aMano = {};
    ((A.estado && A.estado.pesos) || []).forEach(function (p) {
      if (p && p.f && typeof p.kg === "number") aMano[p.f] = p.kg;
    });
    for (var f = desde; f <= hasta; f = U.sumarDias(f, 1)) {
      var x = d[f];
      if (x && typeof x.peso === "number") { s += x.peso; n++; }
      else if (typeof aMano[f] === "number") { s += aMano[f]; n++; }
    }
    return n ? { v: s / n, n: n } : null;
  }
  function calcBalanceSemana(lunes) {
    var hoy = U.hoyISO(), dom = U.sumarDias(lunes, 6);
    var c = (A.estado && A.estado.config) || {};
    var dev = typeof c.devolucionEjercicio === "number" ? c.devolucionEjercicio : 0.70;
    var r = { cerrada: dom < hoy, pasados: 0, faltan: 0, apuntados: 0, ej: 0,
              com: null, deficit: null, deficitObj: null, peso: null, pesoAnt: null,
              ritmo: ((A.estado && A.estado.perfil) || {}).ritmo || 0 };
    var tk = 0, tp = 0, tg = 0, th = 0, gasto = 0, comido = 0;
    for (var i = 0; i < 7; i++) {
      var f = U.sumarDias(lunes, i);
      if (f > hoy) break;
      var k = A.kcalPorProcedencia(f);
      r.ej += (k.real || 0) + (k.apuntado || 0);
      if (f === hoy) continue;                       // hoy todavía no ha terminado
      r.pasados++;
      if (!diaComidaApuntada(f)) { r.faltan++; continue; }
      r.apuntados++;
      var n = A.nutrDia(f, true);
      tk += n.k; tp += n.p; tg += n.g; th += n.h;
      gasto += A.gastoBase() + (k.real || 0) + (k.apuntado || 0) * dev;
      comido += n.k;
    }
    if (r.apuntados) r.com = { k: tk / r.apuntados, p: tp / r.apuntados, g: tg / r.apuntados, h: th / r.apuntados };
    r.sinPerfil = !(A.tmb && A.tmb() > 0);           // sin edad, altura y peso no hay gasto que restar
    if (r.pasados && !r.faltan && !r.sinPerfil) {
      r.deficit = gasto - comido;
      r.deficitObj = A.deficitDiario() * r.pasados;
    }
    r.peso = pesoMedio(lunes, dom < hoy ? dom : hoy);
    r.pesoAnt = pesoMedio(U.sumarDias(lunes, -7), U.sumarDias(lunes, -1));
    return r;
  }
  function balanceSemana(lunes) {
    var e = ent();
    if (!e.balance) e.balance = {};
    var hoy = U.hoyISO(), dom = U.sumarDias(lunes, 6);
    if (e.balance[lunes] && e.balance[lunes].fijo) return e.balance[lunes];
    var r = calcBalanceSemana(lunes);
    if (dom < hoy && hoy > U.sumarDias(dom, 3) && datosCubren(dom) && estadoAlDia() && !r.sinPerfil) {
      r.fijo = hoy;
      e.balance[lunes] = r;
      A.guardar("entreno");
    }
    return r;
  }
  /* LAS COMIDAS EMPIEZAN EL 28-SEP-2026. Carlos borró todas las comidas de
     antes («las semanas del 21 al 27 de septiembre y las anteriores: pon que no
     hay comida»). Esas semanas dicen «No hay comidas apuntadas» aunque un
     balance fijado de antes guarde alguna cifra. */
  var INICIO_COMIDAS = "2026-09-28";
  function fichaBalanceSemana(lunes) {
    var hoy = U.hoyISO(), dom = U.sumarDias(lunes, 6);
    if (lunes > hoy || !A || !A.nutrDia || !A.kcalPorProcedencia) return "";
    var r = balanceSemana(lunes);
    var sinComidas = dom < INICIO_COMIDAS || (!r.com && r.pasados > 0);
    function sg(v, d) { return (v > 0 ? "+" : v < 0 ? "−" : "") + num(Math.abs(v), d); }
    function kc(v) { return (v < 0 ? "−" : "") + U.kcal(Math.abs(v)); }
    var CL = { verde: "v", ambar: "a", rojo: "r" };
    var cuando = r.fijo ? "cerrada · fijada el " + fechaCorta(r.fijo)
      : (r.cerrada ? "cerrada · se fija el " + fechaCorta(U.sumarDias(dom, 4))
                   : "en curso · cambia hasta el domingo");

    /* EL SEMÁFORO. Lo decide el déficit conseguido frente al objetivo, con los
       mismos cortes que ya tenía el número: 90 % y 60 %. */
    var pct = (r.deficit !== null && !sinComidas && r.deficitObj > 0) ? r.deficit / r.deficitObj : null;
    var luz = pct === null ? "" : (pct >= 0.9 ? "v" : pct >= 0.6 ? "a" : "r");
    var dice = luz === "v" ? "Cumplido" : luz === "a" ? "Faltó un poco" : luz === "r" ? "Fue mal" : "Sin datos";
    var porque = pct === null ? (sinComidas ? "no hay comidas" : "falta el déficit")
      : Math.round(pct * 100) + " % del déficit" + (r.cerrada ? "" : " · provisional");
    var h = '<div class="bal-sem"><div class="bal-cab"><span class="et">Balance de la semana <small>· ' + cuando + "</small></span>" +
      '<span class="bal-semaf" title="Verde: déficit al 90 % o más. Ámbar: entre el 60 y el 90 %. Rojo: menos del 60 %.">' +
      '<span class="bal-luces"><i class="lr' + (luz === "r" ? " on" : "") + '"></i><i class="la' + (luz === "a" ? " on" : "") +
      '"></i><i class="lv' + (luz === "v" ? " on" : "") + '"></i></span><b>' + dice + "<small>" + porque + "</small></b></span></div>";

    /* LA COMIDA */
    h += '<div class="sec"><div class="tit">Comida, media al día</div>';
    if (sinComidas) {
      h += '<div class="bal-nada">No hay comidas apuntadas esta semana.</div>';
    } else {
      if (r.faltan) {
        h += '<div class="falta">' + (r.faltan === 1 ? "Falta 1 día" : "Faltan " + r.faltan + " días") +
          " de comida por apuntar" + (r.cerrada ? "" : " de los " + r.pasados + " ya pasados") + ".</div>";
      }
      if (r.com) {
        /* los objetivos de ESOS mismos días: cambian con el ejercicio */
        var o = { k: 0, p: 0, g: 0, h: 0 }, no = 0;
        for (var i = 0; i < 7; i++) {
          var f = U.sumarDias(lunes, i);
          if (f >= hoy) break;
          if (!diaComidaApuntada(f) || !A.objetivosMacros) continue;
          var m = A.objetivosMacros(f); o.k += m.k; o.p += m.p; o.g += m.g; o.h += m.h; no++;
        }
        var c = r.com, kp = c.p * 4, kg = c.g * 9, kh = c.h * 4, kt = (kp + kg + kh) || 1;
        var pp = kp / kt * 100, pgr = kg / kt * 100, ph = kh / kt * 100;
        var ck = "", cp = "", cg = "", ch = "", pgo = 30;
        if (no) {
          o.k /= no; o.p /= no; o.g /= no; o.h /= no;
          pgo = o.k ? o.g * 9 / o.k * 100 : 30;
          ck = A.semaforoKcal ? A.semaforoKcal(c.k, o.k) : "";
          cp = c.p >= o.p ? "verde" : (c.p >= o.p * 0.85 ? "ambar" : "rojo");
          var dg = c.k ? c.g * 9 / c.k * 100 - pgo : 0;
          cg = Math.abs(dg) <= 5 ? "verde" : (Math.abs(dg) <= 10 ? "ambar" : "rojo");
          var rh = o.h ? c.h / o.h : 1;
          ch = Math.abs(rh - 1) <= 0.15 ? "verde" : (Math.abs(rh - 1) <= 0.30 ? "ambar" : "rojo");
        }
        h += '<div><span class="big ' + (CL[ck] || "") + '">' + U.kcal(c.k) + "</span>" +
          (no ? ' <span class="nota-peque">de ' + U.kcal(o.k) + " de objetivo · " +
            (ck === "verde" ? "en su sitio" : ck === "rojo" ? "por encima" : "muy por debajo") + "</span>" : "") +
          (r.faltan ? ' <span class="nota-peque">(de ' + r.apuntados + (r.apuntados === 1 ? " día apuntado" : " días apuntados") + ")</span>" : "") +
          "</div>";
        h += '<div class="bal-barra" title="Reparto de las calorías"><i class="bp" style="width:' + pp.toFixed(1) +
          '%"></i><i class="bg" style="width:' + pgr.toFixed(1) + '%"></i><i class="bh" style="width:' + ph.toFixed(1) + '%"></i></div>';
        var kgPeso = r.peso ? r.peso.v : 0;
        function macro(cls, nom, g, pctK, col, extra, est) {
          return '<div class="' + cls + '"><b>' + nom + " " + Math.round(g) + " g</b>" + Math.round(pctK) + " % de las kcal" +
            (extra ? "<br>" + extra : "") + (col ? '<br><span class="' + CL[col] + '">' + est + "</span>" : "") + "</div>";
        }
        h += '<div class="bal-macros">' +
          macro("p", "Proteína", c.p, pp, cp,
            (no ? "objetivo " + Math.round(o.p) + " g" : "") + (kgPeso ? (no ? " · " : "") + num(c.p / kgPeso, 2) + " g por kilo" : ""),
            cp === "verde" ? "cumple" : "corta") +
          macro("g", "Grasa", c.g, pgr, cg, no ? "objetivo " + Math.round(pgo) + " %" : "",
            cg === "verde" ? "en su sitio" : (pgr > pgo ? "por encima" : "por debajo")) +
          macro("h", "Hidratos", c.h, ph, ch, no ? "objetivo " + Math.round(o.h) + " g" : "",
            ch === "verde" ? "en su sitio" : (c.h > o.h ? "por encima" : "por debajo")) +
          "</div>";
        if (no) {
          var malos = [];
          if (cp !== "verde") malos.push("proteína corta");
          if (cg !== "verde") malos.push("grasa " + (pgr > pgo ? "alta" : "baja"));
          if (ch !== "verde") malos.push("hidratos " + (c.h > o.h ? "altos" : "bajos"));
          var rojo = cp === "rojo" || cg === "rojo" || ch === "rojo";
          h += '<div class="bal-veredicto">' + (malos.length
            ? '<span class="' + (rojo ? "r" : "a") + '">' + (rojo ? "Desequilibrado" : "Casi equilibrado") + "</span>: " + malos.join(", ") + "."
            : '<span class="v">Reparto equilibrado</span>: los tres en su sitio.') + "</div>";
        }
      } else {
        h += '<div class="bal-nada">' + (r.pasados ? "Ningún día apuntado todavía." : "La semana acaba de empezar.") + "</div>";
      }
    }
    h += "</div>";

    /* EJERCICIO Y DÉFICIT */
    h += '<div class="sec"><div class="bal-dos"><div><div class="tit">Ejercicio hecho</div><span class="big">' +
      U.kcal(r.ej) + '</span> <span class="nota-peque">en la semana</span></div><div><div class="tit">Déficit conseguido</div>';
    if (pct !== null) {
      h += '<span class="big ' + luz + '">' + kc(r.deficit) + '</span> <span class="nota-peque">de ' + kc(r.deficitObj) +
        " · " + Math.round(pct * 100) + " %</span>" +
        '<div class="bal-prog"><i class="' + luz + '" style="width:' + Math.max(0, Math.min(100, pct * 100)).toFixed(0) + '%"></i></div>' +
        '<span class="nota-peque">' + kc(r.deficit / r.pasados) + " al día</span>";
    } else {
      h += '<span class="nota-peque">' + (sinComidas ? "sin comidas no se puede calcular"
        : r.faltan ? "no se puede calcular: faltan días de comida"
        : (r.sinPerfil ? "no se puede calcular: faltan edad, altura y peso en el perfil" : "aún no hay ningún día terminado")) + "</span>";
    }
    h += "</div></div></div>";

    /* PESO: EL TEÓRICO Y EL REAL */
    var teo = pct !== null ? -r.deficit / 7700 : null;
    h += '<div class="sec"><div class="bal-dos"><div><div class="tit">Pérdida teórica por el déficit</div>';
    h += teo !== null
      ? '<span class="big">' + sg(teo, 2) + ' kg</span><br><span class="nota-peque">' + U.kcal(r.deficit) +
        " ÷ 7.700 kcal por kilo de grasa</span>"
      : '<span class="nota-peque">sin déficit calculado</span>';
    h += '</div><div><div class="tit">Peso, media de la semana</div>';
    if (r.peso && r.pesoAnt) {
      var dp = r.peso.v - r.pesoAnt.v, obj = -r.ritmo;
      var clp = dp >= 0 ? "r" : (r.ritmo && dp <= obj * 0.75 ? "v" : "a");
      h += '<span class="big ' + clp + '">' + sg(dp, 2) + ' kg</span> <span class="nota-peque">' + num(r.pesoAnt.v, 1) + " → " +
        num(r.peso.v, 1) + " kg" + (r.peso.n < 7 ? " (" + r.peso.n + (r.peso.n === 1 ? " pesada" : " pesadas") + ")" : "") + "</span>" +
        '<br><span class="nota-peque">' + (r.ritmo ? "objetivo " + sg(obj, 2) + " kg" : "sin ritmo de pérdida") +
        (teo !== null ? (dp < teo - 0.1 ? " · más que el teórico: parte suele ser agua"
          : dp > teo + 0.1 ? " · menos que el teórico" : " · en línea con el teórico") : "") + "</span>";
    } else if (r.peso) {
      h += '<span class="big">' + num(r.peso.v, 1) + ' kg</span><br><span class="nota-peque">sin pesadas la semana anterior para comparar</span>';
    } else {
      h += '<span class="nota-peque">sin pesadas esta semana</span>';
    }
    h += "</div></div></div>";
    return h + "</div>";
  }

  function fichaSalida(lunes) {
    var sem = semanaDe(lunes) || semanaDe(U.sumarDias(lunes, 3));
    if (!sem) return "";
    var L = largoDe(sem);
    if (!L) return "";
    var B = P.bolsillo || {}, bl = bolsilloDe(sem) || [];
    /* LAS SEMANAS ESCRITAS A MANO NO LLEVAN FICHA (los diez días del corticóide
       van día a día en `excepciones`): enseñar ahí una salida que no mueve nada
       del tablero sería mentir. Se reconocen porque sus bloques traen `dia`.
       OJO, y por esto se arregló: antes el corte era «no hay bloque largo», y con
       el modo «sin salida: reparto en la semana» tampoco lo hay — la ficha
       desaparecía y se quedaba sin manera de volver atrás. */
    var aMano = false;
    bl.forEach(function (x) { if (x.dia) aMano = true; });
    if (aMano || !bl.length) return "";
    var nRod = 0, minRod = 0;
    bl.forEach(function (x) {
      if (x.fam === "bici" && !x.largo) { nRod++; minRod = x.min; }
    });
    var esRod = L.modo.fam === "rodillo";
    var esNada = !L.modo.fam;
    var ptsBici = Math.round((sem.carga || 0) * cuotaBiciDe(sem));
    return '<div class="salida-ficha' + (L.pts > ptsBici ? " pasada" : "") + '">' +
      '<div class="salida-txt"><span class="et">' +
        (esRod || esNada ? "Esta semana, sin salida" : "La salida de esta semana") + "</span>" +
        "<b>" + U.esc(L.modo.n) + (esNada ? "" : " · " + horasTxt(L.horas)) + "</b>" +
        '<span class="nota-peque">' +
          (esNada ? "Los <b>" + ptsBici + " puntos</b> de bici van enteros a los días de diario. "
                  : "Paga <b>" + L.pts + "</b> de los " + ptsBici + " de bici" +
                    (L.suyo ? "" : " · propuesta de la app") + ". ") +
          (nRod ? (nRod === 1 ? "Queda 1 rodillo de " : "Quedan " + nRod + " rodillos de ") +
                  minRod + " min."
                : "No quedan puntos para rodillo.") + "</span>" +
        /* SI LA SALIDA SE PASA DEL PRESUPUESTO SE DICE, y no se compensa quitando
           nada: es carga de verdad y ya está hecha. Pasa sobre todo en las
           semanas de descarga, donde el presupuesto de bici es pequeño y una
           jornada de montaña se lo lleva entero. Callarlo sería dejarle creer que
           la semana cuadra cuando va un 50 % por encima. */
        (L.pts > ptsBici
          ? '<span class="salida-pasa">Se pasa en ' + (L.pts - ptsBici) +
            " puntos del presupuesto de bici de esta semana.</span>" : "") +
      "</div>" +
      '<button type="button" class="btn" data-salida="' + sem.desde + '">Cambiar</button></div>';
  }

  /* La emergente no lleva la semana en cada botón: la guarda el botón que la
     abrió. Se lee de ahí para no repetir el dato en veinte sitios. */
  var salidaSem = null;
  function semanaActivaSalida() { return salidaSem; }

  /* lo que queda por rescatar de los días ya pasados de esta tira */
  function panelAmbar(lunes) {
    var out = "", vistos = {};
    for (var i = 0; i < 7; i++) {
      var f = U.sumarDias(lunes, i), sem = semanaDe(f);
      if (!sem) continue;
      var r = estadoRescate(sem, f);
      if (!r) continue;
      var k = f; if (vistos[k]) continue; vistos[k] = 1;
      var nombres = r.pend.map(function (x) { return cortoBloque(x); }).join(", ");
      if (r.estado === "ambar") {
        out += '<div class="resc ambar"><span class="et">Sin hacer, todavía a tiempo</span>' +
          "<b>" + U.esc(nombres) + "</b>" +
          '<span class="nota-peque">Era del ' + U.esc(U.etiquetaFecha(f)) +
          ". Queda sitio el <b>" + U.esc(U.etiquetaFecha(r.dia)) + "</b>.</span>" +
          '<button type="button" class="btn" data-resc="' + f + ">" + r.dia +
          '">Pasarlo al ' + U.esc(U.etiquetaFecha(r.dia)) + "</button></div>";
      } else {
        out += '<div class="resc rojo"><span class="et">No se hizo y ya no hay dónde</span>' +
          "<b>" + U.esc(nombres) + "</b>" +
          '<span class="nota-peque">Era del ' + U.esc(U.etiquetaFecha(f)) +
          ". No quedan días hábiles en esta semana: cuenta como incumplido.</span></div>";
      }
    }
    return out;
  }

  function panelAvisos(lunes) {
    var sem = semanaDe(lunes) || semanaDe(U.sumarDias(lunes, 3));
    if (!sem) return "";
    var av = avisosReparto(sem);
    if (!av.length) return "";
    var h = '<div class="av-reparto">';
    av.forEach(function (a) {
      h += '<div class="av-linea"><b>' + U.esc(a.t) + "</b><span>" + U.esc(a.d) + "</span></div>";
    });
    return h + "</div>";
  }

  /* la ventana para quitar un bloque con motivo */
  function abrirQuitar(clave) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    var pr = clave.split(":"), sem = semanaDe(pr[0]);
    if (!sem) return;
    var b = bolsilloDe(sem) || [], bl = null;
    b.forEach(function (x) { if (x.id === pr[1]) bl = x; });
    if (!bl) return;
    var q = quitadoDe(sem, pr[1]);
    var h = '<header><h2>No lo voy a hacer</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">\u00d7</button></header>' +
      '<div class="sal-cuenta"><b>' + U.esc(bl.t) + (bl.min ? " \u00b7 " + bl.min + " min" : "") + "</b></div>" +
      '<p class="nota-peque">Se registra el motivo para saber qu\u00e9 pas\u00f3, pero <b>cuenta como incumplido igual</b>. Palabras tuyas del 23 de septiembre.</p>' +
      '<p class="sal-et">Por qu\u00e9</p><div class="sal-horas">';
    MOTIVOS_BLOQUE.forEach(function (m) {
      h += '<button type="button" class="sal-hora' + (q && q.m === m.id ? " elegido" : "") +
        '" data-quitar-m="' + pr[0] + ":" + pr[1] + ":" + m.id + '">' + U.esc(m.n) + "</button>";
    });
    h += "</div>";
    if (q) h += '<button type="button" class="deshacer" data-quitar-m="' + pr[0] + ":" + pr[1] +
                ':">Recuperarlo, s\u00ed lo voy a hacer</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  function nombreNoHabil(id) {
    var r = "No hábil";
    MOTIVOS_NOHABIL.forEach(function (m) { if (m.id === id) r = m.n; });
    return r;
  }

  function horasTxt(h) {
    var tot = Math.round(h * 60), e = Math.floor(tot / 60), m = tot % 60;   // mismo «h60»
    return e + (m ? "h" + (m < 10 ? "0" : "") + m : " h");
  }

  /* la emergente para declararla: terreno arriba, horas debajo, y lo que cuesta
     cada cosa a la vista. Nada de teclear metros de desnivel. */
  function abrirSalida(iso) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    var sem = semanaDe(iso) || semanaDe(U.sumarDias(iso, 3));
    if (!caja || !modal || !sem) return;
    salidaSem = sem;
    caja.innerHTML = '<header><h2>La salida de la semana</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<div id="salida-cuerpo">' + cuerpoSalida(sem) + "</div>";
    modal.classList.add("abierta");
  }

  function cuerpoSalida(sem) {
    var L = largoDe(sem), C = cfgLargo();
    var ptsBici = (sem.carga || 0) * cuotaBiciDe(sem);
    var h = '<p class="nota-peque">El objetivo de esta semana son <b>' + (sem.carga || 0) +
      " puntos</b>, " + Math.round(ptsBici) + " de ellos de bici. Lo que no pague la salida " +
      "se reparte entre los rodillos de diario.</p>";
    h += '<div class="sal-modos">';
    (C.modos || []).forEach(function (m) {
      var mio = L && L.modo.id === m.id;
      h += '<button type="button" class="sal-modo' + (mio ? " elegido" : "") +
        '" data-sal-modo="' + m.id + '"><b>' + U.esc(m.n) + "</b>" +
        '<span>' + m.ph.toString().replace(".", ",") + " p/h · " + U.esc(m.mh) + "</span></button>";
    });
    h += "</div>";
    if (L && !L.modo.fam) {
      h += '<div class="sal-cuenta">Sin bloque largo. Los <b>' +
        Math.round(ptsBici) + " puntos</b> de bici se reparten entre los rodillos de diario.</div>";
      h += '<button type="button" class="deshacer" data-sal-modo="">Volver a la propuesta de la app</button>';
    } else if (L) {
      h += '<p class="sal-et">Horas</p><div class="sal-horas">';
      horasPosibles(L.modo).forEach(function (x) {
        h += '<button type="button" class="sal-hora' + (Math.abs(x - L.horas) < 0.01 ? " elegido" : "") +
          '" data-sal-hora="' + x + '">' + horasTxt(x) + "</button>";
      });
      h += "</div>";
      h += '<div class="sal-cuenta"><b>' + L.pts + " puntos</b> · " +
        U.esc(L.modo.n.toLowerCase()) + ", " + horasTxt(L.horas) + "</div>";
      h += '<p class="nota-peque">Ritmo medido sobre <b>' + L.modo.muestra +
        " salidas suyas</b> de 2,5 h o más." +
        (L.modo.muestra < 20 ? " Muestra corta: el número se afinará con las próximas." : "") + "</p>";
      h += '<button type="button" class="deshacer" data-sal-modo="">Volver a la propuesta de la app</button>';
    }
    return h;
  }

  /* ==================== EL ÁMBAR  ·  24-sep-2026 ====================
     Carlos puso la norma: «se pone rojo si el bloque que estaba previsto no he
     podido pasarlo a otro día. Imagina que surge algo el sábado y no puedo pasarlo
     al domingo… pues se queda en rojo».
     O sea que ROJO es el final del camino, no la primera señal. Mientras queden
     días hábiles por delante en esa semana, el bloque todavía se puede salvar: eso
     es el ÁMBAR, y viene con el día al que la app propone moverlo.
     Un bloque QUITADO con motivo no es ámbar: es rojo desde ya. Quitarlo es una
     decisión tomada. */
  function diasLibresTras(sem, iso) {
    var hoy = U.hoyISO();
    return diasHabilesDe(sem).filter(function (f) { return f > iso && f >= hoy; });
  }

  /* qué le pasa a un día ya pasado que no se cumplió: ámbar si aún hay dónde
     meterlo, rojo si ya no. Devuelve null si no hay nada que decir. */
  function estadoRescate(sem, iso) {
    if (noHabilDe(iso)) return null;
    var b = bolsilloDe(sem), rep = b && b.length ? repartoDe(sem) : null;
    if (!rep) return null;
    var hoy = U.hoyISO();
    if (iso >= hoy) return null;                       // hoy y el futuro no se juzgan
    var talla = tallaDe(sem), ses = sesionesDe(iso, sem, talla), pend = [];
    ses.forEach(function (x, i) {
      if (!x.bid || !cuentaParaElDia(x)) return;
      if (quitadoDe(sem, x.bid)) return;               // quitado con motivo: rojo, no ámbar
      if (!sesionHecha(iso, x, i)) pend.push(x);
    });
    if (!pend.length) return null;
    var libres = diasLibresTras(sem, iso);
    if (!libres.length) return { estado: "rojo", pend: pend };
    /* el día propuesto es el hábil que menos carga lleve de los que quedan */
    var mapa = rep, carga = {};
    libres.forEach(function (f) { carga[f] = 0; });
    b.forEach(function (x) { var d = mapa[x.id]; if (d && carga[d] !== undefined) carga[d] += (x.min || 0); });
    var mejor = libres[0];
    libres.forEach(function (f) { if (carga[f] < carga[mejor]) mejor = f; });
    return { estado: "ambar", pend: pend, dia: mejor };
  }

  /* ==================== LOS AVISOS DE REPARTO  ·  24-sep-2026 ====================
     Los tres que eligió Carlos. AVISAN, NO IMPIDEN: el reparto es suyo y la app
     solo señala lo que a la vista no se ve. */
  /* ¿este bloque es descanso? Ni la movilidad ni una línea que diga «descanso»
     cuentan como día trabajado. */
  function esDescanso(x) {
    if (familia(x && x.t) === "movilidad") return true;
    return /descans/i.test(String((x && x.t) || ""));
  }

  /* ==================== LA CARGA A LA VISTA  ·  24-sep-2026 ====================
     Carlos: «en La Semana pon la carga total junto a La semana (Carga X). Y en el
     bloque de cada día… dos columnas, una con el círculo tal y como está y en otra
     la carga de ese día».
     Es el número que de verdad decide el plan y hasta hoy no se veía en el tablero:
     había que ir al pase para saber cuánto pesaba lo que estabas repartiendo. */
  function cargaDeDia(iso) {
    var sem = semanaDe(iso);
    if (!sem) return null;
    var b = bolsilloDe(sem), rep = b && b.length ? repartoDe(sem) : null;
    if (!rep) return null;
    var t = 0, hay = false;
    b.forEach(function (x) {
      if (rep[x.id] !== iso) return;
      hay = true;
      t += costeSesion(x);
    });
    /* un día SIN bloques no enseña carga: el «0» al lado de «descanso» solo hace
       ruido. Un día CON bloques sí la enseña aunque salga 0, porque eso significa
       que todo lo que lleva es fuerza, que no tiene precio. */
    return hay ? Math.round(t) : null;
  }

  /* lo que suman los bloques COLOCADOS de la semana. Lo que esté en la bandeja no
     cuenta: todavía no tiene día y por tanto no está repartido. */
  function cargaDeSemana(sem) {
    var b = bolsilloDe(sem), rep = b && b.length ? repartoDe(sem) : null;
    if (!rep) return null;
    var t = 0;
    b.forEach(function (x) { if (rep[x.id]) t += costeSesion(x); });
    return Math.round(t);
  }

  function avisosReparto(sem) {
    var b = bolsilloDe(sem), rep = b && b.length ? repartoDe(sem) : null;
    if (!rep) return [];
    var dias = diasDe(sem), out = [], min = {}, total = 0, fuerza = {}, curra = {};
    dias.forEach(function (f) { min[f] = 0; });
    b.forEach(function (x) {
      var d = rep[x.id];
      if (!d || min[d] === undefined) return;
      min[d] += (x.min || 0);
      total += (x.min || 0);
      if (x.fam === "fuerza") fuerza[d] = true;
      /* UN DÍA DE DESCANSO SIGUE SIENDO DESCANSO aunque el plan le ponga minutos.
         Las semanas escritas a mano traen líneas como «Descanso, o paseo corto,
         30 min», y con esos 30 minutos el aviso decía que la semana no tenía
         ningún día de descanso teniendo uno delante, con la palabra escrita.
         Lo vio Carlos el 24-sep y tenía toda la razón. */
      if (!esDescanso(x)) curra[d] = true;
    });
    /* 1) un día que se lleva más del 40 % de la semana */
    if (total > 0) {
      dias.forEach(function (f) {
        if (min[f] / total > 0.40) {
          out.push({ t: "Un solo día se lleva el " + Math.round(min[f] / total * 100) +
                        " % de la semana", d: "El " + U.etiquetaFecha(f) + " tiene " +
                        Math.round(min[f] / 60 * 10) / 10 + " h de las " +
                        Math.round(total / 60 * 10) / 10 + " de la semana. Reparte si puedes." });
        }
      });
    }
    /* 2) una semana sin ningún día de descanso */
    var sinNada = dias.filter(function (f) { return !curra[f] && !noHabilDe(f); });
    if (!sinNada.length && total > 0) {
      out.push({ t: "Esta semana no tiene ningún día de descanso",
                 d: "Los siete días llevan algo. El descanso es lo único que no tenías en 2025, y por eso las semanas 4, 8 y 12 bajan de verdad." });
    }
    /* 3) dos días seguidos de fuerza. Con la fuerza diaria (27-oct-2026) es lo
       buscado: las rutinas se turnan y cada grupo descansa 48 h. No se avisa. */
    var esDiaria = b.some(function (x) { return x.fam === "fuerza" && x.diaria; });
    for (var i = 0; !esDiaria && i < dias.length - 1; i++) {
      if (fuerza[dias[i]] && fuerza[dias[i + 1]]) {
        out.push({ t: "Dos días seguidos de fuerza",
                   d: U.etiquetaFecha(dias[i]) + " y " + U.etiquetaFecha(dias[i + 1]) +
                      ". El músculo necesita 48 h para recuperarse; deja un día entre medias." });
        break;
      }
    }
    return out;
  }

  function repartoGuardado() { var e = ent(); if (!e.reparto) e.reparto = {}; return e.reparto; }

  /* LA HORA EN QUE TOCASTE EL REPARTO DE ESA SEMANA  ·  6-oct-2026.
     Carlos: «he movido todo lo pendiente a sin colocar… y me lo acaba de
     colocar solo otra vez. No hace falta ni salir de la página».

     La causa estaba en el sincronizador, no aquí: al fusionar con el
     repositorio, un `null` cuenta como VACÍO, y el día de un bloque en la
     bandeja se guarda justamente como `null`. O sea que el día viejo del otro
     lado siempre le ganaba a la bandeja y los bloques volvían solos.

     La salida es la misma que ya se usó con las fichas, los días y el orden de
     la compra: sellar con la hora para que al fusionar mande el último que lo
     tocó, y que el reparto de una semana viaje ENTERO y no campo a campo. Así
     «lo he dejado sin colocar» es una decisión, no un hueco. */
  function sellarReparto(desde) {
    var e = ent();
    if (!e.repartoSello) e.repartoSello = {};
    e.repartoSello[desde] = new Date().toISOString();
  }

  /* ========== TRADUCIR LO QUE YA ESTABA GUARDADO  ·  1-oct-2026 ==========
     El reparto por días y los bloques quitados con motivo están escritos con los
     ids viejos (`b0, b1…`). Se traducen UNA sola vez, emparejando cada uno con
     el bloque que ocupa HOY esa posición, que es exactamente lo que significaba
     el id viejo.

     LO QUE ESTA MIGRACIÓN NO PUEDE HACER, y conviene decirlo: si una semana ya
     se había descolocado por el fallo, aquí se traduce la colocación TAL COMO
     ESTÁ, equivocada incluida. Esto para la hemorragia; no reescribe el pasado.
     La semana que esté torcida se recoloca a mano una vez y ya no se vuelve a
     mover.

     Un id viejo sin pareja —porque esa semana tiene ahora menos bloques— se deja
     caer a propósito: el bloque reaparece como «sin colocar», que se ve y se
     arregla de un toque, mientras que un id huérfano guardado no se ve nunca. */
  function migrarIdsBloques() {
    var e = ent(), n = 0, vaciadas = 0;
    ["reparto", "quitados"].forEach(function (clave) {
      var d = e[clave];
      if (!d) return;
      Object.keys(d).forEach(function (desde) {
        var viejo = d[desde];
        if (!viejo || typeof viejo !== "object") return;
        /* REPARAR LO QUE ESTROPEÓ LA PRIMERA VERSIÓN DE ESTO (1-oct-2026): dejó
           semanas con el reparto en {} y eso saca los siete bloques a «SIN
           COLOCAR» con todos los días en descanso. Un reparto vacío no es un
           reparto: se borra y vuelve la propuesta. */
        if (!Object.keys(viejo).length) { delete d[desde]; vaciadas++; n++; return; }
        var pendientes = Object.keys(viejo).filter(function (k) { return /^b[0-9]+$/.test(k); });
        if (!pendientes.length) return;                 /* ya está traducida */
        var sem = semanaDe(desde);
        if (!sem) return;
        var b = bolsilloDe(sem) || [], mapa = {};
        b.forEach(function (x) { if (x.idv) mapa[x.idv] = x.id; });
        var nuevo = {}, puestos = 0;
        Object.keys(viejo).forEach(function (bid) {
          if (!/^b[0-9]+$/.test(bid)) { nuevo[bid] = viejo[bid]; return; }
          if (mapa[bid]) { nuevo[mapa[bid]] = viejo[bid]; puestos++; }
        });
        /* NUNCA DEJAR LA SEMANA EN BLANCO  ·  1-oct-2026, y lo vio Carlos en la
           primera versión de esto: si no se pudo traducir NADA, guardar un objeto
           vacío hacía que `repartoDe` encontrase un reparto —vacío— y sacase los
           siete bloques a «SIN COLOCAR», con todos los días en descanso. Peor que
           no hacer nada. Si no hay nada que traducir se BORRA la entrada, y la
           semana vuelve a la propuesta automática, que es lo que había antes. */
        if (!puestos) { delete d[desde]; vaciadas++; n++; return; }
        d[desde] = nuevo;
        n++;
      });
    });
    if (n) A.guardar("entreno");
    if (n && global.console) {
      global.console.log("Bloques con nombre propio: " + n + " semanas traducidas" +
        (vaciadas ? ", " + vaciadas + " vuelven a la propuesta" : ""));
    }
    return n;
  }


  /* dónde está cada bloque de esta semana. Null = sin colocar, en la bandeja. */
  function repartoDe(sem) {
    var b = bolsilloDe(sem);
    if (!b || !b.length) return null;
    var g = repartoGuardado()[sem.desde];
    if (!g) return repartoPropuesto(sem, b);
    var mapa = {}, nuevos = [];
    b.forEach(function (x) {
      if (g[x.id] === undefined) nuevos.push(x);       // nunca colocado: bloque que apareció después
      mapa[x.id] = (g[x.id] === undefined) ? null : g[x.id];
    });
    /* LOS BLOQUES NUEVOS SE COLOCAN SOLOS  ·  5-oct-2026. Al bajar el mínimo del
       rodillo apareció un cuarto rodillo en una semana ya repartida y se quedó
       «sin colocar»: la semana marcaba 125 de 162. Carlos: «has vuelto a
       descolocar la semana actual». Un bloque que NUNCA estuvo en el reparto
       (clave ausente) se coloca solo; uno que él dejó en la bandeja (null) se
       respeta. Lo colocado no se mueve. */
    nuevos.forEach(function (x) { mapa[x.id] = diaParaNuevo(sem, mapa, x); });
    /* RED DE SEGURIDAD: si algo quedó guardado en un día que ahora es no hábil,
       se recoloca al vuelo. `ponerNoHabil` ya los mueve y lo guarda, pero esto
       cubre el caso de que el estado llegue descuadrado de otro aparato. */
    b.forEach(function (x) {
      if (mapa[x.id] && noHabilDe(mapa[x.id])) mapa[x.id] = mejorDiaPara(sem, mapa, x);
    });
    /* ===== RED DE SEGURIDAD: UNA SEMANA EN BLANCO NUNCA  ·  1-oct-2026 =====
       Si lo guardado no casa con NINGÚN bloque de los de hoy —ids de un formato
       anterior, una migración que se quedó a medias, la semana que cambió de
       forma— el resultado es la tira entera en «sin colocar» y los siete días en
       descanso. Eso no es un reparto vacío: es un reparto que no sirve, y mentir
       diciendo que no hay plan es peor que proponer uno.

       Carlos lo vio en pantalla el 1-oct y preguntó «¿tiene que salir en
       blanco?». No: si nada casa, se vuelve a la propuesta automática, que al
       menos pone cada cosa en un día y se puede retocar de un toque. */
    /* ===== «TODO EN LA BANDEJA» NO ES «NO HAY NADA GUARDADO»  ·  6-oct-2026 =====
       Carlos: «cambié todo, dejé solo movilidad sábado y domingo. Recargué y
       volvió el plan original».

       La red de arriba miraba si había ALGÚN bloque colocado en un día. Y eso
       confunde dos cosas que no tienen nada que ver:

         · lo guardado no casa con los bloques de hoy (ids de otro formato, una
           migración a medias) — ahí sí hay que proponer de cero;
         · él ha vaciado la semana a propósito, con todos los bloques en la
           bandeja para recolocarlos — ahí no hay nada que proponer, lo que hay
           que hacer es respetar lo que ha dejado.

       En el segundo caso la app le devolvía el plan automático entero y se
       comía su trabajo sin decir nada. Lo que de verdad distingue los dos casos
       es si las CLAVES guardadas corresponden a bloques de esta semana, no si
       alguna tiene día. Un `null` guardado es una decisión suya, no un hueco. */
    var casaAlguno = false;
    for (var k = 0; k < b.length; k++) { if (g[b[k].id] !== undefined) { casaAlguno = true; break; } }
    if (!casaAlguno) return repartoPropuesto(sem, b);
    return mapa;
  }

  /* EL DÍA PARA UN BLOQUE NUEVO (5-oct-2026): hábil, desde hoy, nunca el último
     día de la semana (se deja libre, como en la propuesta automática), mejor si
     ese día no tiene ya otro bloque de la misma familia, y entre ésos el que
     menos minutos lleva; a igualdad, el más temprano. Semana ya pasada o sin
     hueco: se queda sin colocar, como antes. */
  function diaParaNuevo(sem, mapa, bloque) {
    var hoy = U.hoyISO(), dias = diasDe(sem), ultimo = dias[dias.length - 1];
    /* v696: un bloque que trae su día del plan (la semana del simulador) va a ese día si está libre de hoy en adelante */
    if (bloque && bloque.dia && bloque.dia >= hoy && !noHabilDe(bloque.dia)) return bloque.dia;
    var libres = diasHabilesDe(sem).filter(function (f) { return f >= hoy && f !== ultimo; });
    if (!libres.length) return null;
    var b = bolsilloDe(sem) || [], carga = {}, misma = {};
    libres.forEach(function (f) { carga[f] = 0; misma[f] = false; });
    b.forEach(function (x) {
      if (x.id === bloque.id) return;
      var d = mapa[x.id];
      if (!d || carga[d] === undefined) return;
      carga[d] += (x.min || 0);
      if (x.fam === bloque.fam) misma[d] = true;
    });
    var sinMisma = libres.filter(function (f) { return !misma[f]; });
    var pool = sinMisma.length ? sinMisma : libres, mejor = pool[0];
    pool.forEach(function (f) { if (carga[f] < carga[mejor]) mejor = f; });
    return mejor;
  }

  /* EL DÍA HÁBIL QUE MENOS CARGA LLEVA, para recolocar un bloque que se ha quedado
     sin sitio. Se mide en minutos, no en número de bloques: tres fuerzas de 45 no
     pesan lo que un rodillo de dos horas. Empata a favor del día más temprano.
     Carlos eligió que la app recoloque sola y él retoque. (24-sep-2026.) */
  function mejorDiaPara(sem, mapa, bloque) {
    var libres = diasHabilesDe(sem);
    /* NUNCA AL PASADO. Sin esto, en una semana larga como la 1 (18 al 27) un
       bloque recolocado podía aterrizar en el día 20, que ya pasó y ni siquiera
       sale en la tira: el bloque se esfumaba de la pantalla. Lo vio Carlos el
       24-sep al marcar un viernes como no disponible. */
    var hoy = U.hoyISO();
    var futuros = libres.filter(function (f) { return f >= hoy; });
    if (futuros.length) libres = futuros;
    if (!libres.length) return null;
    var carga = {}, b = bolsilloDe(sem) || [];
    libres.forEach(function (f) { carga[f] = 0; });
    b.forEach(function (x) {
      if (x.id === bloque.id) return;
      var d = mapa[x.id];
      if (d && carga[d] !== undefined) carga[d] += (x.min || 0);
    });
    var mejor = libres[0];
    libres.forEach(function (f) { if (carga[f] < carga[mejor]) mejor = f; });
    return mejor;
  }

  /* los bloques que no están en ningún día, de las semanas que toca esta tira.
     La tira son siete días y pueden caer en dos semanas de la rampa. */
  function sinColocar(lunes) {
    var vistos = {}, out = [];
    for (var i = 0; i < 7; i++) {
      var f = U.sumarDias(lunes, i), sem = semanaDe(f);
      if (!sem || vistos[sem.desde]) continue;
      vistos[sem.desde] = true;
      var b = bolsilloDe(sem), r = repartoDe(sem);
      if (!b || !r) continue;
      b.forEach(function (x) { if (!r[x.id]) out.push({ sem: sem, b: x }); });
    }
    return out;
  }

  function moverBloque(sem, bid, iso) {
    var r = repartoGuardado();
    /* SE PARTE SIEMPRE DE LO QUE `repartoDe` DA POR BUENO  ·  1-oct-2026.
       Antes esto era `if (!r[sem.desde]) r[sem.desde] = repartoDe(sem)`, o sea:
       sólo se rellenaba cuando NO había nada guardado. Y ahí estaba el agujero.
       Si lo guardado no casaba con los bloques de hoy —ids de otro formato, una
       migración a medias—, `repartoDe` devolvía la propuesta para PINTAR, pero
       aquí se escribía el día nuevo encima de la entrada vieja y rota. Resultado:
       el bloque movido quedaba colocado, los otros seis se quedaban sin día, y la
       red de seguridad ya no saltaba porque «alguno está puesto».
       Carlos lo vio al primer intento: «he movido uno y se ha puesto todo a cero».
       Ahora se normaliza siempre: lo que `repartoDe` devuelve es lo bueno —lo
       guardado si sirve, la propuesta si no— y sobre eso se mueve. */
    r[sem.desde] = repartoDe(sem) || {};
    sellarReparto(sem.desde);
    /* la marca viaja con el bloque: las casillas se guardan por día y posición,
       así que mover sin llevarse la marca la dejaría en el día viejo */
    var antes = r[sem.desde][bid] || null;
    /* M3 · 10-oct-2026 — LAS MARCAS SE RECOLOCAN POR BLOQUE, NO POR SITIO.
       Las casillas se guardan por posición ("s0", "s1"…). Mover sólo la marca
       del bloque movido no bastaba: al entrar un bloque en un día, los que ya
       estaban corren un puesto (y al salir de otro, los de detrás suben), y su
       marca se quedaba en el sitio viejo, o sea, encima de OTRO bloque.
       Ahora se lee qué bloque tenía cada marca en los dos días afectados, se
       mueve, y se vuelven a escribir en su posición nueva. */
    var c = ent().checks, b = bolsilloDe(sem) || [];
    var dias = [];
    if (antes) dias.push(antes);
    if (iso && iso !== antes) dias.push(iso);
    var marcas = {};                                  // bid → valor
    dias.forEach(function (d) {
      b.forEach(function (x) {
        if (r[sem.desde][x.id] !== d) return;
        var k = indiceDe(sem, x.id, d);
        if (k >= 0 && c[d] && c[d]["s" + k] !== undefined) marcas[x.id] = c[d]["s" + k];
      });
    });
    r[sem.desde][bid] = iso;
    if (antes !== iso) {
      dias.forEach(function (d) {
        if (!c[d]) return;
        Object.keys(c[d]).forEach(function (k) { if (/^s\d+$/.test(k)) delete c[d][k]; });
      });
      Object.keys(marcas).forEach(function (id) {
        var d = r[sem.desde][id];
        if (!d) return;                               // a la bandeja: la marca no viaja
        var k = indiceDe(sem, id, d);
        if (k < 0) return;
        if (!c[d]) c[d] = {};
        c[d]["s" + k] = marcas[id];
      });
      dias.forEach(function (d) { if (c[d] && !Object.keys(c[d]).length) delete c[d]; });
    }
    A.guardar("entreno");
  }

  /* la posición que ocupa un bloque dentro de su día, que es como se guardan
     las casillas ("s0", "s1"…) */
  function indiceDe(sem, bid, iso) {
    if (!iso) return -1;
    var b = bolsilloDe(sem), r = repartoGuardado()[sem.desde] || repartoDe(sem) || {}, k = 0;
    for (var i = 0; i < b.length; i++) {
      if (r[b[i].id] !== iso) continue;
      if (b[i].id === bid) return k;
      k++;
    }
    return -1;
  }

  function sesionesDe(iso, sem, talla, sinAjuste) {
    var lista;
    var exc = (P.excepciones || {})[iso];
    /* El reparto manda siempre que exista, incluso en las semanas escritas a
       mano: en ésas el bolsillo se construye con las propias líneas escritas
       (ver `bolsilloDe`), así que dicen lo mismo y además se pueden mover. */
    var rep = sem ? repartoDe(sem) : null;
    if (rep) {
      var bl = bolsilloDe(sem);
      lista = [];
      bl.forEach(function (x) {
        if (rep[x.id] === iso) lista.push({ t: x.t, min: x.min, fam: x.fam, largo: x.largo,
                                            pts: x.pts, modo: x.modo,
                                            dia: x.dia, corto: x.corto, bid: x.id });
      });
    } else if (exc) {
      lista = exc.map(function (s) { return { t: s.t, min: s.min }; });
    } else {
      var pl = P.plantillas[talla];
      if (!pl) return [];
      lista = (pl.dias[U.desdeISO(iso).getDay()] || []).map(function (s) {
        if (s.t === "DIA_GRANDE") return { t: textoDiaGrande(sem), min: 0, grande: true };
        return { t: s.t, min: s.min };
      });
    }
    /* LA MOVILIDAD, UNA FILA AL DÍA.
       Historia: el 2-oct-2026 Carlos la quiso pegada a la fuerza («si muevo
       la fuerza se mueve la movilidad de cuello»); el 5-oct, con los crujidos
       de vuelta, pasó a hacerla a diario y a querer UNA sola fila con UNA
       sola marca. El detalle está en el comentario de dentro.
       No puntúa en la carga ni da el día por cumplido (familia «movilidad»:
       no tiene ritmo en `P.ritmos`, así que `costeSesion` le da 0). */
    if (!lista.some(function (x) { return familia(x.t) === "movilidad"; })) {
      /* UNA SOLA FILA DIARIA  ·  5-oct-2026. Carlos: «una sola fila diaria
         siempre, la confirmo manualmente, no irá al reloj ni vendrá por
         intervals». Hasta ahora salía pegada a cada bloque de fuerza
         (`ligada`, con la marca atada a ESE bloque: "mov-k0", "mov-b3"…) y
         sola los días sin fuerza ("mov-dia"): dos marcas distintas para la
         misma cosa, así que la racha de hacerla a diario no se podía leer, y
         si la fuerza se movía de día la marca se iba con ella.
         Ahora es SIEMPRE la misma fila con la misma marca, `mov-dia`.
         Es `diaria`: se ve y se marca en el día, pero no cuenta minutos ni
         convierte un descanso en día que haya que cumplir (ver `sinDiaria`).
         Va la última para no mover los índices ("s0", "s1"…) de las demás.
         A mano y solo a mano: la familia «movilidad» está en
         `familiasSinReloj`, con lo que `emparejaDia` la salta y ninguna
         actividad del reloj puede marcarla ni desmarcarla. */
      lista = lista.concat([{ t: "Movilidad de cuello y mandíbula", min: 15,
                              fam: "movilidad", diaria: true, mid: "mov-dia" }]);
    }
    /* si el semáforo rebajó el día y se aceptó, manda lo aceptado */
    var aj = sinAjuste ? null : ajusteDe(iso);
    if (aj && lista[aj.i]) {
      lista[aj.i] = { t: aj.t, min: aj.min, ajustada: true, descanso: !!aj.descanso };
    }
    return lista;
  }

  /* La movilidad diaria no cambia lo que es el día: un descanso sigue siendo
     descanso. Va siempre al final de la lista, así que quitarla no mueve los
     índices ("s0", "s1"…) con los que se guardan las marcas. */
  function sinDiaria(lista) {
    return (lista || []).filter(function (x) { return !x.diaria; });
  }

  /* A qué se parece un texto: así la sesión de caminar solo la marca una caminata. */
  function familia(txt) {
    var t = String(txt || "").toLowerCase()
      .replace(/[áà]/g, "a").replace(/[éè]/g, "e").replace(/[íì]/g, "i")
      .replace(/[óò]/g, "o").replace(/[úù]/g, "u");
    if (/camin|sender|pasear|paseo|hike|walk/.test(t)) return "caminar";
    if (/bici|rodillo|zwift|ciclis|ride/.test(t)) return "bici";
    if (/fuerza|muscula|pesas|gimnas|weight/.test(t)) return "fuerza";
    if (/movilidad|estira|yoga/.test(t)) return "movilidad";
    if (/correr|carrera|run|trotar/.test(t)) return "correr";
    if (/remo|row/.test(t)) return "remo";
    return "otra";
  }

  /* Solo lo que MIDIÓ el reloj. Fuente única: intervals (salud.json) cuando está
     disponible; el fichero de Garmin importado a mano queda de respaldo. Lo que
     se apunta en el Menú para calcular el gasto NO cuenta como sesión hecha. */
  function registradas(iso) {
    if (Salud.datos) {
      return Salud.actividades(iso).map(function (a) {
        var ms = null;
        if (a.fecha && String(a.fecha).length > 10) {
          var d0 = new Date(String(a.fecha).replace(" ", "T"));
          if (!isNaN(d0.getTime())) ms = d0.getTime();
        }
        /* 26-sep-2026: hasta hoy esto tiraba el `esfuerzo` de cada actividad,
           así que la app tenía el dato de la carga hecha delante y no podía
           verlo. Ahora viaja, junto con el tiempo de reloj y la hora de final,
           que son los que hacen falta para fundir dos trozos de una salida. */
        var minMov = Math.round(a.min_mov || a.min || 0);
        var minTot = Math.round(a.min_total || a.min_mov || a.min || 0);
        return {
          min: minMov,
          minTot: minTot,
          esf: Number(a.esfuerzo || 0),
          pulso: Number(a.pulso_med || 0) || null,   // 4-oct: para decidir si un paseo cuenta
          desn: Number(a.desnivel || 0),
          nombre: a.nombre || a.tipo || "Actividad",
          id: a.id || null,          // 1-oct-2026: para abrir su ficha desde «Hoy»
          ms: ms,
          fin: (ms === null) ? null : ms + minTot * 60000,
          fam: familia((a.nombre || "") + " " + (a.tipo || ""))
        };
      });
    }
    var lista = (A.estado.actividad || {})[iso] || [], fuera = [];
    lista.forEach(function (a) {
      var ex = a.extra || a;
      if (!ex || ex.fuente !== "garmin") return;
      var cat = null;
      (A.estado.actividades || []).forEach(function (c) { if (c.id === a.a) cat = c; });
      fuera.push({
        min: a.min || 0,
        minTot: a.min || 0,
        esf: 0,                      // el respaldo de Garmin no trae esfuerzo
        nombre: ex.n || (cat ? cat.n : "Actividad"),
        ms: null,
        fin: null,
        fam: familia((ex.n || "") + " " + (cat ? cat.n : "") + " " + (a.a || ""))
      });
    });
    return fuera;
  }

  /* ================== LAS DOS CARGAS  ·  26-sep-2026 ==================
     Carlos: «la carga de entrenamiento es la carga que fija el entrenamiento y
     la carga activa, todas las actividades que registre en el reloj… la carga
     activa nos da el dato y nos sirve para alertar si una carga extra es
     excesiva».

     Y su simplificación, que es la que hizo esto pequeño: «en bicicleta outdoor
     o indoor todo pasa a carga de entrenamiento realizada… en fuerza igual y
     ese cambio solo afectaría a caminar». Medido sobre sus 365 actividades: eso
     se lleva por delante 56 de los 78 pares de actividades consecutivas de la
     misma familia el mismo día. El problema de emparejar solo hay que
     resolverlo bien en caminar: 15 casos en trece meses.

     LA FUERZA NO ENTRA EN NINGUNA DE LAS DOS CIFRAS DE CARGA. Sigue contándose
     por sesiones hechas o no hechas (decidido el 25-sep), porque la rampa
     —130, 95, 105…— se calculó sin ella. Si entrara en «hecho» pero no en
     «previsto», todas las semanas saldrían pasadas. */

  var FUSION_MIN = 60;                            // corte elegido por Carlos
  var FAM_ENTERAS = { bici: 1, correr: 1 };       // cuentan aunque no emparejen
  var FAM_SIN_CARGA = { fuerza: 1, movilidad: 1 };// no puntúan en la carga

  /* DOS ACTIVIDADES CONTIGUAS DE LA MISMA FAMILIA SON UNA.
     Carlos: «se apaga el reloj en una caminata y lo pongo en marcha otra
     vez… tendré dos actividades pero solo una en el plan».

     El corte es de una hora, y lo eligió él: «la sesión de caminar extra será
     en períodos diferentes del día». Comprobado contra sus trece meses: da
     exactamente el mismo resultado que un corte de 15 minutos (se funden 7
     caminatas, quedan 16 separadas). El caso más cerca del límite son dos
     paseos por Madrid a 73 minutos, así que quedan 13 de margen.

     SE SOLAPAN vs VAN SEGUIDAS, que no es lo mismo y no se resuelve igual:
       · hueco negativo  → es la MISMA salida grabada dos veces (le pasa en 3
         pares del histórico, uno de ellos con una actividad entera contenida
         dentro de otra). Se queda la mayor de cada cosa; sumar dobla la carga.
       · hueco de 0 a 60 → son dos trozos de una salida. Se suman. */
  function fusionadas(iso) {
    var reg = registradas(iso).slice();
    reg.sort(function (a, b) { return (a.ms || 0) - (b.ms || 0); });
    var out = [];
    reg.forEach(function (a) {
      for (var i = 0; i < out.length; i++) {
        var p = out[i];
        if (p.fam !== a.fam) continue;
        if (p.ms === null || a.ms === null || p.fin === null) continue;
        var hueco = (a.ms - p.fin) / 60000;
        if (hueco >= FUSION_MIN) continue;
        if (hueco < 0) {                       // duplicada: la mayor de cada cosa
          p.min = Math.max(p.min, a.min);
          p.minTot = Math.max(p.minTot, a.minTot);
          p.esf = Math.max(p.esf, a.esf);
          p.dobles = (p.dobles || 0) + 1;
        } else {                               // dos trozos: se suman
          /* M2 · 10-oct-2026: la media se pondera ANTES de sumar los minutos;
             antes se sumaban primero y el primer trozo pesaba de más (106,7 en
             vez de 110), y el paseo podía quedarse fuera de la carga. */
          if (a.pulso && p.pulso) p.pulso = (p.pulso * p.min + a.pulso * a.min) / Math.max(1, p.min + a.min);
          else p.pulso = p.pulso || a.pulso || null;
          p.min += a.min;
          p.minTot += a.minTot;
          p.desn = (p.desn || 0) + (a.desn || 0);
          p.esf += a.esf;
          p.trozos = (p.trozos || 1) + 1;
        }
        p.fin = Math.max(p.fin, a.fin === null ? p.fin : a.fin);
        /* si uno de los trozos lleva el nombre del plan, manda ése */
        if (!/khb/i.test(p.nombre || "") && /khb/i.test(a.nombre || "")) p.nombre = a.nombre;
        return;
      }
      out.push({ min: a.min, minTot: a.minTot, esf: a.esf, nombre: a.nombre, id: a.id || null,
                 pulso: a.pulso || null, desn: a.desn || 0,
                 ms: a.ms, fin: a.fin, fam: a.fam, trozos: 1, dobles: 0 });
    });
    return out;
  }

  /* las sesiones que toca ese día, sin tener que arrastrar semana y talla */
  function ssDe(iso) {
    var sem = semanaDe(iso);
    if (!sem) return [];
    return sesionesDe(iso, sem, tallaDe(sem)) || [];
  }

  /* CADA ACTIVIDAD A UNA SOLA SESIÓN Y CADA SESIÓN A UNA SOLA ACTIVIDAD.
     El fallo del jueves 24: movió una ruta de caminar del viernes al jueves y
     quedaron dos, una de mañana y otra de tarde; las dos sesiones cogían la
     PRIMERA actividad que encajaba, o sea la misma, y la de la tarde no se
     usaba nunca. Ahora se puntúan todos los cruces posibles y se reparten de
     mejor a peor, tachando lo ya cogido.

     La puntuación, de menos a más (gana la más baja):
       · lleva «KHB» en el nombre → él se lo pone a mano en Actividad cuando
         puede, y entonces no hay nada que adivinar. Cuando no puede, manda la
         duración, que es lo que había.
       · diferencia de minutos con lo que pedía la sesión.

     NO SE GUARDA NUNCA. Se recalcula desde el plan de ese momento, cada vez.
     Si se quedara pegado, él mueve el bloque a mañana —que es como corrige
     cuando la app se equivoca— y el paseo de hoy seguiría apuntado a una
     sesión que ya no está ahí. */
  function emparejaDia(iso, ss) {
    if (!ss) ss = ssDe(iso);
    var act = fusionadas(iso), porSesion = {}, usado = {}, pares = [];
    ss.forEach(function (sx, i) {
      if (sinReloj(sx)) return;
      var fam = sx.fam || familia(sx.t);
      /* M4 · 10-oct-2026: el LARGO ya no acepta cualquier cosa. Con el modo
         declarado se sabe qué es: rodillo o bici → sólo bici; a pie → sólo
         caminar. Antes, un paseo el día del rodillo largo lo daba por hecho y
         sumaba su carga. Sin modo conocido, como antes. */
      var famLargo = null;
      if (sx.largo && sx.modo) {
        if (/^(rodillo|bici)/.test(sx.modo) || /rodillo/i.test(sx.t || "")) famLargo = "bici";
        else if (/^pie/.test(sx.modo)) famLargo = "caminar";
      }
      var libre = !famLargo && (sx.grande || sx.largo || !fam || fam === "otra");
      act.forEach(function (a, j) {
        var vale = famLargo ? (a.fam === famLargo)
          : libre
          ? (a.fam === "caminar" || a.fam === "bici" || a.fam === "correr")
          : (a.fam === fam);
        if (!vale) return;
        pares.push({ i: i, j: j,
                     pts: (/khb/i.test(a.nombre || "") ? 0 : 1000) +
                          Math.abs((a.min || 0) - (sx.min || 0)) });
      });
    });
    pares.sort(function (x, y) { return x.pts - y.pts; });
    pares.forEach(function (p) {
      if (porSesion[p.i] !== undefined || usado[p.j]) return;
      porSesion[p.i] = p.j;
      usado[p.j] = true;
    });
    return { act: act, porSesion: porSesion, usado: usado };
  }

  /* LOS CUATRO NÚMEROS DEL DÍA.
       hecho   lo que cuenta contra el plan: lo emparejado, más la bici y el
               correr enteros aunque no emparejen (regla suya).
       extra   lo que se movió fuera del plan —en la práctica, caminar—. NO
               suma en el objetivo de la semana: si sumara, un paseo con su
               pareja le diría que se ha pasado de entrenamiento sin entrenar.
       activa  todo lo que registró el reloj, fuerza incluida.
       fuerza  aparte, porque no puntúa. */
  /* QUÉ PASEO CUENTA · 4-oct-2026 (datos/plan.js, `caminataCuenta`).
     Antes de `desde`, como siempre: cuenta lo emparejado con el plan. Desde
     `desde`, una caminata solo suma si va a pulso de entreno, si es de montaña o
     si es la salida larga declarada; si no, es paseo de relax: extra. */
  function caminataCuenta(iso, a, emparejada) {
    var R = P.caminataCuenta;
    if (!R || iso < R.desde) return true;          // la regla vieja decide
    if (emparejada) return true;                    // desde la semana 3 solo empareja con la salida larga
    if (a.pulso && a.pulso >= R.pulsoMin) return true;
    /* el desnivel por hora va POR FECHA (8-nov-2026): las semanas cerradas
       conservan el umbral con el que se juzgaron. */
    var dh = R.desnivelHora, dhd = R.desnivelHoraDesde || {};
    Object.keys(dhd).sort().forEach(function (fch) { if (iso >= fch) dh = dhd[fch]; });
    if (a.min > 0 && (a.desn || 0) / (a.min / 60) >= dh) return true;
    return false;
  }

  function cargasDia(iso, ss) {
    var e = emparejaDia(iso, ss);
    var hecho = 0, extra = 0, activa = 0, fuerza = 0;
    e.act.forEach(function (a, j) {
      var v = Number(a.esf || 0);
      activa += v;
      if (FAM_SIN_CARGA[a.fam]) { fuerza += v; return; }
      if (a.fam === "caminar" && !caminataCuenta(iso, a, e.usado[j])) { extra += v; return; }
      if (e.usado[j] || FAM_ENTERAS[a.fam]) hecho += v; else extra += v;
    });
    return { hecho: Math.round(hecho), extra: Math.round(extra),
             activa: Math.round(activa), fuerza: Math.round(fuerza), emp: e };
  }

  /* LA BANDA DEL ±10 %, aprobada por él el 26-sep. Un solo criterio, y se usa
     en los dos sitios: la casilla del día y la proyección de la semana. */
  function bandaCarga(previsto, hecho) {
    if (!(previsto > 0)) return hecho > 0 ? "alto" : "";
    var r = hecho / previsto;
    if (r < 0.9) return "bajo";      // rojo
    if (r > 1.1) return "alto";      // morado
    return "dentro";                 // verde
  }

  /* CÓMO VA A CERRAR LA SEMANA.
     Caso suyo: «hago mi entrenamiento por la mañana y por la tarde me llaman
     para echar una carrera en zwift corta y eso afectaría a la carga larga,
     para tomar decisiones respecto al resto de la semana». Esa carrera no es
     carga extra —la bici cuenta entera como entrenamiento—, lo que hace es
     comerse el presupuesto. Así que el aviso de la semana no es «te has
     pasado», es «así vas a acabar el domingo si haces lo que queda».

     Los días pasados cuentan por lo HECHO, los futuros por lo PREVISTO, y hoy
     por lo mayor de los dos: si ya ha entrenado de más, se ve al momento; si
     aún no ha entrenado, la sesión sigue contando como que va a hacerla. */
  function proyeccionSemana(lunes) {
    var hoyI = U.hoyISO(), f = lunes, tot = 0, hubo = false;
    for (var k = 0; k < 7; k++) {
      var prev = cargaDeDia(f) || 0, hecho = 0;
      if (f <= hoyI) { hecho = cargasDia(f, ssDe(f)).hecho; hubo = true; }
      tot += (f < hoyI) ? hecho : (f === hoyI ? Math.max(hecho, prev) : prev);
      f = U.sumarDias(f, 1);
    }
    return hubo ? Math.round(tot) : null;
  }

  /* AVISO DEL DÍA: el extra de ayer contra lo que toca hoy.
     Carlos: «si el plan manda caminar 30 minutos igual los camino y luego a la
     tarde voy a dar un paseo con mi pareja de dos horas… eso es lo que llamo yo
     carga extra que puede afectar».

     EL UMBRAL ESTÁ INVENTADO Y HAY QUE DECIRLO. «La mitad de lo previsto para
     mañana», con suelo de 5 puntos. No se puede medir con lo que hay: en sus
     últimos 90 días solo hay 5 días con más de una actividad y la extra mediana
     son 8 puntos. Se recalibra a las cuatro o cinco semanas mirando cuántas
     veces saltó y si tenía razón. */
  /* LOS DIBUJOS TAMBIÉN NECESITAN NÚMERO DE VERSIÓN  ·  26-sep-2026.
     Cambié los 17 muñecos y Carlos siguió viendo los viejos: le puse versión
     al JS y al CSS, pero los .webp iban a pelo, así que el navegador y el
     service worker se quedaron con los que ya tenían guardados.

     Desde el 26-sep por la noche los SEIS PEQUEÑOS de la tira ya no son
     ficheros: van incrustados en el propio CSS. Se pasaron tres publicaciones
     saliendo mal —el navegador servía los viejos— y sin fichero no hay caché,
     ni ruta, ni número de versión que puedan fallar. Los grandes del cómic y
     los del semáforo siguen siendo ficheros, que ésos sí llegan bien.

     Va aquí, en una constante, y se aplica a TODAS las direcciones de golpe al
     final de estiloCargas(). Para la próxima tanda de dibujos basta subir este
     número —y el mismo en la lista de sw.js—, sin tocar ninguna url a mano. */
  var VER_ICONOS = "257";

  var EXTRA_SUELO = 5;

  var ANIMO_TITULO = {
    "en-su-sitio": "En su sitio: la carga hecha cae dentro del 10 % de lo previsto",
    "pasado":      "Por encima: has hecho más carga de la que pedía el plan",
    "corto":       "Por debajo: te quedaste corto de carga",
    "fuerza":      "Día de fuerza: se cuenta por sesiones, no por carga",
    "descanso":    "Descanso, que era lo que tocaba",
    "en-marcha":   "Hoy, todavía por delante"
  };
  function panelCargaExtra(lunes) {
    var hoyI = U.hoyISO();
    if (hoyI < lunes || hoyI > U.sumarDias(lunes, 6)) return "";
    var ayer = U.sumarDias(hoyI, -1);
    var g = cargasDia(ayer, ssDe(ayer));
    if (!g.extra) return "";
    var prevHoy = cargaDeDia(hoyI) || 0;
    if (g.extra < Math.max(EXTRA_SUELO, prevHoy / 2)) return "";
    return '<div class="carga-extra-aviso"><b>Ayer: ' + g.extra +
      ' de carga fuera del plan.</b> ' +
      (prevHoy > 0
        ? "Hoy tienes " + prevHoy + " previstos. Mira si te cuadra antes de entrenar."
        : "Hoy no hay nada previsto.") +
      '<span class="prov">umbral provisional, sin medir</span></div>';
  }

  /* EL MUÑECO DEL DÍA  ·  26-sep-2026.
     Carlos: «en el hueco entre el punto verde y la carga unos muñecos o
     dibujos que reflejen lo que se ha conseguido… entrenando feliz, cansado o
     haciendo el vago».

     Seis estados y ni uno más. Cada dibujo tiene que leerse a 22 píxeles, y
     con más de seis siluetas ya no se distinguen entre sí.

     Si el fichero no está, no se ve nada y no se rompe nada: va por
     `background-image`, no por <img>, así que un 404 no deja el icono roto.
     Eso permite publicar esto antes de que existan los dibujos. */
  function animoDia(iso, previsto, g, ss, esHoy, futuro) {
    if (futuro || !ss) return "";
    var soloDescanso = ss.length > 0, hayFuerza = false;
    ss.forEach(function (x) {
      if (!esDescanso(x)) soloDescanso = false;
      if ((x.fam || familia(x.t)) === "fuerza") hayFuerza = true;
    });
    var hecho = g ? g.hecho : 0;
    if (esHoy && !hecho) return "en-marcha";           // el día aún corre
    if (soloDescanso && !hecho) return "descanso";     // descansar ERA el plan
    if (!previsto && hayFuerza) return "fuerza";       // la fuerza no puntúa
    if (!previsto) return "";
    var b = bandaCarga(previsto, hecho);
    if (esHoy && b === "bajo") return "en-marcha";     // todavía le queda día
    return b === "dentro" ? "en-su-sitio" : (b === "alto" ? "pasado" : "corto");
  }

  function estiloCargas() {
    if (document.getElementById("ent-css-cargas")) return;
    var e = document.createElement("style");
    e.id = "ent-css-cargas";
    /* Colores fijos, sin prefers-color-scheme: la app se queda clara aunque el
       sistema esté en oscuro (ya pasó el 21-sep con otro bloque). */
    e.textContent =
      /* ESPECIFICIDAD: `.ent-dia.ok .dc b` (0,3,1) pisaba a `.dc.b-alto b`
         (0,2,1), así que en un día cumplido el número salía SIEMPRE verde y la
         banda no se veía. Se sube a (0,4,1) para ganarle en los dos estados.
         Carlos lo vio antes que yo: mandó la captura y los colores no estaban. */
      ".ent-dia .dc b .prev,.ent-dia.ok .dc b .prev{font-weight:600;color:#6b7a8a}" +
      ".ent-dia .dc b em,.ent-dia.ok .dc b em{font-style:normal;font-weight:800;" +
        "font-size:1.1em;margin-left:1px}" +
      ".ent-dia .dc.b-dentro b em,.ent-dia.ok .dc.b-dentro b em{color:#15803d}" +
      ".ent-dia .dc.b-bajo b em,.ent-dia.ok .dc.b-bajo b em{color:#c0392b}" +
      ".ent-dia .dc.b-alto b em,.ent-dia.ok .dc.b-alto b em{color:#7d3c98}" +
      ".ent-dia .dc b{font-size:.82rem}" +
      ".ent-dia .dc.extra b,.ent-dia.ok .dc.extra b{color:#b9770e}" +
      ".ent-dia .dc.extra i{color:#b9770e;opacity:.85}" +

      /* LA BARRA DEL BORDE. Tres píxeles pegados al canto de abajo: se lee de
         un vistazo sin tener que comparar dos números pequeños, y no le quita
         sitio a nada. Llena = ha llegado o se ha pasado. */
      ".ent-dia{position:relative}" +
      ".ent-dia .barra-carga{position:absolute;left:0;right:0;bottom:0;height:3px;" +
        "background:#e6ecf2;border-radius:0 0 10px 10px;overflow:hidden}" +
      ".ent-dia .barra-carga i{display:block;height:100%;background:#9fb0c0;" +
        "transition:width .25s}" +
      ".ent-dia .barra-carga.b-dentro i{background:#15803d}" +
      ".ent-dia .barra-carga.b-bajo i{background:#c0392b}" +
      ".ent-dia .barra-carga.b-alto i{background:#7d3c98}" +

      /* EL MUÑECO DEL DÍA  ·  DOS CAPAS.
         Primero el .webp de `iconos/animo/`, y debajo un SVG de reserva metido
         aquí mismo. Si el .webp no está —hoy no lo está: Carlos los va a
         generar con Gemini—, el navegador se salta esa capa y se ve el SVG. En
         cuanto suba los suyos, se pintan encima y mandan ellos, sin tocar una
         línea de código.
         Y va por `background-image` y no por <img> justo por eso: un 404 en un
         <img> deja el icono roto a la vista; en un fondo, no deja nada. */
      /* EL MUÑECO VUELVE AL HUECO, Y EL PUNTO A SU SITIO  ·  26-sep-2026.
         Le quité el punto verde para hacerle hueco al muñeco. Carlos: «el botón
         verde desapareció, no sé si programado o por error». Programado, pero
         mal: los días SIN muñeco —el futuro— sí conservaban el punto, así que
         la tira quedaba a medias, unos días con punto y otros no. Peor que
         cualquiera de las dos opciones.

         Y la otra pega que vio: «los muñecos no salen del todo bien». Cierto, y
         la medición ya lo decía y no le hice caso — en el sitio del punto caben
         34 px y ahí un dibujo es un borrón.

         Así que el punto vuelve SIEMPRE y el muñeco va al hueco que él pidió
         desde el principio, a 40 px, y SOLO en pantalla ancha: medido, en el
         portátil sobran 80 px entre el punto y la carga, pero en un móvil de
         430 quedan 25 y en uno de 360 solo 8. Por debajo de 1000 px de pantalla
         no se enseña, y el móvil se queda con el punto, los números y la barra
         —que ya dicen lo mismo— más el muñeco grande de la tarjeta del día. */
      ".ent-dia .animo{display:none;width:40px;height:40px;flex:0 0 40px;" +
        "background-repeat:no-repeat;background-position:center;background-size:contain;" +
        "align-self:center;margin:0 auto}" +
      "@media (min-width:1000px){.ent-dia .animo{display:block}}" +
      ".a-en-su-sitio{background-image:url(\"data:image/webp;base64,UklGRlgLAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSIYFAAABsIVtkyHZ1h8RObNt27Zt27Ztex/btm3btn22be89XRkZ/0VV16xVnVf7KiImAC8+F0vJpF5q6DStlAFL7HHqKbsuCViVFBt88GGSfPj968EqZDj/ebK4F/KZU2DVMVxC5iDJyOTxsMoYtnIvHFvKM2uJ1kXxAzp7Zn4aVhXFlqWwb8Tzq0BrknANcy86T0eqy1tmk+Pq2rxuVryqNjfHrM6ti+Egln5RNobWRLDIg6X08fidKqpquJxNn4aHweoiat/jKLpKw/dBUVmRhX9EZnfPTn5oWqU2UFngFU+z8/azAEFdxQwAljz/M9/4xgeOXwgqqKkmBZDWPuCwVdBtqKgmAbDcUe/7Vybzb45BSiaoppgCWP2srz1OksVJvgZJUE0DsMZFP3iepOcSZHjm9UjVUMx79HeeJ+keHBuZByNVQrH/P0m6B3tHeWYLWBUMuzndgwz3PnTetgS0lyYzmQRNv2FDhjtn6/zhlMk4NUyoYVsWdjY//QajDzPfhtSlBqxw6QdOFcgEvCsyI2a+ccZ6OIu5FxueiwRADVjrrY+R/Ljp0ASLP8xg4QkA8OnZhPtuSKbAxm9/hsy54b6wgSWcRGfhbVM6pfP+j6UfSzy4FoCdPt2QHmTjFyANTPGdcGa+CkmxTmb08SCdf179yG+T9CCZnZtDh6VYp2EwfGNownF0zjo4Q4YHGU7ylVAMO+FyZjp/JoqENzL38ffNRJCFxUmWTJav7QfBwAU/pzPzMiQovk4fF3wSpzGTDJLu5FMf3gJQDFyx2guM4AurQwXyd5Zxzt8Y3sCGZHiQt928MqCGoSecS6fz21AIlnyM0edTmMbXOMqZ5E+PXxAwxfAV3+04RxIUm0afzOsxLYv9iuRzH90VQFJMoGLl5xjBmVWhSDiEzvHOg2GCec/84PVrAmKCiUw4l07nTyFAwjnM44K+ARSCthkmNeFdnpnjRqTW6/s9tDAEkGRJMbkJF3DUBDeGAobP9Cn8BQSTLzr/d0m+FApA8HP6uMwPwioAQTr5lp2h6PwzS5+rkWoAAQBFW/G1ksc5d5Q6QCwZOg2nc9TnAzCpQl/R6V+yGcPCdyFJXSCY96ss0cXMWzBVF8FqN+MSenRF5tVIVUm4gO/BhczRwXCehVQTwS8KP48bmKOD4TwOqR6KzTwafh7XM0cHS5k5AKkaCa9hZsPv4Drm6GBwtDOsEoL5b2chG/5YbmDuYuGjW0DrYLI/C0k2/A5uZe5i4b3Lq1RB8dnIrVzerngncxcbvhlWA5WVn2W0wjfAFN7F3BXl0aVEKzCNa5hJ0vkrFTG8i7mDzhuQJi9hyduidJ2PBDG8i95R4t6FRSZMFdv/m0GSwedWggJieDdLi84rkCbLgCtnWNjO8VUYAIjid+GtEvcuLDJBkrDc18nCzsLDkFpI2JelReflSJOjgn3vZg52lnL/giIdUPkRvVXi3oVFJiVBbyGd3THi1TB0G3ZjadF5OdJkiGGNHzAKu0vwnclkDBQ/ordK3LuwyCQocMyjzByb6VdBBOMNe7G06LwcaQIUC7+LdHZH4b92gQn6qvyU3ipxx/wig1Os/Sd6sNvJty+MhP6GfVhadJ6BNDSRhf7Jht2R+dARgGG2il/RWyX+M6/KwBLOYMPuEvzBqjDBrA17sLToPB1pcO8quSsz3yxImJOKn9BbJe5YWGRob+8K5217QBRz1HAAS4vOy5GGZTiUoxLh5MeXQMKcVvtdeKvEHfOLDApqX2L7ufMAwxw3HMkOMjaDDkswz5sf8Ge+sSFUMBdl+l+ltMLXHRoEWHTDlQDDXDWcxFFhjPhTUQxdDIAo5rLql9hutoMNDhBVzHWR6Zfcxad/uDMU9V5g4xUBRbXFAIii5qKKF3kDVlA4IKwFAAAQHACdASpgAGAAPj0ai0OiIaEWOb4AIAPEtQQ4AMb6C/8B+IGyl9s84G2v1T8Mc1ef6EB4nHSQ8wH68+rr/dvUj6AH9L6hD0AP0z9Vr/g/s38B37g/ul8BH7Bf//rAOEg/rnbT/hK9Csx1C/yviX+rmteeIeol/WvP3zT/RnsAfyf+m9W79sPYP/UBInjKfxX5I1leAe5JA9Xmgo5ZrEdM9NpLzAYDQPioorzXcr0KzeBl/f82qB9B0NGdGTQIlP/RzL1AoSfnTSXIGKFFwpwwawfCavnTv+kjBFJyLJt1PPDxXyTh++QWUAD+7EHCh5YqLX3DGUN0RUlhbN2QZL2Rmt+WYIgd7wCAueH/avLlANL7Mhb6fqJ3yccrQc9xHIn7L6gfbuotwlgXVv6k+flfhKjWwbefw7bDuA4NQSFVd8LPwARhYH9U6flyYSX2OeZHOzPE5C+Q+kInkB90AZOlLWbOtiQoy8kThRFiJkHdnWhILv/kya8KvwQsDr5OfKonagHlEnb0FwbXZW+GIKW+0ASr4a33Jxse3+6PJz7W5DdZ3R5QJcW5QbF8Hldxemld5trzFFnzMfv1J5Rc4cQlP6VMG7/ygpnDNgzW7dswjZiDYlaHTms0YMNMPnqhFB5zSj38+CG16stwVnEHRmyhcXQP4piSJuB35RgErjBjMhGgsEgwIYtItpszTtzXU0tuWHkZMFNyD4PQhyFR1QMx2y8pE8xwx+7FKf+thDg/wUVP6HTri59R9dFEhH5pnaNNIY+CDQwNQa3bJgzdYHPcOneA98d1tnPIvi7IWuBWpKLe6HXiuMxBZuyjnfxG0401BIwgY3TaVv/Y9bHUnlueuCiyKm8hin4qPPGicWD5y0DOd3clixLWA3iv3tmQAG6x54ebNnferqnu4mEFDaa8SYnMXEZRwhXKL3RqdSzx3Wvl8V/FSnV9kxopv/iRzWk09QzA12W9AZ2Rd6/svaLM61DldMiSoSieCxsOnYkpU6wd+8h35Ktm+ASP1CAdfk5j1TJA3/mLoN0DkqnrN15pV+bTp64wYopWSEx6/WRX7UcfYK+hPth5hIa8OuHmEmDQ790wU0Z8ZCWy8HPez+7a9lqKtplola8fg/XQZWsTOSlXMDq4izeb7OZwcBU/oRs2XmzX24m04/ITGQTp0UyETMylsZngyNm29jqTzmbSwCfaieVZY+9RGL31HT7nXQk/XWgrzX3LSLAIzEBTSvHepeV0XgQNr/9RMsn1oZ+SWittym9CF1pk9BOvgNWUWMgAQqNdqRm22MFuH5yaOWyWm+rQsu0d1/q79muR7m0lfl2qQ5876o3Nrl9DMFWwVsAnpUP8uyuma00c3C2TbAT0nTKt0G68JSyCB1PmNZhFD5POZgNodakeLAY6q/IcMCtWaPr6ZE42XSY7FFO4lUOhmqIEpDmVmWnXMDo6g5ngwVtu3sHXD37I1lxFNZamH+kPAZEfRaVwQ15vEBeEO26xb+T1zi38vl5LAIyI7fQQLHtmxjVZff4LSaqHAthL3W5CMY44HAcutqu42eLEp4KwsQ9cdMReufW6SZ9NJdpAI9ga+nY/NqoAXe8qFzGdJj/KLGDqS2q1+LVIq3XETOG0TugM7zPXKM0Fv685TtLBztpCvYqb4rNEcNp9KLLHxsr0r6RQrEctWjWLs/GRrKPSK0QMYuVFVcw6IqeDANsXExMFmfC4sB1DAeJyy+nv1Mfm1r0mDEtY2AHfjbh/MbQi+uiGepv4LUVjr3ioZlfi+cYSlua9/CBqobxJsBL//NBf/mXP//MVBuD9zpPztU4ZWn4HZPp27WsVpPLEjmWEmXmDA0XuL2/kZ2wp/HmUYkDIW1ZzKf/djRgf2oujGSv7Nt593x7YNni+R/pfjiRuDvE69eMGQ70UiWzcRbdB1mNKEr/Am9WeftAiAAA=\")}" +
      ".a-pasado{background-image:url(\"data:image/webp;base64,UklGRuQLAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSCEGAAABoEVtmyFJ+iIim2vbtm3btm3btm3btm3bHnumKyL+96Kyuud05tVeRcQE6P/qzofgXX2FoNLC15Pz0qQLbrje3IUU6shLa93/j0Hjy4vmkXO14zX1AwA5AyNPlFzNeM3+PSmZgeUIj3V4VyvOd31Ig9bW4AaFWgk6lwa9brCJQo14zTwmW++SfdbuaqTQ8UT6mFlFoRac8955PWupL9FOUlE9F4JKO3/D+pJ4XKFqLkjyU84zw2SabNj4eEG+YkEK6177xaA4bOAlHYPHx5MVc0Fde39E+af6ktyXaOerqJKXNvwccsxm2UZNeA2xL5kNFCoU1H4RxExpYpt5U7LeZfu+27nqFJrjHXJK1uot3UGjdw02V5AUiuAqUGjFf4n0NrH1BL/S6IX1cIuCWvp+V2irUSRIT/6NATnnPHSWmb4nx2xgOcJD7d5J6r7wmC0nk+tnhbY1Mok39QiJ0swPM7ffDmAAI4/3cpK83wd+30K+XxU6iJwhst+kozASDz5Gzvy7mRa5+bsRMOzDc+aQc2r2OgjGTCLXjwodRjYwxky0KwmzPNMlRDK8vZ46Zlh6iWklBUnOSyp0wtCH2p36b6FtSAYkntErlkg85/4mgyUak6u08Cp1kpymC+pHQSs2slGy2+QNjMSWy5MBLA2Y1IXgnZOkoO03lpcU1J+95hpgGcCIU2xNwhjeebXFEgZNKqeWhY4aPp3zkpzrPy50f0aiOfGZHiCRuLdjACmNl/N4UE39udBVREqjXdU1CiOy/To0aO6L13Oxsah8vwralEh5ZvVlyEDPVDcnftxjJGYMnqw3QbfAagr9yftp/rVcZgxvP9UiiRfa/+ad6afKYPw7cW+cpnngpODUn4MeIFGeeEpfkIjsswgPdmlxIPO5Kh20NomWkf1mwgxj9jPudd6vTSbzWR9cCP3LdXzVG2PWfYhkvtSCQW3asOTLPvT3oI3ItMz8qsdIRC6V5II2IJN4Ra5Sd1hsFbnX/4eR2FJtToX2IZJ4XL46Tp0/kHuz/3wYxpgZ5aVC+xOJ3KhQpSmGYq2MOfYmkvnYOzWdWnKpiurIhY/JLTID/F0kIje5tpKLSk6tVKEziS0ST7vvyUT2k5wUdCeJyB6V8po7mpVFzpksYxjz77GcgoIeJJHYQqFCCrqJ1GrHBTCMYZ0v/jqFgnPvksisXS3vZhplVmLMuy2JzDv+W16d0LnO3zFI88tXSUEXkZqMYf5CIpFLpsmZl9o09TDMGDmtXKW8m3GUGZD5WM+TiGyzKilyj1vcjMxvXRVT0PkkIHK7+5OMMdd+RBrstDKJxBtyqrZ30ww2azpg2gyZAe4uIjHvthuRxOMKFVOhk0mQWWZNEomX9S0ZY9GTiEQuVVE156YcaGb0THQ8kch5E/Zg0Jji7pIjq6egM0iZn/UUicSm85tZ5s/iZRKZDRQq59yUAy3ypH4mY8y5Ew0Sr4efyBgr1ICCTmIcp02VMGP4RLN8T0pc2zUGM0bPKF8976YcmNl8ectke79Ns/5BDxd1xZRj+iY41WCho2HdVWjYOK5UhxYfknlVr2NwhEIdOD/Jb5zYORgYu4B8oY2S5SUmfbVnwFHyqsWgXezvqed/Y8Aby6pDatMl5F8W1CTSdHK14N3ixodzyKvzupUUCn8QDXoePu3CHw5RUQuFjqWHcY9fdv/A4RPJFTqCmGnetyac3iFnmu9QUKHDiViKY/N+9eA1bwPDUhxn+6poAURqotD+RErjPPI15PVMWeZT71Q/XtOOxJoiV6mooaCNyTRnNq2pG4lNxrCp5OrHqfMXclPiKXnVT9CKlmmOHKiihgqdS2wya8wjX0Ou+ILclHhHTvXjNU8Da4qcrKKGCrcviWbLC8vXkNdjxKbEh96pfpymGIw1RU5TUUOFtibRbGkRhRZHtNq3ekF3WGzKfN8m1+IQK7MDq+f1Mqkp2gMKKg1ajlTC2gpVK3Q5sYTDVZTJ+xfoSamH9wrvqha0ODmZRRs5o1wrN/X7AD/PJa/Kex1B6c7yau3Ufdgzzx09lZxq0GuL98eMfnVtefXWqdSrFr002yySV+9d4X3hVJNBkguqde/1v3gAVlA4IJwFAAAQGwCdASpgAGAAPj0ai0OiIaEVyd2QIAPEsgBqBisCR9u41XemLs+t5J5yHmAc4DzAfrt6rnoI9AD9ZusA/a/2AP109M79yvga/af9xfgC/kf+B/9PWAcIfaDlQJab8/4nuLf/M/4Dyqpjf9f8/rNj9L+wD/KP6dvj37AIDuqQqRBxYNHU8TJlyXJ9y+CgrWyLKch5ScnewjZsg+Svkir+SYua7KdG47/yRPJtIhIEd0PSptyVJNTUVaM/rZ2meSgX6MKuHZMIQPIO2PzCJwxbcms5wf2YiCSYb/mKGdhyGAAA/v6lNov5yX+4sNLeoeFP+Azaz9kkahfbfoJcb5ONV7PELFForWP9tJp2KAVl4oA8aCw96Lny3uj4JNjOVbfC3WUNyUx7/zCZ/CdKE7QyydVaDHbIyMXLU3AOS9SEBor/6NkI32jp/51AAyeRRd/pwU13X5zlk+UuP/bj5A5fV5syfzmSkDPL7/88f/Gonbz+w1NYOzL2AXUbg6gWEeP3uXf+WgKaak85ePA1Avur09kr2r8valL2faz1IMoKRraMk4XWA/Dw+k3bzgYaSWzuV6VTe+x+BSxHe8gYg9wZOfGgfjlB7FSO5rWRqberb9CJeOMv8qFWqu7SYrK3xFYcrmJePHKmaaj4pVWxnahqDGWj5k3C6VZS36gZFk+CdWRnuSS657Zrkh5AzoCyr35Pe9h3lcwCZu+yR4rOiSWJiKEHMK4jDCiKtkEmwAaCdHRauc2gy+uBThi0Q2uxn8v3ou8NHhXbVmc1PKaWH4vJ7SvD8gUZjEy3PIxby52o/e4yYQ2SOPlSfgNUkj6NxrcMGbaTP/eQFb9zLouWb9crmTEyDyi+1dRokYqbY/NWdl6ukXopaYy70mbGFGLZtAaf33FTTcIZQZu0N2ZjtoyxkNq2TnQzLJfWSjFyJ/yYoDlxBt6Bj/dxH44ePTqGEuwFzBO80r1SjEc7ILrCLyNcH3DaoOOpwg6V7/hajgkHGh3EPdA6O1Bccrm0FEFnu+QCvSU7GeH8ZP/aKUevCIMGg8EJqP2y/KuC8bW0zH+8kjCntfUyv62R+4vwebVU44dhr/7S64f3IFkuifsf/4mCrn2pIwjpjhIurRzYJAxNd4qoyGUlNdsvshDnTWL6f5HcZLWrW5PENU+s/04EYDETFk5V2XxxvBc4uZQmt2mBFs9sh3/5oFFbTGPn4PC2c9g7depB+emFfCO5U82aRHwAPdYxzzhnsiGu0IFltCcYZK8M5EDV59ZowDw+pIzLIT8MJvD1sI3JUIHsFGFlsu00XCrIKiKQvDj/PZH8AR7Kff+yCEatqDpnCp4PQaKs75R/Z/ZL45G+eVq2q0lAqyaX59H7WuwmTUQUdR85lsoipK6dxykbONLrtCdgLzNysFXzMkqX+Ib+ihVVz7Utpjmh1NUeHt4P+Dq1PDeMknBGVq+NsqQBc3mApfUdQFu0acA4RNxYV1hPKu3x43zks9f3u+ZXnOi2WSNqaovbl437a9MZ+sdHV5zFOLQzF9eUsHBjvF8TNE5JpV7roKnpfMYR5Jo2Xwfk73eJU9aUPJc3zNovslM/jk0pj30NrE9DF6Zm52T22dVrF2+9PfHSU3XOCbymrf6frWzXzAk1XG/vzASLMiU3p8p4TS8CglpjXneUFPuNX2d4W84yvy0zm8XCnqeq96XwCfLzN60ReYqI34iSeKqHRdzDUkmWAhsUSswz3RPfY5gxT/vn02czC8XpmekA+uqMNxQWVvg01v0Y/Pt0obvEwzhPFWYN33zt2ypJhXKjFla8zXINdNVaHeFx6/0oSdfQCeJ1Rs/ARM9Y7MjWCeD+oAZqJYAJWzR++lKKWlpik6bSp4T2ka21n/3sORcC1pzbAhMkZdxUXI5WwyJZR5k+QTIRAAAAAA==\")}" +
      ".a-corto{background-image:url(\"data:image/webp;base64,UklGRjgLAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSK4FAAABoERr2yFJev//j6rqsW3btm3btm3btm3btt22zfzxLCIyIzpPLGcREROg/103LsuyzJm6Mk5Nna0lK3VucPo1V126w+ySqyGrbsf/QeHQOxeVqx2nZb6H5L33EUbsqaxmrFYaSiNSmDwcL1crxs74L54WY0hbyNWJ0x14Wo70ntmY+rBazsfUGp4zlNVHpkvxlAzpZ2fqw+jjFMqAX1a2Loym7UsqFdhdrj5mGlTJHnUyQ/9K9qwPyfxALJXSGjWS6d7ky8T0X5dMbThtSCjjuUqZ6tPaT/GtxTh2PmPrRMuOS6GV6DlUWZ3IaeeIT0XJw3laUHI1IqfthkHw3vsAQ/fUK+M+WEfG1oecFn1wLIWj7pnFvgn4S6xcfchJC+553Z13X73bdFrzD3wK8NnKMrY2ZJ0kI828zQsQgOSZdKqUVWNcZttOJuv26oj+gxtApDDA24vImVLGOUmyps1MpofIx5BomjxD9pNcS8Y5STNvsf+SanenC2mkGBOtB3hiDjlTZJyVNPMhz/cHHu0wpp2cdsInKkyB3jtJTjLOSppzhydHvrDJAgssf2T/p51rI2NmHpgi1TbgrpnknKS5931hMOyk3e5485kTVjnYOds+mc7AU7WP/LuNNO8BL4wEPplt+T/Jj71mOSkzbWLMtD1SrCTw8uM0Ajz1/Cjyl+roiPcheJh0+wKSa49MuxCpNMXRuz6Bjwnwkxm2+bTPQSSfAgw/dwbJtYPVa8lXQ2L4Us/QIISQeHf2DfsTEk1TgH+PzmTcVDOaczSpIgJ/zfoCDTycMu1NEGg5efhxd8nYqZRpNwKVB77KXqZB91WW+YUYKRsDfLyd5OxUcXooeSDFSvC8ovt5aMbjE57mKaUYYwJihDfXkTJTnVH2N5F8qoQGt2utOV+BSPNAcUhAiMT7FpcyU5XVco0EMP4nUiV4jtlwKD7RPBD69vvri+4RIkCAsVfMLrmKMh2Lh8j303xNqCQlINA8Rl5ccL5FV1x86SUuHE8kH6Dv6TNJphKnZ3Keu7TE8BSrAFKieYCzOm/oN2iyH/3Ougv8S8yRPHQ/3MpUYNT1HxECOxhtj0/VtOoZtN7CP9L09Bn6EnOQArw5gzXlrJbyQGLcPOrQVUwJ+RhTNTHy/iy7TcSnfAjstpgPqQDiFO6TK5dpfwIEvuno6Ojq/ILmoQoP57jrIVCcQmOp/fBNSHHS/LIV3IcHz8XKu5vffvOtt97+6fcxpFIp0Hf92T4hJJpH+rkH8E2ANSsw7iciRO496vhjjjt0j022yO+20TxnE1NrEZ7otskQPC0H3tZfNJqlFcpZLTKZRJUfzXQ0sSXPlEN1DgRKei5bcDQh5kLs3s2YMpl2J5CP3nsfQixMkW/1DbFZCvyx9GzvEiNAisGnIjx7LfAWBB985GA5lTs4FZX2rHELvkmAR7TZSDwpBh9pOYW4jvb/ByBdKqsKdqVRTYNtbmjmmXiETobJPpCf+O9bt40lFRAZsqCm3/fhV29fQ1bljZm1H6FKz7jpXibkYuKHxfQYhaH7i+duvVCHtBs+FRD4alqjvFWVVmv+QqU91ly7ERMkD7eYlQfAxB6vXL7n0l3K207dgC/Cc7u6OZdZVWvUufaue+9Vdp9dptsKUggRum+p3b979NjNF+5U3mXOGhnX8TmhCM9+ylS9VcXL3doHYPits8jN36m8y5w1KrZaeHiKRSlMWFOuOhnnsrIuc0aafrXd9txiTslJyjJnjVp32gafCoj0nlu2uqqNU6EzkjGqMtMF+CICn3Zzps0kY51zRtWbTC8RivDcLdd2U9+Ymf4hFiXP+nJ1I6fVJodUgOd+ZbWjTMfiiwIfyNaPMj2BL/DxabkaMna672nkprC3shqS1YI9CN4Hvu5mTB3JadEvAN6eS1b1bGU2PuWkdSWjurbKG6P6Ni7LnP53HVZQOCBkBQAA8BsAnQEqYABgAD49HItDoiGhFjm9dCADxLQAarygv27qatT98/KDnWeGfAHOjm264/4Hny9QHmAfpZ5yvqM8wH6q+sx6APQA/WbrJPQA8sH9sPgm/bb9mfgP/Xb/9Zpz2ySNveVmWKoviuxK+m/YD/lP9b61Xonfrggdt8+aeUp/zYEhER4+Vi2rps96z5rjMAoGXM1OQSYAcXD1SQqECuCijhAteQUAbzVdLca5RF3bxoG4Lj3qzOUSWl2nxzTSbr6Wrn8wG2E7e+54d6f/wdla81ak7jTyh9o4OBqbT40O7aM/QhO9AAD+/qU7Z95eDPhO/UL9d1Zw+sB/VUDvF+UadQHP8BGfzlyLrdqDHfkiegYOFxx0VyT/UZj8PxAx/5UsReQlBPm+QeiqVZ9tZeF3rt0FhndMCvsMsUVyMvOlFTf8S8bn43f8TtWb0LHjb//ihxcl+sJ2e4//DXgVOpfHRqOzNY5/yOn83SGKN67w6GxU7rHn/byWs/fMWR+re1BQfXvmzuI7YfQVgyWO5V5+3gAqcEDQk/y8V1Tw5U07LEV6q8PWKHEVSl8D0F/qJNUumZ6RRShZl5vLs9LE0ZyQTOrUBEUW+L83yo60GQvC1LmlISuzVhV+PMkXlm+692ktKVcV6bSrvuvHMgoimoiLJqfBZHPm730ifv9CPO6havWpPSVNBNMdFjiv6+8T0g/X4HoQE9sBBcgVGswJyOcBFeGGWMvjN90DnD2hO2VumnkBJACz/XcTS5R75nxyZ9LTKPgcL0NNTPn/5XuZ/nfVTBDsvnYhnsiX0tPU6mz54eCBc9uLYzMy3RqQjXL05Peid0ChrgJCANQMxtzbgRi+XQfVSoY+MfoNY2AxIOKgFmIV4+j4d0RTVDd+eE8KM3jowxeFw/NxCz88z6YT+bwf/WpPMZ1ryQwdrJx7GX9RGYh8rJBN2QIn9DLzVEJ3S/5WKqenymyd9WOmPgJBEMJ7DYPBMAN/q38O4N19qqRDnOqYApm0jaGscSqQaOBm8CFp7M3E5kxFBaI4hFdiHfNAefxqxXmepo2oDl+RrVpBrJctEHl+Fi6mbqFlSdcNBJO2ysx0Kx48DQC7s+/pOHMfE97W6QEAlOBjul2zuTeincpcrjnZwevjbjBDLJp1eu5dJvVvJigIeQxozkuo+ELQxOdX4hfVnXbTbheC1KJVhLxdirg0Tx6z6+pM36juKYBvyyo1yQnKILKj3ynxqOdvzh/UOMVifJO7+qukXaCbI/5g3/m/Q24620H+hn/uXw5bxD4/Dul3TcjMDeOYpkK7R0tnPNU8ZDcliAU905PSO13J+JtesT9uQo/KgP2/TchkZG1SWtsGk46mbO09FlF39U296l+lzjhOFt/0bn7LwRLkwu/yXmw3J46x9yEfVmYXEM4jvoNO7LLdLB8m/hGlcog8EGC2eODU2mZPo6boTbp8qvxUVZh02JcBErlEi49r7xk5Q546FDPu6+D8qTdW0h13qYalfTU0Wk+8qGk+f3fZX+Qplx+Col4zNnELrmaGMzzERFXphVTZ9AYDi0ZndIpLLR/d8D3LeK2wHKF1Rt//ZogQABFCa+LGQLNFaHu8z5u/87zZS77FSLZAu2yT6UwHuEXrvS+6oSNKZvf/MltPxa/T7nqQGmrgq7gtOxHP+YPr7xHp6nI3gMmoeauOPCOjnLKWHrfxB/BAa/+Q5AGY8fzYG96axIP52tXkixdM75V7JQmVg2rdyKtFiQ/veHXQMUcpoXxHnYc3Yklx+Y74+Aqr/PgFVAAHLm+KvgqY4XcK6f9yKfQO/C5ooQ7zmN/u/1U3c5HnFmwG1feAAAAA\")}" +
      ".a-fuerza{background-image:url(\"data:image/webp;base64,UklGRkYMAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSMMFAAAB8IVtm2Hbtq293xdRau22bavZRrdtm03dtntvZscY3bZt27ZZW716LYiI7z0oqKNmyaN+jYOImAD8O1u895Itcd5LlnJeFPPuf9hhK0GyI1hoi4MOXAIqmRBADiQ5FT47HseTPEUcNAvAkjg1tIdZ2Zoa28MszKvoesWgd3877RgWOTNbE1nk9O0/f39TuK7yGE/edGw9ycwkFjnxDPIM+K47OtnVdUTguk4BrTXp+JSOz8Ix5ANjqqQVmBcQ11nvnXf1VQCgVSZWnUKemJF7D2CJs4CVn/jmwgK6evRrbwwFprLIiQdn5FjyyQtY4pSl+95DcsslNh0+otHhmx2w28h9d95y+MgRI0YMH73Bkm3ktz0XOa1qj4wczlhuY+D5B9NiOR69Pbv00r1ZTuQZp7DISSdm5BDyyZNZ4rRFNrmPZd4wf6/unezWrXu3bt1r91noPCvz8wFLHZ+l48j7t2OJM4ExLPMzRdfewxLvAsZm6RjywV1Y4hzRATSL3V3BabVT1+IAFArqtKZ3C//Mip3p5LIsHR3CfWNY4oOQhX5khafBo7YAWHaV+QGH2k62YUzcFJhcdXwIJ2RhDPnoeJb4CAq42cr8oCC1BPMc92Jb8dsbu0Pr4E5W+NNCgkkscuIZ5Oldp1jz6uuGHWlFm4NW7MwYuTV8lWKpl1mzfBhclcoqRQa7Hq2YyCJnbnTT9A2hXVV7LMu8FR7zf8sKn4QDIDr/G6wkMwvGHeAAeJzHkLgpWjGD/9ityKi4Ft2y2BHOg/M4nyFxUzjA4TRWWDPaNwuKQGSRXy3al/PAYxzJM7TVaxZqrrrWmgoo1ixatDdbnAjm/TqlWozcDg4eZzIGngAPaK+hvTya0GE2Q+QYeMWGkfWDTYJTbFhMyf5YUhRNqKpVKmuWUkptq6GAwbQG+F94jycYI0+DAwB1Kpmq73A5Y+TTUsA6FbN6NhHz4CjGZJ/Pq1LVtKILfm4p8iJ4915KdSJHCfqWogVuBYfmdtiUwQL3hRzFcq3A11uw/LdMkdfBodkdLmawFDdFyx0MIaVYYXt3LPAqY+JXi6g0nTj/JKNZe08sdBtrfj0MCz7FaDENhEPzK5b6gsnYtg0wcPLzr916mGLppxhY4THwyEOH9f9kSuTEHUcM337nUUO3GvsFAyucCo98dBhSYjI2nFjh9eIkJ+CxTQcTQ4wxpRhjSIy8TlWQmx6DfqKx0cSZEEGOemw416yByClQQZ6K+q+ZGtpaCsgXLPBtJ3aDz5v5OrPL/+H4phM7588CP3ViN8kZh20ssaFbofmi8iwjSTNLJM0q64jmiZMhTKxrJAMnwucKrmMgo73er/vxTKTZ70uK5IdixTYzMnJHQD+xRAZOgM8Pj9MYyMQPWnwrjmIkk73vJTdEWj5lIiPHwIss+iuNTNwaLi8ctmQijX8tBYHDZAYy8F5oftxggQycBQc4dItGGjtWgeaDYLHfaaSlblVQPMNIBh4Pnw8O2zGRkS+rAIDHQVXRXhPJB49JFsjA4+GrBMu20WgsrQLNBZHXmWisrAOtguJBRjJxS7g8UCz/D42Jb6qgppcjGcjA8fB54DCUiQycCl/LYShT1XVweeBxKEPV0fUUy8+lMfElSD5MqzIOg6slcJ8w0fjrIpAcUDzFSGPHipBaUDzISJr1gGs+wXzfMjHx05YGPK5gICN3ywPFqiUaAx+AooGDGMnAC+Cbz2EEExl4KXw9h2E0MvIuuObzOIah6shGFCu00xj5liAPZlQlbg1XT+A/Z6Lx7yUgTad4kpFkXB9aD4pHGEljb2izCRb4gcbEXxeDNOBxNQMZuTNc860wt8YHHo16nGiBDHYEfPMt2RYTK3Y7XCMOm7NiVuaOcM0Gh9lMiRzRmGjLCyT50QIiTSey4I2BPx4MRcOKZW/vKD21FhS5uM6ARSHopAArrQoI8lAUgEOnRQFR5KQ6wf9SFf8KBwBWUDggXAYAANAeAJ0BKmAAYAA+PRqKQyIhoRY7boggA8S0AGbBDi6O0Bx/oCfsXJfzAdojzAP1L6Rn7OeoD9Uv2w92j/R+pv0AP2A6wD+0eoV/AP8p6bfsTftd+3XwC/yj+yf+7rAOEA/sH0V9iNcBTow7zcuK9/0D/VedD0G85X1B7AP8g/nn/X/uvaR9Bf9W0b6zbCx7Erw7/Y4UFHshyJdaDKUN9i2BPIXOW2yb8wY34MtdlgH6ZSdmEicIypJFnU7Czm4UBKCtvfPvgvTpK9A2b7axdLYqz9B2ZCeJOW8nVNjUxFFl0TMAxqueR39peTwDycGLj25yXiS+jx3LNn/nBMWBUAD+/DDGmbqv6eaWFcsOhQHoKfTP5OOpF9SsCijZ5zz5Sltzk5u6NuyLSFISDMIPKpjOWcD4Qg4LLXf1WMRuX7PA772UanMQ4cph+kDuXIH/5eTmT07SJ1G2DzGLjmne1m4E9wx2QnXGXI92/i/Oj//5OX/4gq0y18cGsz089U/maNWd8bmu++YxEsD0S3HX9Zo/WCd41LskjcOCIfHUVajaDq5Qn2eL907BTTqlm3mZA4HIM/Ih+prRYi5VbYMkQVjyfFz8d8SWCoEbGzjjr3bFSYE4fVQVmy65rfoOJRNxXSvfuHcy9YCl79qEUaUWegQP9kKXh0rC1oJoJsDFlYnN4CUoJ3lbSqIMX3yYjBg2PPytevB4IEcCz613HDUhH8LMkgygTf+apOIL3zs5RiUHG6Pm1JbzEm/j6DQb0F+x94dTTOIElOVbtA5XfMNhQoFBQf8L77BjsebtlfBJBzJVYi9Kvqfo9xr9rCrfRYGz+mEOWKzQrmRd2zmQ3EL74G59hQ533P4qGa9DcU6/O3DcuKcH3aQslALR9WDBzgsvDR/FHpRJST93VkIHgNsrKHKNHw4Fmp/TAR249xgv1HjOx3Mo5WdUdIsgmA6n4Rtvfvbo2rQrguNjEYfqQrU7K0XC90U5rlbsj0WmuI/m1z/y2RmVTUX+w2KOnJpKosC9jks6+LbKUSsrIVZO/xV/YNttwaLP+bprFifGH710RPIcFnGc+6EuUdj5RTu7a2FEg7uvNdWU4SGCPUgh3GDBRgDNj5vkuV33Ljd1yCxt97mS2xXSoNVH0s/u+COUYWb3TRlpLdI8KO2PO2djnMDwrPRUYuU9N/r/K2dwdslVx9kc1mGz/xLeSza/s79aznrBxRWFtMVneNuQ6yirfrF0f8SETA2HQ9nytig9ahdhIbdAIHA+8UmUIS3BEO59taKOGMVGvwcF3HSGsFeJYvEEainwAFZAsXvjlK4k+QPm+pGW4/4pQa8FpBdrJJfWsdcygkgQN6ZqZLz+8Iu4hdFte0ebj3O5aR/oNt7+W2Xf1nkQpH//yg1riziTnGYmtc/ANUD/4/n//faX/76o//982J+PlWdH7cYXUGyGfDwFpwBHgfz2g6Cg5LCr3lf40VFUUJnqZNGrfZSc6/F8lO9VcM2wKrKGevqqF5tZzfg0iYt2sJNkG69aJDBZ+5HIGH77noEaQ0IMQr6r9jw5GXCzaru3UalXIimW+QRLmFPtIkpx7IlHV86svmEK7d080m1awfTgFgUm/fmMBpo2BYVfenP03aHF7r8FLdvdIaKsgTJIjd1fhK6TRvTmp7CTOLK2NbLE4X/jwFPpsyHT5jnxB2gbokDSPbkifra6CI8TyLdOMxeaf8E25Vr2832byvtP2nmjNUN5EizxXwy6xZ5ZakjUKRY6cTDyBWW9rz5r0erX+QYj12vw5Co6xqwm1BgYNS4lRW5vzU+g5uCFtezTWbZLBlsV8BhrE0UTNJr16wHV2Z5PhY6/Qg4rBAh2UimbMQmcmmw05cexgW74yrV4CzMa7tzegGYu/eFHNbci5iWur2jj85zEZ/VIqSfal+CIP2lcIglwBGQ9nea79PAJy6coqAhOsA27naeLIctzAkQYUP0MWKHFt/+aVaaB7Mx7jOjzXeFy0a+1y2M5xhdR/vLzhzTHw4kjAwTb0HfT5hivpjtXZvpj3WoJ/4h3j0LiK2vtZ6G0gQo2X2d0VZVWTalqDN/5PPnrKeMWcXXd8iW09Qq04l884vGRZGSZ1sLtydVFvz/isMPePQ/3k15CP+iAgSEz/1LOptPvIz9dO28cXp3Jh1sR+pxH0AAA\")}" +
      ".a-descanso{background-image:url(\"data:image/webp;base64,UklGRqQIAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSBsEAAABoAVJtmnb6jHn2ufato1n27Zt27Z5bdu2bdu2+bQn+mOvzbfe74uImAD8f8wgVCIs4gVFmnXs0OHnbrWhokmh9pjFS1aQDaIq/BU+BYXIzoc7+B40IlujsR2CQKJGgkQBFEps21o0iEVOikqP+6M6Ilfhoq4dOv/083mIoT3tsKWLR58BFS0XdGjdzPM6xPBaz56jho7oWwoSJaGX+9ehENmBasK20ACUDpWIESl8YLrOrxDZCsNWIMoDfMJpPzdrcS5URCnc/P5nP37309mR9V+ogkSJGtGB1oFOiGTRSKqjSYAC133cs8uHlwMqihSCNzcxdO7NUNGjUHEm6YwxxpE/QkvEiCqymnHHUGv5I3SC6EAHgVYRoNCdcSb3hrdAAwpJJVDy79K4nJapWm4tJKIgt34/oNNHt1UCgEArASCidBAEgZYc6+VNSrS8HTGcNZehJ6Z8dI4AgGhBilpyR5B/G11qxreCnHGM1hhjHEmuaPNQ7fwAdInqFz/w6pfP3lAO0DmjUDdOn5rlVOQtYpyhp40hyX+2zhw+Z+3Bvxh6uFVZaMmZpkzHcRXupWH4eV/QOGOZ1FtjrCN3PQKRXKlr0rGcKN28oXWk5YNV6Ul6Z6113jPUG7KZiMoJQd5671Iz/AmL6JhoOU220TGDznBoTFQuIMDPNKk5nl3wOC37TqDz/LNIb9pMkHGOiInkgtI1/3A+FcPxuIPO8K5GdN7zzJdoMkPDEVpL9pQCPuE/KVger4sBNIbD847QGz55GW2GGGcHBFlTQGOFIXTWk/TO8O+b0PRv7x23yWxawxaN6DPFON9DkCWFSv1dz1heM5LOOpK7rkfxBXT0/KvMAFrLKbUcfaa84b3QYVplROHMXbTsCFw57A+S3PpNQVy0iHFr4o7VOydMq50Fen/6DCRXGRApspVxH+eHAIpedNUl5YAzRjLpdMxImJEVeh5dtGTJksWLF7atDZWexp00pPcc3+LlGy+79MrH3p53YPbggYOGdP/p5fPyXnKO1vevymzQM/mhM6DSCvCWizPNBYVRukK5io3OuPfnJSRp+PCFdMymd+H/cHEsPY1L6WyCNcZaGzcL9F1r/3bWM9GRzh3Oa0aTlRQdz4VOBwofks5Y5z1Jxv1npRjqnTGO3hreU+iI97lyVQagcPsihnrnvOFnV7m4D3XWWJIfoR8tc9LbPytC0oOCXPzhsNVHmej/+aoG6TyTnpj2TKU+NNZk3FprUmRbaGRSA4Aq2+TSW2+56OyahfG1JelPH9kw+cfbKgM/7PuTudq/kJKMQHSgkaKgwVVXNGlUtXQMAJSGrnPp7c99+kkmP/34yUcfe+Stzz5J/PS9i5FVEaW11koJFJKqQCtAIXdFspG60lopJYJwUVoHOanxvyoBAFZQOCBiBAAAMBgAnQEqYABgAD49GotDoiGhFOo2PCADxLKAaiIUY2o4Veb1AbZPzK/qr6z3ob9AD+1/0nrDP2A9gD9gOsu/c/2BP1jzDPtb/tX4tOCOxThoHhM8APTF6GH9r5a/qH2Av43/PP+LwFv6iIpqiQ94lpc4MJmxyyV/K1qkzRBJeLzi0nk7wSMHCO8/VuSY9utaqmIgut2VnsYhxz1HF/sKmYBJEcK2eAowXXObZZNIP2k0TmIBqCgG3ho+hdbb/07L53ObN+iBo+pTwAD+/qU2AEJ/+rM4XPbXu5leilC6BD3xyUG0/QLPVgQT4qWTrbgRLUXCQ+IV5XrdaFvKBLXXgu2MS1QYK/ZdDAYK6EbIq52fDF1N6Wgh6du+RPCrmcms3ooNda8nQqmxH6Ifx+OEXmoLN4AaP85RLmqn2B7q9FktE/cPscYI/uki28jm4saqfyUMfBwNF4VAfdtTB/ZyVr/hrILv1afZOxans3uF/yqLEZXsIWhayrb9RtohMuZVS/p8kCPTwhua6Qq57SbXNFOrRg+vKRTY1DA2vv9XK74/a8T1V5pKJsj4uqfqYaa9f/T0+yIfE8JdqDvEHnChvBOP7wyO+DaziMIL+wVsRBoL+J52QVlENn3f2cso0TA+4Q8MJJ9oe4nTbh46jtdW96Aek13LXPMWY8vvZNMC3e7Bm1VRbBCBl9Zmy1tYsfiHBmkUq5M8h6BMWqQHmULpoURwrdvqQmfvrF9mUDROdfkVrg8aAzTjJS2KLn+tWr+QPMiEHXr1otXwYV6kaCr1ZizTLcbfynFrd/Ov7+b1OAI8cANNor2orbKAqXnnhl22Q8QmVkPzWc2zJ2aSP7GVSeuiL9tMUQ2a9Ap5fB+ZCIC2EBFAEYZUv78TapJcdSt9Z4MCiTXJvX4XZt8wxTF99QvRp8oiB4lWkcsctCWq1Cqk9iz1poSWW+0ISiCJMNPPyt6AMfu5Siv81km65q9BpX0qwdJtLR5gjYgeL7Tpd7kh6Nq5rtL/ALf/DAeJfQvErWAumdhlcP8PbUidtfA61G7dX32wZZ8fzeUptnvNIX5DMjxTNJdzhcVQ22cfCSN713MqTi+yBa2DDrrIlegR2Xo5Q9UbwcOBaSyPmrqDzYtPzfdSaflLejtcn+4Cj91+kqYVheFku5Gc/QdPqZbyl+AeaMSV/iX73R9IQHZPvJdn8FF2atQyvqH+d5ryuninlWBbm0LOWmTlLG3YEVO8fiHFDR/EmzYOzrB38wyfiikN3zs4fl3rn30mvvd/p1nzD8mvmbWAZisezwUP8ZlKJj4QAs86D4MbtNtQfY2mIyh9wNDDbMSNLD//FHnv92J871GzecF4KKiKNjeJsn6C7En3YjID/rU//KK8Z9wbplFUspQW/F/KvnWd1ZlMqWqGv7mp3pwREnBAwrk4oKY6K503MP2uju4H6jr9d27iiBk9Wx//WD8f9+pVGZf5j/Hiy71StfOJaTaj9im5zuAAAAAA\")}" +
      ".a-en-marcha{background-image:url(\"data:image/webp;base64,UklGRhQLAABXRUJQVlA4WAoAAAAQAAAAXwAAXwAAQUxQSEQGAAAB8IX9nyFJ/v89IyLHnn1jsGbP2rZt27Zt27Zt27Ztjtbb3RURr8dBZdX0NZlHexQRE6B/oftQFN7VlitU7kM9BUnTrbjDRvMNkZyvH+c1bNcXOwF+vHNNKdSNc9rsayDHBPDE/Ar14ny4DGI2AEuJru0VaiXoOmKmzWTsqlAjQQfTTfs52ZIKteHdvI1kk0Dis77O1YYeJzHJkd0VasJrTMNs0rJ9UDhXD4X2I9KDFmeVr4eg60k9kdhRRT14PdQzkXPqQnqZ3DNn10XQ3aSeObkuCp1vsScSm9XHtqSeoHt6+XrwGvm72aQle8p51WTQxcQeYCWFuvBu9ATLkxK5T161GbQqKbcX+X60qwvnvYJ2htiGNRg3r7zq0BVekoo+2uJ3iCnnnFOEd+dSUB0GSUNnGO0kabY7Ii3HHzdQQXXo1X/bJ37s/uPd89cYKmneY5744rtv37lr91GSVw06rw0/puWPV208QtKAAf0lKTjVoPM6G1IysxwzMP6W9fpLUiic6tAFXUzMtLSYgI/3dd6pJgudRIP2LSW4xntXD0Eb0bBJAHI3F8nXgnejxzYypZbbwHLX/+TqIOh6ejjbMgo1ENxC9tGm4zEwfngFayOyt4oa8LqV0/U5GSJ7dJDbuqQOvKb/g0N6/45BYpV52ko8IV+9QqfDNkO6ylaYqy1j3DC5qjkN+yWz1TQ0G7Mt2haZZRWqVmh7uthqqhYdy5PaiRysompej1tbs81LbifxhHzFvKb+i8jWrToWaM/4a5RctQrtTIwcMnVJZqH52iOxqYpqeT1Eihw9qBODxGojDStJYKmLR13w3lXH6T8Tscglvf8o23x4mYEZwNvDJSn4qhRag0zkzn4TmiL79f7DYkyGnZgZe8+us0jFlLMMknxlziSSeMV9Qm46U19S+qpWn0tyc+x204d/Nn64eT6Fajg9QyLzvX+KBIn7ddMvtx20WsfUfaVVLnhmAi27N5avgtOQsRhG9+CziZB5zw/pJQ3rWHbhEZr7JbAYs5lFy8sqVMBrYTPAbIb9mozOEf958M2xDWDCoyvqTBLlkZcLX4FCuxCBxOJbNJHYst8fAMnATtU9pDKM+eSrcG5JZJM5cwYyb2oPug2waCwzqtOsLNrWKiY/rwdJJRfrXUtAYiu9S6I58rZuJpYlNq2Cio/IQOYLbUQGch4/cvYJKTdhefShrTLLKkx2ToN/wQAyq7vPLQGJJ7Qm0ZqSrbhFCyPPJj/ZeU3TWZZ4U9sRASIX6TBikzH77m2MHSJXgem7y0hso9dIAJHDdCENyIzzF7fIvKlKTNPVwvLEEWO6kgFE9tMlREuco7dIJYl75TXZO/X51HIJice1E7HJEvvpFLI1ph70O1YSOUfF5KdCFxLLiByli2gAWOQI7WPcqAWN8shBlfDqiMnKLMVldA8RwBIHaes8n1uPVJbYpBIKOoqGlZDT91MNeIYIYInTtEs/bZ9jmbG4elVBwV2JxZRTTMBnvfu/QgSwxI1SuIRGiZHncHJVcE7HdFMa3zt15auGjviASHPi6Vm06jfkss5BJ60lXwE5p9mOvf+1py/cpKOX5ue53v95mkYTid/20Cw/WgYyP+v6P6b1RXCTnRTU0hXPZu7q1fsWogEkOE+rtfjYnc9NqqgvvFxR9HLLkCPPDNNFZAPIkYX0GhkSr+p6+22hhXc7bajcZNcy6H4SkQ/n0aGQAKKd7W4lNt3tXjC7a881RjhVNWgFMpDo3EsbTCAaNDhVdzcZP7/TaYxWlb2eJQEk/t5BY16A1IAF9AWZloepd3CVCVqRRKnBGepz7Dj4Z2ftRKa5+5VTFpVThb2eaUW0u7zXiM13nk5r/5MNMCb0loIqHLQUmXKz7jEKQdKQi8FoNtvYScFVp9DJxBaR2xQk17fYgmSUGy/uOFRyFTq3jWyLuCCp0EYp0fbX+/eWq87J1iLZvQoqi13ZWuUEL41wriJBa9IismyrgwFSjCmXxr84SkVF5IvX6Dawbu53Xs1OU+9w/UfdtH9YhTTmOzCD90a2KA0zrnPQtY+//fFHH3308Ss37TDQuarIa9prfoWx5w6XV0tXBJUXIYRCFffSiIUWGC45te18KIJXeShcleSDJAWnnnSlqr4Lwenf6lZQOCCqBAAA8BYAnQEqYABgAD49GIpDIiGhGHvNLCADxKANLl1b2OMP5bhc7m9ppjd9QG2A8wHQO9ADpDv2g9gD9mfTj9h39w/YE/Yz//9YBwJr87Wo5tCr4Zf4xPzb/XewF+tvWZ9GBMAhPdhLK9PeWYdFAFt5pc1VUZDXC3/cykPiDa6AgH5GrUEjCH2xIM1S0uytoRDjWNLyb097DZBGSUpZDFfNcUdazy0qHtQVaEpKiXwb/4vPWwXZ+oz2/UyWRzkI1XIgAP7+0BxY495SPihYBfO0xxWm9Z/vyjl0QQ26Db/Qbzv2YQOPET96PzuOgMl2dkN35WTGnk+bOMvx1IIPaMm79wwRuBluHzWczT/i3K51uB5QYgIeqlsnCxB3/4P856cURk/blmHel0vkqCc8EizfrUIJSFzoTyXypPQPHFwx/5E8gvAOxNDkSa4J8y+MwijZ8IlzE2jHXop4q/tiCwth+qG7W27WJkXVQxyrGCdxyqIhg4aVd6zjCVGxOk5+KEhbaZ5L6oMl4tqsbCRuj18PBXLAxldeTXuJCjWJojWXEDh3CKCxhz5z3G5m3TnOzHj8hO8TS9SQCFogfDd45HXsfDJPu0K8++IA990MFR2L7D/NQG20Hu1NU0Swci8JDGDPviwXn9n+Cwzxc6qEC9lscPWn9PKtUwYgDlqDZo63BG3rOEubsImpkPcq96XrPjyCQPzso15mZNLpFxvfxtwDF1Ovh/1g5mDGbmtmi3nk53dX6eVXrMuOYNEoUbpQumrbVsnJQG1+nhDMsFVdkpHT/ws15FuMKp2LwaMsuMh4QRGVKKfXoOveoe6dMv88wAUdzdM3MIR75p3Sw4GQel1zm9o9xBKtUpWDJ57F/tU5zUWlXouF3f1q/QILwDt/2jqVqXoHrWSi7l1z83NbC2kl97z7XoHMzCK1WUrI4UjKvLVC+vcjZicWo+vC8p3PIVbHs9Bdd6cgYYF6WYQ6O16WNU8Tj73Qh+Q1L/6XHB0v0m9P3IN/Iz3OgsqrKx70EAaVrZ0JdG8WrM3JNp9eYt5VC0XU/7PmKlUEpNKlg1/7d1OvgDZxa7EHy/aKc5APNOx7ImhiCH96vHk1ap9sqYNphIbx4uKky8p3SFFLxwFI5iIWtl5hPuWnha5RCN7ivhnka/ZLnLlM19Ov/ai501r1uOB3qkk1mu2ctwUDXXPWLIQ4mqfkZiAB5A/g8ujhoWBx0aLKAMaYQ/GZiWE9JzjOpHpHTPlJoS+IBQ4My4KrulKR+QIBpAm6JyNQWC5Bsan5T870B0dO5/HBTMHovgly6B3KK3nC8fC5arFSbvGqVhKa4XX2g6wt/TF1WtdNRkSa6uC0deV7ZDTo3JJPaz9tU/LksMXQK2O3HxB1v2IATLTSW495IS8N/cvpinaFOJmJpvt9Xq9gh8Glk/me6Fb3KTzsdSRKSnVr39MXTkvNHDnwa/SNd9y2rerjQ0rNVacdKq89K9xiOSo6nHBvVaI6wS/Oh/ecQP9FP7aweqG8WG9GCUGS0wfK5VvjTYDmTVxniuMr+Rf7lSc/zUGS+jCGUjFwIX7sm6RoumghbG/9naPx+PgH3zrTAAAA\")}" +
      /* MEDIDO EN EL BANCO (26-sep): en el portátil sobran 80 px entre el punto
         y la carga, en un móvil de 430 quedan 25 y en uno de 360 solo 8. Así
         que por debajo de 400 se quita la palabra «carga» —que la leyenda ya
         explica— y el muñeco encoge. Antes que esconderlo, hacerle sitio. */
      /* El muñeco hereda el hueco del punto, así que no hay que encogerlo
         tanto: 22 px en el móvil, y por debajo de 360 se quita la palabra
         «carga», que la leyenda de abajo ya explica. */
      "@media (max-width:360px){.ent-dia .dc i{display:none}}" +

      /* EL GRANDE USA LA VERSIÓN CÓMIC  ·  26-sep-2026.
         Carlos mandó dos láminas de Gemini, pictograma y cómic: «mira el
         comic, me encanta». Comprobado a los dos tamaños: a 110 px el cómic
         luce y a 22 px se empasta, mientras que el pictograma aguanta los
         22 px perfectamente. Así que cada uno donde gana — el cómic en la
         tarjeta del día, el pictograma en la tira. UNA SOLA CAPA (27-sep-2026).
         Antes llevaba dos —el cómic y debajo el pictograma «por si faltaba»—, y
         eso era un error mío: CSS no usa la segunda capa de reserva, PINTA LAS
         DOS, una encima de otra. Como los dos dibujos tienen la postura algo
         distinta, el de abajo asomaba por los bordes: una cabeza fantasma, una
         barra detrás de las piernas, rectángulos detrás de las pesas. Carlos:
         «como si hubieran sido pintados sobre algo». Reproducido al píxel
         apilando los dos webp. El `?v=` fuerza a traer la imagen de nuevo. */
      ".animo-grande.a-en-su-sitio{background-image:url('iconos/animo/en-su-sitio-comic.webp?v=259')}" +
      ".animo-grande.a-pasado{background-image:url('iconos/animo/pasado-comic.webp?v=259')}" +
      ".animo-grande.a-corto{background-image:url('iconos/animo/corto-comic.webp?v=259')}" +
      ".animo-grande.a-fuerza{background-image:url('iconos/animo/fuerza-comic.webp?v=259')}" +
      ".animo-grande.a-descanso{background-image:url('iconos/animo/descanso-comic.webp?v=259')}" +
      ".animo-grande.a-en-marcha{background-image:url('iconos/animo/en-marcha-comic.webp?v=259')}" +
      /* EL GRANDE. Va en posición absoluta sobre la esquina del título, y el
         título reserva ese ancho con un padding para que nunca se le meta
         debajo. Medido: la tarjeta son 1072 px en el portátil y 406 en el
         móvil, y el título ocupa mucho menos que eso en los dos. */
      /* LA MARCA DEL DÍA PASADO: franja de color a la izquierda de la tarjeta
         y una chapa junto al título. El color es el mismo que usa la tira, así
         no hay dos idiomas de color en la misma pantalla. */
      ".dia-abierto.otro-dia{border-left:5px solid #9fb0c0}" +
      ".dia-abierto.otro-dia>h2{display:flex;flex-wrap:wrap;align-items:center;gap:10px}" +
      ".chip-dia{font-size:11.5px;font-weight:700;letter-spacing:.02em;padding:3px 10px;" +
        "border-radius:999px;background:#eef2f6;color:#5b6b7c;white-space:nowrap}" +
      ".dia-abierto.d-dentro{border-left-color:#15803d}" +
      ".dia-abierto.d-dentro .chip-dia{background:#e7f5ec;color:#15803d}" +
      ".dia-abierto.d-bajo{border-left-color:#c0392b}" +
      ".dia-abierto.d-bajo .chip-dia{background:#fdeceb;color:#c0392b}" +
      ".dia-abierto.d-alto{border-left-color:#7d3c98}" +
      ".dia-abierto.d-alto .chip-dia{background:#f4ecf8;color:#7d3c98}" +
      ".dia-abierto.d-fuerza{border-left-color:#6b4fa0}" +
      ".dia-abierto.d-fuerza .chip-dia{background:#f1edf9;color:#6b4fa0}" +
      ".dia-abierto.d-futuro{border-left-color:#9fb0c0}" +
      ".dia-cab{display:flex;align-items:center;gap:16px}" +
      ".dia-cab-txt{flex:1 1 auto;min-width:0}" +
      ".animo-grande{flex:0 0 132px;width:132px;height:132px;align-self:center;" +
        "background-repeat:no-repeat;background-position:center;background-size:contain;" +
        "pointer-events:none}" +
      "@media (max-width:640px){.dia-cab{gap:10px}" +
        ".animo-grande{flex-basis:88px;width:88px;height:88px}}" +
      "@media (max-width:380px){.animo-grande{flex-basis:70px;width:70px;height:70px}}" +

      /* EL MUÑECO DEL SEMÁFORO. En la esquina de su tarjeta, con el texto
         reservándole el ancho para que no se le meta debajo. Cuatro estados
         reales —azul Sube, verde Normal, ámbar Suave, rojo Descansa— más el
         de espera mientras está sin calibrar. */
      ".ent-sem{position:relative}" +
      ".ent-sem .sem-animo{display:block;width:86px;height:86px;margin:10px auto 2px;" +
        "background-repeat:no-repeat;background-position:center;background-size:contain;" +
        "pointer-events:none}" +
      ".a-sem-espera{background-image:url('iconos/animo/sem-espera.webp')}" +
      ".a-sem-azul{background-image:url('iconos/animo/sem-azul.webp')}" +
      ".a-sem-verde{background-image:url('iconos/animo/sem-verde.webp')}" +
      ".a-sem-ambar{background-image:url('iconos/animo/sem-ambar.webp')}" +
      ".a-sem-rojo{background-image:url('iconos/animo/sem-rojo.webp')}" +
      "@media (max-width:460px){.ent-sem .sem-animo{width:66px;height:66px;margin:8px auto 0}}" +

      /* la leyenda: sin ella los colores son un acertijo */
      ".leyenda-carga{margin:8px 0 0;font-size:11.5px;line-height:1.5;color:#5b6b7c;" +
        "display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}" +
      ".leyenda-carga b{font-weight:700;color:#22303c}" +
      ".leyenda-carga span{display:inline-flex;align-items:center;gap:5px}" +
      ".leyenda-carga u{width:9px;height:9px;border-radius:3px;text-decoration:none;" +
        "display:inline-block}" +
      ".leyenda-carga .v{background:#15803d}.leyenda-carga .r{background:#c0392b}" +
      ".leyenda-carga .m{background:#7d3c98}.leyenda-carga .a{background:#b9770e}" +

      /* la cabecera de la semana: «cierra» es el dato que decide, y se separa */
      ".sem-carga .cierra{margin-left:2px;font-weight:800}" +
      ".sem-carga.b-dentro .cierra{color:#15803d}" +
      ".sem-carga.b-bajo .cierra{color:#c0392b}" +
      ".sem-carga.b-alto .cierra{color:#7d3c98}" +
      /* La cabecera NO se tiñe entera: en rojo de punta a punta parecía una
         alarma y tapaba el único dato que decide algo, que es «cierra». El
         objetivo se queda en gris y el color va solo en la proyección.
         (Carlos, 26-sep: «mejorar la visibilidad».) */
      ".sem-carga{font-size:.74rem}" +
      ".carga-extra-aviso{margin:10px 0 2px;padding:11px 13px;border-radius:12px;" +
        "background:#fdf6e8;border:1px solid #efd9a8;color:#6b4e12;font-size:13px;" +
        "line-height:1.45}" +
      ".carga-extra-aviso b{color:#5a400c}" +
      ".carga-extra-aviso .prov{display:block;margin-top:5px;font-size:11px;" +
        "color:#8a7038}";
    /* el número de versión, puesto de una vez en las 23 direcciones */
    e.textContent = e.textContent.replace(
      /iconos\/animo\/([a-z-]+)\.webp/g,
      "iconos/animo/$1.webp?v=" + VER_ICONOS);
    document.head.appendChild(e);
  }

  /* EL UMBRAL DEL 60 % SIGUE VIVO, PERO SOLO PARA UNA COSA.
     Antes hacía dos trabajos: decidir qué actividad era la sesión Y decidir si
     la habías cumplido. El sábado 26 un paseo de 73 minutos de reloj con 35 en
     movimiento se quedaba a un minuto de la barra de una sesión de 60, y la app
     lo tiraba ENTERO: el día se veía como si no hubiera salido de casa.

     Propuse contar el tiempo total en vez del de movimiento y él lo rechazó:
     «si solo he estado en movimiento 35 minutos me parece perfecto». Tenía
     razón, el metro no se toca. Lo que se separa son los dos trabajos: el
     emparejamiento elige, la banda juzga. */
  function umbralSesion(sesion) {
    var fam = sesion.fam || familia(sesion.t);
    if (sesion.grande || sesion.largo || !fam) return MIN_SESION;
    /* 28-oct-2026: la fuerza nueva es de 15'. Con el suelo de 20 minutos, la A
       del miércoles 28 (18 min medidos por el reloj) salía emparejada pero sin
       marcar. En la fuerza manda el 60 % de lo previsto, sin ese suelo. */
    if (fam === "fuerza") return Math.max(5, Math.round((sesion.min || 15) * 0.6));
    return Math.max(MIN_SESION, Math.round((sesion.min || 45) * 0.6));
  }

  /* Hay sesiones que el reloj no registra nunca —la movilidad de cuello, por
     ejemplo—: para ésas la casilla es la única fuente y no tiene sentido
     esperar a un dato que no va a llegar. */
  function sinReloj(sesion) {
    var l = P.familiasSinReloj || [];
    return l.indexOf(familia(sesion.t)) >= 0;
  }

  /* ¿Qué actividad medida ES esta sesión? Sin barrera de minutos: aquí solo se
     elige, no se juzga. Quien juzga es umbralSesion() en sesionHecha(). */
  function relojPara(iso, sesion, i) {
    if (sinReloj(sesion)) return null;
    var ss = ssDe(iso);
    if (i === undefined || i === null) {
      for (var k = 0; k < ss.length; k++) {
        if (ss[k] === sesion || (ss[k].t === sesion.t && ss[k].min === sesion.min)) { i = k; break; }
      }
    }
    if (i === undefined || i === null) return null;
    /* una sola vez: emparejar un día no es gratis y antes se hacía dos veces
       por cada consulta (5-oct-2026). */
    var emp = emparejaDia(iso, ss);
    var j = emp.porSesion[i];
    return (j === undefined) ? null : emp.act[j];
  }

  /* ¿Hay una actividad que desmienta un «no»? Solo cuenta la que EMPEZÓ
     después de que pusieras el «no»: si desmarcas una sesión que el reloj ya
     había registrado, sigues diciendo «esa actividad no era la sesión», y eso
     manda. */
  function desmienteAlNo(iso, sesion, m, i) {
    var t = horaMarca(m);
    if (!t) return null;                     // «no» viejo, sin hora: manda siempre
    var r = relojPara(iso, sesion, i);
    return (r && r.ms && r.ms > t && r.min >= umbralSesion(sesion)) ? r : null;
  }

  /* LAS MARCAS VIEJAS DE LA MOVILIDAD SIGUEN VALIENDO  ·  5-oct-2026.
     Del 2 al 5 de octubre la movilidad iba pegada a la fuerza y su marca
     llevaba el id del bloque ("mov-k0", "mov-b3"…). Al pasar a una sola fila
     diaria ("mov-dia") esos días se verían sin marcar, que es falso: se
     hicieron. Si no hay marca nueva, vale cualquiera de las viejas. No se
     reescribe nada en el estado; en cuanto toque la casilla se guarda ya con
     el id nuevo.
     Solo mira ATRÁS, hasta el día del cambio: de hoy en adelante la única
     marca que existe es "mov-dia". Si no se acotara, al desmarcar un día
     viejo la marca vieja lo daría por hecho otra vez y no habría forma de
     desmarcarlo. */
  var MOV_DIARIA_DESDE = "2026-10-05";
  function marcaDiariaMov(iso) {
    var m = marcaDe(iso, "mov-dia");
    if (m !== undefined || iso >= MOV_DIARIA_DESDE) return m;
    var d = ent().checks[iso], k;
    if (d) for (k in d) if (k.indexOf("mov-") === 0) return d[k];
    return undefined;
  }

  function sesionHecha(iso, sesion, i) {
    var m = (sesion && sesion.diaria) ? marcaDiariaMov(iso)
                                      : marcaDe(iso, (sesion && sesion.mid) || ("s" + i));
    var v = valorMarca(m);
    if (v === true) return true;
    if (sinReloj(sesion)) return false;        // sin reloj que valga, manda la casilla
    if (v === "no") return !!desmienteAlNo(iso, sesion, m, i);
    var r = relojPara(iso, sesion, i);
    return !!(r && r.min >= umbralSesion(sesion));
  }

  /* QUÉ SESIONES PUEDEN DAR UN DÍA POR CUMPLIDO.
     La movilidad no. El 23-sep-2026 Carlos vio el miércoles en verde con la
     caminata sin hacer: ese día trae «Caminar 55'» y «Movilidad de cuello y
     mandíbula 10'», marcó la segunda, y el bucle de abajo se conformaba con la
     primera sesión hecha que encontrara. Diez minutos de estiramientos daban el
     día por bueno.
     Y contradecía la regla que el propio plan escribe: «un día cuenta como
     cumplido si se hizo la sesión que tocaba, o la de la talla S» — la que
     tocaba, no el complemento. Las de la talla S son fuerza, bici y caminata:
     ésas son las que cuentan, más correr y remo si aparecieran.
     La movilidad se sigue viendo y se sigue marcando: lo único que no puede es
     decidir el día. */
  function cuentaParaElDia(sesion) {
    return familia(sesion && sesion.t) !== "movilidad";
  }

  /* Un descanso que ha mandado el semáforo ES cumplir: el día que la app te dice
     «hoy no» y le haces caso, has hecho lo que tocaba. Lo contrario enseña a
     desobedecer al semáforo para no romper la racha, que es justo lo que no
     puede pasar. */
  function descansoAceptado(iso) {
    var aj = ajusteDe(iso);
    return !!(aj && aj.descanso);
  }

  /* ---------- EL SEMÁFORO ----------
     Devuelve { id, nombre, dice, ofrece, nota, razones } o null.
     Null mientras no esté calibrado, y entonces la ficha sigue diciendo
     «Sin calibrar»: es lo correcto, porque los umbrales se fijan el 15-oct con
     tres semanas sin corticoide y sacarlos antes sería calibrarlo sobre un
     cuerpo que no es el suyo del resto del año. */
  /* EL BALANCE DE UN DÍA, y TU NORMAL  ·  5-nov-2026, v593
     El balance de hoy se lee con la forma y la fatiga de AYER, que es el último
     día cerrado. Y «tu normal» es la mediana de los últimos 28 de esos mismos
     balances: la referencia que hace que el semáforo no haya que recalibrarlo
     cada vez que sube la forma. Mediana y no media, para que una semana de
     locos no arrastre la referencia. */
  function balanceDia(iso) {
    var ay = U.sumarDias(iso, -1);
    var ctl = valorDia("ctl", ay), atl = valorDia("atl", ay);
    return (ctl == null || atl == null) ? null : Math.round(ctl - atl);
  }
  function baseBalance(iso) {
    var cfg = (P.semaforo && P.semaforo.base) || {};
    var vent = cfg.ventana || 28, min = cfg.minimo || 21, v = [];
    for (var k = 1; k <= vent; k++) {
      var b = balanceDia(U.sumarDias(iso, -k));
      if (b != null) v.push(b);
    }
    /* sin días suficientes NO se inventa una referencia: el semáforo se calla.
       Pasa al estrenar el reloj o tras un hueco largo sin sincronizar. */
    if (v.length < min) return null;
    v.sort(function (a, b) { return a - b; });
    var m = v.length >> 1;
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  function razonesSemaforo(iso) {
    var ayer = U.sumarDias(iso, -1), antes = U.sumarDias(iso, -2);
    var bal = balanceDia(iso), ref = baseBalance(iso);
    var n1 = valorDia("sueno_min", iso), n2 = valorDia("sueno_min", ayer);
    var noches = [];
    if (n1 != null) noches.push(n1);
    if (n2 != null) noches.push(n2);
    /* EL MISMO SIGNO QUE EL RESTO DE LA APP: forma menos fatiga. Positivo =
       descansado. La tarjeta «Forma y fatiga» de Mi Estado ya lo calcula así y
       el plan dice «se sale con Balance positivo», así que ponerlo al revés aquí
       —como lo tuve un rato— dejaba el mismo número significando lo contrario en
       dos sitios de la misma pantalla. */
    return {
      balance: bal,
      base: ref,
      /* lo que de verdad decide el color: a cuánto estás de tu propia costumbre */
      desvio: (bal == null || ref == null) ? null : Math.round((bal - ref) * 10) / 10,
      noches: noches.length ? (noches.reduce(function (a, b) { return a + b; }, 0) /
                               noches.length / 60) : null,
      _antes: antes
    };
  }

  /* el porqué, en dos cifras. Si falta un dato se pinta «—» y no se inventa. */
  function htmlRazones(r) {
    var defs = (P.semaforo && P.semaforo.razones) || [];
    if (!defs.length) return "";
    var h = '<div class="sem-razon">';
    defs.forEach(function (d) {
      var v = r[d.id], txt;
      if (v == null) txt = "—";
      else if (d.id === "noches") txt = v.toFixed(1).replace(".", ",") + " h";
      else txt = (v > 0 ? "+" : "") + v;   // el signo se ve: +8 y −8 no son lo mismo
      /* debajo del balance, la referencia con la que se compara: sin ella el
         número de arriba no se puede interpretar (Carlos, 5-nov). */
      var sub = "";
      if (d.id === "balance" && r.base != null) {
        var b = Math.round(r.base * 10) / 10;
        sub = '<span class="s">tu normal ' +
              U.esc((b > 0 ? "+" : "") + String(b).replace(".", ",")) + "</span>";
      }
      h += '<div title="' + U.esc(d.ayuda || "") + '">' +
           '<span class="q">' + U.esc(d.et) + "</span>" +
           '<span class="n">' + U.esc(txt) + "</span>" + sub + "</div>";
    });
    return h + "</div>";
  }

  /* LA SESIÓN QUE EL SEMÁFORO REBAJA: la primera que cuenta para el día. La
     movilidad no se toca —no es lo que cansa— y así el índice que se guarda
     apunta siempre a la sesión de verdad. */
  /* SIN el ajuste puesto, siempre: si se tomara la sesión ya rebajada como base,
     al repintar se calcularía «el 60 % del 60 %» y el botón dejaría de reconocer
     su propia alternativa como la que está puesta. */
  function sesionPrincipal(iso, sem, talla) {
    var ses = sesionesDe(iso, sem, talla, true);
    for (var i = 0; i < ses.length; i++) if (cuentaParaElDia(ses[i])) return { i: i, s: ses[i] };
    return null;
  }

  function textoAlternativa(base, o) {
    if (o.descanso) return { t: "Descanso, lo manda el semáforo", min: 0, descanso: true };
    if (o.cambia) return { t: o.cambia, min: o.min || Math.round((base.min || 0) * (o.factor || 1)) };
    var m = Math.round((base.min || 0) * (o.factor || 1));
    return { t: base.t + (o.detalle ? " · " + o.detalle : ""), min: m };
  }

  function htmlOfrece(iso, sem, est) {
    var pr = sesionPrincipal(iso, sem, tallaDe(sem));
    if (!pr) return "";
    var aj = ajusteDe(iso);
    var h = '<div class="sem-ofrece"><span class="et2">' +
      (est.id === "azul" ? "Si te apetece" : "En vez de " + U.esc(pr.s.t.toLowerCase())) + "</span>";
    (est.ofrece || []).forEach(function (o, k) {
      /* Una alternativa puede no venir a cuento: «cambiar la bici por una
         caminata» en un día de caminar sobra. Se dice en los datos con `soloSi`
         y no se adivina aquí — probé a descartarlas comparando familias y me
         llevé por delante el «paseo de 20-30 minutos» de los días rojos, que sí
         es una rebaja buena aunque también sea caminar. */
      if (o.soloSi && familia(pr.s.t) !== o.soloSi) return;
      var alt = textoAlternativa(pr.s, o);
      var puesta = !!(aj && aj.t === alt.t);
      h += '<button type="button" class="' + (puesta ? "puesta" : "") +
        '" data-sem-alt="' + iso + "|" + pr.i + "|" + k + '">' +
        "<b>" + U.esc(o.t) + "</b>" +
        (alt.min ? "<small>" + alt.min + " min" + (puesta ? " · puesto" : "") + "</small>"
                 : (puesta ? "<small>puesto</small>" : "")) +
        "</button>";
    });
    if (est.nota) h += '<p class="nota">' + U.esc(est.nota) + "</p>";
    if (aj) h += '<button type="button" class="deshacer" data-sem-deshacer="' + iso +
                 '">Deshacer y volver a la sesión de siempre</button>';
    return h + "</div>";
  }

  function estadoSemaforo(iso) {
    var cfg = P.semaforo || {};
    if (!cfg.activo || !cfg.umbrales) return null;      // sin calibrar: no opina
    var r = razonesSemaforo(iso);
    /* RELATIVO desde v593: los cortes se leen sobre el DESVÍO contra tu normal,
       no sobre el balance pelado. `modo: "absoluto"` vuelve al anterior. */
    var ref = (cfg.modo === "relativo") ? r.desvio : r.balance;
    if (ref == null) return null;                       // sin datos no se inventa
    /* Los umbrales se leen de PEOR A MEJOR y se para en el primero que cabe.
       Como el balance es forma menos fatiga, lo malo es lo NEGATIVO: el primero
       de la lista es el rojo, con el `hasta` más bajo, y el último lleva
       `hasta: null` y recoge todo lo que quede por arriba. Quien los rellene en
       la calibración que respete ese orden. */
    var id = null, u = cfg.umbrales;
    for (var i = 0; i < u.length; i++) {
      if (u[i].hasta == null || ref <= u[i].hasta) { id = u[i].estado; break; }
    }
    if (!id) return null;
    /* el sueño solo puede EMPEORARLO, nunca mejorarlo: dos noches cortas no
       autorizan nada, y dos buenas no compensan venir cargado de fatiga. */
    if (r.noches != null && cfg.sueno_corto && r.noches < cfg.sueno_corto) {
      if (id === "verde") id = "ambar"; else if (id === "ambar") id = "rojo";
    }
    /* EL AZUL SE CALLA EN DESCARGA. Es el único estado que añade, y en una
       semana de descarga venir fresco es el efecto buscado, no margen que sobre.
       El 18-oct el desvío era +7 en plena descarga y habría pedido un 12 % más. */
    if (id === "azul" && cfg.azul_no_en_descarga) {
      var semDesc = semanaDe(iso);
      if (semDesc && (tallaDe(semDesc) === "B" || /DESCARGA/i.test(semDesc.nota || ""))) id = "verde";
    }
    var e = (cfg.estados || {})[id];
    if (!e) return null;
    return { id: id, nombre: e.nombre, dice: e.dice, ofrece: e.ofrece || [],
             nota: e.nota || "", razones: r };
  }

  /* SIN CALIBRAR TIENE QUE EXPLICARSE  ·  5-nov-2026
     Carlos, mirando la tarjeta el 5 de noviembre: «¿por qué el semáforo sigue
     sin calibrar? si hay alguna razón debería explicarlo». Y lo que leía era
     «Se activa el 15 octubre» — una fecha ya pasada anunciada como futuro,
     porque el texto se montaba con `desde` sin mirar nunca el calendario.
     Ahora distingue los dos casos: si la fecha no ha llegado dice cuándo; si ya
     pasó y los umbrales siguen vacíos lo dice, y no promete nada. */
  function textoSemaforoApagado(cfg) {
    var desde = (cfg && cfg.desde) || "2026-10-15";
    if (U.hoyISO() < desde) {
      return "Se activa el " + U.etiquetaFecha(desde) + ", con tres semanas sin corticoide.";
    }
    return "Pendiente de calibrar: la ventana se abrió el " + U.etiquetaFecha(desde) +
           " y los umbrales siguen sin fijarse.";
  }

  function diaCumplido(iso, sem, talla) {
    if (noHabilDe(iso)) return true;               // día no hábil: ES descanso (Carlos, 24-sep)
    if (descansoAceptado(iso)) return true;        // el semáforo mandó parar y se paró
    var ses = sinDiaria(sesionesDe(iso, sem, talla));
    if (!ses.length) return true;                 // descanso: el día cuenta
    /* Se mira el índice ORIGINAL, no el de la lista filtrada: las marcas se
       guardan como "s0", "s1"… por posición en el día, y renumerarlas leería
       la casilla equivocada. */
    var hayDeLasQueCuentan = false;
    for (var i = 0; i < ses.length; i++) {
      if (!cuentaParaElDia(ses[i])) continue;
      hayDeLasQueCuentan = true;
      if (sesionHecha(iso, ses[i], i)) return true;
    }
    /* Un día que solo tuviera movilidad no puede quedar imposible de cumplir:
       ahí vale cualquiera de las que haya. Hoy no existe ningún día así, pero
       el día que alguien lo escriba, esto no se rompe. */
    if (!hayDeLasQueCuentan) {
      for (var j = 0; j < ses.length; j++) if (sesionHecha(iso, ses[j], j)) return true;
    }
    return false;
  }

  function racha() {
    var n = 0, iso = U.hoyISO();
    for (var i = 0; i < 400; i++) {
      var sem = semanaDe(iso);
      if (!sem) break;
      if (diaCumplido(iso, sem, tallaDe(sem))) n++;
      else if (i > 0) break;                      // hoy sin cumplir aún no rompe la racha
      iso = U.sumarDias(iso, -1);
    }
    return n;
  }

  function tocaMedida(m, iso) {
    if (diaDeViaje(iso)) return false;            // v555: de viaje no se pide ninguna medida
    var d = U.desdeISO(iso);
    if (m.desde && iso < m.desde) return false;
    if (m.diaDelMes) return d.getDate() === m.diaDelMes;
    if (m.id === "ecg") return tocaEcgDia(iso);   // v689: cupo de ECG Analysis
    if (m.diariaHasta) return iso <= m.diariaHasta || (m.diasDespues || []).indexOf(d.getDay()) >= 0;
    return (m.dias || []).indexOf(d.getDay()) >= 0;
  }

  function marcadaAlgunDia(id) {
    var c = ent().checks;
    for (var f in c) if (c[f][id]) return true;
    return false;
  }

  function tareasDelDia(iso) {
    var fuera = [];
    /* 1-oct-2026: la prednisona salía dos veces —aquí (de plan.js) y en
       «Medicación de hoy» (del historial médico)— y marcarla en una no la
       marcaba en la otra. Desde el 29-sep la medicación manda en el historial,
       así que si está cargado, «Hoy» no repite las tomas. P.tratamientos se
       queda: sombrea el corticoide en Evolución y lo usa el pase de la semana. */
    var hmT = hmDatos();
    var conMedicacion = !!(hmT && hmT.tratamientos && hmT.tratamientos.length);
    if (!conMedicacion) (P.tratamientos || []).forEach(function (t) {
      if (iso >= t.desde && iso <= t.hasta) fuera.push({ id: "tr_" + t.id, nombre: t.nombre, ayuda: t.ayuda, sello: "pauta" });
    });
    (P.tareas || []).forEach(function (t) {
      if (marcadaAlgunDia("tk_" + t.id)) return;
      if (t.desde && iso < t.desde) return;        // todavía no toca acordarse
      var vencida = iso > t.limite;
      fuera.push({
        id: "tk_" + t.id, nombre: t.nombre, sello: "tarea", claseSello: "tarea",
        ayuda: (vencida ? "Se pasó del " : "Antes del ") + U.etiquetaFecha(t.limite) + ". " + (t.ayuda || "")
      });
    });
    return fuera;
  }

  /* ---------- series y lecturas ---------- */

  function serieMedida(id, hasta, dias) {
    var m = ent().medidas, desde = U.sumarDias(hasta, -(dias - 1)), fuera = [];
    for (var f in m) {
      if (f >= desde && f <= hasta && m[f][id] !== undefined && m[f][id] !== "") {
        var v = parseFloat(m[f][id]);
        if (!isNaN(v)) fuera.push({ f: f, v: v });
      }
    }
    fuera.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
    return fuera;
  }

  /* EL VALOR DE UNA MEDIDA EN UN DÍA CONCRETO, o en los tres días de alrededor.
     Hace falta para leer el gemelo contra el tobillo: las dos se anotan el mismo
     día pero no siempre «el mismo día» es literal. Sin margen, la lectura se
     quedaría muda por un día de diferencia. (24-sep-2026.) */
  function valorMedidaEn(id, iso, margen) {
    var m = ent().medidas, d = (margen === undefined) ? 3 : margen, i;
    for (i = 0; i <= d; i++) {
      var caras = i === 0 ? [iso] : [U.sumarDias(iso, -i), U.sumarDias(iso, i)];
      for (var k = 0; k < caras.length; k++) {
        var fila = m[caras[k]];
        if (fila && fila[id] !== undefined && fila[id] !== "") {
          var v = parseFloat(fila[id]);
          if (!isNaN(v)) return v;
        }
      }
    }
    return null;
  }

  function media(lista) {
    if (!lista.length) return null;
    var s = 0;
    lista.forEach(function (x) { s += x.v; });
    return s / lista.length;
  }

  function mediaPesos(hasta, dias) {
    var desde = U.sumarDias(hasta, -(dias - 1)), l = (A.estado.pesos || []).filter(function (x) {
      return x.f >= desde && x.f <= hasta;
    });
    if (!l.length) return null;
    var s = 0;
    l.forEach(function (x) { s += x.kg; });
    return { m: s / l.length, n: l.length };
  }

  function num(x, dec) { return x.toFixed(dec === undefined ? 1 : dec).replace(".", ","); }
  function signo(x, dec) { return (x > 0 ? "+" : "") + num(x, dec); }

  /* Cada medida produce una lectura; sin datos suficientes, no se inventa nada. */
  function lecturas(dia) {
    var out = [];

    /* peso: media de la semana contra la anterior */
    var a = mediaPesos(dia, 7), b = mediaPesos(U.sumarDias(dia, -7), 7);
    if (a && a.n >= 2) {
      out.push({
        k: "peso",
        t: "Peso: media de 7 días " + num(a.m) + " kg",
        d: b && b.n >= 2
          ? signo(a.m - b.m) + " kg respecto a la semana anterior (" + num(b.m) + "). El objetivo del plan es entre −0,3 y −0,5 kg por semana."
          : "Con " + a.n + " pesadas. Hacen falta dos semanas para poder comparar."
      });
    } else if (a) {
      out.push({ k: "peso", t: "Peso: " + num(a.m) + " kg", d: "Una sola pesada esta semana. El dato del día oscila más de un kilo por agua y tránsito: lo que cuenta es la media." });
    }

    /* tras comer fuera (v533): si en los 3 días anteriores hay un episodio, el
       peso de hoy se lee con él delante. No es un aviso: es agua y sal. */
    var epF = null;
    for (var iF = 1; iF <= 3 && !epF; iF++) epF = episodioFuera(U.sumarDias(dia, -iF), dia);
    if (epF && epF.antes != null) {
      var hoyKg = pesoDe(dia);
      var dF = "El " + U.etiquetaFecha(epF.f) + " (" + nombreTomas(epF) + (epF.sal ? ", sal " + num(epF.sal, 1) + " g" : "") +
        ") pesabas " + num(epF.antes, 2) + " kg";
      if (epF.subida != null) dF += "; a la mañana siguiente " + num(epF.sig, 2) + " (" + signo(epF.subida, 2) + ")";
      dF += ". ";
      var base = epF.antes;
      if (epF.seguido) {
        var ini = epF.f;
        while (fueraDia(U.sumarDias(ini, -1))) ini = U.sumarDias(ini, -1);
        var kgIni = pesoDe(ini), ultR = pesoDe(U.sumarDias(epF.f, 1));
        if (kgIni != null && ultR != null)
          dF += "Van varios días seguidos fuera desde el " + U.etiquetaFecha(ini) + ": " + signo(ultR - kgIni, 2) +
            " kg sobre el " + num(kgIni, 2) + " de antes de empezar. ";
        if (kgIni != null) base = kgIni;
      }
      if (hoyKg != null) {
        var resta = hoyKg - base;
        dF += resta > 0.3 ? "Hoy quedan " + num(resta, 2) + " kg por bajar hasta el peso de antes. "
                          : "Hoy ya estás en el peso de antes. ";
      }
      dF += "Un kilo de grasa son unas 7.700 kcal: lo que sube de un día para otro tras comer con sal es agua, y se va en unos días si se vuelve a la dieta.";
      out.push({
        t: "Tras comer fuera: " + (epF.subida != null ? signo(epF.subida, 2) + " kg" : "pendiente del peso del día siguiente"),
        d: dF
      });
    }

    /* la grasa por cinta tiene su tarjeta arriba, con su serie y su tendencia:
       repetir aquí el mismo número no añadía nada. Lo que sí añade —el contraste
       con la báscula— está en la lectura siguiente. */
    var g = grasaPorCinta(dia);

    /* grasa de la báscula: lo que baja de intervals, medido por impedancia */
    var gb = ultimoDeSalud("grasa", dia);
    if (gb) {
      var mb = ultimoDeSalud("magra", dia), mus = ultimoDeSalud("musculo", dia);
      var atraso = diasEntre(gb.f, dia);
      var det = "Del " + U.etiquetaFecha(gb.f) +
        (mb && mb.f === gb.f ? " · masa magra " + num(mb.v) + " kg" : "") +
        (mus && mus.f === gb.f ? " · músculo " + num(mus.v) + " kg" : "") + ". ";
      if (g) {
        var difG = g.pct - gb.v;
        det += "La cinta te da " + num(g.pct) + " % y la báscula " + num(gb.v) + " %: " +
          (Math.abs(difG) < 1
            ? "prácticamente lo mismo, que es la mejor señal de que ambas están bien tomadas."
            : num(Math.abs(difG)) + " puntos de diferencia. ") +
          "Son dos métodos distintos y ninguno es la verdad: la báscula se mueve con el agua del cuerpo " +
          "—si te pesas deshidratado, sube—, y la cinta no. Lo que vale es que cada una siga su propia línea.";
      } else {
        det += "La báscula la calcula por impedancia, así que se mueve con el agua del cuerpo. " +
          "Cuando anotes cintura y cuello tendrás el contraste con un método que no depende de eso.";
      }
      if (tieneObs(gb.f, "seco")) {
        det += " Ojo: ese día marcaste deshidratado, y la impedancia con poca agua sube el " +
          "porcentaje de grasa sin que hayas engordado. Ese dato vale menos que el de la cinta.";
      }
      if (atraso > 21) det += " Es la última que mandó la báscula: desde entonces no ha bajado ninguna.";
      /* el número de la báscula ya está en Mi estado con su tendencia: aquí
         solo va lo que esa tarjeta no puede decir, que es el contraste entre
         los dos métodos */
      out.push({ k: "grasa",
        t: g ? "Báscula y cinta: " + num(Math.abs(g.pct - gb.v)) + " puntos de diferencia"
             : "La báscula y la cinta todavía no se pueden contrastar",
        d: det });
    }

    /* lo que dicen las observaciones del día */
    var mots = motivosDe(dia);
    if (mots.length) {
      /* manda el efecto más serio de los marcados: parar > limitar > vigilar > agenda */
      var ORDEN = ["parar", "limitar", "vigilar", "agenda"], nombres = [], hay = {};
      mots.forEach(function (v) {
        var m = motivo(v);
        if (!m) return;
        nombres.push(m.n.toLowerCase());
        hay[m.efecto] = true;
      });
      var manda = null;
      for (var iO = 0; iO < ORDEN.length; iO++) if (hay[ORDEN[iO]]) { manda = ORDEN[iO]; break; }
      if (manda) {
        /* la racha cuenta también lo más serio: una limitante después de una
           invalidante son dos días seguidos con la misma pierna rota */
        var cuenta = manda === "agenda" ? ["agenda"] : ORDEN.slice(0, ORDEN.indexOf(manda) + 1);
        if (manda === "vigilar" || manda === "limitar") cuenta = ["parar", "limitar", "vigilar"];
        var racha = rachaObs(dia, cuenta);
        var txt = P.observaciones.textos[manda];
        if (manda === "vigilar" && racha >= 2) {
          txt = "Van " + racha + " días seguidos con esto. Dos ya son motivo para bajar la intensidad " +
            "de la semana en vez de seguir como si nada.";
        }
        if (manda === "limitar" && racha >= 3) {
          txt += " Y van " + racha + " días seguidos: si a la semana no ha remitido, deja de ser " +
            "cosa del plan y pasa a ser cosa de la consulta.";
        }
        var notaHoy = (obsDe(dia) || {}).nota;
        out.push({
          t: "Hoy: " + nombres.join(", ") + (racha > 1 ? " · " + racha + " días seguidos" : ""),
          d: (notaHoy ? "«" + notaHoy + "». " : "") + txt
        });
      }
    }

    /* cintura / altura */
    var rc = cinturaAltura(dia);
    if (rc) {
      out.push({
        k: "cintura",
        t: "Cintura ÷ altura: " + rc.ratio.toFixed(2).replace(".", ","),
        d: "El umbral de riesgo bajo está en 0,50, que para tus " + rc.altura + " cm son " + rc.objetivo +
          " cm de cintura. Ahora vas por " + num(rc.cintura) + " cm: " +
          (rc.ratio < 0.5 ? "dentro." : "te faltan " + num(rc.faltan) + " cm.")
      });
    }

    /* el tobillo y la tensión viven arriba, en «Lo que estoy midiendo», cada uno
       con su serie. Lo que decían aquí —el tobillo contra su media— se dice
       ahora en su propia tarjeta, donde está el número. */

    /* Muslo y brazo también tienen su tarjeta con su serie, y el aviso M8 ya
       salta si el muslo pierde un centímetro con el peso bajando. Una tercera
       versión del mismo número sobraba. */

    return out;
  }

  /* ==================== AVISOS ====================
     Catálogo cerrado en datos/plan.js. Aquí solo se evalúan las condiciones;
     los umbrales no se escriben en este fichero. Los avisos que necesitan
     salud.json quedan fuera hasta que la app lo lea. */

  /* baja · 10-oct-2026: `silenciado_hasta` de un aviso (datos/plan.js) no lo
     leía nadie. Ahora, hasta ese día incluido, el aviso no sale. */
  var diaDeAvisos = null;
  function def(id) {
    var l = P.avisos || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) {
      if (l[i].silenciado_hasta && diaDeAvisos && diaDeAvisos <= l[i].silenciado_hasta) return null;
      return l[i];
    }
    return null;
  }

  /* ---------- M12: lo que mira cada noche (v534) ----------
     Una sola función para el aviso y para su gráfica, así no pueden decir
     cosas distintas. `aviso:true` son las cuatro que cuentan; las otras dos
     —estrés durmiendo y pulso mínimo— llegan con la exportación de Garmin y
     sólo sirven para confirmar después qué pasó. */
  var M12_MEDIDAS = [
    { k: "fcr",    n: "Pulso en reposo",       u: "lpm", aviso: true,  sube: true,  col: "#b3402f", etq: "mediana 14 noches + 5" },
    { k: "vfc",    n: "VFC",                   u: "ms",  aviso: true,  sube: false, col: "#2f5c8a", etq: "85 % de la mediana" },
    { k: "resp",   n: "Respiración durmiendo", u: "rpm", aviso: true,  sube: true,  col: "#7b5ea7", etq: "mediana 14 noches + 1" },
    { k: "spo2",   n: "SpO2 noche",            u: "%",   aviso: true,  sube: false, col: "#2f6b47", etq: "mediana 14 noches − 2" },
    { k: "estres", n: "Estrés durmiendo",      u: "confirma, llega tarde", aviso: false, sube: true, col: "#c98a1b", etq: "mediana + 15" },
    { k: "pmin",   n: "Pulso mínimo",          u: "confirma, llega tarde", aviso: false, sube: true, col: "#8a4f7d", etq: "mediana + 4" }
  ];

  function m12Valor(k, f) {
    var x;
    if (k === "fcr" || k === "vfc") { x = valorDia(k, f); return typeof x === "number" ? x : null; }
    if (k === "resp") { x = parseFloat(medida(f, "resp_sueno")); return isNaN(x) ? null : x; }
    if (k === "spo2") { x = parseFloat(medida(f, "spo2_noche")); return isNaN(x) ? null : x; }
    var mano = k === "estres" ? "estres_sueno" : "pulso_min_noche", campo = k === "estres" ? "sueno_estres" : "pulso_min";
    x = parseFloat(medida(f, mano));
    if (!isNaN(x)) return x;
    x = parseFloat(valorDia(campo, f));
    return isNaN(x) ? null : x;
  }

  /* la mediana de las 14 noches ANTERIORES; con menos de 5, no hay base */
  function m12Base(k, f) {
    var vals = [];
    for (var i = 1; i <= 14; i++) { var x = m12Valor(k, U.sumarDias(f, -i)); if (x !== null) vals.push(x); }
    if (vals.length < 5) return { m: null, n: vals.length };
    vals.sort(function (a, b) { return a - b; });
    var h = Math.floor(vals.length / 2);
    return { m: vals.length % 2 ? vals[h] : (vals[h - 1] + vals[h]) / 2, n: vals.length };
  }

  function m12Limite(k, base, d) {
    if (base === null) return null;
    if (k === "fcr") return base + d.fcr;
    if (k === "vfc") return base * d.vfc;
    if (k === "resp") return base + d.resp;
    if (k === "spo2") return base - d.spo2;
    if (k === "estres") return base + (d.estres || 15);
    return base + (d.pmin || 4);
  }

  function m12Noche(f, d) {
    var r = { f: f, cuenta: 0, hay: 0, textos: [], m: {} };
    M12_MEDIDAS.forEach(function (M) {
      var v = m12Valor(M.k, f), b = m12Base(M.k, f), lim = m12Limite(M.k, b.m, d);
      var cruza = (v !== null && lim !== null) ? (M.sube ? v >= lim : v <= lim) : null;
      r.m[M.k] = { v: v, base: b.m, nBase: b.n, lim: lim, cruza: cruza };
      if (!M.aviso) return;
      if (cruza !== null) r.hay++;
      if (cruza) {
        r.cuenta++;
        r.textos.push(M.n.toLowerCase().replace("respiración durmiendo", "respiración") + " " + num(v, 0) +
          " (suele " + num(b.m, 0) + ")");
      }
    });
    return r;
  }

  function avisos(dia) {
    var out = [], d;
    diaDeAvisos = dia;

    /* M1 y M2 — cintura */
    var cin = ultimaMedida(dia, "cintura"), rc = cinturaAltura(dia);
    d = def("M1");
    if (d && cin && cin.v >= d.umbral) out.push({ d: d, dato: num(cin.v) + " cm, del " + U.etiquetaFecha(cin.f) });
    d = def("M2");
    if (d && rc && rc.ratio >= d.umbral) out.push({ d: d, dato: rc.ratio.toFixed(2).replace(".", ",") + " · tu objetivo son " + rc.objetivo + " cm de cintura" });

    /* M3 y M4 — peso */
    var s0 = mediaPesos(dia, 7), s1 = mediaPesos(U.sumarDias(dia, -7), 7), s2 = mediaPesos(U.sumarDias(dia, -14), 7);
    d = def("M3");
    if (d && s0 && s1 && s2 && s0.n >= 2 && s1.n >= 2 && s2.n >= 2 &&
        (s1.m - s0.m) > d.umbral && (s2.m - s1.m) > d.umbral) {
      out.push({ d: d, dato: num(s1.m - s0.m) + " y " + num(s2.m - s1.m) + " kg en las dos últimas semanas" });
    }
    d = def("M4");
    if (d && s0 && s0.n >= 2) {
      var mins = [], k;
      for (k = 0; k < 8; k++) {
        var w = mediaPesos(U.sumarDias(dia, -7 * k), 7);
        if (w && w.n >= 1) mins.push(w.m);
      }
      var minimo = mins.length ? Math.min.apply(null, mins) : null;
      var tres = [s0, s1, s2].every(function (x) { return x && x.n >= 1 && minimo !== null && x.m >= minimo + d.umbral; });
      if (tres) out.push({ d: d, dato: num(s0.m) + " kg frente a tu mínimo de " + num(minimo) });
    }

    /* M5 — tobillo */
    d = def("M5");
    if (d) {
      var t = serieMedida("tobillo", dia, 21);
      if (t.length >= 4) {
        var base = media(t.slice(0, -d.dias));
        var ultimos = t.slice(-d.dias);
        if (base !== null && ultimos.length === d.dias &&
            ultimos.every(function (x) { return x.v - base >= d.umbral; })) {
          out.push({ d: d, dato: signo(ultimos[ultimos.length - 1].v - base) + " cm sobre tu media de " + num(base) });
        }
      }
    }

    /* M6 y M7 — tensión, con TODAS las tomas: tecleadas y las del aparato */
    var tomas14 = tomasTension(U.sumarDias(dia, -13), dia);
    d = def("M7");
    if (d) {
      var ayer = U.sumarDias(dia, -1);
      var picos = tomas14.filter(function (x) {
        return x.f >= ayer && (x.sis >= d.umbral_sis || x.dia >= d.umbral_dia);
      });
      if (picos.length) {
        var pk = picos[picos.length - 1];
        out.push({ d: d, dato: "toma de " + pk.sis + "/" + pk.dia + (pk.h ? " (" + pk.h + ")" : "") });
      }
    }
    d = def("M6");
    if (d && tomas14.length >= d.tomas) {
      var ult = tomas14.slice(-d.tomas);
      var ms = 0, md = 0;
      ult.forEach(function (x) { ms += x.sis; md += x.dia; });
      ms /= ult.length; md /= ult.length;
      if (ms >= d.umbral_sis || md >= d.umbral_dia) {
        out.push({ d: d, dato: "media de " + d.tomas + " tomas: " + Math.round(ms) + "/" + Math.round(md) });
      }
    }

    /* M8 — muslo */
    d = def("M8");
    if (d) {
      var mu = serieMedida("muslo", dia, 400);
      if (mu.length >= 2 && s0 && s1 && s0.n >= 1 && s1.n >= 1) {
        var difMu = mu[mu.length - 1].v - mu[mu.length - 2].v;
        if (difMu <= d.umbral && s0.m < s1.m) out.push({ d: d, dato: num(difMu) + " cm desde la medida anterior" });
      }
    }

    /* ---------- M9 — la carga se está quedando corta ----------
       El pase del domingo ya juzga la semana cerrada, así que repetir aquí lo
       mismo sobraría. Este aviso mira ADELANTE: la semana pasada quedó por
       debajo del 70 % y ésta lleva el mismo camino a estas alturas. Sirve
       mientras aún se puede hacer algo, que es lo que el pase no puede dar. */
    d = def("M9");
    if (d) {
      var semAct = semanaDe(dia), semAnt = semAct ? semanaAnteriorDe(semAct) : null;
      if (semAct && semAnt && semAct.criterio !== "asistencia" && semAnt.criterio !== "asistencia" &&
          semAct.carga && semAnt.carga) {
        var cAnt = cargaSemana(semAnt.desde, semAnt.hasta);
        var pctAnt2 = (cAnt === null) ? null : cAnt / semAnt.carga;
        if (pctAnt2 !== null && pctAnt2 < d.umbral) {
          var rep = repartoSemana(semAct, dia), objHoy = semAct.carga * rep.parte;
          var cAct = cargaSemana(semAct.desde, dia);
          /* con menos de dos días corridos no hay nada que anticipar */
          if (cAct !== null && objHoy > 0 && rep.parte >= 0.25 && (cAct / objHoy) < d.umbral) {
            out.push({ d: d, dato: "la semana pasada quedó en el " + Math.round(pctAnt2 * 100) +
              " % y ésta va por el " + Math.round((cAct / objHoy) * 100) + " % de lo que tocaría" });
          }
        }
      }
    }

    /* ---------- M10 — hueco de cuatro días ----------
       Días seguidos sin NADA registrado, contando hacia atrás desde ayer: hoy
       no cuenta, que todavía da tiempo a salir. */
    d = def("M10");
    if (d && Salud.datos) {
      /* Si hoy ya has salido, el hueco se ha terminado: decirte que llevas
         nueve días parado el día que vuelves es lo contrario de lo que tiene
         que hacer este aviso. */
      var huecos = 0, fH = U.sumarDias(dia, -1), tope = 30;
      if (!registradas(dia).length) {
        for (var iH = 0; iH < tope; iH++) {
          if (registradas(fH).length) break;
          huecos++;
          fH = U.sumarDias(fH, -1);
        }
      }
      if (huecos >= d.umbral) {
        /* si se llega al tope, el hueco es más largo de lo que se ha contado:
           decir «30 días» cuando son cinco meses sería mentir por defecto */
        out.push({ d: d, dato: huecos >= tope
          ? "más de " + tope + " días sin actividad registrada"
          : huecos + " días seguidos sin actividad registrada, desde el " +
            U.etiquetaFecha(U.sumarDias(dia, -huecos)) });
      }
    }

    /* ---------- M11 — pulso en reposo alto ----------
       Callado mientras dure el corticoide: el fármaco sube el pulso por sí
       solo y el aviso sonaría todos los días sin decir nada nuevo. */
    d = def("M11");
    if (d && !Salud.conFarmaco(dia)) {
      var baseF = Salud.base("base_fcr");
      if (baseF) {
        var seguidos = 0, fF = dia, ultF = null;
        for (var iF = 0; iF < d.dias; iF++) {
          var dd = Salud.dia(fF);
          if (!dd || typeof dd.fcr !== "number") break;
          if (dd.fcr < baseF + d.umbral) break;
          if (ultF === null) ultF = dd.fcr;
          seguidos++;
          fF = U.sumarDias(fF, -1);
        }
        if (seguidos >= d.dias) {
          out.push({ d: d, dato: ultF + " lpm hoy, " + d.dias + " días seguidos por encima de " +
            Math.round(baseF + d.umbral) + " (tu base es " + num(baseF) + ")" });
        }
      }
    }

    /* ---------- M12 — algo se puede estar incubando (9-oct-2026) ----------
       Cuatro señales de la noche, cada una contra lo suyo:
         pulso en reposo  ≥ base + 5        (intervals, cada día)
         VFC              ≤ 85 % de la base (intervals, cada día)
         respiración      ≥ su mediana de las 14 noches anteriores + 1 rpm  (a mano)
         SpO2 noche       ≤ su mediana de las 14 noches anteriores − 2 puntos (a mano)
         estrés durmiendo ≥ su mediana de 14 noches + 15  (a mano o Garmin) · 10-oct
         pulso mínimo     ≥ su mediana de 14 noches + 4   (a mano o Garmin) · 10-oct
       Salta si hay dos o más señales en cada una de las dos últimas noches.
       Callado con el corticoide, como M11: sube el pulso y baja la VFC solo. */
    d = def("M12");
    if (d && !Salud.conFarmaco(dia)) {
      /* v534 (Carlos, 12-oct): el pulso y la VFC se comparan con SUS 14 noches
         anteriores, no con la base de cuando estaba en forma (46,7 lpm y 62,9
         ms): ésa es el objetivo del plan, y contra ella el aviso saltaba casi
         cada semana sin estar malo — medido del 15-sep al 11-oct: 11 noches
         con la base fija, ninguna con la de 14 noches. Y el estrés durmiendo y
         el pulso mínimo salen del aviso diario: llegan con la exportación
         grande de Garmin, días después; se pintan en la gráfica como
         confirmación de lo que pasó, no para avisar. Todo en m12Noche(). */
      var noches = [], fN = dia, okN = true;
      for (var iN = 0; iN < d.noches; iN++) {
        var sN = m12Noche(fN, d);
        if (sN.cuenta < d.senales) { okN = false; break; }
        noches.push(sN.textos);
        fN = U.sumarDias(fN, -1);
      }
      if (okN && noches.length === d.noches) {
        out.push({ d: d, dato: "anoche: " + noches[0].join(", ") });
      }
    }

    var orden = { consulta: 0, atencion: 1, nota: 2 };
    out.sort(function (a, b) { return orden[a.d.nivel] - orden[b.d.nivel]; });
    return out;
  }

  /* Cintura partida por altura: umbral de riesgo bajo en 0,50 */
  function cinturaAltura(iso) {
    var cin = ultimaMedida(iso, "cintura");
    var altura = (A.estado.perfil && A.estado.perfil.altura) || (P.grasaCinta && P.grasaCinta.altura_cm);
    if (!cin || !altura) return null;
    return {
      ratio: cin.v / altura, cintura: cin.v, altura: altura,
      objetivo: Math.round(altura * 0.5),
      faltan: Math.round((cin.v - altura * 0.5) * 10) / 10
    };
  }

  /* Los avisos, de más grave a menos: en la franja solo caben dos, así que los
     dos que se ven han de ser los que más importan. */
  var ORDEN_NIVEL = { consulta: 0, atencion: 1, nota: 2 };

  function avisosOrdenados(dia) {
    return avisos(dia).slice().sort(function (a, b) {
      var na = ORDEN_NIVEL[a.d.nivel], nb = ORDEN_NIVEL[b.d.nivel];
      if (na === undefined) na = 9;
      if (nb === undefined) nb = 9;
      if (na !== nb) return na - nb;
      return a.d.id < b.d.id ? -1 : 1;
    });
  }

  function etqNivel(n) {
    return n === "consulta" ? "Consulta" : (n === "atencion" ? "Atención" : "Nota");
  }

  function htmlAviso(a, sinNivel) {
    return '<div class="ent-aviso ' + a.d.nivel + '">' +
      (sinNivel ? "" : '<span class="niv">' + etqNivel(a.d.nivel) + "</span>") +
      "<b>" + a.d.id + " · " + U.esc(a.d.titulo) + "</b>" +
      "<small>" + U.esc(a.dato) + ". " + U.esc(a.d.texto) + "</small>" +
      (a.d.id === "M12" ? '<button type="button" class="btn m12-ver" data-m12="1">Ver lo que mira el aviso</button>' : "") +
      "</div>";
  }

  /* la ventana con todos: los que están hoy y, debajo, los que vigila la app
     sin que salten, para que se vea que el silencio es silencio y no olvido */
  function abrirAvisos() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    var hoy = U.hoyISO(), lista = avisosOrdenados(hoy);
    var activos = {};
    lista.forEach(function (a) { activos[a.d.id] = 1; });

    var h = "<header><h2>Avisos</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>';

    if (!lista.length) {
      h += '<div class="evo-vacio"><b>Nada que atender hoy</b>' +
        "<small>Ninguna de tus medidas ha cruzado su umbral.</small></div>";
    } else {
      var porNivel = { consulta: [], atencion: [], nota: [] };
      lista.forEach(function (a) { (porNivel[a.d.nivel] || porNivel.nota).push(a); });
      ["consulta", "atencion", "nota"].forEach(function (n) {
        if (!porNivel[n].length) return;
        h += '<h3 class="av-grupo">' + etqNivel(n) + " · " + porNivel[n].length + "</h3>";
        porNivel[n].forEach(function (a) { h += htmlAviso(a, true); });
      });
    }

    /* los que no han saltado */
    var callados = (P.avisos || []).filter(function (d) { return !activos[d.id]; });
    if (callados.length) {
      h += '<h3 class="av-grupo callados">En silencio · ' + callados.length + "</h3>" +
        '<p class="hist-pie">Estos se vigilan solos y hoy no tienen nada que decir.</p><ul class="av-callados">';
      callados.forEach(function (d) {
        h += "<li><b>" + d.id + "</b> " + U.esc(d.titulo) + "</li>";
      });
      h += "</ul>";
    }

    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Cerrar</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  /* ==================== GUÍAS DE MEDIDA ==================== */

  var DIBUJO_CINTURA =
    '<svg viewBox="0 0 150 150" width="140" height="140" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    /* hombros, tronco con cintura y cadera */
    '<path d="M50 18h50l16 10c4 2 6 7 5 12l-6 26c-1 6-2 9-2 14l1 12c0 4 1 8 2 12l3 12H46l3-12c1-4 2-8 2-12l1-12c0-5-1-8-2-14l-6-26c-1-5 1-10 5-12z"/>' +
    /* la cinta, horizontal, a la altura del ombligo */
    '<line x1="18" y1="82" x2="132" y2="82" stroke-dasharray="5 4"/>' +
    '<path d="M25 77l-7 5 7 5M125 77l7 5-7 5"/>' +
    '<circle cx="75" cy="82" r="3.5" fill="currentColor" stroke="none"/>' +
    '<text x="75" y="128" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">a la altura del ombligo,</text>' +
    '<text x="75" y="141" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">y horizontal por detrás</text>' +
    "</svg>";

  var DIBUJO_CUELLO =
    '<svg viewBox="0 0 150 150" width="140" height="140" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<ellipse cx="75" cy="30" rx="17" ry="20"/>' +
    '<path d="M64 49v18M86 49v18"/>' +
    '<path d="M22 108c3-18 16-32 42-41M128 108c-3-18-16-32-42-41"/>' +
    '<line x1="56" y1="70" x2="94" y2="61" stroke-dasharray="5 4"/>' +
    '<circle cx="75" cy="58" r="3" fill="currentColor" stroke="none"/>' +
    '<path d="M100 58l10-6" /><text x="112" y="54" font-size="9" fill="currentColor" stroke="none">nuez</text>' +
    '<text x="75" y="128" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">justo por debajo de la nuez,</text>' +
    '<text x="75" y="141" text-anchor="middle" font-size="10" fill="currentColor" stroke="none">algo más baja por delante</text>' +
    "</svg>";

  var GUIAS = {
    cintura: {
      titulo: "Cómo medir la cintura",
      dibujo: DIBUJO_CINTURA,
      pasos: [
        "De pie, descalzo, en ayunas y después de ir al baño.",
        "La cinta sobre la piel, no sobre la ropa.",
        "A la altura del ombligo, y <b>horizontal</b>: compruébalo en el espejo, que por detrás no se caiga.",
        "Brazos caídos y hombros relajados.",
        "Mide <b>al final de una espiración normal</b>, sin vaciar el pecho a propósito.",
        "La cinta apoyada, sin hundir la piel.",
        "Mide dos veces; si se diferencian más de medio centímetro, una tercera y te quedas con la que se repita."
      ],
      fallos: "Meter tripa, apretar la cinta, medir después de comer o llevarla torcida. Cualquiera de las cuatro te cambia el número más que un mes de dieta."
    },
    cuello: {
      titulo: "Cómo medir el cuello",
      dibujo: DIBUJO_CUELLO,
      pasos: [
        "De pie, mirada al frente y hombros relajados.",
        "La cinta <b>justo por debajo de la nuez</b>.",
        "Ligeramente inclinada: un poco más baja por delante que por detrás.",
        "Apoyada, sin apretar — no debe marcar la piel.",
        "No tragues ni hables mientras mides.",
        "Dos veces, igual que la cintura."
      ],
      fallos: "Apretar para que salga un número menor. Aquí un centímetro de menos en el cuello te sube casi un punto el porcentaje de grasa."
    },
    tension: {
      titulo: "Cómo tomar la tensión",
      boton: "Tensión",
      dibujo: "",
      pasos: [
        "Sentado y <b>quieto cinco minutos</b> antes de medir. Sin hablar durante la toma.",
        "Espalda apoyada, pies en el suelo sin cruzar las piernas.",
        "El brazo apoyado en la mesa, con el manguito <b>a la altura del corazón</b>.",
        "El manguito sobre la piel, dos dedos por encima del codo.",
        "Ni café ni tabaco ni ejercicio en la media hora anterior; con la vejiga vacía.",
        "Haz <b>dos tomas separadas un minuto</b> y anota la segunda. Siempre el mismo brazo y la misma hora."
      ],
      fallos: "Medir con prisa, recién llegado o con el brazo colgando: sube la cifra sin que pase nada. " +
        "El pulso que anotas es el de esa misma toma. Y una toma suelta no significa nada: lo que se mira es la media de varios días."
    },
    tobillo: {
      titulo: "Cómo medir el tobillo",
      dibujo: "",
      pasos: [
        "Sentado, con el pie apoyado en el suelo y la pierna relajada.",
        "La cinta <b>justo por encima de los dos huesos</b> que sobresalen en el tobillo.",
        "Siempre <b>la misma pierna</b> y en el mismo punto: marca de referencia mental, por ejemplo el hueso de dentro.",
        "Por la mañana, antes de andar mucho: el líquido baja a lo largo del día.",
        "Apoyada, sin apretar."
      ],
      fallos: "Esto no mide grasa: mide líquido. Sirve para ver si retienes —con el corticoide es lo esperable— y lo que cuenta es el cambio respecto a tus días normales. " +
        "Si un tobillo se hincha mucho más que el otro, o duele o está caliente, eso no es dato para el plan: es para el médico."
    },
    muslo: {
      titulo: "Cómo medir el muslo",
      dibujo: "",
      pasos: [
        "De pie, peso repartido en las dos piernas, músculo relajado.",
        "En el <b>punto medio</b> entre el pliegue de la ingle y el borde superior de la rodilla.",
        "Mide una vez ese punto con la cinta y apunta a cuántos centímetros de la rodilla está: así repites siempre el mismo sitio.",
        "Cinta horizontal y apoyada, sin apretar.",
        "Siempre la misma pierna."
      ],
      fallos: "Apretar, o medir en un sitio distinto cada mes. Un centímetro de diferencia en la altura del muslo cambia el número más que tres meses de entrenamiento."
    },
    gemelo: {
      titulo: "Cómo medir el gemelo",
      dibujo: "",
      pasos: [
        "De pie, peso repartido en las dos piernas y el músculo <b>relajado</b>. De puntillas no: así mides otro músculo.",
        "Por la <b>parte más ancha</b> de la pantorrilla. Búscala con la cinta y apunta a cuántos centímetros del suelo está.",
        "Marca ese punto con boli la primera vez: 2 cm arriba o abajo cambian más el número que un mes de bici.",
        "Cinta horizontal y apoyada, sin apretar.",
        "Siempre la MISMA pierna, la del tobillo, y por la mañana.",
        "Mide el <b>tobillo el mismo día</b>: sin él, este número no dice si has ganado músculo o estás reteniendo."
      ],
      fallos: "Medir con el músculo en tensión, cambiar de altura cada mes, o leerlo solo. " +
        "El gemelo se hincha con la retención de líquidos igual que el tobillo: sube el gemelo y el tobillo quieto, es entrenamiento; suben los dos, es líquido."
    },
    brazo: {
      titulo: "Cómo medir el brazo",
      dibujo: "",
      pasos: [
        "Brazo <b>relajado y colgando</b>, no en tensión.",
        "En el punto medio entre el hombro y el codo.",
        "Cinta horizontal, apoyada, sin apretar.",
        "Siempre el mismo brazo."
      ],
      fallos: "Medirlo en tensión. Y no le des importancia al número: se mueve 2-3 mm en meses y la cinta tiene ±5 mm de error. Es informativo."
    },
    ecg: {
      titulo: "Cómo hacer el ECG de la mañana",
      boton: "ECG",
      dibujo: "",
      pasos: [
        "Al levantarte, antes del café y de moverte mucho. <b>Moja bien los electrodos</b> de la banda y póntela.",
        "Siéntate y espera <b>1-2 minutos quieto</b> antes de empezar: con la banda recién puesta, los primeros segundos salen con ruido.",
        "<b>Simulador</b> en el ordenador › «Conecta tus aparatos» › con el pulsómetro conectado, <b>«❤ Grabar ECG 3 min»</b>. Sentado, espalda apoyada, sin hablar y respirando normal. Mira el monitor: si la línea tiembla, la banda está seca o te has movido; para y repite. Al acabar se sube solo a la app (sin correo) y sale en papel tras la siguiente recogida.",
        "Antes, cierra <b>ECG Analysis</b> en el móvil si la tienes abierta: la banda solo manda el ECG a una app a la vez. ECG Analysis queda solo para contrastar alguna grabación (8 al mes gratis, por correo como siempre).",
        "<b>Cuándo (desde el 26-nov):</b> <b>lunes, miércoles y viernes</b>. Y además <b>cuando quieras</b> si crees que algo te ha podido afectar (estar enfermo, un malestar, haber bebido alcohol o comido mal): esos ECG se analizan igual y no cuentan como falta. Apunta el motivo en la nota del día para que la revisión lo tenga en cuenta.",
      ],
      fallos: "Empezar nada más ponerse la banda o moverse durante la toma: salen latidos de forma rara que no son del corazón, y ese ECG queda marcado con ruido. " +
        "Un ECG suelto no dice nada: lo que se mira es la serie. Si notas palpitaciones, mareo o un vuelco, haz uno en ese momento aunque no toque. " +
        "Un desmayo, dolor en el pecho o palpitaciones que no se van no son para la app: son para urgencias."
    },
    peso: {
      titulo: "Cómo pesarse",
      dibujo: "",
      pasos: [
        "Al despertar, después de orinar y <b>antes</b> de beber o comer nada.",
        "Desnudo y con los pies secos, sobre suelo duro — nunca sobre alfombra.",
        "La misma báscula y el mismo sitio siempre.",
        "<b>Nunca después de entrenar</b>: el sudor te quita un kilo y medio que no has perdido, y la báscula te calcula de más la grasa."
      ],
      fallos: "El dato del día no significa nada: oscila más de un kilo por agua y tránsito. Lo que cuenta es la media de la semana."
    }
  };

  /* cómo va la pantalla: es ayuda también, así que vive en el mismo sitio */
  var GUIA_PANTALLA = {
    titulo: "Cómo funciona El Plan",
    pasos: [
      "Arriba tienes <b>la sesión del día</b> con sus casillas: márcala cuando la hagas.",
      "Si el reloj registra una actividad del mismo tipo y al menos el <b>60 % de los minutos previstos</b>, la sesión se marca sola. Si la desmarcas a mano, <b>manda tu marca</b>, no el reloj.",
      "Las <b>casillas de medidas</b> están siempre, todas. Las que toca medir hoy salen las primeras con la etiqueta <b>HOY</b>; las demás las rellenas solo si te apetece.",
      "Cada casilla trae de fondo <b>tu último dato</b> y debajo la fecha en que lo tomaste. Lo que escribas se guarda con la fecha del día que tengas abierto.",
      "El <b>peso</b> lo manda intervals: si allí hay dato del día, el que se guarda es ese aunque hayas escrito otro."
    ],
    fallos: "Un dato suelto no significa casi nada. Lo que se mira en el pase del domingo es la media de la semana y la dirección, no el número de un día."
  };

  function bloqueGuia(g) {
    var h = "";
    if (g.dibujo) h += '<div class="ent-dibujo">' + g.dibujo + "</div>";
    h += '<ol class="pasos">';
    g.pasos.forEach(function (p) { h += "<li>" + p + "</li>"; });
    h += "</ol>";
    h += '<div class="ent-fallos"><b>Lo que más falla:</b> ' + U.esc(g.fallos) + "</div>";
    return h;
  }

  /* toda la ayuda en una ventana: un desplegable por medida, cerrados de inicio */
  function abrirAyuda() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    var h = '<header><h2>Ayuda</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<p class="nota-peque" style="margin:0 0 4px">Toca lo que quieras leer. Se abre solo lo que abras tú.</p>';

    h += '<details class="gu-i"><summary>' + U.esc(GUIA_PANTALLA.titulo) + "</summary>" +
      '<div class="gu-c">' + bloqueGuia(GUIA_PANTALLA) + "</div></details>";

    var vistas = {};
    (P.medidas || []).forEach(function (m) {
      var k = m.guia || m.id, g = GUIAS[k];
      if (!g || vistas[k]) return;
      vistas[k] = 1;
      h += '<details class="gu-i"><summary>' + U.esc(g.titulo) + "</summary>" +
        '<div class="gu-c">' + bloqueGuia(g) + "</div></details>";
    });

    /* diagnóstico: qué campos manda intervals de verdad. Lo escribe el workflow
       en salud.json, así no hay que abrir el registro de la acción para verlo. */
    var cb = (Salud.datos && Salud.datos.meta && Salud.datos.meta.campos_bienestar) || null;
    if (cb && cb.length) {
      h += '<details class="gu-i"><summary>Qué manda intervals (' + cb.length + " campos)</summary>" +
        '<div class="gu-c"><p class="nota-peque" style="margin:0 0 8px">Campos de bienestar que llegan ' +
        "con algún valor, tal como los devuelve intervals. Si el agua o la masa ósea de la báscula no " +
        "aparecen en esta lista, es que no llegan: el fallo estaría antes, entre Garmin e intervals.</p>" +
        '<p style="margin:0;font-size:.85rem;line-height:1.5;word-break:break-word">' +
        U.esc(cb.join(" · ")) + "</p></div></details>";
    }

    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Cerrar</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  function abrirGuia(id) {
    if (id === "*") return abrirAyuda();
    var g = GUIAS[id], caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!g || !caja || !modal) return;
    var h = '<header><h2>' + U.esc(g.titulo) + '</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      bloqueGuia(g);
    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Entendido</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  /* ===== LA FICHA DE UNA ACTIVIDAD, EN UNA EMERGENTE  ·  1-oct-2026 =====
     Carlos: «"Ver la ficha" se va a Actividades y luego no hay forma de volver
     al mismo sitio. Sería mejor que la ficha la presentase en una ventana
     emergente que se pudiese cerrar».

     Y tenía razón: ese botón sale desde El Plan, desde el día, desde la semana…
     y te dejaba en otra pata, con el tablero perdido y sin botón de vuelta.

     Se monta una SEGUNDA instancia del módulo del archivo dentro de la ventana,
     con las mismas opciones (`opcionesArchivo`), y se le pide esa actividad. El
     módulo está bien encerrado —cada `crear()` lleva su propio estado y sus
     propios oyentes— así que conviven sin pisarse. Al cerrar se destruye, que si
     no se quedan oyentes colgados en un trozo de DOM que ya no existe. */
  var fichaModal = null;

  function cerrarFichaModal() {
    if (!fichaModal) return;
    try { if (fichaModal.destruir) fichaModal.destruir(); } catch (e) {}
    fichaModal = null;
  }

  function abrirFichaActividad(id) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return false;
    if (!global.ActividadKHB || !global.ActividadKHB.crear) return false;
    cerrarFichaModal();
    caja.innerHTML = '<header><h2>La ficha de la salida</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">\u00d7</button></header>' +
      '<div id="ficha-act-hueco" class="ficha-act-hueco"></div>';
    modal.classList.add("abierta");
    var hueco = document.getElementById("ficha-act-hueco");
    if (!hueco) return false;
    /* LOS DATOS DE LA FICHA SE TRAEN AQUÍ TAMBIÉN  ·  13-oct-2026 (v541).
       Desde El Plan la ficha se abría sin haber pasado por Actividad, que es
       la única que pedía rodillo.json y fuerza.json: salía sin Zwift, sin la
       deriva y sin los ejercicios (Carlos: «no veo en la app ni el análisis de
       la bici, ni el de la fuerza»). Ahora se piden al abrir, y la ficha se
       vuelve a montar cuando llegan. */
    var faltan = [Fuerza, Rodillo, Curva, Monte, Nombres, Trazos].filter(function (L) { return !L.datos; });
    if (faltan.length) {
      var quedan = faltan.length;
      var remontar = function (intentos) {
        var h = document.getElementById("ficha-act-hueco");
        if (h !== hueco || !modal.classList.contains("abierta")) return;
        try {
          fichaModal = ActividadKHB.crear(opcionesArchivo());
          hueco.innerHTML = "";
          fichaModal.montar(hueco);
          if (fichaModal.soloFicha) fichaModal.soloFicha(id);
          else if (fichaModal.irASalida) fichaModal.irASalida(id);
        } catch (e) { if (global.console) global.console.warn("ficha al recargar:", e); }
        /* si otra pantalla ya lo estaba pidiendo, el aviso llega antes que el dato */
        var aun = faltan.some(function (L) { return !L.datos && L.estado === "cargando"; });
        if (aun && intentos > 0) setTimeout(function () { remontar(intentos - 1); }, 1500);
      };
      var alLlegar = function () { if (--quedan <= 0) remontar(6); };
      faltan.forEach(function (L) { try { L.cargar(alLlegar); } catch (e) { alLlegar(); } });
    }
    try {
      fichaModal = ActividadKHB.crear(opcionesArchivo());
      fichaModal.montar(hueco);
      /* SÓLO ESA FICHA. Antes se montaba el panel entero y se le pedía «vete a
         esta salida»; si no la encontraba se quedaba enseñando la tira de años
         y la lista del mes, que no es lo que se ha pedido al pulsar «cómo fue»
         (Carlos, 2-oct-2026). Ahora se pide la ficha sola, y si no está se
         devuelve false para caer a lo de siempre: irse a Actividades. */
      if (fichaModal.soloFicha) {
        if (!fichaModal.soloFicha(id)) { cerrarFichaModal(); return false; }
      } else if (fichaModal.irASalida) {
        fichaModal.irASalida(id);
      }
      return true;
    } catch (e) {
      if (global.console) global.console.warn("ficha en emergente:", e);
      cerrarFichaModal();
      return false;
    }
  }

  function cerrarGuia() {
    cerrarFichaModal();
    document.body.classList.remove("imprime-ecg");
    var modal = document.getElementById("modal");
    if (modal) modal.classList.remove("abierta");
    /* Sin esto el vídeo se queda sonando detrás de la ventana cerrada: quitar
       la clase lo esconde, pero el iframe sigue vivo. */
    var caja = document.getElementById("modal-caja");
    if (caja && caja.querySelector && caja.querySelector("iframe")) caja.innerHTML = "";
  }

  /* ==================== EVOLUCIÓN ====================
     Las series largas. Regla que manda: no se dibuja lo que no existe. Si faltan
     datos se dice qué falta y cuándo habrá, nunca se pinta una línea inventada. */

  var rangoEvo = "6m";
  /* «1 mes» se añadió el 22-sep-2026 con la VFC de franja: es la vista de
     cuatro semanas del reloj, que es la que Carlos tiene en el ojo, y la única
     en la que la línea de cada noche se lee de verdad. */
  var RANGOS = [{ id: "1m", n: "1 mes", c: "1m", d: 31 },
                { id: "3m", n: "3 meses", c: "3m", d: 92 }, { id: "6m", n: "6 meses", c: "6m", d: 183 },
                { id: "1a", n: "1 año", c: "1a", d: 365 }, { id: "todo", n: "Todo", c: "Todo", d: 0 }];
  /* Los tramos de las ventanas emergentes: los mismos menos «Todo» (ver
     abrirHistoria). salud.json trae 400 días, así que «1 año» siempre cabe
     sin tener que traer el histórico. */
  var RANGOS_HIST = RANGOS.filter(function (r) { return r.d > 0; });

  /* ==================== ¿QUÉ HA CAMBIADO? ====================
     Los ficheros de datos son gordos —el de actividades, 702 KB— y casi nunca
     cambian, así que el móvil se guardaba una copia y no volvía a pedirla en 24
     horas. El problema es lo que pasa cuando SÍ cambian: se publica un fichero
     nuevo y el teléfono sigue enseñando el viejo hasta el día siguiente. Ha
     pasado tres veces, y cada vez hubo que cambiar el nombre de la caja a mano.

     Ahora se pregunta primero. GitHub dice, en UNA petición de unos pocos KB,
     la lista de la carpeta `datos/` con la huella de cada fichero. Se comparan
     las huellas con las de las copias guardadas y sólo se baja lo que sea
     distinto. Se publica, se abre la app, se ve — sin caducidad y sin tocar
     nada. Si la pregunta falla (sin conexión), se vuelve a la regla de las 24
     horas, que es lo que había. */
  var Firmas = {
    CARPETA: "datos",
    huellas: null,
    estado: "nada",
    esperando: [],

    listo: function () { return this.estado === "ok" || this.estado === "error"; },

    avisa: function () {
      var ll = this.esperando, i;
      this.esperando = [];
      for (i = 0; i < ll.length; i++) { try { ll[i](); } catch (e) {} }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.listo()) { if (alTerminar) alTerminar(); return; }
      if (alTerminar) this.esperando.push(alTerminar);
      if (this.estado === "pidiendo") return;
      if (!Salud.configurado()) { this.estado = "error"; this.avisa(); return; }
      this.estado = "pidiendo";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.CARPETA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (lista) {
          var m = {}, i;
          for (i = 0; i < (lista || []).length; i++) {
            if (lista[i] && lista[i].path && lista[i].sha) m[lista[i].path] = lista[i].sha;
          }
          self.huellas = m; self.estado = "ok"; self.avisa();
        })
        .catch(function () { self.estado = "error"; self.avisa(); });
    },

    de: function (ruta) { return this.huellas ? (this.huellas[ruta] || null) : null; },

    /* ¿sirve la copia guardada? Sí, si su huella es la que hay publicada. Si no
       se pudo preguntar, la regla vieja: vale mientras no pasen las horas. */
    vale: function (guardada, ruta, traidoEl, horas) {
      var viva = this.de(ruta);
      if (viva) return guardada === viva;
      return !!(traidoEl && (Date.now() - traidoEl) < (horas || 24) * 3600000);
    },

    /* los trazos son dos ficheros: basta con que cambie uno para volver a pedir */
    dosValen: function (g1, g2, r1, r2, traidoEl, horas) {
      var v1 = this.de(r1), v2 = this.de(r2);
      if (v1 || v2) return (!v1 || g1 === v1) && (!v2 || g2 === v2);
      return !!(traidoEl && (Date.now() - traidoEl) < (horas || 24) * 3600000);
    }
  };

  /* El histórico vive en otro fichero del mismo repositorio y son 230 KB:
     solo se pide cuando hace falta, es decir, al elegir «Todo». */
  var Historico = {
    /* Caduca a las 24 horas, como el índice de rutas: la copia guardada se usa
       para pintar al instante y, si es de ayer, se pide otra vez por detrás.
       Antes se guardaba para siempre y cada corrección del fichero obligaba a
       subir el número de la clave, tocar index.html y tocar sw.js, y a
       acordarse de hacerlo. Se olvidó una vez, y 2022, 2023 y 2024 no salían.
       v4: el fichero pasó a venir por columnas y ahora empieza en diciembre de
       2019 en vez de abril de 2021. */
    CLAVE: "khb-salud-hist-v4",
    RUTA: "datos/salud-historico.json",
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",

    /* Se guarda el fichero tal como vino —por columnas— y se arma al leerlo:
       ocupa menos de la mitad en el móvil, que es de lo que se trataba. */
    arma: function (crudo) {
      return { meta: crudo.meta || {}, dias: diasDeColumnas(crudo),
               actividades: crudo.actividades || [], tension: crudo.tension || [] };
    },

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || (!j.crudo && !j.datos)) return false;
        this.datos = j.crudo ? this.arma(j.crudo) : j.datos;
        this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }   // fresco: no se pide
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          var crudo = JSON.parse(Salud.deB64(j.content));
          self.datos = self.arma(crudo);
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), traidoEl: self.traidoEl, crudo: crudo }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        .catch(function () {
          self.estado = self.datos ? "ok" : "error";     // con la copia vieja se sigue
          if (alTerminar) alTerminar();
        });
    }
  };

  /* ==================== ARCHIVO DE ACTIVIDADES ====================
     La pata «Actividad» la dibuja el módulo ActividadKHB (js/actividad-khb.js),
     que no depende de nada de este fichero: recibe los datos, se pinta en el
     hueco que le damos y se gestiona sus propios clics. Aquí solo se le traen
     los ficheros y se le monta.

       · historico-actividad.json — de 2013 al 14-oct-2021. Repo privado, 72 KB.
         NO CAMBIA NUNCA: esos años ya están cerrados. Caché para siempre.
       · salud.json + salud-historico.json — del 15-oct-2021 en adelante. Ya los
         cargan Salud e Historico; aquí solo se juntan sus actividades.
       · rutas/index.json de la app de mapas — público, sin token. Da el nombre
         de la ruta y su celda de geometría, que es lo que dibuja el mini mapa.

     La frontera del 15 de octubre de 2021 la aplica el módulo por dentro: no
     hay que fusionar ni quitar repetidas. */

  var BASE_MAPAS = "https://chernanzfinanzas-gif.github.io/mapas-ign/";

  var Archivo = {
    /* v3 y no v1: el puente se ha rehecho desde el maestro —969 salidas en vez
       de 877, con su id, su deporte y 27 campos— y viene por columnas. Con la
       misma clave, el móvil seguiría usando la copia vieja de ocho campos, que
       es justo la que no deja emparejar los trazos. */
    CLAVE: "khb-archivo-actividad-v3",
    RUTA: "datos/historico-actividad.json",
    /* ANTES ESTO SE GUARDABA PARA SIEMPRE. Valía cuando el fichero era el
       inventario del Excel y esos años estaban cerrados. Ya no: sale del
       maestro y cambia cada vez que se arregla algo del archivo. Sin caducidad,
       lo que se corrija aquí no se vería nunca en el teléfono. */
    FRESCO_H: 24,
    traidoEl: null,
    datos: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          var crudo = JSON.parse(Salud.deB64(j.content));
          /* El puente nuevo viene por columnas y se arma aquí, igual que el
             resto: al módulo se le pasa una LISTA de actividades. Si lo que
             llega es el fichero viejo {anios:…}, se pasa tal cual y el módulo
             lo entiende igual. */
          self.datos = crudo && crudo.cols ? actsDeColumnas(crudo) : crudo;
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), datos: self.datos, traidoEl: self.traidoEl }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        .catch(function () { self.estado = "error"; if (alTerminar) alTerminar(); });
    }
  };

  /* Los ficheros de datos vienen POR COLUMNAS: una lista por medida en vez de
     un objeto por día. El nombre de cada dato se repetía 2.481 veces —una por
     día— y así desaparece: las 46 medidas caben en menos de la mitad de lo que
     ocupaban 11 del otro modo.
     Se vuelven a armar aquí, nada más leerlos, para que ni las gráficas ni la
     ficha se enteren del cambio. En el móvil se guarda la forma corta, que es
     de lo que se trataba. */
  function filasDeColumnas(cols, n) {
    var out = [], k, i, col;
    for (i = 0; i < n; i++) out.push({});
    for (k in cols) {
      col = cols[k];
      if (!col) continue;
      for (i = 0; i < n && i < col.length; i++) {
        if (col[i] !== null && col[i] !== undefined) out[i][k] = col[i];
      }
    }
    return out;
  }

  /* {f:[fechas], cols:{...}} → {"2019-12-03": {...}, …} */
  function diasDeColumnas(j) {
    if (!j || !j.cols || !j.f) return (j && j.dias) || {};   // formato viejo
    var filas = filasDeColumnas(j.cols, j.f.length), d = {}, i;
    for (i = 0; i < j.f.length; i++) d[j.f[i]] = filas[i];
    return d;
  }

  /* {cols:{...}} → [ {...}, … ] */
  function actsDeColumnas(j) {
    if (!j) return [];
    if (j.actividades && j.actividades.length) return j.actividades;   // formato viejo
    if (!j.cols) return [];
    var n = 0, k;
    for (k in j.cols) { if (j.cols[k] && j.cols[k].length > n) n = j.cols[k].length; }
    return filasDeColumnas(j.cols, n);
  }

  /* Las actividades de 2021 a 2025 con todos sus campos.
     Vivían dentro de salud-historico.json, pero al darles los datos de la
     ficha (potencia, zonas de pulso, alturas, el tiempo que hacía) pasaron a
     ser el 84% de aquel fichero, y la app se lo traía entero sólo para pintar
     el peso. Ahora van aparte y sólo se piden al entrar en Actividad.
     Si no está publicado todavía, no pasa nada: se queda en «no-hay» y las
     actividades salen de donde salían antes. */
  var ActHistorico = {
    CLAVE: "khb-act-hist-v1",
    RUTA: "datos/actividades-historico.json",
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || (!j.crudo && !j.datos)) return false;
        this.datos = j.crudo ? actsDeColumnas(j.crudo) : j.datos;
        this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando" || this.estado === "no-hay") {
        if (alTerminar) alTerminar(); return;
      }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) {
          if (r.status === 404) { self.estado = "no-hay"; throw "404"; }   // aún no publicado
          if (!r.ok) throw 0;
          return r.json();
        })
        .then(function (j) {
          var d = JSON.parse(Salud.deB64(j.content));
          self.datos = actsDeColumnas(d);
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            /* se guarda el fichero tal cual vino, por columnas: es la mitad de
               grande que la lista ya armada, y el móvil no va sobrado */
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), traidoEl: self.traidoEl, crudo: d }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        .catch(function () {
          if (self.estado !== "no-hay") self.estado = self.datos ? "ok" : "error";
          if (alTerminar) alTerminar();
        });
    }
  };

  /* Los trazos rescatados de Strava, para las salidas que no tienen ruta
     archivada en la colección. Fichero aparte y opcional: si no está, no pasa
     nada — esas fichas salen con su icono y la leyenda «pendiente de trazo».
     No va dentro de salud.json a propósito, que ése se carga entero al abrir
     la app y esto sólo hace falta al entrar en Actividad. */
  var Trazos = {
    /* v4: la misma caja de 24 horas, otra vez. El fichero del archivo creció
       de 163 a 238 KB al añadirle los perfiles de altura de 2013 a 2021, pero
       el teléfono ya tenía guardada la copia de antes y no la volvió a pedir:
       el mapa salía —lo pone la colección— y el perfil no, porque esas salidas
       ni siquiera estaban en la copia vieja. Cambiar el nombre de la caja es
       lo único que obliga a traerlo de nuevo. */
    CLAVE: "khb-trazos-strava-v4",
    RUTA: "datos/trazos.json",
    /* Los años que no están en intervals —de 2013 a octubre de 2021— tienen su
       propio fichero: 434 trazas con su perfil de altura, sacadas del FIT
       original de la exportación de Garmin. No cambia nunca, porque el
       workflow no puede tocarlo: esas salidas no existen en intervals. */
    RUTA_ARCHIVO: "datos/trazos-historico.json",
    /* Antes esto se guardaba y no se volvía a pedir NUNCA: valía cuando el
       fichero estaba hecho y quieto. Ahora el workflow le añade trazos y
       perfiles de altura cada día, así que la copia del móvil caduca como las
       demás. Sin esto, lo que se rellene no se vería en el teléfono. */
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.dosValen(j.sha, j.shaA, this.RUTA, this.RUTA_ARCHIVO, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando" || this.estado === "no-hay") {
        if (alTerminar) alTerminar(); return;
      }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }   // fresco: no se pide
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      /* Los dos ficheros se piden a la vez y se juntan en uno solo: al módulo
         le da igual de dónde salió cada traza. Si falta uno, se sigue con el
         otro — el del archivo puede no estar publicado todavía. */
      function trae(ruta) {
        var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
          encodeURIComponent(c.repo) + "/contents/" + ruta + "?ref=" + encodeURIComponent(c.rama || "main");
        return fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (j) { return JSON.parse(Salud.deB64(j.content)); })
          .catch(function () { return null; });
      }
      Promise.all([trae(this.RUTA), trae(this.RUTA_ARCHIVO)])
        .then(function (dd) {
          var junto = null, k, i, d;
          for (i = 0; i < dd.length; i++) {
            d = dd[i];
            if (!d) continue;
            d = d.trazos || d;
            junto = junto || {};
            for (k in d) junto[k] = d[k];
          }
          if (!junto) { self.estado = "no-hay"; if (alTerminar) alTerminar(); return; }
          self.datos = { trazos: junto };
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), shaA: Firmas.de(self.RUTA_ARCHIVO), datos: self.datos, traidoEl: self.traidoEl }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* Que no exista ninguno de los dos: se marca y no se vuelve a pedir. */
        .catch(function () { self.estado = "no-hay"; if (alTerminar) alTerminar(); });
    }
  };

  /* Las series de cada sesión de pesas. Es lo único que intervals no guarda:
     sale del fichero original del reloj y lo rellena el paso del FIT. Fichero
     aparte y opcional, como los trazos: sólo hace falta al entrar en Actividad,
     y si no está, la ficha sale como antes. */
  /* LA CURVA DE POTENCIA. Cuatro números por actividad —el mejor esfuerzo
     sostenido de 5 s, 1 min, 5 min y 20 min— que escribe el workflow leyendo
     el fichero original. Fichero aparte y opcional, como los trazos y las
     pesas: sólo hace falta en Actividad, y si no está, todo sale como antes. */
  var Curva = {
    CLAVE: "khb-curva-v1",
    RUTA: "datos/curva.json",
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando" || this.estado === "no-hay") {
        if (alTerminar) alTerminar(); return;
      }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          self.datos = JSON.parse(Salud.deB64(j.content));
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), datos: self.datos, traidoEl: self.traidoEl }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* El workflow la va llenando a lo largo de varias pasadas: que no esté
           todavía es lo normal el primer día. */
        .catch(function () { self.estado = "no-hay"; if (alTerminar) alTerminar(); });
    }
  };

  /* EL RODILLO VIRTUAL  ·  27-sep-2026.
     Km, desnivel y ruta del mundo virtual (Zwift / MyWhoosh) de cada sesión de
     rodillo. No lo escribe el workflow: lo sube desde el portátil
     `recoger-rodillo.py`, que lo lee de los ficheros que dejan esas dos apps
     (ver `entrenos/virtual/LÉEME.md`). Fichero aparte y opcional, como la
     curva: si no está, la ficha sale con los datos del reloj. */
  var Rodillo = {
    CLAVE: "khb-rodillo-v1",
    RUTA: "datos/rodillo.json",
    FRESCO_H: 6,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* MIS REVISIONES  ·  4-oct-2026. Las revisiones semanales del entreno, que
     escribe Claude y sube `revisiones_semana.py` desde el portátil. Privado:
     hablan de tensión, fármacos y pulso. Opcional: si no está, Mis Avances
     sale como antes. */
  var Revisiones = {
    CLAVE: "khb-revisiones-v1",
    RUTA: "datos/revisiones.json",
    FRESCO_H: 6,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* EL MONTE Y EL LLANO  ·  2-oct-2026.
     Dos cosas en el mismo fichero, porque se piden a la vez:
     · `analisis`: las rutas de monte RELEVANTES, con sus subidas, el ritmo de
       ascenso y cuánto dio contra su curva a esa pendiente. Necesitan el
       fichero original de la ruta, así que solo se hacen en las que pasan la
       regla (desnivel > 750 m, o 16,9 km con más de 500, o el día después de
       una gorda). Son cuatro o cinco al año.
     · `llano`: TODAS las caminatas llanas. Ésas no necesitan fichero: salen de
       la velocidad y el pulso que ya llegan por intervals, y por eso se hacen
       todas — son cien al año, y el volumen es lo que las hace útiles.
     Lo escribe `analisis_monte.py` desde el portátil, como el del rodillo.
     Fichero aparte y opcional: si no está, la ficha sale como antes. */
  var Monte = {
    CLAVE: "khb-monte-v1",
    RUTA: "datos/monte.json",
    FRESCO_H: 6,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* EL ECG Y LA TENSIÓN DEL CORREO  ·  28-sep-2026.
     Los dos los sube desde el portátil `recoger-ecg.py`, que los saca del
     correo (ECG Analysis y la app del tensiómetro sólo saben mandar correos).
     `ecg.json`: una fila por ECG con las cifras del informe de la app (fc,
     qrs, qtc, vfc_app, ectopicos) y las medidas latido a latido (rmssd, sdnn,
     cortos, cortos_min). `revisar: true` = con ruido de contacto: se enseña
     pero no entra en las gráficas. `tension.json`: las tomas, con la misma
     forma que las de salud.json. Ficheros aparte y opcionales, como el del
     rodillo: si no están, la pantalla sale como antes. */
  var Ecg = {
    CLAVE: "khb-ecg-v1",
    RUTA: "datos/ecg.json",
    FRESCO_H: 1,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };
  var TensionCorreo = {
    CLAVE: "khb-tension-correo-v1",
    RUTA: "datos/tension.json",
    FRESCO_H: 1,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };
  /* EL ECG PROPIO, DEL SENSOR LOGGER  ·  v526, 11-oct-2026.
     ECG Analysis es de suscripción y llegó al límite. Desde la recogida v15 cada
     Polar Sensor Logger lleva en `datos/sensor-logger.json` las cifras que daba la
     app: pulso, qrs_ms, qt_ms, qtc (Bazett), prematuros (latidos adelantados = los
     «ectópicos» de la app), prematuros_min, horas_prematuros, forma_distinta y
     `ruido` (texto si no sirve). Validado el 11-oct contra ECG Analysis con la
     misma señal. Desde ECG_PROPIO_DESDE el ECG del día es el Sensor Logger SENTADO;
     lo de antes sigue saliendo de ECG Analysis y NUNCA se mezcla en una misma serie:
     el QRS propio sale 4-8 ms más corto. La prueba ortostática de los miércoles (martes hasta el 13-oct)
     cuenta como hecha, pero no entra en la serie sentado. */
  var ECG_PROPIO_DESDE = "2026-10-11";
  var ORTO_DESDE = "2026-10-21";          // los miércoles: prueba ortostática Y Sensor Logger sentado (v527; v541: de martes a miércoles, Carlos 13-oct; v545: empieza el 21-oct, Carlos 14-oct)
  var SensorLogger = {
    CLAVE: "khb-sensor-logger-v1",
    RUTA: "datos/sensor-logger.json",
    FRESCO_H: 0.25,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* EL HISTORIAL MÉDICO (v272, 29-sep-2026). Lo escribe Claude cuando Carlos le
     cuenta un cambio de pauta y sube solo por el buzón nube. Opcional: si no
     está, El Plan sale como antes y el bloque lo dice. */
  var Historial = {
    CLAVE: "khb-historial-v1",
    RUTA: "datos/historial-medico.json",
    FRESCO_H: 1,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* El trazado del último ECG sin ruido (datos/ecg-ultimo.json, v269): unos
     50 KB, así que va en su propio fichero y no dentro de ecg.json. */
  var EcgUltimo = {
    CLAVE: "khb-ecg-ultimo-v1",
    RUTA: "datos/ecg-ultimo.json",
    FRESCO_H: 1,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  /* EL RESULTADO DE LA ÚLTIMA REVISIÓN DE GARMIN (v271, 28-sep-2026).
     Lo sube revision-garmin.py después de cada revisión: { fecha, resultado
     ("publicado" | "revisar"), motivos[], dias_nuevos, hasta, informe }.
     Carlos: «ese aviso que salga arriba de Evolución y arriba de Actividad y
     El Plan, que son las que más miro». Sólo se avisa cuando NO se publicó;
     una revisión limpia es una línea discreta en «Hasta dónde llega». */
  var RevGarmin = {
    CLAVE: "khb-rev-garmin-v1",
    RUTA: "datos/revision-garmin.json",
    FRESCO_H: 1,
    datos: null,
    traidoEl: null,
    estado: "nada",
    deCache: Curva.deCache,
    cargar: Curva.cargar
  };

  function avisoGarmin() {
    var r = RevGarmin.datos;
    if (!r || r.resultado !== "revisar") return "";
    var f = r.fecha ? U.etiquetaFecha(String(r.fecha).slice(0, 10)) : "";
    return '<div class="aviso-garmin"><b>Garmin: la revisión del ' + U.esc(f) + " no se ha publicado.</b>" +
      ((r.motivos || []).length ? "<span>" + U.esc(r.motivos.join(" · ")) + "</span>" : "") +
      "<small>Tus datos siguen como estaban. El informe está en informes-salud › revisiones-garmin" +
      (r.informe ? " (" + U.esc(r.informe) + ")" : "") + ": pídeselo a Claude y lo resolvéis.</small></div>";
  }

  function lineaRevGarmin() {
    var r = RevGarmin.datos;
    if (!r || !r.fecha) return "";
    var f = U.etiquetaFecha(String(r.fecha).slice(0, 10));
    return "<p>Última revisión de la exportación: <b>" + U.esc(f) + "</b> · " +
      (r.resultado === "publicado"
        ? "limpia y publicada" + (r.dias_nuevos ? ", " + r.dias_nuevos + " días nuevos" : "") +
          (r.hasta ? ", datos hasta el " + U.esc(U.etiquetaFecha(r.hasta)) : "")
        : "<b>no publicada</b>: mira el aviso de arriba") + ".</p>";
  }

  /* ==================== LA MAÑANA: LISTA Y REVISIÓN (v275) ====================
     La recogida de GitHub (scripts/recoger-ecg.py, cada 20 min por la mañana)
     escribe datos/lista-manana.json con lo que toca hoy y lo que ha llegado.
     Cuando está completa sale el resumen «KHB salud»; Claude lo revisa y manda
     su revisión por correo, que la misma recogida deja en datos/revision-salud.json
     { fecha, hora, titulo, texto, avisos[], prueba_manana }.
     Carlos, 29-sep: «cuando esté todo haces tu revisión» y que se vea en la app. */
  /* Un solo fichero con todos los días: { dias: { fecha: { lista, revision } } }.
     Carlos: «que la revisión quede guardada en el día que corresponde, como los
     ejercicios». El Plan enseña la del día que tenga abierto. */
  var DiarioSalud = {
    CLAVE: "khb-diario-salud-v1",
    RUTA: "datos/diario-salud.json",
    FRESCO_H: 0.25,
    datos: null, traidoEl: null, estado: "nada",
    deCache: Curva.deCache, cargar: Curva.cargar
  };
  /* LA AGENDA  ·  5-oct-2026.
     Carlos: «solo quiero información para hacer yo el reparto de las
     sesiones. No hace falta propuesta y algo escueto 16:00 fisio 1h, 9:30
     dentista papá 1h.. cosas así cerca del tablero de la semana». Y los
     cumpleaños: «Cumple y Nombre.. no hace falta si es primo o tío... ni
     apellidos». Lo escribe el workflow «Recoger agenda» desde su calendario
     de Google (cada tres horas) ya en forma escueta; aquí solo se enseña.
     No coloca bloques ni toca el reparto: es información, nada más. */
  var Agenda = {
    CLAVE: "khb-agenda-v1",
    RUTA: "datos/agenda.json",
    FRESCO_H: 1,
    datos: null, traidoEl: null, estado: "nada",
    deCache: Curva.deCache, cargar: Curva.cargar
  };
  function agendaDeDia(f) {
    var D = Agenda.datos, l = (D && D.dias && D.dias[f]) || [];
    if (!l.length) return "";
    return '<span class="agenda">' + l.map(function (x) {
      if (x.c) return '<span class="cumple">' + U.esc(x.t) + "</span>";
      if (x.todo) return "<span><b>todo el día</b> " + U.esc(x.t) + "</span>";
      return "<span><b>" + U.esc(x.h || "") + "</b> " + U.esc(x.t) +
        (x.d ? " " + U.esc(x.d) : "") + "</span>";
    }).join("") + "</span>";
  }
  /* LA MOVILIDAD, EN LA CASILLA DE LA SEMANA  ·  5-oct-2026.
     Carlos, mirando la tira: «no sale en las tablas del día?». Es lo que hace
     a diario y lo que quiere ver de un vistazo es la racha, así que tiene que
     verse en los siete días y no solo al abrir uno.
     Va pegada a los bloques y por ENCIMA de la agenda, con su misma caja,
     pero fuera de la lista de bloques: no es un bloque, no se arrastra, y no
     cambia lo que es el día. La casilla sigue diciendo
     «descanso» cuando toca descanso, y la carga, el ánimo y el cumplido se
     siguen calculando sin ella (ver `sinDiaria`).
     Y no es un botón: la casilla ya tiene un toque para abrir el día y otro
     para soltar un bloque, y un tercero sería un campo de minas —la misma
     razón por la que el «no disp» vive donde vive—. Se marca dentro del día.
     En un día no hábil no se pinta: esa casilla habla de otra cosa. */
  function movDeDia(f, ssTodas, noHab) {
    if (noHab) return "";
    for (var i = 0; i < ssTodas.length; i++) {
      if (!ssTodas[i].diaria) continue;
      var hecha = sesionHecha(f, ssTodas[i], i);
      return '<span class="dia-mov' + (hecha ? " hecha" : "") + '" title="' +
        U.esc(hecha ? "Movilidad de cuello y mandíbula: hecha"
                    : "Movilidad de cuello y mandíbula, 15 min. Se marca dentro del día.") +
        '">' + (hecha ? "✓ " : "") + "Movilidad 15'</span>";
    }
    return "";
  }

  function diaDeSalud(f) { var D = DiarioSalud.datos; return (D && D.dias && D.dias[f]) || {}; }
  var ECG_DIARIO_HASTA = "2026-10-27";   // primer mes a diario; después lunes y viernes (el miércoles lo trae la ortostática)

  /* v689 · 25-nov-2026 (Carlos) — EL CUPO DE ECG ANALYSIS. La cuenta gratuita da
     8 ECG al mes. Desde el 26-nov: LUNES fijo cada semana y VIERNES cada dos semanas
     (el primero, el 4-dic). El plan da 6 o 7 al mes; lo que sobra queda para un
     síntoma o repetir uno con ruido. Sin tope (Carlos, 25-nov: «ese tercer viernes
     será a final de mes… si se han gastado antes pues se dirá, no hubo cupo»): si
     un día ya no queda cupo, la recogida lo marca «sin cupo» y no es falta.
     La PRUEBA ORTOSTÁTICA de los miércoles se deja: la última fue el 25-nov
     (7 pruebas, sin nada que no dieran ya los datos de la noche). Si un día llega
     un ECG que no toca, se enseña como opcional y no cuenta como falta.
     La MISMA regla está en recoger-ecg.py (toca_ecg_dia). */
  var ECG_CUPO_DESDE = "2026-11-26", ECG_VIERNES_ANCLA = "2026-12-04";
  /* v694 · 25-nov-2026 (Carlos): el ECG se graba con el SIMULADOR (sin cupo, sin correo), así que vuelve a ser
     «lunes, miércoles y viernes», y además cuando él quiera («si hay algo que creo que puede haber afectado…
     enfermedad, malestar, beber alcohol o comer mal puedo hacerlo a discreción para analizar cambios»).
     Pisa a la regla del cupo de ECG Analysis desde el mismo día; esa se queda escrita por si se vuelve a ella. */
  var ECG_SIM_DESDE = "2026-11-26";
  var ORTO_HASTA = "2026-11-25";
  function ecgDiasDelMes(iso) {                 // [lunes, viernes quincenales] del mes, en orden
    var y = +iso.slice(0, 4), m = +iso.slice(5, 7), lun = [], vie = [];
    var d = new Date(y, m - 1, 1, 12);
    while (d.getMonth() === m - 1) {
      var f = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      if (d.getDay() === 1) lun.push(f);
      if (d.getDay() === 5) {
        var dif = Math.round((new Date(f + "T12:00:00") - new Date(ECG_VIERNES_ANCLA + "T12:00:00")) / 864e5);
        if (((dif % 14) + 14) % 14 === 0) vie.push(f);
      }
      d.setDate(d.getDate() + 1);
    }
    return { lunes: lun, viernes: vie };
  }
  function tocaEcgDia(iso) {
    var dSem = new Date(iso + "T12:00:00").getDay();
    if (iso >= ECG_SIM_DESDE) return dSem === 1 || dSem === 3 || dSem === 5;   // v694
    if (iso <= ECG_DIARIO_HASTA) return true;
    if (iso < ECG_CUPO_DESDE) return dSem === 1 || dSem === 5;
    if (dSem === 1) return true;
    if (dSem !== 5) return false;
    return ecgDiasDelMes(iso).viernes.indexOf(iso) >= 0;
  }
  function tocaOrto(iso) {
    return new Date(iso + "T12:00:00").getDay() === 3 && iso >= ORTO_DESDE && iso <= ORTO_HASTA;
  }

  /* Días que aún no han llegado: qué tocará medir y, si es mañana, la prueba
     que dejó la revisión de hoy. Carlos, 29-sep: «los hoy toca de mañana y
     días siguientes no se ven».
     29-oct-2026 (Carlos): semana nueva —
       lunes:    peso (subida) · ECG
       martes:   tensión
       miércoles: peso (recuperación) · prueba ortostática (con su ECG sentado al final)
     25-nov-2026 (Carlos, v689): sin ortostática; ECG los lunes y un viernes de cada dos (tocaEcgDia).
       jueves:   tensión
       viernes:  peso (limpio) · cintura/cuello/tobillo/muslo/brazo/gemelo · ECG
     2-dic-2026: MÚSCULO, AGUA Y MASA ÓSEA YA NO SE PIDEN NINGÚN DÍA, ni aquí ni en
       «Esta mañana». Lo decidió Carlos el 6-nov («no voy a actualizar masa muscular,
       ósea ni agua») y esta lista no se enteró: seguía contándolas como pendientes
       los lunes, miércoles y viernes, y encima no había dónde teclearlas. Las
       casillas están en Mis medidas, bajo «Anótalas aquí», para el día que quiera.
  */
  function tocaDe(dia) {
    var dSem = new Date(dia + "T12:00:00").getDay();
    var toca = [];
    if (dSem === 2 || dSem === 4) toca.push("Tensión");
    if (dSem === 1 || dSem === 3 || dSem === 5) toca.push("Báscula");
    if (tocaOrto(dia)) toca.push("Prueba ortostática (tumbado + de pie + sentado; el sentado cuenta como el ECG)");
    if (tocaEcgDia(dia)) toca.push(dia >= ECG_SIM_DESDE ? "ECG sentado (simulador)" : dia >= ECG_CUPO_DESDE ? "ECG sentado (ECG Analysis)" : "ECG (Sensor Logger sentado)");
    if (dSem === 5) toca.push("Medidas del viernes (cintura, cuello, tobillo, muslo, brazo y gemelo)");
    return toca;
  }
  /* `alFinal` (v545): la misma tarjeta, al pie de la ficha de salud de HOY. Carlos,
     14-oct: «debería salir en la ficha de salud de hoy al final el plan de mañana
     para leerlo antes de acostarme». Lleva el día de la semana en el título. */
  function panelFuturo(dia, hoyReal, alFinal) {
    var toca = tocaDe(dia);
    var esManana = dia === U.sumarDias(hoyReal, 1);
    var DIAS_SEM = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
    var h = '<div class="manana futura' + (alFinal ? " al-final" : "") + '"><div class="manana-cab"><b>' +
      (esManana ? "Mañana" + (alFinal ? ", " + DIAS_SEM[new Date(dia + "T12:00:00").getDay()] + "," : "")
                : "El " + U.esc(U.etiquetaFecha(dia))) + " toca</b>" +
      "<span>" + toca.length + " cosa" + (toca.length === 1 ? "" : "s") + "</span></div><ul>";
    toca.forEach(function (n) { h += '<li><span class="marca">·</span><b>' + U.esc(n) + "</b></li>"; });
    h += "</ul>";
    var R = diaDeSalud(hoyReal).revision;
    if (esManana) {
      if (R && R.prueba_manana) h += '<div class="manana-prueba"><b>Prueba:</b> ' + U.esc(R.prueba_manana) + "</div>";
      else if (!R) h += '<p class="manana-pie">Si hace falta una prueba, la dirá la revisión de hoy.</p>';
    } else {
      h += '<p class="manana-pie">Las pruebas se deciden cada mañana con la revisión del día anterior.</p>';
    }
    return h + "</div>";
  }

  function panelManana() {
    var hoyReal = U.hoyISO();
    var hoy = (diaSel && semanaDe(diaSel)) ? diaSel : hoyReal;   // el día abierto en El Plan
    if (hoy > hoyReal) return panelFuturo(hoy, hoyReal);          // días que aún no han llegado
    var esHoy = hoy === hoyReal, ayer = U.sumarDias(hoy, -1);
    var dSem = new Date(hoy + "T12:00:00").getDay();          // 0 domingo … 1 lunes
    var L = diaDeSalud(hoy).lista, items;
    if (!esHoy && !L && !diaDeSalud(hoy).revision) return "";      // días de antes del diario
    if (L && L.fecha === hoy) {
      items = (L.items || []).slice();
    } else {
      // 29-oct-2026 (Carlos): semana nueva — tensión mar/jue, báscula lun/mié/vie,
      // ECG lun/vie (el miércoles lo trae la prueba ortostática).
      items = [];
      if (dSem === 2 || dSem === 4) items.push({ n: "Tensión", ok: false });
      if (dSem === 1 || dSem === 3 || dSem === 5) items.push({ n: "Báscula", ok: false });
      if (tocaOrto(hoy)) items.push({ n: "Prueba ortostática (con el ECG al final)", ok: false });
      if (tocaEcgDia(hoy))
        if (hoy >= ECG_SIM_DESDE) items.push({ n: "ECG sentado (simulador)", ok: false });
        else if (hoy >= ECG_CUPO_DESDE) items.push({ n: "ECG sentado (ECG Analysis)", ok: false });
        else if (hoy >= ECG_PROPIO_DESDE) items.push({ n: "ECG (Sensor Logger sentado)", ok: false });
        else items.push({ n: "ECG", ok: false }, { n: "Sensor Logger", ok: false });
    }
    if (dSem === 5) {
      var camposV = ["cintura", "cuello", "tobillo", "muslo", "brazo", "gemelo"];
      var hechas = camposV.filter(function (k) {
        var v = medida(hoy, k); return v != null && v !== "";
      }).length;
      items.push({ n: "Medidas del viernes", ok: hechas === camposV.length,
                   detalle: hechas === camposV.length ? "apuntadas"
                            : "cintura, cuello, tobillo, muslo, brazo y gemelo (" + hechas + " de " + camposV.length + ")" });
    }
    var deViaje = diaDeViaje(hoy);                // v555: de viaje no falta nada
    if (deViaje) items = items.filter(function (i) { return i.ok; });
    var falta = items.filter(function (i) { return !i.ok && !i.opcional; }).length;   // ECG Analysis es opcional (v526)
    var h = '<div class="manana' + (falta ? "" : " completa") + '"><div class="manana-cab"><b>' +
      (esHoy ? "Esta mañana" : "La mañana del " + U.esc(U.etiquetaFecha(hoy))) + "</b>" +
      '<span>' + (deViaje ? "día de viaje · no se pide nada" : falta ? "falta" + (falta === 1 ? " 1" : "n " + falta) : "todo recogido") + "</span></div><ul>";
    items.forEach(function (i) {
      h += '<li class="' + (i.ok ? "ok" : "no") + '"><span class="marca">' + (i.ok ? "✓" : "…") + "</span>" +
        "<b>" + U.esc(i.n) + "</b>" +
        (i.detalle ? " <small>" + U.esc(i.detalle) + (i.hora ? " · " + U.esc(i.hora) : "") + "</small>" : "") + "</li>";
    });
    h += "</ul>" + (!esHoy ? ""
      : (L && L.fecha === hoy && L.actualizado)
      ? '<p class="manana-pie">La recogida mira el correo cada 20 minutos · último dato recogido a las ' + U.esc(L.actualizado) + ".</p>"
      : '<p class="manana-pie">Aún no ha llegado nada de hoy. La recogida mira el correo cada 20 minutos.</p>');
    // la prueba que dejó la revisión del día anterior
    var Rant = diaDeSalud(ayer).revision;
    if (Rant && Rant.prueba_manana)
      h += '<div class="manana-prueba"><b>' + (esHoy ? "Hoy toca" : "Ese día tocaba") + ":</b> " + U.esc(Rant.prueba_manana) + "</div>";
    h += "</div>";
    // la revisión de ese día
    var R = diaDeSalud(hoy).revision;
    if (R) {
      h += '<div class="revision-claude"><div class="manana-cab"><b>' + U.esc(R.titulo || "Revisión de Claude") + "</b>" +
        "<span>Claude · " + U.esc(R.hora || "") + "</span></div>";
      (R.avisos || []).forEach(function (a) { h += '<p class="rev-aviso">' + U.esc(a) + "</p>"; });
      String(R.texto || "").split(/\n\s*\n/).forEach(function (par) {
        if (par.trim()) h += "<p>" + U.esc(par.trim()).replace(/\n/g, "<br>") + "</p>";
      });
      if (R.prueba_manana && !esHoy) h += '<div class="manana-prueba"><b>Para el día siguiente:</b> ' + U.esc(R.prueba_manana) + "</div>";
      h += "</div>";
    }
    // v545: el plan de mañana al pie de la ficha de hoy (con la «Prueba:» de la revisión de hoy)
    if (esHoy) h += panelFuturo(U.sumarDias(hoyReal, 1), hoyReal, true);
    return h;
  }

  function registrosEcg() { return (Ecg.datos && Ecg.datos.registros) || []; }

  /* Una grabación del Sensor Logger con su ECG propio, con los mismos nombres que
     una fila de ECG Analysis (fc, qrs, qtc, cortos_min…) para que todo lo que ya
     pinta un ECG la entienda. «cortos_min» son aquí los prematuros por minuto. */
  function filaEcgPropio(x) {
    return { id: x.id, f: x.f, h: x.h, fuente: "propio", fc: x.pulso, qrs: x.qrs_ms, qt: x.qt_ms, qtc: x.qtc,
             prematuros: x.prematuros, cortos_min: x.prematuros_min, horas: x.horas_prematuros || [],
             forma: x.forma_distinta || 0, rmssd_limpio: x.rmssd_limpio, dur_s: x.dur_s,
             revisar: !!(x.ruido || x.ecg_error), ruido: x.ruido || "", orto: !!x.ortostatico };
  }
  /* Las del ECG propio desde ECG_PROPIO_DESDE. Sin `conOrto`, solo las sentado. */
  function registrosEcgPropio(conOrto) {
    var l = (SensorLogger.datos && SensorLogger.datos.registros) || [];
    return l.filter(function (x) {
      return x.ecg_v && x.f >= ECG_PROPIO_DESDE && (x.dur_s || 0) >= 30 && (conOrto || !x.ortostatico);
    }).map(filaEcgPropio);
  }
  /* El ECG que cuenta de cada día, el primero de la mañana: sentado antes que
     ortostática, sin ruido antes que con ruido. */
  /* LOS TRAZADOS DE CADA SENSOR LOGGER (v527, 11-oct-2026). La recogida v16 deja
     el de cada grabación en datos/trazos-ecg/<id>.json (unos 90 KB): se trae sólo
     cuando se abre en papel, y se guarda, porque no cambia nunca. */
  /* 13-oct-2026: se llamaba «Trazos», igual que el de los recorridos de Actividad, y
     lo pisaba: Actividad se rompía al entrar (Trazos.cargar no existía) y las fichas
     salían vacías, sin mapa, sin músculos y sin Zwift. */
  var TrazosEcg = {};
  function trazoDe(id, alTerminar) {
    var o = TrazosEcg[id];
    if (!o) {
      o = TrazosEcg[id] = { CLAVE: "khb-trazo-" + id, RUTA: "datos/trazos-ecg/" + id + ".json", FRESCO_H: 24 * 365,
                         datos: null, traidoEl: null, estado: "nada", deCache: Curva.deCache, cargar: Curva.cargar };
    }
    if (o.datos || o.estado === "no-hay") { if (alTerminar) alTerminar(o); return o; }
    o.cargar(function () { if (alTerminar) alTerminar(o); });
    return o;
  }
  function slPorId(id) {
    var l = (SensorLogger.datos && SensorLogger.datos.registros) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  /* Los de ECG Analysis desde el 6-oct también tienen trazado (recogida v16) y se
     pueden marcar: el 11-oct a las 07:38 marcó 10 latidos adelantados. */
  function filaEcgApp(x) {
    return { id: x.id, f: x.f, h: x.h, fuente: "app", fc: x.fc, qrs: x.qrs, qtc: x.qtc,
             prematuros: x.ectopicos != null ? Math.round(x.ectopicos) : null, horas: [], forma: 0,
             dur_s: x.dur_s, revisar: !!x.revisar, orto: false };
  }
  function ecgPorId(id) {
    var x = slPorId(id);
    if (x) return filaEcgPropio(x);
    var l = registrosEcg();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return filaEcgApp(l[i]);
    return null;
  }

  /* PARA CARDIOLOGÍA (v527, 11-oct-2026). Carlos: «de marcar algún resultado para
     que lo vea el cardiólogo, se marca ese registro y se añade en una lista para
     llevar cuando haya consulta de cardiología». Dos caminos a la misma lista:
     lo que marca él desde el ECG en papel y lo que propone la revisión de la
     mañana (`revision.cardiologia`: [{id, motivo}]). Se guarda en
     entreno.cardiologia = { id: { estado: "si"|"no", nota, f, h, t } }: quitar NO
     borra la clave, la deja en "no" (la sincronización mezcla campo a campo y un
     borrado volvería del otro aparato; y así lo que propuso la revisión y él
     quitó no reaparece). */
  function cardioMarcas() { var e = ent(); if (!e.cardiologia) e.cardiologia = {}; return e.cardiologia; }
  function cardioPropuestas() {
    var D = DiarioSalud.datos, out = {};
    Object.keys((D && D.dias) || {}).forEach(function (f) {
      var R = D.dias[f] && D.dias[f].revision;
      ((R && R.cardiologia) || []).forEach(function (c) { if (c && c.id) out[c.id] = { motivo: c.motivo || "", f: f }; });
    });
    return out;
  }
  function listaCardio() {
    var m = cardioMarcas(), pr = cardioPropuestas(), ids = {}, out = [];
    Object.keys(m).forEach(function (id) { if (m[id] && m[id].estado === "si") ids[id] = 1; });
    Object.keys(pr).forEach(function (id) { if (!m[id]) ids[id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var fila = ecgPorId(id) || { id: id, f: (m[id] && m[id].f) || (pr[id] && pr[id].f) || "", h: (m[id] && m[id].h) || "" };
      fila.nota = (m[id] && m[id].nota) || "";
      fila.motivo = pr[id] ? pr[id].motivo : "";
      fila.deRevision = !!pr[id] && !(m[id] && m[id].estado === "si");
      out.push(fila);
    });
    return out.sort(function (a, b) { return (a.f + a.h) < (b.f + b.h) ? -1 : 1; });
  }
  function enCardio(id) {
    var m = cardioMarcas()[id];
    if (m) return m.estado === "si";
    return !!cardioPropuestas()[id];
  }
  function marcarCardio(id, si, nota) {
    var m = cardioMarcas(), x = ecgPorId(id) || {}, viejo = m[id] || {};
    m[id] = { estado: si ? "si" : "no", nota: nota != null ? String(nota).slice(0, 400) : (viejo.nota || ""),
              f: x.f || viejo.f || "", h: x.h || viejo.h || "", t: new Date().toISOString() };
    A.guardar("entreno");
  }

  function ecgPropioDelDia(iso, conOrto) {
    var mejor = null, peso = function (r) { return (r.orto ? 2 : 0) + (r.revisar ? 1 : 0); };
    registrosEcgPropio(conOrto).forEach(function (x) {
      if (x.f !== iso) return;
      if (!mejor || peso(x) < peso(mejor) || (peso(x) === peso(mejor) && x.h < mejor.h)) mejor = x;
    });
    return mejor;
  }

  /* ==================== EL ECG EN PAPEL ====================
     Como lo lee un médico: cuadrícula de 1 mm y 5 mm, 25 mm/s y 10 mm/mV,
     tiras de 10 segundos con el pulso de calibración de 1 mV al principio.
     El SVG va en milímetros de verdad, así al imprimir en A4 apaisado sale a
     escala. Una sola derivación de banda de pecho, y así se dice en el papel. */
  var ECG_MM_S = 25, ECG_MM_MV = 10, ECG_TIRA_S = 10, ECG_ALTO = 26, ECG_BASE = 16, ECG_CAL = 7;

  function tiraEcg(d, t0) {
    var fs = d.fs || 130, uv = d.uV || [];
    var i0 = Math.round(t0 * fs), i1 = Math.min(uv.length, Math.round((t0 + ECG_TIRA_S) * fs));
    if (i1 - i0 < 2) return "";
    var W = ECG_CAL + ECG_TIRA_S * ECG_MM_S, H = ECG_ALTO, g = "", x, y;
    for (x = 0; x <= W + 0.01; x += 1) {
      g += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="' +
        (Math.round(x) % 5 === 0 ? "#e8a3a3" : "#f7d9d9") + '" stroke-width="' + (Math.round(x) % 5 === 0 ? 0.22 : 0.1) + '"/>';
    }
    for (y = 0; y <= H + 0.01; y += 1) {
      g += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="' +
        (Math.round(y) % 5 === 0 ? "#e8a3a3" : "#f7d9d9") + '" stroke-width="' + (Math.round(y) % 5 === 0 ? 0.22 : 0.1) + '"/>';
    }
    /* pulso de calibración: 1 mV = 10 mm de alto, 0,2 s de ancho */
    var b = ECG_BASE, cal = "M0.5," + b + " H1.5 V" + (b - ECG_MM_MV) + " H" + (1.5 + 0.2 * ECG_MM_S) + " V" + b + " H" + ECG_CAL;
    var pts = [];
    for (var i = i0; i < i1; i++) {
      var yy = b - (uv[i] / 1000) * ECG_MM_MV;
      if (yy < 0.3) yy = 0.3; if (yy > H - 0.3) yy = H - 0.3;       // lo que se salga, al borde
      pts.push((ECG_CAL + ((i - i0) / fs) * ECG_MM_S).toFixed(2) + "," + yy.toFixed(2));
    }
    /* v527: un triángulo rojo bajo cada latido adelantado (y uno azul bajo los de
       forma distinta), en el segundo exacto que dio el análisis propio */
    var marcas = "";
    [[d.seg_prematuros, "#c0392b"], [d.seg_forma, "#2f5c8a"]].forEach(function (par) {
      (par[0] || []).forEach(function (sg) {
        if (sg < t0 || sg >= t0 + ECG_TIRA_S) return;
        var xm = ECG_CAL + (sg - t0) * ECG_MM_S;
        marcas += '<path d="M' + xm.toFixed(2) + "," + (H - 2.6) + " l-1.1,2.2 h2.2 z" + '" fill="' + par[1] + '"/>';
      });
    });
    return '<svg class="ecg-papel" viewBox="0 0 ' + W + " " + H + '" width="' + W + 'mm" height="' + H + 'mm" ' +
      'preserveAspectRatio="xMinYMin meet" role="img" aria-label="ECG de ' + t0 + " a " + (t0 + ECG_TIRA_S) + ' segundos">' +
      g + marcas + '<path d="' + cal + '" fill="none" stroke="#000" stroke-width="0.3"/>' +
      '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#000" stroke-width="0.28" stroke-linejoin="round"/>' +
      '<text x="' + (W - 1) + '" y="' + (H - 1) + '" font-size="2.4" text-anchor="end" fill="#8a4a4a">' +
      t0 + "–" + Math.min(t0 + ECG_TIRA_S, Math.round(uv.length / fs)) + " s</text></svg>";
  }

  function cabeceraEcg(d) {
    var nombre = (A.estado.perfil && A.estado.perfil.nombre) || (P.atleta && P.atleta.nombre) || "Carlos Hernanz";
    var f = U.desdeISO(d.f), fecha = ("0" + f.getDate()).slice(-2) + "/" + ("0" + (f.getMonth() + 1)).slice(-2) + "/" + f.getFullYear();
    var dur = d.dur_s || Math.round((d.uV || []).length / (d.fs || 130));
    if (d.fuente === "propio") {                                  // v527: del Sensor Logger
      var hp = d.horas_prematuros || [], hf = d.horas_forma || [];
      return '<p class="ecg-cab"><b>Electrocardiograma de reposo · una derivación</b><br>' +
        U.esc(nombre) + " · " + fecha + " a las " + U.esc(d.ini || d.h) + " · " +
        (d.ortostatico ? "prueba ortostática: tumbado y después de pie" : "sentado") + ", " + dur + " s<br>" +
        "FC media <b>" + (d.fc ? Math.round(d.fc) : "—") + " lpm</b>" +
        " · QRS <b>" + (d.qrs ? Math.round(d.qrs) : "—") + " ms</b> · QT <b>" + (d.qt ? Math.round(d.qt) : "—") + " ms</b>" +
        " · QTc (Bazett) <b>" + (d.qtc ? Math.round(d.qtc) : "—") + " ms</b><br>" +
        "Latidos adelantados: <b>" + (d.prematuros || 0) + "</b>" + (hp.length ? " (a las " + U.esc(hp.join(", ")) + ", marcados con ▲ rojo)" : "") +
        (hf.length ? " · latidos de forma distinta: <b>" + hf.length + "</b> (a las " + U.esc(hf.join(", ")) + ", ▲ azul)" : "") +
        (d.ruido ? "<br><b>Grabación con ruido:</b> " + U.esc(d.ruido) : "") +
        (d.origen === "ECG Analysis" ? "<br>Grabado con la app ECG Analysis for Polar H10; cifras del análisis propio sobre ese registro" : "") + "<br>" +
        "25 mm/s · 10 mm/mV · pulso de calibración de 1 mV al inicio de cada tira</p>";
    }
    return '<p class="ecg-cab"><b>Electrocardiograma de reposo · una derivación</b><br>' +
      U.esc(nombre) + " · " + fecha + " a las " + U.esc(d.h) + " · sentado, " + dur + " s<br>" +
      "FC media <b>" + (d.fc ? Math.round(d.fc) : "—") + " lpm</b>" +
      (d.fc_min && d.fc_max ? " (" + Math.round(d.fc_min) + "–" + Math.round(d.fc_max) + ")" : "") +
      " · QRS <b>" + (d.qrs ? Math.round(d.qrs) : "—") + " ms</b> · QTc <b>" + (d.qtc ? Math.round(d.qtc) : "—") + " ms</b>" +
      " · extrasístoles detectadas por la app: <b>" + (d.ectopicos || 0) + "</b><br>" +
      "25 mm/s · 10 mm/mV · pulso de calibración de 1 mV al inicio de cada tira</p>";
  }

  var PIE_ECG = "Registro con banda de pecho Polar H10 y la app ECG Analysis for Polar H10: una sola derivación " +
    "torácica. Sirve para valorar el ritmo (regularidad, extrasístoles, pausas); no sustituye un ECG de 12 " +
    "derivaciones. Línea base corregida (filtro de monitor, ≈0,5 Hz). Las cifras las calcula la app de forma " +
    "automática y no están revisadas por un profesional.";

  var PIE_ECG_PROPIO = "Registro con banda de pecho Polar H10 grabado con Polar Sensor Logger (130 muestras/s): una sola " +
    "derivación torácica. Sirve para valorar el ritmo (regularidad, latidos adelantados, pausas); no sustituye un ECG de 12 " +
    "derivaciones. Línea base corregida (filtro de monitor, ≈0,5 Hz). Las cifras las calcula de forma automática un análisis " +
    "propio, comprobado con los mismos registros frente a la app ECG Analysis for Polar H10 (pulso ±1 lpm, QTc ±12 ms, mismos " +
    "latidos adelantados a la misma hora; su QRS sale 4-8 ms más corto), y no están revisadas por un profesional.";

  function papelEcgEntero(d) {
    var h = cabeceraEcg(d), dur = (d.uV || []).length / (d.fs || 130);
    for (var t = 0; t < dur - 0.5; t += ECG_TIRA_S) h += tiraEcg(d, t);
    var pie = d.fuente !== "propio" ? PIE_ECG : d.origen === "ECG Analysis"
      ? PIE_ECG_PROPIO.replace("grabado con Polar Sensor Logger (130 muestras/s)", "grabado con la app ECG Analysis for Polar H10 (130 muestras/s)")
      : PIE_ECG_PROPIO;
    return h + '<p class="ecg-pie">' + U.esc(pie) + "</p>";
  }

  /* v527: el papel de CUALQUIER grabación con trazado (sin id, el último ECG),
     con la caja «Para cardiología» debajo. */
  var ecgAbierto = null;
  function abrirEcgPapel(id) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    if (!id) { ecgAbierto = EcgUltimo.datos; pintarEcgPapel(); modal.classList.add("abierta"); return; }
    ecgAbierto = null;
    caja.innerHTML = '<header><h2>ECG en papel</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<p class="nota-peque">Trayendo el trazado…</p>';
    modal.classList.add("abierta");
    trazoDe(id, function (o) {
      if (!modal.classList.contains("abierta")) return;
      if (o.datos) { ecgAbierto = o.datos; pintarEcgPapel(); return; }
      caja.innerHTML = '<header><h2>ECG en papel</h2>' +
        '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
        '<p class="nota-peque">El trazado de esta grabación todavía no está en el repositorio: lo deja la recogida en ' +
        "la siguiente vuelta (cada 20 minutos por la mañana).</p>";
    });
  }
  function cajaCardio(d) {
    if (!d || d.fuente !== "propio" || !d.id) return "";
    var si = enCardio(d.id), m = cardioMarcas()[d.id] || {}, pr = cardioPropuestas()[d.id];
    return '<div class="cardio-caja' + (si ? " marcada" : "") + '">' +
      "<b>" + (si ? "✓ En la lista para cardiología" : "Para cardiología") + "</b>" +
      (pr && pr.motivo ? '<p class="nota-peque">La revisión de la mañana lo propuso: ' + U.esc(pr.motivo) + "</p>" : "") +
      '<textarea id="cardio-nota" rows="2" placeholder="Nota para el cardiólogo (opcional): qué notaste, qué estabas haciendo…">' +
      U.esc(m.nota || "") + "</textarea>" +
      (si ? '<div class="cardio-bot"><button type="button" class="btn" data-cardio-nota="' + U.esc(d.id) + '">Guardar la nota</button>' +
            '<button type="button" class="btn" data-cardio-quitar="' + U.esc(d.id) + '">Quitar de la lista</button></div>'
          : '<div class="cardio-bot"><button type="button" class="btn principal" data-cardio-marcar="' + U.esc(d.id) + '">Marcar para cardiología</button></div>') +
      "</div>";
  }
  function pintarEcgPapel() {
    var d = ecgAbierto, caja = document.getElementById("modal-caja");
    if (!d || !caja) return;
    var titulo = d.fuente === "propio" ? "ECG del " + U.etiquetaFecha(d.f) + " a las " + d.h : "El último ECG";
    caja.innerHTML = '<header><h2>' + U.esc(titulo) + '</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      cajaCardio(d) + papelEcgEntero(d) +
      '<button class="btn principal ecg-btn" type="button" data-ecg-imprimir="1">Guardar en PDF o imprimir</button>' +
      '<p class="nota-peque" style="margin:6px 0 0">En el móvil, en la ventana de imprimir elige «Guardar como PDF». Sale en A4 apaisado y a escala real.</p>';
  }

  /* La hoja para la consulta: portada con la tabla de lo marcado y, detrás,
     cada grabación entera en papel. Se traen antes los trazados que falten. */
  function cuerpoCardio() {
    var l = listaCardio(), h = "";
    if (l.length) {
      h += '<ul class="cardio-lista">' + l.slice().reverse().map(function (x) {
        return '<li><button type="button" class="enlace" data-ecg-papel-id="' + U.esc(x.id) + '"><b>' + U.esc(U.etiquetaFecha(x.f)) +
          " " + U.esc(x.h || "") + "</b></button> · " + (x.orto ? "ortostática · " : "") +
          (x.fc ? Math.round(x.fc) + " lpm · QTc " + Math.round(x.qtc) + " · " : "") +
          (x.prematuros != null ? x.prematuros + (x.prematuros === 1 ? " adelantado" : " adelantados") : "") +
          (x.nota ? '<br><small>' + U.esc(x.nota) + "</small>" : x.motivo ? '<br><small>Propuesto por la revisión: ' + U.esc(x.motivo) + "</small>" : "") + "</li>";
      }).join("") + "</ul>" +
        '<button type="button" class="btn principal ecg-btn" data-cardio-imprimir="1">Imprimir o guardar en PDF para la consulta</button>';
    } else {
      h += '<p class="nota-peque">Todavía no hay ninguno marcado.</p>';
    }
    /* los últimos ECG, para abrir cualquiera en papel y marcarlo */
    /* aquí sí desde el 6-oct (el protocolo actual): se pueden marcar aunque no entren en la serie */
    var rec = ((SensorLogger.datos && SensorLogger.datos.registros) || []).filter(function (x) {
        return x.ecg_v && x.f >= "2026-10-06" && (x.dur_s || 0) >= 60; }).map(filaEcgPropio)
      .concat(registrosEcg().filter(function (x) { return x.f >= "2026-10-06"; }).map(filaEcgApp))
      .sort(function (a, b) { return (a.f + a.h) < (b.f + b.h) ? 1 : -1; }).slice(0, 10);
    if (rec.length) {
      h += '<h3 class="evo-sub">Últimos ECG · tócalo para verlo en papel</h3><ul class="cardio-lista">' + rec.map(function (x) {
        return '<li><button type="button" class="enlace" data-ecg-papel-id="' + U.esc(x.id) + '">' + (enCardio(x.id) ? "★ " : "") +
          U.esc(U.etiquetaFecha(x.f)) + " " + U.esc(x.h) + "</button> · " + (x.fuente === "app" ? "ECG Analysis · " : "") + (x.orto ? "ortostática · " : "") +
          (x.fc ? Math.round(x.fc) + " lpm · QTc " + Math.round(x.qtc) + " · " : "") + x.prematuros +
          (x.prematuros === 1 ? " adelantado" : " adelantados") + (x.revisar ? " · con ruido" : "") + "</li>";
      }).join("") + "</ul>";
    }
    return h;
  }
  function papelCardioPortada(l) {
    var nombre = (A.estado.perfil && A.estado.perfil.nombre) || (P.atleta && P.atleta.nombre) || "Carlos Hernanz";
    return '<p class="ecg-cab"><b>ECG marcados para la consulta de cardiología</b><br>' + U.esc(nombre) +
      " · banda de pecho Polar H10, una derivación · " + l.length + (l.length === 1 ? " registro" : " registros") + "</p>" +
      '<table class="ten-res cardio-tab"><thead><tr><th>Fecha y hora</th><th>Postura</th><th>Pulso</th><th>QRS</th><th>QTc</th>' +
      "<th>Latidos adelantados</th><th>Nota</th></tr></thead><tbody>" +
      l.map(function (x) {
        return "<tr><td>" + tenFecha(x.f) + " " + U.esc(x.h || "") + (x.fuente === "app" ? "<br><small>ECG Analysis</small>" : "") +
          "</td><td>" + (x.orto ? "tumbado → de pie" : "sentado") + "</td>" +
          "<td>" + (x.fc ? Math.round(x.fc) : "—") + "</td><td>" + (x.qrs ? Math.round(x.qrs) : "—") + "</td><td>" + (x.qtc ? Math.round(x.qtc) : "—") + "</td>" +
          "<td>" + (x.prematuros != null ? x.prematuros : "—") + (x.horas && x.horas.length ? " (" + U.esc(x.horas.join(", ")) + ")" : "") +
          (x.forma ? " · " + x.forma + " de forma distinta" : "") + "</td><td>" + U.esc(x.nota || x.motivo || "") + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  function imprimirCardio() {
    var l = listaCardio();
    if (!l.length) { U.toast("La lista para cardiología está vacía"); return; }
    var pend = l.length, datos = {};
    U.toast("Preparando " + l.length + (l.length === 1 ? " ECG…" : " ECG…"));
    l.forEach(function (x) {
      trazoDe(x.id, function (o) {
        datos[x.id] = o.datos; pend--;
        if (pend) return;
        var hueco = document.getElementById("ecg-imprimir");
        if (!hueco) { hueco = document.createElement("div"); hueco.id = "ecg-imprimir"; document.body.appendChild(hueco); }
        /* en la hoja, las cifras de cada fila son las de su papel (análisis propio) */
        l.forEach(function (y) {
          var t = datos[y.id];
          if (!t) return;
          y.fc = t.fc; y.qrs = t.qrs; y.qtc = t.qtc; y.prematuros = t.prematuros;
          y.horas = t.horas_prematuros || []; y.forma = t.forma_distinta || 0;
        });
        hueco.innerHTML = papelCardioPortada(l) + l.map(function (y) {
          return datos[y.id] ? '<div style="page-break-before:always"></div>' + papelEcgEntero(datos[y.id]) +
            (y.nota ? '<p class="ecg-pie"><b>Nota:</b> ' + U.esc(y.nota) + "</p>" : "") : "";
        }).join("");
        document.body.classList.add("imprime-ecg");
        var fuera = function () { document.body.classList.remove("imprime-ecg"); window.removeEventListener("afterprint", fuera); };
        window.addEventListener("afterprint", fuera);
        setTimeout(function () { window.print(); }, 50);
      });
    });
  }

  /* Imprimir SOLO el papel: se copia a un hueco fuera de la app y la hoja de
     estilos de impresión esconde todo lo demás. Al volver se deshace. */
  function imprimirEcg() {
    var d = ecgAbierto || EcgUltimo.datos;
    if (!d) return;
    var hueco = document.getElementById("ecg-imprimir");
    if (!hueco) { hueco = document.createElement("div"); hueco.id = "ecg-imprimir"; document.body.appendChild(hueco); }
    hueco.innerHTML = papelEcgEntero(d);
    document.body.classList.add("imprime-ecg");
    var fuera = function () {
      document.body.classList.remove("imprime-ecg");
      window.removeEventListener("afterprint", fuera);
    };
    /* Se deshace al terminar de imprimir, o al cerrar la ventana del papel.
       Nada de temporizador: en el móvil la vista previa tarda lo que tarda, y
       quitarlo antes de tiempo imprimía la app entera en vez del electro. */
    window.addEventListener("afterprint", fuera);
    setTimeout(function () { window.print(); }, 50);
  }

  /* ==================== LA TENSIÓN EN PAPEL (v295) ====================
     30-sep-2026. Carlos: «del mismo tipo que el electro, una tabla con las
     medidas de cada día de mañana y tarde y lo que se pueda ofrecer si lo pide
     un médico: un gráfico para ver cómo sube, horas de toma…». Lo que mira un
     médico con una AMPA: medias de mañana y de tarde, cuántas pasan de 135/85,
     extremos, a qué hora se tomó cada una y qué medicación había. */
  var tenPapelDias = 30;

  function tenFecha(iso) {
    var f = U.desdeISO(iso);
    return ("0" + f.getDate()).slice(-2) + "/" + ("0" + (f.getMonth() + 1)).slice(-2) + "/" + f.getFullYear();
  }
  function tenMedia(l) {
    if (!l.length) return null;
    var s = 0, d = 0, p = 0, np = 0;
    l.forEach(function (x) { s += x.sis; d += x.dia; if (x.pul) { p += x.pul; np++; } });
    return { sis: Math.round(s / l.length), dia: Math.round(d / l.length), pul: np ? Math.round(p / np) : null, n: l.length };
  }
  function tenTxt(m) { return m ? m.sis + "/" + m.dia : "—"; }
  function esTarde(x) { return !!(x.h && x.h >= "12:00"); }

  /* puntos de cada toma sobre los días del periodo */
  function tenSvgDias(tomas, desde, hasta) {
    var W = 300, H = 120, L = 26, R = 6, T = 6, B = 16, lo = 50, hi = 170;
    var d0 = U.desdeISO(desde).getTime(), d1 = U.desdeISO(hasta).getTime() + 864e5, sp = Math.max(1, d1 - d0);
    var X = function (x) {
      var hh = x.h ? (parseInt(x.h.slice(0, 2), 10) + parseInt(x.h.slice(3, 5), 10) / 60) : 8;
      return L + ((U.desdeISO(x.f).getTime() + hh * 36e5 - d0) / sp) * (W - L - R);
    };
    var Y = function (v) { return T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - T - B); };
    var g = "";
    [60, 80, 100, 120, 140, 160].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e6e9ee" stroke-width=".4"/>' +
        '<text x="' + (L - 2) + '" y="' + (Y(v) + 1.5) + '" font-size="5" text-anchor="end" fill="#667">' + v + "</text>";
    });
    [135, 85].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#d9a441" stroke-width=".6" stroke-dasharray="3 2"/>';
    });
    g += '<text x="' + L + '" y="' + (H - 4) + '" font-size="5" fill="#667">' + tenFecha(desde) + "</text>" +
      '<text x="' + (W - R) + '" y="' + (H - 4) + '" font-size="5" text-anchor="end" fill="#667">' + tenFecha(hasta) + "</text>";
    tomas.forEach(function (x) {
      var cx = X(x).toFixed(1), t = esTarde(x);
      g += '<line x1="' + cx + '" x2="' + cx + '" y1="' + Y(x.sis) + '" y2="' + Y(x.dia) + '" stroke="' + (t ? "#e8c9a0" : "#cdd6e2") + '" stroke-width=".5"/>' +
        '<circle cx="' + cx + '" cy="' + Y(x.sis).toFixed(1) + '" r="1.5" fill="' + (t ? "#d98b2b" : "#b3402f") + '"/>' +
        '<circle cx="' + cx + '" cy="' + Y(x.dia).toFixed(1) + '" r="1.5" fill="' + (t ? "#7b5ea7" : "#2f5c8a") + '"/>';
      /* AVISO DEL APARATO  ·  5-oct-2026. Un anillo alrededor de la alta: rojo
         si el Omron dijo posible fibrilación, ámbar si dijo latido irregular.
         No cambia el dato, lo señala — son las tomas que hay que contarle a
         cardiología con su fecha y su hora. */
      if (x.fib || x.arr) g += '<circle cx="' + cx + '" cy="' + Y(x.sis).toFixed(1) +
        '" r="3.2" fill="none" stroke="' + (x.fib ? "#b3402f" : "#d9a441") + '" stroke-width=".9"/>';
    });
    return '<svg class="ten-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Tomas de tensión por día">' + g + "</svg>";
  }

  /* las mismas tomas colocadas por la hora del día: se ve si sube por la tarde */
  function tenSvgHoras(tomas) {
    var W = 300, H = 110, L = 26, R = 6, T = 6, B = 16, lo = 50, hi = 170, h0 = 5, h1 = 24;
    var X = function (hh) { return L + ((hh - h0) / (h1 - h0)) * (W - L - R); };
    var Y = function (v) { return T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - T - B); };
    var g = "";
    [60, 80, 100, 120, 140, 160].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e6e9ee" stroke-width=".4"/>' +
        '<text x="' + (L - 2) + '" y="' + (Y(v) + 1.5) + '" font-size="5" text-anchor="end" fill="#667">' + v + "</text>";
    });
    [135, 85].forEach(function (v) {
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#d9a441" stroke-width=".6" stroke-dasharray="3 2"/>';
    });
    for (var hh = 6; hh <= 24; hh += 3)
      g += '<text x="' + X(hh) + '" y="' + (H - 4) + '" font-size="5" text-anchor="middle" fill="#667">' + hh + " h</text>";
    tomas.forEach(function (x) {
      if (!x.h) return;
      var v = parseInt(x.h.slice(0, 2), 10) + parseInt(x.h.slice(3, 5), 10) / 60;
      if (v < h0) v = h0;
      var cx = X(v).toFixed(1), t = esTarde(x);
      g += '<circle cx="' + cx + '" cy="' + Y(x.sis).toFixed(1) + '" r="1.5" fill="' + (t ? "#d98b2b" : "#b3402f") + '" fill-opacity=".8"/>' +
        '<circle cx="' + cx + '" cy="' + Y(x.dia).toFixed(1) + '" r="1.5" fill="' + (t ? "#7b5ea7" : "#2f5c8a") + '" fill-opacity=".8"/>';
    });
    return '<svg class="ten-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Tomas de tensión por hora del día">' + g + "</svg>";
  }

  function papelTension(dias) {
    var hasta = U.hoyISO(), desde = U.sumarDias(hasta, -(dias - 1));
    var tomas = tomasTension(desde, hasta);
    var nombre = (A.estado.perfil && A.estado.perfil.nombre) || (P.atleta && P.atleta.nombre) || "Carlos Hernanz";
    var h = '<p class="ecg-cab"><b>Automedida de la presión arterial en domicilio (AMPA)</b><br>' +
      U.esc(nombre) + " · del " + tenFecha(desde) + " al " + tenFecha(hasta) + " (" + dias + " días)<br>" +
      "Tensiómetro de brazo OMRON X7 Smart AFib (HEM-7380T1), validado clínicamente, con detección de fibrilación auricular.</p>";
    if (!tomas.length) return h + '<p class="nota-peque">No hay tomas en este periodo.</p>';

    var man = tomas.filter(function (x) { return !esTarde(x); }), tar = tomas.filter(esTarde);
    var todas = tenMedia(tomas), mM = tenMedia(man), mT = tenMedia(tar);
    var altas = tomas.filter(function (x) { return x.sis >= 135 || x.dia >= 85; }).length;
    var maxS = tomas.reduce(function (a, x) { return !a || x.sis > a.sis ? x : a; }, null);
    var minS = tomas.reduce(function (a, x) { return !a || x.sis < a.sis ? x : a; }, null);
    var arr = tomas.filter(function (x) { return x.arr; }).length;
    var fib = tomas.filter(function (x) { return x.fib; }).length;
    /* El médico no necesita un número: necesita CUÁNDO. Son como mucho unas
       pocas tomas, así que caben con su día y su hora. (5-oct-2026.) */
    var horasAviso = function (l, cual) {
      var v = l.filter(function (x) { return x[cual]; }).slice(0, 12);
      return v.map(function (x) { return tenFecha(x.f) + (x.h ? " " + x.h : ""); }).join(", ") +
             (l.filter(function (x) { return x[cual]; }).length > 12 ? "…" : "");
    };
    var porDia = {};
    tomas.forEach(function (x) { (porDia[x.f] = porDia[x.f] || []).push(x); });
    var diasCon = Object.keys(porDia).sort();
    var tomasHora = tomas.filter(function (x) { return x.h; }).map(function (x) { return x.h; }).sort();

    h += '<table class="ten-res"><tbody>' +
      "<tr><td>Media de todas las tomas</td><td><b>" + tenTxt(todas) + "</b> mmHg" +
        (todas.pul ? " · pulso " + todas.pul : "") + " · " + todas.n + " tomas en " + diasCon.length + " días</td></tr>" +
      "<tr><td>Mañana (antes de las 12:00)</td><td><b>" + tenTxt(mM) + "</b>" + (mM ? " · " + mM.n + (mM.n === 1 ? " toma" : " tomas") : "") + "</td></tr>" +
      "<tr><td>Tarde (desde las 12:00)</td><td><b>" + tenTxt(mT) + "</b>" + (mT ? " · " + mT.n + (mT.n === 1 ? " toma" : " tomas") : " · sin tomas de tarde") + "</td></tr>" +
      "<tr><td>Tomas ≥ 135/85</td><td><b>" + altas + "</b> de " + tomas.length + " (" + Math.round(100 * altas / tomas.length) + " %)</td></tr>" +
      "<tr><td>Máxima / mínima (alta)</td><td>" + maxS.sis + "/" + maxS.dia + " el " + tenFecha(maxS.f) + (maxS.h ? " a las " + maxS.h : "") +
        " · " + minS.sis + "/" + minS.dia + " el " + tenFecha(minS.f) + (minS.h ? " a las " + minS.h : "") + "</td></tr>" +
      (tomasHora.length ? "<tr><td>Horas de toma</td><td>de " + tomasHora[0] + " a " + tomasHora[tomasHora.length - 1] + "</td></tr>" : "") +
      "<tr><td>Aviso de POSIBLE FIBRILACIÓN AURICULAR del aparato</td><td><b>" + fib + "</b> " +
        (fib === 1 ? "toma" : "tomas") + (fib ? " · " + horasAviso(tomas, "fib") : "") + "</td></tr>" +
      "<tr><td>Aviso de latido irregular del aparato</td><td><b>" + arr + "</b> " +
        (arr === 1 ? "toma" : "tomas") + (arr ? " · " + horasAviso(tomas, "arr") : "") + "</td></tr>" +
      "</tbody></table>";

    h += '<h3 class="ten-h">Cada toma, por días</h3>' + tenSvgDias(tomas, desde, hasta) +
      '<h3 class="ten-h">Las mismas tomas, por hora del día</h3>' + tenSvgHoras(tomas) +
      '<p class="ten-ley"><i style="background:#b3402f"></i>alta mañana <i style="background:#2f5c8a"></i>baja mañana ' +
      '<i style="background:#d98b2b"></i>alta tarde <i style="background:#7b5ea7"></i>baja tarde ' +
      '<i class="gu"></i>135/85, umbral en domicilio' +
      ' · <b style="color:#b3402f">○</b> aviso de posible FA del aparato' +
      ' · <b style="color:#d9a441">○</b> aviso de latido irregular</p>';

    /* la tabla: una fila por día, de lo más reciente a lo más antiguo */
    var fila = function (l) {
      if (!l.length) return "<td>—</td>";
      var m = tenMedia(l);
      return "<td>" + l.map(function (x) {
        return (x.h || "s/h") + " " + x.sis + "/" + x.dia + (x.pul ? " (" + x.pul + ")" : "") +
          (x.fib ? ' <b title="posible fibrilación auricular" style="color:#b3402f">FA</b>' : "") +
          (x.arr ? ' <b title="latido irregular" style="color:#b58224">⚠</b>' : "");
      }).join("<br>") + (l.length > 1 ? '<br><b>media ' + m.sis + "/" + m.dia + "</b>" : "") + "</td>";
    };
    h += '<h3 class="ten-h">Registro diario</h3><table class="ten-tab"><thead><tr>' +
      "<th>Día</th><th>Mañana · hora alta/baja (pulso)</th><th>Tarde · hora alta/baja (pulso)</th><th>Media del día</th></tr></thead><tbody>";
    diasCon.slice().reverse().forEach(function (f) {
      var l = porDia[f], md = tenMedia(l);
      h += "<tr><td>" + tenFecha(f) + "</td>" + fila(l.filter(function (x) { return !esTarde(x); })) +
        fila(l.filter(esTarde)) + "<td><b>" + tenTxt(md) + "</b></td></tr>";
    });
    h += "</tbody></table>";

    /* medicación en el periodo: la prednisona, por ejemplo, sube la tensión */
    var hm = hmDatos(), trat = (hm && hm.tratamientos) || P.tratamientos || [];
    var enPeriodo = trat.filter(function (t) { return (!t.hasta || t.hasta >= desde) && (!t.desde || t.desde <= hasta); });
    if (enPeriodo.length) {
      h += '<h3 class="ten-h">Medicación durante el periodo</h3><ul class="ten-med">' +
        enPeriodo.map(function (t) {
          return "<li>" + U.esc(t.nombre) + (t.dosis ? ", " + U.esc(t.dosis) : "") +
            (t.desde ? " · del " + tenFecha(t.desde) : "") + (t.hasta ? " al " + tenFecha(t.hasta) : "") + "</li>";
        }).join("") + "</ul>";
    }
    return h + '<p class="ecg-pie">Tomas enviadas por el propio tensiómetro (con su hora) y, si las hay, anotadas a mano ' +
      "(«s/h»: sin hora). Umbral de hipertensión en domicilio: 135/85 mmHg (guías europeas). ⚠: el aparato marcó " +
      "posible fibrilación auricular o latido irregular en esa toma. Datos sin revisar por un profesional.</p>";
  }

  /* ==================== EL RESUMEN PARA LA CITA (10-oct-2026) ====================
     Carlos lo aceptó de la auditoría: «resumen médico antes de cada cita».
     Una hoja para llevar: los últimos 30 días de tensión (la misma hoja de
     siempre, `papelTension`), los ECG, el peso y la cintura, y cuánto se ha
     cumplido cada medicina. Arriba, la cita y lo que tiene apuntado para
     preguntar. Se imprime o se guarda en PDF por el mismo camino que la
     tensión. Sólo enseña lo medido; no interpreta nada. */
  var citaResumen = null;
  function citaPorClave(k) {
    var d = hmDatos();
    return ((d && d.citas) || []).filter(function (c) { return citaClave(c) === k; })[0] || null;
  }
  function papelCita(c) {
    var dias = 30, hasta = U.hoyISO(), desde = U.sumarDias(hasta, -(dias - 1));
    var h = '<p class="ecg-cab"><b>Resumen para la cita' + (c ? ": " + U.esc(c.que || "") : "") + "</b><br>" +
      (c ? U.esc(citaCuando(c) + (c.donde ? " · " + c.donde : "")) + "<br>" : "") +
      "Datos del " + tenFecha(desde) + " al " + tenFecha(hasta) + " (" + dias + " días). Medido en casa; sin revisar por un profesional.</p>";
    if (c && (c.pendiente || []).length) {
      h += '<h3 class="ten-h">Para preguntar</h3><ul class="ten-med">' +
        c.pendiente.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul>";
    }

    /* medicación: tomas marcadas sobre tomas previstas, por medicina */
    var tt = ent().tomas || {}, porMed = {};
    for (var f = desde; f <= hasta; f = U.sumarDias(f, 1)) {
      hmTomasDe(f).forEach(function (x) {
        var k = x.t.id, m = porMed[k] || (porMed[k] = { n: x.t.nombre, dosis: x.t.dosis || "", tot: 0, hech: 0 });
        if (f === hasta && !(tt[f] && tt[f][x.id])) return;      // lo de hoy, sólo si ya está marcado
        m.tot++;
        if (tt[f] && tt[f][x.id]) m.hech++;
      });
    }
    var meds = Object.keys(porMed).map(function (k) { return porMed[k]; });
    if (meds.length) {
      h += '<h3 class="ten-h">Medicación: tomas marcadas como hechas</h3><table class="ten-res"><tbody>' +
        meds.map(function (m) {
          return "<tr><td>" + U.esc(m.n) + (m.dosis ? " · " + U.esc(m.dosis) : "") + "</td><td><b>" + m.hech + " de " + m.tot + "</b>" +
            (m.tot ? " (" + Math.round(100 * m.hech / m.tot) + " %)" : "") + "</td></tr>";
        }).join("") + "</tbody></table>" +
        '<p class="ecg-pie">Una toma sin marcar puede ser un olvido de marcarla, no de tomarla.</p>';
    }

    /* peso y cintura */
    var pesos = [];
    for (var fp = desde; fp <= hasta; fp = U.sumarDias(fp, 1)) {
      var kg = valorDia("peso", fp);
      if (typeof kg !== "number") {
        ((A.estado && A.estado.pesos) || []).forEach(function (p) { if (p.f === fp && typeof p.kg === "number") kg = p.kg; });
      }
      if (typeof kg === "number") pesos.push({ f: fp, v: kg });
    }
    var cint = [];
    Object.keys(ent().medidas || {}).sort().forEach(function (fc) {
      if (fc < desde || fc > hasta) return;
      var v = parseFloat(medida(fc, "cintura"));
      if (!isNaN(v)) cint.push({ f: fc, v: v });
    });
    if (pesos.length || cint.length) {
      h += '<h3 class="ten-h">Peso y cintura</h3><table class="ten-res"><tbody>';
      if (pesos.length) {
        var p0 = pesos[0], p1 = pesos[pesos.length - 1];
        h += "<tr><td>Peso</td><td><b>" + num(p1.v) + " kg</b> el " + tenFecha(p1.f) +
          (pesos.length > 1 ? " · " + num(p0.v) + " kg el " + tenFecha(p0.f) + " (" + signo(p1.v - p0.v) + " kg) · " + pesos.length + " pesadas" : "") + "</td></tr>";
      }
      if (cint.length) {
        var c0 = cint[0], c1 = cint[cint.length - 1];
        h += "<tr><td>Cintura</td><td><b>" + num(c1.v) + " cm</b> el " + tenFecha(c1.f) +
          (cint.length > 1 ? " · " + num(c0.v) + " cm el " + tenFecha(c0.f) + " (" + signo(c1.v - c0.v) + " cm)" : "") + "</td></tr>";
      }
      h += "</tbody></table>";
    }

    /* ECG — v527: desde el 11-oct, el del Sensor Logger sentado (análisis propio), en
       su propia tabla: no se mezcla con lo de ECG Analysis */
    var props = registrosEcgPropio(false).filter(function (x) { return x.f >= desde && x.f <= hasta; });
    if (props.length) {
      var lp = props.filter(function (x) { return !x.revisar; });
      var medP = function (campo) {
        var l = lp.map(function (x) { return parseFloat(x[campo]); }).filter(function (v) { return !isNaN(v); });
        return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null;
      };
      var conP = lp.filter(function (x) { return x.prematuros > 0; });
      h += '<h3 class="ten-h">ECG de una derivación, sentado (banda de pecho con Polar Sensor Logger, desde el 11-oct)</h3><table class="ten-res"><tbody>' +
        "<tr><td>Registros</td><td><b>" + props.length + "</b>" + (props.length > lp.length ? " · " + (props.length - lp.length) + " con ruido, fuera de las medias" : "") + "</td></tr>" +
        (medP("fc") !== null ? "<tr><td>Frecuencia media</td><td><b>" + num(medP("fc"), 0) + "</b> lpm</td></tr>" : "") +
        (medP("qrs") !== null ? "<tr><td>QRS medio</td><td>" + num(medP("qrs"), 0) + " ms</td></tr>" : "") +
        (medP("qtc") !== null ? "<tr><td>QTc medio (Bazett)</td><td>" + num(medP("qtc"), 0) + " ms</td></tr>" : "") +
        "<tr><td>Con latidos adelantados</td><td><b>" + conP.length + "</b> de " + lp.length +
          (conP.length ? " · " + conP.slice(0, 10).map(function (x) { return tenFecha(x.f) + " (" + x.prematuros + ")"; }).join(", ") : "") + "</td></tr>" +
        "</tbody></table>";
    }
    var marc = listaCardio();
    if (marc.length) {
      h += '<h3 class="ten-h">ECG marcados para cardiología</h3>' + papelCardioPortada(marc).replace(/^<p class="ecg-cab">[\s\S]*?<\/p>/, "") +
        '<p class="ecg-pie">Las tiras de cada uno, en papel de electro, se imprimen aparte desde «Para cardiología».</p>';
    }
    var ecgs = registrosEcg().filter(function (x) { return x.f >= desde && x.f <= hasta && x.f < ECG_PROPIO_DESDE; })
      .sort(function (a, b) { return (a.f + (a.h || "")) < (b.f + (b.h || "")) ? 1 : -1; });
    if (ecgs.length) {
      var limpios = ecgs.filter(function (x) { return !x.revisar; });
      var media = function (campo) {
        var l = limpios.map(function (x) { return parseFloat(x[campo]); }).filter(function (v) { return !isNaN(v); });
        return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null;
      };
      var ect = limpios.filter(function (x) { return parseFloat(x.ectopicos) > 0; });
      h += '<h3 class="ten-h">ECG de una derivación (banda de pecho, en reposo)</h3><table class="ten-res"><tbody>' +
        "<tr><td>Registros</td><td><b>" + ecgs.length + "</b>" + (ecgs.length > limpios.length ? " · " + (ecgs.length - limpios.length) + " con ruido de contacto, fuera de las medias" : "") + "</td></tr>" +
        (media("fc") !== null ? "<tr><td>Frecuencia media</td><td><b>" + num(media("fc"), 0) + "</b> lpm</td></tr>" : "") +
        (media("qrs") !== null ? "<tr><td>QRS medio</td><td>" + num(media("qrs"), 0) + " ms</td></tr>" : "") +
        (media("qtc") !== null ? "<tr><td>QTc medio</td><td>" + num(media("qtc"), 0) + " ms</td></tr>" : "") +
        (media("rmssd") !== null ? "<tr><td>RMSSD medio</td><td>" + num(media("rmssd"), 0) + " ms</td></tr>" : "") +
        "<tr><td>Con latidos ectópicos</td><td><b>" + ect.length + "</b> de " + limpios.length +
          (ect.length ? " · " + ect.slice(0, 10).map(function (x) { return tenFecha(x.f) + " (" + x.ectopicos + ")"; }).join(", ") : "") + "</td></tr>" +
        "</tbody></table>";
    }

    /* y la tensión, la misma hoja de siempre */
    h += '<div style="page-break-before:always"></div>' + papelTension(dias);
    return h;
  }
  function abrirResumenCita(k) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    citaResumen = k || null;
    var c = k ? citaPorClave(k) : null;
    caja.innerHTML = '<header><h2>Resumen para la cita</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      papelCita(c) +
      '<button class="btn principal ecg-btn" type="button" data-cita-imprimir="1">Guardar en PDF o imprimir</button>' +
      '<p class="nota-peque" style="margin:6px 0 0">En el móvil, en la ventana de imprimir elige «Guardar como PDF».</p>';
    modal.classList.add("abierta");
  }
  function imprimirResumenCita() {
    var hueco = document.getElementById("ten-imprimir");
    if (!hueco) { hueco = document.createElement("div"); hueco.id = "ten-imprimir"; document.body.appendChild(hueco); }
    hueco.innerHTML = papelCita(citaResumen ? citaPorClave(citaResumen) : null);
    document.body.classList.add("imprime-ten");
    var fuera = function () {
      document.body.classList.remove("imprime-ten");
      window.removeEventListener("afterprint", fuera);
    };
    window.addEventListener("afterprint", fuera);
    setTimeout(function () { window.print(); }, 50);
  }

  function abrirTensionPapel() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    caja.innerHTML = '<header><h2>Tensión para el médico</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<div class="ten-per">' + [7, 30, 90].map(function (n) {
        return '<button type="button" class="btn' + (n === tenPapelDias ? " principal" : "") + '" data-ten-dias="' + n + '">' + n + " días</button>";
      }).join("") + "</div>" +
      papelTension(tenPapelDias) +
      '<button class="btn principal ecg-btn" type="button" data-ten-imprimir="1">Guardar en PDF o imprimir</button>' +
      '<p class="nota-peque" style="margin:6px 0 0">En el móvil, en la ventana de imprimir elige «Guardar como PDF». Sale en A4 vertical.</p>';
    modal.classList.add("abierta");
  }

  function imprimirTension() {
    var hueco = document.getElementById("ten-imprimir");
    if (!hueco) { hueco = document.createElement("div"); hueco.id = "ten-imprimir"; document.body.appendChild(hueco); }
    hueco.innerHTML = papelTension(tenPapelDias);
    document.body.classList.add("imprime-ten");
    var fuera = function () {
      document.body.classList.remove("imprime-ten");
      window.removeEventListener("afterprint", fuera);
    };
    window.addEventListener("afterprint", fuera);
    setTimeout(function () { window.print(); }, 50);
  }

  /* El ECG de ese día: el último sin ruido; si todos tienen ruido, el último. */
  function ecgDelDia(iso) {
    if (iso >= ECG_PROPIO_DESDE) return ecgPropioDelDia(iso, true);   // v526: el Sensor Logger
    var mejor = null;
    registrosEcg().forEach(function (x) {
      if (x.f !== iso) return;
      if (!mejor || (mejor.revisar && !x.revisar) || (!!mejor.revisar === !!x.revisar && x.h > mejor.h)) mejor = x;
    });
    return mejor;
  }

  /* El último ECG sin ruido hasta esa fecha. v526: el del Sensor Logger sentado;
     antes de ECG_PROPIO_DESDE, el de ECG Analysis (las dos fuentes no se mezclan). */
  function ultimoEcg(iso) {
    var u = null;
    (iso >= ECG_PROPIO_DESDE ? registrosEcgPropio(false) : registrosEcg()).forEach(function (x) {
      if (x.revisar || x.f > iso) return;
      if (!u || x.f + x.h > u.f + u.h) u = x;
    });
    return u;
  }

  /* Serie de un campo del ECG propio (Sensor Logger sentado), una por día: la
     primera de la mañana sin ruido. Empieza en ECG_PROPIO_DESDE. */
  function serieEcg(campo, v) {
    var porDia = {};
    registrosEcgPropio(false).forEach(function (x) {
      if (x.revisar || x.f < v.desde || x.f > v.hasta) return;
      var n = parseFloat(x[campo]);
      if (isNaN(n)) return;
      if (!porDia[x.f] || x.h < porDia[x.f].h) porDia[x.f] = { h: x.h, v: n };
    });
    return Object.keys(porDia).sort().map(function (f) { return { f: f, v: porDia[f].v }; });
  }
  /* La de ECG Analysis, solo hasta el día antes de ECG_PROPIO_DESDE: se pinta
     aparte, en gris, para no mezclar cifras de dos medidores. */
  function serieEcgApp(campo, v) {
    var porDia = {}, hasta = v.hasta < ECG_PROPIO_DESDE ? v.hasta : U.sumarDias(ECG_PROPIO_DESDE, -1);
    registrosEcg().forEach(function (x) {
      if (x.revisar || x.f < v.desde || x.f > hasta) return;
      var n = parseFloat(x[campo]);
      if (isNaN(n)) return;
      if (!porDia[x.f] || x.h > porDia[x.f].h) porDia[x.f] = { h: x.h, v: n };
    });
    return Object.keys(porDia).sort().map(function (f) { return { f: f, v: porDia[f].v }; });
  }

  var Fuerza = {
    /* v2 y no v1 a propósito: la app ya se guardó el fichero que escribió el
       FIT, con los nombres adivinados y fecha de hoy, así que con la misma
       clave no lo volvería a pedir hasta pasadas 24 h. Cambiar el nombre de la
       caja obliga a traer el bueno la primera vez que se abre. */
    CLAVE: "khb-fuerza-v2",
    RUTA: "datos/fuerza.json",
    FRESCO_H: 24,
    datos: null,
    /* la misma vuelta al repositorio trae dos cosas: los nombres y la lista de
       qué sesiones de rodillo fueron Zwift, para el icono de la ficha */
    zwift: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.zwift = j.zwift || null;
        this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando" || this.estado === "no-hay") {
        if (alTerminar) alTerminar(); return;
      }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }   // fresco: no se pide
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA + "?ref=" + encodeURIComponent(c.rama || "main");
      fetch(url, { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          self.datos = JSON.parse(Salud.deB64(j.content));
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ sha: Firmas.de(self.RUTA), datos: self.datos, traidoEl: self.traidoEl }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* Que no exista todavía es normal: se marca y no se vuelve a pedir. */
        .catch(function () { self.estado = "no-hay"; if (alTerminar) alTerminar(); });
    }
  };

  /* ==================== EL NOMBRE BUENO ====================
     Intervals es el PUENTE por donde entra lo que graba el reloj; el nombre lo
     ponemos nosotros. El reloj llama «Benasque Navegar» a lo que es el Forau
     d'Aigualluts, y eso no se arregla en intervals: se arregla aquí, en la
     propia ficha, y se guarda en `datos/nombres.json`.
     Ese fichero manda sobre el nombre del reloj en los tres sitios donde hace
     falta: esta app, el workflow (que lo aplica en cada pasada, así intervals
     no lo vuelve a pisar) y el maestro, que cubre los años de antes de 2021.
     De ahí saldrá también para App Mapas, el Excel y el catálogo de Mis Rutas:
     un nombre, un solo sitio. */
  /* ==================== CASOS ====================

     La cuarta pata. Aquí NO se calcula nada: los informes están escritos en
     PDF y esto es el mueble donde viven. Dos ficheros, los dos en el
     repositorio PRIVADO y por el mismo motivo —hablan de su covid, su gripe A
     y su oído, y eso no entra en un repositorio público—:

       `datos/casos.json`  el catálogo: una ficha por documento.
       `documentos/*.pdf`  los folios, que se bajan con su clave al pulsar.

     Los PDF no se guardan en la caché del navegador a propósito: son 4 MB y
     se abren de uno en uno. Lo que sí se guarda es el que ya se abrió en esta
     sesión, para que volver a él sea instantáneo. */
  /* Botón «Enviar» de un PDF del repo privado (v448): lo comparte con el PDF
     adjunto (en el móvil y en Windows sale la lista: Gmail, Outlook…). */
  function botonEnviar(fichero, titulo) {
    return '<button type="button" class="caso-enviar" data-caso-enviar="' + U.esc(fichero) +
      '" data-titulo="' + U.esc(titulo || "") + '" title="Enviarlo por correo">\u2709 Enviar</button>';
  }

  var Casos = {
    CLAVE: "khb-casos-v1",
    RUTA: "datos/casos.json",
    CARPETA: "documentos/",
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",
    abiertos: {},          // fichero -> URL de blob, sólo mientras dure la pestaña
    blobs: {},             // fichero -> el PDF ya traído, para enviarlo sin volver a pedirlo

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    url: function (ruta) {
      var c = Salud.cfg();
      return "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + ruta;
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      fetch(this.url(this.RUTA) + "?ref=" + encodeURIComponent(c.rama || "main"),
            { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          self.datos = JSON.parse(Salud.deB64(j.content));
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE, JSON.stringify(
              { sha: Firmas.de(self.RUTA), traidoEl: self.traidoEl, datos: self.datos }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* Que todavía no esté subido es lo normal el primer día: se dice, y
           no se vuelve a pedir hasta que se recargue la pestaña. */
        .catch(function () { self.estado = "no-hay"; if (alTerminar) alTerminar(); });
    },

    lista: function () {
      return (this.datos && this.datos.documentos) || [];
    },

    /* ABRIR UN FOLIO.

       La pestaña del navegador se abre AQUÍ, en el mismo instante del clic, y
       todavía vacía: si se esperase a tener el PDF, el navegador tomaría la
       apertura por espontánea y la bloquearía. Mientras llega, esa pestaña
       enseña una línea. Si aun así viene bloqueada, el folio se descarga, que
       es la otra forma de tenerlo. */
    abrir: function (fichero, listo) {
      var self = this, c = Salud.cfg();
      listo = listo || function () {};
      if (!Salud.configurado()) { listo(false, "falta la configuración"); return; }

      var ventana = null;
      try {
        ventana = window.open("", "_blank");
        if (ventana && ventana.document) {
          ventana.document.write('<!doctype html><meta charset="utf-8">' +
            "<title>" + String(fichero).replace(/[<>]/g, "") + "</title>" +
            '<body style="font:16px system-ui;padding:24px;color:#33414f">Trayendo el folio…');
          ventana.document.close();
        }
      } catch (e) { ventana = null; }

      function enseña(u) {
        if (ventana) { try { ventana.location.href = u; listo(true); return; } catch (e) {} }
        var a = document.createElement("a");
        a.href = u; a.download = fichero;
        document.body.appendChild(a); a.click(); a.remove();
        listo(true, "descargado");
      }

      if (this.abiertos[fichero]) { enseña(this.abiertos[fichero]); return; }

      /* `application/vnd.github.raw` devuelve el fichero tal cual. El otro
         formato lo trae en base64 y se planta en 1 MB — el informe maestro
         pesa 1,7 MB y no cabría. */
      fetch(this.url(this.CARPETA + encodeURIComponent(fichero)) +
              "?ref=" + encodeURIComponent(c.rama || "main"),
            { headers: { "Authorization": "Bearer " + c.token,
                         "Accept": "application/vnd.github.raw" } })
        .then(function (r) {
          if (r.status === 404) throw new Error("ese folio todavía no está subido al repositorio");
          if (!r.ok) throw new Error("GitHub dice que no (" + r.status + ")");
          return r.blob();
        })
        .then(function (b) {
          self.blobs[fichero] = b;
          var u = URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
          self.abiertos[fichero] = u;
          enseña(u);
        })
        .catch(function (e) {
          if (ventana) { try { ventana.close(); } catch (x) {} }
          listo(false, (e && e.message) || "no he podido traerlo");
        });
    },

    /* TRAER el PDF sin abrirlo (para enviarlo). */
    traer: function (fichero, cb) {
      var self = this, c = Salud.cfg();
      if (this.blobs[fichero]) { cb(this.blobs[fichero]); return; }
      fetch(this.url(this.CARPETA + encodeURIComponent(fichero)) +
              "?ref=" + encodeURIComponent(c.rama || "main"),
            { headers: { "Authorization": "Bearer " + c.token,
                         "Accept": "application/vnd.github.raw" } })
        .then(function (r) {
          if (r.status === 404) throw new Error("todavía no está subido al repositorio");
          if (!r.ok) throw new Error("GitHub dice que no (" + r.status + ")");
          return r.blob();
        })
        .then(function (b) { self.blobs[fichero] = b; cb(b); })
        .catch(function (e) { cb(null, (e && e.message) || "no he podido traerlo"); });
    },

    /* ENVIAR POR CORREO (v448).

       Con «compartir» del sistema el PDF va ADJUNTO y se elige Gmail u
       Outlook; el destinatario (el médico) se pone allí. El navegador sólo
       deja compartir justo después de un clic: si traer el PDF tarda, avisa
       con "otra-vez" y el segundo toque lo envía al momento, ya traído.
       Donde no hay «compartir» (algún navegador de escritorio): se descarga
       el PDF y se abre el correo con el asunto puesto, para adjuntarlo. */
    enviar: function (fichero, titulo, listo) {
      listo = listo || function () {};
      if (!Salud.configurado()) { listo(false, "falta la configuración"); return; }
      var nombre = titulo || fichero;
      var asunto = "Informe: " + nombre + " \u2014 Carlos Hernanz";
      var texto = "Le adjunto el informe: " + nombre + ".";
      function compartir(b) {
        var f = null;
        try { f = new File([b], fichero, { type: "application/pdf" }); } catch (e) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: asunto, text: texto })
            .then(function () { listo(true, "enviado"); })
            .catch(function (e) {
              if (e && e.name === "AbortError") listo(true, "cancelado");
              else if (e && e.name === "NotAllowedError") listo(false, "otra-vez");
              else listo(false, (e && e.message) || "no se pudo compartir");
            });
          return;
        }
        var u = URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
        var a = document.createElement("a");
        a.href = u; a.download = fichero;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () {
          window.location.href = "mailto:?subject=" + encodeURIComponent(asunto) +
            "&body=" + encodeURIComponent(texto + "\n\n(Adjuntar el PDF descargado: " + fichero + ")");
        }, 400);
        listo(true, "correo");
      }
      this.traer(fichero, function (b, err) { if (!b) listo(false, err); else compartir(b); });
    }
  };

  var Nombres = {
    CLAVE: "khb-nombres-v1",
    RUTA: "datos/nombres.json",
    FRESCO_H: 24,
    datos: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    url: function () {
      var c = Salud.cfg();
      return "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA;
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      fetch(this.url() + "?ref=" + encodeURIComponent(c.rama || "main"),
            { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          var d = JSON.parse(Salud.deB64(j.content));
          self.datos = d.nombres || d || {};
          self.zwift = (d && d.zwift && d.zwift.length) ? d.zwift : null;
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE, JSON.stringify(
              { sha: Firmas.de(self.RUTA), traidoEl: self.traidoEl,
                datos: self.datos, zwift: self.zwift }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* que no exista todavía es normal: se trabaja sin él y se crea al
           guardar el primero */
        .catch(function () {
          if (!self.datos) self.datos = {};
          self.estado = "ok"; if (alTerminar) alTerminar();
        });
    },

    /* pone el nombre bueno donde lo haya, sobre la lista que se le pase */
    aplicar: function (lista) {
      var d = this.datos, i, n;
      if (!d || !lista) return lista;
      for (i = 0; i < lista.length; i++) {
        n = d[String(lista[i] && lista[i].id)];
        if (n) lista[i].nombre = n;
      }
      return lista;
    },

    /* GUARDAR. Se vuelve a pedir el fichero justo antes de escribir para llevar
       su `sha`: GitHub no deja escribir sobre una versión que ya no existe.
       Y si aun así choca —porque el workflow o tú mismo lo tocasteis en ese
       segundo—, NO se le echa el muerto a Carlos: se vuelve a leer y se
       reintenta solo, hasta tres veces. El nombre que escribió no se pierde. */
    guardar: function (id, nombre, listo, intento) {
      var self = this, c = Salud.cfg();
      listo = listo || function () {};
      intento = intento || 1;
      if (!Salud.configurado()) { listo(false, "falta la configuración"); return; }
      var cab = { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" };
      /* sin caché: una respuesta guardada traería un `sha` viejo y el choque
         estaría garantizado */
      fetch(this.url() + "?ref=" + encodeURIComponent(c.rama || "main") + "&t=" + Date.now(),
            { headers: cab, cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var doc = { nombres: {} }, sha = j && j.sha;
          if (j && j.content) {
            try { doc = JSON.parse(Salud.deB64(j.content)) || {}; } catch (e) { doc = {}; }
          }
          if (!doc.nombres) doc.nombres = {};
          doc.nombres[String(id)] = nombre;
          doc.meta = doc.meta || {};
          doc.meta.generado = new Date().toISOString().slice(0, 10);
          var txt = JSON.stringify(doc, null, 1);
          var by = new TextEncoder().encode(txt), bin = "", i;
          for (i = 0; i < by.length; i++) bin += String.fromCharCode(by[i]);
          var cuerpo = { message: "Nombre: " + nombre, content: btoa(bin),
                         branch: c.rama || "main" };
          if (sha) cuerpo.sha = sha;
          return fetch(self.url(), { method: "PUT", headers: cab, body: JSON.stringify(cuerpo) })
            .then(function (r) {
              if (r.ok) {
                self.datos = self.datos || {};
                self.datos[String(id)] = nombre;
                self.traidoEl = Date.now();
                try {
                  CacheGrande.setItem(self.CLAVE, JSON.stringify(
                    { sha: null, traidoEl: self.traidoEl,
                      datos: self.datos, zwift: self.zwift }));
                } catch (e) {}
                listo(true);
                return;
              }
              /* 409 y 422 son «tu copia es vieja»: se reintenta con la nueva */
              if ((r.status === 409 || r.status === 422) && intento < 3) {
                setTimeout(function () { self.guardar(id, nombre, listo, intento + 1); }, 400);
                return;
              }
              throw new Error(r.status === 403 ? "la clave no puede escribir en el repositorio"
                                               : "GitHub dice que no (" + r.status + ")");
            });
        })
        .catch(function (e) { listo(false, (e && e.message) || "no he podido guardarlo"); });
    }
  };

  /* EL BOTÓN DE BORRAR.

     Escribe en dos sitios del repositorio privado, y cada uno hace una cosa:

       `datos/borradas.json` — la decisión permanente. Una actividad apuntada
         ahí no vuelve a entrar en KHB en Forma aunque intervals la siga
         teniendo. Sólo se escribe al borrar la ACTIVIDAD entera.
       `datos/quitar.json` — el encargo para el ordenador: qué ruta hay que
         sacar de Mis Rutas, del Excel y del mapa. Lo cumple «Rutas al día» y
         después se retira solo de la lista.

     La ruta viene ya resuelta desde la ficha, donde la viste antes de
     confirmar. Aquí no se adivina nada. */
  var Borrado = {

    url: function (ruta) {
      var c = Salud.cfg();
      return "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + ruta;
    },

    /* lee, cambia y escribe un fichero del repositorio, con reintento si
       alguien lo tocó en ese segundo */
    tocar: function (ruta, cambia, mensaje, listo, intento, compacto) {
      var self = this, c = Salud.cfg();
      intento = intento || 1;
      if (!Salud.configurado()) { listo(false, "falta la configuración"); return; }
      var cab = { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" };
      fetch(this.url(ruta) + "?ref=" + encodeURIComponent(c.rama || "main") + "&t=" + Date.now(),
            { headers: cab, cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var doc = {}, sha = j && j.sha;
          if (j && j.content) {
            try { doc = JSON.parse(Salud.deB64(j.content)) || {}; } catch (e) { doc = {}; }
          }
          doc = cambia(doc);
          /* salud.json y el histórico se guardan COMPACTOS: con sangrado de 1
             el histórico pasa de 568 KB a más del doble, y es un fichero que el
             móvil se baja entero. Los ficheros pequeños siguen legibles. */
          var txt = compacto ? JSON.stringify(doc) : JSON.stringify(doc, null, 1);
          var by = new TextEncoder().encode(txt), bin = "", i;
          for (i = 0; i < by.length; i++) bin += String.fromCharCode(by[i]);
          var cuerpo = { message: mensaje, content: btoa(bin), branch: c.rama || "main" };
          if (sha) cuerpo.sha = sha;
          return fetch(self.url(ruta), { method: "PUT", headers: cab, body: JSON.stringify(cuerpo) })
            .then(function (r) {
              if (r.ok) { listo(true); return; }
              if ((r.status === 409 || r.status === 422) && intento < 3) {
                setTimeout(function () {
                  self.tocar(ruta, cambia, mensaje, listo, intento + 1, compacto);
                }, 400);
                return;
              }
              throw new Error(r.status === 403 ? "la clave no puede escribir en el repositorio"
                                               : "GitHub dice que no (" + r.status + ")");
            });
        })
        .catch(function (e) { listo(false, (e && e.message) || "no he podido guardarlo"); });
    },

    /* modo: "actividad" (se va del todo) o "ruta" (sólo el recorrido).
       `ruta` es el identificador de la ruta cuando la ficha ha podido verla
       en el índice del mapa; para las caminatas no sale ahí, y entonces van
       `datos` —fecha y kilómetros— y la busca el ordenador en el catálogo
       entero, que es la lista buena. */
    pedir: function (id, modo, ruta, datos, listo) {
      var self = this;
      listo = listo || function () {};
      var hoy = new Date().toISOString().slice(0, 19) + "Z";

      var apunta = function () {
        self.tocar("datos/quitar.json", function (doc) {
          doc.v = 1;
          doc.pedidos = doc.pedidos || [];
          var i, y = false;
          for (i = 0; i < doc.pedidos.length; i++) {
            if (String(doc.pedidos[i].id) === String(id)) {
              doc.pedidos[i].modo = modo; doc.pedidos[i].ruta = ruta || null;
              doc.pedidos[i].fecha = (datos && datos.fecha) || null;
              doc.pedidos[i].km = (datos && datos.km) || 0;
              doc.pedidos[i].nombre = (datos && datos.nombre) || null;
              doc.pedidos[i].pedido = hoy; y = true;
            }
          }
          if (!y) doc.pedidos.push({ id: String(id), modo: modo, ruta: ruta || null,
                                     fecha: (datos && datos.fecha) || null,
                                     km: (datos && datos.km) || 0,
                                     nombre: (datos && datos.nombre) || null,
                                     pedido: hoy });
          doc.meta = doc.meta || {};
          doc.meta.generado = hoy;
          return doc;
        }, "Quitar: " + id + " (" + modo + ")", listo);
      };

      /* si se va la actividad entera, primero la decisión permanente: si
         fallara lo segundo, al menos no vuelve a entrar */
      if (modo === "actividad") {
        this.tocar("datos/borradas.json", function (doc) {
          doc.ids = doc.ids || [];
          doc.claves = doc.claves || [];
          if (doc.ids.indexOf(String(id)) < 0) doc.ids.push(String(id));
          doc.meta = doc.meta || {};
          doc.meta.generado = hoy.slice(0, 10);
          return doc;
        }, "Borrada: " + id, function (bien, fallo) {
          if (!bien) { listo(false, fallo); return; }
          apunta();
        });
        return;
      }
      apunta();
    }
  };

  /* LAS RUTAS QUE ESPERAN A SER ARCHIVADAS.

     El workflow deja en `rutas-nuevas/` el GPX completo de cada salida que
     cumple el criterio y todavía no está en la colección, y apunta aquí la
     lista. Esto es lo que convierte el aviso en algo fiable: la app no
     adivina nada, lee lo que hay preparado.

     Se enseña SIEMPRE, aunque no haya ninguna esperando, con la fecha de la
     última comprobación. Un aviso que sólo aparece cuando hay trabajo no
     distingue «no hay nada» de «esto lleva tres semanas parado y no me he
     enterado», que es justo lo que no puede pasar. */
  var RutasNuevas = {
    CLAVE: "khb-rutas-nuevas-v1",
    RUTA: "datos/rutas-nuevas.json",
    FRESCO_H: 6,
    datos: null,
    traidoEl: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return Firmas.vale(j.sha, this.RUTA, j.traidoEl, this.FRESCO_H);
      } catch (e) { return false; }
    },

    url: function () {
      var c = Salud.cfg();
      return "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
        encodeURIComponent(c.repo) + "/contents/" + this.RUTA;
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (!Firmas.listo()) { Firmas.cargar(function () { self.cargar(alTerminar); }); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }
      if (!Salud.configurado()) { this.estado = "sin-config"; if (alTerminar) alTerminar(); return; }
      this.estado = "cargando";
      var c = Salud.cfg();
      fetch(this.url() + "?ref=" + encodeURIComponent(c.rama || "main"),
            { headers: { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          self.datos = JSON.parse(Salud.deB64(j.content)) || {};
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE, JSON.stringify(
              { sha: Firmas.de(self.RUTA), traidoEl: self.traidoEl, datos: self.datos }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        /* que no exista todavía es normal: quiere decir que el paso nuevo del
           workflow aún no ha corrido, no que algo vaya mal */
        .catch(function () { self.estado = "no-hay"; if (alTerminar) alTerminar(); });
    },

    lista: function () { return (this.datos && this.datos.rutas) || []; },

    /* cuántas horas hace de la última pasada del workflow */
    horas: function () {
      var g = this.datos && this.datos.meta && this.datos.meta.generado;
      if (!g) return null;
      var t = Date.parse(g.length <= 10 ? (g + "T12:00:00") : g);
      if (!t) return null;
      return (Date.now() - t) / 3600000;
    },

    cuando: function () {
      var h = this.horas();
      if (h === null) return "";
      if (h < 1.5) return "hace un rato";
      if (h < 24) return "hace " + Math.round(h) + " horas";
      var d = Math.round(h / 24);
      return d === 1 ? "ayer" : "" + U.hace(d) + "";
    },

    /* El aviso, en una tarjeta propia encima del archivo. */
    html: function () {
      if (this.estado === "cargando" || this.estado === "nada") return "";
      if (this.estado === "no-hay") return "";
      var l = this.lista(), h = this.horas(), i, r, filas = [];
      var viejo = (h !== null && h > 36);
      if (!l.length) {
        return '<p class="ent-rn ent-rn-ok">Rutas al día: nada pendiente' +
          (h === null ? "" : ' \u00b7 comprobado ' + this.cuando()) +
          (viejo ? ' \u2014 <b>y eso es mucho tiempo: mira si el workflow sigue pasando</b>' : '') +
          "</p>";
      }
      for (i = 0; i < l.length && i < 6; i++) {
        r = l[i];
        filas.push('<li><b>' + U.esc(r.nom || "Ruta") + "</b> \u00b7 " +
          (r.f ? (r.f.slice(6, 8) + "/" + r.f.slice(4, 6) + "/" + r.f.slice(0, 4)) : "") +
          " \u00b7 " + (r.km || 0).toFixed(2) + " km</li>");
      }
      if (l.length > 6) filas.push("<li>\u2026 y " + (l.length - 6) + " m\u00e1s</li>");
      return '<div class="ent-rn ent-rn-hay">' +
        "<p><b>" + l.length + (l.length === 1 ? " ruta nueva" : " rutas nuevas") +
        "</b> con su GPX listo, esperando. Pasa <b>Rutas al d\u00eda</b> en el ordenador y " +
        "entran solas en Mis Rutas, en el Excel y en el mapa.</p>" +
        "<ul>" + filas.join("") + "</ul>" +
        (h === null ? "" : '<p class="nota-peque">Comprobado ' + this.cuando() + ".</p>") +
        "</div>";
    }
  };

  /* El índice de rutas es público y se actualiza solo cuando Carlos archiva
     rutas con su .bat. Se refresca cada día; si falla, se sigue con la copia. */
  var Rutas = {
    CLAVE: "khb-rutas-indice-v1",
    FRESCO_H: 24,
    datos: null,
    estado: "nada",

    deCache: function () {
      try {
        var j = JSON.parse(CacheGrande.getItem(this.CLAVE));
        if (!j || !j.datos) return false;
        this.datos = j.datos; this.traidoEl = j.traidoEl; this.estado = "ok";
        return !!(j.traidoEl && (Date.now() - j.traidoEl) < this.FRESCO_H * 3600000);
      } catch (e) { return false; }
    },

    cargar: function (alTerminar) {
      var self = this;
      if (this.estado === "cargando") { if (alTerminar) alTerminar(); return; }
      if (this.deCache()) { if (alTerminar) alTerminar(); return; }   // fresco: no se pide
      this.estado = "cargando";
      fetch(BASE_MAPAS + "rutas/index.json", { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          self.datos = j.rutas || [];
          self.estado = "ok"; self.traidoEl = Date.now();
          try {
            CacheGrande.setItem(self.CLAVE,
              JSON.stringify({ traidoEl: self.traidoEl, datos: self.datos }));
          } catch (e) {}
          if (alTerminar) alTerminar();
        })
        .catch(function () {
          self.estado = self.datos ? "ok" : "error";     // con copia vieja se sigue
          if (alTerminar) alTerminar();
        });
    }
  };

  /* LAS OPCIONES DEL ARCHIVO, EN UN SOLO SITIO  ·  1-oct-2026.
     Estaban escritas dentro de `pintarArchivo`, así que la ficha de una
     actividad sólo se podía ver yéndose a la pata de Actividades. Carlos:
     «"Ver la ficha" se va a Actividades y luego no hay forma de volver al
     mismo sitio. Sería mejor que la ficha la presentase en una ventana
     emergente que se pudiese cerrar». Para abrir una segunda instancia del
     módulo dentro de la emergente hacen falta las MISMAS opciones, y copiarlas
     sería tener dos versiones que se separan al primer cambio. */
  function opcionesArchivo() {
    return {
      /* El mapa de adorno del mini mapa. HIKE (OpenHikingMap) porque es
         mundial —117 de las 703 rutas están fuera de España y el IGN se
         acaba en la frontera— y porque a este tamaño es el que cuenta algo:
         curvas de nivel y los nombres de los cerros. OSM estándar no sirve:
         su servidor devuelve 403 a las apps que no están en su lista.
         La atribución es obligatoria y va debajo del mapa. */
      capaMapa: {
        url: "https://tile.openmaps.fr/openhikingmap/{z}/{x}/{y}.png",
        maxZ: 17,
        atrib: '\u00a9 <a href="https://www.openstreetmap.org/copyright" ' +
               'target="_blank" rel="noopener">OpenStreetMap</a> contributors \u00b7 ' +
               'teselas de <a href="https://openmaps.fr/" target="_blank" ' +
               'rel="noopener">openmaps.fr</a>'
      },
      /* Los iconos de la marca, los mismos que la portada de Entrenamiento.
         10-bici y 11-montana están en el repo pero no en la copia local de
         iconos/khb, así que ojo si algún día se sincroniza a la inversa. */
      iconos: {
        sen:  "iconos/khb/11-montana.webp",
        bici: "iconos/khb/10-bici.webp",
        /* el rodillo NO lleva la bici de calle: `null` pide el dibujo del
           módulo, que es la misma bici subida a su pie de apoyo */
        rod:  null,
        /* y si esa sesión de rodillo fue Zwift, su propio emblema. Quién lo
           fue no se adivina: viene en la lista `zwift` de nombres.json */
        zwift: "iconos/khb/12-zwift.webp",
        /* MyWhoosh (27-sep-2026): dibujo propio, no su logo —líneas de viento
           en amarillo sobre la bici de rodillo de la familia KHB— */
        mywhoosh: "iconos/khb/13-mywhoosh.webp",
        fue:  "iconos/khb/3-pesas-corredor.webp",
        and:  "iconos/khb/6-zapatillas.webp",
        pas:  "iconos/khb/6-zapatillas.webp",
        cor:  "iconos/khb/6-zapatillas.webp",
        otr:  "iconos/khb/9-podio.webp"
      },
      botonVolver: '<button type="button" class="ent-atras" data-volver="1">' +
        FLECHA + "Volver a Cómo voy</button>",
      historico: Nombres.aplicar(Archivo.datos),
      trazos: Trazos.datos,
      zwift: Nombres.zwift,
      /* el nombre se cambia en la ficha y se guarda en datos/nombres.json */
      alRenombrar: function (id, nombre, listo) { Nombres.guardar(id, nombre, listo); },
      /* el botón de borrar de la ficha; la ruta llega ya resuelta desde allí */
      alBorrar: function (id, modo, ruta, datos, listo) {
        Borrado.pedir(id, modo, ruta, datos, listo);
      },
      fuerza: Fuerza.datos,
      monte: Monte.datos,
      curva: Curva.datos,
      rodillo: Rodillo.datos,
      /* la referencia «tu mejor mes antes del plan» era mayo de 2026 y Carlos
         pidió el 1-oct-2026 no comparar con 2026 (subida con sobreesfuerzo):
         la ficha compara sólo con la anterior y con el inicio del plan */
      refRodillo: null,
      /* LOS DÍAS, para las medidas que no salen de las actividades (los
         pasos, y mañana las calorías). Dos fuentes: la ventana reciente
         manda, el histórico rellena lo de atrás.

         El histórico NO se carga al entrar en la pata: son cientos de KB
         para una medida que a lo mejor nadie pulsa. Se pide sólo cuando el
         módulo lo necesita, y mientras llega lo dice en pantalla. */
      dias: (Salud.datos && Salud.datos.dias) || null,
      diasHist: (Historico.datos && Historico.datos.dias) || null,
      traerDias: function (listo) {
        Historico.cargar(function () {
          listo((Historico.datos && Historico.datos.dias) || {});
        });
      },
      actividades: Nombres.aplicar(actividadesJuntas()),
      rutas: (Rutas.datos || []),
      traerGeo: function (celda) {
        if (geoCache[celda]) return Promise.resolve(geoCache[celda]);
        return fetch(BASE_MAPAS + "rutas/geo-" + celda + ".json")
          .then(function (r) { return r.ok ? r.json() : {}; })
          .then(function (g) { geoCache[celda] = g || {}; return geoCache[celda]; })
          .catch(function () { return {}; });
      }
    };
  }

  var archivoUI = null;        // la instancia del módulo, con su año y mes abiertos
  var geoCache = {};           // celda → geometría, para no pedirla dos veces

  /* Las actividades vienen de tres sitios y pueden solaparse: la ventana
     reciente de salud.json, el fichero propio de 2021-2025 y —mientras dure el
     cambio— lo que aún quede dentro de salud-historico.json. Manda la primera
     que aparezca, que es la más reciente. */
  function actividadesJuntas() {
    var vistos = {}, out = [];
    [(Salud.datos && Salud.datos.actividades) || [],
     ActHistorico.datos || [],
     (Historico.datos && Historico.datos.actividades) || []].forEach(function (lista) {
      for (var i = 0; i < lista.length; i++) {
        var id = lista[i] && lista[i].id;
        if (id == null) { out.push(lista[i]); continue; }
        if (vistos[id]) continue;
        vistos[id] = 1; out.push(lista[i]);
      }
    });
    return out;
  }

  /* ==================== MIS AVANCES (1-oct-2026) ====================
     La pantalla la dibuja AvancesKHB (js/avances-khb.js) con el análisis de
     cada sesión que viaja en rodillo.json, las actividades de salud.json y la
     rampa de DATOS_PLAN. Aquí sólo se le pasan los datos y se ponen las
     flechas de volver. */
  function prepararAvances() {
    var repinta = function () { if (bloque === "avances") pintar(true); };
    Rodillo.cargar(repinta);
    Revisiones.cargar(repinta);
    /* el histórico y la curva, para el fantasma de la subida de 2022 */
    ActHistorico.cargar(repinta);
    Curva.cargar(repinta);
  }

  function htmlAvances() {
    var cuerpo;
    if (!window.AvancesKHB) {
      cuerpo = '<p class="nota-peque">No se ha cargado <b>js/avances-khb.js</b>.</p>';
    } else if (!Rodillo.datos) {
      cuerpo = '<p class="nota-peque">Trayendo las sesiones de rodillo…</p>';
    } else {
      cuerpo = cuerpoAvances();
    }
    return '<button type="button" class="ent-atras" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>" +
      '<div class="tarjeta"><h2>Mis Avances</h2>' +
      '<p class="nota-peque">Cómo evolucionas dentro de este plan, sesión a sesión. Cada rodaje, serie o carrera se analiza ' +
      'solo a los pocos minutos de acabar; el pasado sale sólo como referencia, en gris.</p>' +
      cuerpo + "</div>" +
      '<button type="button" class="ent-atras abajo" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>";
  }
  function cuerpoAvances(partes) {
    var cuerpo;
    {
      cuerpo = AvancesKHB.html({
        partes: partes || null,
        sesiones: Rodillo.datos.sesiones || [],
        /* 3-dic-2026: la FTP del plan sale del eFTP (esfuerzos fuertes), no de un test */
        eftp: Rodillo.datos.eftp || null,
        actividades: (Salud.datos && Salud.datos.actividades) || [],
        todas: actividadesJuntas(),
        curvas: (Curva.datos && Curva.datos.curvas) || null,
        revisiones: (Revisiones.datos && Revisiones.datos.semanas) || null,
        cargasDe: cargasPlanYTotal,
        revisionesEstado: Revisiones.estado,
        plan: P, hoy: U.hoyISO()
      });
    }
    return cuerpo;
  }

  function htmlActividad() {
    var falta = !Archivo.datos && Archivo.estado !== "ok";
    var aviso = "";
    if (Archivo.estado === "sin-config") {
      aviso = "Falta la configuración de GitHub: sin ella no puedo traer el archivo de 2013 a 2021.";
    } else if (Archivo.estado === "error") {
      aviso = "No he podido traer <b>datos/historico-actividad.json</b>. Se reintenta al volver a entrar.";
    } else if (falta) {
      aviso = "Trayendo el archivo…";
    }
    /* Sin esto no se sale del bloque: es la única puerta de vuelta, porque la
       app no tiene barra de navegación. Va arriba y abajo, como en El Plan,
       que el archivo de un año es largo y no se puede obligar a subir. */
    /* El de arriba lo pinta el módulo, en la misma fila que el selector de
       medida: ocupa una línea en vez de dos. Se lo pasamos como HTML en
       `botonVolver` y lo recoge el mismo manejador de `[data-volver]`. */
    return '<div class="tarjeta"><h2>Actividad</h2>' +
      '<p class="nota-peque">Todo lo que has hecho, año por año y mes por mes. ' +
      'Hasta octubre de 2021 sale del archivo; desde entonces, de intervals, ' +
      'y las nuevas se van añadiendo solas.</p>' +
      (aviso ? '<p class="nota-peque">' + aviso + "</p>" : "") +
      RutasNuevas.html() +
      '<div id="ent-archivo"></div></div>' +
      '<button type="button" class="ent-atras abajo" data-volver="1">' +
      FLECHA + "Volver a Cómo voy</button>";
  }

  /* Se llama después de cada pintado. El módulo conserva su año y su mes
     abiertos porque la instancia se reaprovecha: solo cambia dónde se dibuja. */
  function montarArchivo() {
    var hueco = document.getElementById("ent-archivo");
    if (!hueco) return;
    if (!window.ActividadKHB) {
      hueco.innerHTML = '<p class="nota-peque">No se ha cargado <b>js/actividad-khb.js</b>.</p>';
      return;
    }
    if (!Salud.datos && !Archivo.datos) return;      // nada que enseñar todavía

    if (!archivoUI) {
      archivoUI = ActividadKHB.crear(opcionesArchivo());
    }
    archivoUI.montar(hueco);
    /* venía de «ver la ficha» en El Plan: se abre esa salida. Unos segundos,
       porque cada fichero del archivo que llega rehace el módulo y la cerraría. */
    if (fichaPendiente) {
      if (Date.now() < fichaPendiente.hasta && archivoUI.irASalida) archivoUI.irASalida(fichaPendiente.id);
      else fichaPendiente = null;
    }
  }
  var fichaPendiente = null;

  /* Los tres ficheros del archivo, pedidos una sola vez al entrar en la pata.
     Cada uno repinta cuando llega, así que la pantalla se va completando en
     vez de quedarse en blanco esperando al más lento. */
  function prepararArchivo() {
    var repinta = function () {
      if (bloque === "actividad" || (bloque === "portada" && cvTab === "historico")) { archivoUI = null; pintar(true); }
    };
    Archivo.cargar(repinta);
    Rutas.cargar(repinta);
    RutasNuevas.cargar(repinta);
    Trazos.cargar(repinta);
    Nombres.cargar(repinta);
    Fuerza.cargar(repinta);
    Curva.cargar(repinta);
    Rodillo.cargar(repinta);
    Monte.cargar(repinta);
    ActHistorico.cargar(repinta);
    if (!Historico.datos) Historico.cargar(repinta);
  }

  function ventanaEvo() {
    var hasta = U.hoyISO(), r = null;
    for (var i = 0; i < RANGOS.length; i++) if (RANGOS[i].id === rangoEvo) r = RANGOS[i];
    return { desde: (r && r.d) ? U.sumarDias(hasta, -r.d) : EVO_PRIMER_DIA, hasta: hasta };
  }

  /* ==================== EL PERIODO, UNO POR TARJETA ====================
     Antes había UN selector arriba del todo y mandaba sobre las dieciséis
     gráficas: para mirar la forma a un año y la cintura a tres meses había que
     subir, cambiar, bajar, mirar y volver a subir. Ahora cada tarjeta guarda
     dos cosas —qué tramo enseña y CUÁNTOS tramos atrás está mirando— y las
     flechas corren esa ventana entera hacia atrás o hacia delante sin tocar
     las demás. Un año y la flecha izquierda es el año anterior completo.
     (Carlos, 24-sep-2026.) */
  var EVO_PRIMER_DIA = "2019-01-01";
  var vistaEvo = {};

  function vistaDe(id) {
    if (!vistaEvo[id]) vistaEvo[id] = { r: rangoEvo, des: 0 };
    return vistaEvo[id];
  }
  function rangoDe(id) {
    var vi = vistaDe(id);
    for (var i = 0; i < RANGOS.length; i++) if (RANGOS[i].id === vi.r) return RANGOS[i];
    return RANGOS[2];
  }
  /* cuántos saltos atrás caben antes de salirse de los datos: no se deja
     llegar a una ventana entera en blanco */
  function desTope(id) {
    var r = rangoDe(id);
    if (!r.d) return 0;
    return Math.max(0, Math.floor(diasEntre(EVO_PRIMER_DIA, U.hoyISO()) / r.d) - 1);
  }
  function ventanaDe(id) {
    var vi = vistaDe(id), r = rangoDe(id), hoy = U.hoyISO();
    if (!r.d) return { desde: EVO_PRIMER_DIA, hasta: hoy };
    var hasta = vi.des ? U.sumarDias(hoy, -r.d * vi.des) : hoy;
    return { desde: U.sumarDias(hasta, -r.d), hasta: hasta };
  }
  /* el histórico hace falta en cuanto alguien pide «Todo» o se va hacia atrás:
     salud.json sólo trae los últimos 400 días */
  function pideHistorico() {
    if (rangoEvo === "todo") return true;
    for (var k in vistaEvo) {
      if (!vistaEvo.hasOwnProperty(k)) continue;
      if (vistaEvo[k].des > 0 || vistaEvo[k].r === "todo") return true;
    }
    return false;
  }
  /* el mando de una tarjeta: flecha, tramos en corto, flecha */
  function mandoEvo(id) {
    var vi = vistaDe(id), r = rangoDe(id), tope = desTope(id);
    var h = '<div class="rangos-graf">';
    h += '<button type="button" class="evo-f" data-desp="' + id + ':1"' +
      (r.d && vi.des < tope ? "" : " disabled") +
      ' title="Tramo anterior" aria-label="Tramo anterior">\u2039</button>';
    RANGOS.forEach(function (x) {
      h += '<button type="button" class="evo-r' + (x.id === vi.r ? " activo" : "") +
        '" data-rango="' + id + ":" + x.id + '">' + U.esc(x.c || x.n) + "</button>";
    });
    h += '<button type="button" class="evo-f" data-desp="' + id + ':-1"' +
      (vi.des > 0 ? "" : " disabled") +
      ' title="Tramo siguiente" aria-label="Tramo siguiente">\u203a</button>';
    return h + "</div>";
  }
  /* CON EL AÑO, y no es un adorno: `U.etiquetaFecha` da «24 septiembre» sin
     año, así que un tramo de un año entero salía como «del 24 septiembre al
     24 septiembre» y no decía nada. (Carlos, 24-sep-2026, en su captura.) */
  function fechaConAno(iso) {
    return U.etiquetaFecha(iso) + " de " + U.desdeISO(iso).getFullYear();
  }
  /* sólo cuando se ha movido hacia atrás: dónde está y cómo volver */
  function tramoEvo(id) {
    var vi = vistaDe(id);
    if (!vi.des) return "";
    var v = ventanaDe(id);
    return '<p class="evo-tramo">Mirando del <b>' + U.esc(fechaConAno(v.desde)) +
      "</b> al <b>" + U.esc(fechaConAno(v.hasta)) + "</b>" +
      ' <button type="button" class="evo-hoy" data-desp="' + id + ':hoy">volver a hoy</button></p>';
  }

  /* serie de un campo de salud.json; el histórico se suma si está cargado */
  /* ==================== quién manda en cada campo ====================
     La regla general es que lo reciente pisa a lo histórico: `salud.json` trae
     lo de hoy y el histórico lo de atrás, y donde se solapan gana el reciente.

     PARA EL PULSO EN REPOSO ES AL REVÉS, y está medido. Comparando mes a mes
     las dos series en los 1.962 días que comparten:

       · de abr-2021 a oct-2022  las dos coinciden (±1 lpm)
       · de NOV-2022 a DIC-2023  intervals marca entre 4 y 10 lpm MÁS
       · de ene-2024 en adelante vuelven a coincidir (±0,5 lpm)

     Un bloque de catorce meses con principio y final no es ruido: es que
     durante esa temporada el número venía de otro sitio —Carlos recuerda una
     app de VFC que tomaba el pulso con la cámara del móvil—. Y encaja: la serie
     de VFC empieza en sep-2022, dos meses antes de que se abra la diferencia, y
     tiene un agujero en ene-feb 2024 (65 % y 69 % de cobertura) justo cuando se
     cierra, que es la pinta de un relevo.

     El árbitro de cuál es la buena ya se usó el 20-sep: el pulso mínimo, que
     viene crudo del reloj. Garmin cuadra todos los años; intervals se va seis
     latidos en 2023. Así que en `fcr` MANDA EL HISTÓRICO (Garmin) donde lo
     haya, e intervals sólo rellena de la exportación en adelante.

     Sólo `fcr`. `pt_sueno` y `sueno_min` también discrepaban, pero ahí no hay
     árbitro que diga cuál acierta, así que se quedan como estaban. */
  var MANDA_GARMIN = { fcr: 1 };

  /* ==================== la VFC de la app no cuenta ====================
     La serie de VFC empieza el 6-sep-2022, y hasta principios de 2024 no la
     medía el reloj: la tomaba una app con la cámara del móvil. No es la misma
     medida y no se pueden pegar una detrás de otra.

     No hace falta creerse la memoria de nadie, porque se ve en el dato. El
     salto típico de una noche a la siguiente, mes a mes:

       sep-2022 → ene-2024 ····· entre 8 y 29,5 ms
       feb-2024 → hoy ·········· entre 2 y 8, casi siempre 4-6

     Una lectura con la cámara cada mañana rebota veinte milisegundos; la media
     de toda la noche del reloj se mueve cinco. Son dos aparatos, no dos rachas.
     Y la frontera cuadra con la otra costura: el pulso en reposo de intervals
     iba 4-10 lpm por encima del de Garmin de nov-2022 a dic-2023, y vuelve a su
     sitio en enero de 2024.

     La fecha exacta del relevo se ve mirando los días, no los meses, y el mes
     engañaba: el corte está el 12 DE FEBRERO DE 2024.

       31-ene  82  (−24)   ┐
        1-feb 142  (+60)   │ todavía la app
        2-feb 117  (−25)   ┘
        3 al 11 de febrero: NUEVE DÍAS SIN UN SOLO DATO ← el relevo
       12-feb  74  (−43)   ┐
       13-feb  71   (−3)   │ ya el reloj: saltos de 1 a 8
       14-feb  63   (−8)   ┘  y ni un hueco más

     Poner el corte en el 1 de febrero, como se hizo primero, dejaba colarse dos
     lecturas de cámara de 142 y 117 ms justo al principio de la serie buena —y
     ahí, siendo las primeras, habrían mandado en la escala del dibujo.

     Así que la VFC anterior al 12-feb-2024 NO SE PINTA. Está en el fichero, pero
     la app no la enseña ni la promedia: un número que no significa lo mismo,
     puesto en la misma línea, es peor que no tener número.

     La media de 7 días arrastra una semana, así que esa empieza una semana más
     tarde: si no, las siete primeras vendrían con la app dentro. */
  var VFC_DESDE   = "2024-02-12";
  var DESDE_CUANDO = { vfc: VFC_DESDE, vfc7: "2024-02-19" };

  function serieSalud(campo, v) {
    var vistos = {}, out = [];
    var fuentes = MANDA_GARMIN[campo] ? [Salud.datos, Historico.datos]
                                      : [Historico.datos, Salud.datos];
    var corte = DESDE_CUANDO[campo] || null;
    fuentes.forEach(function (src) {
      if (!src || !src.dias) return;
      for (var f in src.dias) {
        if (f < v.desde || f > v.hasta) continue;
        if (corte && f < corte) continue;        // lo de la app, fuera
        var val = src.dias[f][campo];
        if (val === undefined || val === null || val === "") continue;
        vistos[f] = val;                         // gana la última fuente de la lista
      }
    });
    if (campo === "sueno_min") {                 /* ver «correcciones de sueño» */
      var cs = {};
      try { cs = A.estado.suenoCorregido || {}; } catch (e) {}
      for (var fc in cs) {
        if (fc < v.desde || fc > v.hasta) continue;
        if (cs[fc] && cs[fc].min > 0) vistos[fc] = cs[fc].min;
      }
    }
    for (var f2 in vistos) out.push({ f: f2, v: vistos[f2] });
    return out.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
  }

  /* serie de lo que anotas tú: pesos y medidas de cinta */
  function serieApp(id, v) {
    var out = [];
    if (id === "peso") {
      (A.estado.pesos || []).forEach(function (p) {
        if (p.f >= v.desde && p.f <= v.hasta) out.push({ f: p.f, v: p.kg });
      });
    } else {
      var m = ent().medidas;
      for (var f in m) {
        if (f < v.desde || f > v.hasta) continue;
        var val = m[f][id];
        if (val === undefined || val === "" || val === null) continue;
        var n = parseFloat(val);
        if (!isNaN(n)) out.push({ f: f, v: n });
      }
    }
    return out.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
  }

  /* pesos de las dos fuentes en una sola serie: intervals y lo anotado a mano */
  /* Las tres de la báscula que hay que teclear: lo anotado en la app manda
     sobre lo que quedó en el histórico. */
  function serieMixta(campo, v) {
    var vistos = {}, out = [], i;
    serieSalud(campo, v).forEach(function (p) { vistos[p.f] = p.v; });
    serieApp(campo, v).forEach(function (p) { vistos[p.f] = p.v; });
    for (i in vistos) out.push({ f: i, v: vistos[i] });
    return out.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
  }

  function seriePeso(v) {
    var vistos = {};
    serieApp("peso", v).forEach(function (p) { vistos[p.f] = p.v; });
    serieSalud("peso", v).forEach(function (p) { vistos[p.f] = p.v; });
    var out = [];
    for (var f in vistos) out.push({ f: f, v: vistos[f] });
    return out.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
  }

  /* media de los últimos n días, no de los últimos n puntos */
  /* LA GRÁFICA DE LA TENSIÓN, UNA SOLA PARA TODA LA APP (1-oct-2026).
     La usan Evolución y la ventana que se abre desde las casillas de El Plan.
     Carlos: «mira a ver si puedes mejorar el gráfico de tensión de El Plan».
     La de la ventana pintaba cada toma suelta —tres por la mañana y tres por
     la tarde hacían un zigzag vertical en el mismo día—, no distinguía
     mañana y tarde y tenía los colores al revés que Evolución.
     Línea fina: media de la MAÑANA de cada día. Puntos: la de la TARDE
     (desde las 12:00). Gruesa: media de 7 días con todas las tomas. Rojo la
     alta, azul la baja; naranja y morado, las de la tarde. */
  function graficaTension(desde, hasta, alto) {
    var ROJO = "#b3402f", AZUL = "#2f5c8a", ROJO_CL = "#e6c3bb", AZUL_CL = "#bacde1",
        NARANJA_T = "#d98b2b", MORADO_T = "#7b5ea7";
    var tomasT = tomasTension(desde, hasta), pdT = {}, pdM = {}, pdTa = {};
    tomasT.forEach(function (x) {
      if (!pdT[x.f]) pdT[x.f] = { s: 0, d: 0, n: 0 };
      pdT[x.f].s += x.sis; pdT[x.f].d += x.dia; pdT[x.f].n++;
      var o = (x.h && x.h >= "12:00") ? pdTa : pdM;
      if (!o[x.f]) o[x.f] = { s: 0, d: 0, n: 0 };
      o[x.f].s += x.sis; o[x.f].d += x.dia; o[x.f].n++;
    });
    var med = function (pd, k) { return Object.keys(pd).sort().map(function (f) { return { f: f, v: pd[f][k] / pd[f].n }; }); };
    var sisD = med(pdT, "s"), diaD = med(pdT, "d");
    var sisM = med(pdM, "s"), diaM = med(pdM, "d"), sisTa = med(pdTa, "s"), diaTa = med(pdTa, "d");
    var out = { sisD: sisD, diaD: diaD, nota: "", ult: null, html: "" };
    if (!sisD.length) {
      out.html = sinDatos("Sin tomas en este tramo", "Llegan solas del correo del tensiómetro.");
      return out;
    }
    var mS = mediaMovilDias(sisD, 7), mD = mediaMovilDias(diaD, 7);
    /* la escala se ajusta a sus cifras (antes, fija de 50 a 150: la mitad de
       la caja vacía); 85 y 135 siempre dentro, que son las líneas que importan */
    var loD = Math.min.apply(null, tomasT.map(function (x) { return x.dia; }));
    var hiS = Math.max.apply(null, tomasT.map(function (x) { return x.sis; }));
    var yMin = Math.min(70, Math.floor((loD - 5) / 10) * 10), yMax = Math.max(140, Math.ceil((hiS + 5) / 10) * 10);
    var series = [{ pts: sisM, color: ROJO_CL, ancho: 0.8, marcarUltimo: false, soloPuntos: sisM.length < 3 },
                  { pts: mS, color: ROJO, ancho: 1.6 },
                  { pts: diaM, color: AZUL_CL, ancho: 0.8, marcarUltimo: false, soloPuntos: diaM.length < 3 },
                  { pts: mD, color: AZUL, ancho: 1.6 }];
    if (sisTa.length) series.push({ pts: sisTa, color: NARANJA_T, soloPuntos: true, marcarUltimo: false },
                                  { pts: diaTa, color: MORADO_T, soloPuntos: true, marcarUltimo: false });
    /* 29-oct-2026: franja de lo normal EN TI, sobre la alta — como la del VFC
       pero al revés (aquí lo malo es pasarse por arriba). Se calcula con cola
       de datos previa, igual que la VFC, para que el tramo no empiece en
       blanco. */
    /* las dos franjas van con «subir es lo malo»: en tensión, lo que importa
       —incluso en la baja— es que no se dispare, no que baje. */
    var diarioExtS = serieTensionDiaria("sis", { desde: U.sumarDias(desde, -(VFC_VENTANA + 30)), hasta: hasta });
    var diarioExtD = serieTensionDiaria("dia", { desde: U.sumarDias(desde, -(VFC_VENTANA + 30)), hasta: hasta });
    var frTS = vfcConFranja(diarioExtS, desde, hasta, null, "sube");
    var frTD = vfcConFranja(diarioExtD, desde, hasta, null, "sube");
    var franjasT = [];
    if (frTS) franjasT.push({ sup: frTS.sup, inf: frTS.inf, color: "#f1d9d3", opacidad: 0.6 });
    if (frTD) franjasT.push({ sup: frTD.sup, inf: frTD.inf, color: "#d3e0ec", opacidad: 0.6 });

    var ley = [{ n: "alta, media de 7 días", color: ROJO }, { n: "baja, media de 7 días", color: AZUL }];
    if (sisTa.length) ley.push({ n: "alta de la tarde", color: NARANJA_T }, { n: "baja de la tarde", color: MORADO_T });
    ley.push({ n: "135/85, umbral en casa", color: "#eccf9a", guiones: true });
    if (frTS) ley.push({ n: "lo normal en ti, la alta", color: "#f1d9d3" });
    if (frTD) ley.push({ n: "lo normal en ti, la baja", color: "#d3e0ec" });
    out.html = grafica({
      desde: desde, hasta: hasta, alto: alto || 120, arriba: "mmHg", unidadTip: "mmHg", min: yMin, max: yMax,
      alt: "Tensión alta y baja", par: ["alta", "baja"], franja: franjasT,
      explica: "Línea fina: la media de la mañana de cada día. Puntos: la de la tarde. Gruesa: la media de 7 días con todas las tomas. Rojo la alta, azul la baja. Al pasar el dedo: la media de todas las tomas de ese día." +
        (franjasT.length ? " Las franjas son lo normal en ti, el rango central de tus últimas " + VFC_VENTANA + " tomas de cada una." : ""),
      lineasH: [{ v: 135, color: "#eccf9a", etq: "135" }, { v: 85, color: "#eccf9a", etq: "85" }],
      /* el globo: media de TODAS las tomas de ese día, en números enteros */
      tipPar: [sisD.map(function (x) { return { f: x.f, v: Math.round(x.v) }; }),
               diaD.map(function (x) { return { f: x.f, v: Math.round(x.v) }; })],
      series: series
    }) + leyenda(ley);
    /* la diferencia mañana → tarde, solo con días que tengan las dos */
    var ambos = Object.keys(pdTa).filter(function (f) { return pdM[f]; });
    if (ambos.length) {
      var am = { s: 0, d: 0 }, at = { s: 0, d: 0 };
      ambos.forEach(function (f) {
        am.s += pdM[f].s / pdM[f].n; am.d += pdM[f].d / pdM[f].n;
        at.s += pdTa[f].s / pdTa[f].n; at.d += pdTa[f].d / pdTa[f].n;
      });
      var k = ambos.length;
      out.nota = "Mañana y tarde (" + k + (k === 1 ? " día con las dos" : " días con las dos") + "): mañana <b>" +
        Math.round(am.s / k) + "/" + Math.round(am.d / k) + "</b>, tarde <b>" +
        Math.round(at.s / k) + "/" + Math.round(at.d / k) + "</b>. ";
    }
    out.ult = Math.round(mS[mS.length - 1].v) + "/" + Math.round(mD[mD.length - 1].v);
    return out;
  }

  /* ==================== VARIABILIDAD: NOCHE Y MAÑANA (v340) ====================
     2-oct-2026. Carlos: «podemos ofrecer una correlación entre reloj (noche) y
     banda (puntual en la mañana). Si mejora la noche, ha mejorado la mañana…
     o si hay algo raro». Y luego: «una gráfica que aunque dé el dato y no se
     relacione veamos si las líneas siguen caminos similares y con color decir
     cómo fue el día».
     Las dos escalas no se parecen (reloj 45-60 ms; banda 20-110), así que
     cada una se pinta contra SU PROPIA normalidad: % sobre la mediana de los
     14 días anteriores (hacen falta 4 para tener base). La mañana es la
     variabilidad SIN latidos cortos del ECG de reposo, antes de las 12:00.
     Cada día cae en una de cuatro casillas (±5 % es «igual»). */
  var VFC_CASILLAS = {
    bien:  { n: "Noche y mañana mejor", color: "#d5ecd9", txt: "recuperado de verdad" },
    mal:   { n: "Noche y mañana peor", color: "#f5d3cd", txt: "cansancio o algo que empieza: día suave" },
    raro:  { n: "Noche mejor, mañana peor", color: "#fae3b8", txt: "lo raro: algo pasó al despertar (estrés, postura, medicación)" },
    noche: { n: "Noche peor, mañana mejor", color: "#d6e2f1", txt: "mala noche puntual, el cuerpo bien" }
  };
  /* `corte` (v548): desde esa fecha la normal solo cuenta días desde esa fecha. Lo
     usa la mañana, que se reinició con el protocolo del 6-oct (como la revisión de
     la mañana). Los días anteriores al corte se calculan como siempre. */
  function vfcRelativa(serieTodo, desde, hasta, corte) {
    var out = [];
    serieTodo.forEach(function (p, i) {
      if (p.f < desde || p.f > hasta) return;
      var ini = U.sumarDias(p.f, -14), prev = [];
      if (corte && p.f >= corte && ini < corte) ini = corte;
      for (var j = 0; j < i; j++) if (serieTodo[j].f >= ini && serieTodo[j].f < p.f) prev.push(serieTodo[j].v);
      if (prev.length < 4) return;
      prev.sort(function (a, b) { return a - b; });
      var m = prev.length % 2 ? prev[(prev.length - 1) / 2] : (prev[prev.length / 2 - 1] + prev[prev.length / 2]) / 2;
      if (!(m > 0)) return;
      out.push({ f: p.f, v: Math.round((p.v / m - 1) * 1000) / 10, crudo: p.v, base: m });
    });
    return out;
  }
  /* LA MAÑANA DE CADA DÍA (v548, 15-oct-2026). Carlos: la casilla del 15-oct salía
     sin mañana. Hasta el 10-oct, el primer ECG Analysis antes de las 12:00. Desde el
     11-oct (ECG_PROPIO_DESDE), el primer Sensor Logger SENTADO antes de las 12:00:
     sin `ortostatico` (la prueba de los miércoles es tumbado y de pie), sin `ruido`
     ni `ecg_error` y de 120 s o más (el 13-oct hubo uno de 67 s a las 07:34 que se
     paró y se repitió a las 07:36: vale el de las 07:36). Si ese día no hay ninguno,
     el primer ECG Analysis antes de las 12:00. Es la misma medida —variabilidad sin
     latidos cortos, sentado— y va en la misma serie, como en la revisión. */
  /* v551: la NOCHE también. Carlos: «quiero que la app use la misma noche que la
     revisión». La revisión no sigue una cuenta fija (su normal de la noche fue 56,
     54, 52, 51, 54 y 56 del 10 al 15-oct), pero contando la normal de la noche desde
     el 6-oct salen sus mismos colores esos seis días (rojo 10, 11 y 15; ámbar 13;
     sin casilla 12 y 14). El dato de la noche es el mismo (el hrv de intervals). */
  var VFC_MANANA_BASE_DESDE = "2026-10-06";   // la normal de noche y mañana cuenta desde el reinicio del protocolo
  function vfcMananaEcg() {
    var porDia = {}, ponPrimero = function (x) {
      if (!x.h || x.h >= "12:00") return;
      var n = parseFloat(x.rmssd_limpio);
      if (isNaN(n) || n <= 0) return;
      if (!porDia[x.f] || x.h < porDia[x.f].h) porDia[x.f] = { h: x.h, v: n };   // el primero de la mañana
    };
    ((SensorLogger.datos && SensorLogger.datos.registros) || []).forEach(function (x) {
      if (x.f < ECG_PROPIO_DESDE || x.ortostatico || x.ruido || x.ecg_error || (x.dur_s || 0) < 120) return;
      ponPrimero(x);
    });
    var conSL = {};
    Object.keys(porDia).forEach(function (f) { conSL[f] = true; });
    registrosEcg().forEach(function (x) {
      if (x.revisar || conSL[x.f]) return;           // el Sensor Logger del día manda
      ponPrimero(x);
    });
    return Object.keys(porDia).sort().map(function (f) { return { f: f, v: porDia[f].v }; });
  }
  function casillaVfc(n, m) {
    var dn = n > 5 ? 1 : (n < -5 ? -1 : 0), dm = m > 5 ? 1 : (m < -5 ? -1 : 0);
    if (dn > 0 && dm > 0) return "bien";
    if (dn < 0 && dm < 0) return "mal";
    if (dn > 0 && dm < 0) return "raro";
    if (dn < 0 && dm > 0) return "noche";
    return null;
  }
  function tarjetaVfcNocheManana() {
    var v = ventanaDe("vfcnm");
    var noche = vfcRelativa(serieSalud("vfc", { desde: U.sumarDias(v.desde, -20), hasta: v.hasta }), v.desde, v.hasta, VFC_MANANA_BASE_DESDE);
    var manana = vfcRelativa(vfcMananaEcg(), v.desde, v.hasta, VFC_MANANA_BASE_DESDE);
    var porM = {}; manana.forEach(function (p) { porM[p.f] = p; });
    var pares = [], bandas = [], cuenta = { bien: 0, mal: 0, raro: 0, noche: 0, igual: 0 };
    noche.forEach(function (p) {
      var q = porM[p.f];
      if (!q) return;
      pares.push([p.v, q.v]);
      var c = casillaVfc(p.v, q.v);
      if (c) bandas.push({ desde: p.f, hasta: U.sumarDias(p.f, 1), color: VFC_CASILLAS[c].color });
      cuenta[c || "igual"]++;
    });
    var cuerpo;
    if (!noche.length && !manana.length) {
      cuerpo = sinDatos("Todavía no hay base", "Cada línea necesita 4 días anteriores para saber qué es lo normal en ti.");
    } else {
      cuerpo = grafica({
        desde: v.desde, hasta: v.hasta, alto: 110, arriba: "% sobre tu normal", unidadTip: "%",
        alt: "Variabilidad de la noche y de la mañana, contra su normalidad", par: ["noche", "mañana"],
        lineasH: [{ v: 0, color: "#c9d3dc", etq: "tu normal" }],
        bandas: bandas,
        series: [{ pts: noche, color: "#2f5c8a", ancho: 1.6, soloPuntos: noche.length < 3 },
                 { pts: manana, color: "#b3402f", ancho: 1.6, soloPuntos: manana.length < 3 }]
      }) + leyenda([{ n: "noche (reloj)", color: "#2f5c8a" }, { n: "mañana (banda, sin cortos)", color: "#b3402f" }]);
      cuerpo += '<div class="vfc-casillas">' + ["bien", "mal", "raro", "noche"].map(function (k) {
        return '<span><i style="background:' + VFC_CASILLAS[k].color + '"></i><b>' + cuenta[k] + "</b> " +
          U.esc(VFC_CASILLAS[k].n) + "<small>" + U.esc(VFC_CASILLAS[k].txt) + "</small></span>";
      }).join("") + "</div>";
    }
    var nota = "";
    if (pares.length >= 14) {
      var mx = 0, my = 0; pares.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= pares.length; my /= pares.length;
      var sxy = 0, sxx = 0, syy = 0;
      pares.forEach(function (p) { sxy += (p[0] - mx) * (p[1] - my); sxx += Math.pow(p[0] - mx, 2); syy += Math.pow(p[1] - my, 2); });
      var r = (sxx && syy) ? sxy / Math.sqrt(sxx * syy) : 0;
      nota = "En " + pares.length + " días con las dos medidas, la relación entre noche y mañana es <b>" + num(r, 2) +
        "</b> (" + (Math.abs(r) < 0.2 ? "ninguna: van cada una por su lado" : Math.abs(r) < 0.5 ? "floja" : "clara") +
        (r < -0.2 ? ", y al revés" : "") + "). ";
    } else {
      nota = pares.length + (pares.length === 1 ? " día" : " días") + " con las dos medidas: hacen falta unos 14 para ver si se relacionan. " +
        "Mientras, se mira si las líneas van por el mismo camino y el color de cada día. ";
    }
    nota += (cuenta.igual ? cuenta.igual + (cuenta.igual === 1 ? " día sin cambio claro (en blanco). " : " días sin cambio claro (en blanco). ") : "") +
      "La mañana cuenta solo si el ECG es sentado: recostado sale muchísimo más alta y no es comparable.";
    return tarjetaEvo("Variabilidad: noche y mañana", null, null,
      "Cada línea contra su propia normalidad. El color del fondo dice cómo fue el día.",
      mandoEvo("vfcnm") + tramoEvo("vfcnm") + cuerpo, nota);
  }

  /* LA LÍNEA FINA Y LA GRUESA · 18-nov-2026
     Carlos: «en la gráfica de estrés podemos poner la media como hacemos en
     peso… de hecho se podía hacer en todas las gráficas que tengan picos».
     En el peso ya se hacía: gris lo que marcó la báscula cada día y azul grueso
     su media de 7. Las demás enseñaban O una O la otra según el tramo, así que
     en corto se veía el diente de sierra sin la tendencia, y en largo la
     tendencia sin los picos, que es donde está el aviso.
     `conMedia` devuelve las dos series para una sola: la cruda en su color
     clarito y la media de 7 días gruesa encima. Con menos de 10 puntos no hay
     media que valga y devuelve sólo la cruda. */
  function conMedia(pts, colorCrudo, color, dias) {
    if (!pts || !pts.length) return [];
    if (pts.length < 10) return [{ pts: pts, color: color, ancho: 1.3 }];
    return [{ pts: pts, color: colorCrudo, ancho: 0.8, marcarUltimo: false },
            { pts: mediaMovilDias(pts, dias || 7), color: color, ancho: 1.6 }];
  }

  function mediaMovilDias(serie, n) {
    var out = [];
    for (var i = 0; i < serie.length; i++) {
      var s = 0, c = 0;
      for (var j = i; j >= 0; j--) {
        if (diasEntre(serie[j].f, serie[i].f) >= n) break;
        s += serie[j].v; c++;
      }
      out.push({ f: serie[i].f, v: s / c });
    }
    return out;
  }

  /* la grasa por cinta, recalculada en cada día con cintura o cuello nuevos */
  function serieGrasaCinta(v) {
    var fechas = {}, out = [];
    serieApp("cintura", v).forEach(function (p) { fechas[p.f] = 1; });
    serieApp("cuello", v).forEach(function (p) { fechas[p.f] = 1; });
    Object.keys(fechas).sort().forEach(function (f) {
      var g = grasaPorCinta(f);
      if (g && g.fecha === f) out.push({ f: f, v: g.pct });
    });
    return out;
  }

  /* Vatios por kilo: la MEJOR sesión de cada mes, no todas.
     La nube de todas las sesiones no dice nada —un rodaje suave y unas series
     caen en el mismo sitio—; el techo del mes sí: sube si mejora la forma o
     baja el peso, y es lo que el test de FTP confirmará. */
  function serieWkgMensual(v) {
    var mejor = {};
    [Historico.datos, Salud.datos].forEach(function (src) {
      if (!src || !src.actividades) return;
      src.actividades.forEach(function (a) {
        var f = String(a.fecha || "").slice(0, 10);
        if (f < v.desde || f > v.hasta) return;
        if (typeof a.w_kg !== "number" || !a.w_kg) return;
        var mins = a.min_mov || a.min_total || 0;
        if (mins && mins < 20) return;                     // sesiones muy cortas, fuera
        var mes = f.slice(0, 7);
        if (!mejor[mes] || a.w_kg > mejor[mes].v) mejor[mes] = { f: f, v: a.w_kg };
      });
    });
    var out = [];
    Object.keys(mejor).sort().forEach(function (m) { out.push(mejor[m]); });
    return out;
  }

  /* carga real de cada semana frente al objetivo de la rampa */
  /* La rampa entera, no solo el tramo elegido: es el plan, y se mira completo.
     Las semanas que aún no han empezado salen solo como objetivo. */
  function seriesCargaSemanal() {
    /* LA RAMPA ENTERA, NO SÓLO LAS SEMANAS ESCRITAS A MANO.
       Antes se recorría `P.rampa`, que llega a la semana 13 y se acaba el 21 de
       diciembre: el gráfico se paraba ahí aunque la rampa siga. Desde el 23 de
       septiembre `peldano()` calcula el crucero semana a semana —28 puntos por
       semana de construcción, descarga cada cuarta, techo 700— así que la rampa
       existe hasta julio de 2027 y el dibujo no la enseñaba.
       Ahora se recorren las RAMPA_SEMANAS que se proyectan, exactamente igual
       que hace `calendarioRampa()`. Y el día que se escriban más semanas a mano
       en plan.js, el gráfico las coge solo: `peldano()` da preferencia a lo
       escrito y sólo calcula a partir de donde se acaba.
       (Carlos, 24-sep-2026: «puede abarcar hasta junio este gráfico y luego se
       actualizará cuando añadamos más semanas?».) */
    var reales = [], objetivos = [], hoy = U.hoyISO();
    var f = P.rampa[0].desde, hasta;
    for (var i = 0; i < RAMPA_SEMANAS; i++) {
      /* lo que pedía El Plan de verdad en ese hueco (la cola del pase), no la
         rampa original: es contra eso contra lo que se mide lo hecho */
      var ixS = idxHueco({ i: i, desde: f }), p = peldano(ixS);
      /* la semana 1 son diez días, no siete: arrancó un viernes */
      var dias = (i === 0) ? (diasEntre(P.rampa[0].desde, P.rampa[0].hasta) + 1) : 7;
      hasta = U.sumarDias(f, dias - 1);
      objetivos.push({ f: f, v: cargaHueco(ixS, i), n: p.n });
      if (f <= hoy) {
        var c = cargaSemana(f, hasta < hoy ? hasta : hoy);
        if (c !== null) reales.push({ f: f, v: c, n: p.n });
      }
      f = U.sumarDias(hasta, 1);
    }
    return { reales: reales, objetivos: objetivos,
             desde: P.rampa[0].desde, hasta: f };
  }

  /* ---------- el dibujo ----------
     SVG a mano, sin librerías: una rejilla, las bandas, las líneas y el último
     punto marcado. El viewBox escala solo al ancho del móvil. */
  /* ======================= LA VFC COMO LA ENSEÑA EL RELOJ =======================
     Pedido por Carlos el 22-sep-2026: «la VFC se podría representar así, con
     media y bandas; estoy acostumbrado a este formato».

     Son tres cosas encima del mismo dibujo:
       · la FRANJA gris — lo que es normal EN ÉL, no en la población;
       · un PUNTO por día con la media de 7 noches, coloreado según caiga dentro
         o fuera de la franja;
       · la LÍNEA DE GUIONES con la VFC de cada noche, que es el dato crudo del
         que sale todo lo demás.

     La franja no viene dada por ninguna fuente: se calcula aquí. Es el rango
     central —del percentil 25 al 75— de las últimas VFC_VENTANA noches. Con
     120 días sale lo mismo que enseña el reloj: comprobado contra su pantalla
     del 14-sep-2026, que decía media de 7 días 48 ms y referencia 50-62 ms;
     aquí salen 48,3 ms y 50-60. Con 60 o 90 días la franja queda un par de
     milisegundos más estrecha.

     El umbral del rojo también está medido contra esa misma pantalla: el reloj
     puso rojo el 16, 17 y 18 de septiembre —donde la media caía al 93 % y al
     92 % del suelo de la franja— y naranja el 13, 14 y 15, que se quedaban en
     el 95-97 %. El corte en 0,94 los separa a todos. */
  var VFC_VENTANA = 120;        // noches que miran atrás para decidir qué es normal en él
  var VFC_MINIMO = 40;          // por debajo de tantas noches no se pinta franja: mentiría
  var VFC_ROJO = 0.94;          // del suelo de la franja para abajo, ya no es «desequilibrada»
  var VFC_VERDE = "#4a9e5c", VFC_NARANJA = "#e08a2e", VFC_ROJO_C = "#c0392b";

  /* EL INTERRUPTOR DE LAS NOCHES (22-sep-2026, Carlos: «me falta la línea de
     medias nocturnas»). Y tenía razón, aunque estuviera escrita: se dibujaba
     sola sólo hasta los 100 días, y las dos gráficas ABREN más arriba —
     Evolución en 6 meses y la emergente en 1 año—, así que en la pantalla que
     se ve al entrar no salía nunca.
     Arreglarlo subiendo el límite habría sido peor: a un año son trescientas
     rayas y tapan la franja, que es lo que hay que mirar. Así que se hace como
     en el reloj: un botón que la enseña y la esconde, y que recuerda lo que
     elegiste. `null` significa «decide tú», que es lo de antes. */
  var VFC_NOCHES = null;
  var M12_SEM = 4;                // semanas que enseña «Lo que mira el aviso M12»          // null = automático · true = siempre · false = nunca

  function tocanNoches(dias) {
    if (VFC_NOCHES !== null) return VFC_NOCHES;
    return dias <= 100;
  }

  function botonNoches(dias, etq) {
    var puesto = tocanNoches(dias);
    return '<button type="button" class="evo-r noches-vfc' + (puesto ? " activo" : "") +
      '" data-noches="1">' + (puesto ? "Ocultar" : "Ver") + " " + (etq || "las medias nocturnas") + "</button>";
  }

  /* la mediana de los N puntos anteriores a una fecha, de una serie {f,v}:
     la misma idea que la base del M12 (29-oct-2026), pero para series que no
     son un dato por noche, como el peso. */
  function medianaPrevia(serie, fecha, n) {
    var vals = serie.filter(function (p) { return p.f < fecha && typeof p.v === "number"; })
                     .map(function (p) { return p.v; });
    if (vals.length < Math.min(4, n)) return null;
    vals = vals.slice(-n).sort(function (a, b) { return a - b; });
    var h = Math.floor(vals.length / 2);
    return vals.length % 2 ? vals[h] : (vals[h - 1] + vals[h]) / 2;
  }

  function percentilOrd(v, p) {
    if (!v.length) return null;
    var idx = (v.length - 1) * p / 100, a = Math.floor(idx), b = Math.min(a + 1, v.length - 1);
    return v[a] + (v[b] - v[a]) * (idx - a);
  }

  /* Devuelve, por cada día del tramo pedido, la franja y la media de 7 noches
     ya clasificada. `diario` tiene que venir CON COLA: los VFC_VENTANA días
     anteriores al tramo, o los primeros meses saldrían sin franja. */
  /* La misma cuenta vale para cualquier medida que se lea «dentro o fuera de
     lo normal en mí»: la VFC y, desde el 22-sep-2026, la nota de sueño. Lo
     único que cambia es de dónde sale la media de 7 días —la VFC tiene la suya
     ya calculada en `vfc7` y la nota no— y hacia dónde es peor: en las dos
     bajar es peor, así que por ahora no hace falta más. */
  function vfcConFranja(diario, desde, hasta, campoMedia7, peor) {
    var porFecha = {}, fechas = [];
    diario.forEach(function (p) {
      if (typeof p.v === "number" && p.v > 0) { porFecha[p.f] = p.v; fechas.push(p.f); }
    });
    if (!fechas.length) return null;

    var sup = [], inf = [], puntos = [], f = desde;
    var tope = hasta < fechas[fechas.length - 1] ? hasta : fechas[fechas.length - 1];
    var guardas = 0;
    while (f <= tope && guardas++ < 4000) {
      /* media de 7 noches: la de intervals cuando existe, y si no la de aquí.
         Se prefiere la suya para que dos sitios de la app no digan dos números
         distintos del mismo día. */
      var m7 = campoMedia7 === null ? null : valorDia(campoMedia7 || "vfc7", f);
      if (!(typeof m7 === "number" && m7 > 0)) {
        var v7 = [], i;
        for (i = 0; i < 7; i++) {
          var k = U.sumarDias(f, -i);
          if (porFecha[k] !== undefined) v7.push(porFecha[k]);
        }
        m7 = v7.length >= 4 ? v7.reduce(function (a, b) { return a + b; }, 0) / v7.length : null;
      }

      var ventana = [];
      for (var j = 1; j <= VFC_VENTANA; j++) {
        var k2 = U.sumarDias(f, -j);
        if (porFecha[k2] !== undefined) ventana.push(porFecha[k2]);
      }
      if (ventana.length >= VFC_MINIMO) {
        ventana.sort(function (a, b) { return a - b; });
        var lo = percentilOrd(ventana, 25), hi = percentilOrd(ventana, 75);
        inf.push({ f: f, v: lo });
        sup.push({ f: f, v: hi });
        if (m7 !== null) {
          /* con «peor: sube» (tensión, respiración…) lo malo es pasarse del
             techo de la franja, no quedarse corto del suelo: al revés que la
             VFC, donde lo malo es quedarse corto. */
          var estado = peor === "sube"
            ? (m7 <= hi ? "verde" : (m7 <= hi * (2 - VFC_ROJO) ? "naranja" : "rojo"))
            : (m7 >= lo ? "verde" : (m7 >= lo * VFC_ROJO ? "naranja" : "rojo"));
          puntos.push({ f: f, v: m7, e: estado });
        }
      } else if (m7 !== null) {
        puntos.push({ f: f, v: m7, e: "gris" });
      }
      f = U.sumarDias(f, 1);
    }
    if (!puntos.length) return null;
    return { sup: sup, inf: inf, puntos: puntos };
  }

  /* cuántos píxeles de ancho tiene de verdad el hueco donde va la gráfica:
     `main` topa en 1100 y se come 14 de padding por lado, y la tarjeta otros
     14; la caja de una emergente topa en 640 y se come 18 por lado. */
  function anchoCaja(tipo) {
    var w = (typeof window !== "undefined" && window.innerWidth) || 560;
    if (tipo === "modal") return Math.min(w, 640) - 36;
    return Math.min(w, 1100) - 56;
  }

  function grafica(o) {
    /* el margen derecho guarda sitio para los números de la escala: si no,
       el punto del último dato se les monta encima */
    /* EL LIENZO SE HACE A LA MEDIDA DE LA CAJA, y ésta es la razón.
       El SVG se estira hasta el ancho que le deje el CSS, y al estirarse
       arrastra TODO lo que lleva dentro, letra incluida. Mientras todas las
       gráficas midieron 520 px eso daba igual, porque todas se estiraban lo
       mismo; en cuanto una se llevó 760, su letra salió un 46 % más gorda que
       la del resto de la página. (Carlos, 24-sep-2026.)
       Así que el lienzo no es fijo: se calcula para que la proporción
       píxel/unidad sea siempre 1,625, el ancho que dé la caja. Una gráfica de
       toda la tarjeta y otra dentro de una emergente salen con la misma letra,
       y la letra es la misma que tenían las de 520 px de antes.
       Por debajo de 520 px de caja —el móvil— se deja el lienzo de siempre:
       ahí la letra ya se agrandaba con el estirón y está bien así. */
    var disp = o.ancho || anchoCaja(o.caja);
    var W = disp > 520 ? Math.round(disp / 1.625) : 320;
    var H = o.alto || 108;
    var L = 2, R = (o.escala === false ? 2 : 17), T = 10, B = 14;
    var series = (o.series || []).filter(function (s) { return s.pts && s.pts.length; });
    if (!series.length) return "";

    /* La escala se hace con los percentiles 2 y 98, no con el mínimo y el máximo:
       una noche suelta de 18,9 h aplastaba el resto de la gráfica contra el suelo. */
    /* DOS EJES EN UN MISMO DIBUJO (Carlos, 2-oct-2026): «esta gráfica de peso, al
       tener la masa magra, no se ve la bajada de 3 kg en dos semanas, que es lo
       relevante; podemos hacer doble eje y escala». Tenía razón: el peso anda por
       99 y la masa magra por 66, así que la escala abarcaba 33 kg y los 3 kg de
       bajada quedaban en una raya plana.
       Una serie con `eje2:true` se mide con su propia escala. Y la segunda escala
       NO es libre: se le da EL MISMO RECORRIDO que la primera, centrado en sus
       datos, para que una bajada de un kilo tenga la misma pendiente en las dos
       líneas. Si cada eje llevara su propio recorrido, dos líneas paralelas en el
       dibujo podrían ser una bajada de 3 kg y otra de 300 g: eso no es comparar,
       es decorar. */
    var series2 = series.filter(function (x) { return x.eje2; });
    var series1 = series.filter(function (x) { return !x.eje2; });
    if (!series1.length) { series1 = series; series2 = []; }
    /* con dos escalas hay números a los dos lados: el margen izquierdo deja de
       ser un pellizco de 2 px y se abre para que quepan */
    /* `mismosMargenes` (v535): una fila de doble eje dentro de un panel que se
       lee por columnas no puede mover sus bordes, o la misma fecha caería en
       otra x que en las filas de al lado. */
    if (series2.length && !o.mismosMargenes) { L = 24; R = 26; }

    var todos = [];
    series1.forEach(function (s) { s.pts.forEach(function (p) { todos.push(p.v); }); });
    /* La franja cuenta para la escala: si no, la banda de referencia se salía
       por arriba y se veía cortada justo donde hay que mirar. */
    (o.franja ? (Array.isArray(o.franja) ? o.franja : [o.franja]) : []).forEach(function (fr) {
      (fr.sup || []).forEach(function (p) { todos.push(p.v); });
      (fr.inf || []).forEach(function (p) { todos.push(p.v); });
    });
    todos.sort(function (a, b) { return a - b; });
    function pct(q) { return todos[Math.min(todos.length - 1, Math.max(0, Math.round((todos.length - 1) * q)))]; }
    var min = pct(0.02), max = pct(0.98);
    var e1lo = min, e1hi = max;            // los extremos del eje 1, para el doble eje
    if (o.min !== undefined && o.min < min) min = o.min;
    if (o.max !== undefined && o.max > max) max = o.max;
    /* EL «+» DEL TOPE, DESPUÉS DE APLICAR `min` Y `max` Y SÓLO MIRANDO ARRIBA.
       Se calculaba antes, y además contaba también el recorte de abajo: en la
       carga semanal, con `min:0` puesto, no se recortaba nada y el eje ponía
       «700+» igual, diciendo que había barras más altas fuera del dibujo.
       No las había. El «+» sólo adorna el rótulo de arriba, así que sólo puede
       significar una cosa: que por arriba queda algo fuera. */
    var recortados = max < todos[todos.length - 1];
    if (max - min < 0.5) {
      /* v534: con todo a 0 y `min:0` el eje iba de −0,5 a 0,5 («latidos
         adelantados»). Si hay suelo puesto, se abre solo hacia arriba. */
      if (o.min !== undefined && min - 0.5 < o.min) { min = o.min; max = Math.max(max, o.min) + 1; }
      else { max += 0.5; min -= 0.5; }
    }
    /* `spanMin`: el recorrido mínimo del eje, en unidades de la medida. Sin él,
       tres kilos de bajada ocupan la caja entera y cada pesada con medio kilo de
       agua parece un terremoto. Con él, la bajada se ve y el ruido no manda. */
    if (o.spanMin && max - min < o.spanMin) {
      var falta = (o.spanMin - (max - min)) / 2;
      min -= falta; max += falta;
    }
    var minD = min, maxD = max;                    // los extremos rotulados
    var pad = (max - min) * 0.12; min -= pad; max += pad;

    /* la segunda escala: mismo recorrido, centrada en SUS datos */
    var min2 = 0, max2 = 1, minD2 = 0, maxD2 = 0;
    if (series2.length) {
      /* UNA BANDA ARRIBA Y OTRA ABAJO (2-oct-2026, segunda vuelta). El primer
         intento daba a cada eje el mismo recorrido pero CENTRADO EN SUS DATOS, y
         Carlos lo vio en cuanto lo publicó: «no queda claro». Normal — centradas,
         las dos líneas caían en la misma franja del medio, montadas una sobre
         otra, y daba igual que los números fueran correctos.
         Los extremos del eje son lo que coloca cada línea, así que se eligen para
         eso: el eje 1 se cuelga de su dato más alto (banda de arriba) y el eje 2
         se apoya en su dato más bajo (banda de abajo). Entre las dos queda un
         hueco de un cuarto de la altura.
         El recorrido sigue siendo EL MISMO en los dos, que es lo que permite
         comparar pendientes. Y sale de que ninguna banda pase del 38 % de la
         altura: así el dibujo nunca exagera el ruido del día, y por eso aquí no
         hace falta `spanMin` —esa regla es para las gráficas de un solo eje. */
      var t2 = [];
      series2.forEach(function (x) { x.pts.forEach(function (p) { t2.push(p.v); }); });
      t2.sort(function (a, b) { return a - b; });
      var pct2 = function (q) { return t2[Math.min(t2.length - 1, Math.max(0, Math.round((t2.length - 1) * q)))]; };
      var e2lo = pct2(0.02), e2hi = pct2(0.98);
      var S = Math.max((e1hi - e1lo) / 0.38, (e2hi - e2lo) / 0.38, 5);
      max = e1hi + S * 0.05; min = max - S;                   // el peso, arriba
      min2 = e2lo - S * 0.05; max2 = min2 + S;                // la magra, abajo
      /* con dos ejes se rotulan LOS EXTREMOS DEL EJE, no los del dato: son las
         dos esquinas de la caja y es lo que de verdad mide cada lado */
      minD = min; maxD = max; minD2 = min2; maxD2 = max2;
      recortados = max < todos[todos.length - 1];
    }

    /* El eje empieza donde empiezan los datos: si no, se ven medias gráficas vacías */
    var priF = null, ultF = null;
    series.forEach(function (s) {
      var a = s.pts[0].f, b = s.pts[s.pts.length - 1].f;
      if (!priF || a < priF) priF = a;
      if (!ultF || b > ultF) ultF = b;
    });
    /* `ajustarIni:false` apaga esto. Hace falta cuando varias gráficas se
       apilan para leerse POR COLUMNAS: si cada fila empieza donde empiezan SUS
       datos, cada fila tiene un eje distinto y la misma fecha cae en una x
       distinta en cada una — o sea, la columna no existe. Lo vio Carlos el
       5-oct-2026 en el panel de la noche: la saturación sólo tiene 15 noches
       (la pulsioximetría se activó el 17-sep) y esas 15 noches se estiraban a
       lo ancho de los seis meses, de modo que el 2 de octubre caía al 82 % del
       ancho mientras en las demás filas caía al 98 %. */
    if (o.ajustarIni !== false && priF && priF > o.desde) o.desde = priF;
    if (o.ajustarFin !== false && ultF && ultF < o.hasta && diasEntre(ultF, o.hasta) > 30) o.hasta = ultF;

    var t0 = U.desdeISO(o.desde).getTime(), t1 = U.desdeISO(o.hasta).getTime();
    if (t1 <= t0) t1 = t0 + 86400000;
    var diasEje = Math.round((t1 - t0) / 86400000);
    /* Con la rampa entera el tramo va de septiembre de 2026 a julio de 2027:
       290 días, por debajo de los 300 que encendían el formato largo, así que
       el eje ponía «18 septiembre … 5 julio» sin decir de qué año era cada uno.
       Cambiar de año civil basta para que haga falta decirlo. */
    var cruzaAno = new Date(t0).getFullYear() !== new Date(t1).getFullYear();
    function rotuloFecha(f) {
      var d = U.desdeISO(f);
      if (diasEje > 300) return MES_CORTO[d.getMonth()] + " " + d.getFullYear();
      if (cruzaAno) return U.etiquetaFecha(f) + " " + d.getFullYear();
      return U.etiquetaFecha(f);
    }
    function X(f) {
      var x = L + (W - L - R) * ((U.desdeISO(f).getTime() - t0) / (t1 - t0));
      return x < L ? L : (x > W - R ? W - R : x);
    }
    function Y(v) {
      var y = T + (H - T - B) * (1 - (v - min) / (max - min));
      return y < T ? T : (y > H - B ? H - B : y);   // lo que se sale de escala se recorta al borde
    }
    function xy(p) { return X(p.f).toFixed(1) + "," + Y(p.v).toFixed(1); }
    function Y2(v) {
      var y = T + (H - T - B) * (1 - (v - min2) / (max2 - min2));
      return y < T ? T : (y > H - B ? H - B : y);
    }
    function xy2(p) { return X(p.f).toFixed(1) + "," + Y2(p.v).toFixed(1); }

    /* la serie que se lee al pasar el dedo: la marcada, o la línea más poblada */
    var princ = null, sec = null;
    /* Si el gráfico es una pareja —alta y baja, báscula y cinta— las dos se leen
       juntas: enseñar solo una mitad de la tensión no dice nada. */
    if (o.par && series.length > 1 && series[0].pts && series[0].pts.length &&
        series[1].pts && series[1].pts.length) { princ = series[0]; sec = series[1]; }
    /* `o.tipPar`: la pareja que lee el globo, cuando no son las dos primeras
       líneas dibujadas (la tensión: el globo dice la media del día, alta y
       baja, y las líneas son mañana, tarde y medias de 7 días). 1-oct-2026. */
    if (o.tipPar && o.tipPar[0].length && o.tipPar[1].length) { princ = { pts: o.tipPar[0] }; sec = { pts: o.tipPar[1] }; }
    if (!princ) series.forEach(function (x) { if (x.tip) princ = x; });
    if (!princ) series.forEach(function (x) { if (!x.barras && (!princ || x.pts.length > princ.pts.length)) princ = x; });
    if (!princ) princ = series[0];

    function serial(ps) { return ps.map(function (x) { return x.f + ":" + x.v; }).join(","); }

    /* `o.clase` deja agrandar UNA gráfica sin tocar las dieciséis: el ancho vive
       en el CSS de `.evo-svg`, que es común a todas. (Carlos, 24-sep-2026.) */
    var s = '<svg class="evo-svg" viewBox="0 0 ' + W + " " + H + '"' +
      ' data-esc="' + [t0, t1, min, max, W, H, L, R, T, B].join("|") + '"' +
      /* el globo dice el año cuando el tramo pasa de los diez meses: con la
         rampa llegando a julio de 2027, «5 octubre» a secas no dice cuál */
      ' data-ano="' + (diasEje > 300 || cruzaAno ? 1 : 0) + '"' +
      ' data-uni="' + U.esc(o.unidadTip || o.arriba || "") + '"' +
      (sec ? ' data-pts2="' + serial(sec.pts) + '"' +
             ' data-lab1="' + U.esc((o.par && o.par[0]) || "") + '"' +
             ' data-lab2="' + U.esc((o.par && o.par[1]) || "") + '"' : "") +
      ' data-pts="' + serial(princ.pts) + '"' +
      ' role="img" aria-label="' + U.esc(o.alt || "") + '">';

    (o.bandas || []).forEach(function (b) {
      var x0 = Math.max(L, X(b.desde)), x1 = Math.min(W - R, X(b.hasta));
      if (x1 <= x0) return;
      s += '<rect x="' + x0.toFixed(1) + '" y="' + T + '" width="' + (x1 - x0).toFixed(1) +
        '" height="' + (H - T - B) + '" fill="' + (b.color || "#eef1f0") + '"/>';
      /* la etiqueta de la banda va arriba: abajo chocaba con las fechas */
      if (b.etq && (x1 - x0) > 26) s += '<text x="' + ((x0 + x1) / 2).toFixed(1) + '" y="' + (T + 7) +
        '" text-anchor="middle" font-size="8" fill="#667a70">' + U.esc(b.etq) + "</text>";
    });

    /* LA FRANJA DE REFERENCIA — el «valor normal en ti» pintado como zona y no
       como una raya. Es como lo enseña el reloj y como Carlos está acostumbrado
       a leerlo: no importa el número, importa si el punto cae dentro o fuera.
       Va la primera, debajo de todo, para que las líneas se vean encima. */
    (o.franja ? (Array.isArray(o.franja) ? o.franja : [o.franja]) : []).forEach(function (fr) {
      if ((fr.sup || []).length <= 1) return;
      var sup = fr.sup, inf = fr.inf || [];
      var arriba = sup.map(function (p) { return X(p.f).toFixed(1) + "," + Y(p.v).toFixed(1); });
      var abajo = inf.slice().reverse().map(function (p) { return X(p.f).toFixed(1) + "," + Y(p.v).toFixed(1); });
      s += '<polygon points="' + arriba.concat(abajo).join(" ") + '" fill="' +
           (fr.color || "#dfe4e2") + '" opacity="' + (fr.opacidad || 0.75) + '"/>';
    });

    (o.lineasH || []).forEach(function (l) {
      var y = Y(l.v).toFixed(1);
      s += '<line x1="' + L + '" y1="' + y + '" x2="' + (W - R) + '" y2="' + y +
        '" stroke="' + (l.color || "#cfd8d4") + '" stroke-width="1" stroke-dasharray="3 3"/>';
      /* a la izquierda: a la derecha están los números de la escala */
      if (l.etq) s += '<text x="' + (L + 2) + '" y="' + (Y(l.v) - 2).toFixed(1) +
        '" font-size="8" fill="#667a70">' + U.esc(l.etq) + "</text>";
    });

    /* ANCHO DE LAS BARRAS: UNO PARA TODAS LAS SERIES DEL MISMO DIBUJO.
       Antes cada serie calculaba el suyo con SUS puntos, así que en la carga
       semanal la serie del objetivo (catorce semanas) salía estrecha y la de
       lo hecho (una semana) cuatro veces más gorda: parecían dos cosas
       distintas cuando son la misma medida. El ancho se saca del hueco entre
       barras de la serie más poblada y lo usan todas. */
    var anBar = 0;
    (function () {
      var ref = null;
      series.forEach(function (x) { if (x.barras && (!ref || x.pts.length > ref.pts.length)) ref = x; });
      if (!ref) return;
      var sep = (W - L - R) / Math.max(8, ref.pts.length), i, huecos = [];
      for (i = 1; i < ref.pts.length; i++) huecos.push(X(ref.pts[i].f) - X(ref.pts[i - 1].f));
      if (huecos.length) {
        huecos.sort(function (a, b) { return a - b; });
        sep = huecos[Math.floor(huecos.length / 2)];          // la mediana, no la media
      }
      anBar = Math.max(3, Math.min(sep * 0.62, 26));
    })();

    series.forEach(function (se) {
      var Ys = se.eje2 ? Y2 : Y, xys = se.eje2 ? xy2 : xy;
      if (se.barras) {
        var an = anBar || Math.max(3, (W - L - R) / Math.max(8, se.pts.length * 2.2));
        se.pts.forEach(function (p) {
          var y = Ys(p.v), y0 = Ys(Math.max(se.eje2 ? min2 : min, 0));
          s += '<rect x="' + (X(p.f) - an / 2).toFixed(1) + '" y="' + Math.min(y, y0).toFixed(1) +
            '" width="' + an.toFixed(1) + '" height="' + Math.max(1, Math.abs(y0 - y)).toFixed(1) +
            '" fill="' + (se.colorDe ? se.colorDe(p.v) : se.color) +
            '" opacity="' + (se.opacidad || 1) + '"/>';
          /* Si detrás vienen más barras —lo hecho encima del objetivo— el techo
             de ésta se marca con una raya, o una semana que pase del objetivo
             lo taparía entero y se perdería justo la comparación. */
          if (se.techo) s += '<line x1="' + (X(p.f) - an / 2).toFixed(1) + '" y1="' + y.toFixed(1) +
            '" x2="' + (X(p.f) + an / 2).toFixed(1) + '" y2="' + y.toFixed(1) +
            '" stroke="' + se.techo + '" stroke-width="1.2" stroke-linecap="round"/>';
        });
        return;
      }
      if (se.pts.length > 1 && !se.soloPuntos) {
        /* los huecos no se unen con una recta: cinco meses sin pesarse no son una
           bajada lenta. El tramo sin datos va en guiones y con su propio punto. */
        var hueco = se.hueco || 21, tramos = [], cur = [];
        se.pts.forEach(function (p, i) {
          if (i && diasEntre(se.pts[i - 1].f, p.f) > hueco) { tramos.push(cur); cur = []; }
          cur.push(p);
        });
        tramos.push(cur);
        tramos.forEach(function (tr, i) {
          if (i) {
            var a = tramos[i - 1][tramos[i - 1].length - 1], b2 = tr[0];
            s += '<line x1="' + X(a.f).toFixed(1) + '" y1="' + Ys(a.v).toFixed(1) +
              '" x2="' + X(b2.f).toFixed(1) + '" y2="' + Ys(b2.v).toFixed(1) +
              '" stroke="' + se.color + '" stroke-width="1.2" stroke-dasharray="4 4" opacity=".5"/>';
          }
          if (tr.length > 1) {
            s += '<polyline points="' + tr.map(xys).join(" ") + '" fill="none" stroke="' + se.color +
              '" stroke-width="' + (se.ancho || 2) + '" stroke-linejoin="round" stroke-linecap="round"' +
              (se.guiones ? ' stroke-dasharray="5 4"' : "") + "/>";
          } else {
            s += '<circle cx="' + X(tr[0].f).toFixed(1) + '" cy="' + Ys(tr[0].v).toFixed(1) +
              '" r="' + (se.radio || 1.9) + '" fill="' + se.color + '"/>';
          }
        });
        if (tramos.length > 1) se.tuvoHuecos = true;
      }
      if (se.soloPuntos || se.pts.length === 1) {
        se.pts.forEach(function (p) {
          s += '<circle cx="' + X(p.f).toFixed(1) + '" cy="' + Ys(p.v).toFixed(1) +
            '" r="' + (se.radio || 1.9) + '" fill="' + se.color + '"/>';
        });
      }
      if (se.marcarUltimo !== false) {
        var u = se.pts[se.pts.length - 1];
        /* `colorPunto`: la línea puede ir clarita y el punto del último dato
           fuerte. Hace falta desde que debajo de la gráfica hay una línea
           cruda y una media móvil encima: el número de «Último» que sale en la
           tabla es el del dato de verdad, no el de la media, así que el punto
           tiene que estar en la línea cruda — y en ella se vería lavado.
           (24-sep-2026.) */
        s += '<circle cx="' + X(u.f).toFixed(1) + '" cy="' + Ys(u.v).toFixed(1) +
          '" r="2.4" fill="' + (se.colorPunto || se.color) + '" stroke="#fff" stroke-width="1"/>';
      }
    });

    /* los extremos, rotulados: una gráfica sin escala no dice nada */
    if (o.escala !== false && !series2.length) {
      /* v534 (Carlos, 12-oct): en el QTc salían «470» y «480,0» uno encima del
         otro, y «366,0» se metía bajo el punto de hoy. De 100 para arriba el
         decimal no dice nada y alarga el rótulo hacia el dato; y si una raya
         rotulada cae a menos de 9 px del extremo, el extremo no se rotula: la
         raya ya dice dónde está esa altura. */
      var numEje = function (x) { return num(x, Math.abs(x) >= 100 ? 0 : 1); };
      var cercaDeRaya = function (y) {
        return (o.lineasH || []).some(function (l) { return l.etq && Math.abs(Y(l.v) - y) < 9; });
      };
      if (!cercaDeRaya(Y(maxD)))
        s += '<text x="' + (W - 1) + '" y="' + (Y(maxD) + 1).toFixed(1) +
          '" text-anchor="end" font-size="7.5" fill="#9aa8a2">' + U.esc(numEje(maxD)) +
          (recortados ? "+" : "") + "</text>";
      if (!cercaDeRaya(Y(minD)))
        s += '<text x="' + (W - 1) + '" y="' + (Y(minD) - 1).toFixed(1) +
          '" text-anchor="end" font-size="7.5" fill="#9aa8a2">' + U.esc(numEje(minD)) + "</text>";
    }
    if (o.escala !== false && series2.length) {
      /* CADA ESCALA EN SU LADO, DEL COLOR DE SU LÍNEA Y SÓLO LOS DOS EXTREMOS.
         Carlos: «poner texto en cada eje; los de masa magra hacerlos más pequeños
         y poner en cada lado sólo los valores de eje en los extremos». Los
         números van FUERA de la caja y en sus esquinas, que es donde el eje vale
         de verdad: pegados a la línea no se sabía si eran escala o dato. El color
         y el rótulo de arriba dicen qué mide cada lado; la masa magra, un punto
         más pequeña, porque es la medida acompañante. */
      var c1 = o.colorEje1 || series1[series1.length - 1].color;
      var c2 = o.colorEje2 || series2[0].color;
      var arr = (T + 4).toFixed(1), aba = (H - B).toFixed(1);
      s += '<text x="' + (L - 3) + '" y="' + arr + '" text-anchor="end" font-size="7.5" fill="' + c1 + '">' +
        U.esc(num(maxD)) + (recortados ? "+" : "") + "</text>";
      s += '<text x="' + (L - 3) + '" y="' + aba + '" text-anchor="end" font-size="7.5" fill="' + c1 + '">' +
        U.esc(num(minD)) + "</text>";
      s += '<text x="' + (W - R + 3) + '" y="' + arr + '" font-size="6.5" fill="' + c2 + '">' +
        U.esc(num(maxD2)) + "</text>";
      s += '<text x="' + (W - R + 3) + '" y="' + aba + '" font-size="6.5" fill="' + c2 + '">' +
        U.esc(num(minD2)) + "</text>";
    }
    if (series2.length) {
      s += '<text x="0" y="7" font-size="7.5" fill="' + (o.colorEje1 || series1[series1.length - 1].color) +
        '">' + U.esc(o.ejeIzq || o.arriba || "") + "</text>";
      s += '<text x="' + W + '" y="7" text-anchor="end" font-size="6.5" fill="' +
        (o.colorEje2 || series2[0].color) + '">' + U.esc(o.ejeDer || "") + "</text>";
    } else {
      s += '<text x="' + L + '" y="7" font-size="8" fill="#667a70">' + U.esc(o.arriba || "") + "</text>";
    }
    /* `fechas:false` para las filas apiladas del panel de la noche: repetir
       «23 marzo … hoy» cinco veces era ruido, y el eje es el mismo en todas. */
    if (o.fechas !== false) {
      s += '<text x="' + L + '" y="' + (H - 3) + '" font-size="8" fill="#667a70">' +
        rotuloFecha(o.desde) + "</text>";
      s += '<text x="' + (series2.length ? W - R : W - 1) + '" y="' + (H - 3) +
        '" text-anchor="end" font-size="8" fill="#667a70">' +
        (o.hasta === U.hoyISO() ? "hoy" : rotuloFecha(o.hasta)) + "</text>";
    }
    return '<div class="graf-caja">' + s + '</svg>' +
      '<div class="graf-guia"></div><div class="graf-tip"></div></div>' +
      (o.explica ? '<p class="graf-pie">' + U.esc(o.explica) + "</p>" : "");
  }

  /* ---------- «LO QUE MIRA EL AVISO M12» (v534, Carlos 12-oct) ----------
     Una columna por noche que atraviesa todas las filas, con el fondo del
     semáforo: verde sin señales; ámbar con una, o con dos o más una sola
     noche; rojo con dos o más dos noches seguidas (el aviso, pintando las
     dos); gris sin conclusión (corticoide, o menos de dos medidas). Cada fila
     con su límite en raya; punto de color = esa noche cruza. Las dos de
     abajo no cuentan para el semáforo: confirman después. */
  function htmlM12(semanas) {
    var d = def("M12") || { fcr: 5, vfc: 0.85, resp: 1, spo2: 2, estres: 15, pmin: 4, senales: 2, noches: 2 };
    var hoy = U.hoyISO(), n = semanas * 7, fechas = [], i;
    for (i = n - 1; i >= 0; i--) fechas.push(U.sumarDias(hoy, -i));
    var N = fechas.map(function (f) { return m12Noche(f, d); });
    var previa = m12Noche(U.sumarDias(hoy, -n), d);
    N.forEach(function (x) {
      x.gris = Salud.conFarmaco(x.f) || x.hay < 2;
      x.e = x.gris ? "gris" : (x.cuenta === 0 ? "verde" : "ambar");
    });
    N.forEach(function (x, k) {
      if (x.gris || x.cuenta < d.senales) return;
      var a = k ? N[k - 1] : previa;
      if (a && !a.gris && a.cuenta >= d.senales) { x.e = "rojo"; if (k) N[k - 1].e = "rojo"; }
    });
    var FONDO = { verde: "#dff0e4", ambar: "#fbeccb", rojo: "#f6d3cd", gris: "#eceff1" };
    var W = 600, H = 56, cw = W / n;
    var X = function (k) { return (k + 0.5) * cw; };
    var etqN = function (x) {
      var t = U.etiquetaFecha(x.f) + ": ";
      t += M12_MEDIDAS.filter(function (M) { return M.aviso && x.m[M.k].v !== null; })
        .map(function (M) { return M.n.toLowerCase() + " " + num(x.m[M.k].v, 0) + (x.m[M.k].cruza ? " (cruza)" : ""); }).join(", ");
      return t + " → " + (x.gris ? "sin conclusión" : x.cuenta + (x.cuenta === 1 ? " señal" : " señales"));
    };
    var h = '<div class="evo-rangos">';
    [2, 4, 8].forEach(function (w) {
      h += '<button type="button" class="evo-r' + (w === semanas ? " activo" : "") + '" data-m12sem="' + w + '">' + w + " semanas</button>";
    });
    h += "</div>" + leyenda([
      { n: "0 señales", color: FONDO.verde }, { n: "1, o 2+ una sola noche", color: FONDO.ambar },
      { n: "aviso: 2+ dos noches seguidas", color: FONDO.rojo }, { n: "sin conclusión", color: FONDO.gris }
    ]) + '<div class="m12-panel">';
    M12_MEDIDAS.forEach(function (M) {
      var vals = [], lims = [];
      N.forEach(function (x) { var m = x.m[M.k]; if (m.v !== null) vals.push(m.v); if (m.lim !== null) lims.push(m.lim); });
      var todos = vals.concat(lims), mn = Math.min.apply(null, todos), mx = Math.max.apply(null, todos);
      if (!todos.length) { mn = 0; mx = 1; }
      if (mx - mn < 2) { mx += 1; mn -= 1; }
      var pad = (mx - mn) * 0.15; mn -= pad; mx += pad;
      var Y = function (v) { return 5 + (H - 10) * (1 - (v - mn) / (mx - mn)); };
      var svg = '<svg class="m12-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + U.esc(M.n) + '">';
      N.forEach(function (x, k) {
        svg += '<rect x="' + (k * cw + 0.4).toFixed(1) + '" y="0" width="' + (cw - 0.8).toFixed(1) + '" height="' + H +
          '" fill="' + FONDO[x.e] + '"><title>' + U.esc(etqN(x)) + "</title></rect>";
      });
      var tramo = [];
      var cierra = function () {
        if (tramo.length > 1) svg += '<polyline points="' + tramo.join(" ") + '" fill="none" stroke="#9aa8a2" stroke-width="1.3" stroke-dasharray="5 4"/>';
        tramo = [];
      };
      N.forEach(function (x, k) { var l = x.m[M.k].lim; if (l === null) cierra(); else tramo.push(X(k).toFixed(1) + "," + Y(l).toFixed(1)); });
      cierra();
      var pts = [];
      N.forEach(function (x, k) { var v = x.m[M.k].v; if (v !== null) pts.push(X(k).toFixed(1) + "," + Y(v).toFixed(1)); });
      if (pts.length > 1) svg += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#c2cad2" stroke-width="1.3"/>';
      N.forEach(function (x, k) {
        var m = x.m[M.k];
        if (m.v === null) return;
        svg += '<circle cx="' + X(k).toFixed(1) + '" cy="' + Y(m.v).toFixed(1) + '" r="3.4" fill="' +
          (m.cruza ? M.col : "#a9b4be") + '" stroke="#fff" stroke-width=".8"><title>' +
          U.esc(U.etiquetaFecha(x.f) + ": " + num(m.v, M.k === "fcr" || M.k === "spo2" ? 0 : 1) + " " + M.u.split(",")[0] +
            (m.lim !== null ? " · límite " + num(m.lim, 1) : " · sin base")) + "</title></circle>";
      });
      var ult = N[N.length - 1].m[M.k];
      var sinBase = !lims.length;
      if (!vals.length) svg += '<text x="' + W / 2 + '" y="' + (H / 2 + 4) + '" text-anchor="middle" font-size="12" fill="#667a70">' +
        (M.aviso ? "sin datos en este tramo" : "llega con la exportación de Garmin") + "</text>";
      else if (sinBase) svg += '<text x="' + W / 2 + '" y="' + (H / 2 + 4) + '" text-anchor="middle" font-size="12" fill="#667a70">aún sin base (' +
        Math.min(ult.nBase, 5) + " de 5)</text>";
      svg += "</svg>";
      h += '<div class="m12-fila' + (M.aviso ? "" : " confirma") + '"><b>' + U.esc(M.n) + "<small>" + U.esc(M.etq) +
        (M.aviso ? "" : " · " + U.esc(M.u)) + "</small></b>" + svg + "</div>";
    });
    h += '<p class="m12-fechas"><span>' + U.esc(U.etiquetaFecha(fechas[0])) + "</span><span>hoy</span></p></div>";
    var rojas = N.filter(function (x) { return x.e === "rojo"; }).map(function (x) { return U.etiquetaFecha(x.f); });
    h += '<p class="nota-peque">' + (rojas.length
      ? "<b>Aviso en este tramo:</b> " + U.esc(rojas.join(", ")) + "."
      : "Sin aviso en este tramo.") +
      " Pulso y VFC se miden contra tus 14 noches anteriores, no contra la base de cuando estabas en forma: " +
      "el aviso busca un cambio brusco, no la distancia al objetivo. Las dos filas de abajo no cuentan: llegan " +
      "con la exportación grande de Garmin y sirven para comprobar después qué pasó la noche en que saltó.</p>";
    return h;
  }

  function abrirM12() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    histAbierta = null;
    caja.innerHTML = "<header><h2>Lo que mira el aviso M12</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<p class="nota-peque" style="margin:0 0 6px">«Algo se puede estar incubando»: salta si dos o más medidas ' +
      "de la noche se tuercen a la vez dos noches seguidas.</p>" + htmlM12(M12_SEM);
    caja.setAttribute("data-m12-abierta", "1");
    modal.classList.add("abierta");
  }

  /* leyenda de una gráfica */
  function leyenda(items, cl) {
    var h = '<div class="evo-ley' + (cl ? " " + cl : "") + '">';
    items.forEach(function (i) {
      h += '<span><i style="background:' + i.color + (i.guiones ? ";opacity:.55" : "") + '"></i>' +
        U.esc(i.n) + "</span>";
    });
    return h + "</div>";
  }

  function tarjetaEvo(titulo, valor, unidad, pie, cuerpo, nota) {
    var ki = INFO_POR_TITULO[titulo];
    var h = '<div class="tarjeta evo-t"><div class="evo-cab"><h2>' + U.esc(titulo) + "</h2>" +
      (ki ? '<button type="button" class="evo-info" data-evo-info="' + ki + '" title="Qué mide y cómo vas" ' +
            'aria-label="Qué mide ' + U.esc(titulo) + ' y cómo vas">?</button>' : "") +
      (valor === null || valor === undefined ? "" :
        '<b class="evo-v">' + U.esc(String(valor)) + "</b>" +
        (unidad ? '<span class="evo-u">' + U.esc(unidad) + "</span>" : "")) + "</div>";
    if (pie) h += '<p class="nota-peque evo-pie">' + pie + "</p>";
    h += cuerpo;
    if (nota) h += '<p class="evo-nota">' + nota + "</p>";
    return h + "</div>";
  }

  /* ==================== LA AYUDA DE CADA GRÁFICA (v270) ====================
     Carlos, 28-sep-2026: «una ventana emergente con una explicación de lo que
     se mide, lo que hay que vigilar y decir cómo va cada métrica». Tres partes
     por tarjeta. «Cómo vas» se calcula con sus datos al abrir la ventana.
     ÁMBAR SOLO AL CRUZAR UN UMBRAL CLARO (decisión suya): tensión 135/85,
     cintura 102 y 0,5 de la altura, QTc 450, QRS 120, pulso en reposo +5 sobre
     la base, sueño < 7 h, balance < -30, bajar peso más del 1 %/semana. Lo
     demás, en neutro. Las cifras son criterios generales: si su médico le da
     otros, mandan los del médico. */
  var INFO_POR_TITULO = {
    "Peso y composición": "peso", "Recuperación": "recu", "Batería y estrés": "bat",
    "Forma y fatiga": "forma", "Cintura y rendimiento": "cintura", "Tensión": "tension",
    "Corazón en reposo": "ecg", "El último ECG": "ecgUltimo",
    "Variabilidad: noche y mañana": "vfcnm"
  };
  var LINEA_CARDIO = "Esto no sustituye la revisión de cardiología: sirve para llevarle datos.";

  function ultDias(n) { var h = U.hoyISO(); return { desde: U.sumarDias(h, -(n - 1)), hasta: h }; }
  function mediaDe(s) { return s && s.length ? media(s) : null; }
  function filaInfo(t, v, ojo, d) { return { t: t, v: v, ojo: !!ojo, d: d || "" }; }

  var INFO_EVO = {
    peso: {
      titulo: "Peso y composición",
      mide: ["El <b>peso</b> de la báscula. El de un día baila más de un kilo por agua y tránsito: la que cuenta es la <b>media de 7 días</b>.",
             "La <b>masa magra</b>, lo que no es grasa: músculo, hueso, agua.",
             "La <b>grasa</b> por dos caminos: la báscula (impedancia, se mueve con el agua) y la cinta (cintura y cuello, no depende del agua)."],
      vigilar: ["Bajar a un ritmo de <b>0,5-1 % del peso por semana</b> (con 99 kg, entre medio kilo y un kilo). Más rápido suele llevarse músculo.",
                "Que la <b>masa magra aguante</b> mientras baja el peso.",
                "Pesarse siempre igual: al despertar, tras orinar, antes de beber y nunca después de entrenar."],
      como: function () {
        var m7 = mediaDe(seriePeso(ultDias(7)));
        var h = U.hoyISO(), m4 = mediaDe(seriePeso({ desde: U.sumarDias(h, -34), hasta: U.sumarDias(h, -28) }));
        var out = [filaInfo("Media de los últimos 7 días", m7 === null ? "sin pesadas" : num(m7) + " kg")];
        if (m7 !== null && m4 !== null) {
          var sem = (m7 - m4) / 4, pct = sem / m4 * 100;
          out.push(filaInfo("Ritmo de las últimas 4 semanas", signo(sem) + " kg/semana",
            pct < -1, pct < -1 ? "más rápido que el 1 % semanal: vigila la masa magra" :
              (sem < 0 ? num(Math.abs(pct)) + " % por semana" : "")));
        } else out.push(filaInfo("Ritmo de las últimas 4 semanas", "faltan pesadas de hace un mes"));
        var obj = pesoObjetivo();
        if (obj && m7 !== null) out.push(filaInfo("Objetivo", num(obj) + " kg", false, "faltan " + num(Math.max(0, m7 - obj)) + " kg"));
        return out;
      }
    },
    recu: {
      titulo: "Recuperación",
      mide: ["La <b>VFC</b> (variabilidad de la frecuencia cardíaca) de cada noche, medida por el reloj. Más alta suele ser mejor recuperación; lo que se lee es la media de 7 días contra <b>tu</b> franja.",
             "El <b>pulso en reposo</b>: sube con el cansancio, la enfermedad, el calor o el alcohol.",
             "El <b>sueño</b>: horas y fases."],
      vigilar: ["VFC por debajo de tu franja <b>varios días seguidos</b>.",
                "Pulso en reposo <b>5 lpm o más</b> sobre tu base: cansancio acumulado, algo que se incuba o mal descanso. Es señal de bajar la carga.",
                "Dormir <b>menos de 7 horas</b> de forma habitual.",
                "El corticoide baja la VFC y sube el pulso por sí solo: en esas semanas, no leerlo como cansancio."],
      como: function () {
        var bV = baseSalud("base_vfc"), bF = baseSalud("base_fcr");
        var v7 = serieSalud("vfc7", ultDias(4)), vU = v7.length ? v7[v7.length - 1].v : null;
        var f7 = mediaDe(serieSalud("fcr", ultDias(7)));
        var s7 = mediaDe(serieSalud("sueno_min", ultDias(7)));
        var out = [];
        out.push(filaInfo("VFC, media de 7 días", vU === null ? "sin dato" : num(vU) + " ms", false,
          bV && vU !== null ? "tu base: " + num(bV) + " ms (" + signo(vU - bV) + ")" : ""));
        out.push(filaInfo("Pulso en reposo, 7 días", f7 === null ? "sin dato" : num(f7) + " lpm",
          bF && f7 !== null && f7 - bF >= 5,
          bF && f7 !== null ? "tu base: " + num(bF) + " lpm (" + signo(f7 - bF) + ")" : ""));
        out.push(filaInfo("Sueño medio, 7 noches", s7 === null ? "sin dato" : hhmm(s7), s7 !== null && s7 < 420,
          s7 !== null && s7 < 420 ? "por debajo de 7 h" : ""));
        return out;
      }
    },
    vfcnm: {
      titulo: "Variabilidad: noche y mañana",
      mide: ["La misma cosa —la <b>variabilidad</b> del pulso— medida en dos momentos: la <b>noche</b>, con el reloj, y la <b>mañana</b>, con la banda del ECG sentado y sin los latidos cortos.",
             "Sus números no se parecen (el reloj ronda 50; la banda puede dar 25 o 110), así que cada línea se pinta en % sobre <b>su propia normal</b>: la mediana de los 14 días anteriores. Hacen falta 4 días para empezar.",
             "No se comparan los valores: se mira si las dos líneas <b>suben y bajan a la vez</b>.",
             "Desde el 11 de octubre la mañana sale del <b>Sensor Logger sentado</b> (el primero del día de 2 minutos o más, sin contar la prueba ortostática); si ese día no hay, de <b>ECG Analysis</b>. Desde el 6 de octubre, cuando empezó el protocolo actual, la normal de las dos líneas cuenta solo días desde esa fecha, igual que la revisión de la mañana."],
      vigilar: ["El <b>color de cada día</b>: verde, las dos mejor (recuperado de verdad); rojo, las dos peor (día suave); ámbar, noche mejor y mañana peor (lo raro); azul, noche peor y mañana mejor (mala noche puntual). En blanco, cuando AL MENOS UNA de las dos se queda dentro del ±5 % de tu normal: para que el día tenga color se tienen que mover las dos.",
                "<b>Ámbar varios días seguidos</b>: o falla la medida de la mañana (postura, latidos cortos) o algo te altera al levantarte.",
                "Con unos 14 días con las dos medidas sale si van juntas. Si no van juntas no es malo: miden momentos distintos.",
                "La mañana solo vale <b>sentado</b>: recostado sale muchísimo más alta (el 1 de octubre, 22 sentado frente a 163 recostado)."],
      como: function () {
        var hoy = U.hoyISO(), desde = U.sumarDias(hoy, -29);
        var noche = vfcRelativa(serieSalud("vfc", { desde: U.sumarDias(hoy, -50), hasta: hoy }), desde, hoy, VFC_MANANA_BASE_DESDE);
        var mananaTodo = vfcMananaEcg(), manana = vfcRelativa(mananaTodo, desde, hoy, VFC_MANANA_BASE_DESDE);
        var porM = {}; manana.forEach(function (p) { porM[p.f] = p; });
        var ult = null;
        noche.forEach(function (p) { if (porM[p.f]) ult = { f: p.f, n: p.v, m: porM[p.f].v }; });
        var out = [filaInfo("Mañanas con ECG sin cortos", String(mananaTodo.length), false,
          mananaTodo.length < 5 ? "hacen falta 5 para la primera comparación" : "")];
        if (ult) {
          var c = casillaVfc(ult.n, ult.m);
          out.push(filaInfo("Último día con las dos", U.etiquetaFecha(ult.f), c === "raro",
            (c ? VFC_CASILLAS[c].n : "sin cambio claro") + " · noche " + signo(ult.n) + " % · mañana " + signo(ult.m) + " %"));
        } else out.push(filaInfo("Último día con las dos", "todavía ninguno"));
        return out;
      }
    },
    bat: {
      titulo: "Batería y estrés",
      mide: ["El <b>Body Battery</b> de Garmin: una estimación de 0 a 100 de la energía que te queda, hecha con la VFC, el estrés y el sueño.",
             "El <b>estrés</b> del día (0-100), que Garmin saca también de la VFC."],
      vigilar: ["<b>Despertar con poca batería</b> varios días seguidos.",
                "Estrés medio alto de forma sostenida.",
                "Son estimaciones de Garmin: sirven para compararte contigo mismo, no como número absoluto."],
      como: function () {
        var b7 = mediaDe(serieSalud("body_battery", ultDias(7))), b90 = mediaDe(serieSalud("body_battery", ultDias(90)));
        var e7 = mediaDe(serieSalud("estres", ultDias(7))), e90 = mediaDe(serieSalud("estres", ultDias(90)));
        return [
          filaInfo("Batería más alta del día, 7 días", b7 === null ? "sin dato" : num(b7, 0), false,
            b90 !== null && b7 !== null ? "media de 90 días: " + num(b90, 0) : ""),
          filaInfo("Estrés medio, 7 días", e7 === null ? "sin dato" : num(e7, 0), false,
            e90 !== null && e7 !== null ? "media de 90 días: " + num(e90, 0) : "")];
      }
    },
    forma: {
      titulo: "Forma y fatiga",
      mide: ["La <b>forma</b> (CTL): la carga de entrenamiento acumulada de unas seis semanas. Sube despacio.",
             "La <b>fatiga</b> (ATL): la de la última semana. Sube y baja rápido.",
             "El <b>balance</b> = forma − fatiga. Negativo es venir cargado; positivo, descansado."],
      vigilar: ["Balance <b>por debajo de −30</b> varios días: sobrecarga.",
                "La forma subiendo <b>más de 5-8 puntos por semana</b>: rampa demasiado rápida.",
                "Las <b>semanas de descarga</b>: son las que evitan lo que pasó en 2023."],
      como: function () {
        var c = serieSalud("ctl", ultDias(10)), a = serieSalud("atl", ultDias(10));
        if (!c.length) return [filaInfo("Forma", "sin dato")];
        var cu = c[c.length - 1].v, au = a.length ? a[a.length - 1].v : null;
        var c7 = serieSalud("ctl", { desde: U.sumarDias(U.hoyISO(), -9), hasta: U.sumarDias(U.hoyISO(), -7) });
        var bal = au === null ? null : cu - au;
        var out = [filaInfo("Forma (CTL)", num(cu)), filaInfo("Fatiga (ATL)", au === null ? "—" : num(au))];
        out.push(filaInfo("Balance", bal === null ? "—" : signo(bal), bal !== null && bal < -30,
          bal !== null && bal < -30 ? "por debajo de −30" : ""));
        if (c7.length) {
          var d = cu - c7[c7.length - 1].v;
          out.push(filaInfo("La forma en 7 días", signo(d) + " puntos", d > 8, d > 8 ? "rampa más rápida de lo aconsejado" : ""));
        }
        return out;
      }
    },
    cintura: {
      titulo: "Cintura y rendimiento",
      mide: ["La <b>cintura</b> a la altura del ombligo. Es la medida que más dice de la grasa que rodea los órganos.",
             "La cintura dividida por la altura.",
             "Los <b>vatios por kilo</b>: suben si bajas peso o si subes potencia."],
      vigilar: ["Cintura por debajo de <b>la mitad de tu altura</b> (" + Math.round(182 * 0.5) + " cm con 182).",
                "Por encima de <b>102 cm</b>, riesgo alto.",
                "Medir siempre igual: de pie, en ayunas, al final de una espiración normal."],
      como: function () {
        var s = serieApp("cintura", { desde: EVO_PRIMER_DIA, hasta: U.hoyISO() });
        if (!s.length) return [filaInfo("Cintura", "sin medir todavía", false, "se mide los lunes")];
        var u = s[s.length - 1], alt = alturaCm(), r = u.v / alt;
        return [filaInfo("Última medida", num(u.v) + " cm", u.v >= 102, "del " + U.etiquetaFecha(u.f) + (u.v >= 102 ? " · por encima de 102" : "")),
                filaInfo("Cintura ÷ altura", num(r, 2), r >= 0.5, r >= 0.5 ? "por encima de 0,50: faltan " + num(u.v - alt * 0.5) + " cm" : "por debajo de 0,50")];
      }
    },
    tension: {
      titulo: "Tensión",
      mide: ["Las tomas del tensiómetro OMRON (y las que anotes a mano): la <b>alta</b> (sistólica) y la <b>baja</b> (diastólica).",
             "La media de cada día y la media de 7 días."],
      vigilar: ["En casa, el umbral de hipertensión es una <b>media de 135/85</b>. El de 140/90 es el de consulta, donde la bata blanca la sube.",
                "Mirar la <b>media de varios días</b>, nunca una toma suelta. Tomas en las mismas condiciones: sentado, 5 minutos quieto, mismo brazo.",
                "Un <b>cambio de nivel</b> que se mantiene semanas es dato para la consulta.",
                "180/110, o tensión alta con dolor de cabeza fuerte, dolor en el pecho o alteración de la vista, no es para la app: es para urgencias."],
      como: function () {
        var out = [];
        [[7, "Media de 7 días"], [30, "Media de 30 días"]].forEach(function (x) {
          var m = mediaTension(ultDias(x[0]).desde, U.hoyISO());
          out.push(filaInfo(x[1], m ? Math.round(m.sis) + "/" + Math.round(m.dia) : "sin tomas",
            m && (m.sis >= 135 || m.dia >= 85), m ? m.n + (m.n === 1 ? " toma" : " tomas") +
              (m.sis >= 135 || m.dia >= 85 ? " · en o por encima de 135/85" : "") : ""));
        });
        var t30 = tomasTension(ultDias(30).desde, U.hoyISO());
        if (t30.length) {
          var altas = t30.filter(function (t) { return t.sis >= 135 || t.dia >= 85; }).length;
          out.push(filaInfo("Tomas por encima de 135/85, 30 días", Math.round(altas / t30.length * 100) + " %", false,
            altas + " de " + t30.length));
        }
        var todas = tomasTension(EVO_PRIMER_DIA, U.hoyISO()), a = { s: 0, d: 0, n: 0 }, b = { s: 0, d: 0, n: 0 };
        todas.forEach(function (t) { var o = t.f < "2026-06-01" ? a : b; o.s += t.sis; o.d += t.dia; o.n++; });
        if (a.n >= 5 && b.n >= 5) {
          out.push(filaInfo("Antes de junio de 2026", Math.round(a.s / a.n) + "/" + Math.round(a.d / a.n), false, a.n + " tomas"));
          out.push(filaInfo("Desde el 1 de junio", Math.round(b.s / b.n) + "/" + Math.round(b.d / b.n), false, b.n + " tomas"));
        }
        return out;
      }
    },
    ecg: {
      titulo: "Corazón en reposo",
      mide: ["Del ECG de cada mañana, sentado (desde el 11-oct, el del Sensor Logger): el <b>pulso</b>.",
             "El <b>QRS</b>: lo que tarda en activarse el ventrículo.",
             "El <b>QTc</b>: lo que tarda el corazón en activarse y recuperarse, corregido por el pulso.",
             "Los <b>latidos adelantados</b>: los que llegan antes de tiempo (los «ectópicos» de ECG Analysis), por minuto."],
      vigilar: ["<b>Cambios de nivel</b> frente a tu línea base, no el número de un día.",
                "QTc por encima de <b>unos 450 ms</b>: en hombres ya se considera alargado (la app pone su límite en 470).",
                "QRS por encima de <b>120 ms</b>.",
                "Latidos cortos que <b>aumentan</b>, que vienen <b>en rachas</b> o que notas: dato para cardiología.",
                "Palpitaciones con mareo, desmayo o dolor en el pecho no son para la app: son para urgencias."],
      cardio: true,
      como: function () {
        /* v526: el ECG propio del Sensor Logger sentado, desde el 11-oct */
        var rs = registrosEcgPropio(false).filter(function (x) { return !x.revisar; });
        if (!rs.length) return [filaInfo("ECG", "todavía ninguno")];
        rs.sort(function (a, b) { return (a.f + a.h) < (b.f + b.h) ? -1 : 1; });
        var u = rs[rs.length - 1], ult7 = rs.slice(-7);
        var co = ult7.filter(function (x) { return x.cortos_min !== undefined; });
        return [filaInfo("ECG sin ruido desde el 11-oct", rs.length + "", false, rs.length < 14 ? "la línea base sale con unas dos semanas" : ""),
                filaInfo("Último pulso sentado", u.fc ? Math.round(u.fc) + " lpm" : "—", false, "del " + U.etiquetaFecha(u.f) + " a las " + u.h),
                filaInfo("Último QRS", u.qrs ? Math.round(u.qrs) + " ms" : "—", u.qrs > 120, u.qrs > 120 ? "por encima de 120" : ""),
                filaInfo("Último QTc", u.qtc ? Math.round(u.qtc) + " ms" : "—", u.qtc > 450, u.qtc > 450 ? "por encima de 450" : ""),
                filaInfo("Latidos adelantados, últimos " + co.length + " ECG", co.length ? num(mediaDe(co.map(function (x) { return { v: x.cortos_min }; }))) + " /min" : "—")];
      }
    },
    ecgUltimo: {
      titulo: "El último ECG",
      mide: ["El trazado del último ECG sin ruido, de <b>una sola derivación</b> tomada con la banda de pecho, sobre papel de electro (25 mm/s, 10 mm/mV)."],
      vigilar: ["Que el <b>ritmo sea regular</b>: picos a la misma distancia, o que cambie suave con la respiración.",
                "Que los <b>picos se parezcan</b> entre sí.",
                "Que no haya <b>pausas</b> de más de 2 segundos (10 cuadros grandes).",
                "Una extrasístole suelta es frecuente en gente sana; lo que importa es si aumentan.",
                "Una sola derivación sirve para el ritmo, no para ver la hipertrofia ni sustituye un electro de 12 derivaciones."],
      cardio: true,
      como: function () {
        var d = EcgUltimo.datos;
        if (!d) return [filaInfo("Trazado", "todavía no ha llegado")];
        return [filaInfo("Fecha", U.etiquetaFecha(d.f) + " · " + d.h),
                filaInfo("Pulso", d.fc ? Math.round(d.fc) + " lpm" : "—", false, d.fc_min && d.fc_max ? Math.round(d.fc_min) + "–" + Math.round(d.fc_max) : ""),
                d.fuente === "propio" ? filaInfo("Latidos adelantados", String(d.prematuros || 0), false, (d.horas_prematuros || []).join(", "))
                                      : filaInfo("Extrasístoles según la app", String(d.ectopicos || 0)),
                filaInfo("Latidos cortos en el registro", String(d.cortos || 0))];
      }
    }
  };

  function abrirInfoEvo(k) {
    var g = INFO_EVO[k], caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!g || !caja || !modal) return;
    var filas = [];
    try { filas = g.como() || []; } catch (e) { filas = [filaInfo("Cómo vas", "no se ha podido calcular")]; }
    var h = '<header><h2>' + U.esc(g.titulo) + '</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header><div class="info-evo">';
    h += "<h3>Qué mide</h3><ul>" + g.mide.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
    h += "<h3>Qué vigilar</h3><ul>" + g.vigilar.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
    h += '<h3>Cómo vas</h3><table class="info-como">';
    filas.forEach(function (f) {
      h += "<tr" + (f.ojo ? ' class="ojo"' : "") + "><td>" + U.esc(f.t) + (f.d ? "<small>" + U.esc(f.d) + "</small>" : "") +
        "</td><td>" + U.esc(f.v) + "</td></tr>";
    });
    h += "</table>";
    if (g.cardio) h += '<p class="info-cardio">' + U.esc(LINEA_CARDIO) + "</p>";
    h += '<p class="nota-peque" style="margin:10px 0 0">Son criterios generales. Si tu médico te ha dado otros, mandan los suyos.</p>';
    h += '</div><button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Entendido</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  function sinDatos(texto, cuando) {
    return '<div class="evo-vacio"><b>' + U.esc(texto) + "</b>" +
      (cuando ? "<small>" + U.esc(cuando) + "</small>" : "") + "</div>";
  }

  /* banda sombreada de la pauta de corticoide, para no interpretar ese tramo */
  function bandasFarmaco(v) {
    var out = [];
    (P.tratamientos || []).forEach(function (t) {
      if (!t.desde || !t.hasta) return;
      if (t.hasta < v.desde || t.desde > v.hasta) return;
      out.push({ desde: t.desde > v.desde ? t.desde : v.desde,
                 hasta: t.hasta < v.hasta ? t.hasta : v.hasta,
                 color: "#f3f5f4", etq: "corticoide" });
    });
    return out;
  }

  /* ==================== EL PASE DE LA SEMANA ====================
     La decisión del domingo, calculada por la app. Mira cinco cosas —carga,
     cumplimiento, peso, recuperación y observaciones— y sale con un veredicto:
     subir, repetir, bajar o semana en blanco. Nada de esto se estima: lo que
     falta se dice que falta. */

  /* la anterior es la del CALENDARIO: con la rampa en cola, dos semanas
     seguidas pueden compartir peldaño, y la regla de «dos flojas seguidas»
     habla de semanas vividas, no de números de rampa */
  function semanaAnteriorDe(sem) {
    return semanaDe(U.sumarDias(sem.desde, -1));
  }

  /* el peldaño de arriba y el de abajo, que es de lo que habla el pase */
  function semanaSiguienteDe(sem) {
    /* lo que de verdad toca en el hueco siguiente si esta semana sube: así
       sale también la descarga que se queda en su fecha, y la nota correcta */
    var sx = semanaDe(U.sumarDias(sem.hasta, 1));
    if (sx) return sx;
    var p = peldano((sem.idx === undefined ? 0 : sem.idx) + 1);
    p.nota = notaDe(p, false);
    return p;
  }
  function semanaAbajoDe(sem) { return peldano(Math.max(0, (sem.idx === undefined ? 0 : sem.idx) - 1)); }

  /* cumplimiento: días con sesión hecha sobre días con sesión prevista */
  /* SE CUENTAN BLOQUES, NO DÍAS  ·  24-sep-2026
     Hasta hoy esto contaba días: un día con rodillo y fuerza en el que solo se
     hacía la fuerza salía CUMPLIDO entero, y una semana de cinco rodillos repartida
     en tres días valía lo mismo que otra en seis. Desde que el plan va por bloques
     —el bolsillo— la unidad honrada es el bloque.
     Las semanas antiguas, las escritas a mano y las que no tienen bolsillo siguen
     contándose por días: ahí no hay bloques que contar y cambiarlo reescribiría el
     pasado. */
  function cumplimientoSemana(sem, hasta) {
    var b = bolsilloDe(sem), rep = b && b.length ? repartoDe(sem) : null;
    if (rep) return cumplimientoPorBloques(sem, hasta, b, rep);
    return cumplimientoPorDias(sem, hasta);
  }

  function cumplimientoPorBloques(sem, hasta, b, rep) {
    var talla = tallaDe(sem), previstos = 0, hechos = 0, fallos = {}, hoy = U.hoyISO();
    var fz = { previstos: 0, hechos: 0 };            // la fuerza, aparte: sólo se dice (2-oct-2026)
    var porDia = {};
    b.forEach(function (x) {
      var d = rep[x.id];
      if (!d) return;                                  // en la bandeja: todavía sin colocar
      (porDia[d] = porDia[d] || []).push(x);
    });
    Object.keys(porDia).forEach(function (f) {
      if (f > hasta || f > sem.hasta || f < sem.desde) return;
      if (noHabilDe(f)) return;                        // día no hábil: es descanso, no se juzga
      if (descansoAceptado(f)) return;                 // el semáforo mandó parar
      var ses = sesionesDe(f, sem, talla);
      porDia[f].forEach(function (x) {
        if (!cuentaParaElDia(x)) return;
        var q = quitadoDe(sem, x.id);
        /* HOY NO SE JUZGA todavía: a media tarde queda tarde para hacerlo. Pero un
           bloque QUITADO con motivo sí cuenta ya, porque quitarlo es una decisión
           tomada, no una duda. Y cuenta como NO hecho: palabras suyas. */
        var i = -1;
        for (var k = 0; k < ses.length; k++) if (ses[k].bid === x.id) { i = k; break; }
        var hecho = (i >= 0) && sesionHecha(f, ses[i], i);
        if (f === hoy && !hecho && !q) return;
        previstos++;
        if (hecho && !q) hechos++;
        if (familia([x.t, x.n, x.id, i >= 0 ? ses[i].t : ""].join(" ")) === "fuerza") {
          fz.previstos++;
          if (hecho && !q) fz.hechos++;
        }
        /* A1 · 10-oct-2026: antes el «else» colgaba del test de fuerza y metía en
           «Lo que falló» todo día con un bloque que no fuese fuerza, hecho o no; y
           una fuerza fallada no salía nunca. Ahora falla lo que no se hizo. */
        if (!hecho || q) fallos[f] = { f: f, m: motivosDe(f), nota: (obsDe(f) || {}).nota };
      });
    });
    var lista = Object.keys(fallos).sort().map(function (f) { return fallos[f]; });
    return { previstos: previstos, hechos: hechos, fallos: lista, porBloques: true, fuerza: fz };
  }

  function cumplimientoPorDias(sem, hasta) {
    var talla = tallaDe(sem), previstos = 0, hechos = 0, fallos = [], hoy = U.hoyISO();
    for (var f = sem.desde; f <= sem.hasta && f <= hasta; f = U.sumarDias(f, 1)) {
      var ses = sinDiaria(sesionesDe(f, sem, talla));
      if (!ses.length) continue;                       // día de descanso
      var hecho = diaCumplido(f, sem, talla);
      /* el día de hoy no se juzga hasta que termina: a media tarde todavía se
         puede salir a caminar, y contarlo como fallo es sencillamente falso */
      if (f === hoy && !hecho) continue;
      previstos++;
      if (hecho) hechos++;
      else fallos.push({ f: f, m: motivosDe(f), nota: (obsDe(f) || {}).nota });
    }
    return { previstos: previstos, hechos: hechos, fallos: fallos };
  }

  /* los motivos de la semana, agrupados por efecto */
  function saludSemana(sem, hasta) {
    /* `lesion` se cuenta aparte de `parar` aunque sea uno de los que paran:
       una pauta médica explica la enfermedad de esos días, pero no cura una
       rodilla. Sin este contador no se puede distinguir una cosa de la otra. */
    var r = { parar: 0, limitar: 0, vigilar: 0, agenda: 0, lesion: 0, dias: {} };
    for (var f = sem.desde; f <= sem.hasta && f <= hasta; f = U.sumarDias(f, 1)) {
      motivosDe(f).forEach(function (v) {
        var m = motivo(v);
        if (!m || !(m.efecto in r)) return;
        r[m.efecto]++;
        if (v === "lesion") r.lesion++;
        r.dias[f] = 1;
      });
    }
    return r;
  }

  /* media de un campo de salud.json en el tramo de la semana */
  /* El valor de un campo en UN día, con la regla de arriba. Se usa desde las
     tarjetas del día y desde las medias, para que la ficha no diga un número y
     la gráfica otro en la misma fecha. */
  /* ── CORRECCIONES DE SUEÑO  ·  10-nov-2026 ──────────────────────────
     Carlos: «garmin ha medido mal el sueño hoy, dice que me dormía a las 3:56
     y no es cierto, a la 1 ya estaba dormido seguro». Durmió de 1:00 a 8:42
     —7 h 42— y el reloj apuntó tres horas. No es un detalle de pantalla: el
     semáforo BAJA UN ESCALÓN cuando la media de las dos últimas noches no
     llega a 5 h, así que una lectura mala del reloj le quita el entrenamiento
     del día. El 10-nov la media habría salido 3,9 con el dato malo y 6,3 con
     el bueno — justo a los dos lados del corte.
     En Garmin no hay arreglo fiable: lo editable a mano son las siestas, y las
     correcciones del sueño nocturno se deshacen al volver a sincronizar el
     reloj. Así que la corrección vive AQUÍ, como las de las sesiones de
     rodillo: `estado.suenoCorregido[fecha] = { min, t, nota }`.
     Se aplica en los DOS sitios por donde entra el dato —`valorDia` y
     `serieSalud`—, así que con tocar eso queda arreglado a la vez el semáforo,
     las medias, las gráficas y la revisión de la semana. Y sirve también para
     una noche que el reloj no tenga: la corrección AÑADE el día, no solo lo
     sustituye. */
  function suenoCorregido(iso) {
    try {
      var c = (A.estado.suenoCorregido || {})[iso];
      return (c && c.min > 0) ? c.min : null;
    } catch (e) { return null; }
  }
  function ponerSuenoCorregido(iso, min, nota) {
    if (!A.estado.suenoCorregido) A.estado.suenoCorregido = {};
    if (min == null) delete A.estado.suenoCorregido[iso];
    else A.estado.suenoCorregido[iso] = { min: Math.round(min),
                                          t: new Date().toISOString(),
                                          nota: nota || "" };
    A.guardar("sueno");
  }

  function valorDia(campo, iso) {
    if (campo === "sueno_min") { var sc = suenoCorregido(iso); if (sc != null) return sc; }
    if (DESDE_CUANDO[campo] && iso < DESDE_CUANDO[campo]) return null;
    var pri = MANDA_GARMIN[campo] ? Historico.datos : Salud.datos;
    var seg = MANDA_GARMIN[campo] ? Salud.datos : Historico.datos;
    var v = pri && pri.dias && pri.dias[iso] ? pri.dias[iso][campo] : null;
    if (v === undefined || v === null || v === "") {
      v = seg && seg.dias && seg.dias[iso] ? seg.dias[iso][campo] : null;
    }
    return (v === undefined || v === "") ? null : v;
  }

  /* EL ÚLTIMO DATO QUE HAYA, NO EL DE HOY A SECAS  ·  24-sep-2026
     `salud.json` lo escribe el workflow por la noche, así que por la mañana el
     día de hoy todavía no existe y «Dónde estás hoy» salía con tres rayas —y
     la curva prevista arrancaba en un 10 inventado, que es peor: toda la
     proyección salía de un sitio donde no estás—. Ahora se retrocede hasta
     encontrar el último día con dato y se dice de cuándo es. */
  function ultimoDato(campo, tope) {
    var f = U.hoyISO(), max = tope || 10;
    for (var i = 0; i <= max; i++) {
      var v = valorDia(campo, f);
      if (v !== null && v !== undefined && v !== "") return { v: v, f: f, atras: i };
      f = U.sumarDias(f, -1);
    }
    return null;
  }

  function mediaSalud(campo, desde, hasta) {
    var s = 0, n = 0;
    if (!Salud.datos || !Salud.datos.dias) return null;
    for (var f = desde; f <= hasta; f = U.sumarDias(f, 1)) {
      var v = valorDia(campo, f);
      if (typeof v === "number") { s += v; n++; }
    }
    return n ? { m: s / n, n: n } : null;
  }

  /* ¿ESTA SEMANA CAE DENTRO DE UNA PAUTA MÉDICA YA PREVISTA?

     La regla normal —dos días de enfermedad y la semana va en blanco— existe
     para lo que llega sin avisar. Pero cuando hay un tratamiento en el plan,
     con sus fechas y sus sesiones rebajadas a mano, la carga de esos días YA
     está bajada a propósito: contar además la enfermedad es castigar dos veces
     lo mismo, y encima mueve la rampa un peldaño atrás.

     Pasó de verdad el 20-sep-2026: tres días marcados durante la pauta de
     prednisona, con las sesiones de esa semana ya puestas como «caminar suave»
     y «fuerza a media carga». El pase dictó semana en blanco.

     No se perdona la LESIÓN, que no la cura ningún calendario: sólo se
     perdona cuando lo marcado entra dentro de las fechas del tratamiento. */
  function tratamientoDe(sem, hasta) {
    var fin = (hasta && hasta < sem.hasta) ? hasta : sem.hasta;
    var t = P.tratamientos || [], i;
    for (i = 0; i < t.length; i++) {
      if (!t[i].desde) continue;
      /* basta con que se solapen: una pauta que empieza el jueves ya explica
         los días malos de ese jueves y ese viernes */
      if (t[i].desde <= fin && (!t[i].hasta || t[i].hasta >= sem.desde)) return t[i];
    }
    return null;
  }

  function enTratamiento(sem, hasta) { return !!tratamientoDe(sem, hasta); }

  function nombreTratamiento(sem, hasta) {
    var t = tratamientoDe(sem, hasta);
    return t ? (t.nombre || "un tratamiento") : "un tratamiento";
  }

  /* EL VEREDICTO. El orden importa: la salud manda sobre la carga. */
  function veredictoSemana(sem, hasta, cerrada) {
    var U0 = P.pase.umbrales;
    var cump = cumplimientoSemana(sem, hasta);
    var sal = saludSemana(sem, hasta);
    var carga = cargaSemana(sem.desde, hasta < sem.hasta ? hasta : sem.hasta);
    var porAsistencia = (sem.criterio === "asistencia");
    var pct = porAsistencia
      ? (cump.previstos ? cump.hechos / cump.previstos : null)
      : (carga === null || !sem.carga ? null : carga / sem.carga);

    /* la semana anterior, para la regla de las dos seguidas */
    var ant = semanaAnteriorDe(sem), pctAnt = null;
    if (ant) {
      var cAnt = cargaSemana(ant.desde, ant.hasta);
      if (ant.criterio === "asistencia") {
        var cuAnt = cumplimientoSemana(ant, ant.hasta);
        pctAnt = cuAnt.previstos ? cuAnt.hechos / cuAnt.previstos : null;
      } else if (cAnt !== null && ant.carga) {
        pctAnt = cAnt / ant.carga;
      }
    }

    var v, porque;
    if (!cerrada && !cump.previstos) {
      v = "pronto";
      porque = "La semana acaba de empezar.";
    } else if (sal.parar >= 2 && !(sal.lesion === 0 && enTratamiento(sem, hasta))) {
      v = "parar";
      porque = "Dos días o más de lesión o enfermedad.";
    } else if (pct === null) {
      v = "repetir";
      porque = "Sin datos de carga suficientes para decidir otra cosa.";
    } else if (pctAnt !== null && pct < U0.repetir && pctAnt < U0.repetir) {
      v = "bajar";
      porque = "Dos semanas seguidas por debajo del 70 % del objetivo.";
    } else if (pct >= (porAsistencia ? U0.asistencia : U0.subir)) {
      v = "subir";
      porque = porAsistencia
        ? "Has hecho " + cump.hechos + " de " + cump.previstos + " " +
          (cump.porBloques ? "bloques previstos." : "días previstos.")
        : "Carga al " + Math.round(pct * 100) + " % del objetivo.";
    } else {
      v = "repetir";
      porque = (porAsistencia
        ? (cump.porBloques ? "Bloques hechos: " : "Días movidos: ") +
          cump.hechos + " de " + cump.previstos + "."
        : "Carga al " + Math.round(pct * 100) + " % del objetivo.") +
        (sal.limitar ? " Y hubo " + sal.limitar + " día" + (sal.limitar > 1 ? "s" : "") + " con lesión limitante." : "");
    }
    /* PASARSE NO ADELANTA LA RAMPA (Carlos, 29-sep-2026: «añade esa línea»).
       Se dice por escrito en el momento, porque subir de golpe tras una semana
       sobrada es como llegaron los parones de 2022 y 2025. */
    var exc = (P.pase.colorCarga || {}).exceso || 1.15;
    if (v !== "pronto" && carga !== null && sem.carga && carga / sem.carga > exc) {
      porque += " Te has pasado: " + Math.round(carga / sem.carga * 100) + " % de la carga pedida. " +
        "Pasarse no adelanta la rampa" + (v === "subir" ? ": la que viene va según lo previsto, no más." : ".");
    }
    /* LA FUERZA SE DICE, NO DECIDE (Carlos, 2-oct-2026: «la fuerza no es
       importante para mí. El pase que lo diga sin cambiar el veredicto»).
       Desde la semana 2 el veredicto va por carga y la fuerza no puntúa: sin
       esta línea, una semana sin pesas salía igual que una completa. */
    if (v !== "pronto" && cump.fuerza && cump.fuerza.previstos) {
      porque += " Fuerza: " + cump.fuerza.hechos + " de " + cump.fuerza.previstos +
        (cump.fuerza.previstos === 1 ? " bloque." : " bloques.");
    }
    /* Si la semana cae dentro de una pauta médica ya prevista, se dice: si no,
       el veredicto parecería que no ha visto los días marcados. */
    if (sal.parar >= 2 && sal.lesion === 0 && enTratamiento(sem, hasta)) {
      porque += " Hubo " + sal.parar + " días marcados, pero la semana está dentro de " +
        nombreTratamiento(sem, hasta) + ": el plan ya venía rebajado y no se cuenta dos veces.";
    }
    return { v: v, porque: porque, pct: pct, pctAnt: pctAnt, carga: carga,
             cump: cump, sal: sal, porAsistencia: porAsistencia, cerrada: cerrada };
  }

  /* ---------- el lunes, solo ----------
     En cuanto una semana termina, su veredicto se calcula, se guarda y mueve
     la cola. No hay botón que tocar: si el pase dice repetir, se repite. Se
     recorren todos los huecos cerrados, así que da igual cuántos domingos
     lleves sin abrir la app. */
  /* ¿llegan los datos del reloj hasta ese día? */
  function datosCubren(iso) {
    var d = Salud.datos && Salud.datos.dias && Salud.datos.dias[iso];
    return !!(d && typeof d.atl === "number");
  }

  /* ¿Ha traído ya este aparato lo último de GitHub en esta sesión? Sin eso el
     pase no decide: con el estado a medias dictó «7 de 12» el 1-oct a las 0:01.
     Sin sincronización configurada no hay nada que esperar. */
  function estadoAlDia() {
    var S = global.Sync;
    if (!S || !S.configurado || !S.configurado()) return true;
    return !!S.alDiaEnSesion;
  }

  function aplicarPases() {
    if (!P.pase) return 0;
    if (!estadoAlDia()) return 0;
    var reg = registroPase(), hoy = U.hoyISO(), nuevos = 0, guarda = 0;
    var t = tramoNatural(P.rampa[0].desde);
    while (t && guarda++ < 500) {
      /* Se recalcula durante tres días y luego se congela: los datos del reloj
         y del CSV llegan con retraso, y un veredicto dictado el lunes a las
         ocho con la mitad de la semana sin sincronizar sería falso. Pasada la
         ventana, lo dictado queda dictado aunque aparezcan datos nuevos. */
      /* SIN DATOS DEL RELOJ NO HAY PASE (1-oct-2026). Ese día la app dictó el
         de la semana 1 antes de tener salud.json: sólo vio casillas («0 de 12»),
         y como era el primer cálculo y la ventana de tres días ya había pasado,
         lo congeló en el acto. Ahora: si los datos no llegan hasta el último
         día de la semana, no se dicta nada (y lo que se dictó a ciegas se
         quita); y un pase dictado sin datos no se congela nunca. */
      var antesP = reg[t.desde];
      var fresco = !antesP || !antesP.conDatos || (hoy <= U.sumarDias(t.hasta, 3));
      if (t.hasta < hoy && fresco && !datosCubren(t.hasta)) {
        if (antesP && !antesP.conDatos) { delete reg[t.desde]; nuevos++; }
        break;                              // lo que viene detrás depende de éste
      }
      if (t.hasta < hoy && fresco) {
        var ixH = idxHueco(t), p = peldano(ixH);
        var sem = { n: p.n, desde: t.desde, hasta: t.hasta, carga: cargaHueco(ixH, t.i),
                    talla: p.talla, criterio: p.criterio, idx: ixH };
        var r = veredictoSemana(sem, t.hasta, true);
        var des0 = desfaseHasta(t.desde);
        var d = (P.pase.desfases || {})[r.v];
        if (d === undefined) d = 0;
        var desSig = des0 + d;
        if ((t.i + 1) + desSig < 0) desSig = -(t.i + 1);   // el suelo es el primer peldaño
        var antes = reg[t.desde];
        var nuevo = { v: r.v, porque: r.porque, n: sem.n, carga: sem.carga,
                      d: desSig - des0, aplicado: (antes && antes.conDatos && antes.aplicado) || hoy, conDatos: true };
        if (!antes || antes.v !== nuevo.v || antes.d !== nuevo.d || antes.porque !== nuevo.porque || !antes.conDatos) {
          reg[t.desde] = nuevo;
          nuevos++;
        }
      }
      if (t.hasta >= hoy) break;
      var sig = tramoNatural(U.sumarDias(t.hasta, 1));
      if (!sig || sig.desde === t.desde) break;
      t = sig;
    }
    if (nuevos) A.guardar("entreno");
    return nuevos;
  }

  /* el pase que dio forma a la semana en curso */
  function paseVigente(sem) {
    if (!sem) return null;
    var reg = registroPase(), ant = null;
    for (var k in reg) if (k < sem.desde && (!ant || k > ant)) ant = k;
    return ant ? { desde: ant, r: reg[ant] } : null;
  }

  function htmlPaseAplicado(sem) {
    var pv = paseVigente(sem);
    if (!pv) return "";
    var txt = (P.pase.avisoAplicado || {})[pv.r.v];
    if (!txt) return "";
    var clase = pv.r.v === "subir" ? "ok" : (pv.r.v === "parar" ? "parar" : "ojo");
    return '<div class="pase-aplicado ' + clase + '" role="button" tabindex="0" data-bloque="evolucion">' +
      '<span class="et">El pase del lunes · ' + U.esc(P.pase.veredictos[pv.r.v].n) + "</span>" +
      "<b>" + U.esc(txt) + "</b>" +
      "<small>Semana " + pv.r.n + ": " + U.esc(pv.r.porque) +
      " Se aplicó solo el " + U.etiquetaFecha(pv.r.aplicado) + ".</small></div>";
  }

  function barraPase(pct) {
    var p = Math.max(0, Math.min(1.3, pct || 0));
    var clase = pct >= 0.95 ? "ok" : (pct >= 0.7 ? "medio" : "bajo");
    return '<div class="pase-barra"><i class="' + clase + '" style="width:' +
      Math.round((p / 1.3) * 100) + '%"></i><span class="obj"></span></div>';
  }

  /* UN DATO DEL PASE, EN FICHA. El cuarto argumento apaga la ficha, y ese
     argumento ya se le pasaba a la fila de antes —para los dias con
     corticoide— pero aquella solo aceptaba tres y lo tiraba: la VFC y el
     pulso de esos dias se veian como lecturas buenas. Aqui si se usa.
     La fila vieja (`filaPase`) se va: no le quedaba ni una llamada. */
  function datoPase(n, v, c, apagado) {
    return '<div class="pase-dato' + (apagado ? " flojo" : "") + '"><span>' + U.esc(n) + "</span>" +
      "<b>" + (v === null || v === undefined ? "\u2014" : v) + "</b>" +
      (c ? "<small>" + U.esc(c) + "</small>" : "") + "</div>";
  }

  function htmlPase() {
    var cfg = P.pase;
    if (!cfg) return "";
    var hoy = U.hoyISO(), sem = semanaDe(hoy);
    if (!sem) return "";
    var cerrada = hoy >= sem.hasta;
    var hasta = cerrada ? sem.hasta : hoy;
    var r = veredictoSemana(sem, hasta, cerrada);
    var ver = cfg.veredictos[r.v];
    var pl = P.plantillas[tallaDe(sem)];

    var h = '<div class="tarjeta pase pase-' + r.v + '">' +
      '<div class="evo-cab"><h2>' + U.esc(cfg.titulo) + "</h2>" +
      '<span class="pase-etq">Semana ' + sem.n + " · " + U.esc(pl.nombre) + "</span></div>" +
      '<p class="nota-peque evo-pie">' + U.etiquetaFecha(sem.desde) + " – " + U.etiquetaFecha(sem.hasta) +
      (cerrada ? " · semana cerrada" : " · en curso, faltan " + diasEntre(hoy, sem.hasta) + " días") + "</p>";

    /* el veredicto, arriba y en grande */
    h += '<div class="pase-ver"><b>' + U.esc(ver.n) + "</b><small>" + U.esc(r.porque) + " " +
      U.esc(ver.t) + "</small>" +
      (cerrada ? "" : '<em class="prov">Provisional: la semana no ha terminado.</em>') + "</div>";

    /* ---------- LOS TRES BLOQUES DE NÚMEROS, EN REJILLA ----------
       En escritorio iban uno debajo de otro: el pase medía 799 px de alto y
       dejaba cuatrocientos píxeles vacíos a los lados. En tres columnas baja a
       580 y cabe de una vez, con el veredicto y la semana que viene a la vista
       al mismo tiempo. En el móvil no cambia nada —la rejilla sólo se parte en
       tres a partir de 820 px de ancho—, y el texto corrido («Lo que falló»,
       «La semana que viene») sigue a todo el ancho, que es donde se lee.
       Cada dato va en ficha, con el rótulo arriba y la nota debajo: en una
       columna estrecha la nota larga cabe entera, y puesta en fila de tres
       trozos se partía en tres líneas. (Carlos, 24-sep-2026: «opción B».) */
    var bDias, bPeso, bRecu;

    /* 1. carga */
    if (!r.cerrada && !r.cump.previstos) {
      bDias = '<h3 class="evo-sub">Cumplimiento</h3><p class="nota-peque">Todavía nada que juzgar: ' +
        "lo de hoy no cuenta hasta que termine el día.</p>";
    } else if (r.porAsistencia) {
      /* DESDE EL 24-SEP-2026 SE CUENTAN BLOQUES, NO DÍAS, en las semanas que tienen
         bolsillo. El rótulo lo dice para que el número no se lea mal: un día con
         rodillo y fuerza son DOS bloques, y antes contaba como uno solo. */
      bDias = '<h3 class="evo-sub">' + (r.cump.porBloques ? "Cumplimiento" : "Días movidos") + "</h3>" +
        barraPase(r.pct === null ? 0 : r.pct) +
        datoPase(r.cump.porBloques ? "Bloques hechos" : "Días con sesión hecha",
          r.cump.hechos + " de " + r.cump.previstos +
          (r.pct === null ? "" : " \u00b7 " + Math.round(r.pct * 100) + " %"), "") +
        datoPase("Carga registrada", r.carga === null ? null : r.carga,
          "esta semana no se juzga por carga: es la de arranque, a pie");
    } else {
      bDias = '<h3 class="evo-sub">Carga</h3>' + barraPase(r.pct === null ? 0 : r.pct) +
        datoPase("Carga de la semana", r.carga === null ? null : r.carga, "objetivo " + sem.carga) +
        datoPase("Cumplimiento", r.pct === null ? null : Math.round(r.pct * 100) + " %",
          r.pctAnt === null ? "" : "la anterior, " + Math.round(r.pctAnt * 100) + " %") +
        datoPase("Días con sesión hecha", r.cump.hechos + " de " + r.cump.previstos, "");
    }

    /* 2. peso */
    /* baja · 10-oct-2026: «los 7 anteriores» son los siete días justo ANTES de
       los siete de la media. A mitad de semana se solapaban con ellos. */
    var a7 = mediaPesos(hasta, 7), b7 = mediaPesos(U.sumarDias(hasta, -7), 7);
    bPeso = '<h3 class="evo-sub">Peso</h3>';
    if (a7 && a7.n >= 2) {
      var dif = b7 && b7.n >= 2 ? a7.m - b7.m : null;
      var obj = cfg.pesoObjetivo;
      bPeso += datoPase("Media de 7 días", num(a7.m) + " kg", a7.n + (a7.n === 1 ? " pesada" : " pesadas")) +
        datoPase("Contra los 7 anteriores", dif === null ? null : signo(dif) + " kg",
          dif === null ? "hacen falta dos semanas" :
            (dif <= obj[0] ? "más rápido que el objetivo"
              : dif <= obj[1] ? "en el ritmo del plan"
                : dif <= 0 ? "más lento que el objetivo" : "hacia arriba"));
    } else {
      bPeso += '<p class="nota-peque">Con ' + (a7 ? a7.n : 0) + " pesadas no se puede hacer media. Con dos ya sale.</p>";
    }

    /* 3. recuperación */
    var vf = mediaSalud("vfc", sem.desde, hasta), fc = mediaSalud("fcr", sem.desde, hasta);
    var su = mediaSalud("sueno_min", sem.desde, hasta);
    var par = (Salud.datos && Salud.datos.meta && Salud.datos.meta.parametros) || {};
    var farm = Salud.conFarmaco(hasta);
    bRecu = '<h3 class="evo-sub">Recuperación</h3>' +
      datoPase("VFC media", vf ? num(vf.m) + " ms" : null,
        farm ? "con corticoide: sin lectura" : (par.base_vfc ? "tu base " + num(par.base_vfc) : ""), farm) +
      datoPase("FC en reposo media", fc ? Math.round(fc.m) + " lpm" : null,
        farm ? "con corticoide: sin lectura" : (par.base_fcr ? "tu base " + num(par.base_fcr) : ""), farm) +
      datoPase("Sueño medio", su ? hhmm(Math.round(su.m)) : null, "tu media 6h24");

    h += '<div class="pase-rejilla"><div class="pase-bloque">' + bDias +
      '</div><div class="pase-bloque">' + bPeso +
      '</div><div class="pase-bloque">' + bRecu + "</div></div>";

    /* 4. lo que falló, y por qué — a todo el ancho, debajo de la rejilla */
    if (r.cump.fallos.length) {
      h += '<h3 class="evo-sub">Lo que falló</h3>';
      r.cump.fallos.forEach(function (x) {
        var nombres = x.m.map(function (v) { var m = motivo(v); return m ? m.n : v; });
        var clase = "otro";
        x.m.forEach(function (v) {
          var m = motivo(v);
          if (!m) return;
          if (m.efecto === "parar" || m.efecto === "limitar") clase = "salud";
          else if (m.efecto === "agenda" && clase !== "salud") clase = "agenda";
        });
        h += '<div class="pase-fallo ' + clase + '"><b>' +
          DIA_CORTO[U.desdeISO(x.f).getDay()] + " " + U.desdeISO(x.f).getDate() + "</b>" +
          '<span>' + (nombres.length ? U.esc(nombres.join(" · ")) : "sin motivo anotado") + "</span>" +
          (x.nota ? "<small>«" + U.esc(x.nota) + "»</small>" : "") + "</div>";
      });
      h += '<p class="nota-peque" style="margin-top:8px">' +
        (r.sal.agenda && !r.sal.parar && !r.sal.limitar
          ? "Todo lo que falló fue por agenda, no por el cuerpo: eso no cambia la rampa, cambia el calendario."
          : (r.sal.parar || r.sal.limitar
            ? "Lo que falló fue por salud. Eso sí manda sobre la rampa: no se compensa, se recupera."
            : "Sin motivo anotado. Si vuelve a pasar, marca la observación del día: es lo que distingue «no pude» de «no quise».")) + "</p>";
    }

    /* 5. la semana que viene */
    var sig = semanaSiguienteDe(sem);
    h += '<h3 class="evo-sub">La semana que viene</h3>';
    if (!sig) {
      h += '<p class="nota-peque">Última semana de la rampa escrita. Toca decidir la siguiente a mano.</p>';
    } else if (r.v === "pronto") {
      h += '<p class="nota-peque">Se decide el domingo, con la semana cerrada. Hasta entonces esto es solo un espejo de cómo va.</p>';
    } else if (r.v === "subir") {
      h += '<p class="pase-prox">Semana ' + sig.n + " · <b>" + U.esc(P.plantillas[sig.talla].nombre) +
        "</b> · carga objetivo <b>" + sig.carga + "</b>" + (sig.nota ? " · " + U.esc(sig.nota) : "") + "</p>";
    } else if (r.v === "repetir") {
      h += '<p class="pase-prox">Se repite la <b>semana ' + sem.n + "</b>: misma talla y misma carga objetivo (<b>" +
        sem.carga + "</b>). La rampa se retrasa una semana y no pasa nada.</p>";
    } else if (r.v === "bajar") {
      var prev = semanaAbajoDe(sem);
      h += '<p class="pase-prox">Se baja a la carga de la <b>semana ' + prev.n + "</b> (<b>" +
        prev.carga + "</b>) con talla <b>" + U.esc(P.plantillas[prev.talla].nombre) + "</b>.</p>";
    } else {
      h += '<p class="pase-prox">Semana en blanco: <b>' + U.esc(P.plantillas.S.nombre) +
        "</b> si te ves, y si no, descanso. Se retoma donde se dejó.</p>";
    }

    h += '<p class="nota-peque" style="margin-top:12px">' + U.esc(cfg.nota) + "</p></div>";
    return h;
  }

  /* ==================== HASTA DÓNDE LLEGA CADA MEDIDA ====================

     Dos fuentes con dos ritmos distintos, y hasta hoy no se veía cuál era
     cuál. La mayoría de las series llegan solas cada día por intervals. Pero
     el PULSO MÍNIMO del día sólo viene con la exportación de Garmin, que se
     pide a mano: entre exportación y exportación esa línea se queda quieta, y
     quien mire la gráfica sin saberlo pensará que no ha pasado nada.

     Y hay una razón más para pedirla cada dos meses, que no es sólo rellenar
     huecos: la exportación es la fuente BUENA del pulso en reposo. Intervals
     se desvió seis latidos durante todo 2023 sin avisar, y sólo se vio al
     comparar las dos. */
  var CADA_DIAS_GARMIN = 60;
  var ENLACE_GARMIN = "https://www.garmin.com/account/datamanagement/";

  var MEDIDAS_FUENTE = [
    { c: "peso",       n: "Peso",                de: "bascula" },
    { c: "grasa",      n: "Grasa",               de: "bascula" },
    { c: "magra",      n: "Masa magra",          de: "bascula" },
    { c: "vfc",        n: "VFC",                 de: "intervals" },
    { c: "fcr",        n: "Pulso en reposo",     de: "intervals" },
    { c: "pulso_min",  n: "Pulso mínimo del día", de: "garmin" },
    { c: "sueno_min",  n: "Sueño",               de: "intervals" },
    /* Los dos que se estrenan hoy. Sólo llegan con la exportación, así que si no
       salen en esta tabla nadie se entera de que se están quedando viejos. */
    { c: "body_battery_min", n: "Body Battery",   de: "garmin" },
    { c: "estres",     n: "Estrés",              de: "garmin" },
    { c: "pasos",      n: "Pasos",               de: "intervals" },
    { c: "ctl",        n: "Forma y fatiga",      de: "intervals" },
    { c: "vo2max",     n: "VO2 máx",             de: "intervals" },
    /* No es un campo de los días: son las sesiones de sala con sus ejercicios,
       y llegan por el mismo camino que el pulso mínimo. Se mira aparte. */
    { c: "__fuerza",   n: "Kilos en la sala",    de: "garmin" }
  ];

  /* El último día con valor de un campo, mirando las dos fuentes. */
  function ultimoConDato(campo) {
    var ult = null;
    /* los kilos no viven en los días sino en las sesiones de fuerza */
    if (campo === "__fuerza") {
      var ses = (Fuerza.datos && Fuerza.datos.sesiones) || null;
      if (!ses) return null;
      var acts = actividadesJuntas(), i, f;
      for (i = 0; i < acts.length; i++) {
        if (!acts[i] || !acts[i].id || !ses[acts[i].id]) continue;
        f = String(acts[i].fecha || "").slice(0, 10);
        if (f && (!ult || f > ult)) ult = f;
      }
      return ult;
    }
    [Historico.datos, Salud.datos].forEach(function (src) {
      if (!src || !src.dias) return;
      for (var f in src.dias) {
        if (!src.dias.hasOwnProperty(f)) continue;
        var val = src.dias[f][campo];
        if (val == null || val === "") continue;
        if (!ult || f > ult) ult = f;
      }
    });
    return ult;
  }

  /* Los kilos son el caso raro de la tabla: que la última sesión sea de hace
     cuatro meses NO quiere decir que falten datos — quiere decir que hace
     cuatro meses que no pisa la sala. Lo que sí sería un hueco es que la
     última sesión de sala del archivo no tenga sus ejercicios. Eso es lo que
     se mira, y no el calendario. */
  function fuerzaAlDia() {
    var ses = (Fuerza.datos && Fuerza.datos.sesiones) || null;
    if (!ses) return true;
    var acts = actividadesJuntas(), ultima = null, i, a, f;
    for (i = 0; i < acts.length; i++) {
      a = acts[i];
      if (!a || a.dep !== "fue" || !a.id) continue;
      f = String(a.fecha || "").slice(0, 10);
      if (f && (!ultima || f > ultima.f)) ultima = { f: f, id: a.id };
    }
    if (!ultima) return true;
    return !!ses[ultima.id];
  }

  function diasDesde(f) {
    if (!f) return null;
    return diasEntre(f, U.hoyISO());
  }

  /* El aviso que va debajo de una gráfica que depende de la exportación. */
  function avisoFrescura(campo) {
    var ult = ultimoConDato(campo), d = diasDesde(ult);
    if (!ult) return "";
    var tarde = d != null && d > CADA_DIAS_GARMIN;
    return '<p class="nota-peque' + (tarde ? " evo-toca" : "") + '" style="margin:4px 0 0">' +
      "Este dato no llega por intervals: sólo viene con la exportación de Garmin. " +
      "La línea acaba el <b>" + U.esc(U.etiquetaFecha(ult)) + "</b>" +
      (d != null ? " (hace " + d + " día" + (d === 1 ? "" : "s") + ")" : "") + "." +
      (tarde ? ' <b>Toca pedirla otra vez.</b> <a href="' + ENLACE_GARMIN +
               '" target="_blank" rel="noopener">Exportar mis datos de Garmin</a>' : "") +
      "</p>";
  }

  /* El panel de abajo: todas las medidas, hasta dónde llegan y de dónde vienen. */
  /* NO HAY BOTÓN DE IMPORTAR DESDE LA APP, y es a propósito.
     El 21-sep se montó uno que leía un `garmin-dias.json` y lo fundía aquí. Se
     quitó el mismo día: `maestro2.py` ya hace esa importación, la hace mejor
     —los metros subidos y los minutos de intensidad salían mal en la versión
     rápida— y usa otros nombres de columna (`vo2max_bici`, `body_battery_min`,
     `spo2`). Dos importadores con dos vocabularios habrían dejado el histórico
     con columnas duplicadas y nadie sabría cuál mirar.
     La exportación de Garmin se procesa fuera, con `maestro2.py`. */

  /* ==================== las siete que sobran ====================
     En alguna fusión antigua se colaron SIETE registros de origen Garmin en un
     archivo de 2.082. Los siete repiten salidas que ya estaban ese mismo día, y
     los siete traen las calorías infladas: mediana de 3.033 kcal/h contra las
     562 de los registros de intervals. El peor, el del 25-jul-2023: 17.598 kcal
     en 510 minutos son 2.070 kcal/h, que no las quema nadie.

     Que son duplicados se comprueba sumando: ese día los dos registros buenos
     dan 139,87 km, 1.865 m y 514 min; el que sobra dice 140,52 km, 1.800 m y
     510 min. Es el día entero grabado otra vez.

     Esto NO es un detector general de calorías imposibles. Se probó y también
     señalaba una sesión corta y legítima. Es una lista de siete, comprobada una
     por una, y el bloque DESAPARECE SOLO cuando ya no queda ninguna: si un día
     abres esto y no ves nada, es que está hecho. */
  var SOBRAN = [
    { id: "g8428499209",  f: "2022-03-09", n: "Zwift - Midweek Spring Racing",    kcal: 3448 },
    { id: "g8478193643",  f: "2022-03-18", n: "Zwift - Tour of Watopia Stage 3",  kcal: 4722 },
    { id: "g8807598979",  f: "2022-05-12", n: "Madrid Incidencia detectada",      kcal: 838 },
    { id: "g13832121515", f: "2022-05-24", n: "Ciclismo en sala",                 kcal: 3352 },
    { id: "g13832121612", f: "2022-05-24", n: "Ciclismo en sala",                 kcal: 3775 },
    { id: "g11642521142", f: "2023-07-25", n: "La Pedriza por caminos de Tierra", kcal: 17598 },
    { id: "g18650706166", f: "2025-03-27", n: "Ciclismo en sala",                 kcal: 117 }
  ];

  /* EL ARCHIVO VIEJO NO ESTÁ CARGADO EN EVOLUCIÓN, y las siete viven ahí.
     `actividades-historico.json` y `salud-historico.json` se piden sólo al
     abrir la pestaña Actividad o al elegir el rango «Todo»: son cientos de KB y
     no se bajan por si acaso. Así que este panel los pide él, una vez, y se
     repinta cuando llegan. Sin esto el bloque no aparecía nunca —y tampoco las
     filas de las medidas que sólo trae la exportación de Garmin, que era el
     mismo agujero. */
  var pedidoArchivo = false;
  function pedirArchivoViejo() {
    if (pedidoArchivo) return;
    if (ActHistorico.datos && Historico.datos) return;
    pedidoArchivo = true;
    /* CONSERVANDO EL SITIO (23-sep-2026, Carlos: «entro en el plan, voy
       bajando buscando un punto y la pantalla vuelve al principio»).
       No era el guardado en GitHub: eran estas dos descargas. Son ficheros
       gordos y, cuando llegan, repintan la vista entera; con el árbol nuevo el
       navegador manda el scroll arriba. En el ordenador llegan antes de que dé
       tiempo a bajar, y en el móvil llegan justo mientras busca.
       `pintarConservando` ya existía para esto —se usa al anotar una medida— y
       guarda la posición de la ventana y la de cualquier contenedor con
       scroll. */
    var repinta = function () { pintarConservando(); };
    if (!ActHistorico.datos) ActHistorico.cargar(repinta);
    if (!Historico.datos) Historico.cargar(repinta);
  }

  /* BORRAR NO ES INMEDIATO, Y EL BOTÓN TIENE QUE SABERLO.
     El botón de borrar de cualquier ficha no quita la actividad: la apunta en
     `borradas.json` y en `quitar.json`, y quien la saca de verdad del archivo
     es «Rutas al día» cuando pasa. Por eso el 21-sep, tras pulsar «Quitar las
     7», las siete seguían ahí al volver a abrir: el trabajo estaba hecho y este
     bloque no se había enterado.

     Así que las pedidas se apuntan en este aparato y dejan de contar. Cuando
     pase «Rutas al día» desaparecen del archivo y esto se apaga solo. */
  var PEDIDAS = "khb-sobran-pedidas-v1";

  function yaPedidas() {
    try { return JSON.parse(localStorage.getItem(PEDIDAS)) || []; }
    catch (e) { return []; }
  }

  function apuntarPedida(id) {
    var l = yaPedidas();
    if (l.indexOf(String(id)) < 0) l.push(String(id));
    try { localStorage.setItem(PEDIDAS, JSON.stringify(l)); } catch (e) {}
  }

  /* Las que siguen vivas en el archivo Y no se han pedido ya. */
  function sobranVivas() {
    var hay = {}, vivas = [], pedidas = yaPedidas();
    actividadesJuntas().forEach(function (a) { if (a && a.id != null) hay[String(a.id)] = a; });
    SOBRAN.forEach(function (s) {
      if (hay[s.id] && pedidas.indexOf(s.id) < 0) vivas.push({ s: s, a: hay[s.id] });
    });
    return vivas;
  }

  /* Pedidas pero todavía en el archivo: hay que decirlo, o parece que no pasó nada. */
  function sobranEsperando() {
    var hay = {}, n = 0, pedidas = yaPedidas();
    actividadesJuntas().forEach(function (a) { if (a && a.id != null) hay[String(a.id)] = 1; });
    SOBRAN.forEach(function (s) { if (hay[s.id] && pedidas.indexOf(s.id) >= 0) n++; });
    return n;
  }

  var Limpieza = {
    yendo: false,

    html: function () {
      var v = sobranVivas();
      if (!v.length) {
        var esperando = sobranEsperando();
        if (!esperando) return "";
        return '<div class="limpieza">' +
          "<p><b>" + esperando + (esperando === 1 ? " actividad repetida apuntada"
                                                  : " actividades repetidas apuntadas")
          + " para quitar.</b> Salen del archivo cuando pase <b>Rutas al día</b>; " +
          "hasta entonces se siguen viendo.</p></div>";
      }
      var kcal = 0, km = 0;
      v.forEach(function (x) { kcal += x.s.kcal; km += (x.a.km || 0); });
      var lis = v.map(function (x) {
        return "<li>" + U.esc(U.etiquetaFecha(x.s.f)) + " · " + U.esc(x.s.n) +
          " — <b>" + num0(x.s.kcal) + " kcal</b></li>";
      }).join("");
      return '<div class="limpieza">' +
        "<p><b>" + v.length + (v.length === 1 ? " actividad repetida" : " actividades repetidas") +
        "</b> se colaron en una fusión antigua. Cada una repite salidas que ya están " +
        "ese mismo día, y traen las calorías infladas: entre todas suman <b>" +
        num0(kcal) + " kcal</b> y <b>" + num0(Math.round(km)) + " km</b> que no existieron.</p>" +
        "<ul>" + lis + "</ul>" +
        '<button type="button" class="ent-boton" data-limpiar="1">Quitar ' +
        (v.length === 1 ? "la repetida" : "las " + v.length) + "</button>" +
        '<div id="limpieza-dice"></div>' +
      "</div>";
    },

    decir: function (txt, mal) {
      var n = document.getElementById("limpieza-dice");
      if (n) n.innerHTML = '<p class="nota-peque' + (mal ? " evo-toca" : "") +
        '" style="margin:8px 0 0">' + txt + "</p>";
    },

    /* De una en una y en fila: cada borrado toca dos ficheros del repositorio y
       lanzarlos a la vez sería pelearse consigo mismo por el mismo `sha`. */
    lanzar: function () {
      var self = this, v = sobranVivas(), i = 0;
      if (this.yendo || !v.length) return;
      if (!Salud.configurado()) { this.decir("Falta la configuración de GitHub.", true); return; }
      this.yendo = true;
      (function siguiente() {
        if (i >= v.length) {
          self.yendo = false;
          self.decir("Hecho: " + v.length + " apuntadas. Salen del archivo al pasar " +
                     "<b>Rutas al día</b>.");
          try { CacheGrande.removeItem(Salud.CLAVE); } catch (e) {}
          Salud.datos = null; Salud.sha = null;
          Salud.cargar(true, function () { pintarConservando(); });   // el tercer repintado que saltaba
          return;
        }
        var x = v[i];
        self.decir("Quitando " + (i + 1) + " de " + v.length + ": " + U.esc(x.s.n) + "…");
        Borrado.pedir(x.s.id, "actividad", null,
          { fecha: x.s.f, km: x.a.km || 0, nombre: x.s.n },
          function (bien, porque) {
            if (!bien) {
              self.yendo = false;
              self.decir("Se paró en la " + (i + 1) + ": " + U.esc(porque || "no sé por qué") +
                         ". Las anteriores sí entraron.", true);
              return;
            }
            apuntarPedida(x.s.id);
            i++;
            setTimeout(siguiente, 250);       // aire entre commits
          });
      })();
    }
  };

  function num0(v) {
    return Number(v || 0).toLocaleString("es-ES", { maximumFractionDigits: 0 });
  }

  function estiloLimpieza() {
    if (document.getElementById("ent-css-limpieza")) return;
    var e = document.createElement("style");
    e.id = "ent-css-limpieza";
    /* SIN `prefers-color-scheme`. La app se queda CLARA aunque el sistema esté
       en oscuro, así que una regla de modo oscuro aquí pinta el recuadro negro
       sobre una página blanca y el texto se pierde. Pasó el 21-sep con este
       bloque, y ya había pasado antes con las tarjetas del resumen. Colores
       fijos, los mismos que usa el resto. */
    e.textContent =
      ".limpieza{margin:14px 0 2px;padding:14px;border-radius:14px;" +
        "background:#f4f7fa;border:1px solid #dbe4ee;color:#22303c}" +
      ".limpieza p{margin:0 0 8px;font-size:13.5px;line-height:1.45;color:#22303c}" +
      ".limpieza ul{margin:0 0 12px;padding-left:18px;font-size:12.5px;line-height:1.6;" +
        "color:#5b6b7c}" +
      ".limpieza .ent-boton{border:0;border-radius:999px;padding:10px 18px;" +
        "background:#16324f;color:#fff;font:inherit;font-weight:700;" +
        "font-size:14px;cursor:pointer}" +
      ".limpieza .ent-boton:active{transform:translateY(1px)}";
    document.head.appendChild(e);
  }

  function htmlFrescura() {
    if (!Salud.datos) return "";
    estiloLimpieza();
    pedirArchivoViejo();
    var DE = {
      intervals: "llega sola cada día",
      bascula:   "cuando te pesas",
      garmin:    "sólo con la exportación de Garmin"
    };
    var ultGarmin = null, filas = "";
    MEDIDAS_FUENTE.forEach(function (m) {
      var u = ultimoConDato(m.c);
      if (!u) return;
      var d = diasDesde(u);
      if (m.de === "garmin" && m.c !== "__fuerza" && (!ultGarmin || u > ultGarmin)) ultGarmin = u;
      var esFuerza = (m.c === "__fuerza");
      var viejo = esFuerza ? !fuerzaAlDia()
                : (m.de === "garmin" && d != null && d > CADA_DIAS_GARMIN) ||
                  (m.de !== "garmin" && d != null && d > 10);
      var cuando = esFuerza
        ? (viejo ? "faltan sesiones" : "tu última sesión")
        : (d === 0 ? "hoy" : d === 1 ? "ayer" : "" + U.hace(d) + "");
      filas += "<tr" + (viejo ? ' class="evo-toca"' : "") + "><td>" + U.esc(m.n) + "</td>" +
        "<td>" + U.esc(U.etiquetaFecha(u)) + "</td>" +
        "<td>" + U.esc(cuando) + "</td>" +
        "<td>" + U.esc(DE[m.de]) + "</td></tr>";
    });
    if (!filas) return "";

    var dg = diasDesde(ultGarmin);
    var toca = dg != null && dg > CADA_DIAS_GARMIN;
    var cab = ultGarmin
      ? ("<p>La última exportación de Garmin llega hasta el <b>" +
         U.esc(U.etiquetaFecha(ultGarmin)) + "</b>, " + U.hace(dg) + ". " +
         (toca ? "<b>Toca pedir una nueva.</b>"
               : "La siguiente, a partir de los " + CADA_DIAS_GARMIN + " días.") + "</p>")
      : "";

    cab += lineaRevGarmin();
    return '<details class="evo-frescura' + (toca ? " toca" : "") + '">' +
      "<summary>Hasta dónde llega cada medida" +
      (toca ? ' <span class="evo-chip">toca pedir Garmin</span>' : "") + "</summary>" +
      cab +
      '<table class="evo-tabla-frescura"><thead><tr><th>Medida</th><th>Último dato</th>' +
      "<th></th><th>De dónde viene</th></tr></thead><tbody>" + filas + "</tbody></table>" +
      "<p>Pedir la exportación cada dos meses no es sólo para rellenar huecos: " +
      "es la fuente <b>buena</b> del pulso en reposo. Intervals se desvió seis latidos " +
      "durante todo 2023 sin avisar, y sólo se vio al comparar las dos.</p>" +
      '<p><a href="' + ENLACE_GARMIN + '" target="_blank" rel="noopener">' +
      "Exportar mis datos de Garmin</a> — se pide ahí y llega por correo.</p>" +
      "<p>La exportación se procesa en el ordenador con <i>maestro2.py</i>, que " +
      "rehace el histórico entero y corrige lo que intervals haya desviado.</p>" +
      Limpieza.html() +
      "</details>";
  }

  function htmlEvolucion() {
    var FLECHA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M15 5l-7 7 7 7"/></svg>';
    var volver = '<button type="button" class="ent-atras" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>";
    var h = volver;

    h += htmlPase();

    h += '<h3 class="evo-sub" style="margin-top:20px">Las series</h3>';
    /* El selector de arriba ya no manda sobre nada: cada tarjeta lleva el suyo
       al lado de su título. Dos mandos para lo mismo confunden. */
    h += '<p class="nota-peque" style="margin:0 0 10px">Cada tarjeta lleva su propio periodo, ' +
      "y las flechas corren esa ventana entera hacia atrás o hacia delante.</p>";

    if (!Salud.datos) {
      return h + '<div class="tarjeta"><h2>Evolución</h2><p class="nota-peque">' +
        (Salud.estado === "sin-config"
          ? "Hace falta la sincronización con GitHub: Ajustes → Sincronizar."
          : "Todavía no tengo <b>datos/salud.json</b>. Se reintenta al volver a entrar.") + "</p></div>";
    }
    if (pideHistorico() && !Historico.datos) {
      h += '<p class="nota-peque" style="margin:0 0 10px">' +
        (Historico.estado === "cargando" ? "Trayendo el histórico…"
          : Historico.estado === "error" ? "No he podido traer el histórico; se enseña lo reciente."
          : "Trayendo el histórico…") + "</p>";
    }

    var v, bandas;
    var AZUL = "#2f5c8a", VERDE = "#2f6b47", AMBAR = "#c98a1b", ROJO = "#b3402f", GRIS = "#8aa0b5";

    /* ---------- 1. peso, masa magra y grasa ---------- */
    v = ventanaDe("peso"); bandas = bandasFarmaco(v);
    var pes = seriePeso(v), med7 = mediaMovilDias(pes, 7), magra = serieSalud("magra", v);
    var gBas = serieMixta("grasa", v), gCin = serieGrasaCinta(v);   // báscula + lo tecleado a mano
    var cuerpo1, nota1 = "";
    if (pes.length) {
      /* DOS EJES, EN DOS BANDAS (Carlos, 2-oct-2026). El peso ocupa la mitad de
         arriba con su eje a la izquierda; la masa magra, la de abajo con el suyo
         a la derecha. Las dos escalas miden los mismos kilos, así que la pendiente
         de un kilo es la misma en las dos líneas y se ve en el acto si el peso
         baja mientras la magra aguanta. La maqueta que lo decidió está en
         `_pruebas/maqueta-doble-eje.html`. */
      cuerpo1 = grafica({
        desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 112,
        arriba: "kg", alt: "Peso y masa magra", unidadTip: "kg",
        colorEje1: AZUL, ejeIzq: "peso · kg", ejeDer: "masa magra · kg",
        explica: "Dos escalas de kilos: el peso arriba, con su eje a la izquierda y en azul; la masa magra " +
          "abajo, con su eje a la derecha y en verde. Las dos escalas miden los mismos kilos, así que una " +
          "bajada de un kilo tiene la misma pendiente en las dos líneas: si el peso cae y la magra no, lo " +
          "que se va es grasa.",
        series: [{ pts: pes, color: GRIS, ancho: 0.8, marcarUltimo: false },
                 { pts: med7, color: AZUL, ancho: 1.6 },
                 { pts: magra, color: VERDE, ancho: 1.3, eje2: true }]
      }) + leyenda([{ n: "peso (eje izquierdo)", color: GRIS }, { n: "media de 7 días", color: AZUL },
                    { n: "masa magra (eje derecho)", color: VERDE }]);
      if (gBas.length || gCin.length) {
        cuerpo1 += '<h3 class="evo-sub">Grasa: las dos fuentes</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 92, arriba: "%", unidadTip: "%",
          alt: "Grasa por báscula y por cinta", par: ["báscula", "cinta"],
          explica: "Dos formas de medir lo mismo: azul la impedancia de la báscula, roja la fórmula de la cinta. " +
            "Lo que importa es si van juntas.",
          series: [{ pts: gBas, color: AZUL, ancho: 1.4, soloPuntos: gBas.length < 3 },
                   { pts: gCin, color: ROJO, ancho: 1.4, soloPuntos: gCin.length < 3 }]
        }) + leyenda([{ n: "báscula (impedancia)", color: AZUL }, { n: "cinta", color: ROJO }]);
        if (gBas.length && gCin.length) {
          var dif = gCin[gCin.length - 1].v - gBas[gBas.length - 1].v;
          nota1 = "Las dos últimas se separan <b>" + num(Math.abs(dif)) + " puntos</b>. " +
            "Mientras vayan juntas, las dos valen; si se abren, la de la cinta es la que no depende del agua.";
        }
      }
      var prim = pes[0], ult = pes[pes.length - 1], mayorHueco = 0;
      for (var iH = 1; iH < pes.length; iH++) {
        var dH = diasEntre(pes[iH - 1].f, pes[iH].f);
        if (dH > mayorHueco) mayorHueco = dH;
      }
      if (pes.length > 3 && !nota1) {
        nota1 = "Desde " + U.etiquetaFecha(prim.f) + ": <b>" + signo(ult.v - prim.v) + " kg</b>.";
      }
      if (mayorHueco > 21) {
        nota1 += (nota1 ? " " : "") + "Los tramos de guiones son huecos sin pesarte —el mayor, de " +
          mayorHueco + " días—, no bajadas ni subidas lentas.";
      }
    } else {
      cuerpo1 = sinDatos("Sin pesadas en este tramo", "Aquí no se dibuja nada inventado.");
    }
    var ultPeso = pes.length ? pes[pes.length - 1].v : null;
    h += tarjetaEvo("Peso y composición", ultPeso === null ? null : num(ultPeso), "kg",
      "El peso del día oscila más de un kilo por agua y tránsito: la línea gruesa es la media de 7 días, que es la que cuenta.",
      mandoEvo("peso") + tramoEvo("peso") + cuerpo1, nota1);

    /* ---------- 2. VFC, FC en reposo y sueño ---------- */
    v = ventanaDe("recu"); bandas = bandasFarmaco(v);
    var vfc = serieSalud("vfc", v), vfc7 = serieSalud("vfc7", v), fcr = serieSalud("fcr", v);
    var sue = serieSalud("sueno_min", v).map(function (p) { return { f: p.f, v: p.v / 60 }; });
    var cuerpo2, nota2 = "";
    if (vfc.length || fcr.length) {
      var par = (Salud.datos.meta && Salud.datos.meta.parametros) || {};
      /* VFC y pulso en reposo, en gráficas separadas: comparten rango de números
         pero no significan lo mismo, y juntos se aplastaban en una cinta.
         En tramos largos la VFC de cada noche se calla: son cientos de picos. */
      var tramoLargo = diasEntre(v.desde, v.hasta) > 200;

      /* CON FRANJA Y PUNTOS DE COLOR, COMO EL RELOJ. La cola de VFC_VENTANA
         días de más no se dibuja: hace falta para que el primer día del tramo
         ya tenga franja en vez de empezar en blanco. */
      var vfcCola = serieSalud("vfc", { desde: U.sumarDias(v.desde, -(VFC_VENTANA + 30)), hasta: v.hasta });
      var fr = vfcConFranja(vfcCola, v.desde, v.hasta);

      if (fr) {
        function deColor(e) {
          return fr.puntos.filter(function (p) { return p.e === e; });
        }
        var COLOR = { verde: VFC_VERDE, naranja: VFC_NARANJA, rojo: VFC_ROJO_C, gris: "#9aa8a2" };
        var ser = [];
        /* La línea de cada noche, en guiones: es el dato crudo y va detrás.
           Se calla pasados los 70 días, que es más o menos hasta donde se
           distinguen los picos: a seis meses son doscientas rayas y tapan la
           franja, que es lo que hay que mirar. El reloj la enseña sólo en la
           vista de cuatro semanas, por lo mismo. */
        var diasV = diasEntre(v.desde, v.hasta);
        var cabenNoches = tocanNoches(diasV);
        /* En tramos largos se afina y se aclara: con trescientas noches la
           raya gorda es una mancha, pero fina todavía deja ver la forma. */
        if (cabenNoches) ser.push({ pts: vfc, color: "#8d9a94",
                                    ancho: diasV > 200 ? 0.5 : 1,
                                    guiones: true, marcarUltimo: false });
        ["gris", "verde", "naranja", "rojo"].forEach(function (e) {
          var pts = deColor(e);
          if (pts.length) ser.push({ pts: pts, color: COLOR[e], soloPuntos: true,
                                     radio: tramoLargo ? 1.1 : 2.2, marcarUltimo: false });
        });
        var ult = fr.puntos[fr.puntos.length - 1];
        var ultInf = fr.inf.length ? fr.inf[fr.inf.length - 1].v : null;
        var ultSup = fr.sup.length ? fr.sup[fr.sup.length - 1].v : null;

        cuerpo2 = grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 118, arriba: "VFC · ms", unidadTip: "ms",
          alt: "Variabilidad de la frecuencia cardíaca con su franja de referencia",
          explica: "La variabilidad del latido mientras duermes: cuanto más alta, más recuperado. " +
            "La franja gris es lo normal EN TI —el rango central de tus últimas " + VFC_VENTANA +
            " noches—, no lo normal en la población. Cada punto es la media de 7 noches: " +
            "verde dentro de la franja, naranja por debajo y rojo cuando se aleja. " +
            "Lo que se mira es si el punto entra o sale, no el número.",
          franja: { sup: fr.sup, inf: fr.inf, color: "#dfe4e2", opacidad: 0.85 },
          series: ser
        }) + leyenda([
          { n: "equilibrada", color: VFC_VERDE },
          { n: "desequilibrada", color: VFC_NARANJA },
          { n: "baja", color: VFC_ROJO_C },
          { n: "lo normal en ti", color: "#dfe4e2" }
        ].concat(cabenNoches ? [{ n: "cada noche", color: "#8d9a94", guiones: true }] : [])) +
          '<div class="evo-rangos noches">' + botonNoches(diasV) + "</div>";

        if (ult && ultInf !== null) {
          cuerpo2 += '<p class="nota-peque" style="margin:4px 0 0">Ahora mismo: <b>' +
            num(ult.v) + " ms</b> de media de 7 noches, con lo normal en ti entre <b>" +
            Math.round(ultInf) + "</b> y <b>" + Math.round(ultSup) + " ms</b>.</p>";
        }
      } else {
        cuerpo2 = grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 104, arriba: "VFC · ms", unidadTip: "ms",
          alt: "Variabilidad de la frecuencia cardíaca",
          explica: "La variabilidad del latido mientras duermes: cuanto más alta, más recuperado. " +
            "Todavía no hay noches suficientes para dibujar tu franja de referencia.",
          lineasH: par.base_vfc ? [{ v: par.base_vfc, color: "#cfdcea", etq: "tu base" }] : [],
          series: (tramoLargo ? [] : [{ pts: vfc, color: "#c3d3e2", ancho: 0.7, marcarUltimo: false }])
            .concat([{ pts: vfc7, color: AZUL, ancho: 1.5 }])
        }) + leyenda([{ n: "media de 7 días", color: AZUL }].concat(
          tramoLargo ? [] : [{ n: "cada noche", color: "#c3d3e2" }]));
      }
      /* PULSO EN REPOSO Y PULSO MÍNIMO DEL DÍA, EN LA MISMA GRÁFICA.
         Antes iban en dos gráficas apiladas y así había que medir a ojo, entre
         dos dibujos con escalas distintas, lo único que importa del par: cuánto
         se separan. Juntos es el hueco entre las dos líneas y se ve solo.
         Comparten unidad (lpm), así que compartir escala no engaña.

         MEDIDO sobre los 1.962 días en que existen las dos (21-sep-2026):
         el pulso en reposo que manda intervals cambia de valor el 86 % de los
         días y el mínimo el 84 %, los dos con un salto típico de 2 lpm; el
         mínimo va 4-5 latidos por debajo. El campo de reposo que trae la
         exportación de Garmin es otra cosa: sólo cambia el 38 % de los días,
         con salto típico CERO. Es una línea base lenta y por eso no se pinta
         aquí: no avisa de nada.

         Una corrección, porque antes estaba escrito al revés: en la gripe A de
         marzo de 2023 el que se disparó fue el de intervals (54 → 72), no el
         mínimo, que subió un día a 55 y volvió a 46. Y ojo con ese año: en
         2023 intervals anduvo seis latidos por encima de Garmin de enero a
         diciembre (52,1 contra 45,7), que es justo la desviación conocida.

         El mínimo no llega por intervals: sólo viene con la exportación de
         Garmin, así que su línea se acaba donde acabó la última. Eso se dice
         debajo, no se disimula. */
      var pmin = serieSalud("pulso_min", v);
      if (fcr.length || pmin.length) {
        var serPulso = [];
        serPulso = serPulso.concat(conMedia(fcr, "#e8cf9a", AMBAR))
                            .concat(conMedia(pmin, "#c9a9e6", "#7b2fbf"));
        cuerpo2 += '<h3 class="evo-sub">Pulso en reposo y pulso mínimo</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 96, arriba: "lpm", unidadTip: "lpm",
          alt: "Pulso en reposo y pulso mínimo del día",
          explica: "De cada color hay dos líneas: la fina es el dato de ese día y la gruesa su media " +
            "de 7 días. Ámbar, el pulso en reposo de cada noche; morado, el latido más bajo de todo el día, " +
            "que suele ir cuatro o cinco latidos por debajo. Aquí bajar es mejorar, al revés que arriba. " +
            "Lo que dice algo no es cada línea por su lado sino la distancia entre las dos: cuando se " +
            "abren o se juntan, ahí ha pasado algo.",
          lineasH: par.base_fcr ? [{ v: par.base_fcr, color: "#eccf9a", etq: "tu base" }] : [],
          series: serPulso
        }) + leyenda([{ n: "en reposo", color: AMBAR }].concat(
          pmin.length ? [{ n: "mínimo del día", color: "#7b2fbf" }] : []));
        if (pmin.length) cuerpo2 += avisoFrescura("pulso_min");
        else cuerpo2 += '<p class="nota-peque" style="margin:4px 0 0">' +
          "El <b>pulso mínimo del día</b> todavía no tiene ni un dato: no llega por intervals, " +
          'sólo con la exportación de Garmin. <a href="' + ENLACE_GARMIN +
          '" target="_blank" rel="noopener">Exportar mis datos de Garmin</a> y la segunda línea aparece sola.</p>';
      }
      if (sue.length) {
        cuerpo2 += '<h3 class="evo-sub">Sueño</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 88, arriba: "horas", min: 0, unidadTip: "h",
          alt: "Horas de sueño por noche",
          explica: "Horas dormidas cada noche, con la referencia de 7 h. Las dos últimas son las que pesan en el día de hoy.",
          lineasH: [{ v: 7, color: "#cfdcea", etq: "7 h" }],
          series: [{ pts: tramoLargo ? mediaMovilDias(sue, 7) : sue, color: "#7fa8cd",
                     barras: !tramoLargo, ancho: 1.2, opacidad: 0.85 }].concat(
                   (!tramoLargo && sue.length >= 10)
                     ? [{ pts: mediaMovilDias(sue, 7), color: "#2f5c8a", ancho: 1.6,
                          marcarUltimo: false }] : [])
        }) + '<p class="nota-peque" style="margin:4px 0 0">' +
          (tramoLargo ? "En tramos largos, la media móvil de siete noches."
                      : "Una barra por noche; la línea azul, la media de 7.") + "</p>";
      }
      /* ========== LAS TRES TARJETAS DEL SUEÑO (22-sep-2026) ==========
         Vienen de una pregunta suya: «¿qué fase fijamos como la buena?». La
         respuesta de manual es el sueño profundo. Medido sobre sus 1.300
         noches desde 2023, en él NO se sostiene:

           parte de la noche   con su VFC   con su pulso mínimo
           profundo               +0,03          −0,04
           REM                    +0,05          −0,22
           dormido en total       +0,06          −0,20
           nota de Garmin         +0,25          −0,41

         El profundo sale en cero, y no por falta de recorrido: su media de 30
         noches va de 37 a 72 minutos. Sencillamente, cuando sube no pasa nada.
         Así que no se fija ninguna fase como «la buena»: se enseñan las dos que
         importan y se deja que él vea cuál se mueve.

         (Hay una casilla que correlaciona mucho más, el estrés nocturno, −0,44
         con la VFC. Se descarta a propósito: Garmin lo calcula A PARTIR de la
         VFC, así que pintarla sería dibujar la VFC contra sí misma.)

         OJO CON LA FUENTE: las fases NO llegan con la sincronización de cada
         noche —comprobado en salud.json, que sólo trae el total dormido, la
         nota, la respiración y el Body Battery—. Vienen con la exportación de
         Garmin que se pide cada dos meses, así que estas tarjetas se acaban
         donde acabó la última descarga. Eso se dice, no se disimula. */
      var prof = serieSalud("sueno_profundo", v), rem = serieSalud("sueno_rem", v);
      var totS = serieSalud("sueno_min", v);
      if (prof.length > 10 && rem.length > 10) {
        /* En PORCENTAJE de la noche y no en minutos: si una noche duermes
           cinco horas y otra ocho, los minutos de cada fase suben solos sin
           que la noche sea mejor. El porcentaje dice cómo repartiste lo que
           dormiste, que es lo que se quiere mirar. */
        var porTot = {};
        totS.forEach(function (p) { if (p.v > 0) porTot[p.f] = p.v; });
        function enPorciento(serie) {
          var out = [];
          serie.forEach(function (p) {
            if (porTot[p.f]) out.push({ f: p.f, v: 100 * p.v / porTot[p.f] });
          });
          return out;
        }
        var pPro = enPorciento(prof), pRem = enPorciento(rem);
        var mPro = mediaMovilDias(pPro, 30), mRem = mediaMovilDias(pRem, 30);
        /* La línea de cada noche sólo cuando se distingue: a seis meses son
           ciento ochenta picos y tapan la media, que es lo que hay que leer. */
        var finos = diasEntre(v.desde, v.hasta) <= 120;
        cuerpo2 += '<h3 class="evo-sub">En qué se te va la noche</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 100, arriba: "% de la noche",
          unidadTip: "%", alt: "Reparto de las fases del sueño",
          explica: "Cuánto de cada noche es sueño profundo y cuánto REM, en porcentaje y no en " +
            "minutos: así una noche larga y una corta se comparan igual. La línea fina es cada " +
            "noche; la gruesa, la media de 30.",
          series: (finos ? [{ pts: pPro, color: "#b9cbdd", ancho: 0.5, marcarUltimo: false },
                            { pts: pRem, color: "#e2c89a", ancho: 0.5, marcarUltimo: false }] : [])
            .concat([{ pts: mPro, color: AZUL, ancho: 2 },
                     { pts: mRem, color: "#b3762f", ancho: 2 }])
        }) + leyenda([{ n: "profundo", color: AZUL }, { n: "REM", color: "#b3762f" }]);
        if (mPro.length && mRem.length) {
          cuerpo2 += '<p class="nota-peque" style="margin:4px 0 0">Ahora mismo: <b>' +
            num(mPro[mPro.length - 1].v) + " %</b> de profundo y <b>" +
            num(mRem[mRem.length - 1].v) + " %</b> de REM, en media de 30 noches. " +
            "Tu media desde 2023 es 13,3 % y 14,4 %." +
            "</p>";
        }
        cuerpo2 += avisoFrescura("sueno_profundo");
      }

      /* LA NOTA DE LA NOCHE, leída como la VFC. Es la que mejor acompaña a su
         recuperación —0,41 contra el pulso mínimo, diez veces más que
         cualquier fase suelta—, y hasta hoy no se pintaba en ninguna parte. */
      var notaS = serieSalud("pt_sueno", v);
      /* El listón va en las noches del TRAMO, no en las de la franja: la franja
         se saca de la cola de 150 días que se pide aparte, así que en «1 mes»
         —treinta noches— también sale. Antes pedía 40 y la tarjeta desaparecía
         justo en el tramo que más se mira. */
      if (notaS.length > 5) {
        var colaN = serieSalud("pt_sueno", { desde: U.sumarDias(v.desde, -(VFC_VENTANA + 30)), hasta: v.hasta });
        var frN = vfcConFranja(colaN, v.desde, v.hasta, null);
        if (frN) {
          var COLN = { verde: VFC_VERDE, naranja: VFC_NARANJA, rojo: VFC_ROJO_C, gris: "#9aa8a2" };
          var serN = [];
          ["gris", "verde", "naranja", "rojo"].forEach(function (e) {
            var pts = frN.puntos.filter(function (x) { return x.e === e; });
            if (pts.length) serN.push({ pts: pts, color: COLN[e], soloPuntos: true,
                                        radio: diasEntre(v.desde, v.hasta) > 200 ? 1.1 : 2.2,
                                        marcarUltimo: false });
          });
          cuerpo2 += '<h3 class="evo-sub">La nota de la noche</h3>' + grafica({
            desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 100, arriba: "de 100",
            unidadTip: "", alt: "Puntuación de sueño con su franja de referencia",
            explica: "La nota que Garmin pone a cada noche, leída igual que la VFC: media de 7 " +
              "noches y franja con lo normal en ti. De todo lo que mide el reloj mientras duermes, " +
              "es lo que mejor acompaña a tu recuperación.",
            franja: { sup: frN.sup, inf: frN.inf, color: "#dfe4e2", opacidad: 0.85 },
            series: serN
          }) + leyenda([
            { n: "dentro", color: VFC_VERDE },
            { n: "por debajo", color: VFC_NARANJA },
            { n: "baja", color: VFC_ROJO_C },
            { n: "lo normal en ti", color: "#dfe4e2" }
          ]);
        }
      }

      /* LA NOCHE, DÍA A DÍA (idea suya, 22-sep-2026): todas las medidas de la
         noche una debajo de otra y con el MISMO eje de fechas.
         No se mezclan en una sola gráfica a propósito: una nota sobre 100, un
         porcentaje de oxígeno, respiraciones por minuto y un número de veces
         no comparten escala, y juntarlas obligaría a inventar una. Apiladas y
         alineadas se lee lo que él quería: la COLUMNA, o sea qué hizo cada
         medida la misma noche. */
      var LAS_DE_LA_NOCHE_SPO2_COLOR = null;
      var LAS_DE_LA_NOCHE = [
        { c: "pt_sueno",     n: "Nota de sueño", u: "de 100",       col: AZUL },
        { c: "body_battery", n: "Body Battery",  u: "al despertar", col: "#3f8f6b" },
        /* v534 (Carlos, 12-oct): en color, la respiración DURMIENDO que apunta
           él; en gris, la de Garmin, sin juntarlas. Medido con 14 noches (18-sep
           a 2-oct): la línea de Garmin es «avgWakingRespirationValue», la media
           DESPIERTO — coincide con su «despierto» las 14 noches y con su
           «durmiendo» solo 5 de 15. Por eso no cuadraba. La de despierto tiene
           su propia historia (resp_despierto). */
        /* v535 (Carlos, 12-oct): «¿podría ir superpuesta con saturación y darle
           más altura? se ve bien la bajada del SpO2 y la subida de la respiración
           si se producen juntas». Una fila el doble de alta, doble eje: la
           respiración arriba, la saturación (barras de color) abajo, la misma
           columna para la misma noche. La fila de Saturación de abajo se
           dibuja aquí y ya no sale sola (`enOtra`). */
        { c: "respiracion",  n: "Respiración y saturación", u: "rpm arriba · % O₂ abajo", col: "#7b5ea7",
          alto: 92, junto: "spo2_noche",
          series: function (v) {
            var g = serieSalud("respiracion", v), m = serieApp("resp_sueno", v), out = [];
            if (g.length) out.push({ pts: g, color: GRIS, ancho: 1, marcarUltimo: false, soloPuntos: g.length < 2 });
            if (m.length) out.push({ pts: m, color: "#7b5ea7", ancho: 1.3, tip: true, soloPuntos: m.length < 2 });
            return out;
          } },
        { c: "sueno_veces",  n: "Despertares",   u: "veces",        col: AMBAR, barras: true },
        /* LA SATURACIÓN, EN BARRAS DE COLOR  ·  5-oct-2026. Carlos: «ponla
           como barras, de distinto color según sea un valor bueno, normal o
           bajo, siguiendo el código de color de Garmin».
           Las franjas son las de Garmin (90-100 / 80-89 / 70-79 / <70) pero
           con SUS colores, para que no desentone con el resto de la app.
           Aquí la barra NO se lee por altura —la saturación se mueve en seis
           puntos y no tiene cero— sino por COLOR: la franja es el dato, y por
           eso va dicha en el pie del panel. */
        { c: "spo2_noche",   n: "Saturación",    u: "% de O₂", col: ROJO,
          barras: true, enOtra: true,
          colorDe: LAS_DE_LA_NOCHE_SPO2_COLOR = function (v) {
            return v >= 90 ? "#2f6b47"          // 90-100: bien
                 : v >= 80 ? "#e0a93c"          // 80-89
                 : v >= 70 ? "#d9772b"          // 70-79
                 : "#b3402f";                   // por debajo de 70
          },
          vacio: "sin datos todavía — la pulsioximetría nocturna se activó el 17 de septiembre; " +
                 "aparecerá con la próxima exportación de Garmin",
          /* v534 (Carlos, 12-oct): la fila se paraba en la última exportación
             (2-oct) aunque él teclea la SpO2 desde el 9-oct. Ahora entra lo
             tecleado, y si una noche tiene las dos manda Garmin; la tecleada,
             más clara, es la de respaldo.
             OJO, medido: lo que él teclea coincide con la media DEL DÍA de
             Garmin («averageSpo2Value», campo spo2) las 15 noches del 18-sep
             al 2-oct, y NO con la del resumen del sueño (spo2_noche), que va
             1-2 puntos distinta. Así que el Garmin que manda aquí es ese, el
             mismo número que él lee: si no, la fila mezclaría dos medidas. */
          series: function (v) {
            var g = serieSalud("spo2", v).filter(function (p) { return p.f >= "2026-09-17"; }),
                hay = {}, m;
            g.forEach(function (p) { hay[p.f] = true; });
            m = serieApp("spo2_noche", v).filter(function (p) { return !hay[p.f]; });
            var col = LAS_DE_LA_NOCHE_SPO2_COLOR, out = [];
            if (g.length) out.push({ pts: g, color: ROJO, barras: true, colorDe: col, opacidad: 0.85, marcarUltimo: false });
            if (m.length) out.push({ pts: m, color: ROJO, barras: true, colorDe: col, opacidad: 0.45, marcarUltimo: false });
            return out;
          } }
      ];
      var filasNoche = "", hayAlguna = false;
      LAS_DE_LA_NOCHE.forEach(function (m) {
        if (m.enOtra) return;
        var sers = m.series ? m.series(v) : null, extra = {};
        if (m.junto) {
          var otra = LAS_DE_LA_NOCHE.filter(function (x) { return x.c === m.junto; })[0];
          var s2 = otra && otra.series ? otra.series(v) : [];
          s2.forEach(function (x) { x.eje2 = true; });
          var r1 = (sers || []).filter(function (x) { return x.tip; })[0] || (sers || [])[0];
          var p2 = [].concat.apply([], s2.map(function (x) { return x.pts; }))
            .sort(function (a, b) { return a.f < b.f ? -1 : 1; });
          sers = (sers || []).concat(s2);
          extra = { mismosMargenes: true, escala: false, ejeIzq: "", ejeDer: "",
                    par: ["respiración", "SpO2"], tipPar: [r1 ? r1.pts : [], p2] };
          if (!r1 || !p2.length) delete extra.tipPar;
        }
        var pts = sers ? [].concat.apply([], sers.map(function (x) { return x.pts; })) : serieSalud(m.c, v);
        filasNoche += '<div class="fila-noche"><b>' + U.esc(m.n) + "<small>" + U.esc(m.u) + "</small></b>";
        if (!pts.length) {
          filasNoche += '<p class="sin-noche">' + U.esc(m.vacio || "sin datos en este tramo") + "</p></div>";
          return;
        }
        hayAlguna = true;
        var oG = {
          desde: v.desde, hasta: v.hasta, alto: m.alto || 40, arriba: "", unidadTip: m.u,
          alt: m.n, ajustarFin: false, ajustarIni: false, fechas: false,
          series: sers || [{ pts: pts, color: m.col, ancho: 1.1, barras: !!m.barras,
                     colorDe: m.colorDe || null,
                     opacidad: 0.85, marcarUltimo: !m.barras }]
        };
        for (var kx in extra) oG[kx] = extra[kx];
        filasNoche += grafica(oG) + "</div>";
      });
      if (hayAlguna) {
        cuerpo2 += '<h3 class="evo-sub">La noche, día a día</h3>' +
          '<p class="graf-pie" style="margin:0 0 6px">Todas las medidas de la noche con el mismo ' +
          'eje de fechas. No se mezclan en una sola línea a propósito: son unidades distintas y ' +
          'juntarlas sería inventar. Lo que se lee aquí es la columna — qué hizo cada medida la ' +
          'misma noche. En la saturación manda el COLOR, no la altura: ' +
          '<b style="color:#2f6b47">verde 90-100 %</b>, <b style="color:#e0a93c">ámbar 80-89 %</b>, ' +
          '<b style="color:#d9772b">naranja 70-79 %</b>, <b style="color:#b3402f">rojo por debajo de 70</b> ' +
          '(las franjas de Garmin); las barras claras son las que tecleas tú, y se cambian por la de ' +
          'Garmin cuando llega la exportación. La fila alta junta la respiración (arriba: morado la tuya ' +
          'durmiendo, gris la de Garmin, que es la media <b>despierto</b>) y la saturación (barras, abajo): ' +
          'si una noche sube la una y baja la otra, se ve en la misma columna.</p><div class="panel-noche">' + filasNoche +
          '<div class="fila-noche"><b></b><p class="fechas-noche"><span>' +
          U.esc(U.etiquetaFecha(v.desde)) + "</span><span>" +
          (v.hasta === U.hoyISO() ? "hoy" : U.esc(U.etiquetaFecha(v.hasta))) +
          "</span></p></div></div>";
      }

      cuerpo2 += '<h3 class="evo-sub" id="m12-graf">Lo que mira el aviso M12</h3>' + htmlM12(M12_SEM);

      if (bandas.length) {
        nota2 = "El tramo sombreado es el del corticoide: <b>ahí no se interpreta nada</b>, " +
          "porque el fármaco baja la VFC y sube el pulso por sí solo.";
      }
      /* Por qué la VFC empieza en 2024 y no en 2022, dicho donde se ve. */
      if (v.desde < VFC_DESDE) {
        nota2 += (nota2 ? " " : "") +
          "La VFC arranca el <b>12 de febrero de 2024</b>, que es cuando empezó a medirla el reloj. " +
          "Lo de antes lo tomaba una app con la cámara del móvil —saltaba veinte milisegundos " +
          "de una noche a otra, contra los cinco de ahora— y no es la misma medida, así que " +
          "no se pinta.";
      }
    } else {
      cuerpo2 = sinDatos("Sin datos de recuperación en este tramo");
    }
    h += tarjetaEvo("Recuperación", vfc7.length ? num(vfc7[vfc7.length - 1].v) : null, "ms",
      "La VFC dice lo que ya pasó; el sueño y la carga dicen lo que va a pasar.",
      mandoEvo("recu") + tramoEvo("recu") + cuerpo2, nota2);

    /* ---------- 2a. variabilidad: noche (reloj) y mañana (banda), v340 ----------
       Justo debajo de Recuperación, que enseña la noche sola: así quedan seguidas
       la noche sola y la noche frente a la mañana. (Carlos, 2-oct-2026.) */
    h += tarjetaVfcNocheManana();

    /* ---------- 2b. batería y estrés ----------
       Dos series que llevaban 2.476 días bajadas y sin pintar. Van juntas
       porque son la misma pregunta por los dos lados: cuánto te queda en el
       depósito y cuánto te lo están vaciando.

       LA BATERÍA SE PINTA POR EL MÍNIMO, NO POR EL MÁXIMO. El máximo dice a
       qué hora te levantaste; el mínimo dice si el día te vació. Y aquí el
       mínimo tiene un suelo: Garmin no baja de 5, así que un 5 no es «casi
       vacío», es «vacío y no sabemos cuánto más». Por eso hay una raya en el 5
       y se cuenta cuántos días la tocan: esa cuenta dice más que la media.

       EL ESTRÉS trae dos números por día: el de todo el día y el de mientras
       duermes. El de la noche es el que vale, porque el del día se ensucia con
       el entreno —pedalear sube el estrés de Garmin sin que pase nada malo—.
       Medido: en el covid de junio de 2024 el del día saltó de 37 a 62 el 17,
       antes de que nada más se moviera.

       No llegan por intervals: sólo con la exportación de Garmin. Se dice
       debajo. */
    v = ventanaDe("bat"); bandas = bandasFarmaco(v);
    var bbMax = serieSalud("body_battery", v), bbMin = serieSalud("body_battery_min", v);
    var bbCar = serieSalud("bb_carga", v), bbGas = serieSalud("bb_gasto", v);
    var est = serieSalud("estres", v), estN = serieSalud("sueno_estres", v);
    if (bbMin.length || est.length || vistaDe("bat").des > 0) {
      var cuerpoB = "", notaB = "";
      var largoB = diasEntre(v.desde, v.hasta) > 200;
      if (bbMin.length) {
        cuerpoB += grafica({
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 96, arriba: "batería",
          min: 0, unidadTip: "",
          alt: "Body Battery, lo más alto y lo más bajo de cada día",
          /* Sin raya en el 5: la propia línea morada está ahí pegada casi todos
             los días y las dos juntas no se distinguían. Lo del suelo se dice
             con palabras en la nota, que además lo cuenta. */
          explica: "Verde, con cuánta batería llegaste a lo más alto del día; morado, a cuánto " +
            "bajaste. La morada se pega al fondo porque Garmin no baja de 5: ahí ya no mide.",
          series: [{ pts: largoB ? mediaMovilDias(bbMax, 7) : bbMax, color: VERDE, ancho: 1.2 },
                   { pts: largoB ? mediaMovilDias(bbMin, 7) : bbMin, color: "#7b2fbf", ancho: 1.2 }]
        }) + leyenda([{ n: "lo más alto del día", color: VERDE },
                      { n: "lo más bajo", color: "#7b2fbf" }]);
        /* La cuenta de días en el suelo: es lo que de verdad se lee aquí. */
        var suelo = 0;
        bbMin.forEach(function (p) { if (p.v <= 5) suelo++; });
        var pc = bbMin.length ? Math.round(100 * suelo / bbMin.length) : 0;
        notaB = "En este tramo la batería llegó al suelo <b>" + suelo + " de " + bbMin.length +
          " días</b> (" + pc + " %).";
        if (bbCar.length && bbGas.length) {
          var mc = bbCar.reduce(function (t, p) { return t + p.v; }, 0) / bbCar.length;
          var mg = bbGas.reduce(function (t, p) { return t + p.v; }, 0) / bbGas.length;
          notaB += " Cargas <b>" + num(mc, 0) + "</b> durmiendo y gastas <b>" + num(mg, 0) +
            "</b> despierto, de media" +
            (Math.abs(mc - mg) < 3 ? ": empatas, pero empatas saliendo del suelo."
             : mc > mg ? ": repones más de lo que gastas." : ": gastas más de lo que repones.");
        }
      }
      if (est.length || estN.length) {
        cuerpoB += '<h3 class="evo-sub">Estrés</h3>' + grafica({
          /* Sin 0-100 forzado: el estrés se mueve entre 23 y 66 y con la escala
             entera se quedaba aplastado contra el suelo, que es lo que le pasaba
             al sueño antes. La escala la pone el dato. */
          desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 88, arriba: "estrés",
          unidadTip: "",
          alt: "Estrés medio del día y de la noche",
          explica: "De cada color hay dos líneas: la fina es cada día y la gruesa su media de 7. " +
            "El de la noche es el que vale: el del día sube con el entreno sin que pase " +
            "nada malo. En el covid de junio de 2024 el del día saltó de 37 a 62 antes de que " +
            "se moviera ninguna otra cosa.",
          series: conMedia(est, "#dde7f0", "#8fadc7")
            .concat(conMedia(estN, "#e3b3ab", ROJO))
        }) + leyenda((est.length ? [{ n: "todo el día", color: "#8fadc7" }] : [])
          .concat(estN.length ? [{ n: "durmiendo", color: ROJO }] : []));
      }
      cuerpoB += avisoFrescura(bbMin.length ? "body_battery_min" : "estres");
      if (!bbMin.length && !est.length) cuerpoB = sinDatos("Sin batería ni estrés en este tramo") + cuerpoB;
      var ultBB = bbMin.length ? bbMin[bbMin.length - 1].v : null;
      h += tarjetaEvo("Batería y estrés", ultBB === null ? null : num(ultBB, 0), "de 100",
        "Cuánto te queda en el depósito y cuánto te lo están vaciando.",
        mandoEvo("bat") + tramoEvo("bat") + cuerpoB, notaB);
    }

    /* ---------- 3. forma, fatiga y carga contra la rampa ---------- */
    v = ventanaDe("forma"); bandas = bandasFarmaco(v);
    var ctl = serieSalud("ctl", v), atl = serieSalud("atl", v);
    var cs = seriesCargaSemanal();
    var cuerpo3, nota3 = "";
    if (ctl.length) {
      cuerpo3 = grafica({
        desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 219, arriba: "puntos", min: 0,
        unidadTip: "puntos",
        alt: "Forma y fatiga",
        explica: "Azul la forma, que es la carga acumulada de seis semanas; roja la fatiga, la de una. " +
          "Cuando la roja se queda arriba mucho tiempo, viene el parón.",
        series: [{ pts: ctl, color: AZUL, ancho: 1.5 },
                 { pts: atl, color: ROJO, ancho: diasEntre(v.desde, v.hasta) > 200 ? 0.7 : 1.1 }]
      }) + leyenda([{ n: "forma (CTL)", color: AZUL }, { n: "fatiga (ATL)", color: ROJO }]) +
        htmlBalance(ctl, atl);
      if (cs.objetivos.length) {
        cuerpo3 += '<h3 class="evo-sub">Carga de cada semana contra el objetivo</h3>' + grafica({
          desde: cs.desde, hasta: cs.hasta, alto: 190, arriba: "carga semanal \u00b7 la rampa entera",
          min: 0,
          alt: "Carga semanal real frente al objetivo del plan",
          explica: "Una barra clara por semana con lo que pide la rampa —las trece escritas y el crucero " +
            "que viene detrás, hasta el techo de 700—, y encima en verde lo que llevas hecho.",
          /* EL GLOBO SALE EN TODAS LAS BARRAS, no solo en la verde (Carlos,
             23-sep-2026: «solo sale banner en la columna rellena, debería salir
             en todas, con la carga prevista, y si hay carga hecha esa semana por
             dónde va»). Se consigue con el modo PAREJA que ya existía para la
             tensión alta y baja: la serie que se lee es la del OBJETIVO —que
             tiene un punto por cada semana hasta diciembre— y lo hecho viaja de
             acompañante. Las semanas sin hacer enseñan solo lo que piden. */
          par: ["pide la rampa", "llevas hecho"],
          series: [{ pts: cs.objetivos, color: "#cfdcea", barras: true, marcarUltimo: false,
                     techo: "#8fa8bf", tip: true },
                   { pts: cs.reales, color: VERDE, barras: true, marcarUltimo: false }]
        }) + leyenda([{ n: "objetivo de la rampa", color: "#cfdcea" }, { n: "lo hecho", color: VERDE }]);
      }
      var u3 = ctl[ctl.length - 1], p3 = ctl[0];
      nota3 = "Verde es lo que el plan propone, no lo que ha pasado: <b>nunca se mezclan en la misma línea</b>." +
        (ctl.length > 3 ? " La forma va de " + num(p3.v) + " a " + num(u3.v) + " en este tramo." : "");
    } else {
      cuerpo3 = sinDatos("Sin carga registrada en este tramo");
    }
    h += tarjetaEvo("Forma y fatiga", ctl.length ? num(ctl[ctl.length - 1].v) : null, "puntos",
      "La forma sube despacio y se cae rápido: por eso la rampa manda sobre las ganas.",
      mandoEvo("forma") + tramoEvo("forma") + cuerpo3, nota3);

    /* ---------- 4. cintura, cintura÷altura y vatios por kilo ---------- */
    v = ventanaDe("cintura"); bandas = bandasFarmaco(v);
    var cin = serieApp("cintura", v), wkg = serieWkgMensual(v);
    var altura = (A.estado.perfil && A.estado.perfil.altura) || (P.grasaCinta && P.grasaCinta.altura_cm) || 182;
    var cuerpo4 = "", nota4 = "";
    if (cin.length >= 2) {
      cuerpo4 += grafica({
        desde: v.desde, hasta: v.hasta, alto: 100, arriba: "cm", alt: "Cintura", unidadTip: "cm",
        explica: "Tu cintura medida con cinta, con dos rayas: la de tu objetivo —media altura— y la de 102 cm, " +
          "que es el umbral de riesgo alto.",
        lineasH: [{ v: altura * 0.5, color: "#cfdcea", etq: "0,50 de tu altura" },
                  { v: 102, color: "#eccf9a", etq: "102 cm" }],
        series: [{ pts: cin, color: AZUL, ancho: 1.6, soloPuntos: cin.length < 3 }]
      });
    } else {
      cuerpo4 += sinDatos(
        cin.length === 1 ? "Solo hay una medida de cintura: " + num(cin[0].v) + " cm"
                         : "Todavía no hay medidas de cintura",
        "La gráfica aparece con la segunda. Se mide los lunes.");
    }
    if (wkg.length) {
      var uw = wkg[wkg.length - 1], pw = wkg[0];
      cuerpo4 += '<h3 class="evo-sub">Tu mejor sesión de cada mes</h3>' + grafica({
        desde: v.desde, hasta: v.hasta, bandas: bandas, alto: 92, arriba: "W/kg", hueco: 70, unidadTip: "W/kg",
        alt: "Vatios por kilo de la mejor sesión de cada mes",
        explica: "Un punto por mes con los vatios por kilo de tu sesión más fuerte. Sube si mejora la forma o si baja el peso.",
        series: [{ pts: wkg, color: VERDE, ancho: 1.4, radio: 1.8 }]
      }) + '<p class="nota-peque" style="margin:4px 0 0">Un punto por mes: los vatios por kilo de la ' +
        "sesión más fuerte. Sube si mejora la forma o si baja el peso — por eso es la medida que junta " +
        "las dos mitades del plan." +
        (wkg.length > 2 ? " Ahora vas por <b>" + num(uw.v) + " W/kg</b>; tu mejor mes del tramo, " +
          num(Math.max.apply(null, wkg.map(function (x) { return x.v; }))) + "." : "") + "</p>";
    }
    var rc = cinturaAltura(U.hoyISO());
    if (rc) {
      nota4 = "Cintura ÷ altura: <b>" + rc.ratio.toFixed(2).replace(".", ",") + "</b>. El umbral de riesgo bajo " +
        "está en 0,50, que para tus " + rc.altura + " cm son " + rc.objetivo + " cm.";
    }
    if (!cuerpo4) cuerpo4 = sinDatos("Sin cintura ni vatios en este tramo");
    h += tarjetaEvo("Cintura y rendimiento", cin.length ? num(cin[cin.length - 1].v) : null, "cm",
      "La cintura es la medida que más se mueve con el plan, y la que más dice del riesgo.",
      mandoEvo("cintura") + tramoEvo("cintura") + cuerpo4, nota4);

    /* ---------- 6. tensión (v269) ----------
       Una toma o dos al día, a veces ninguna: se dibuja la media de cada día
       fina y la de 7 días gruesa, alta en rojo y baja en azul. Las líneas son
       135 y 85: el umbral de hipertensión para tomas EN CASA (guías europeas).
       El de 140/90 es el de consulta, y estaba puesto mal hasta la v270. */
    v = ventanaDe("tension");
    var gT = graficaTension(v.desde, v.hasta, 120);
    var cuerpoT = gT.html, notaT = gT.nota, sisD = gT.sisD, diaD = gT.diaD;
    if (sisD.length) {
      /* ANTES Y DESPUÉS DE JUNIO DE 2026, con todas las tomas y no solo las del
         tramo: es la pregunta que él se hace («desde el vértigo me ha subido»),
         y así la contesta el número en vez de la memoria. */
      var todasT = tomasTension(EVO_PRIMER_DIA, U.hoyISO());
      var antes = { s: 0, d: 0, n: 0 }, desp = { s: 0, d: 0, n: 0 };
      todasT.forEach(function (x) { var o = x.f < "2026-06-01" ? antes : desp; o.s += x.sis; o.d += x.dia; o.n++; });
      if (antes.n >= 5 && desp.n >= 5) {
        notaT += "Antes de junio de 2026: <b>" + Math.round(antes.s / antes.n) + "/" + Math.round(antes.d / antes.n) +
          "</b> de media (" + antes.n + " tomas). Desde el 1 de junio: <b>" + Math.round(desp.s / desp.n) + "/" +
          Math.round(desp.d / desp.n) + "</b> (" + desp.n + " tomas).";
      }
    }
    var ultT = gT.ult;
    h += tarjetaEvo("Tensión", ultT, "mmHg",
      "Una toma suelta no dice nada: lo que se lee es la media de 7 días.",
      mandoEvo("tension") + tramoEvo("tension") + cuerpoT +
        (sisD.length ? '<button type="button" class="btn principal ecg-btn" data-ten-papel="1">Informe para el médico · guardar en PDF</button>' : ""),
      notaT);

    /* ---------- 7. corazón en reposo: el ECG de la mañana (v269) ----------
       Sin colores de bueno o malo, como en las tarjetas del día. Solo los ECG
       sin ruido de contacto. */
    v = ventanaDe("ecg");
    /* v526: en azul el ECG propio (Sensor Logger sentado, desde el 11-oct); en
       gris, aparte, lo de ECG Analysis de antes. Nunca una sola línea con las dos. */
    var eFc = serieEcg("fc", v), eQt = serieEcg("qtc", v), eCo = serieEcg("cortos_min", v);
    var aFc = serieEcgApp("fc", v), aQt = serieEcgApp("qtc", v), aEc = serieEcgApp("ectopicos", v);
    var cuerpoE;
    if (eFc.length || eQt.length || aFc.length || aQt.length) {
      /* v534: con DOS puntos ya hay línea. Antes pedía tres y el 11 y el 12-oct
         salían como dos puntos sueltos siendo días seguidos (Carlos, 12-oct). */
      var pocos = function (s) { return s.length < 2; };
      var gris = function (pts) { return pts.length ? [{ pts: pts, color: GRIS, ancho: 1, soloPuntos: pocos(pts), marcarUltimo: false }] : []; };
      cuerpoE = '<h3 class="evo-sub">Pulso sentado</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, alto: 70, arriba: "lpm", unidadTip: "lpm", alt: "Pulso del ECG",
          series: gris(aFc).concat([{ pts: eFc, color: AZUL, ancho: 1.4, soloPuntos: pocos(eFc) }]) }) +
        '<h3 class="evo-sub">QTc</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, alto: 70, arriba: "ms", unidadTip: "ms", alt: "QTc del ECG",
          max: 480, lineasH: [{ v: 470, color: "#eccf9a", etq: "470" }],
          series: gris(aQt).concat([{ pts: eQt, color: AZUL, ancho: 1.4, soloPuntos: pocos(eQt) }]) }) +
        '<h3 class="evo-sub">Latidos adelantados por minuto</h3>' + grafica({
          desde: v.desde, hasta: v.hasta, alto: 70, arriba: "/min", unidadTip: "/min", alt: "Latidos adelantados", min: 0,
          series: [{ pts: eCo, color: AZUL, ancho: 1.4, soloPuntos: pocos(eCo) }] }) +
        ((aFc.length || aEc.length) ? '<p class="nota-peque">En gris, hasta el 10-oct, las cifras de ECG Analysis; en azul, desde el 11-oct, ' +
          'las del Sensor Logger sentado. Son dos medidores y no se juntan: el QRS propio sale 4-8 ms más corto.</p>' : "");
    } else {
      cuerpoE = sinDatos("Sin ECG en este tramo", "Sale solo del Sensor Logger sentado al mandarlo por Gmail.");
    }
    h += tarjetaEvo("Corazón en reposo", eFc.length ? Math.round(eFc[eFc.length - 1].v) : null, "lpm",
      "Del ECG de la mañana, sentado. Lo que se mira es si cambia de nivel, no el número de un día.",
      mandoEvo("ecg") + tramoEvo("ecg") + cuerpoE,
      (eFc.length < 14 ? "Con " + eFc.length + " ECG todavía no hay línea base: el primer mes es a diario para tenerla. " : "") +
        LINEA_CARDIO);

    /* ---------- 8. el último ECG, en papel (v269) ---------- */
    var dU = EcgUltimo.datos;
    if (dU && dU.uV && dU.uV.length) {
      h += tarjetaEvo("El último ECG", null, null,
        "Del " + U.etiquetaFecha(dU.f) + " a las " + U.esc(dU.h) + ". Los primeros 10 segundos, en papel de electro.",
        tiraEcg(dU, 0) +
        '<button type="button" class="btn principal ecg-btn" data-ecg-papel="1">Verlo entero · guardar en PDF para el médico</button>',
        "Una sola derivación, de la banda de pecho: sirve para ver el ritmo, no sustituye un electro de 12 derivaciones. " + LINEA_CARDIO);
    } else {
      h += tarjetaEvo("El último ECG", null, null, "", sinDatos(
        EcgUltimo.estado === "cargando" ? "Trayendo el trazado…" : "Todavía no ha llegado ningún trazado",
        "Lo sube el programa del portátil con el siguiente ECG que mandes."), "");
    }

    /* ---------- 9. para cardiología (v527) ---------- */
    h += tarjetaEvo("Para cardiología", null, null,
      "Los ECG que marcas tú o que propone la revisión de la mañana, para llevarlos a la consulta.",
      cuerpoCardio(), "Se marcan desde el ECG en papel de cada día. " + LINEA_CARDIO);

    h += htmlFrescura();
    h += volver;
    return h;
  }

  /* ==================== HISTÓRICO EMERGENTE ====================
     Cada fila —una medida o una línea de Mi estado— puede abrir su propia
     historia: la serie entera, la línea del objetivo y cuánto falta. Un número
     suelto no dice si vas bien; la curva y el objetivo, sí. */

  function alturaCm() {
    return (A.estado.perfil && A.estado.perfil.altura) || (P.grasaCinta && P.grasaCinta.altura_cm) || 182;
  }

  function pesoObjetivo() {
    var p = A.estado.perfil || {};
    return p.pesoObjetivo || p.objetivo || (P.atleta && P.atleta.peso_objetivo_kg) || null;
  }

  function baseSalud(k) {
    var par = (Salud.datos && Salud.datos.meta && Salud.datos.meta.parametros) || {};
    return par[k] || null;
  }

  /* El catálogo de lo que se puede abrir. «serie» devuelve [{f,v}] y «objetivo»
     la línea de referencia, que puede ser un techo (tensión) o una meta (peso). */
  function defHistoria(clave) {
    var v = { desde: "2019-01-01", hasta: U.hoyISO() };
    var D = {
      ecgFc: { n: "ECG: pulso sentado", u: "lpm", dias: 60, serie: function () { return serieEcg("fc", v); },
               pie: "Del Sensor Logger de la mañana, sentado, desde el 11-oct (antes era ECG Analysis y no se mezcla). Solo cuentan los ECG sin ruido." },
      ecgQtc: { n: "ECG: QTc", u: "ms", dias: 60, serie: function () { return serieEcg("qtc", v); },
                techo: 470, etqTecho: "470 ms",
                pie: "El intervalo QT corregido por el pulso (Bazett), del Sensor Logger sentado desde el 11-oct. Lo que se mira es que no cambie de nivel." },
      ecgCortos: { n: "ECG: latidos adelantados", u: "/min", dias: 60, serie: function () { return serieEcg("cortos_min", v); },
                   pie: "Latidos que llegan antes de tiempo (los «ectópicos» de ECG Analysis), por minuto, del Sensor Logger sentado desde el 11-oct." },
      peso: { n: "Peso", u: "kg", dias: 90, serie: function () { return seriePeso(v); },
              /* `mediaDesde: 0`: el peso se suaviza TAMBIÉN en el tramo de un
                 mes. Las demás empiezan a los tres meses porque con treinta
                 puntos no hay emborronamiento que quitar, pero aquí el dato
                 del día baila más de un kilo y sin la media no se lee ni en
                 una semana. */
              media: 7, mediaDesde: 0, objetivo: pesoObjetivo(), etqObj: "tu objetivo",
              pie: function (suave) {
                return suave
                  ? "La línea gruesa es la media de 7 días, que es la que cuenta: el dato del día oscila más de un kilo por agua y tránsito."
                  : "En este tramo hay pocas pesadas y se dibujan tal cual. El dato de un día suelto oscila más de un kilo por agua y tránsito: para leer el peso hacen falta varias seguidas.";
              } },
      cintura: { n: "Cintura", u: "cm", dias: 120, serie: function () { return serieApp("cintura", v); },
                 objetivo: Math.round(alturaCm() * 0.5), etqObj: "0,50 de tu altura",
                 techo: 102, etqTecho: "102 cm · riesgo alto",
                 pie: "El umbral de riesgo bajo es media altura. Es la medida que más se mueve con el plan." },
      cuello: { n: "Cuello", u: "cm", dias: 120, serie: function () { return serieApp("cuello", v); },
                pie: "Solo sirve para el cálculo de grasa por cinta: no es un objetivo en sí." },
      tobillo: { n: "Tobillo", u: "cm", dias: 30, serie: function () { return serieApp("tobillo", v); },
                 pie: "Mide líquido, no grasa. Lo que cuenta es el cambio respecto a tus días normales." },
      brazo: { n: "Brazo", u: "cm", dias: 180, serie: function () { return serieApp("brazo", v); }, pie: "Informativo: se mueve muy poco." },
      muslo: { n: "Muslo", u: "cm", dias: 180, serie: function () { return serieApp("muslo", v); },
               pie: "Donde vive el músculo del ciclista. Si el peso baja y el muslo aguanta, vas bien." },
      /* EL GEMELO va con el tobillo dibujado encima, y no es un adorno: los dos
         suben con la retención de líquidos. Separados, un gemelo que crece
         parece músculo; juntos se ve si lo es. (24-sep-2026.) */
      gemelo: { n: "Gemelo", u: "cm", dias: 180, serie: function () { return serieApp("gemelo", v); },
                serie2: function () { return serieApp("tobillo", v); }, etq2: "tobillo",
                par: ["gemelo", "tobillo"],
                pie: "Cosa de ciclista, pero se lee con el tobillo al lado: si sube el gemelo y el tobillo está quieto, es entrenamiento; si suben los dos, es líquido." },
      grasaCinta: { n: "Grasa por cinta", u: "%", dias: 120,
                    serie: function () { return serieGrasaCinta(v); },
                    pie: "Sale de cintura, cuello y altura. No depende del agua del cuerpo, así que para la tendencia es más fiable que la báscula." },
      /* `serieMixta` y no `serieSalud`: desde el 23-sep-2026 la grasa también se
         puede teclear, y con `serieSalud` lo anotado a mano no habría salido
         nunca en la gráfica. Es la misma función que usan músculo, agua y ósea:
         lo escrito por él pisa lo de intervals en ese día. */
      grasa: { n: "Grasa corporal", u: "%", dias: 120, serie: function () { return serieMixta("grasa", v); },
               serie2: function () { return serieGrasaCinta(v); }, etq2: "por cinta",
               par: ["báscula", "cinta"],
               pie: "Azul la báscula, roja la cinta. Mientras vayan juntas, las dos valen." },
      musculo: { n: "Músculo", u: "kg", dias: 120, serie: function () { return serieMixta("musculo", v); },
                 pie: "La báscula lo mide y intervals no lo baja, así que solo entra si lo tecleas tú mirando la app de Garmin." },
      agua: { n: "Agua corporal", u: "%", dias: 120, serie: function () { return serieMixta("agua", v); },
              pie: "Sube al perder grasa y sube al retener líquido: con el corticoide pueden estar pasando las dos. Se mira junto al tobillo y al peso, nunca sola." },
      hueso: { n: "Masa ósea", u: "kg", dias: 365, serie: function () { return serieMixta("hueso", v); },
               pie: "En un adulto es casi una constante. Sirve de control de la báscula: si baila, la medición de ese día no vale." },
      /* 9-oct-2026: lo de la noche que se anota a mano. El oxígeno se junta con
         el de la exportación de Garmin, que lo trae desde 2019: lo tecleado
         manda en el día que lo haya. */
      spo2_noche: { n: "SpO2 de la noche", u: "%", dias: 60, serie: function () { return serieMixta("spo2_noche", v); },
                    conFranja: true, noches: function (w) { return serieMixta("spo2_noche", w); },
                    peor: "baja", campoMedia7: null,
                    leyFranja: { verde: "en tu rango", naranja: "baja", rojo: "muy baja" },
                    etqCruda: "cada noche", etqMedia7: "media de 7 noches", etqBoton: "las noches sueltas",
                    pie: "Media de la noche, de muñeca: es aproximada y vale por la tendencia. Si se queda baja semanas, es dato para la revisión de cardiología." },
      resp_sueno: { n: "Respiración durmiendo", u: "rpm", dias: 60, serie: function () { return serieApp("resp_sueno", v); },
                    conFranja: true, noches: function (w) { return serieApp("resp_sueno", w); },
                    peor: "sube", campoMedia7: null,
                    leyFranja: { verde: "en tu rango", naranja: "alta", rojo: "muy alta" },
                    etqCruda: "cada noche", etqMedia7: "media de 7 noches", etqBoton: "las noches sueltas",
                    pie: "Suele ser muy estable. Una subida de uno o dos puntos que se sostiene, con el pulso arriba, es la señal de que algo se incuba." },
      /* v554: desde el 20-oct lo que se teclea cada mañana es la media despierto
         del día ANTERIOR, así que se pinta en ese día. Lo de antes se queda
         donde estaba (del 9 al 19-oct era el rato recién levantado). */
      resp_despierto: { n: "Respiración despierto (día anterior)", u: "rpm", dias: 60, serie: function () {
                          return serieApp("resp_despierto", { desde: v.desde, hasta: U.sumarDias(v.hasta, 1) }).map(function (p) {
                            return p.f >= "2026-10-20" ? { f: U.sumarDias(p.f, -1), v: p.v } : p;
                          }).filter(function (p) { return p.f <= v.hasta; });
                        },
                        pie: "Más variable que la de la noche: se mira junto a ella." },
      magra: { n: "Masa magra", u: "kg", dias: 120, serie: function () { return serieSalud("magra", v); },
               pie: "El indicador principal del plan: lo que se quiere es que baje el peso y ésta aguante." },
      /* LA MISMA LECTURA QUE EN EVOLUCIÓN (22-sep-2026, Carlos: «los cambios de
         la gráfica de Evolución, ¿pueden llevarse a la emergente de El Plan?»).
         Dos dibujos de la misma medida que se leen distinto es peor que no
         tener el segundo: se mira el de El Plan, se ve una línea dentro de lo
         normal, y en Evolución la misma semana está en naranja. Así que la
         emergente usa la franja, los puntos de color y la línea de cada noche,
         exactamente igual. `serie` sigue siendo la media de 7 noches porque de
         ella salen el «último», el «hace 30 días» y el resto del resumen. */
      vfc: { n: "VFC", u: "ms", dias: 30,
             /* La media de 7 noches sale de `vfcConFranja`, que es la misma
                cuenta que usa Evolución: la de intervals cuando existe y la
                calculada cuando no. Antes se pedía `vfc7` a secas y, en los
                días en que ese campo no llega, la ventana decía «sin datos»
                teniendo las noches delante. */
             serie: function () {
               var n = serieSalud("vfc", { desde: U.sumarDias(v.desde, -(VFC_VENTANA + 30)), hasta: v.hasta });
               var fr = vfcConFranja(n, v.desde, v.hasta);
               if (fr) return fr.puntos.map(function (p) { return { f: p.f, v: p.v }; });
               return serieSalud("vfc7", v);
             },
             conFranja: true, noches: function (w) { return serieSalud("vfc", w); },
             peor: "baja", campoMedia7: "vfc7",
             leyFranja: { verde: "equilibrada", naranja: "desequilibrada", rojo: "baja" },
             etqCruda: "cada noche", etqMedia7: "media de 7 noches", etqBoton: "las medias nocturnas",
             objetivo: baseSalud("base_vfc"), etqObj: "tu base",
             pie: "La franja gris es lo normal EN TI, el rango central de tus últimas " + VFC_VENTANA +
                  " noches. Cada punto es la media de 7 noches: verde dentro de la franja, naranja " +
                  "por debajo y rojo cuando se aleja. La línea de guiones es la VFC de cada noche, " +
                  "que es el dato del que sale todo lo demás. Dice lo que ya pasó, no lo que va a pasar." },
      /* CON EL PULSO MÍNIMO DEL DÍA DEBAJO (22-sep-2026, Carlos: «quiero ver si
         hay alteraciones»). Las dos en la misma ventana y no en dos, porque lo
         que avisa no es ninguna de las dos por su lado: es CUÁNTO SE SEPARAN.
         Medido sobre los 1.962 días en que existen las dos, el mínimo va 4-5
         latidos por debajo; cuando esa distancia se cierra, el cuerpo está
         trabajando de noche.
         El mínimo sólo llega con la exportación de Garmin, que se baja cada dos
         meses, así que su línea se acaba donde acabó la última descarga. Eso se
         dice en el pie, no se disimula. */
      fcr: { n: "FC en reposo", u: "lpm", dias: 30, serie: function () { return serieSalud("fcr", v); },
             serie2: function () { return serieSalud("pulso_min", v); },
             etq2: "mínimo del día", par: ["en reposo", "mínimo del día"],
             objetivo: baseSalud("base_fcr"), etqObj: "tu base", invertido: true, media: 7,
             pie: function (suave) { return "Azul el pulso en reposo, roja el latido más bajo de todo el día. " +
                  (suave ? "De cada color hay dos líneas: la clarita es lo que marcó ese día y la gruesa " +
                           "su media de 7 días. Mira la gruesa para saber por dónde vas y la clara para los " +
                           "picos, que es donde está el aviso. " : "") +
                  "Cuanto más bajas, mejor: cinco por encima de tu base tres días seguidos es señal. " +
                  "La roja suele ir cuatro o cinco latidos por debajo de la azul: " +
                  "lo que dice algo es la distancia entre las dos. Sólo llega con la exportación de Garmin, " +
                  "así que se corta en la última que bajaste."; } },
      sueno: { n: "Sueño", u: "h", dias: 14, serie: function () {
                 return serieSalud("sueno_min", v).map(function (p) { return { f: p.f, v: p.v / 60 }; });
               }, objetivo: 7, etqObj: "7 h", media: 7,
               pie: function (suave) {
                 return suave
                   ? "Lo que predice el día siguiente son las dos últimas noches, y ésas están en la " +
                     "línea clara. La gruesa es la media de 7 noches y dice otra cosa: si estás " +
                     "durmiendo bien esta temporada."
                   : "Lo que predice el día siguiente son las dos últimas noches, no la media del mes.";
               } },
      pt_sueno: { n: "Puntuación de sueño", u: "de 100", dias: 14, serie: function () { return serieSalud("pt_sueno", v); },
                  objetivo: 70, etqObj: "70", media: 7,
                  pie: function (suave) {
                    return "La nota que pone Garmin a la noche. Es la más saltarina de todas: de una " +
                      "noche a la siguiente cambia 17 puntos de media" +
                      (suave ? ", así que la que hay que mirar es la línea gruesa, la media de 7 noches."
                             : ", así que una noche suelta no dice gran cosa.");
                  } },
      /* CON LA FATIGA DEBAJO (22-sep-2026, Carlos: «la gráfica de carga ctl y
         fatiga no trae la fatiga, sólo el ctl»). Y era verdad: la tarjeta de Mi
         Estado se llama «Forma y fatiga» y da los dos números, pero la ventana
         que se abría al pulsarla sólo pedía la forma. Las dos van juntas
         porque lo que se lee no es ninguna de las dos por separado: es el
         HUECO entre ellas, que es el balance. */
      ctl: { n: "Forma y fatiga", u: "puntos", dias: 42,
             serie: function () { return serieSalud("ctl", v); },
             serie2: function () { return serieSalud("atl", v); },
             etq2: "fatiga", par: ["forma", "fatiga"],
             pie: "Azul la forma (CTL), roja la fatiga (ATL). La forma sube despacio y se cae " +
                  "rápido; la fatiga hace lo contrario. Lo que importa es la distancia entre las " +
                  "dos: con la roja por encima de la azul estás cargado, y con la roja muy por " +
                  "debajo has perdido forma descansando. Mayo de 2026 tenías la forma en 79." },
      carga: { n: "Carga semanal", u: "", serie: function () {
                 var cs = seriesCargaSemanal();
                 return cs.reales;
               }, serie2: function () { return seriesCargaSemanal().objetivos; }, etq2: "objetivo de la rampa",
               barras: true, pie: "Lo hecho contra lo que pedía la rampa, semana a semana." },
      tension: { n: "Tensión", u: "mmHg", dias: 30, serie: function () {
                   return tomasTension(v.desde, v.hasta).map(function (t) { return { f: t.f, v: t.sis }; });
                 }, serie2: function () {
                   return tomasTension(v.desde, v.hasta).map(function (t) { return { f: t.f, v: t.dia }; });
                 }, etq2: "diastólica", par: ["alta", "baja"], techo: 135, etqTecho: "135 · umbral en casa",
                 /* 29-oct-2026: franja de referencia, solo sobre la alta (la sistólica),
                    como la VFC pero al revés: aquí lo malo es pasarse por arriba, no
                    quedarse corto. La baja se sigue viendo con su línea, sin franja. */
                 conFranja: true, noches: function (w) { return serieTensionDiaria("sis", w); },
                 peor: "sube", campoMedia7: null,
                 leyFranja: { verde: "en tu rango", naranja: "por encima", rojo: "alta de verdad" },
                 etqCruda: "cada toma", etqMedia7: "media de 7 días", etqBoton: "las tomas sueltas",
                 pie: "Azul la alta, roja la baja. Lo que se mira es la media de varios días, nunca una toma." },
      pulso: { n: "Pulso del tensiómetro", u: "ppm", dias: 30, serie: function () {
                 return tomasTension(v.desde, v.hasta).filter(function (t) { return t.pul; })
                   .map(function (t) { return { f: t.f, v: t.pul }; });
               }, pie: "Contraste independiente del pulso en reposo del reloj." }
    };
    D.sistolica = D.tension; D.diastolica = D.tension;
    return D[clave] || null;
  }

  var rangoHist = "1a";                 // tramo elegido en las ventanas emergentes
  var histAbierta = null;               // qué serie se está mirando ahora mismo

  function abrirHistoria(clave, rango) {
    var d = defHistoria(clave), caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!d || !caja || !modal) return;
    if (rango) rangoHist = rango;
    if (!RANGOS_HIST.some(function (r) { return r.id === rangoHist; })) rangoHist = "1a";
    histAbierta = clave;
    /* la tensión tiene su propia gráfica, la misma que Evolución */
    if (clave === "tension" || clave === "sistolica" || clave === "diastolica") {
      var dT = null;
      for (var iT = 0; iT < RANGOS.length; iT++) if (RANGOS[iT].id === rangoHist && RANGOS[iT].d) dT = RANGOS[iT].d;
      var hastaT = U.hoyISO(), desdeT = U.sumarDias(hastaT, -(dT || 365));
      var gTen = graficaTension(desdeT, hastaT, 150);
      var hT = '<header><h2>Tensión</h2>' +
        '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
        '<div class="evo-rangos">';
      RANGOS_HIST.forEach(function (r) {
        hT += '<button type="button" class="evo-r' + (r.id === rangoHist ? " activo" : "") +
          '" data-histrango="' + r.id + '">' + U.esc(r.n) + "</button>";
      });
      hT += "</div>" + (gTen.ult ? '<p class="nota-peque" style="margin:0 0 6px">Media de 7 días: <b>' + gTen.ult + "</b> mmHg</p>" : "") +
        gTen.html + (gTen.nota ? '<p class="nota-peque" style="margin-top:6px">' + gTen.nota + "</p>" : "") +
        '<p class="nota-peque" style="margin-top:6px">Una toma suelta no dice nada: lo que se lee es la media de varios días. ' +
        "El informe para el médico está en Evolución › Tensión.</p>";
      caja.innerHTML = hT;
      modal.classList.add("abierta");
      return;
    }
    var s1 = d.serie() || [], s2 = d.serie2 ? (d.serie2() || []) : [];
    /* el tramo recorta las dos series, igual que el selector de Evolución */
    var corte = null, diasTramo = 0;
    for (var iR = 0; iR < RANGOS.length; iR++) if (RANGOS[iR].id === rangoHist && RANGOS[iR].d) {
      corte = U.sumarDias(U.hoyISO(), -RANGOS[iR].d);
      diasTramo = RANGOS[iR].d;
    }
    if (corte) {
      s1 = s1.filter(function (x) { return x.f >= corte; });
      s2 = s2.filter(function (x) { return x.f >= corte; });
    }

    var h = '<header><h2>' + U.esc(d.n) + '</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>';

    h += '<div class="evo-rangos">';
    /* Aquí NO se ofrece «Todo». Esta ventana es la lectura reciente de una
       medida, y el histórico vive en un fichero aparte que sólo pide la
       gráfica grande de Evolución: con «Todo» puesto, el eje arrancaba donde
       empieza salud.json (agosto de 2025) y parecía que faltaban años de
       datos que sí están. Para la serie entera, Evolución → Todo. */
    RANGOS_HIST.forEach(function (r) {
      h += '<button type="button" class="evo-r' + (r.id === rangoHist ? " activo" : "") +
        '" data-histrango="' + r.id + '">' + U.esc(r.n) + "</button>";
    });
    h += "</div>";

    if (!s1.length && !s2.length) {
      h += '<div class="evo-vacio"><b>Sin datos de ' + U.esc(d.n.toLowerCase()) +
        (corte ? " en este tramo" : " todavía") + "</b>" +
        "<small>" + (corte ? "Prueba con un tramo más largo." : "Cuando haya dos medidas, aquí sale la curva.") +
        "</small></div>";
    } else {
      var AZUL = "#2f5c8a", ROJO = "#b3402f", GRIS = "#8aa0b5", VERDE = "#2f6b47";
      /* los mismos dos colores, lavados: son para la línea de cada día cuando
         lleva una media móvil encima. Grises no, porque con dos series —alta y
         baja, reposo y mínimo— habría dos líneas grises iguales y no se sabría
         cuál es cuál. Cada cruda conserva su color, sólo que apagado. */
      var AZUL_CLARO = "#bacde1", ROJO_CLARO = "#e6c3bb";
      var lineas = [], suaviza = false;
      if (d.objetivo) lineas.push({ v: d.objetivo, color: "#cfdcea", etq: d.etqObj || "objetivo" });
      if (d.techo) lineas.push({ v: d.techo, color: "#eccf9a", etq: d.etqTecho || "límite" });

      var series = [];
      /* Con barras el ORDEN importa: las dos tienen ya el mismo ancho, así que
         la que se dibuja después tapa a la otra. Primero el objetivo (claro, con
         su techo marcado) y encima lo hecho, que es lo que se quiere leer. */
      if (d.barras) {
        if (s2.length) series.push({ pts: s2, color: "#cfdcea", barras: true,
                                     marcarUltimo: false, techo: "#8fa8bf" });
        series.push({ pts: s1, color: AZUL, barras: true, marcarUltimo: false, tip: true });
      } else {
        /* ===== LAS DOS LÍNEAS, NO UNA (24-sep-2026) =====
           Carlos: «algunas gráficas se ven un poco embarulladas, no sé si es
           mejor usar una media móvil para suavizar el trazado».

           Lo era, y está medido sobre su serie real de FC en reposo del último
           año: va de 42 a 58 lpm —16 lpm de recorrido de verdad— y para
           contarlo el trazo sube y baja 885. Cincuenta y cinco veces más tinta
           que distancia. El salto medio de un día al siguiente es de 2,4 lpm y
           la desviación de toda la serie, 2,9: casi todo lo que se ve es ruido.
           Con la media móvil de 7 días el recorrido cae a 137.

           Pero la media VA ENCIMA DE LA CRUDA, no en su lugar. El aviso que da
           esta medida —lo dice el pie de la propia gráfica— es «cinco por
           encima de tu base tres días seguidos». Una media de 7 deja ese pico
           en dos latidos de bulto: alisar del todo borraría justo lo que hay
           que ver. Fina y clarita la de cada día, gruesa la media.

           Y sólo donde los datos lo piden. Medido en los últimos 90 días, el
           salto diario contra la dispersión de la serie:
             fcr 2,44 / 2,52 = 0,97   sueño 1,42 h / 1,17 h = 1,21
             pt_sueño 17,0 / 14,4 = 1,19        ← ruido del tamaño de la señal
             ctl 0,52 / 11,6 = 0,04   atl 0,95 / 5,13 = 0,19
             tensión: 6 días con toma en todo el año
           Forma y fatiga ya salen suaves de fábrica y la tensión tiene seis
           puntos: promediarlas no quitaría ruido, sólo añadiría retraso.

           El orden importa dos veces. Las crudas primero para que las medias
           queden dibujadas encima, y además porque el globo del dedo lee
           `series[0]` y `series[1]` (ver `o.par`): así enseña los dos valores
           medidos de ese día, que es lo que se le está preguntando. */
        var minT = (d.mediaDesde === undefined ? 35 : d.mediaDesde);
        suaviza = !!(d.media && s1.length > 3 && diasTramo > minT);
        if (suaviza) {
          /* la cruda se afina cuando hay más puntos que píxeles: con 365 días en
             una caja de móvil, a 0,8 de grosor el zigzag vuelve a ser una mancha
             y tapa la media. Es el mismo criterio que usan las noches de VFC. */
          var gCrudo = diasTramo > 200 ? 0.6 : 0.85;
          series.push({ pts: s1, color: AZUL_CLARO, colorPunto: AZUL, ancho: gCrudo });
          if (s2.length) series.push({ pts: s2, color: ROJO_CLARO, colorPunto: ROJO, ancho: gCrudo });
          series.push({ pts: mediaMovilDias(s1, d.media), color: AZUL, ancho: 1.8, marcarUltimo: false });
          if (s2.length) series.push({ pts: mediaMovilDias(s2, d.media), color: ROJO, ancho: 1.5, marcarUltimo: false });
        } else {
          series.push({ pts: s1, color: AZUL, ancho: 1.6, soloPuntos: s1.length < 3 });
          if (s2.length) series.push({ pts: s2, color: ROJO, ancho: 1.3, marcarUltimo: true });
        }
      }

      var todo = s1.concat(s2);
      var desde = todo.length ? todo.map(function (x) { return x.f; }).sort()[0] : U.hoyISO();

      /* LA VFC SE PINTA COMO EN EVOLUCIÓN: franja, puntos de color y noches.
         La cola de días de más es para que el primer día del tramo ya tenga
         franja; si no, la emergente empezaría siempre en blanco, que es justo
         donde se mira primero. */
      var opFranja = null, leyFranja = "";
      if (d.conFranja && d.noches) {
        var noches = d.noches({ desde: U.sumarDias(desde, -(VFC_VENTANA + 30)), hasta: U.hoyISO() });
        var cm7 = d.campoMedia7 !== undefined ? d.campoMedia7 : null;
        var frH = vfcConFranja(noches, desde, U.hoyISO(), cm7, d.peor);
        if (frH) {
          var ley = d.leyFranja || { verde: "en tu rango", naranja: "por fuera", rojo: "lejos de lo tuyo" };
          var etqCr = d.etqCruda || "cada dato", etqM7 = d.etqMedia7 || "media de 7 días";
          var COLORH = { verde: VFC_VERDE, naranja: VFC_NARANJA, rojo: VFC_ROJO_C, gris: "#9aa8a2" };
          var nochesTramo = noches.filter(function (x) { return x.f >= desde; });
          var diasH = diasEntre(desde, U.hoyISO());
          var cabenH = tocanNoches(diasH);
          series = [];
          if (cabenH) series.push({ pts: nochesTramo, color: "#8d9a94",
                                    ancho: diasH > 200 ? 0.5 : 1,
                                    guiones: true, marcarUltimo: false });
          ["gris", "verde", "naranja", "rojo"].forEach(function (e) {
            var pts = frH.puntos.filter(function (x) { return x.e === e; });
            if (pts.length) series.push({ pts: pts, color: COLORH[e], soloPuntos: true,
                                          radio: cabenH ? 2.4 : 1.4, marcarUltimo: false });
          });
          opFranja = { sup: frH.sup, inf: frH.inf, color: "#dfe4e2", opacidad: 0.85 };
          lineas = [];              // con franja, la raya de la base sobra y ensucia
          leyFranja = leyenda([
            { n: ley.verde, color: VFC_VERDE },
            { n: ley.naranja, color: VFC_NARANJA },
            { n: ley.rojo, color: VFC_ROJO_C },
            { n: "lo normal en ti", color: "#dfe4e2" }
          ].concat(cabenH ? [{ n: etqCr, color: "#8d9a94", guiones: true }] : [])) +
            '<div class="evo-rangos noches">' + botonNoches(diasH, d.etqBoton) + "</div>";
        }
      }

      h += '<div class="hist-graf">' + grafica({
        desde: desde, hasta: U.hoyISO(), alto: 120, arriba: d.u, lineasH: lineas, caja: "modal",
        bandas: bandasFarmaco({ desde: desde, hasta: U.hoyISO() }),
        franja: opFranja,
        alt: d.n, series: series, unidadTip: d.u, par: d.par,
        explica: opFranja
          ? "Cada punto es la " + (d.etqMedia7 || "media de 7 días") +
            "; la franja, lo normal en ti. Pasa el dedo por encima para ver cada valor con su fecha."
          : "Tu serie de " + d.n + " en el tramo elegido" +
            (d.objetivo ? ", con la línea del objetivo" : "") +
            (d.techo ? " y la del límite" : "") +
            (suaviza ? ". La línea clara es el dato de cada día y la gruesa su media de " +
                       d.media + " días, que es la que marca la tendencia" : "") +
            ". Pasa el dedo por encima para ver cada valor con su fecha."
      }) + leyFranja + "</div>";

      /* FORMA Y FATIGA LLEVA SU BALANCE DEBAJO, como en Evolución (Carlos,
         29-sep-2026: «en El Plan no sale el nuevo formato de balance»). */
      if (clave === "ctl" && s1.length > 1 && s2.length > 1) h += htmlBalance(s1, s2, "modal");

      /* el resumen: dónde estás, hacia dónde vas y cuánto falta */
      var ult = s1[s1.length - 1] || s2[s2.length - 1];
      h += '<div class="hist-filas">';
      h += fila("Último", num(ult.v) + (d.u ? " " + d.u : ""), U.etiquetaFecha(ult.f));
      var yaDicho = {};
      [30, 90].forEach(function (dd) {
        var corte = U.sumarDias(U.hoyISO(), -dd), antes = null;
        s1.forEach(function (x) { if (x.f <= corte) antes = x; });
        if (antes) {
          var dif = ult.v - antes.v;
          /* si el dato más cercano a esa fecha es de mucho antes, se dice cuál
             es de verdad: «hace 30 días» con una medida de abril sería mentir */
          var lejos = diasEntre(antes.f, corte) > 10;
          if (!yaDicho[antes.f]) {                       // no repetir la misma medida dos veces
            yaDicho[antes.f] = 1;
            h += fila(lejos ? "Anterior, del " + U.etiquetaFecha(antes.f) : "Hace " + dd + " días",
              num(antes.v), signo(dif) + (d.u ? " " + d.u : ""));
          }
        }
      });
      if (d.objetivo) {
        var falta = d.invertido ? ult.v - d.objetivo : d.objetivo - ult.v;
        h += fila(d.etqObj ? d.etqObj.charAt(0).toUpperCase() + d.etqObj.slice(1) : "Objetivo",
          num(d.objetivo) + (d.u ? " " + d.u : ""),
          Math.abs(falta) < 0.05 ? "estás en el objetivo"
            : (falta > 0 ? "te faltan " + num(Math.abs(falta)) : "por encima en " + num(Math.abs(falta))));
      }
      if (d.techo) h += fila(d.etqTecho || "Límite", num(d.techo) + (d.u ? " " + d.u : ""),
        ult.v >= d.techo ? "por encima" : "por debajo");
      h += '<div class="hist-n">' + (s1.length + s2.length) + " medidas guardadas</div></div>";
    }

    /* El pie puede ser una función: hay medidas cuyo texto habla de «la línea
       gruesa» y esa línea no siempre está. El peso, sin ir más lejos, se
       suaviza desde el primer tramo, pero con tres pesadas en un mes no hay
       media que dibujar y el pie se quedaba señalando una línea que no existe.
       Un pie que describe lo que no se ve es un pie que se deja de leer. */
    var pieTx = typeof d.pie === "function" ? d.pie(suaviza) : d.pie;
    if (pieTx) h += '<p class="hist-pie">' + U.esc(pieTx) + "</p>";
    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Cerrar</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
    /* el dedo sobre el balance de la ventana: la ventana vive fuera de la
       vista de Entrenamiento, así que necesita sus propios oídos (una vez) */
    if (!caja.getAttribute("data-oye-balance")) {
      caja.setAttribute("data-oye-balance", "1");
      var oye = function (e) { if (!datoBalance(e)) quitarDatoBalance(); };
      caja.addEventListener("pointermove", oye);
      caja.addEventListener("pointerdown", oye);
      caja.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") quitarDatoBalance(); });
    }
  }

  /* ---------- guías de sesión ----------
     Las sesiones que piden pauta llevan su «cómo se hace» al lado del nombre. */
  function guiaDeSesion(texto) {
    var l = P.guiasSesion || [], t = String(texto || "").toLowerCase();
    for (var i = 0; i < l.length; i++) {
      if (l[i].patron && t.indexOf(l[i].patron) >= 0) return l[i];
    }
    return null;
  }

  function abrirGuiaSesion(id) {
    var l = P.guiasSesion || [], g = null;
    for (var i = 0; i < l.length; i++) if (l[i].id === id) g = l[i];
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!g || !caja || !modal) return;

    var h = '<header><h2>' + U.esc(g.titulo) + '</h2>' +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>';
    if (g.entrada) h += '<p class="nota-peque evo-pie">' + U.esc(g.entrada) + "</p>";

    if (g.reglas && g.reglas.length) {
      h += '<div class="ses-reglas"><b>Antes de empezar</b><ul>';
      g.reglas.forEach(function (r) { h += "<li>" + r + "</li>"; });
      h += "</ul></div>";
    }

    (g.bloques || []).forEach(function (b) {
      h += '<div class="ses-bloque"><h3>' + U.esc(b.n) +
        (b.min ? '<span class="min">' + b.min + " min</span>" : "") + "</h3><ol>";
      b.pasos.forEach(function (p2) { h += "<li>" + p2 + "</li>"; });
      h += "</ol></div>";
    });

    if (g.calor) h += '<div class="ses-reglas"><b>Calor</b> ' + U.esc(g.calor) + "</div>";
    if (g.fallos) h += '<div class="ent-fallos"><b>Lo que más falla:</b> ' + U.esc(g.fallos) + "</div>";
    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Entendido</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  /* ---------- LA FICHA DE UNA SESIÓN ANTES DE HACERLA · 16-nov-2026 ----------
     Carlos quería ver el perfil del entreno como lo enseña Zwift, no sólo
     después. El perfil viaja en datos/semana-zwift.js, que escribe el mismo
     script que monta los .zwo: lo que se dibuja es exactamente el fichero que
     va a pedalear. Sólo vale para la semana en curso. */
  function zwiftDeSesion(s, dia) {
    var SZ = global.SEMANA_ZWIFT;
    if (!SZ || !SZ.sesiones || !s) return null;
    if (dia && SZ.desde && (dia < SZ.desde || (SZ.hasta && dia > SZ.hasta))) return null;
    for (var i = 0; i < SZ.sesiones.length; i++) {
      var z = SZ.sesiones[i];
      if (!z.perfil || !z.perfil.length) continue;
      if ((s.bid && s.bid === z.id) || (s.id && s.id === z.id) || (s.t && s.t === z.t)) return z.id;
    }
    return null;
  }

  function abrirFichaPrevista(sid) {
    var SZ = global.SEMANA_ZWIFT, z = null, i;
    if (SZ && SZ.sesiones) for (i = 0; i < SZ.sesiones.length; i++) if (SZ.sesiones[i].id === sid) z = SZ.sesiones[i];
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!z || !caja || !modal) return;
    var gs = global.GraficoSesion;
    var h = "<header><h2>" + U.esc(z.t) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">\u00d7</button></header>';
    h += '<div class="sal-cuenta"><b>' + z.min + " min</b> \u00b7 " + z.pts + " puntos" +
      (z.w ? " \u00b7 " + z.w + " W (" + z.pct + " % de " + z.ftp + ")" : "") + "</div>";
    if (gs) h += '<div class="prev-graf">' + gs.svg({ perfil: z.perfil, ftp: z.ftp, titulo: z.t }) + "</div>";
    if (z.persigue) h += '<p class="nota-peque">' + U.esc(z.persigue) + "</p>";
    if (z.pulso) h += '<div class="ses-reglas"><b>El pulso</b> ' + U.esc(z.pulso) + "</div>";
    if (z.nota) h += '<div class="ent-fallos">' + U.esc(z.nota) + "</div>";
    h += '<button class="btn principal" type="button" data-cerrar-guia="1" style="width:100%;margin-top:14px">Entendido</button>';
    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  /* ==================== TENDENCIA Y CHISPA ====================
     Cada métrica sabe hacia dónde es «mejor», así que de su serie sale una
     tendencia con color: verde si va hacia donde debe, rojo si va al revés,
     azul si está plana. Gris cuando no hay datos para decirlo o cuando el
     corticoide manda callar. El dibujito es la misma serie en pequeño. */

  var COL_TEND = { bien: "#2f6b47", mal: "#b3402f", plano: "#8aa0b5", nada: "#c7cfcb",
                   exceso: "#5b3a7e" };          // morado: pasarse también es pasarse
  var MINIMO_TEND = 4;                            // medidas mínimas para pintar color

  /* hacia dónde es mejor que vaya cada una */
  var MEJOR = {
    peso: "baja", cintura: "baja", cuello: null, tobillo: null, brazo: null, muslo: null, gemelo: null,
    grasa: "baja", grasaCinta: "baja", magra: "sube", musculo: "sube", vfc: "sube", fcr: "baja", sueno: "sube",
    pt_sueno: "sube", ctl: "sube", carga: "sube", tension: "baja", pulso: null,
    spo2_noche: "sube", resp_sueno: "baja"
  };

  function serieDe(clave, dias) {
    var d = defHistoria(clave);
    if (!d) return [];
    var s = d.serie() || [];
    if (dias) {
      var corte = U.sumarDias(U.hoyISO(), -dias);
      s = s.filter(function (x) { return x.f >= corte; });
    }
    return s;
  }

  /* la tendencia: media del tercio final contra la del tercio inicial */
  function tendencia(clave, dias) {
    var d0 = defHistoria(clave);
    var v = dias || (d0 && d0.dias) || 90;
    var s = serieDe(clave, v);
    /* NO se cae a la serie entera cuando faltan datos. Hacerlo pintaba el peso
       de verde —«bajando»— porque miraba de agosto de 2025 a abril de 2026,
       mientras hoy sube. El color tiene que hablar del mismo tramo que el
       número que tiene al lado, o miente. */
    /* Con menos de cuatro medidas no se pinta color. Dos puntos separados
       cinco meses dibujan la historia que uno quiera, y un rojo que miente una
       vez deja de mirarse para siempre. */
    if (s.length < MINIMO_TEND) {
      var faltan = MINIMO_TEND - s.length;
      var cuanto = v >= 365 ? "el último año" : (v >= 60 ? "los últimos " + Math.round(v / 30) + " meses"
        : "los últimos " + v + " días");
      return { estado: "nada", color: COL_TEND.nada, serie: s, ventanaDias: v,
               texto: !s.length ? "sin medidas en " + cuanto
                 : "falta" + (faltan === 1 ? " 1 medida" : "n " + faltan + " medidas") + " en " + cuanto };
    }
    /* los tercios van de dos en dos como mínimo: con un solo punto por tercio,
       una pesada alta un día cualquiera daría la vuelta a la tendencia */
    var n = Math.max(2, Math.round(s.length / 3));
    if (n * 2 > s.length) n = Math.floor(s.length / 2);
    var pri = 0, ult = 0, i;
    for (i = 0; i < n; i++) pri += s[i].v;
    for (i = s.length - n; i < s.length; i++) ult += s[i].v;
    pri /= n; ult /= n;
    return calificar(clave, ult - pri, pri, s, false);
  }

  /* De cuánto tiempo habla la tendencia: se dice el tramo real que se ha
     mirado, no una ventana fija que muchas veces no es la que hay. */
  function ventanaTexto(serie) {
    if (!serie || serie.length < 2) return "";
    var d = Math.round((U.desdeISO(serie[serie.length - 1].f).getTime() -
                        U.desdeISO(serie[0].f).getTime()) / 86400000);
    if (d <= 1) return "el mismo día";
    if (d < 14) return "últimos " + d + " días";
    if (d < 70) return "últimas " + Math.round(d / 7) + " semanas";
    if (d < 400) return "últimos " + Math.round(d / 30) + " meses";
    return "último " + (d < 730 ? "año" : Math.round(d / 365) + " años");
  }

  function calificar(clave, dif, base, serie, flojo) {
    var mejor = MEJOR[clave], umbral = Math.abs(base) * 0.015;   // 1,5 %: menos es ruido
    var r = { serie: serie, dif: dif, flojo: flojo, ventana: ventanaTexto(serie), n: serie.length };
    if (Math.abs(dif) <= umbral || !mejor) {
      r.estado = mejor ? "plano" : "neutro";
      r.color = COL_TEND.plano;
      r.texto = mejor ? "estable" : (dif > 0 ? "sube" : (dif < 0 ? "baja" : "estable"));
      return r;
    }
    var bien = (mejor === "sube" && dif > 0) || (mejor === "baja" && dif < 0);
    r.estado = bien ? "bien" : "mal";
    r.color = bien ? COL_TEND.bien : COL_TEND.mal;
    r.texto = (dif > 0 ? "subiendo" : "bajando") + (flojo ? "" : "");
    return r;
  }

  /* El corticoide manda callar en VFC y pulso en reposo */
  /* El corticoide ya no borra la lectura: si va mal, sale en rojo y se explica
     que el fármaco puede ser el motivo. Esconder tres semanas de caída para no
     asustar es peor que enseñarlas con su porqué. */
  function tendenciaVisible(clave, dia) {
    var t = tendencia(clave);
    if ((clave === "vfc" || clave === "fcr") && Salud.conFarmaco(dia || U.hoyISO())) {
      t = { estado: t.estado, color: t.color, texto: t.texto, serie: t.serie,
            ventana: t.ventana, n: t.n, farmaco: true };
    }
    return t;
  }

  /* ---------- repartir el objetivo de la semana por días ----------
     El objetivo semanal se prorratea: si la semana son 280, el lunes se
     compara con lo que toca el lunes y no con 280. Pero NO a séptimos: el
     reparto va por los minutos previstos de cada día, porque hay días de
     descanso y porque el día grande es él solo casi un tercio de la semana.
     Y el día grande no se da por debido hasta que el fin de semana termina:
     el sábado por la mañana todavía te queda por delante, y cobrártelo antes
     pintaría de rojo a quien va perfecto. */
  function minutosDia(iso, sem, talla) {
    var ses = sesionesDe(iso, sem, talla), m = 0, grande = false;
    ses.forEach(function (x) {
      if (x.ligada || x.diaria) return;        // la movilidad no cuenta minutos
      if (x.grande) { grande = true; m += (P.diaGrande && P.diaGrande.minutos) || 180; }
      else m += x.min || 0;
    });
    return { min: m, grande: grande };
  }

  function repartoSemana(sem, dia) {
    var talla = tallaDe(sem), total = 0, hecho = 0, grandeVisto = false, f;
    for (f = sem.desde; f <= sem.hasta; f = U.sumarDias(f, 1)) {
      var d = minutosDia(f, sem, talla);
      if (d.grande) {
        if (grandeVisto) continue;              // el día grande es UNO, aunque salga en los dos huecos
        grandeVisto = true;
        total += d.min;
        if (dia >= sem.hasta) hecho += d.min;   // solo se debe cuando la semana acaba
      } else {
        total += d.min;
        if (f <= dia) hecho += d.min;
      }
    }
    if (!total) return { parte: 1, cuando: "esta semana" };
    return { parte: Math.min(1, hecho / total),
             cuando: dia >= sem.hasta ? "en la semana entera" : "a estas alturas de la semana" };
  }

  /* La carga no tiene dirección buena: lo bueno es acercarse al objetivo. */
  function tendenciaCarga(sem, dia) {
    var cfg = (P.pase && P.pase.colorCarga) || { exceso: 1.15, bien: 0.95, flojo: 0.70 };
    var cs = cargaSemana(U.lunesDe(dia), dia);
    if (!sem || !sem.carga || cs === null) {
      return { estado: "nada", color: COL_TEND.nada, texto: "sin datos de carga", serie: [] };
    }
    if (sem.criterio === "asistencia") {
      return { estado: "nada", color: COL_TEND.nada, serie: [],
               texto: "esta semana se juzga por bloques hechos, no por carga" };
    }
    var r = repartoSemana(sem, dia);
    var objetivo = sem.carga * r.parte;
    var pct = objetivo > 0 ? cs / objetivo : null;
    if (pct === null) return { estado: "nada", color: COL_TEND.nada, texto: "sin objetivo", serie: [] };
    var pc = Math.round(pct * 100) + " % de los " + Math.round(objetivo) +
      " que tocarían " + r.cuando;
    if (pct >= cfg.exceso) return { estado: "exceso", color: COL_TEND.exceso, texto: "pasándote · " + pc, serie: [], pct: pct };
    if (pct >= cfg.bien)   return { estado: "bien",   color: COL_TEND.bien,   texto: "en objetivo · " + pc, serie: [], pct: pct };
    if (pct >= cfg.flojo)  return { estado: "plano",  color: COL_TEND.plano,  texto: "algo corto · " + pc, serie: [], pct: pct };
    return { estado: "mal", color: COL_TEND.mal, texto: "no llegas · " + pc, serie: [], pct: pct };
  }

  /* el dibujito: la misma serie, en 74×20, sin ejes ni adornos */
  function chispa(clave, dia) {
    var t = tendenciaVisible(clave, dia), s = t.serie || [];
    if (s.length < 2) return '<span class="chispa vacia" title="' + U.esc(t.texto) + '"></span>';
    var W = 74, H = 20, P = 2;
    var min = Infinity, max = -Infinity;
    s.forEach(function (p) { if (p.v < min) min = p.v; if (p.v > max) max = p.v; });
    if (max - min < 1e-9) { max += 0.5; min -= 0.5; }
    var t0 = U.desdeISO(s[0].f).getTime(), t1 = U.desdeISO(s[s.length - 1].f).getTime();
    if (t1 <= t0) t1 = t0 + 86400000;
    var pts = s.map(function (p) {
      var x = P + (W - 2 * P) * ((U.desdeISO(p.f).getTime() - t0) / (t1 - t0));
      var y = P + (H - 2 * P) * (1 - (p.v - min) / (max - min));
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    var u = s[s.length - 1];
    var ux = P + (W - 2 * P), uy = P + (H - 2 * P) * (1 - (u.v - min) / (max - min));
    return '<span class="chispa" title="' + U.esc(t.texto) + '">' +
      '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' +
      '<polyline points="' + pts + '" fill="none" stroke="' + t.color +
      '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + ux.toFixed(1) + '" cy="' + uy.toFixed(1) + '" r="2" fill="' + t.color + '"/>' +
      "</svg></span>";
  }

  /* ---------- la barra de referencia ----------
     Un número solo no contesta «¿esto es mucho o poco?». La barra lo sitúa
     entre tu peor y tu mejor de la serie, con una marca en tu base o en tu
     objetivo, que es contra lo que de verdad se compara. */
  function barraRef(clave, valor, t) {
    if (valor === null || valor === undefined || isNaN(valor)) return "";
    var d = defHistoria(clave);
    var s = (t && t.serie && t.serie.length) ? t.serie : serieDe(clave, (d && d.dias) || 90);
    if (s.length < 2) return "";          // con un punto la barra iría de 43,5 a 43,5
    var min = Infinity, max = -Infinity;
    s.forEach(function (x) { if (x.v < min) min = x.v; if (x.v > max) max = x.v; });
    if (valor < min) min = valor;
    if (valor > max) max = valor;

    var marca = null, etqM = "";
    if (d && d.objetivo) { marca = d.objetivo; etqM = d.etqObj || "objetivo"; }
    else if (d && d.techo) { marca = d.techo; etqM = d.etqTecho || "límite"; }
    if (marca !== null) {                       // la marca tiene que caber dentro
      if (marca < min) min = marca;
      if (marca > max) max = marca;
    }
    var margen = (max - min) * 0.08 || 1;
    min -= margen; max += margen;
    if (max - min < 1e-9) return "";

    /* La barra se llena SIEMPRE hacia lo bueno. Si no, llena significaría
       «mucha VFC» (bien) en una fila y «mucho pulso» (mal) en la de al lado,
       y una barra que cambia de sentido cada tres centímetros no se lee. */
    var invertida = MEJOR[clave] === "baja";
    function pos(v) {
      var f = (v - min) / (max - min);
      if (invertida) f = 1 - f;
      return Math.max(0, Math.min(100, f * 100));
    }
    var u = d && d.u ? " " + d.u : "";
    var izq = invertida ? max - margen : min + margen;      // izquierda: lo peor
    var der = invertida ? min + margen : max - margen;      // derecha: lo mejor
    return '<div class="est-barra"><i style="width:' + pos(valor).toFixed(0) + '%;background:' +
        (t ? t.color : COL_TEND.plano) + '"></i>' +
        (marca === null ? "" : '<span class="marca" style="left:' + pos(marca).toFixed(0) + '%"></span>') +
      "</div>" +
      '<div class="est-pie"><span>' + U.esc(num(izq)) + "</span>" +
      (marca === null ? "<span></span>"
        /* si la etiqueta ya trae el número —«7 h», «140»— no se repite */
        : "<span>" + U.esc(/\d/.test(etqM) ? etqM : etqM + " " + num(marca)) + "</span>") +
      "<span>" + U.esc(num(der)) + u + "</span></div>";
  }

  /* ---------- la tarjeta de Mi estado ----------
     Mismo rectángulo que «Lo que dicen tus medidas»: barra de color a la
     izquierda, título, el valor grande a la derecha, la barra de referencia y
     la tendencia al pie. */
  /* la fecha de la medida, debajo del valor (Carlos, 1-oct-2026: «debajo del
     valor de la medida debería decir la fecha de dicha medición») */
  function fechaMedida(f) {
    var hoy = U.hoyISO();
    if (f === hoy) return "hoy";
    if (f === U.sumarDias(hoy, -1)) return "ayer";
    return fechaCorta(f);
  }
  function tarjeta(nombre, valor, contra, clave, t, crudo, fecha) {
    var tt = t || (clave ? tendenciaVisible(clave, U.hoyISO()) : null);
    var est = tt ? tt.estado : "nada";
    var abre = clave && defHistoria(clave);
    var etiqueta = "";
    if (tt && tt.texto) {
      etiqueta = tt.texto +
        (tt.ventana && tt.estado !== "nada" ? " · " + tt.ventana : "") +
        (tt.n && tt.estado !== "nada" ? " · " + tt.n + (tt.n === 1 ? " medida" : " medidas") : "") +
        (tt.farmaco ? " · puede ser el corticoide" : "");
    }
    return "<" + (abre ? 'button type="button" data-historia="' + clave + '"' : "div") +
      ' class="ent-estim con-tend est-tarj t-' + est + (abre ? " pulsable" : "") + '">' +
      '<div class="est-cab"><span class="est-txt"><b>' + U.esc(nombre) + "</b>" +
        (contra ? "<small>" + U.esc(contra) + "</small>" : "") + "</span>" +
        (clave ? chispa(clave) : "") +
        '<span class="est-val">' + (valor === null || valor === undefined ? "—" : valor) +
          (fecha ? '<small class="est-fecha">' + U.esc(fechaMedida(fecha)) + "</small>" : "") + "</span></div>" +
      (clave && crudo !== null && crudo !== undefined ? barraRef(clave, crudo, tt) : "") +
      (etiqueta ? '<em class="est-tend">' + U.esc(etiqueta) + "</em>" : "") +
      "</" + (abre ? "button" : "div") + ">";
  }

  function puntoTend(clave, dia) {
    var t = tendenciaVisible(clave, dia);
    return '<i class="tend-punto" style="background:' + t.color + '" title="' + U.esc(t.texto) + '"></i>';
  }

  /* ==================== PINTAR ==================== */

  /* la barra de arriba y la pestaña activa se tiñen de azul mientras estás dentro */
  function vestir(dentro) {
    document.body.classList.toggle("en-entreno", !!dentro);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      if (dentro) {
        if (!meta.getAttribute("data-antes")) meta.setAttribute("data-antes", meta.getAttribute("content") || "");
        meta.setAttribute("content", "#133253");
      } else if (meta.getAttribute("data-antes")) {
        meta.setAttribute("content", meta.getAttribute("data-antes"));
      }
    }
  }

  /* Qué botón del menú va marcado. Inicio y Cómo voy comparten vista, y Cocina
     reúne tres: app.js marca por nombre de vista, así que se repasa aquí. */
  var cocinaUlt = "recetas";
  function sincronizarMenu() {
    var nav = document.getElementById("pestanas");
    if (!nav) return;
    function activa(id) { var v = document.getElementById("vista-" + id); return !!(v && v.classList.contains("activa")); }
    var ent = activa("entreno"), coc = activa("recetas") || activa("despensa") || activa("compra");
    Array.prototype.forEach.call(nav.querySelectorAll('button[data-vista="entreno"]'), function (b) {
      var esPlan = b.getAttribute("data-ent") === "plan";
      b.classList.toggle("activa", ent && (esPlan ? bloque === "plan" : bloque !== "plan"));
    });
    var bc = nav.querySelector("button.p-cocina");
    if (bc) bc.classList.toggle("activa", coc);
  }

  function pintar(mantener) {
    var cont = document.getElementById("vista-entreno");
    if (!cont || !A.estado) return;
    sincronizarMenu();
    aplicarPases();                         // lo primero: la cola al día antes de dibujar nada
    vestir(cont.classList.contains("activa"));
    /* el aviso de Garmin, arriba de las tres pantallas que más mira */
    var avisoG = (bloque === "plan" || bloque === "evolucion" || bloque === "actividad" ||
                  (bloque === "portada" && cvTab === "fisico")) ? avisoGarmin() : "";
    cont.innerHTML = avisoG + ((bloque === "plan") ? htmlPlan()
      : (bloque === "evolucion") ? htmlEvolucion()
      : (bloque === "rampa") ? htmlRampa()
      : (bloque === "casos") ? htmlCasos()
      : (bloque === "material") ? htmlMaterial()
      : (bloque === "historial") ? htmlHistorial()
      : (bloque === "avances") ? htmlAvances()
      : (bloque === "actividad") ? htmlActividad() : htmlPortada());
    if (bloque === "actividad" || (bloque === "portada" && cvTab === "historico")) montarArchivo();
    if (!mantener) window.scrollTo(0, 0);
  }

  /* Repintar cuesta la pantalla entera: el scroll sube y el foco desaparece.
     Tecleando agua, músculo y hueso seguidos, cada valor te echaba de la
     pantalla. Así que antes de repintar se apunta dónde estabas y después se
     devuelve. Lo que se guarda es DÓNDE ESTÁ EL FOCO AHORA, no qué casilla
     cambió: al tabular, el cambio lo dispara la casilla que dejas y el foco ya
     está en la siguiente — devolverlo a la que dejaste sería ir hacia atrás. */
  function pintarConservando() {
    /* Se repinta en el siguiente tick, no ahora. Al tabular, el «change» salta
       ANTES de que el navegador haya movido el foco a la casilla siguiente: si
       repintamos aquí, el foco viaja a un nodo que ya no existe y se pierde.
       Esperando un tick, el foco ya está donde el usuario lo quiere y solo hay
       que devolverlo a la casilla equivalente del árbol nuevo. */
    setTimeout(function () {
      var y = window.scrollY || window.pageYOffset || 0;
      /* No siempre scrollea la ventana: según el ancho, quien se mueve es un
         contenedor de encima. Guardamos la posición de TODOS los que pueden
         hacerlo —sobreviven al repintado, porque sólo se sustituye el interior
         de la vista— y luego se devuelven todos. Antes sólo se guardaba la
         ventana, y donde no era la ventana la página saltaba arriba. */
      var pilas = [], nodo = document.getElementById("vista-entreno");
      while (nodo) {
        if (nodo.scrollTop) pilas.push({ el: nodo, top: nodo.scrollTop });
        nodo = nodo.parentNode && nodo.parentNode.nodeType === 1 ? nodo.parentNode : null;
      }
      var a = document.activeElement, clave = null, ini = null, fin = null;
      if (a && a.getAttribute) {
        /* vale cualquier ancla estable, no solo una casilla de medida */
        ["data-medida", "data-check", "data-historia", "data-toma"].forEach(function (at) {
          if (!clave && a.getAttribute(at)) clave = "[" + at + '="' + a.getAttribute(at) + '"]';
        });
        try { ini = a.selectionStart; fin = a.selectionEnd; } catch (e) { ini = null; }
      }
      pintar(true);
      window.scrollTo(0, y);
      pilas.forEach(function (p) { try { p.el.scrollTop = p.top; } catch (e) {} });
      if (clave) {
        var n = document.querySelector(clave);
        if (n) {
          try { n.focus({ preventScroll: true }); } catch (e) { n.focus(); }
          /* los input[type=number] no dejan tocar la selección en algunos
             navegadores: si protesta, basta con tener el foco */
          try { if (ini !== null) n.setSelectionRange(ini, fin); } catch (e) {}
          window.scrollTo(0, y);
          pilas.forEach(function (p) { try { p.el.scrollTop = p.top; } catch (e) {} });
          /* Último recurso: si con todo eso la casilla se ha quedado fuera de
             la pantalla, se la trae sin mover el resto. */
          var r = n.getBoundingClientRect && n.getBoundingClientRect();
          if (r && (r.top < 0 || r.bottom > (window.innerHeight || 0))) {
            try { n.scrollIntoView({ block: "center" }); } catch (e) {}
          }
        }
      }
    }, 0);
  }

  /* ==================== HISTORIAL MÉDICO Y MEDICACIÓN (v272) ==================== */

  var HM_MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre"];
  /* «2026-11» → «noviembre de 2026»; una fecha completa, como el resto */
  function hmMes(f) {
    f = String(f || "");
    if (/^\d{4}-\d{2}$/.test(f)) return HM_MESES[+f.slice(5) - 1] + " de " + f.slice(0, 4);
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) return U.etiquetaFecha(f) + " de " + f.slice(0, 4);
    return f;
  }

  /* «2003-01-22» -> «22 ene 2003». En Salud hay pruebas de 1998 a hoy y
     sin el año no se sabe de cuándo es cada una (Carlos, 6-oct-2026, v453). */
  function hmDia(f) {
    f = String(f || "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) return (+f.slice(8)) + " " + MES_C[+f.slice(5, 7) - 1] + " " + f.slice(0, 4);
    return hmMes(f);
  }

  function hmDatos() { return Historial.datos || null; }

  /* ¿está vigente ese tratamiento el día iso? «desde» puede ser un año suelto */
  function hmVigente(t, iso) {
    if (!t || t.suspendido) return false;
    var d = String(t.desde || ""), h = t.hasta ? String(t.hasta) : "";
    if (d && d.length === 10 && iso < d) return false;
    if (h && iso > h) return false;
    return true;
  }

  function hmDiasEntre(a, b) {
    return Math.round((U.desdeISO(b).getTime() - U.desdeISO(a).getTime()) / 86400000);
  }

  /* las tomas del día, por hora; las sin hora (crónicos) al final */
  function hmTomasDe(iso) {
    var d = hmDatos(), out = [];
    if (!d) return out;
    (d.tratamientos || []).forEach(function (t) {
      if (!hmVigente(t, iso)) return;
      var hs = (t.tomas && t.tomas.length) ? t.tomas : [""];
      hs.forEach(function (h) { out.push({ t: t, hora: h, id: t.id + "@" + (h || "dia") }); });
    });
    out.sort(function (a, b) { return (a.hora || "99") < (b.hora || "99") ? -1 : (a.hora || "99") > (b.hora || "99") ? 1 : 0; });
    return out;
  }

  function hmQuedan(t, iso) {
    if (!t.hasta || t.cronico) return "";
    var n = hmDiasEntre(iso, t.hasta);
    if (n < 0) return "";
    if (n === 0) return '<span class="med-quedan fin">último día</span>';
    return '<span class="med-quedan' + (n <= 2 ? " fin" : "") + '">' + (n === 1 ? "queda 1 día más" : "quedan " + n + " días más") + "</span>";
  }

  function htmlMedicacionDia(dia) {
    var d = hmDatos();
    if (!d) return "";                        // sin fichero, El Plan como siempre
    var tomas = hmTomasDe(dia), previos = previosDe(dia), citasHoy = citasDelDia(dia);
    var proximas = dia === U.hoyISO() ? citasProximas(dia, 7) : [];
    if (!tomas.length && !previos.length && !citasHoy.length && !proximas.length) return "";
    var hechas = (ent().tomas && ent().tomas[dia]) || {}, n = 0, h = "", horaAnt = null;
    /* lo de las citas primero (v450): la cita de ese día y lo que hay que preparar */
    citasHoy.forEach(function (c) {
      h += '<div class="med-cita"><b>Cita' + (c.h ? " a las " + U.esc(c.h) : "") + ":</b> " + U.esc(c.que || "") +
        (c.donde ? " · " + U.esc(c.donde) : "") +
        ' <button type="button" class="btn mini" data-cita-resumen="' + U.esc(citaClave(c)) + '">Resumen para llevar</button></div>';
    });
    /* LAS CITAS DE LA SEMANA QUE VIENE, con su resumen a mano (10-oct-2026):
       así se prepara antes, no en la sala de espera. Sólo en el día de hoy. */
    if (dia === U.hoyISO()) {
      citasProximas(dia, 7).forEach(function (c) {
        h += '<div class="med-cita"><b>Cita el ' + U.esc(U.etiquetaFecha(c.f)) + (c.h ? " a las " + U.esc(c.h) : "") + ":</b> " +
          U.esc(c.que || "") + ' <button type="button" class="btn mini" data-cita-resumen="' + U.esc(citaClave(c)) + '">Resumen para llevar</button></div>';
      });
    }
    if (previos.length) {
      h += '<div class="med-hora">Para tus citas</div>';
      previos.forEach(function (x) {
        var ok = !!hechas[x.id]; if (ok) n++;
        var cuando = x.c.f === dia ? "hoy" : (x.c.f ? (/^\d{4}-\d{2}-\d{2}$/.test(x.c.f) ? "el " : "en ") + U.etiquetaFecha(x.c.f) : "");
        h += '<label class="med-toma' + (ok ? " hecha" : "") + '">' +
          '<input type="checkbox" data-toma="' + U.esc(x.id) + '" data-toma-dia="' + dia + '"' + (ok ? " checked" : "") + ">" +
          '<span><span class="med-n">' + U.esc(x.p.t) + "</span>" +
          '<span class="med-nota">Para: ' + U.esc((x.c.que || "la cita") + (cuando ? " · " + cuando : "") + (x.c.h ? " a las " + x.c.h : "")) + "</span></span></label>";
      });
    }
    tomas.forEach(function (x) {
      var hora = x.hora || "A tu hora de siempre";
      if (hora !== horaAnt) { h += '<div class="med-hora">' + U.esc(hora) + "</div>"; horaAnt = hora; }
      var ok = !!hechas[x.id]; if (ok) n++;
      var notas = [];
      if (x.t.conComida && !/comida/i.test(x.t.notas || "")) notas.push("con comida");
      if (x.t.notas) notas.push(x.t.notas);
      h += '<label class="med-toma' + (ok ? " hecha" : "") + '">' +
        '<input type="checkbox" data-toma="' + U.esc(x.id) + '" data-toma-dia="' + dia + '"' + (ok ? " checked" : "") + ">" +
        '<span><span class="med-n">' + U.esc(x.t.nombre) + "</span> · " + U.esc(x.t.dosis || "") +
        hmQuedan(x.t, dia) +
        (notas.length ? '<span class="med-nota' + (/NUNCA|No interrumpir/.test(x.t.notas || "") ? " ojo" : "") + '">' +
          U.esc(notas.join(" · ")) + "</span>" : "") + "</span></label>";
    });
    var esHoy = dia === U.hoyISO();
    var nombre = tomas.length ? "Medicación " : "Citas médicas ";
    return '<div class="tarjeta"><h2>' + nombre + (esHoy ? "de hoy" : "del " + U.esc(U.etiquetaFecha(dia))) +
      '<span class="ent-cuenta">' + n + " de " + (tomas.length + previos.length) + "</span></h2>" + h +
      '<p class="nota-peque" style="margin-top:8px">Las pautas son las de tu historial médico ' +
      '(<a role="button" tabindex="0" data-bloque="historial" style="cursor:pointer;text-decoration:underline">ver</a>).</p>' +
      '<button type="button" class="btn" data-med-abrir="1" style="margin-top:6px">Añadir, cambiar o dejar un medicamento</button></div>';
  }

  /* cumplimiento de los últimos 7 días que ya han pasado o son hoy */
  function hmCumplimiento() {
    var hoy = U.hoyISO(), tot = 0, hech = 0, i, iso, tt = ent().tomas || {};
    for (i = 0; i < 7; i++) {
      iso = U.sumarDias(hoy, -i);     // baja · 10-oct-2026: restar 24 h se saltaba un día con el cambio de hora
      hmTomasDe(iso).forEach(function (x) { tot++; if (tt[iso] && tt[iso][x.id]) hech++; });
    }
    return { tot: tot, hech: hech };
  }

  /* ==================== EDITOR DE LA MEDICACIÓN (1-oct-2026) ====================
     Carlos: «¿se podría poner en medicación un formulario para añadir nuevas
     medicinas yo? Y quitar tratamientos si se abandonan. Un editor de esa
     tabla en definitiva». Hasta hoy el historial lo escribía sólo Claude
     desde el chat; ahora la medicación también se toca desde aquí.
     · «Dejar de tomarlo» NO borra: pone la fecha de fin. Así se queda en el
       historial y la app puede seguir explicando esas fechas (la tensión con
       la prednisona, por ejemplo). Borrar sólo para lo añadido por error.
     · Se guarda en datos/historial-medico.json del privado, releyendo antes el
       fichero y aplicando el cambio sobre lo último: si Claude lo ha tocado
       desde el chat, no se pisa nada. Si choca, reintenta solo. */
  var medEd = { vista: "lista", id: null, dejando: null, borrando: null, estado: "" };

  function medIdNuevo(nombre) {
    var s = String(nombre || "med").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
    return (s || "med") + "-" + Date.now().toString(36);
  }

  function hmGuardarCambio(cambio, mensaje, listo, intento) {
    var c = Salud.cfg();
    intento = intento || 1;
    if (!Salud.configurado()) { listo(false, "falta la configuración de GitHub"); return; }
    var url = "https://api.github.com/repos/" + encodeURIComponent(c.usuario) + "/" +
      encodeURIComponent(c.repo) + "/contents/" + Historial.RUTA;
    var cab = { "Authorization": "Bearer " + c.token, "Accept": "application/vnd.github+json" };
    fetch(url + "?ref=" + encodeURIComponent(c.rama || "main") + "&t=" + Date.now(), { headers: cab, cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var doc = {}, sha = j && j.sha;
        if (j && j.content) { try { doc = JSON.parse(Salud.deB64(j.content)) || {}; } catch (e) { doc = {}; } }
        if (!doc.tratamientos) doc.tratamientos = [];
        var error = cambio(doc);
        if (error) { listo(false, error); return; }
        doc.actualizado = U.hoyISO();
        var txt = JSON.stringify(doc, null, 1);
        var by = new TextEncoder().encode(txt), bin = "", i;
        for (i = 0; i < by.length; i++) bin += String.fromCharCode(by[i]);
        var cuerpo = { message: (/^Cita/.test(mensaje) ? "" : "Medicación: ") + mensaje, content: btoa(bin), branch: c.rama || "main" };
        if (sha) cuerpo.sha = sha;
        return fetch(url, { method: "PUT", headers: cab, body: JSON.stringify(cuerpo) }).then(function (r) {
          if (r.ok) {
            Historial.datos = doc; Historial.traidoEl = Date.now(); Historial.estado = "ok";
            try { CacheGrande.setItem(Historial.CLAVE, JSON.stringify({ sha: null, datos: doc, traidoEl: Historial.traidoEl })); } catch (e) {}
            listo(true);
            return;
          }
          if ((r.status === 409 || r.status === 422) && intento < 3) {
            setTimeout(function () { hmGuardarCambio(cambio, mensaje, listo, intento + 1); }, 400);
            return;
          }
          listo(false, r.status === 403 ? "la clave no puede escribir en el repositorio" : "GitHub dice que no (" + r.status + ")");
        });
      })
      .catch(function () { listo(false, "sin conexión con GitHub"); });
  }

  var MED_HORAS = ["08:00", "14:00", "20:00", "22:00"];

  function medFormulario(t) {
    var d = hmDatos() || {}, nuevo = !t;
    t = t || { desde: U.hoyISO(), tomas: ["08:00"] };
    var tomas = t.tomas || [], otras = tomas.filter(function (h) { return MED_HORAS.indexOf(h) < 0; });
    var cron = !!t.cronico || (!nuevo && !t.hasta);
    var h = '<div class="med-ed-form">' +
      '<label class="med-ed-campo"><span>Nombre del medicamento</span><input type="text" data-med-campo="nombre" value="' + U.esc(t.nombre || "") + '" placeholder="Ej.: Serc (betahistina) 24 mg"></label>' +
      '<label class="med-ed-campo"><span>Dosis de cada toma</span><input type="text" data-med-campo="dosis" value="' + U.esc(t.dosis || "") + '" placeholder="Ej.: 1 comprimido"></label>' +
      '<div class="med-ed-campo"><span>A qué horas</span><div class="med-ed-horas">' +
        MED_HORAS.map(function (x) {
          return '<label class="med-ed-chip"><input type="checkbox" data-med-hora="' + x + '"' + (tomas.indexOf(x) >= 0 ? " checked" : "") + "> " + x + "</label>";
        }).join("") +
        /* M6 · 10-oct-2026: una casilla «Otra» por cada hora no habitual, más
           una vacía. Antes había una sola y la segunda (09:00 y 21:00) se perdía
           al guardar. */
        otras.concat([""]).map(function (o) {
          return '<label class="med-ed-chip">Otra: <input type="time" data-med-otra="1" value="' + U.esc(o) + '"></label>';
        }).join("") +
      '</div><small>Sin ninguna hora marcada sale como «a tu hora de siempre».</small></div>' +
      '<label class="med-ed-check"><input type="checkbox" data-med-campo="conComida"' + (t.conComida ? " checked" : "") + "> Se toma con comida</label>" +
      '<div class="med-ed-fila">' +
        '<label class="med-ed-campo"><span>Desde</span><input type="date" data-med-campo="desde" value="' + U.esc(/^\d{4}-\d{2}-\d{2}$/.test(t.desde || "") ? t.desde : "") + '">' +
          (t.desde && !/^\d{4}-\d{2}-\d{2}$/.test(t.desde) ? "<small>Ahora pone «" + U.esc(t.desde) + "». Déjalo vacío para conservarlo.</small>" : "") + "</label>" +
        '<label class="med-ed-campo"><span>Hasta</span><input type="date" data-med-campo="hasta" value="' + U.esc(t.hasta || "") + '"' + (cron ? " disabled" : "") + "></label>" +
      "</div>" +
      '<label class="med-ed-check"><input type="checkbox" data-med-campo="cronico"' + (cron ? " checked" : "") + "> Crónico, sin fecha de fin</label>" +
      '<label class="med-ed-campo"><span>Para qué</span><select data-med-campo="para"><option value="">—</option>' +
        (d.patologias || []).map(function (p) {
          return '<option value="' + U.esc(p.id) + '"' + (t.para === p.id ? " selected" : "") + ">" + U.esc(p.nombre) + "</option>";
        }).join("") + "</select></label>" +
      '<label class="med-ed-campo"><span>Notas</span><textarea data-med-campo="notas" rows="2" placeholder="Ej.: nunca por la noche">' + U.esc(t.notas || "") + "</textarea></label>" +
      '<div class="med-ed-botones"><button type="button" class="btn principal" data-med-guardar="1">Guardar</button>' +
      '<button type="button" class="btn" data-med-cancelar="1">Cancelar</button></div>';
    if (!nuevo) {
      h += medEd.borrando === t.id
        ? '<div class="med-ed-borrar"><b>¿Borrarlo del todo?</b> Desaparece también del historial, como si nunca lo hubieras tomado. ' +
          'Si lo has dejado, usa mejor «Dejar de tomarlo».<div class="med-ed-botones">' +
          '<button type="button" class="btn peligro" data-med-borrar-ok="' + U.esc(t.id) + '">Sí, borrarlo</button>' +
          '<button type="button" class="btn" data-med-borrar-no="1">No</button></div></div>'
        : '<p class="nota-peque"><a role="button" tabindex="0" data-med-borrar="' + U.esc(t.id) + '">Lo añadí por error: borrarlo</a></p>';
    }
    return h + "</div>";
  }

  function medLista() {
    var d = hmDatos() || {}, hoy = U.hoyISO();
    var act = (d.tratamientos || []).filter(function (t) { return hmVigente(t, hoy) || (t.desde && t.desde > hoy && !t.suspendido); });
    var h = "";
    if (!act.length) h += '<p class="nota-peque">No hay ningún tratamiento en curso.</p>';
    act.forEach(function (t) {
      var cuando = (t.tomas && t.tomas.length) ? t.tomas.join(" y ") : "a tu hora de siempre";
      var hasta = (t.cronico || !t.hasta) ? "crónico" : "hasta el " + U.etiquetaFecha(t.hasta);
      var futuro = t.desde && t.desde > hoy ? " · empieza el " + U.etiquetaFecha(t.desde) : "";
      h += '<div class="med-ed-item"><div><b>' + U.esc(t.nombre) + "</b><small>" + U.esc((t.dosis ? t.dosis + " · " : "") + cuando + " · " + hasta + futuro) + "</small></div>" +
        '<div class="med-ed-acc"><button type="button" class="btn" data-med-editar="' + U.esc(t.id) + '">Editar</button>' +
        '<button type="button" class="btn" data-med-dejar="' + U.esc(t.id) + '">Dejar de tomarlo</button></div>';
      if (medEd.dejando === t.id) {
        h += '<div class="med-ed-dejar"><label class="med-ed-campo"><span>Último día que lo tomas</span>' +
          '<input type="date" data-med-campo="fin" value="' + hoy + '"></label>' +
          '<label class="med-ed-campo"><span>Motivo (si quieres)</span><input type="text" data-med-campo="motivo" placeholder="Ej.: terminó la pauta, me sentaba mal…"></label>' +
          '<div class="med-ed-botones"><button type="button" class="btn principal" data-med-dejar-ok="' + U.esc(t.id) + '">Confirmar</button>' +
          '<button type="button" class="btn" data-med-cancelar="1">Cancelar</button></div></div>';
      }
      h += "</div>";
    });
    return h + '<button type="button" class="btn principal med-ed-nuevo" data-med-nuevo="1">+ Añadir un medicamento</button>' +
      '<p class="nota-peque">Lo que dejas de tomar no se borra: se queda en el historial con su fecha de fin.</p>';
  }

  function medEstilos() {
  if (!document.getElementById("estilos-med-editor")) {
    var st = document.createElement("style"); st.id = "estilos-med-editor";
    st.textContent = [
      ".med-ed-item{border-bottom:1px solid var(--borde,#dfe5e2);padding:9px 0}",
      ".med-ed-item>div:first-child small{display:block;color:var(--gris,#667a70);font-size:12.5px;margin-top:2px}",
      ".med-ed-acc{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}",
      ".med-ed-acc .btn{padding:5px 10px;font-size:13px}",
      ".med-ed-dejar{background:var(--azul-claro,#eaf0f6);border-radius:9px;padding:9px 10px;margin-top:8px}",
      ".med-ed-nuevo{width:100%;margin-top:12px}",
      ".med-ed-form{display:grid;gap:10px}",
      ".med-ed-campo{display:grid;gap:4px;font-size:13px}",
      ".med-ed-campo>span{font-weight:600;color:var(--tinta,#1f2a24)}",
      ".med-ed-campo input[type=text],.med-ed-campo input[type=date],.med-ed-campo select,.med-ed-campo textarea{font:inherit;font-size:15px;padding:7px 9px;border:1px solid var(--borde,#dfe5e2);border-radius:8px;background:#fff;width:100%;box-sizing:border-box}",
      ".med-ed-campo small{color:var(--gris,#667a70);font-size:11.5px}",
      ".med-ed-horas{display:flex;flex-wrap:wrap;gap:6px}",
      ".med-ed-chip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--borde,#dfe5e2);border-radius:20px;padding:5px 10px;font-size:14px;background:#fff}",
      ".med-ed-chip input[type=time]{font:inherit;border:0;padding:0}",
      ".med-ed-check{display:flex;gap:8px;align-items:center;font-size:14px}",
      ".med-ed-fila{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
      ".med-ed-botones{display:flex;gap:8px;margin-top:4px}",
      ".med-ed-borrar{background:#fdecea;border:1px solid #f3c2bc;border-radius:9px;padding:9px 10px;font-size:13px}",
      ".btn.peligro{background:#b23a30;color:#fff;border-color:#b23a30}",
      ".med-ed-estado{font-size:13px;margin:8px 0 0}",
      ".med-ed-estado.mal{color:#b23a30}",
      ".med-ed-estado.bien{color:#13875e}",
      "[data-med-borrar]{color:#b23a30;cursor:pointer;text-decoration:underline}",
      /* citas (v449) */
      ".med-ed-campo[hidden]{display:none}",
      "[data-cit-borrar]{color:#b23a30;cursor:pointer;text-decoration:underline}",
      ".cit-pasada{opacity:.65}",
        ".cit-previo{display:grid;grid-template-columns:1fr 150px;gap:6px}",
        ".cit-previo input{font:inherit;font-size:15px;padding:7px 9px;border:1px solid var(--borde,#dfe5e2);border-radius:8px;background:#fff;width:100%;box-sizing:border-box}",
        "@media (max-width:420px){.cit-previo{grid-template-columns:1fr 132px}}",
      ".cit-ver-pasadas{display:block;margin-top:10px;font-size:13px;color:var(--azul,#2f5c8a);cursor:pointer;text-decoration:underline}"
    ].join("\n");
    document.head.appendChild(st);
  }
  }

  function abrirEditorMed() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    medEstilos();
    var d = hmDatos();
    var t = (medEd.vista === "form" && medEd.id && d) ? (d.tratamientos || []).filter(function (x) { return x.id === medEd.id; })[0] : null;
    var titulo = medEd.vista === "form" ? (t ? "Editar " + t.nombre : "Añadir un medicamento") : "Tu medicación";
    caja.innerHTML = "<header><h2>" + U.esc(titulo) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      (!d ? '<p class="nota-peque">El historial médico todavía no se ha cargado. Ciérralo y vuelve a abrirlo en unos segundos.</p>'
          : medEd.vista === "form" ? medFormulario(t) : medLista()) +
      (medEd.estado ? '<p class="med-ed-estado ' + (medEd.estado.charAt(0) === "!" ? "mal" : "bien") + '">' +
        U.esc(medEd.estado.replace(/^!/, "")) + "</p>" : "");
    modal.classList.add("abierta");
  }

  function medLeerFormulario() {
    var caja = document.getElementById("modal-caja"), v = {};
    caja.querySelectorAll("[data-med-campo]").forEach(function (el) {
      v[el.getAttribute("data-med-campo")] = el.type === "checkbox" ? el.checked : String(el.value || "").trim();
    });
    v.tomas = [];
    caja.querySelectorAll("[data-med-hora]").forEach(function (el) { if (el.checked) v.tomas.push(el.getAttribute("data-med-hora")); });
    caja.querySelectorAll("[data-med-otra]").forEach(function (el) {
      var o = String(el.value || "").trim();
      if (o && v.tomas.indexOf(o) < 0) v.tomas.push(o);
    });
    v.tomas.sort();
    return v;
  }

  function medTrasGuardar(texto) {
    return function (ok, error) {
      medEd.estado = ok ? texto : "!No se ha guardado: " + error + ". Tus datos siguen como estaban.";
      if (ok) { medEd.vista = "lista"; medEd.id = null; medEd.dejando = null; medEd.borrando = null; }
      abrirEditorMed();
      if (ok) pintarConservando();
    };
  }

  /* lo que se pulsa dentro de la ventana; devuelve true si era suyo */
  function medClick(e) {
    var el = e.target.closest ? e.target.closest("[data-med-nuevo],[data-med-editar],[data-med-dejar],[data-med-dejar-ok],[data-med-cancelar],[data-med-guardar],[data-med-borrar],[data-med-borrar-ok],[data-med-borrar-no]") : null;
    if (!el) {
      /* «crónico» enciende y apaga la fecha de fin */
      var cr = e.target.closest && e.target.closest('[data-med-campo="cronico"]');
      if (cr) { var hs = document.querySelector('[data-med-campo="hasta"]'); if (hs) hs.disabled = cr.checked; }
      return false;
    }
    e.preventDefault();
    medEd.estado = "";
    if (el.hasAttribute("data-med-nuevo")) { medEd.vista = "form"; medEd.id = null; abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-editar")) { medEd.vista = "form"; medEd.id = el.getAttribute("data-med-editar"); medEd.borrando = null; abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-dejar")) { medEd.dejando = el.getAttribute("data-med-dejar"); abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-cancelar")) { medEd.vista = "lista"; medEd.id = null; medEd.dejando = null; medEd.borrando = null; abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-borrar")) { medEd.borrando = el.getAttribute("data-med-borrar"); abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-borrar-no")) { medEd.borrando = null; abrirEditorMed(); return true; }
    if (el.hasAttribute("data-med-dejar-ok")) {
      var idD = el.getAttribute("data-med-dejar-ok"), v = medLeerFormulario();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fin || "")) { medEd.estado = "!Falta el último día."; abrirEditorMed(); return true; }
      el.disabled = true; el.textContent = "Guardando…";
      hmGuardarCambio(function (doc) {
        var t = doc.tratamientos.filter(function (x) { return x.id === idD; })[0];
        if (!t) return "ese tratamiento ya no está en el historial";
        if (t.desde && /^\d{4}-\d{2}-\d{2}$/.test(t.desde) && v.fin < t.desde) return "el último día es anterior al primero";
        t.hasta = v.fin; t.cronico = false;
        t.fin = { fecha: v.fin, motivo: v.motivo || null, anotado: U.hoyISO(), desde: "app" };
      }, "deja " + idD, medTrasGuardar("Hecho: deja de salir en la medicación diaria a partir del día siguiente al último."));
      return true;
    }
    if (el.hasAttribute("data-med-borrar-ok")) {
      var idB = el.getAttribute("data-med-borrar-ok");
      el.disabled = true; el.textContent = "Borrando…";
      hmGuardarCambio(function (doc) {
        var n = doc.tratamientos.length;
        doc.tratamientos = doc.tratamientos.filter(function (x) { return x.id !== idB; });
        if (doc.tratamientos.length === n) return "ese tratamiento ya no está en el historial";
      }, "borra " + idB, medTrasGuardar("Borrado."));
      return true;
    }
    if (el.hasAttribute("data-med-guardar")) {
      var f = medLeerFormulario(), idE = medEd.id;
      if (!f.nombre) { medEd.estado = "!Falta el nombre."; abrirEditorMed(); return true; }
      var dOrig = (idE && hmDatos()) ? ((hmDatos().tratamientos || []).filter(function (x) { return x.id === idE; })[0] || {}).desde : null;
      if (!f.desde && dOrig) f.desde = String(dOrig);          // «2001» o «2011-04»: se conserva tal cual
      if (!f.desde) { medEd.estado = "!Falta la fecha de inicio."; abrirEditorMed(); return true; }
      if (!f.cronico && f.hasta && f.hasta < f.desde) { medEd.estado = "!La fecha de fin es anterior a la de inicio."; abrirEditorMed(); return true; }
      el.disabled = true; el.textContent = "Guardando…";
      hmGuardarCambio(function (doc) {
        var t = idE ? doc.tratamientos.filter(function (x) { return x.id === idE; })[0] : null;
        if (idE && !t) return "ese tratamiento ya no está en el historial";
        if (!t) { t = { id: medIdNuevo(f.nombre), alta: { fecha: U.hoyISO(), desde: "app" } }; doc.tratamientos.push(t); }
        t.nombre = f.nombre; t.dosis = f.dosis || "";
        t.tomas = f.tomas; t.conComida = !!f.conComida;
        t.desde = f.desde;
        if (f.cronico) { t.cronico = true; delete t.hasta; } else { t.cronico = false; if (f.hasta) t.hasta = f.hasta; else delete t.hasta; }
        if (f.para) t.para = f.para; else delete t.para;
        if (f.notas) t.notas = f.notas; else delete t.notas;
        t.editado = U.hoyISO();
      }, (idE ? "edita " : "añade ") + f.nombre, medTrasGuardar(idE ? "Guardado." : "Añadido."));
      return true;
    }
    return false;
  }

  /* ==================== CITAS MÉDICAS: editor (v449) ====================
     Carlos: «debería haber forma de introducirlas desde la app y modificarlas».
     Mismo camino que la medicación: hmGuardarCambio relee el historial del
     repositorio privado, aplica el cambio sobre lo último y lo guarda.
     Forma de cada cita: {id, f (AAAA-MM-DD o AAAA-MM), h, que, donde, para,
     porConfirmar, pendiente[]}. Las antiguas no tienen id: se reconocen por
     fecha + texto. Las pasadas no se borran: se quedan como historia. */
  var citEd = { vista: "lista", clave: null, borrando: null, estado: "", pasadas: false };

  function citaClave(c) { return c.id || ((c.f || "") + "|" + (c.que || "")); }
  function citaOrden(c) { return String(c.f || "9999") + " " + (c.h || ""); }
  function citasOrdenadas(d) {
    return ((d && d.citas) || []).slice().sort(function (a, b) {
      var x = citaOrden(a), y = citaOrden(b); return x < y ? -1 : x > y ? 1 : 0;
    });
  }
  function citaPasada(c, hoy) {
    var f = String(c.f || "");
    if (/^\d{4}-\d{2}-\d{2}$/.test(f)) return f < hoy;
    if (/^\d{4}-\d{2}$/.test(f)) return f < hoy.slice(0, 7);
    return false;
  }
  function citaCuando(c) {
    return hmMes(c.f) + (c.h ? " · " + c.h : "") + (c.porConfirmar ? " · fecha por confirmar" : "");
  }
  /* PREPARACIÓN PREVIA (v450). Carlos: «un recordatorio de hacer cosas antes
     de la prueba y que aparezca junto a la medicación del día que corresponda
     … recoger heces hoy y orina mañana en ayunas». Cada cita lleva previos[]
     {t, f}; sin f, es el día antes de la cita. Salen con casilla en la
     tarjeta de medicación de ese día; la casilla vive en ent().tomas con
     clave «pre|cita|n», que no cuenta en el cumplimiento de la medicación. */
  function isoMenos(f, n) {
    var p = String(f).split("-");
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - n)).toISOString().slice(0, 10);
  }
  function previoFecha(c, p) {
    if (p.f && /^\d{4}-\d{2}-\d{2}$/.test(p.f)) return p.f;
    return /^\d{4}-\d{2}-\d{2}$/.test(String(c.f || "")) ? isoMenos(c.f, 1) : null;
  }
  function previosDe(iso) {
    var d = hmDatos(), out = [];
    ((d && d.citas) || []).forEach(function (c) {
      (c.previos || []).forEach(function (p, i) {
        if (p && p.t && previoFecha(c, p) === iso) out.push({ c: c, p: p, id: "pre|" + citaClave(c) + "|" + i });
      });
    });
    return out;
  }
  /* las citas con día de los próximos n días, sin contar el de hoy */
  function citasProximas(iso, n) {
    var d = hmDatos(), tope = U.sumarDias(iso, n);
    return ((d && d.citas) || []).filter(function (c) {
      return /^\d{4}-\d{2}-\d{2}$/.test(String(c.f || "")) && c.f > iso && c.f <= tope;
    }).sort(function (a, b) { return citaOrden(a) < citaOrden(b) ? -1 : 1; });
  }
  function citasDelDia(iso) {
    var d = hmDatos();
    return ((d && d.citas) || []).filter(function (c) { return c.f === iso; })
      .sort(function (a, b) { return (a.h || "99") < (b.h || "99") ? -1 : 1; });
  }

  function citaHtml(c, pasada) {
    return '<div class="hm-pat' + (pasada ? " cit-pasada" : "") + '"><h3>' + U.esc(c.que || "Cita") + "</h3>" +
      '<p class="nota-peque">' + U.esc(citaCuando(c) + (c.donde ? " · " + c.donde : "")) + "</p>" +
      ((c.previos || []).length ? '<p class="nota-peque"><b>Antes:</b> ' + U.esc(c.previos.map(function (p) {
        var fp = previoFecha(c, p); return p.t + (fp ? " (" + U.etiquetaFecha(fp) + ")" : "");
      }).join(" · ")) + "</p>" : "") +
      ((c.pendiente || []).length ? '<ul class="hm-lista">' + c.pendiente.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul>" : "") +
      (pasada ? "" : '<button type="button" class="btn mini" data-cita-resumen="' + U.esc(citaClave(c)) + '">Resumen para llevar</button>') +
      "</div>";
  }

  function citaFormulario(c) {
    var d = hmDatos() || {};
    c = c || {};
    var f = String(c.f || ""), soloMes = /^\d{4}-\d{2}$/.test(f), conDia = /^\d{4}-\d{2}-\d{2}$/.test(f);
    var h = '<div class="med-ed-form">' +
      '<label class="med-ed-campo"><span>Qué cita es</span><input type="text" data-cit-campo="que" value="' + U.esc(c.que || "") + '" placeholder="Ej.: Otorrino · revisión del hidrops"></label>' +
      '<label class="med-ed-campo"><span>Dónde</span><input type="text" data-cit-campo="donde" value="' + U.esc(c.donde || "") + '" placeholder="Ej.: Hospital La Paz, consulta 12"></label>' +
      '<label class="med-ed-check"><input type="checkbox" data-cit-campo="soloMes"' + (soloMes ? " checked" : "") + "> Solo sé el mes</label>" +
      '<div class="med-ed-fila">' +
        '<label class="med-ed-campo" data-cit-dia="1"' + (soloMes ? " hidden" : "") + '><span>Día</span><input type="date" data-cit-campo="dia" value="' + (conDia ? f : "") + '"></label>' +
        '<label class="med-ed-campo" data-cit-mes="1"' + (soloMes ? "" : " hidden") + '><span>Mes</span><input type="month" data-cit-campo="mes" value="' + (soloMes ? f : "") + '" placeholder="AAAA-MM"></label>' +
        '<label class="med-ed-campo"><span>Hora (si la sabes)</span><input type="time" data-cit-campo="h" value="' + U.esc(c.h || "") + '"></label>' +
      "</div>" +
      (f && !soloMes && !conDia ? "<small>Ahora pone «" + U.esc(f) + "». Déjalo vacío para conservarlo.</small>" : "") +
      '<label class="med-ed-check"><input type="checkbox" data-cit-campo="porConfirmar"' + (c.porConfirmar ? " checked" : "") + "> Fecha sin confirmar</label>" +
      '<label class="med-ed-campo"><span>Para qué</span><select data-cit-campo="para"><option value="">—</option>' +
        (d.patologias || []).map(function (p) {
          return '<option value="' + U.esc(p.id) + '"' + (c.para === p.id ? " selected" : "") + ">" + U.esc(p.nombre) + "</option>";
        }).join("") + "</select></label>" +
      (function () {
        var pv = (c.previos || []).slice(), n = Math.max(3, pv.length + 1), i, out = "";
        for (i = 0; i < n; i++) {
          var p = pv[i] || {};
          out += '<div class="cit-previo"><input type="text" data-cit-previo-t="' + i + '" value="' + U.esc(p.t || "") +
            '" placeholder="' + (i === 0 ? "Ej.: recoger muestra de heces" : i === 1 ? "Ej.: orina de primera hora, en ayunas" : "Otra tarea") + '">' +
            '<input type="date" data-cit-previo-f="' + i + '" value="' + U.esc(p.f || "") + '" aria-label="Qué día"></div>';
        }
        return '<div class="med-ed-campo"><span>Preparación previa</span>' + out +
          "<small>Cada tarea sale ese día junto a la medicación, con su casilla. Sin fecha: el día antes de la cita.</small></div>";
      })() +
      '<label class="med-ed-campo"><span>Pendiente, qué llevar o preguntar</span><textarea data-cit-campo="pendiente" rows="3" placeholder="Una cosa por línea">' +
        U.esc((c.pendiente || []).join("\n")) + "</textarea></label>" +
      '<div class="med-ed-botones"><button type="button" class="btn principal" data-cit-guardar="1">Guardar</button>' +
      '<button type="button" class="btn" data-cit-cancelar="1">Cancelar</button></div>';
    if (citEd.clave) {
      h += citEd.borrando
        ? '<div class="med-ed-borrar"><b>¿Borrar esta cita?</b> Úsalo si se anula o la apuntaste por error. ' +
          'Las que ya pasaron no hace falta borrarlas: se quedan como historia.<div class="med-ed-botones">' +
          '<button type="button" class="btn peligro" data-cit-borrar-ok="1">Sí, borrarla</button>' +
          '<button type="button" class="btn" data-cit-borrar-no="1">No</button></div></div>'
        : '<p class="nota-peque"><a role="button" tabindex="0" data-cit-borrar="1">Se ha anulado o la apunté mal: borrarla</a></p>';
    }
    return h + "</div>";
  }

  function citaLista() {
    var d = hmDatos() || {}, hoy = U.hoyISO();
    var todas = citasOrdenadas(d);
    var prox = todas.filter(function (c) { return !citaPasada(c, hoy); });
    var pas = todas.filter(function (c) { return citaPasada(c, hoy); }).reverse();
    function item(c, pasada) {
      return '<div class="med-ed-item' + (pasada ? " cit-pasada" : "") + '"><div><b>' + U.esc(c.que || "Cita") + "</b><small>" +
        U.esc(citaCuando(c) + (c.donde ? " · " + c.donde : "")) + "</small></div>" +
        '<div class="med-ed-acc"><button type="button" class="btn" data-cit-editar="' + U.esc(citaClave(c)) + '">Editar</button></div></div>';
    }
    var h = prox.length ? prox.map(function (c) { return item(c, false); }).join("") : '<p class="nota-peque">No tienes ninguna cita por delante.</p>';
    h += '<button type="button" class="btn principal med-ed-nuevo" data-cit-nueva="1">+ Añadir una cita</button>';
    if (pas.length) {
      h += '<a role="button" tabindex="0" class="cit-ver-pasadas" data-cit-pasadas="1">' +
        (citEd.pasadas ? "Ocultar las pasadas" : "Ver las pasadas (" + pas.length + ")") + "</a>";
      if (citEd.pasadas) h += pas.map(function (c) { return item(c, true); }).join("");
    }
    return h;
  }

  function abrirEditorCitas() {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    medEstilos();
    var d = hmDatos();
    var c = (citEd.vista === "form" && citEd.clave && d) ? (d.citas || []).filter(function (x) { return citaClave(x) === citEd.clave; })[0] : null;
    var titulo = citEd.vista === "form" ? (c ? "Cambiar la cita" : "Añadir una cita") : "Tus citas";
    caja.innerHTML = "<header><h2>" + U.esc(titulo) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      (!d ? '<p class="nota-peque">El historial médico todavía no se ha cargado. Ciérralo y vuelve a abrirlo en unos segundos.</p>'
          : citEd.vista === "form" ? citaFormulario(c) : citaLista()) +
      (citEd.estado ? '<p class="med-ed-estado ' + (citEd.estado.charAt(0) === "!" ? "mal" : "bien") + '">' +
        U.esc(citEd.estado.replace(/^!/, "")) + "</p>" : "");
    modal.classList.add("abierta");
  }

  function citaLeer() {
    var caja = document.getElementById("modal-caja"), v = {};
    caja.querySelectorAll("[data-cit-campo]").forEach(function (el) {
      v[el.getAttribute("data-cit-campo")] = el.type === "checkbox" ? el.checked : String(el.value || "").trim();
    });
    v.pendiente = String(v.pendiente || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    v.previos = [];
    caja.querySelectorAll("[data-cit-previo-t]").forEach(function (el) {
      var i = el.getAttribute("data-cit-previo-t"), fe = caja.querySelector('[data-cit-previo-f="' + i + '"]');
      var t = String(el.value || "").trim(), f = fe ? String(fe.value || "").trim() : "";
      if (t) v.previos.push(f ? { t: t, f: f } : { t: t });
    });
    return v;
  }

  function citaTrasGuardar(texto) {
    return function (ok, error) {
      citEd.estado = ok ? texto : "!No se ha guardado: " + error + ". Tus citas siguen como estaban.";
      if (ok) { citEd.vista = "lista"; citEd.clave = null; citEd.borrando = null; }
      abrirEditorCitas();
      if (ok) pintarConservando();
    };
  }

  /* lo que se pulsa dentro de la ventana de citas; devuelve true si era suyo */
  function citClick(e) {
    var sm = e.target.closest && e.target.closest('[data-cit-campo="soloMes"]');
    if (sm) {
      var dia = document.querySelector("[data-cit-dia]"), mes = document.querySelector("[data-cit-mes]");
      if (dia) dia.hidden = sm.checked;
      if (mes) mes.hidden = !sm.checked;
      return true;
    }
    var el = e.target.closest ? e.target.closest("[data-cit-nueva],[data-cit-editar],[data-cit-cancelar],[data-cit-guardar],[data-cit-borrar],[data-cit-borrar-ok],[data-cit-borrar-no],[data-cit-pasadas]") : null;
    if (!el) return false;
    e.preventDefault();
    citEd.estado = "";
    if (el.hasAttribute("data-cit-nueva")) { citEd.vista = "form"; citEd.clave = null; citEd.borrando = null; abrirEditorCitas(); return true; }
    if (el.hasAttribute("data-cit-editar")) { citEd.vista = "form"; citEd.clave = el.getAttribute("data-cit-editar"); citEd.borrando = null; abrirEditorCitas(); return true; }
    if (el.hasAttribute("data-cit-pasadas")) { citEd.pasadas = !citEd.pasadas; abrirEditorCitas(); return true; }
    if (el.hasAttribute("data-cit-cancelar")) { citEd.vista = "lista"; citEd.clave = null; citEd.borrando = null; abrirEditorCitas(); return true; }
    if (el.hasAttribute("data-cit-borrar")) { citEd.borrando = true; abrirEditorCitas(); return true; }
    if (el.hasAttribute("data-cit-borrar-no")) { citEd.borrando = null; abrirEditorCitas(); return true; }
    var clave = citEd.clave;
    if (el.hasAttribute("data-cit-borrar-ok")) {
      el.disabled = true; el.textContent = "Borrando…";
      hmGuardarCambio(function (doc) {
        var n = (doc.citas || []).length;
        doc.citas = (doc.citas || []).filter(function (x) { return citaClave(x) !== clave; });
        if (doc.citas.length === n) return "esa cita ya no está en el historial";
      }, "Cita: borra " + clave, citaTrasGuardar("Cita borrada."));
      return true;
    }
    if (el.hasAttribute("data-cit-guardar")) {
      var v = citaLeer();
      var f = v.soloMes ? v.mes : v.dia;
      if (!v.que) { citEd.estado = "!Falta qué cita es."; abrirEditorCitas(); return true; }
      var orig = (clave && hmDatos()) ? (hmDatos().citas || []).filter(function (x) { return citaClave(x) === clave; })[0] : null;
      if (!f && orig && orig.f && !/^\d{4}-\d{2}(-\d{2})?$/.test(String(orig.f))) f = String(orig.f);   // fecha rara antigua: se conserva
      if (!f) { citEd.estado = "!Falta la fecha (o marca «Solo sé el mes» y pon el mes)."; abrirEditorCitas(); return true; }
      if (v.soloMes && !/^\d{4}-\d{2}$/.test(f) && !orig) { citEd.estado = "!El mes va como AAAA-MM, por ejemplo 2026-11."; abrirEditorCitas(); return true; }
      var sinDia = v.previos.filter(function (p) { return !p.f; }).length && !/^\d{4}-\d{2}-\d{2}$/.test(f);
      if (sinDia) { citEd.estado = "!La cita solo tiene mes: pon el día de cada tarea previa."; abrirEditorCitas(); return true; }
      var tarde = v.previos.filter(function (p) { return p.f && /^\d{4}-\d{2}-\d{2}$/.test(f) && p.f > f; })[0];
      if (tarde) { citEd.estado = "!«" + tarde.t + "» cae después de la cita."; abrirEditorCitas(); return true; }
      el.disabled = true; el.textContent = "Guardando…";
      hmGuardarCambio(function (doc) {
        if (!doc.citas) doc.citas = [];
        var c = clave ? doc.citas.filter(function (x) { return citaClave(x) === clave; })[0] : null;
        if (clave && !c) return "esa cita ya no está en el historial";
        if (!c) { c = { alta: { fecha: U.hoyISO(), desde: "app" } }; doc.citas.push(c); }
        if (!c.id) c.id = medIdNuevo("cita " + v.que);
        c.f = f; c.que = v.que;
        if (v.soloMes) delete c.h; else if (v.h) c.h = v.h; else delete c.h;
        if (v.donde) c.donde = v.donde; else delete c.donde;
        if (v.para) c.para = v.para; else delete c.para;
        if (v.porConfirmar) c.porConfirmar = true; else delete c.porConfirmar;
        c.pendiente = v.pendiente;
        if (v.previos.length) c.previos = v.previos; else delete c.previos;
        if (clave) c.editado = U.hoyISO();
        doc.citas.sort(function (a, b) { var x = citaOrden(a), y = citaOrden(b); return x < y ? -1 : x > y ? 1 : 0; });
      }, "Cita: " + (clave ? "cambia " : "añade ") + v.que, citaTrasGuardar(clave ? "Cita guardada." : "Cita añadida."));
      return true;
    }
    return false;
  }

  function htmlHistorial() {
    var volver = '<button type="button" class="ent-atras" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>";
    var d = hmDatos(), hoy = U.hoyISO();
    if (!d) {
      return volver + '<div class="tarjeta"><h2>Historial médico</h2><p class="nota-peque">' +
        (Historial.estado === "cargando" || Historial.estado === "nada" ? "Cargando del repositorio privado…"
          : "Todavía no está <b>datos/historial-medico.json</b> en el repositorio privado. Sube solo con la siguiente recogida del portátil.") +
        "</p></div>";
    }
    var h = volver, trs = d.tratamientos || [];
    var act = trs.filter(function (t) { return hmVigente(t, hoy) || (t.desde && t.desde > hoy); });
    var fin = trs.filter(function (t) { return t.hasta && t.hasta < hoy; });

    /* avisos primero: es lo que hay que ver sin buscar */
    if ((d.avisos || []).length) {
      h += '<div class="tarjeta"><div class="hm-avisos"><b>Consultar sin esperar si…</b><ul class="hm-lista">' +
        d.avisos.map(function (a) { return "<li>" + U.esc(a) + "</li>"; }).join("") + "</ul></div></div>";
    }

    var c = hmCumplimiento();
    h += '<div class="tarjeta"><h2>Tratamientos en curso</h2>' +
      '<button type="button" class="btn" data-med-abrir="1" style="margin-bottom:8px">Añadir, cambiar o dejar un medicamento</button>';
    if (c.tot) h += '<p class="nota-peque">Tomas marcadas en los últimos 7 días: <b>' + c.hech + " de " + c.tot + "</b>.</p>";
    h += '<table class="hm-tabla"><tr><th>Qué</th><th>Cuándo</th><th>Hasta</th></tr>';
    act.forEach(function (t) {
      h += "<tr><td><b>" + U.esc(t.nombre) + "</b><br><small>" + U.esc(t.dosis || "") +
        (t.conComida && !/comida/i.test(t.notas || "") ? " · con comida" : "") + (t.notas ? " · " + U.esc(t.notas) : "") +
        (t.pauta ? "<br>Pauta: " + U.esc(t.pauta) : "") + "</small></td>" +
        '<td class="hm-num">' + U.esc((t.tomas && t.tomas.length) ? t.tomas.join(" y ") : "a diario") + "</td>" +
        "<td>" + (t.cronico || !t.hasta ? "crónico" : U.esc(U.etiquetaFecha(t.hasta)) + "<br>" + hmQuedan(t, hoy)) + "</td></tr>";
    });
    h += "</table></div>";

    h += '<div class="tarjeta"><h2>Patologías</h2>';
    (d.patologias || []).forEach(function (p) {
      h += '<div class="hm-pat"><h3>' + U.esc(p.nombre) +
        (p.estado ? '<span class="hm-est ' + U.esc(p.estado) + '">' + U.esc(p.estado) + "</span>" : "") + "</h3>" +
        (p.resumen ? '<p class="nota-peque">' + U.esc(p.resumen) + "</p>" : "") +
        ((p.detalle || []).length ? '<ul class="hm-lista">' + p.detalle.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul>" : "");
      /* sus documentos: PDF del repositorio privado (documentos/), con el mismo
         botón que los folios de Casos, que se abre en cualquier pantalla (v274) */
      if ((p.documentos || []).length) {
        h += '<div class="hm-docs">' + p.documentos.map(function (x) {
          return '<span class="hm-doc"><button type="button" class="caso-abrir" data-caso-pdf="' + U.esc(x.fichero) + '">' +
            U.esc(x.t || "Abrir documento") + "</button>" + botonEnviar(x.fichero, x.t) + "</span>";
        }).join("") + "</div>";
      }
      var suyos = trs.filter(function (t) { return t.para === p.id && hmVigente(t, hoy); });
      if (suyos.length) h += '<p class="nota-peque">Tratamiento: ' + U.esc(suyos.map(function (t) { return t.nombre; }).join(" · ")) + "</p>";
      var antes = trs.filter(function (t) { return t.para === p.id && t.hasta && t.hasta < hoy; });
      if (antes.length) h += '<p class="nota-peque">Antes: ' + U.esc(antes.map(function (t) { return t.nombre + " (" + hmMes(t.hasta) + ")"; }).join(" · ")) + "</p>";
      h += "</div>";
    });
    h += "</div>";

    if ((d.recomendaciones || []).length || d.sal) {
      h += '<div class="tarjeta"><h2>Recomendaciones</h2><ul class="hm-lista">' +
        (d.recomendaciones || []).map(function (r) { return "<li>" + U.esc(r.t) + "</li>"; }).join("") + "</ul>";
      if (d.sal) {
        var s = d.sal, tope = (A.estado.config && A.estado.config.limiteSal) || 4;
        h += '<h3 class="ent-subt">Sal</h3><p class="nota-peque">Máximo diario de la pauta: <b>' +
          String(s.maxDia_g).replace(".", ",") + " g de sal</b> (" + s.sodio_mg + " mg de sodio). " + U.esc(s.referencia || "") +
          "<br>" + U.esc(s.conversion || "") + " · Etiquetas por 100 g: " + U.esc(s.semaforo100g || "") +
          "<br>Tope que usa ahora el menú: <b>" + String(tope).replace(".", ",") + " g</b> (se cambia en Ajustes).</p>";
        if ((s.reparto || []).length) {
          h += '<table class="hm-tabla">' + s.reparto.map(function (r) {
            return "<tr><td>" + U.esc(r[0]) + '</td><td class="hm-num">' + String(r[1].toFixed(2)).replace(".", ",") + " g</td></tr>";
          }).join("") + "</table>";
        }
      }
      h += "</div>";
    }

    if ((d.pruebas || []).length) {
      h += '<div class="tarjeta"><h2>Pruebas</h2><table class="hm-tabla"><tr><th>Fecha</th><th>Prueba</th><th>Resultado</th></tr>';
      d.pruebas.slice().sort(function (a, b) { return a.f < b.f ? 1 : -1; }).forEach(function (p) {
        h += "<tr><td>" + U.esc(hmDia(p.f)) + (p.h ? "<br><small>" + U.esc(p.h) + "</small>" : "") + "</td>" +
          "<td>" + U.esc(p.tipo) + (p.oido ? " · " + U.esc(p.oido) : "") + "</td>" +
          "<td>" + (p.ptp_db != null ? '<span class="hm-num">' + p.ptp_db + " dB</span> " : "") +
          (p.nota ? "<small>" + U.esc(p.nota) + "</small>" : "") +
          /* el informe original, si la prueba lo trae (v448): mismo botón que los
             documentos de cada patología, baja documentos/<fichero> del repo privado */
          (p.documento ? '<div class="hm-docs"><button type="button" class="caso-abrir" data-caso-pdf="' +
            U.esc(p.documento) + '">Ver informe</button>' + botonEnviar(p.documento, p.tipo) + "</div>" : "") + "</td></tr>";
      });
      h += "</table></div>";
    }

    /* INFORMES Y ANALÍTICAS (v451). Carlos: «clasificar por dolencia» y asociar
       cada analítica con su informe. datos: informes[] {f, tipo, esp, para,
       t, quien, resumen, documento, analitica}. Una analítica que ya va con
       su consulta no sale suelta. */
    if ((d.informes || []).length) {
      var infUsadas = {}, infFecha = {}, infPor = {}, infOrden = [], infNom = {};
      d.informes.forEach(function (x) { infFecha[x.documento] = x.f; if (x.analitica) infUsadas[x.analitica] = 1; });
      (d.patologias || []).forEach(function (p) { infNom[p.id] = p.nombre; });
      d.informes.forEach(function (x) {
        if (x.tipo === "analitica" && infUsadas[x.documento]) return;
        var k = x.para || "otros";
        if (!infPor[k]) { infPor[k] = []; infOrden.push(k); }
        infPor[k].push(x);
      });
      var infDia = function (f) { f = String(f || ""); return /^\d{4}-\d{2}-\d{2}$/.test(f) ? U.etiquetaFecha(f) + " " + f.slice(0, 4) : hmMes(f); };
      h += '<div class="tarjeta"><h2>Informes y analíticas</h2>';
      infOrden.forEach(function (k, i) {
        var l = infPor[k].slice().sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; });
        h += '<details class="inf-grupo"' + (i === 0 ? " open" : "") + "><summary>" + U.esc(infNom[k] || "Otros") +
          '<span class="inf-n">' + l.length + "</span></summary>";
        l.forEach(function (x) {
          var fa = x.analitica ? (infFecha[x.analitica] || (String(x.analitica).match(/(\d{4}-\d{2}-\d{2})/) || [])[1]) : null;
          h += '<div class="inf-item"><div class="inf-cab"><b>' + U.esc(infDia(x.f)) + "</b> · " + U.esc(x.t) +
            (x.quien ? ' <span class="inf-quien">' + U.esc(x.quien) + "</span>" : "") + "</div>" +
            (x.resumen ? '<p class="nota-peque">' + U.esc(x.resumen) + "</p>" : "") +
            '<div class="hm-docs"><span class="hm-doc"><button type="button" class="caso-abrir" data-caso-pdf="' + U.esc(x.documento) + '">Ver informe</button>' +
            botonEnviar(x.documento, x.t + " (" + infDia(x.f) + ")") + "</span>" +
            (x.analitica ? '<span class="hm-doc"><button type="button" class="caso-abrir inf-anal" data-caso-pdf="' + U.esc(x.analitica) + '">' +
              (/^serolog/.test(x.analitica) ? "Serologías" : "Analítica") + (fa ? " del " + U.esc(hmDia(fa)) : "") + "</button>" +
              botonEnviar(x.analitica, "Analítica" + (fa ? " (" + infDia(fa) + ")" : "")) + "</span>" : "") +
            "</div></div>";
        });
        h += "</details>";
      });
      h += "</div>";
    }

    /* citas: las de delante, y el editor (v449) */
    var citTodas = citasOrdenadas(d), citProx = citTodas.filter(function (ci) { return !citaPasada(ci, hoy); });
    var citPas = citTodas.length - citProx.length;
    h += '<div class="tarjeta"><h2>Próximas citas</h2>' +
      '<button type="button" class="btn" data-cit-abrir="1" style="margin-bottom:8px">Añadir o cambiar una cita</button>' +
      (citProx.length ? citProx.map(function (ci) { return citaHtml(ci, false); }).join("") : '<p class="nota-peque">No tienes ninguna cita por delante.</p>') +
      (citPas ? '<p class="nota-peque">' + citPas + (citPas === 1 ? " cita pasada guardada" : " citas pasadas guardadas") + " (se ven en «Añadir o cambiar una cita»).</p>" : "") +
      "</div>";

    if ((d.antecedentes || []).length) {
      h += '<div class="tarjeta"><h2>Antecedentes</h2><ul class="hm-lista">' +
        d.antecedentes.map(function (x) { return "<li>" + U.esc(x) + "</li>"; }).join("") + "</ul></div>";
    }

    if (fin.length) {
      h += '<div class="tarjeta"><h2>Tratamientos terminados</h2><ul class="hm-lista">' +
        fin.map(function (t) { return "<li><b>" + U.esc(t.nombre) + "</b> · " + U.esc(t.dosis || "") + " · " + (t.desde ? U.esc(hmMes(t.desde)) + " – " : "hasta ") + U.esc(hmMes(t.hasta)) +
          (t.notas ? "<br><small>" + U.esc(t.notas) + "</small>" : "") + "</li>"; }).join("") +
        "</ul></div>";
    }

    h += '<p class="nota-peque" style="text-align:center">Actualizado el ' + U.esc(U.etiquetaFecha(d.actualizado || hoy)) +
      ". La medicación y las citas las puedes cambiar aquí; para lo demás, cuéntaselo a Claude y aparece aquí solo.</p>";
    return h + '<button type="button" class="ent-atras abajo" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>";
  }

  /* ==================== CÓMO VOY (3-dic-2026) ====================
     La pantalla de entrada de Entrenamiento. La dibuja ComoVoyKHB
     (js/como-voy-khb.js); aquí sólo se le preparan los datos, y con las MISMAS
     funciones que usa El Plan (semanaDe, ssDe, cargasDia, estadoSemaforo,
     valorDia) para que los números de las dos pantallas coincidan.
     Va entera dentro de un try: si algo falla, la portada sale como antes. */
  var cvPedido = false, cvTab = "semana";
  /* En qué pestaña de Cómo voy vive ahora cada bloque de antes. Quien pida
     uno de estos bloques (un enlace de El Plan, una tarjeta) va a su pestaña. */
  var EN_PESTANA = { rampa: "plan", material: "plan", evolucion: "fisico", avances: "graficas",
                     actividad: "historico", casos: "salud", historial: "salud" };
  function cvRepinta() { setTimeout(function () { if (bloque === "portada") pintar(true); }, 0); }
  /* al abrir Histórico o Gráficas se piden sus ficheros, una vez cada uno */
  function prepararTabCv() {
    if (cvTab === "historico") { ActHistorico.cargar(cvRepinta); prepararArchivo(); }
    if (cvTab === "plan") { Revisiones.cargar(cvRepinta); }
    if (cvTab === "salud") { Casos.cargar(cvRepinta); if (!hmDatos()) Historial.cargar(cvRepinta); }
    if (cvTab === "graficas") { Revisiones.cargar(cvRepinta); ActHistorico.cargar(cvRepinta); Curva.cargar(cvRepinta); }
  }
  function prepararComoVoy() {
    if (cvPedido) return;
    cvPedido = true;
    /* el aviso llega a veces en el acto (de la caché): se repinta después,
       nunca desde dentro del propio pintado */
    Rodillo.cargar(function () {
      setTimeout(function () { if (bloque === "portada") pintar(true); }, 0);
    });
  }
  function datosComoVoy() {
    var hoy = U.hoyISO(), sem = semanaDe(hoy), dias = [];
    if (sem) {
      for (var f = sem.desde; f <= sem.hasta; f = U.sumarDias(f, 1)) {
        var ss = ssDe(f), c = (f <= hoy) ? cargasDia(f, ss) : null, emp = c ? c.emp : null;
        dias.push({ f: f, hecho: c ? c.hecho : 0,
          ses: ss.map(function (s, i) {
            return { t: s.t, min: s.min || null, fam: s.fam || familia(s.t),
                     carga: Math.round(costeSesion(s) || 0), sinReloj: !!sinReloj(s),
                     hecha: !!(emp && emp.porSesion[i] !== undefined) };
          }) });
      }
    }
    var S = estadoSemaforo(hoy);
    return {
      hoy: hoy, inicio: (P.rampa && P.rampa[0]) ? P.rampa[0].desde : null,
      sem: sem ? { n: sem.n, de: (P.rampa || []).length || null, desde: sem.desde, hasta: sem.hasta, carga: sem.carga,
                   descarga: tallaDe(sem) === "B" || /DESCARGA/i.test(sem.nota || "") } : null,
      semaforo: S ? { id: S.id, nombre: S.nombre, dice: S.dice } : null,
      balance: S && S.razones && S.razones.balance != null ? S.razones.balance : balanceDia(hoy),
      tab: cvTab, todas: cvTab === "historico" ? actividadesJuntas() : null,
      simulador: "simulador",
      valor: valorDia, peso: ultimoPeso(hoy), dias: dias,
      sesiones: (Rodillo.datos && Rodillo.datos.sesiones) || [],
      eftp: (Rodillo.datos && Rodillo.datos.eftp) || null
    };
  }
  function htmlComoVoy() {
    if (!window.ComoVoyKHB) return "";
    try {
      prepararComoVoy();
      var h = ComoVoyKHB.html(datosComoVoy());
      /* debajo de Histórico, el archivo entero (lo de Actividad); debajo de
         Gráficas, las de la bici (lo de Mis Avances) */
      if (cvTab === "historico") {
        h += '<h3 class="cv-mas">El archivo, actividad a actividad</h3><div class="tarjeta"><div id="ent-archivo"></div></div>';
      }
      /* SALUD (3-dic-2026, Carlos: «añadiría Salud para poner informes médicos,
         casos y pruebas médicas»): el historial médico y los casos, tal cual,
         sin sus botones de volver. Sus botones de dentro siguen funcionando
         porque se atienden por atributo, no por pantalla. */
      var sinVolver = function (x) { return String(x).replace(/<button type="button" class="ent-atras[^"]*" data-volver="1">[\s\S]*?<\/button>/g, ""); };
      /* PLAN ENTRENAMIENTO (3-dic-2026, Carlos: «una pestaña de Entrenamiento que
         tenga la rampa de Entrenamiento, las series que hacemos, las
         revisiones… y cómo se cumple todo»). En ese orden: la rampa (lo de
         Rampa de Entreno), las series y esfuerzos a tope, las revisiones de
         cada semana, y el cumplimiento (carga hecha contra la prevista y
         objetivos de cada sesión). Las tres últimas son tarjetas de Mis Avances. */
      /* MATERIAL Y MOVIMIENTOS, ABAJO DEL TODO (3-dic-2026, Carlos: «lo podemos
         dejar en plan de entrenamiento abajo»). Su portada (Rutinas ·
         Movimientos · Material) va al final de la pestaña. Al entrar en una de
         las tres, la pestaña enseña SOLO esa pantalla, con su flecha de
         volver: si no, quedaría al fondo de una página larguísima. */
      if (cvTab === "plan" && matVista) {
        h += sinVolver(htmlMaterial());
      } else if (cvTab === "plan") {
        h += sinVolver(htmlRampa());
        if (window.AvancesKHB && Rodillo.datos) {
          h += '<h3 class="cv-mas">Las series y los días a tope</h3><div class="tarjeta">' + cuerpoAvances(["fuerte"]) + "</div>" +
               '<h3 class="cv-mas">Las revisiones de cada semana</h3><div class="tarjeta">' + cuerpoAvances(["rev"]) + "</div>" +
               '<h3 class="cv-mas">Cómo se va cumpliendo</h3><div class="tarjeta">' + cuerpoAvances(["carga", "obj"]) + "</div>";
        }
        h += '<div style="margin-top:18px">' + sinVolver(htmlMaterial()) + "</div>";
      }
      /* ESTADO FÍSICO (3-dic-2026, Carlos: «Evolución puede ponerse una pestaña
         antes de histórico como Estado Físico»): la pantalla de Evolución
         entera (peso y cintura, VFC, pulso en reposo, sueño, vatios por kilo). */
      if (cvTab === "fisico") h += sinVolver(htmlEvolucion());
      if (cvTab === "salud") {
        h += sinVolver(htmlHistorial()) + sinVolver(htmlCasos());
      }
      if (cvTab === "graficas" && window.AvancesKHB && Rodillo.datos) {
        h += '<h3 class="cv-mas">La bici, sesión a sesión</h3><div class="tarjeta">' + cuerpoAvances(["cab", "aviso", "fant", "deriva", "ef", "pulso", "cad", "ftp"]) + "</div>";
      }
      return h;
    } catch (e) {
      if (window.console) console.warn("Cómo voy:", e);
      return "";
    }
  }

  function htmlPortada() {
    var hoy = U.hoyISO(), sem = semanaDe(hoy), resumen;
    if (sem) {
      var talla = tallaDe(sem), ses = sesionesDe(hoy, sem, talla);
      resumen = ses.length
        ? "Hoy toca: " + ses.map(function (s) { return s.t + (s.min ? " " + s.min + "'" : ""); }).join(" · ")
        : P.textos.sinSesion;
      resumen = "Semana " + sem.n + " · " + resumen;
    } else {
      resumen = P.textos.fueraDePlan;
    }

    /* 3-dic-2026: arriba Cómo voy; El Plan ya no está entre los bloques porque
       es Inicio. Si Cómo voy no se pudiera dibujar, queda la tarjeta de antes. */
    var cv = htmlComoVoy();
    var h = cv + (cv ? "" : '<div class="tarjeta"><h2>Cómo voy</h2><p class="nota-peque">' + U.esc(resumen) + "</p></div>");
    var antesBloques = h;
    h += '<div class="ent-bloques">';

    BLOQUES.forEach(function (b) {
      if (b.id === "plan") return;
      /* lo que ya vive en una pestaña de Cómo voy no se repite aquí */
      if (EN_PESTANA[b.id]) return;
      if (cv && b.id === "simulador") return;         // va arriba, en la fila de pestañas
      if (b.soloPC && !enOrdenador()) return;
      h += '<button type="button" class="ent-bloque' + (b.listo ? "" : " pendiente") + '"' +
        (b.listo ? ' data-bloque="' + b.id + '"' : " disabled") + ">" +
        '<img src="' + b.img + '" alt="" onerror="this.style.display=\'none\'">' +
        '<span class="txt"><span class="n">' + U.esc(b.nombre) +
          (b.listo ? "" : '<span class="ent-pronto">en preparación</span>') + "</span>" +
        "<small>" + U.esc(b.pie) + "</small></span></button>";
    });

    /* si no queda ningún bloque suelto (en el móvil, sin el simulador), ni rejilla */
    if (h === antesBloques + '<div class="ent-bloques">') return antesBloques;
    return h + "</div>";
  }

  /* ======================= RAMPA DE ENTRENO =======================
     Una página donde mirar lo relevante del plan (Carlos, 23-sep-2026):
     dónde estás, a dónde va la rampa, cómo se espera que vaya la curva, por qué
     se eligió esta pendiente y qué hay que hacer en cada fecha.

     Todo se CALCULA de `datos/plan.js` y de salud.json. Nada está escrito a
     mano: si mañana cambia la rampa, esta página cambia sola. Era el problema
     de tener el porqué en comentarios dentro de los ficheros — ahí no lo ve
     nadie, y se queda viejo sin que se note. */

  var RAMPA_SEMANAS = 41;         // hasta julio de 2027, que es lo que se proyecta

  /* Lo que cuesta una sesión, con los ritmos MEDIDOS del plan. */
  function costeSesion(s) {
    /* EL BLOQUE LARGO TRAE SU PRECIO PUESTO. Se paga con la fórmula medida
       (horas + desnivel), no con un ritmo por familia: seis horas a pie por el
       llano y seis en bici por un puerto no cuestan lo mismo ni de lejos.
       (24-sep-2026.) */
    if (s.pts > 0) return s.pts;
    /* el bloque trae su familia puesta; el texto solo se mira cuando no la hay */
    var r = (P.ritmos || {})[s.fam || familia(s.t)];
    if (!r || !(s.min > 0)) return 0;
    return (s.min / 60) * (r.v || 0);
  }

  /* El calendario entero de la rampa: cada semana con su carga, su talla, lo que
     cuesta su plantilla y el factor por el que habría que escalar las sesiones. */
  /* OPCIÓN A (Carlos, 29-sep-2026). `cola` = true da lo que El Plan pide de
     verdad en cada hueco del calendario: si el pase hizo repetir, el peldaño
     se corre (y con él la descarga). Sin `cola`, la rampa tal como se
     escribió: es la vara de medir de la línea de lo previsto, y no se mueve. */
  function calendarioRampa(cola) {
    var out = [], f = P.rampa[0].desde;
    for (var i = 0; i < RAMPA_SEMANAS; i++) {
      var des = cola ? desfaseHasta(f) : 0;
      var ixC = cola ? idxHueco({ i: i, desde: f }) : i;
      var p = peldano(ixC);
      var dias = (i === 0) ? (diasEntre(P.rampa[0].desde, P.rampa[0].hasta) + 1) : 7;
      var hasta = U.sumarDias(f, dias - 1);
      /* lo que cuesta su plantilla esos días, para saber cuánto hay que escalar */
      var coste = 0, minutos = 0, dia;
      for (var d = 0; d < dias; d++) {
        dia = U.sumarDias(f, d);
        sesionesDe(dia, { n: p.n, desde: f, hasta: hasta }, p.talla).forEach(function (x) {
          coste += costeSesion(x);
          if (costeSesion(x) > 0) minutos += x.min || 0;
        });
      }
      var cargaH = cargaHueco(ixC, i);
      out.push({ n: p.n, desde: f, hasta: hasta, dias: dias, carga: cargaH,
                 talla: p.talla, nota: p.nota, coste: coste, minutos: minutos,
                 factor: coste > 0 ? cargaH / coste : 1,
                 /* 25-sep-2026: ANCLADO AL PRINCIPIO. La nota de las semanas de
                    crucero es «Crucero: tres semanas y la cuarta de descarga», y
                    sin el ^ TODAS salían marcadas como descarga. */
                 descarga: /^\s*descarga/i.test(p.nota || ""), des: des,
                 fija: cola && des < 0 && ixC === i,
                 repite: out.length > 0 && out[out.length - 1].n === p.n });
      f = U.sumarDias(hasta, 1);
    }
    return out;
  }

  /* La curva: CTL a 42 días y ATL a 7, igual que intervals. Se arranca del
     último dato REAL que haya, no de cero: si no, la proyección empieza en un
     sitio donde no estás. */
  function curvaPrevista(cal, calO) {
    calO = calO || cal;
    /* PREVISTO Y CONSEGUIDO (Carlos, 29-sep-2026: «¿se puede ir pintando el
       progreso conseguido frente al previsto?»). Tres cosas por día:
         · pc/pa — LO PREVISTO: la rampa tal cual, simulada desde la víspera de
           la semana 1 con la carga que pide el plan. No mira nada de lo hecho.
         · ctl/atl hasta hoy — LO CONSEGUIDO: lo que midió el reloj.
         · ctl/atl desde mañana — LA PROYECCIÓN: el plan, arrancando de donde
           estás de verdad.
       ANTES arrancaba con la forma de HOY y volvía a sumar desde el 18-sep lo
       ya hecho: lo contaba dos veces y toda la curva salía algo alta. */
    var hoy = U.hoyISO(), dias = (Salud.datos && Salud.datos.dias) || {};
    function real(iso) {
      var d = dias[iso];
      return (d && typeof d.ctl === "number" && typeof d.atl === "number") ? d : null;
    }
    var r0 = real(U.sumarDias(cal[0].desde, -1)), pc, pa;
    if (r0) { pc = r0.ctl; pa = r0.atl; }
    else {
      var uC = ultimoDato("ctl"), uA = ultimoDato("atl");
      pc = uC ? uC.v : 10; pa = uA ? uA.v : pc;
    }
    var qc = pc, qa = pa, ser = [];
    /* MODELO APROXIMADO DE REPARTO (25-sep-2026): la carga de la semana se
       reparte 14 % de lunes a viernes, 30 % el sábado y nada el domingo. Es la
       curva, no el plan. */
    var REPARTO = [0, 0.14, 0.14, 0.14, 0.14, 0.14, 0.30];   // getDay(): 0 domingo
    function diaSem(iso) { return new Date(iso + "T12:00:00").getDay(); }
    cal.forEach(function (sem, k) {
      var semO = calO[k] || sem;
      var suma = 0, d;
      for (d = 0; d < sem.dias; d++) suma += REPARTO[diaSem(U.sumarDias(sem.desde, d))];
      for (d = 0; d < sem.dias; d++) {
        var iso = U.sumarDias(sem.desde, d), rep = REPARTO[diaSem(iso)];
        /* cp: lo que pide El Plan ese día (la cola); cpo: lo que pedía la rampa original */
        var cp = suma > 0 ? sem.carga * rep / suma : sem.carga / sem.dias;
        var cpo = suma > 0 ? semO.carga * rep / suma : semO.carga / semO.dias;
        pc += (cpo - pc) / 42; pa += (cpo - pa) / 7;
        var x = { f: iso, sn: sem.n, sd: sem.desde, obj: sem.carga, desc: sem.descarga, rep: sem.repite,
                  cp: cp, cpo: cpo, pc: pc, pa: pa };
        var rd = iso <= hoy ? real(iso) : null;
        if (rd) {
          x.medido = true; qc = rd.ctl; qa = rd.atl;
          var c = cargaSemana(iso, iso); x.c = (c === null) ? 0 : c;
        } else {
          qc += (cp - qc) / 42; qa += (cp - qa) / 7; x.c = cp;
        }
        x.ctl = qc; x.atl = qa; x.fo = qc - qa;
        /* EL SEMAFORO DE ESE DIA, GUARDADO EN LA SERIE (Carlos, 8-nov-2026:
           «me gustaria guardar un historico de esas decisiones... y asi veo si
           entrene a pesar de que el semaforo lo recomendaba»).
           NO hace falta haberlo ido apuntando dia a dia: `estadoSemaforo` acepta
           cualquier fecha y sale de datos que ya estaban guardados. Y desde el
           5-nov los cortes son RELATIVOS a la mediana de 28 dias, asi que no
           caducan cuando suba la forma y el historico de atras sigue valiendo.
           Solo en los dias MEDIDOS: en los que vienen no hay noches dormidas que
           mirar, y un semaforo inventado para el futuro no dice nada. */
        if (x.medido) { try { x.sem = estadoSemaforo(iso) || null; } catch (e) { x.sem = null; } }
        ser.push(x);
      }
    });
    return ser;
  }

  /* El dibujo de la curva. Dos paneles: carga+CTL+ATL arriba, balance abajo con
     sus bandas, que es donde se ve si el plan te mete en sobreentrenamiento. */
  /* El recuadro al pasar el ratón o el dedo por la curva: la semana, su
     carga, la forma y la fatiga de ese día. */
  var curvaSer = null, curvaGeo = null;
  /* EL PORQUE DEL COLOR, EN EL GLOBO DE LA CURVA (Carlos, 8-nov-2026: «al poner
     el raton sobre ella diga porque salio naranja o rojo»). Las dos cifras son
     las que el propio plan nombra y las unicas que deciden: la distancia entre
     el balance de ese dia y tu normal de 28 dias, y las dos ultimas noches.
     Y detras, lo que hiciste, que es la pregunta de verdad. */
  function textoSemaforoCurva(x) {
    var s = x && x.sem;
    if (!s) return "";
    var col = s.id === "rojo" ? "#b3402f" : s.id === "ambar" ? "#c98a1b"
            : s.id === "azul" ? "#2f5c8a" : "#2f6b47";
    var r = s.razones || {}, det = [];
    if (r.desvio != null) det.push("balance " + (x.fo >= 0 ? "+" : "") + num(x.fo, 0) + ", " +
                                   (r.desvio >= 0 ? "+" : "") + num(r.desvio, 0) + " frente a tu normal");
    if (r.noches != null) det.push("dos noches " + num(r.noches, 1) + " h");
    var hizo = "";
    if (s.id === "rojo" || s.id === "ambar") {
      if (!x.c) hizo = "descansaste";
      else if (x.cp > 0 && x.c >= x.cp * 0.9) hizo = "<b>entrenaste igual</b>";
      else hizo = "lo bajaste";
    }
    return '<br><span style="display:inline-block;padding:0 7px;border-radius:999px;color:#fff;' +
      'font-size:11px;font-weight:700;background:' + col + '">' + U.esc(s.nombre) + "</span>" +
      (det.length ? ' <small style="color:#6b7a88">' + det.join(" \u00b7 ") + "</small>" : "") +
      (hizo ? ' <small style="color:#6b7a88">\u2014 ' + hizo + "</small>" : "");
  }
  function datoCurva(ev) {
    var svg = ev.target.closest ? ev.target.closest("svg[data-curva]") : null;
    if (!svg || !curvaSer || !curvaGeo) return false;
    var r = svg.getBoundingClientRect(), g = curvaGeo;
    var sx = (ev.clientX - r.left) / r.width * g.W;
    var i = Math.round((sx - g.x0) / g.ancho * (g.n - 1));
    i = Math.max(0, Math.min(g.n - 1, i));
    var x = curvaSer[i], cx = g.x0 + i * g.ancho / (g.n - 1);
    ["curva-cursor", "curva-cursor2", "curva-cursor3"].forEach(function (id) {
      var cur = document.getElementById(id);
      if (cur) { cur.setAttribute("x1", cx); cur.setAttribute("x2", cx); cur.style.display = ""; }
    });
    var caja = document.getElementById("curva-dato"), marco = document.getElementById("curva-marco");
    if (caja && marco) {
      var z = zonaBal(x.fo), dif = x.ctl - x.pc;
      caja.innerHTML = "<b>" + fechaCorta(x.f) + "</b> · semana " + x.sn + (x.desc ? " (descarga)" : "") +
        (x.medido ? " · <i>medido</i>" : " · <i>previsto</i>") + "<br>" +
        '<span style="color:#2f95cc">Forma</span> <b>' + num(x.ctl, 1) + "</b>" +
        ' <small style="color:#6b7a88">(prevista ' + num(x.pc, 1) + ", " + (dif >= 0 ? "+" : "") + num(dif, 1) + ")</small><br>" +
        '<span style="color:#5b3fa8">Fatiga</span> <b>' + num(x.atl, 0) + "</b> · Balance <b>" +
        (x.fo >= 0 ? "+" : "") + num(x.fo, 0) + '</b> <span style="display:inline-block;padding:0 7px;border-radius:999px;' +
        'color:#fff;font-size:11px;font-weight:700;background:' + z.h + '">' + z.n + "</span><br>" +
        "Carga del día <b>" + num(x.c, 0) + "</b>" +
        (x.medido ? ' <small style="color:#6b7a88">(prevista ' + num(x.cp, 0) + ")</small>" : "") +
        textoSemaforoCurva(x);
      caja.style.display = "";
      var mr = marco.getBoundingClientRect();
      var px = (cx / g.W) * mr.width, w = caja.offsetWidth;
      caja.style.left = Math.max(0, Math.min(mr.width - w, px + (px > mr.width / 2 ? -w - 10 : 10))) + "px";
    }
    return true;
  }
  function quitarDatoCurva() {
    ["curva-cursor", "curva-cursor2", "curva-cursor3", "curva-dato"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.style.display = "none";
    });
  }

  /* ==================== EL BALANCE, AL ESTILO INTERVALS (29-sep-2026) ====================
     Carlos: «bajo la actual de forma y fatiga pon una similar a la que publica
     intervals». Balance = forma − fatiga. La línea cambia de color según la
     zona y las franjas van muy suaves; la gris, sin tinte. Límites en PUNTOS,
     los clásicos (+25, +5, −10, −30). Intervals también puede enseñarlo en % de
     la forma: si algún día se cambia, es aquí. Va pegada debajo, con el mismo
     tramo de fechas, y al pasar el dedo marca el mismo día y dice la zona. */
  var ZONAS_BAL = [
    { id: "tran", n: "Transición",  de: 25,   a: 999, h: "#e2a500", f: "#fdf3dc" },
    { id: "fres", n: "Fresco",      de: 5,    a: 25,  h: "#29a3de", f: "#eaf5fc" },
    { id: "gris", n: "Zona gris",   de: -10,  a: 5,   h: "#a3a3a3", f: "#ffffff" },
    { id: "opt",  n: "Óptima",      de: -30,  a: -10, h: "#27c24a", f: "#ebf8ee" },
    { id: "ries", n: "Riesgo alto", de: -999, a: -30, h: "#e0141e", f: "#fdecec" }];
  function zonaBal(b) {
    for (var i = 0; i < ZONAS_BAL.length; i++) if (b >= ZONAS_BAL[i].de && b < ZONAS_BAL[i].a) return ZONAS_BAL[i];
    return ZONAS_BAL[4];
  }
  /* Cada balance pintado guarda su serie aparte: puede haber dos a la vez
     (Evolución y la ventana de la ficha «Forma y fatiga» de El Plan), y con
     una sola variable el dedo en una leía los datos de la otra. */
  var balDatos = {}, balN = 0;

  function htmlBalance(ctl, atl, tipo) {
    var mA = {}; atl.forEach(function (p) { mA[p.f] = p.v; });
    var S = [];
    ctl.forEach(function (p) { if (mA[p.f] != null) S.push({ f: p.f, ctl: p.v, atl: mA[p.f], b: p.v - mA[p.f] }); });
    var n = S.length;
    if (n < 2) return "";
    var disp = anchoCaja(tipo);
    var W = disp > 520 ? Math.round(disp / 1.625) : 320, H = 112, x0 = 18, x1 = W - 4, yB = H - 12;
    function X(i) { return x0 + i * (x1 - x0) / (n - 1); }
    var bmin = -40, bmax = 30;
    S.forEach(function (p) { bmin = Math.min(bmin, Math.floor(p.b / 10) * 10); bmax = Math.max(bmax, Math.ceil(p.b / 10) * 10); });
    function Y(v) { return 4 + (yB - 4) * (bmax - v) / (bmax - bmin); }
    var h = "";
    ZONAS_BAL.forEach(function (z) {
      var a = Math.min(bmax, z.a), d = Math.max(bmin, z.de);
      if (a <= d) return;
      h += '<rect x="' + x0 + '" y="' + Y(a).toFixed(1) + '" width="' + (x1 - x0) + '" height="' + (Y(d) - Y(a)).toFixed(1) +
           '" fill="' + z.f + '"/><line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(d).toFixed(1) + '" y2="' + Y(d).toFixed(1) +
           '" stroke="#e6e9ec" stroke-width=".6"/>' +
           '<text x="' + (x0 + 3) + '" y="' + (Y(a) + 8).toFixed(1) + '" font-size="7" fill="' + z.h + '" font-weight="700" opacity=".85">' + z.n + "</text>";
    });
    [25, 5, -10, -30].forEach(function (v) {
      if (v < bmin || v > bmax) return;
      h += '<text x="' + (x0 - 2) + '" y="' + (Y(v) + 2.5).toFixed(1) + '" font-size="7" fill="#8a97a3" text-anchor="end">' + (v > 0 ? "+" : "") + v + "</text>";
    });
    h += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="#c9d0d6" stroke-width=".6" stroke-dasharray="3 3"/>';
    var larga = n > 200;
    S.forEach(function (p, i) {
      if (p.f.slice(8) !== "01") return;
      if (larga && (+p.f.slice(5, 7)) % 2 === 0) return;
      h += '<line x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="4" y2="' + yB + '" stroke="#e3e9ef" stroke-dasharray="2 3" stroke-width=".6"/>' +
           '<text x="' + (X(i) + 2).toFixed(1) + '" y="' + (H - 2) + '" font-size="7" fill="#8a97a3">' + MES_C[+p.f.slice(5, 7) - 1] + "</text>";
    });
    for (var i = 1; i < n; i++) {
      var z = zonaBal((S[i - 1].b + S[i].b) / 2);
      h += '<line x1="' + X(i - 1).toFixed(1) + '" y1="' + Y(S[i - 1].b).toFixed(1) + '" x2="' + X(i).toFixed(1) +
           '" y2="' + Y(S[i].b).toFixed(1) + '" stroke="' + z.h + '" stroke-width="1.3" stroke-linecap="round"/>';
    }
    var u = S[n - 1], zu = zonaBal(u.b);
    h += '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(u.b).toFixed(1) + '" r="2.4" fill="' + zu.h + '" stroke="#fff" stroke-width="1"/>';
    h += '<line id="bal-cursor" x1="0" y1="4" x2="0" y2="' + yB + '" stroke="#1f3b57" stroke-width=".7" stroke-dasharray="3 3" style="display:none"/>';
    var bid = "b" + (++balN);
    balDatos[bid] = { S: S, g: { W: W, n: n, x0: x0, ancho: x1 - x0 } };
    delete balDatos["b" + (balN - 6)];

    var cnt = {}; S.forEach(function (p) { var z2 = zonaBal(p.b); cnt[z2.id] = (cnt[z2.id] || 0) + 1; });
    var barra = ZONAS_BAL.map(function (z2) {
      return cnt[z2.id] ? '<span style="display:block;height:100%;width:' + (cnt[z2.id] / n * 100).toFixed(2) + '%;background:' + z2.h + '"></span>' : "";
    }).join("");
    var peor = S.reduce(function (a, p) { return p.b < a.b ? p : a; }, S[0]);
    return '<div class="bal-caja" style="position:relative;margin-top:2px">' +
      '<svg class="ramp-svg" data-balance="' + bid + '" style="touch-action:pan-y;cursor:crosshair" viewBox="0 0 ' + W + " " + H +
        '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Balance: forma menos fatiga">' + h + "</svg>" +
      '<div id="bal-dato" style="display:none;position:absolute;top:2px;pointer-events:none;background:#fff;' +
        'border:1px solid #d6dde4;border-radius:8px;padding:6px 9px;font-size:12px;line-height:1.45;' +
        'box-shadow:0 2px 8px rgba(0,0,0,.08);white-space:nowrap"></div></div>' +
      '<p class="nota-peque" style="margin:4px 0 6px"><b>Balance</b> = forma − fatiga, hoy <b>' + (u.b >= 0 ? "+" : "") + num(u.b, 0) +
        '</b> <span style="display:inline-block;padding:0 7px;border-radius:999px;color:#fff;font-size:11px;font-weight:700;background:' +
        zu.h + '">' + zu.n + "</span>. Por debajo de −30, sobrecarga; entre −10 y −30, entrenando bien; entre −10 y +5, zona gris; " +
        "por encima de +5, descansado, y de +25, perdiendo forma.</p>" +
      '<div style="display:flex;height:9px;border-radius:5px;overflow:hidden;margin:4px 0">' + barra + "</div>" +
      '<p class="nota-peque" style="margin:2px 0 0">' + ZONAS_BAL.map(function (z2) {
        return '<span style="white-space:nowrap;margin-right:10px"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' +
          z2.h + '"></i> ' + z2.n + " <b>" + (cnt[z2.id] || 0) + "</b></span>";
      }).join("") + "días en cada zona. Lo más bajo: <b>" + num(peor.b, 0) + "</b> el " + fechaCorta(peor.f) + ".</p>";
  }

  function datoBalance(ev) {
    var svg = ev.target.closest ? ev.target.closest("svg[data-balance]") : null;
    var bd = svg ? balDatos[svg.getAttribute("data-balance")] : null;
    if (!bd) return false;
    var balSer = bd.S, r = svg.getBoundingClientRect(), g = bd.g;
    var sx = (ev.clientX - r.left) / r.width * g.W;
    var i = Math.max(0, Math.min(g.n - 1, Math.round((sx - g.x0) / g.ancho * (g.n - 1))));
    var p = balSer[i], z = zonaBal(p.b), cx = g.x0 + i * g.ancho / (g.n - 1);
    quitarDatoBalance();
    var cur = svg.querySelector("#bal-cursor"), caja = svg.parentNode.querySelector("#bal-dato");
    if (cur) { cur.setAttribute("x1", cx); cur.setAttribute("x2", cx); cur.style.display = ""; }
    if (caja) {
      caja.innerHTML = "<b>" + fechaCorta(p.f) + " " + p.f.slice(0, 4) + "</b><br>" +
        '<span style="color:#2f5c8a">Forma</span> <b>' + num(p.ctl, 0) + '</b> · <span style="color:#b3402f">Fatiga</span> <b>' +
        num(p.atl, 0) + "</b><br>Balance <b>" + (p.b >= 0 ? "+" : "") + num(p.b, 0) + '</b> <span style="display:inline-block;' +
        'padding:0 7px;border-radius:999px;color:#fff;font-size:11px;font-weight:700;background:' + z.h + '">' + z.n + "</span>";
      caja.style.display = "";
      var px = (cx / g.W) * r.width, w = caja.offsetWidth;
      caja.style.left = Math.max(0, Math.min(r.width - w, px + (px > r.width / 2 ? -w - 10 : 10))) + "px";
    }
    return true;
  }
  function quitarDatoBalance() {
    var l = document.querySelectorAll("#bal-cursor, #bal-dato");
    for (var i = 0; i < l.length; i++) l[i].style.display = "none";
  }

  /* La vista de la curva al entrar: «Lo que llevo» — de la semana 1 a seis
     semanas por delante de hoy. Con la rampa entera, lo hecho es una rayita al
     principio y no se ve cómo vas (Carlos, 29-sep-2026: «lo que llevo»). */
  /* LOS TRAMOS DE LA RAMPA (Carlos, 8-nov-2026: «la grafica deberia tener un
     selector de visualizacion», con la captura de su app de Economia Domestica).
     No hay que replicar nada de fuera: las tarjetas de Evolucion ya llevan esa
     fila de pastillas, con estas mismas etiquetas y el mismo boton `evo-r`. Lo
     que se trae es ESO, para que no haya dos lenguajes dentro de la app.
     La diferencia con Evolucion es que la rampa mira tambien hacia DELANTE, asi
     que el tramo va A LOS DOS LADOS de hoy: «3m» son tres meses atras y tres
     adelante. Medido el 8-nov-2026, con la rampa arrancada el 18 de septiembre:
     recortando solo el pasado, 3m, 6m y 1a daban los tres EXACTAMENTE el mismo
     dibujo, porque no hay pasado que ensenar mas alla del arranque. A los dos
     lados se separan desde el primer dia, porque plan hacia delante hay hasta
     julio de 2027. «Todo» ensena la rampa entera. */
  var RAMPA_TRAMOS = [{ id: "1m", c: "1m", d: 31 }, { id: "3m", c: "3m", d: 92 },
                      { id: "6m", c: "6m", d: 183 }, { id: "1a", c: "1a", d: 365 },
                      { id: "todo", c: "Todo", d: 0 }];
  var rampaVista = "3m";
  function tramoRampa() {
    for (var i = 0; i < RAMPA_TRAMOS.length; i++) {
      if (RAMPA_TRAMOS[i].id === rampaVista) return RAMPA_TRAMOS[i];
    }
    return RAMPA_TRAMOS[1];
  }

  function svgCurva(todo) {
    if (!todo.length) return "";
    var iHoy = -1;
    todo.forEach(function (x, k) { if (x.medido) iHoy = k; });
    var dT = tramoRampa().d, h0 = Math.max(iHoy, 0);
    var fin = dT ? Math.min(todo.length - 1, h0 + dT) : todo.length - 1;
    var ini = dT ? Math.max(0, h0 - dT) : 0;
    var ser = todo.slice(ini, fin + 1), n = ser.length;
    if (n < 2) return "";
    var W = Math.max(320, Math.min(1000, anchoCaja())), H = 190, x0 = 30, x1 = W - 8;
    function X(i) { return x0 + i * (x1 - x0) / (n - 1); }
    var mx = 1, mB = 1;
    ser.forEach(function (x) { mx = Math.max(mx, x.ctl, x.atl, x.pc, x.pa); mB = Math.max(mB, x.c, x.cp); });
    mx = Math.ceil(mx * 1.1 / 10) * 10; mB = Math.ceil(mB / 25) * 25;
    function Y(v) { return H - (v / mx) * (H - 12); }
    function YB(v) { return H - (v / mB) * (H - 12) * 0.55; }
    var s = "";
    [0, 0.5, 1].forEach(function (k) {
      var y = (H - k * (H - 12)).toFixed(1);
      s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#eef2f5"/>' +
        '<text x="' + (x0 - 5) + '" y="' + (+y + 3) + '" font-size="10" fill="#4fb3e8" text-anchor="end">' + Math.round(mx * k) + "</text>";
    });
    var bw = Math.max(1.2, (x1 - x0) / n * 0.6), pocos = n <= 120;
    ser.forEach(function (x, i) {
      if (x.f.slice(8) === "01") {
        s += '<line x1="' + X(i).toFixed(1) + '" y1="0" x2="' + X(i).toFixed(1) + '" y2="' + H +
          '" stroke="#e3e9ef" stroke-dasharray="2 4"/><text x="' + (X(i) + 3).toFixed(1) + '" y="' + (H + 13) +
          '" font-size="10" fill="#8a97a3">' + MES_C[+x.f.slice(5, 7) - 1] + "</text>";
      }
      if (x.c > 0) s += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + YB(x.c).toFixed(1) + '" width="' + bw.toFixed(1) +
        '" height="' + (H - YB(x.c)).toFixed(1) + '" fill="' + (x.medido ? "#6cc08b" : "#cfdcea") + '" opacity="' + (x.medido ? 0.75 : 0.6) + '"/>';
      /* la rayita: lo que pedía el plan ese día, encima de lo que hiciste */
      if (x.medido && x.cp > 0 && pocos) s += '<line x1="' + (X(i) - bw / 2 - 1).toFixed(1) + '" x2="' + (X(i) + bw / 2 + 1).toFixed(1) +
        '" y1="' + YB(x.cp).toFixed(1) + '" y2="' + YB(x.cp).toFixed(1) + '" stroke="#8fa3b5" stroke-width="1.5"/>';
    });
    function linea(k, a, b) {
      var p = "";
      for (var i = Math.max(0, a); i <= Math.min(n - 1, b); i++) p += X(i).toFixed(1) + "," + Y(ser[i][k]).toFixed(1) + " ";
      return p;
    }
    var hI = Math.min(iHoy - ini, n - 1);
    s += '<polyline points="' + linea("pa", 0, n - 1) + '" fill="none" stroke="#b7a9dd" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/>';
    if (hI >= 0) s += '<polyline points="' + linea("atl", 0, hI) + '" fill="none" stroke="#7b61c2" stroke-width="1.5"/>';
    s += '<polyline points="' + linea("atl", Math.max(hI, 0), n - 1) + '" fill="none" stroke="#c4b6ea" stroke-width="1.2"/>';
    s += '<polyline points="' + linea("pc", 0, n - 1) + '" fill="none" stroke="#8fa3b5" stroke-width="1.6" stroke-dasharray="6 4"/>';
    s += '<polyline points="' + linea("ctl", Math.max(hI, 0), n - 1) + '" fill="none" stroke="#9fd3ef" stroke-width="2"/>';
    if (hI >= 0) {
      var hx = X(hI).toFixed(1), xh = ser[hI];
      s += '<polyline points="' + linea("ctl", 0, hI) + '" fill="none" stroke="#2f95cc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<line x1="' + hx + '" x2="' + hx + '" y1="0" y2="' + H + '" stroke="#1f3b57" stroke-width="1" opacity=".5"/>' +
        '<text x="' + (+hx + 4) + '" y="11" font-size="10.5" font-weight="700" fill="#1f3b57">hoy</text>' +
        '<circle cx="' + hx + '" cy="' + Y(xh.pc).toFixed(1) + '" r="3" fill="#fff" stroke="#8fa3b5" stroke-width="1.5"/>' +
        '<circle cx="' + hx + '" cy="' + Y(xh.ctl).toFixed(1) + '" r="4" fill="#2f95cc" stroke="#fff" stroke-width="1.5"/>';
    }
    s += '<line id="curva-cursor" x1="0" y1="0" x2="0" y2="' + H + '" stroke="#1f3b57" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>';

    /* ---- el balance, al estilo intervals: lo medido en color, lo que viene más claro ---- */
    var H2 = 112, yB = H2 - 14, bmin = -40, bmax = 30;
    ser.forEach(function (x) { bmin = Math.min(bmin, Math.floor(x.fo / 10) * 10); bmax = Math.max(bmax, Math.ceil(x.fo / 10) * 10); });
    function Yb(v) { return 4 + (yB - 4) * (bmax - v) / (bmax - bmin); }
    var t = "";
    ZONAS_BAL.forEach(function (z) {
      var a = Math.min(bmax, z.a), d = Math.max(bmin, z.de);
      if (a <= d) return;
      t += '<rect x="' + x0 + '" y="' + Yb(a).toFixed(1) + '" width="' + (x1 - x0) + '" height="' + (Yb(d) - Yb(a)).toFixed(1) +
        '" fill="' + z.f + '"/><line x1="' + x0 + '" x2="' + x1 + '" y1="' + Yb(d).toFixed(1) + '" y2="' + Yb(d).toFixed(1) +
        '" stroke="#e6e9ec" stroke-width=".8"/>' +
        (Yb(d) - Yb(a) < 12 ? "" : '<text x="' + (x0 + 4) + '" y="' + (Yb(a) + 10).toFixed(1) + '" font-size="9.5" fill="' + z.h +
          '" font-weight="700" opacity=".85">' + z.n + "</text>");
    });
    [25, 5, -10, -30].forEach(function (v) {
      if (v < bmin || v > bmax) return;
      t += '<text x="' + (x0 - 4) + '" y="' + (Yb(v) + 3).toFixed(1) + '" font-size="9.5" fill="#8a97a3" text-anchor="end">' + (v > 0 ? "+" : "") + v + "</text>";
    });
    ser.forEach(function (x, i) {
      if (x.f.slice(8) !== "01") return;
      t += '<line x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="4" y2="' + yB + '" stroke="#e3e9ef" stroke-dasharray="2 3"/>' +
        '<text x="' + (X(i) + 3).toFixed(1) + '" y="' + (H2 - 2) + '" font-size="9.5" fill="#8a97a3">' + MES_C[+x.f.slice(5, 7) - 1] + "</text>";
    });
    for (var i = 1; i < n; i++) {
      var z = zonaBal((ser[i - 1].fo + ser[i].fo) / 2), fut = i > hI;
      t += '<line x1="' + X(i - 1).toFixed(1) + '" y1="' + Yb(ser[i - 1].fo).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y2="' +
        Yb(ser[i].fo).toFixed(1) + '" stroke="' + z.h + '" stroke-width="' + (fut ? 1.6 : 2.4) + '" opacity="' + (fut ? 0.4 : 1) +
        '" stroke-linecap="round"/>';
    }
    /* LOS DIAS QUE EL SEMAFORO FRENO, SOBRE LA PROPIA LINEA. Solo ambar y rojo:
       el verde y el azul no son decisiones, son el dia normal, y marcar
       trescientos taparia la linea justo donde hay que mirarla. El relleno es el
       color del semaforo; el ARO OSCURO dice que ese dia entrenaste igual o mas
       de lo que pedia el plan, que es lo que Carlos queria poder ver. */
    ser.forEach(function (x, i) {
      if (!x.sem || (x.sem.id !== "rojo" && x.sem.id !== "ambar")) return;
      var hizo = x.c > 0 && x.cp > 0 && x.c >= x.cp * 0.9;
      t += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Yb(x.fo).toFixed(1) + '" r="' + (hizo ? 4 : 3.2) +
        '" fill="' + (x.sem.id === "rojo" ? "#b3402f" : "#c98a1b") + '" stroke="' + (hizo ? "#1f3b57" : "#fff") +
        '" stroke-width="' + (hizo ? 1.6 : 1) + '"/>';
    });
    if (hI >= 0) {
      t += '<line x1="' + X(hI).toFixed(1) + '" x2="' + X(hI).toFixed(1) + '" y1="4" y2="' + yB + '" stroke="#1f3b57" opacity=".5"/>' +
        '<circle cx="' + X(hI).toFixed(1) + '" cy="' + Yb(ser[hI].fo).toFixed(1) + '" r="4" fill="' + zonaBal(ser[hI].fo).h + '" stroke="#fff" stroke-width="1.5"/>';
    }
    t += '<line id="curva-cursor2" x1="0" y1="4" x2="0" y2="' + yB + '" stroke="#1f3b57" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>';
    curvaSer = ser; curvaGeo = { W: W, n: n, x0: x0, ancho: x1 - x0 };

    /* LAS DOS TIRAS, ENTRE LAS DOS GRAFICAS (Carlos, 8-nov-2026: «lo pondrias en
       balance, no mejor en la grafica de carga y fatiga?»). Ni una ni otra: en
       MEDIO. Las dos graficas se dibujan de esta misma serie y con esta misma
       `X(i)`, asi que un dia cae en la misma columna arriba y abajo. Puesta en
       medio, la tira se lee contra la barra verde de arriba —lo que entrenaste—
       y contra el balance de abajo —lo que costo—, que es la cadena entera.
       La de sueno es la media de las DOS ultimas noches, no la de esa noche:
       es la cifra que el semaforo usa de verdad para bajar un escalon, asi que
       es la unica que explica su color. */
    var SUE_CORTO = (P.semaforo && P.semaforo.sueno_corto) || 5;
    var tiras = "", bwT = Math.max(1.5, (x1 - x0) / n - 1), hayT = false;
    ser.forEach(function (x, i) {
      if (!x.sem) return;
      hayT = true;
      var cs = x.sem.id === "rojo" ? "#b3402f" : x.sem.id === "ambar" ? "#c98a1b"
             : x.sem.id === "azul" ? "#2f5c8a" : "#2f6b47";
      tiras += '<rect x="' + (X(i) - bwT / 2).toFixed(1) + '" y="14" width="' + bwT.toFixed(1) +
               '" height="12" rx="2" fill="' + cs + '"/>';
      var h = x.sem.razones && x.sem.razones.noches;
      if (h == null) return;
      tiras += '<rect x="' + (X(i) - bwT / 2).toFixed(1) + '" y="30" width="' + bwT.toFixed(1) +
               '" height="12" rx="2" fill="' +
               (h < SUE_CORTO ? "#c96a56" : h < 6 ? "#e0b25c" : "#4e8f6d") + '"/>';
    });
    if (hayT) {
      tiras = '<text x="' + (x0 - 5) + '" y="23" font-size="9.5" fill="#8a97a3" text-anchor="end">semáforo</text>' +
              '<text x="' + (x0 - 5) + '" y="39" font-size="9.5" fill="#8a97a3" text-anchor="end">sueño</text>' + tiras +
              '<line id="curva-cursor3" x1="0" y1="10" x2="0" y2="46" stroke="#1f3b57" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>';
    }

    /* los días que VIENEN en el tramo, contados por zona */
    var vienen = ser.slice(hI + 1), cnt = {};
    vienen.forEach(function (x) { var q = zonaBal(x.fo).id; cnt[q] = (cnt[q] || 0) + 1; });
    var peor = vienen.length ? vienen.reduce(function (m, x) { return x.fo < m.fo ? x : m; }, vienen[0]) : null;
    var zh = hI >= 0 ? zonaBal(ser[hI].fo) : null;
    var pill = function (zz) {
      return '<span style="display:inline-block;padding:0 7px;border-radius:999px;color:#fff;font-size:11px;font-weight:700;background:' +
        zz.h + '">' + zz.n + "</span>";
    };
    var CUR = 'style="touch-action:pan-y;cursor:crosshair"';
    return '<div class="rangos-graf">' + RAMPA_TRAMOS.map(function (q) {
        return '<button type="button" class="evo-r' + (q.id === rampaVista ? " activo" : "") +
          '" data-ramp-vista="' + q.id + '">' + q.c + "</button>";
      }).join("") + "</div>" +
      '<div id="curva-marco" style="position:relative">' +
      '<svg class="ramp-svg" data-curva="1" ' + CUR + ' viewBox="0 0 ' + W + " " + (H + 18) + '" preserveAspectRatio="xMidYMid meet">' + s + "</svg>" +
      leyenda([{ n: "forma prevista (guiones)", color: "#8fa3b5" }, { n: "forma conseguida", color: "#2f95cc" },
               { n: "proyección desde hoy", color: "#9fd3ef" }, { n: "fatiga", color: "#7b61c2" },
               { n: "carga hecha", color: "#6cc08b" }, { n: "carga prevista", color: "#cfdcea" }]) +
      (hayT ? '<svg class="ramp-svg" data-curva="1" ' + CUR + ' viewBox="0 0 ' + W + ' 50" preserveAspectRatio="xMidYMid meet">' +
        tiras + "</svg>" +
        leyenda([{ n: "Descansa", color: "#b3402f" }, { n: "Suave", color: "#c98a1b" },
                 { n: "Normal", color: "#2f6b47" }, { n: "Sube", color: "#2f5c8a" }], "cuadros") +
        leyenda([{ n: "dos noches cortas", color: "#c96a56" }, { n: "justas", color: "#e0b25c" },
                 { n: "bien dormido", color: "#4e8f6d" }], "cuadros") : "") +
      '<p class="ramp-sub">Balance <small>— lo medido en color, lo que viene más claro. ' +
        'Los puntos son los días que el semáforo frenó, ámbar o rojo; con aro oscuro, ' +
        'los que entrenaste igual. Pasa el ratón o el dedo para ver por qué.</small></p>' +
      '<svg class="ramp-svg" data-curva="1" ' + CUR + ' viewBox="0 0 ' + W + " " + H2 + '" preserveAspectRatio="xMidYMid meet">' + t + "</svg>" +
      '<div id="curva-dato" style="display:none;position:absolute;top:4px;pointer-events:none;z-index:3;' +
        'background:#fff;border:1px solid #d6dde4;border-radius:8px;padding:6px 9px;font-size:12px;' +
        'line-height:1.45;box-shadow:0 2px 8px rgba(0,0,0,.08);white-space:nowrap"></div></div>' +
      (zh ? '<p class="nota-peque" style="margin:6px 0 4px"><b>Balance</b> hoy <b>' + (ser[hI].fo >= 0 ? "+" : "") + num(ser[hI].fo, 0) +
        "</b> " + pill(zh) + ". La barra cuenta los días que <b>vienen</b> en este tramo si se cumple el plan:</p>" : "") +
      (vienen.length ? '<div style="display:flex;height:9px;border-radius:5px;overflow:hidden;margin:4px 0">' +
        ZONAS_BAL.map(function (q) {
          return cnt[q.id] ? '<span style="display:block;height:100%;width:' + (cnt[q.id] / vienen.length * 100).toFixed(2) +
            '%;background:' + q.h + '"></span>' : "";
        }).join("") + "</div>" +
        '<p class="nota-peque" style="margin:2px 0 0">' + ZONAS_BAL.map(function (q) {
          return '<span style="white-space:nowrap;margin-right:10px"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' +
            q.h + '"></i> ' + q.n + " <b>" + (cnt[q.id] || 0) + "</b></span>";
        }).join("") + "</p>" +
        '<div class="ramp-aviso' + (cnt.ries ? " mal" : "") + '">' +
          (cnt.ries
            ? "Ojo: el plan te mete <b>" + cnt.ries + (cnt.ries === 1 ? " día" : " días") + "</b> en riesgo alto en este tramo. " +
              "Lo más bajo: <b>" + num(peor.fo, 0) + "</b> el " + fechaCorta(peor.f) + "."
            : "Lo más bajo que llega el balance en este tramo es <b>" + num(peor.fo, 0) + "</b> el " + fechaCorta(peor.f) +
              ", y el riesgo alto empieza en −30: <b>cero días</b> en rojo.") +
        "</div>" : "");
  }

  function htmlRampa() {
    if (!P || !P.rampa) return sinDatos("No hay plan cargado");
    var volver = '<button type="button" class="ent-atras" data-volver="1">' + FLECHA + "Volver a Cómo voy</button>";
    var h = volver;
    var hoy = U.hoyISO(), cal = calendarioRampa(true), calO = calendarioRampa(false);
    var sem = null, i;
    for (i = 0; i < cal.length; i++) if (hoy >= cal[i].desde && hoy <= cal[i].hasta) sem = cal[i];

    /* PREVISTO Y CONSEGUIDO (29-sep-2026): la curva día a día y, por semana,
       lo hecho frente al objetivo y lo que tocaría llevar a estas alturas */
    var serC = curvaPrevista(cal, calO), aEsta = {}, xHoy = null;
    serC.forEach(function (x) {
      if (x.f <= hoy) aEsta[x.sd] = (aEsta[x.sd] || 0) + x.cp;
      if (x.medido) xHoy = x;
    });
    cal.forEach(function (x) {
      x.curso = hoy >= x.desde && hoy <= x.hasta;
      var cS = x.desde <= hoy ? cargasSemana(x.desde, x.hasta < hoy ? x.hasta : hoy) : null;
      x.hecha = cS ? cS.hecho : null;
      x.extra = cS ? cS.extra : null;
      x.aEsta = aEsta[x.desde] || 0;
    });
    /* cuántas semanas vas por detrás de la rampa original por los pases */
    var atras = sem ? -sem.des : 0;
    var cerradas = cal.filter(function (x) { return x.hasta < hoy; });
    var totH = 0, totE = 0;
    cal.forEach(function (x) { if (x.desde <= hoy) { totH += x.hecha || 0; totE += x.curso ? x.aEsta : x.carga; } });

    /* ---- dónde estás hoy ---- */
    var uCtl = ultimoDato("ctl"), uAtl = ultimoDato("atl");
    var ctl = uCtl ? uCtl.v : null, atl = uAtl ? uAtl.v : null;
    /* si el dato no es de hoy se dice de cuándo es: un número sin fecha que
       lleva tres días quieto engaña más que unas rayas */
    var deCuando = "";
    if (uCtl && uCtl.atras > 0) {
      deCuando = " · medido el " + fechaCorta(uCtl.f) +
        (uCtl.atras === 1 ? " (ayer)" : " (" + U.hace(uCtl.atras) + ")");
    }
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>Dónde estás hoy</h2></div>' +
      '<p class="nota-peque evo-pie">' +
        (sem ? "Semana " + sem.n + " de la rampa · del " + fechaCorta(sem.desde) + " al " +
               fechaCorta(sem.hasta) + " · talla " + sem.talla +
               (sem.descarga ? " · DESCARGA" : "") +
               (atras > 0 ? " · <b>" + atras + (atras === 1 ? " semana" : " semanas") +
                 " por detrás de la rampa original</b>, por los pases" : "")
             : "Hoy no caes dentro de la rampa.") + U.esc(deCuando) + "</p>" +
      '<div class="ramp-datos">' +
        ramoDato("Forma (CTL)", ctl === null ? "—" : num(ctl, 0), "") +
        ramoDato("Fatiga (ATL)", atl === null ? "—" : num(atl, 0), "") +
        ramoDato("Balance", (ctl === null || atl === null) ? "—" :
                 (ctl - atl >= 0 ? "+" : "") + num(ctl - atl, 0),
                 (ctl !== null && atl !== null && ctl - atl >= 0) ? "v" : "") +
        (sem ? ramoDato("Objetivo semana", num(sem.carga, 0), "") : "") +
        (xHoy ? ramoDato("Forma prevista hoy", num(xHoy.pc, 1), "",
            '<em class="' + (xHoy.ctl >= xHoy.pc ? "mas" : "menos") + '">llevas ' + (xHoy.ctl >= xHoy.pc ? "+" : "") +
            num(xHoy.ctl - xHoy.pc, 1) + "</em>") : "") +
        (totE > 0 ? ramoDato("Carga de la rampa", num(totH, 0), "",
            "de " + num(totE, 0) + " a estas alturas · " + Math.round(totH / totE * 100) + " %") : "") +
        (sem && sem.hecha !== null ? ramoDato("Semana " + sem.n + " en curso", num(sem.hecha, 0), "",
            "de " + num(sem.carga, 0) + " · tocaría llevar " + num(sem.aEsta, 0)) : "") +
        (cerradas.length ? ramoDato("Semanas cerradas", String(cerradas.length), "",
            cerradas.slice(-4).map(function (x) {
              return "S" + x.n + " " + (x.hecha === null ? "sin dato" : Math.round(x.hecha / x.carga * 100) + " %");
            }).join(" · ")) : "") +
      "</div></div>";

    /* ---- la curva ---- */
    var resumen = "";
    if (xHoy) {
      var dif = xHoy.ctl - xHoy.pc, finC = serC[serC.length - 1], s1 = cal[0];
      resumen = '<div class="ramp-bien">Vas <b>' + (dif >= 0 ? "por delante" : "por detrás") + "</b> de lo previsto: forma " +
        num(xHoy.ctl, 1) + " contra " + num(xHoy.pc, 1) + "." +
        (s1.hecha !== null && s1.hasta < hoy ? " La semana 1 pedía " + num(s1.carga, 0) + " y hiciste <b>" + num(s1.hecha, 0) +
          "</b> (" + Math.round(s1.hecha / s1.carga * 100) + " %)." : "") +
        (atras > 0 ? " El pase te ha hecho repetir " + (atras === 1 ? "una semana" : atras + " semanas") +
          ": lo que te pide El Plan va por detrás de la línea gris, y la gráfica lo enseña tal cual." : "") +
        " Si desde hoy cumples el plan tal cual, al final de la rampa llegas a <b>" + num(finC.ctl, 1) + "</b> contra " +
        num(finC.pc, 1) + " previsto: la forma solo recuerda las últimas seis semanas, así que lo que vas " +
        (dif >= 0 ? "por delante" : "por detrás") + " ahora se diluye, no se acumula.</div>";
    }
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>Previsto y conseguido</h2></div>' +
      '<p class="nota-peque evo-pie">La línea gris de guiones es la rampa tal como se escribió, sin tocar: lo previsto. ' +
      'La azul gruesa es lo que ha medido el reloj: lo conseguido. Desde hoy, la azul clara es a dónde llegas si cumples ' +
      'el plan desde donde estás. CTL a 42 días y ATL a 7, como intervals.</p>' +
      svgCurva(serC) + resumen + "</div>";

    /* ---- la rampa ---- */
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>La rampa</h2></div>' +
      '<p class="nota-peque evo-pie">Las semanas en verde son descargas. No son opcionales: son lo que ' +
      'faltaba en 2025, y por eso llegó noviembre. Es lo que te pide El Plan: si el pase hace repetir, ' +
      'la semana sale dos veces y todo lo de detrás se corre, descarga incluida.<br>' +
      '<b>Hecha</b> es la suma del esfuerzo de tus actividades que cuentan contra el plan: lo que emparejó ' +
      'con una sesión, más la bici y el correr enteros aunque no emparejen. <b>Extra</b> es lo que te moviste ' +
      'fuera del plan —en la práctica, caminar— y NO suma en el porcentaje: un paseo no es entrenamiento ' +
      'incumplido ni de más. La fuerza no puntúa en ninguna de las dos.</p><div class="ramp-tabla"><table>' +
      "<tr><th>Sem</th><th>Desde</th><th>Talla</th><th class=\"d\">Objetivo</th><th class=\"d\">Hecha</th>" +
      "<th class=\"d\">Extra</th><th class=\"d\">Sesiones</th><th class=\"d\">Horas</th></tr>";
    cal.forEach(function (x, k) {
      if (k > 16 && !x.descarga && k % 4 !== 0 && k !== cal.length - 1) return;
      if (k === 17) h += '<tr class="sep"><td colspan="8">· · · sigue subiendo hasta el techo · · ·</td></tr>';
      h += '<tr class="' + (x.descarga ? "desc" : "") + (hoy >= x.desde && hoy <= x.hasta ? " ahora" : "") + '">' +
        '<td class="d">' + x.n + (x.repite ? ' <small class="ramp-rep">repite</small>' : "") +
        (x.fija ? ' <small class="ramp-rep">en su fecha</small>' : "") + "</td><td>" +
        fechaCorta(x.desde) + '</td><td class="t">' + x.talla + "</td>" +
        '<td class="d b">' + num(x.carga, 0) + "</td>" + '<td class="d">' + celdaHecha(x) + "</td>" +
        '<td class="d g">' + (x.extra === null || x.extra === undefined ? "" :
            (x.extra > 0 ? "+" + num(x.extra, 0) : "—")) + "</td>" +
        '<td class="d t">' + (Math.abs(x.factor - 1) < 0.06 ? "tal cual"
            : (x.factor < 1 ? "−" : "+") + Math.round(Math.abs(x.factor - 1) * 100) + "%") + "</td>" +
        '<td class="d g">' + num(x.minutos * x.factor / 60, 1) + " h</td></tr>";
    });
    h += "</table></div></div>";

    /* ---- cómo está construida ---- */
    var rc = (P.ritmos || {}).caminar || {}, rb = (P.ritmos || {}).bici || {};
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>Cómo está construida</h2></div>' +
      '<p class="nota-peque evo-pie">Tres reglas, y las tres salen de medir, no de suponer.</p>' +
      regla(1, "Se parte de lo que <em>cuestan de verdad</em> las sesiones, medido contra tu reloj: " +
               "caminar te sale a <em>" + num(rc.v || 0, 0) + " puntos por hora</em> y la bici a " +
               num(rb.v || 0, 0) + ". Los ritmos se vuelven a medir cada pocas semanas.") +
      regla(2, "Las semanas de construcción <em>suben</em>, y cada cuarta <em>baja de verdad</em>, " +
               "sobre la última de construcción y no sobre el acumulado — si no, dos descargas " +
               "seguidas se comen la una a la otra y la rampa se desinfla sola.") +
      regla(3, "Las sesiones <em>se escalan desde el objetivo</em>: la talla dice la forma —qué " +
               "haces cada día y en qué proporción— y los minutos salen de la carga de esa " +
               "semana. Es la columna «Sesiones» de la tabla de arriba.") +
      "</div>";

    /* ---- las revisiones del domingo ---- */
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>Revisiones del domingo</h2></div>' +
      '<p class="nota-peque evo-pie">El pase se dicta solo al cerrar cada semana y queda aquí. ' +
      'Se recalcula durante tres días por si el reloj llega tarde, y después se congela.</p>';
    var reg = registroPase(), claves = Object.keys(reg).sort().reverse();
    if (!claves.length) {
      h += '<p class="nota-peque">Todavía no se ha cerrado ninguna semana.</p>';
    } else {
      h += '<div class="ramp-pases">';
      claves.slice(0, 12).forEach(function (k) {
        var r = reg[k];
        h += '<div class="ramp-pase ' + U.esc(r.v || "") + '">' +
          "<b>Semana " + (r.n || "?") + "</b>" +
          '<span class="f">' + fechaCorta(k) + "</span>" +
          '<span class="v">' + U.esc(((P.pase && P.pase.veredictos && P.pase.veredictos[r.v]) || {}).n || r.v || "") + "</span>" +
          (r.porque ? '<small>' + U.esc(r.porque) + "</small>" : "") +
          (r.d ? '<em>' + (r.d > 0 ? "+" : "") + r.d + " peldaño" + (Math.abs(r.d) > 1 ? "s" : "") + "</em>" : "") +
          "</div>";
      });
      h += "</div>";
    }
    h += "</div>";

    /* ---- hablar del plan ---- */
    h += '<div class="tarjeta evo-t"><div class="evo-cab"><h2>Hablar del plan</h2></div>' +
      '<p class="nota-peque evo-pie">Abre el proyecto para discutir la rampa, cambiar la pendiente o ' +
      'revisar lo que sea con los datos delante.</p>' +
      '<a class="btn principal ramp-chat" href="' + PROYECTO_URL + '" target="_blank" rel="noopener">' +
      'Abrir el proyecto y hablar del plan</a></div>';

    return h;
  }

  /* La columna «Hecha»: lo medido de la semana contra su objetivo. En la
     semana en curso, la raya es lo que tocaría llevar a estas alturas. */
  function celdaHecha(x) {
    if (x.hecha === null || x.hecha === undefined) return '<span style="color:#b5c0ca">—</span>';
    var pct = x.carga > 0 ? x.hecha / x.carga : 0;
    var col = x.curso ? "var(--azul)" : (pct > 1.15 ? "#e2a500" : pct >= 0.9 ? "#27c24a" : "#e0141e");
    return '<span class="ramp-hb"><span><b>' + num(x.hecha, 0) + "</b> <small>" + (x.curso ? "en curso" : Math.round(pct * 100) + " %") +
      '</small></span><i><u style="width:' + Math.min(100, pct * 100).toFixed(0) + "%;background:" + col + '"></u>' +
      (x.curso && x.carga > 0 ? '<s style="left:' + Math.min(100, x.aEsta / x.carga * 100).toFixed(0) + '%"></s>' : "") + "</i></span>";
  }

  var PROYECTO_URL = "https://claude.ai/project/01a0ae2e-e01a-7148-a7cb-8a976a092827";

  function ramoDato(rot, valor, clase, sub) {
    return '<div class="ramp-dato ' + (clase || "") + '"><span>' + U.esc(rot) + "</span><b>" +
      U.esc(String(valor)) + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>";
  }
  function regla(n, txt) {
    return '<div class="ramp-regla"><b>' + n + "</b><p>" + txt + "</p></div>";
  }
  function fechaCorta(iso) {
    if (!iso) return "";
    return (+iso.slice(8)) + " " + MES_C[+iso.slice(5, 7) - 1];
  }

  /* ---------- la pestaña Casos ---------- */

  var MES_C = ["ene", "feb", "mar", "abr", "may", "jun",
               "jul", "ago", "sep", "oct", "nov", "dic"];

  /* «2023-02-20» + «2023-03-20» -> «feb – mar 2023». El año se dice una vez
     cuando es el mismo, que es como se escribe a mano. */
  function periodoCaso(desde, hasta) {
    function trozo(f) {
      if (!f) return null;
      var a = f.slice(0, 4), m = parseInt(f.slice(5, 7), 10);
      return { a: a, m: (m >= 1 && m <= 12) ? MES_C[m - 1] : null };
    }
    var d = trozo(desde), h = trozo(hasta);
    if (!d) return "";
    if (!h) return "desde " + (d.m ? d.m + " " : "") + d.a;
    if (d.a === h.a) {
      if (d.m === h.m) return (d.m ? d.m + " " : "") + d.a;
      return (d.m || "") + " – " + (h.m || "") + " " + d.a;
    }
    return (d.m ? d.m + " " : "") + d.a + " – " + (h.m ? h.m + " " : "") + h.a;
  }

  /* 106.5 -> «106,5». Un decimal, y sin el «,0» cuando no hace falta. */
  function coma(v) {
    if (v == null || v === "") return "";
    var n = Math.round(Number(v) * 10) / 10;
    return String(n).replace(".", ",");
  }

  function nombreFamilia(id) {
    var f = (Casos.datos && Casos.datos.familias) || [], i;
    for (i = 0; i < f.length; i++) if (f[i].id === id) return f[i].n;
    return id || "";
  }

  function nombreCausa(id) {
    var c = (Casos.datos && Casos.datos.causas) || [], i;
    for (i = 0; i < c.length; i++) if (c[i].id === id) return c[i].n;
    return id || "";
  }

  /* Los documentos que pasan los dos filtros. Los dos se suman: familia
     «Episodios» + causa «Calor» son los episodios con calor, no la unión. */
  function casosFiltrados() {
    return Casos.lista().filter(function (x) {
      if (casoFam && x.familia !== casoFam) return false;
      if (casoCausa && (x.causas || []).indexOf(casoCausa) < 0) return false;
      return true;
    });
  }

  function chipsCasos() {
    var fams = (Casos.datos && Casos.datos.familias) || [];
    var todas = Casos.lista();
    /* sólo se ofrecen las causas que alguien lleva puestas: una etiqueta que
       no filtra nada es una etiqueta que estorba */
    var usadas = {}, i, j, c;
    for (i = 0; i < todas.length; i++) {
      c = todas[i].causas || [];
      for (j = 0; j < c.length; j++) usadas[c[j]] = 1;
    }
    var causas = ((Casos.datos && Casos.datos.causas) || []).filter(function (x) {
      return usadas[x.id];
    });

    function chip(attr, valor, texto, activo, cuantos) {
      return '<button type="button" class="ent-chip' + (activo ? " si" : "") + '" ' +
        attr + '="' + U.esc(valor == null ? "" : valor) + '">' + U.esc(texto) +
        (cuantos == null ? "" : ' <span class="n">' + cuantos + "</span>") + "</button>";
    }

    var h = '<div class="casos-filtros">';
    h += '<div class="casos-fila">' + chip("data-caso-fam", "", "Todos", !casoFam, todas.length);
    fams.forEach(function (f) {
      var n = todas.filter(function (x) { return x.familia === f.id; }).length;
      if (!n) return;
      h += chip("data-caso-fam", f.id, f.n, casoFam === f.id, n);
    });
    h += "</div>";

    if (causas.length) {
      h += '<div class="casos-fila casos-causas">' +
        '<span class="casos-eti">Por causa:</span>' +
        chip("data-caso-causa", "", "Todas", !casoCausa, null);
      causas.forEach(function (x) {
        h += chip("data-caso-causa", x.id, x.n, casoCausa === x.id, null);
      });
      h += "</div>";
    }
    return h + "</div>";
  }

  function fichaCaso(x) {
    var pendiente = !x.fichero;
    var h = '<article class="caso' + (x.destacado ? " destacado" : "") +
      (pendiente ? " pendiente" : "") + '">' +
      '<div class="caso-alto">' +
        '<span class="caso-fam">' + U.esc(nombreFamilia(x.familia)) + "</span>" +
        '<span class="caso-fecha">' + U.esc(periodoCaso(x.desde, x.hasta)) + "</span>" +
      "</div>" +
      "<h3>" + U.esc(x.titulo || "") + "</h3>" +
      (x.subtitulo ? '<p class="caso-sub">' + U.esc(x.subtitulo) + "</p>" : "") +
      '<p class="caso-trata">' + U.esc(x.de_que_trata || "") + "</p>";

    /* El coste es lo que hace que un caso se recuerde: qué forma había, hasta
       dónde cayó y cuánto costó volver. */
    var c = x.coste;
    if (c) {
      h += '<div class="caso-coste">' +
        (c.forma_antes != null && c.suelo != null
          ? "<span><b>" + coma(c.forma_antes) + "</b> → <b>" +
            coma(c.suelo) + "</b> de forma</span>" : "") +
        (c.dias_en_volver != null
          ? "<span><b>" + c.dias_en_volver + "</b> días en volver</span>" : "") +
        "</div>";
    }

    if ((x.causas || []).length) {
      h += '<div class="caso-causas">';
      x.causas.forEach(function (id) {
        h += '<button type="button" class="caso-causa' + (casoCausa === id ? " si" : "") +
          '" data-caso-causa="' + U.esc(id) + '">' + U.esc(nombreCausa(id)) + "</button>";
      });
      h += "</div>";
    }

    h += '<div class="caso-pie">';
    if (pendiente) {
      h += '<span class="caso-espera">' + U.esc(x.pendiente || "Todavía no existe") + "</span>";
    } else {
      h += '<button type="button" class="caso-abrir" data-caso-pdf="' + U.esc(x.fichero) +
        '">Abrir el folio</button>' + botonEnviar(x.fichero, x.titulo || x.t) +
        (x.paginas ? '<span class="caso-pags">' + x.paginas +
                     (x.paginas === 1 ? " pág." : " págs.") + "</span>" : "");
    }
    return h + "</div></article>";
  }


  /* ==================== MATERIAL Y MOVIMIENTOS ====================

     Dos listas que se hablan: el material dice QUÉ PERMITE y cada movimiento
     dice QUÉ NECESITA. De ahí sale lo único que hace útil un inventario dentro
     de una app —si no, es una lista que se mira una vez—: la pantalla marca qué
     se puede hacer hoy y qué no, y el día que entre un banco se encienden solos
     la búlgara, el empuje de cadera y el press inclinado.

     El material SE EDITA y vive en el estado de la app, así que viaja con la
     sincronización. Los movimientos NO se editan: son vocabulario, y su gracia
     es justamente que no cambie.

     Los nombres de los movimientos son los del catálogo de Garmin, y los
     músculos NO se declaran aquí: se le preguntan a `ActividadKHB.zonasDe`, que
     es la misma función que pinta los muñecos con lo que llega del reloj. Si un
     movimiento sale sin músculos, es que tampoco se va a clasificar solo. */

  var CAPACIDAD = {
    mancuerna: "Mancuernas",
    rusa:      "Pesa rusa",
    tubo:      "Tubos con asas",
    anclaje:   "Anclaje de puerta",
    anilla:    "Bandas de anilla",
    plana:     "Bandas planas",
    tobillera: "Tobilleras",
    apoyo:     "Apoyo firme a 40 cm",
    alto:      "Anclaje alto",
    barra:     "Barra de dominadas",
    esterilla: "Esterilla"
  };
  var ORDEN_CAP = ["mancuerna", "rusa", "tubo", "anclaje", "anilla", "plana",
                   "tobillera", "apoyo", "alto", "barra", "esterilla"];

  /* El inventario levantado con Carlos el 21-sep-2026. Se siembra UNA vez; a
     partir de ahí manda lo que él tenga guardado, porque lo puede editar. */
  var MATERIAL_BASE = [
    { id: "manc",  n: "Mancuernas",         d: "2×10 · 2×7,5 · 2×3 · 2×2 kg", da: ["mancuerna"] },
    { id: "rusa6", n: "Pesa rusa de 6 kg",  d: "", da: ["rusa"] },
    { id: "rusa4", n: "Pesa rusa de 4 kg",  d: "", da: ["rusa"] },
    { id: "tubos", n: "Tubos con asas",     d: "4,5 · 9 · 13,5 · 18 · 23 kg, acoplables hasta 68", da: ["tubo"] },
    { id: "ancl",  n: "Anclaje de puerta",  d: "del juego de tubos", da: ["anclaje"] },
    { id: "tobi",  n: "Tobilleras",         d: "del juego de tubos", da: ["tobillera"] },
    { id: "anill", n: "Bandas de anilla",   d: "amarilla · roja 7-16 · negra 11-29 · morada 16-39 · verde 23-57 kg", da: ["anilla"] },
    { id: "plana", n: "Bandas planas",      d: "5 · 7 · 9 · 11 kg", da: ["plana"] },
    { id: "silla", n: "Silla ergonómica de rodillas", d: "bloqueada en la habitación de entrenar — press y empuje de cadera", da: ["apoyo"] },
    { id: "sofa",  n: "Sofá",               d: "el otro apoyo a la altura buena", da: ["apoyo"] },
    { id: "este",  n: "Esterilla",          d: "", da: ["esterilla"] },
    { id: "anil", n: "Anclajes de la terraza", d: "anclajes de escalada en el muro — el punto alto del que colgar", da: ["alto"] },
    /* ---- llegado el 21 y el 24 de septiembre ---- */
    { id: "anillas", n: "Anillas", d: "cuelgan de los anclajes de la terraza — tirón vertical y fondos", da: ["anillas"] },
    { id: "bjalon",  n: "Barra de jalón", d: "85 cm con mosquetón — se engancha a los tubos", da: ["jalon"] },
    { id: "circ",    n: "Bandas de tela circulares", d: "para cadera y glúteo medio — no se enrollan como las planas", da: ["circular"] }
  ];

  /* `pide` es una lista de GRUPOS: dentro de un grupo vale cualquiera, y hay que
     cumplir todos los grupos. Vacío = solo hace falta el suelo. */
  var MOVIMIENTOS = [
    /* ---- empuje ---- */
    { n: "Press de banca",        pide: [["mancuerna"], ["apoyo"]], nota: "Espalda apoyada, cadera en el suelo" },
    { n: "Flexiones",             pide: [], nota: "Las manos altas lo hacen más fácil" },
    { n: "Press de hombros",      pide: [["mancuerna", "tubo"]], nota: "De pie o sentado" },
    { n: "Elevación lateral",     pide: [["mancuerna", "plana"]], nota: "Con poco peso sobra" },
    { n: "Fondos",                pide: [["apoyo"]], nota: "Manos atrás en el borde" },
    { n: "Fondos en anillas",     pide: [["anillas"]], bl: "empuje", nota: "Duros de verdad: empezar con los pies en el suelo" },
    { n: "Flexiones en anillas",  pide: [["anillas"]], bl: "empuje", nota: "Las anillas se mueven: el centro trabaja el doble" },
    { n: "Extensión de tríceps",  pide: [["mancuerna", "tubo"]], nota: "" },

    /* ---- tirón ---- */
    { n: "Remo",                  pide: [["tubo"], ["anclaje"]], nota: "El que más kilos te deja mover" },
    { n: "Remo a una mano",       pide: [["mancuerna"], ["apoyo"]], nota: "Rodilla y mano en el apoyo" },
    { n: "Jalón",                 pide: [["tubo"], ["alto", "anclaje"]], nota: "Mejor desde los anclajes que desde la puerta; con la barra de jalón, agarre ancho" },
    { n: "Dominadas",             pide: [["barra", "anillas"]], nota: "En las anillas también valen, y perdonan más el hombro. Con banda de anilla para asistir" },
    { n: "Remo invertido",        pide: [["anillas"]], bl: "tiron", nota: "Cuanto más horizontal el cuerpo, más pesa. Se gradúa andando con los pies" },
    { n: "Aperturas invertidas",  pide: [["tubo", "plana"]], bl: "tiron", nota: "El face pull: hombro y trapecio" },
    { n: "Curl de bíceps",        pide: [["mancuerna", "tubo"]], nota: "" },
    { n: "Encogimiento de hombros", pide: [["mancuerna"]], nota: "" },

    /* ---- pierna ---- */
    { n: "Sentadilla goblet",     pide: [["mancuerna", "rusa"]], nota: "El peso al pecho" },
    /* Carlos, 25-sep-2026: la mochila cargada pasa de los 10 kg por mano sin
       comprar hierro, y deja las manos libres. Se pesa en la báscula. */
    { n: "Sentadilla con mochila", pide: [], bl: "pierna",
      nota: "Mochila cargada y pesada en la báscula: pasa del techo de 10 kg sin comprar peso" },
    { n: "Sentadilla con banda",  pide: [["anilla"]], nota: "Pisada: poco abajo, mucho arriba" },
    { n: "Sentadilla búlgara",    pide: [["apoyo"]], nota: "El pie de atrás solo se apoya" },
    { n: "Zancadas",              pide: [], nota: "Con mancuernas si sobra" },
    { n: "Peso muerto rumano",    pide: [["mancuerna", "rusa", "anilla"]], nota: "Bisagra de cadera, espalda recta" },
    { n: "Peso muerto a una pierna", pide: [["mancuerna", "rusa"]], nota: "Duplica la carga sin añadir peso" },
    { n: "Empuje de cadera",      pide: [["apoyo"]], nota: "Espalda en el sofá, peso en la cadera" },
    { n: "Abducción de cadera",   pide: [["plana", "anilla", "circular"]], nota: "Glúteo medio: la rodilla en las bajadas" },
    { n: "Paso lateral con banda", pide: [["circular"]], bl: "pierna", nota: "La banda encima de la rodilla; pasos cortos sin juntar los pies" },
    { n: "Elevación de gemelos",  pide: [["mancuerna", "rusa"]], nota: "" },

    /* ---- centro ---- */
    { n: "Plancha",               pide: [], nota: "" },
    { n: "Elevación de piernas",  pide: [], nota: "" },
    { n: "Flexión lateral",       pide: [["mancuerna", "rusa"]], nota: "" },
    { n: "Pallof",                pide: [["tubo"], ["anclaje"]], bl: "centro",
      nota: "Antirrotación: el tubo tira de lado y tú no te dejas girar" },
    { n: "Extensión lumbar",      pide: [], nota: "" }
  ];

  var NOMBRE_BLOQUE = { empuje: "Empujar", tiron: "Tirar", pierna: "Pierna", centro: "Centro" };
  var ORDEN_BLOQUE = ["empuje", "tiron", "pierna", "centro"];

  /* Qué se está mirando dentro de Material y movimientos: null es la portada
     con los bloques, y lo demás es una subpantalla. El material dejó de verse
     al abrir porque es lo que menos se consulta: se mira una vez al mes. */
  var matVista = null;   /* null | "material" | "movimientos" | "rutinas" | "A" | "B" */

  /* El grupo de cada cosa se DEDUCE de lo que permite, no se guarda. Así la
     lista que ya tiene guardada se agrupa sola, sin migrar nada. */
  var GRUPOS_MAT = [
    { n: "Peso libre",              da: ["mancuerna", "rusa", "lastre"] },
    { n: "Gomas",                   da: ["tubo", "anilla", "plana", "goma"] },
    { n: "D\u00f3nde apoyarse y anclar", da: ["apoyo", "esterilla", "alto", "anclaje", "tobillera"] }
  ];
  function grupoDe(m) {
    var da = m.da || [];
    for (var i = 0; i < GRUPOS_MAT.length; i++) {
      for (var j = 0; j < da.length; j++) if (GRUPOS_MAT[i].da.indexOf(da[j]) >= 0) return GRUPOS_MAT[i].n;
    }
    return "Otros";
  }

  /* estado de edición del material: null, "nuevo", o el id que se está tocando */
  var matEditando = null;

  function mat() {
    var e = ent();
    /* LA TRAMPA DEL ESTADO GUARDADO, otra vez: sembrar solo «si no existe» no
       alcanza a quien ya tiene un estado creado. Por eso va con marca de versión. */
    if (!e.v_material) {
      if (!e.material || !e.material.length) {
        e.material = MATERIAL_BASE.map(function (x) {
          return { id: x.id, n: x.n, d: x.d, da: x.da.slice() };
        });
      }
      e.v_material = 1;
      A.guardar("entreno");
    }
    /* LO QUE VA LLEGANDO SE AÑADE SIN PISAR LO SUYO  ·  24-sep-2026
       La lista es editable, así que una siembra que la reescribiera entera se
       llevaría por delante lo que él haya cambiado. Se añaden SOLO los que
       falten por id, y se deja intacto todo lo demás. */
    if (e.v_material < 2 && e.material) {
      var hay = {};
      e.material.forEach(function (x) { hay[x.id] = x; });
      MATERIAL_BASE.forEach(function (x) {
        if (!hay[x.id]) e.material.push({ id: x.id, n: x.n, d: x.d, da: x.da.slice() });
      });
      /* el texto de los anclajes decía «falta una barra o unas anillas que
         colgar»; ya no falta. Solo se cambia si él no lo había tocado. */
      if (hay.anil && /falta una barra/.test(hay.anil.d || "")) {
        hay.anil.n = "Anclajes de la terraza";
        hay.anil.d = "anclajes de escalada en el muro — el punto alto del que colgar";
      }
      e.v_material = 2;
      A.guardar("entreno");
    }
    if (!e.material) e.material = [];
    return e.material;
  }

  function tengo() {
    var s = {};
    mat().forEach(function (m) { (m.da || []).forEach(function (c) { s[c] = true; }); });
    return s;
  }

  /* ¿se puede hacer este movimiento con lo que hay? y si no, qué falta */
  function faltaPara(mov, s) {
    var falta = [];
    (mov.pide || []).forEach(function (grupo) {
      for (var i = 0; i < grupo.length; i++) if (s[grupo[i]]) return;
      falta.push(grupo.map(function (c) { return CAPACIDAD[c] || c; }).join(" o "));
    });
    return falta;
  }

  /* Los músculos los pone el módulo de actividad, no esta tabla. */
  function musculosDe(nombre) {
    var akhb = global.ActividadKHB;
    if (!akhb || !akhb.zonasDe) return null;
    return akhb.zonasDe(nombre);
  }
  /* `mv.bl` gana cuando está puesto. Existe por el face pull: reparte mitad
     hombro y mitad trapecio, o sea mitad empuje y mitad tirón, y el empate lo
     resolvía el orden de las claves. Es un movimiento de tirar y se dice aquí,
     sin tocar el mapa de músculos, que es de otra cosa. */
  function bloqueDe(mv) {
    if (mv && mv.bl) return mv.bl;
    var nombre = (mv && mv.n) || mv;
    var z = musculosDe(nombre), akhb = global.ActividadKHB;
    if (!z || !akhb || !akhb.BLOQUE_MUSC) return null;
    var suma = {}, mejor = null, alto = 0;
    Object.keys(z).forEach(function (k) {
      var b = akhb.BLOQUE_MUSC[k];
      if (!b) return;
      suma[b] = (suma[b] || 0) + z[k];
      if (suma[b] > alto) { alto = suma[b]; mejor = b; }
    });
    return mejor;
  }
  function textoMusculos(nombre) {
    var z = musculosDe(nombre), akhb = global.ActividadKHB;
    if (!z) return "";
    var es = (akhb && akhb.ZONA_ES) || {};
    return Object.keys(z).sort(function (a, b) { return z[b] - z[a]; })
      .map(function (k) { return (es[k] || k) + " " + Math.round(z[k] * 100) + "%"; })
      .join(" · ");
  }

  function htmlFichaMat(m, s) {
    if (matEditando === m.id) return formMat(m);
    var da = (m.da || []).map(function (c) { return CAPACIDAD[c] || c; }).join(" · ");
    return '<div class="mat-linea">' +
      '<div class="mat-txt"><b>' + U.esc(m.n) + "</b>" +
        (m.d ? '<span class="nota-peque"> — ' + U.esc(m.d) + "</span>" : "") +
        (da ? '<div class="mat-da">Permite: ' + U.esc(da) + "</div>" : "") +
      "</div>" +
      '<div class="mat-bot">' +
        '<button type="button" class="btn mini" data-mat-edita="' + U.esc(m.id) + '">Editar</button>' +
        '<button type="button" class="btn mini" data-mat-borra="' + U.esc(m.id) + '">Quitar</button>' +
      "</div></div>";
  }

  function formMat(m) {
    var da = (m && m.da) || [];
    var cajas = ORDEN_CAP.map(function (c) {
      return '<label class="mat-cap"><input type="checkbox" data-mat-cap="' + c + '"' +
        (da.indexOf(c) >= 0 ? " checked" : "") + "> " + CAPACIDAD[c] + "</label>";
    }).join("");
    return '<div class="mat-form">' +
      '<label class="campo"><span>Qué es</span>' +
        '<input type="text" id="mat-n" value="' + U.esc((m && m.n) || "") + '" placeholder="Banco regulable"></label>' +
      '<label class="campo"><span>Detalle</span>' +
        '<input type="text" id="mat-d" value="' + U.esc((m && m.d) || "") + '" placeholder="hasta 200 kg, inclinable"></label>' +
      '<div class="campo"><span>Qué permite</span><div class="mat-caps">' + cajas + "</div></div>" +
      '<div class="fila">' +
        '<button type="button" class="btn principal" data-mat-guarda="1">Guardar</button>' +
        '<button type="button" class="btn" data-mat-cancela="1">Cancelar</button>' +
      "</div></div>";
  }


  /* ---- LAS TRES SESIONES (la C desde el 25-sep-2026) ----
     No llevan su propia lista de ejercicios: NOMBRAN movimientos del catálogo
     de arriba. Así heredan solas de qué material dependen y si hoy se pueden
     hacer, y el día que entren las anillas la sesión B cambia sin tocar nada.

     El reparto: cada día lleva pierna, empuje y tirón —cuerpo entero— y entre
     los dos días se cubren el horizontal y el vertical de cada patrón. */
  var SESIONES = [
    /* 4-oct-2026: las gomas van por su ETIQUETA («18», «23-57», «25»), no en
       kilos: es lo que apunta él y lo que lee la ficha de la sesión. Y los
       kilos y las series, puestos al día con lo que ya hace (A del 30-sep, B
       del 4-oct). Desde ahora la ficha enseña lo de la última sesión, y lo de
       aquí sólo asoma como «la próxima» cuando se decide un cambio. */
    /* 27-oct-2026 · LA FUERZA NUEVA, decidida por Carlos. Su punto de partida:
       «las sesiones de fuerza no me gustan y terminaré por no hacerlas». No
       quiere dejarla, quiere otro formato: pegada a la bici, de lunes a viernes,
       tres rutinas que se turnan (A, B, C, A, B; la semana siguiente sigue por
       donde iba) y que entre las tres toquen todos los grupos. Cuatro
       ejercicios, 2 series (más adelante, 3), unos 15 minutos. Sin cardio de
       calentamiento: viene caliente de la bici, como mucho 1-2 minutos de
       movilidad. Fuera la zancada («no me sale bien, el equilibrio me falla»),
       los gemelos y los oblicuos. Lo que le gusta y se queda: sentadilla, peso
       muerto rumano, elevación de cadera, pallof y plancha. La pierna se
       trabaja además en el rodillo, con bloques de cadencia baja en ERG.
       Kilos y gomas, los que ya hace. Lo anterior (A y B de 5 ejercicios, la C
       de zancadas) está en «js/entrenamiento (copia v567).js». */
    { id: "A", n: "Fuerza A", dia: null, diaTxt: "en turno, tras la bici", min: 15, hasta: "2026-11-22", mov: [
      { n: "Sentadilla goblet",   s: 2, r: "12",          kg: 10, nota: "Bajar en 3 segundos" },
      { n: "Press de banca",      s: 2, r: "12",          kg: 20, nota: "Sentado en el suelo, espalda contra la silla",
        garmin: "Press de banca inclinada con mancuernas" },
      { n: "Extensión de tríceps", s: 2, r: "12",         kg: 10,     // 10-nov-2026: de 7,5 a 10 kg (Carlos: «sube la rutina a 10 kg en tríceps»)
        nota: "Sentado, una mancuerna cogida con las dos manos por detrás de la cabeza; los codos quietos, apuntando arriba",
        garmin: "Extensión de tríceps por encima de la cabeza con mancuernas" },
      { n: "Plancha",             s: 2, r: "30 seg",      nota: "Cadera a la altura de los hombros. Respirando, sin bloquear el aire" }
    ]},
    { id: "B", n: "Fuerza B", dia: null, diaTxt: "en turno, tras la bici", min: 15, hasta: "2026-11-22", mov: [
      { n: "Peso muerto rumano",  s: 2, r: "12",          kg: 20,
        nota: "Bisagra de cadera: el culo atrás, la espalda recta y la mancuerna rozando la pierna" },
      { n: "Remo",                s: 2, r: "12",          goma: "23-57",
        nota: "Tubo en el anclaje de la puerta",
        garmin: "Remo con goma elástica" },
      { n: "Curl de bíceps",      s: 2, r: "12",          kg: 10, porMano: true, nota: "Una de 10 en cada mano, sin balancear. Es tu techo de peso libre por mano",
        garmin: "Curl de bíceps alterno con mancuerna" },
      { n: "Pallof",              s: 2, r: "12 por lado", goma: "23-57",
        nota: "Goma de anilla 23-57 en el anclaje, a la altura del pecho. Puerta cerrada con llave; se tira de lado. El 23-57 es lo que marca la goma, no el peso que mueves",
        /* Garmin no tiene Pallof: se apunta con el más cercano por músculo (oblicuos) */
        garmin: "Abdominales oblicuos con goma elástica (no hay Pallof en el reloj)" }
    ]},
    { id: "C", n: "Fuerza C", dia: null, diaTxt: "en turno, tras la bici", min: 15, hasta: "2026-11-22", mov: [
      { n: "Empuje de cadera",    s: 2, r: "15",          kg: 10,     // 12-nov-2026: de 12 a 15 repeticiones (Carlos); con 12 el pulso ya no subía (94 y 89)
        nota: "Espalda contra la silla bloqueada hacia atrás; la mancuerna entra y sale apoyada en los muslos. Descanso de 90 s: es el único donde el pulso sube hasta el final de la serie y no se recupera en 75",
        garmin: "Levantamiento de barra sobre cadera, en banca" },
      { n: "Press de hombros",    s: 2, r: "12",          kg: 20, nota: "Sin bloquear el aire",
        garmin: "Press de hombros con mancuernas" },
      { n: "Jalón",              s: 2, r: "15",          goma: "23-57",
        nota: "Anclaje alto de la puerta. Misma goma: primero hasta 15 repeticiones; después, bajar en 3 segundos",
        garmin: "Jalón lateral con goma elástica" },
      { n: "Aperturas invertidas",s: 2, r: "15 por lado", goma: "25",
        nota: "Goma en el anclaje, de pie. Espalda alta: es la que sujeta en el manillar",
        garmin: "Apertura inversa con polea a un solo brazo y de pie" }
    ]},
    /* 19-nov-2026 · LA FUERZA POR GRUPOS, decidida por Carlos. «No me convence
       el entrenamiento de fuerza… 2 series de cada grupo no lo estimulan
       bastante.» Cada día UN grupo con dos ejercicios de 3 series, más uno de
       pierna o core de 2-3 series: 8-9 series, «8/10 series como mucho al día».
       SIN DÍAS FIJOS: el turno de la semana es sólo el orden sugerido; él elige
       cada día qué bloque hace (el dorsal, en la terraza, el día que se pueda).
       La app da por hecha la fuerza del día sea cual sea el bloque. Kilos de
       partida: los que ya movía en A, B y C; los nuevos, a ajustar el primer día.
       Las A, B y C se quedan arriba para las semanas anteriores al 23-nov. */
    { id: "PE", n: "Fuerza Pecho", dia: null, diaTxt: "sin día fijo, tras la bici", min: 20, mov: [
      { n: "Flexiones",           s: 3, r: "hasta 1-3 de reserva",
        nota: "Si salen más de 15, más lentas o con los pies en alto. Cuerpo en bloque, sin hundir la cadera" },
      { n: "Press de banca",      s: 3, r: "12",          kg: 20, nota: "Sentado en el suelo, espalda contra la silla",
        garmin: "Press de banca inclinada con mancuernas" },
      { n: "Sentadilla goblet",   s: 2, r: "15",          kg: 10, nota: "Bajar en 3 segundos" }
    ]},
    { id: "DO", n: "Fuerza Dorsal", dia: null, diaTxt: "sin día fijo · en la terraza", min: 20, mov: [
      { n: "Remo invertido",      s: 3, r: "12",
        nota: "En las anillas. Cuerpo recto de talones a hombros; pecho a las manos y bajar despacio. Más difícil: los pies más adelante" },
      { n: "Jalón",               s: 3, r: "15",          goma: "23-57",
        nota: "Misma goma: primero hasta 15 repeticiones; después, bajar en 3 segundos",
        garmin: "Jalón lateral con goma elástica" },
      { n: "Plancha",             s: 3, r: "35 seg",      nota: "2 o 3, según vayas. Cadera a la altura de los hombros, respirando" }
    ]},
    { id: "HO", n: "Fuerza Hombro", dia: null, diaTxt: "sin día fijo, tras la bici", min: 20, mov: [
      { n: "Press de hombros",    s: 3, r: "12",          kg: 20, nota: "Sin bloquear el aire",
        garmin: "Press de hombros con mancuernas" },
      { n: "Elevación lateral",   s: 3, r: "15",          kg: 3,  porMano: true,
        nota: "Una de 3 en cada mano. Subir hasta la altura del hombro, sin balancear" },
      { n: "Peso muerto rumano",  s: 2, r: "12",          kg: 20,
        nota: "Bisagra de cadera: el culo atrás, la espalda recta y la mancuerna rozando la pierna" }
    ]},
    { id: "BI", n: "Fuerza Bíceps", dia: null, diaTxt: "sin día fijo, tras la bici", min: 20, mov: [
      { n: "Curl de bíceps",      s: 3, r: "12",          kg: 10, porMano: true, nota: "Alterno. Una de 10 en cada mano, sin balancear",
        garmin: "Curl de bíceps alterno con mancuerna" },
      { n: "Curl martillo",       s: 3, r: "12",          kg: 7.5, porMano: true,
        nota: "Una de 7,5 en cada mano, palmas mirándose. Bajar despacio" },
      { n: "Pallof",              s: 2, r: "12 por lado", goma: "23-57",
        nota: "Goma de anilla 23-57 en el anclaje, a la altura del pecho; se tira de lado",
        garmin: "Abdominales oblicuos con goma elástica (no hay Pallof en el reloj)" }
    ]},
    { id: "TR", n: "Fuerza Tríceps", dia: null, diaTxt: "sin día fijo, tras la bici", min: 20, mov: [
      { n: "Extensión de tríceps", s: 3, r: "12",         kg: 10,
        nota: "Sentado, una mancuerna cogida con las dos manos por detrás de la cabeza; los codos quietos, apuntando arriba",
        garmin: "Extensión de tríceps por encima de la cabeza con mancuernas" },
      { n: "Press francés",       s: 3, r: "12",          kg: 7.5, porMano: true,
        nota: "Tumbado en el suelo, una de 7,5 en cada mano; sólo se mueve el codo, que baja la mancuerna junto a la cabeza" },
      { n: "Empuje de cadera",    s: 2, r: "15",          kg: 10,
        nota: "Espalda contra la silla bloqueada hacia atrás; la mancuerna apoyada en los muslos. Descanso de 90 s",
        garmin: "Levantamiento de barra sobre cadera, en banca" }
    ]}
  ];

  /* Los enlaces a v\u00eddeo van aqu\u00ed, por nombre de movimiento. Vac\u00edo de momento:
     se van a\u00f1adiendo cuando encuentre uno que le valga, y entonces aparece el
     enlace en su l\u00ednea. Uno por movimiento, no uno por sesi\u00f3n. */
  var VIDEOS = {
    "Sentadilla goblet":     "https://www.youtube.com/shorts/2KbVt1Gl0VM",
    "Press de banca":        "https://www.youtube.com/shorts/LDEHmb9DpO8",
    "Remo":                  "https://www.youtube.com/shorts/X86z-3EC6iA",
    "Plancha":               "https://www.youtube.com/shorts/ysX1CpHKGCo",
    "Aperturas invertidas":  "https://www.youtube.com/shorts/5Yu8DTe4BAQ",
    "Peso muerto rumano":    "https://www.youtube.com/shorts/wfH61Y88fuo",
    "Press de hombros":      "https://www.youtube.com/shorts/mHnQ_tfbSYE",
    "Jal\u00f3n":                "https://www.youtube.com/shorts/riFu4s62nr4",
    /* 25-sep-2026, lo eligió Carlos: split squat (sentadilla dividida) */
    "Zancadas":              "https://www.youtube.com/shorts/qW2ps30p9m4",
    "Curl de bíceps":        "https://www.youtube.com/shorts/RLKsBPEBCzA",
    "Pallof":                "https://www.youtube.com/shorts/wu3OWepazLw",
    "Empuje de cadera":      "https://www.youtube.com/shorts/Udt20OGphzU",
    "Elevación de gemelos":  "https://www.youtube.com/shorts/OsQkieeI-5I"
  };

  /* Cuando el ejercicio se queda corto, por d\u00f3nde sigue. No es una sesi\u00f3n
     nueva: es el mismo hueco con m\u00e1s palanca. */
  var SIGUIENTE = {
    "Sentadilla goblet":   "Sentadilla con mochila cargada; despu\u00e9s b\u00falgara, o con banda pisada",
    "Zancadas":            "Mochila cargada en vez de mancuernas, o sentadilla b\u00falgara (en el reloj: \u00abSentadilla dividida con mancuernas y pie trasero elevado\u00bb)",
    "Empuje de cadera":    "Banda de anilla sobre la cadera, sujeta al suelo con las mancuernas; o a una pierna",
    "Elevaci\u00f3n de gemelos": "A una pierna, con la misma mancuerna",
    "Curl de b\u00edceps":      "Goma plana pisada y enganchada a la mancuerna",
    "Pallof":              "Tubo verde, o separarse un paso m\u00e1s del anclaje",
    "Peso muerto rumano":  "Peso muerto a una pierna",
    "Jal\u00f3n":              "Con la misma goma: m\u00e1s repeticiones (hasta 15), bajar en 3 s o una tercera serie. La roja 27-77, s\u00f3lo si se puede anclar bien (por probar en las anillas de la terraza). Dominadas asistidas, cuando haya de d\u00f3nde colgarse",
    "Press de banca":      "M\u00e1s peso; y si falta, un cuarto ejercicio",
    "Press de hombros":    "M\u00e1s peso",
    "Remo":                "Tubo m\u00e1s duro, o dos acoplados"
  };

  var NIVELES = [
    { n: "Corta",  q: "2 series, mitad de carga",
      c: "Semana S, día malo, y mientras dure el corticoide" },
    { n: "Normal", q: "3 series de 8-12, con 2-3 repeticiones en la recámara",
      c: "Semana A" },
    { n: "Larga",  q: "3-4 series y un cuarto ejercicio",
      c: "Desde la fase 1, sin corticoide" }
  ];

  /* Del texto del plan («Fuerza A + caminar») a la rutina. Mira el nombre
     completo para no confundir «Fuerza A» con «Fuerza B». */
  /* El vídeo se abre DENTRO de la app, en la ventana de siempre. Mandarlo a
     YouTube funcionaba, pero al cerrarlo te quedabas allí y había que volver a
     mano — y en mitad de un descanso de 75 segundos eso es la fricción que
     hace que dejes de mirarlos. */
  function idDeYoutube(url) {
    var m = String(url || "").match(/(?:shorts\/|embed\/|v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }

  /* 25-sep-2026: el «cómo se hace» de la rutina EMERGENTE no hacía nada. La
     ventana cuelga de #modal, fuera de la pestaña, y el clic de [data-video]
     sólo lo atendía la pestaña. Ahora lo atiende también el manejador de la
     ventana, y el vídeo lleva «Volver a la rutina» si vino de ella. */
  var rutinaAbierta = null;

  function abrirVideo(nombre, volverA) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    var url = VIDEOS[nombre];
    if (!caja || !modal || !url) return;
    var id = idDeYoutube(url);

    var h = "<header><h2>" + U.esc(nombre) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">\u00d7</button></header>';
    if (id) {
      h += '<div class="vid-caja"><iframe src="https://www.youtube-nocookie.com/embed/' + id +
        '?rel=0&amp;playsinline=1" title="" frameborder="0" loading="lazy" ' +
        'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" ' +
        "allowfullscreen></iframe></div>";
    }
    h += '<p class="nota-peque">Si no se ve aqu\u00ed es que su autor no permite incrustarlo: ' +
      '<a href="' + U.esc(url) + '" target="_blank" rel="noopener">\u00e1brelo en YouTube</a>.</p>' +
      (volverA ? '<button class="btn" type="button" data-volver-rutina="' + U.esc(volverA) + '" ' +
        'style="width:100%;margin-top:14px">\u2190 Volver a la rutina</button>' : "") +
      '<button class="btn principal" type="button" data-cerrar-guia="1" ' +
      'style="width:100%;margin-top:14px">Cerrar</button>';

    caja.innerHTML = h;
    modal.classList.add("abierta");
  }

  /* 19-nov-2026: con los bloques por grupo, «Fuerza Bíceps» empieza igual que
     «Fuerza B» y se la llevaba la B. Ahora vale el nombre que encaja ENTERO
     (que detrás no siga una letra) y, si encajan varios, el más largo. */
  function sesionDeTexto(t) {
    var x = String(t || "").toLowerCase(), mejor = null;
    for (var i = 0; i < SESIONES.length; i++) {
      var n = SESIONES[i].n.toLowerCase(), k = x.indexOf(n);
      while (k >= 0) {
        var sig = x.charAt(k + n.length);
        if (!sig || !/[a-z\u00e0-\u00ff]/.test(sig)) {
          if (!mejor || n.length > mejor.n.length) mejor = SESIONES[i];
          break;
        }
        k = x.indexOf(n, k + 1);
      }
    }
    return mejor;
  }

  function rutinaDeTexto(t) {
    var s = sesionDeTexto(t);
    return s ? s.id : null;
  }

  function movPorNombre(n) {
    for (var i = 0; i < MOVIMIENTOS.length; i++) if (MOVIMIENTOS[i].n === n) return MOVIMIENTOS[i];
    return null;
  }

  function htmlMaterial() {
    var s = tengo();
    if (matVista === "material")    return pantMaterial(s);
    if (matVista === "movimientos") return pantMovimientos(s);
    if (matVista === "rutinas")     return pantRutinas(s);
    /* CUALQUIER SESIÓN, NO SÓLO LA A Y LA B (25-sep-2026). Estaba escrito a
       mano: «si es A o si es B». El 25 se montó Fuerza C, se le puso su fila en
       la lista —y al pulsarla no pasaba nada, porque la C no encajaba en esa
       condición y caía en la portada. Carlos: «Rutinas de material y
       movimientos, Fuerza C, no sale nada».
       Ahora se pregunta a la propia lista de sesiones, así que la D del día que
       haya una D funcionará sin tocar esta línea. */
    for (var iS = 0; iS < SESIONES.length; iS++) {
      if (SESIONES[iS].id === matVista) return pantRutina(matVista, s);
    }
    return pantPortadaMat(s);
  }

  /* Cabecera común de las subpantallas: la flecha vuelve a los bloques, no al
     plan, que es lo que uno espera cuando ha entrado dos niveles. */
  function cabSub(titulo, bajada) {
    return '<button type="button" class="ent-atras" data-mv-atras="1">' +
      FLECHA + "Material y movimientos</button>" +
      '<div class="tarjeta"><h2>' + U.esc(titulo) + "</h2>" +
      (bajada ? '<p class="nota-peque">' + bajada + "</p>" : "") + "</div>";
  }
  function pieSub() {
    return '<button type="button" class="ent-atras abajo" data-mv-atras="1">' +
      FLECHA + "Material y movimientos</button>";
  }

  /* ---------- la portada: tres bloques y nada más ---------- */
  function pantPortadaMat(s) {
    var lista = mat();
    var hechos = 0;
    MOVIMIENTOS.forEach(function (mv) { if (!faltaPara(mv, s).length) hechos++; });
    var hoy = new Date().getDay();
    var toca = null;
    SESIONES.forEach(function (x) { if (x.dia === hoy) toca = x; });

    var h = '<button type="button" class="ent-atras" data-volver="1">' +
      FLECHA + "Volver a Cómo voy</button>" +
      '<div class="tarjeta"><h2>Material y movimientos</h2>' +
      '<p class="nota-peque">Lo que hay en casa, lo que se puede hacer con ello, ' +
      'y las rutinas que salen de ahí.</p></div>';

    h += '<div class="ent-bloques">' +
      bloqueMV("rutinas", "Rutinas", "iconos/khb/3-pesas-corredor.webp",
               (toca ? "Hoy toca " + toca.n + ". " : "") +
               /* Los nombres salen de la lista: añadir una sesión no deja este
                  texto mintiendo, que es lo que pasaba con la C. */
               SESIONES.map(function (x) { return x.n; }).join(", ").replace(/, ([^,]*)$/, " y $1") +
               ": qu\u00e9 ejercicios, con qu\u00e9 peso y c\u00f3mo se hacen.") +
      bloqueMV("movimientos", "Movimientos", "iconos/khb/7-yoga.webp",
               hechos + " de " + MOVIMIENTOS.length + " a mano. Lo que puedes hacer con lo que tienes, " +
               "m\u00fasculo a m\u00fasculo.") +
      bloqueMV("material", "Material", "iconos/khb/6-zapatillas.webp",
               lista.length + " cosas. Lo que hay en casa y qu\u00e9 permite hacer cada una.") +
      "</div>";

    h += '<button type="button" class="ent-atras abajo" data-volver="1">' +
      FLECHA + "Volver a Cómo voy</button>";
    return h;
  }

  function bloqueMV(id, titulo, img, pie) {
    return '<button type="button" class="ent-bloque" data-mv="' + id + '">' +
      '<img src="' + img + '" alt="" onerror="this.style.display=\'none\'">' +
      '<span class="txt"><span class="n">' + U.esc(titulo) + "</span>" +
      "<small>" + U.esc(pie) + "</small></span></button>";
  }

  /* ---------- material, por grupos ---------- */
  function pantMaterial(s) {
    var lista = mat();
    var h = cabSub("Material",
      "Lo que hay en casa. Cada cosa dice qué permite hacer, y de ahí sale " +
      "sola la lista de movimientos que tienes a mano.");

    var porGrupo = {}, orden = [];
    lista.forEach(function (m) {
      var g = grupoDe(m);
      if (!porGrupo[g]) { porGrupo[g] = []; orden.push(g); }
      porGrupo[g].push(m);
    });

    if (!lista.length) h += '<div class="tarjeta"><p class="nota-peque">La lista está vacía.</p></div>';
    orden.forEach(function (g) {
      h += '<div class="tarjeta"><h3>' + U.esc(g) + "</h3>";
      porGrupo[g].forEach(function (m) { h += htmlFichaMat(m, s); });
      h += "</div>";
    });

    h += '<div class="tarjeta">';
    if (matEditando === "nuevo") h += formMat(null);
    else h += '<div class="fila">' +
      '<button type="button" class="btn" data-mat-nuevo="1">Añadir material</button></div>';
    h += "</div>" + pieSub();
    return h;
  }

  /* ---------- el catálogo de movimientos ---------- */
  function pantMovimientos(s) {
    var hechos = 0;
    MOVIMIENTOS.forEach(function (mv) { if (!faltaPara(mv, s).length) hechos++; });
    var h = cabSub("Movimientos",
      "Con lo que tienes puedes hacer <b>" + hechos + " de " + MOVIMIENTOS.length +
      "</b>. Los que faltan dicen qué les falta.");

    var porBloque = {};
    MOVIMIENTOS.forEach(function (mv) {
      var b = bloqueDe(mv) || "otro";
      if (!porBloque[b]) porBloque[b] = [];
      porBloque[b].push(mv);
    });

    ORDEN_BLOQUE.concat(["otro"]).forEach(function (b) {
      var g = porBloque[b];
      if (!g || !g.length) return;
      h += '<div class="tarjeta"><h3>' + (NOMBRE_BLOQUE[b] || "Sin clasificar") + "</h3>";
      g.forEach(function (mv) {
        var falta = faltaPara(mv, s);
        var musc = textoMusculos(mv.n);
        h += '<div class="mov-linea' + (falta.length ? " mov-no" : "") + '">' +
          '<div class="mov-n"><b>' + U.esc(mv.n) + "</b>" +
            (mv.nota ? '<span class="nota-peque"> — ' + U.esc(mv.nota) + "</span>" : "") + "</div>" +
          (musc ? '<div class="mov-musc">' + U.esc(musc) + "</div>"
                : '<div class="mov-musc mov-ojo">Sin músculos asignados: el reloj tampoco lo sabrá clasificar</div>') +
          (falta.length ? '<div class="mov-falta">Falta: ' + U.esc(falta.join(" + ")) + "</div>" : "") +
          "</div>";
      });
      h += "</div>";
    });
    return h + pieSub();
  }

  /* ---------- la lista de rutinas: nombre y cuándo, nada más ---------- */
  function pantRutinas(s) {
    var hoy = new Date().getDay();
    var h = cabSub("Rutinas",
      "Esta es <b>la rutina decidida</b>. Se cambia aquí primero — porque cambia por " +
      "cosas de aquí: que un peso se quede corto, que acabe el corticoide, que llegue " +
      "material nuevo, que empiece otra fase — y <b>después se copia a Garmin Connect</b>, " +
      "que es lo que ejecuta el reloj. Si un día no coinciden, no hay duda de cuál vale: " +
      "es que falta pasar a Connect un cambio ya decidido.");

    h += '<div class="tarjeta">';
    /* 19-nov-2026: las rutinas retiradas («hasta») dejan de salir en la lista
       al pasar su fecha; siguen ahí para las fichas de las semanas en que valían. */
    var hoyIso = U.hoyISO ? U.hoyISO() : new Date().toISOString().slice(0, 10);
    SESIONES.forEach(function (ses) {
      if (ses.hasta && hoyIso > ses.hasta) return;
      var faltan = 0;
      ses.mov.forEach(function (m) {
        var mv = movPorNombre(m.n);
        if (mv && faltaPara(mv, s).length) faltan++;
      });
      h += '<button type="button" class="mv-fila" data-mv="' + ses.id + '">' +
        '<span class="mv-fila-n"><b>' + U.esc(ses.n) + "</b>" +
          (hoy === ses.dia ? ' <b class="mv-hoy">hoy</b>' : "") + "</span>" +
        '<span class="mv-fila-d">' + U.esc(ses.diaTxt) + " · " + ses.mov.length +
          " ejercicios · unos " + ses.min + " min" +
          (faltan ? " · " + faltan + " sin material" : "") + "</span></button>";
    });
    h += "</div>";

    h += '<div class="tarjeta"><h3>Qué tamaño de sesión</h3>';
    NIVELES.forEach(function (nv) {
      h += '<div class="mov-linea"><div class="mov-n"><b>' + nv.n + "</b>" +
        '<span class="nota-peque"> — ' + U.esc(nv.q) + "</span></div>" +
        '<div class="mov-musc">' + U.esc(nv.c) + "</div></div>";
    });
    h += "</div>";
    return h + pieSub();
  }

  /* ---------- la ficha de una rutina ---------- */
  function pantRutina(id, s) {
    var cuerpo = cuerpoRutina(id, s, false);
    if (cuerpo === null) return pantRutinas(s);
    return '<button type="button" class="ent-atras" data-mv="rutinas">' +
      FLECHA + "Rutinas</button>" + cuerpo +
      '<button type="button" class="ent-atras abajo" data-mv="rutinas">' +
      FLECHA + "Rutinas</button>";
  }

  /* EL CUERPO DE UNA RUTINA, APARTE  ·  24-sep-2026
     Se usa en dos sitios: la pantalla de Rutinas dentro de Material, y la
     emergente que se abre desde El Plan. Carlos: «ver la rutina va a la
     página de rutinas y solo puedo volver a Rutinas, no a El Plan de donde
     venía». Tenía razón: entrar desde el plan te dejaba tirado en otra
     sección. Desde el plan ahora es una emergente que se cierra con la × y
     te deja donde estabas. */
  /* LOS PESOS DE LA ÚLTIMA SESIÓN  ·  4-oct-2026
     Carlos: «en estas fichas aparecen datos viejos». Los kilos y la goma del
     plan se escribieron a mano y se quedaron atrás: la B decía goma de 9 y de
     4,5, y él usa la 23 y la 25. Ni ficha genérica ni actualizarla a mano en
     cada cambio: los kilos y la goma salen de la ÚLTIMA sesión de esa rutina
     leída del reloj (datos/fuerza.json, «analisis»). Lo fijo —técnica, nombre
     en el reloj, cuándo se queda corto— sigue siendo del plan. El ejercicio
     que no aparezca en esa sesión, o la rutina que no tenga ninguna leída, se
     queda con lo del plan. */
  var fuerzaPedidaRutina = false;
  function ultimaRutina(ses) {
    if (!Fuerza.datos) Fuerza.deCache();
    var an = Fuerza.datos && Fuerza.datos.analisis;
    if (!an) return null;
    var re = new RegExp("^fuerza\\s+" + String(ses.id).toLowerCase() + "\\b", "i");
    var mejor = null;
    Object.keys(an).forEach(function (k) {
      var a = an[k];
      if (!a || !a.fecha || !a.detalle || !re.test(String(a.rutina || ""))) return;
      if (!mejor || a.fecha > mejor.fecha) mejor = a;
    });
    return mejor;
  }
  function filaReal(ult, m) {
    if (!ult) return null;
    var nombres = [m.garmin, m.n].filter(Boolean).map(function (x) {
      return String(x).replace(/\s*\(.*\)\s*$/, "").toLowerCase();
    });
    for (var i = 0; i < ult.detalle.length; i++) {
      var d = ult.detalle[i];
      if (nombres.indexOf(String(d.ej || "").toLowerCase()) >= 0) return d;
    }
    return null;
  }
  function fechaCortaRut(f) {
    var p = String(f).split("-"),
        M = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
    return p.length === 3 ? (+p[2]) + " " + M[+p[1] - 1] : f;
  }

  function cuerpoRutina(id, s, enModal) {
    var ses = null;
    SESIONES.forEach(function (x) { if (x.id === id) ses = x; });
    if (!ses) return null;

    /* la primera vez que se abre, si no hay fichero de fuerza a mano, se pide
       y se repinta lo que esté abierto cuando llegue */
    if (!fuerzaPedidaRutina && typeof Fuerza !== "undefined") {
      fuerzaPedidaRutina = true;
      Fuerza.cargar(function () {
        var modal = document.getElementById("modal");
        if (modal && modal.classList.contains("abierta") && rutinaAbierta === id) abrirRutina(id);
        else if (bloque === "material" || (bloque === "portada" && cvTab === "plan")) pintar(true);
      });
    }
    var ult = ultimaRutina(ses);

    var hoy = new Date().getDay();
    var caja = enModal ? "mod-bloque" : "tarjeta";
    /* en la emergente el nombre ya va en la cabecera: no se repite aquí */
    var h = '<div class="' + caja + '">' +
      (enModal ? "" : "<h2>" + U.esc(ses.n) +
        (hoy === ses.dia ? ' <b class="mv-hoy">hoy</b>' : "") + "</h2>") +
      '<p class="nota-peque"' + (enModal ? ' style="margin:0"' : "") + ">" +
      U.esc(ses.diaTxt) + " · " + ses.mov.length +
      " ejercicios · unos " + ses.min + " min · descanso de 1:15 entre series</p>" +
      (ult ? '<p class="nota-peque" style="margin:4px 0 0">Kilos y gomas de tu última ' +
             U.esc(ses.n) + ": <b>" + fechaCortaRut(ult.fecha) + "</b></p>" : "") +
      "</div>";

    h += '<div class="' + caja + '">';
    ses.mov.forEach(function (m) {
      var mv = movPorNombre(m.n);
      var falta = mv ? faltaPara(mv, s) : [];
      var d = filaReal(ult, m);
      /* lo del plan, en texto, para compararlo con lo de la sesión */
      var pPeso = m.goma ? "goma " + String(m.goma).replace(".", ",")
                : m.kg ? String(m.kg).replace(".", ",") + " kg" + (m.porMano ? " por mano" : "") : "";
      /* las repeticiones de la sesión, pero sólo donde el plan da un número a
         secas: en «por lado» o «por pierna» el reloj las cuenta de otra manera
         (las dos piernas juntas) y el número no se puede comparar */
      var rr = m.r;
      if (d && d.series && d.reps && /^\d+$/.test(String(m.r)) && !/alterno/i.test(d.ej)) {
        var porSerie = d.reps / d.series;
        if (porSerie === Math.round(porSerie)) rr = String(porSerie);
      }
      var rPeso = "";
      if (d && d.goma) rPeso = String(d.goma);
      else if (d && d.peso) rPeso = String(d.peso).replace(",0 kg", " kg") +
        (/alterno/i.test(d.ej) && !/por mano/.test(d.peso) ? " por mano" : "");
      var rS = d && d.series ? d.series : m.s;
      var hecho = rS + " × " + (d ? rr : m.r) + ((d ? rPeso : pPeso) ? " · <b>" + U.esc(d ? rPeso : pPeso) + "</b>" : "");
      var dosis = hecho;
      if (d) {
        /* hay un cambio decidido: se enseña al lado de lo que hizo */
        var pDosis = m.s + " × " + m.r + (pPeso ? " · " + pPeso : "");
        var rDosis = rS + " × " + rr + (rPeso ? " · " + rPeso : "");
        var norm = function (x) { return x.replace(/goma (\d+)-\d+/g, "goma $1").replace(/\s+/g, " "); };
        if (norm(pDosis) !== norm(rDosis) && (rPeso || !pPeso))
          dosis += ' <span class="nota-peque">→ la próxima: <b>' + U.esc(pDosis) + "</b></span>";
      } else if (ult && pPeso) {
        dosis += ' <span class="nota-peque">(del plan)</span>';
      }

      h += '<div class="mov-linea' + (falta.length ? " mov-no" : "") + '">' +
        '<div class="mov-n"><b>' + U.esc(m.n) + "</b>" +
          (VIDEOS[m.n] ? ' <button type="button" class="ent-comose" data-video="' +
                         U.esc(m.n) + '">cómo se hace</button>' : "") + "</div>" +
        '<div class="mov-musc">' + dosis + "</div>" +
        (m.nota ? '<div class="mov-musc">' + U.esc(m.nota) + "</div>" : "") +
        (m.garmin ? '<div class="nota-peque">En el reloj: «' + U.esc(m.garmin) + "»</div>" : "") +
        (SIGUIENTE[m.n] ? '<div class="mov-musc">Cuando se quede corto: ' +
                           U.esc(SIGUIENTE[m.n]) + "</div>" : "") +
        (falta.length ? '<div class="mov-falta">Falta: ' + U.esc(falta.join(" + ")) + "</div>" : "") +
        "</div>";
    });
    h += "</div>";

    h += '<div class="aviso' + (enModal ? " en-modal" : "") + '"><b>Las tres de siempre:</b> ' +
      'espirar en el esfuerzo y <b>nunca bloquear el aire</b>; ' +
      'ni una repetición al fallo en los tres primeros meses; ' +
      'y parar al primer síntoma de oído. ' +
      '<span class="nota-peque">Se sube peso cuando salen 12 repeticiones limpias en las ' +
      'tres series. La casilla de hecho <b>se marca sola</b> cuando intervals trae la ' +
      'sesión que grabaste en el reloj.</span></div>';
    return h;
  }

  /* la rutina del día, en emergente, sin salir de El Plan */
  function abrirRutina(id) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    var ses = null;
    SESIONES.forEach(function (x) { if (x.id === id) ses = x; });
    var cuerpo = cuerpoRutina(id, tengo(), true);
    if (!ses || cuerpo === null) return;
    rutinaAbierta = id;
    caja.innerHTML = "<header><h2>" + U.esc(ses.n) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      cuerpo +
      '<button class="btn principal" type="button" data-cerrar-guia="1" ' +
      'style="width:100%;margin-top:14px">Cerrar</button>';
    modal.classList.add("abierta");
  }

  /* ---- edición del material ---- */
  function guardarMat() {
    var caja = document.querySelector(".mat-form");
    if (!caja) return;
    var n = String((caja.querySelector("#mat-n") || {}).value || "").trim();
    if (!n) { U.toast("Ponle un nombre"); return; }
    var d = String((caja.querySelector("#mat-d") || {}).value || "").trim();
    var da = [], cajas = caja.querySelectorAll("[data-mat-cap]");
    for (var k = 0; k < cajas.length; k++) {
      if (cajas[k].checked) da.push(cajas[k].getAttribute("data-mat-cap"));
    }
    var lista = mat();
    if (matEditando === "nuevo") {
      lista.push({ id: "m" + Date.now().toString(36), n: n, d: d, da: da });
    } else {
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === matEditando) { lista[i].n = n; lista[i].d = d; lista[i].da = da; break; }
      }
    }
    matEditando = null;
    A.guardar("entreno");
    pintar();
    U.toast("Guardado");
  }

  function borrarMat(id) {
    var lista = mat();
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) {
        if (!confirm("¿Quitar «" + lista[i].n + "» del material?")) return;
        lista.splice(i, 1);
        A.guardar("entreno");
        pintar();
        U.toast("Quitado");
        return;
      }
    }
  }

  function htmlCasos() {
    var volver = '<button type="button" class="ent-atras" data-volver="1">' +
      FLECHA + "Volver a Cómo voy</button>";
    var cab = '<div class="tarjeta"><h2>Casos</h2>' +
      '<p class="nota-peque">Los episodios medidos, uno a uno, y los informes de conjunto. ' +
      "Los folios viven en el repositorio privado y se bajan al pulsar.</p></div>";

    if (Casos.estado === "sin-config") {
      return volver + cab + '<div class="tarjeta"><p>Falta la configuración de GitHub: ' +
        "sin ella no puedo traer ni el catálogo ni los folios.</p></div>";
    }
    if (Casos.estado === "no-hay") {
      return volver + cab + '<div class="tarjeta"><p>No encuentro <b>datos/casos.json</b> ' +
        "en el repositorio de datos. Es lo primero que hay que subir.</p></div>";
    }
    if (!Casos.datos) {
      return volver + cab + '<div class="tarjeta"><p class="nota-peque">Trayendo el catálogo…</p></div>';
    }

    var lista = casosFiltrados();
    var h = volver + cab + chipsCasos();
    if (!lista.length) {
      h += '<div class="tarjeta"><p>Ningún folio con esos dos filtros a la vez.</p></div>';
    } else {
      h += '<div class="casos-rejilla">';
      lista.forEach(function (x) { h += fichaCaso(x); });
      h += "</div>";
    }
    return h + comoAnadir();
  }

  /* Las instrucciones, plegadas y al final. Van AQUI y no en una nota aparte
     porque es donde se necesitan: cuando estás mirando la rejilla y echas uno
     en falta. Plegadas, para que no estorben los otros 364 días del año. */
  function comoAnadir() {
    var fams = ((Casos.datos && Casos.datos.familias) || [])
      .map(function (f) { return f.id; }).join(" · ");
    var causas = ((Casos.datos && Casos.datos.causas) || [])
      .map(function (c) { return c.id; }).join(" · ");

    var ejemplo = [
      "{",
      '  "id": "corticoides",',
      '  "titulo": "Corticoides",',
      '  "subtitulo": "Qué cambió durante la pauta",',
      '  "familia": "episodio",',
      '  "causas": ["infeccion"],',
      '  "desde": "2026-09-01",',
      '  "hasta": "2026-10-15",',
      '  "paginas": 5,',
      '  "fichero": "Caso corticoides septiembre 2026.pdf",',
      '  "de_que_trata": "Dos frases diciendo qué se ve aquí dentro.",',
      '  "coste": { "forma_antes": 48.2, "suelo": 9.4, "dias_en_volver": 120 }',
      "}"
    ].join("\n");

    return '<details class="casos-como">' +
      "<summary>Cómo añadir un folio nuevo</summary>" +
      "<ol>" +
        "<li>Guarda el PDF en <b>Menú Semanal\\informes-salud\\</b>.</li>" +
        "<li>Súbelo al repositorio <b>privado</b>, dentro de <b>documentos/</b>. " +
           "Nunca al público: estos folios hablan de tu salud.</li>" +
        "<li>Abre <b>datos/casos.json</b> en GitHub, dale al lápiz y añade su ficha " +
           "al final de la lista <b>documentos</b>, separada por una coma.</li>" +
        "<li>Recarga la app. La pestaña se entera sola de que el catálogo cambió.</li>" +
      "</ol>" +
      "<p class=\"nota-peque\">La ficha, con los campos que hay:</p>" +
      "<pre>" + U.esc(ejemplo) + "</pre>" +
      "<ul>" +
        "<li><b>fichero</b> — el nombre exacto del PDF, con sus espacios y sus " +
           "tildes. Si no casa letra por letra, el botón dirá que no lo encuentra.</li>" +
        "<li><b>familia</b> — una de: " + U.esc(fams) + "</li>" +
        "<li><b>causas</b> — las que sean, de: " + U.esc(causas) + ". " +
           "Los episodios casi nunca son de una sola cosa.</li>" +
        "<li><b>coste</b> — sólo en los episodios, y sólo si está medido. Sin él, " +
           "la ficha sale igual pero sin el recuadro azul.</li>" +
        "<li><b>destacado: true</b> — le pone el filo azul. Para los de referencia.</li>" +
        "<li><b>pendiente</b> — si el folio aún no existe: pon el texto de la espera " +
           "y deja <b>fichero</b> en <b>null</b>. Sale marcado, sin botón.</li>" +
      "</ul>" +
      '<p class="nota-peque">O dímelo y lo hago yo: escribo el folio, lo dejo ' +
      "preparado para subir y añado su ficha.</p>" +
      "</details>";
  }

  function prepararCasos() {
    Casos.cargar(function () { if (bloque === "casos") pintar(true); });
  }

  function htmlPlan() {
    /* ARREGLO DE UNA VEZ  ·  28-sep-2026. El fin de semana del 26-27 se marcó y
       desmarcó sin querer antes de que existiera la vuelta automática: la
       caminata se quedó en otro día. Se devuelve una sola vez y se apunta. */
    try {
      var eA = ent();
      if (!eA.arreglo27sep) {
        eA.arreglo27sep = Date.now();
        /* la semana 1 va escrita a mano, día a día: cada bloque sabe su día.
           La caminata de 65' es del sábado 26; el domingo, el paseo corto. */
        ["2026-09-26", "2026-09-27"].forEach(function (f) {
          if (!noHabilDe(f)) restaurarDia(f, null);
        });
        A.guardar("entreno");
      }
    } catch (err) {}
    var hoy = U.hoyISO(), sem = semanaDe(hoy);
    var FLECHA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M15 5l-7 7 7 7"/></svg>';
    /* 3-dic-2026: El Plan es la página de inicio; ya no se «vuelve» de él */
    var volver = "";

    if (!sem) {
      return volver + '<div class="tarjeta"><h2>El Plan</h2><p class="nota-peque">' +
        U.esc(P.textos.fueraDePlan) + "</p></div>";
    }

    var talla = tallaDe(sem), pl = P.plantillas[talla];
    /* La salida ya no se programa, así que la imagen no puede anunciar monte o
       bici: se queda la de montaña como ilustración del fin de semana. */
    var img = P.diaGrande.imagenes.montana;
    var h = volver;

    /* franja: dos ranuras, el semáforo y los avisos */
    var todosAv = avisosOrdenados(hoy), av = todosAv.slice(0, 2), sem0 = (P.semaforo || {});
    var hayConsulta = todosAv.some(function (a) { return a.d.nivel === "consulta"; });
    h += '<div class="ent-franja">';
    /* EL SEMÁFORO. Mientras no esté calibrado sigue diciendo «Sin calibrar», que
       es lo honesto; en cuanto haya umbrales se enciende solo. Un aviso de nivel
       Consulta lo baja a ámbar aunque los números digan verde — es la única
       conexión entre los avisos y el entrenamiento, y manda hacia abajo. */
    var estSem = estadoSemaforo(hoy);
    if (estSem && hayConsulta && (estSem.id === "verde" || estSem.id === "azul")) {
      var eAmb = (sem0.estados || {}).ambar || {};
      estSem = { id: "ambar", nombre: eAmb.nombre || "Suave",
                 dice: "Hoy suave: hay un aviso de consulta sin resolver.",
                 ofrece: eAmb.ofrece || [], nota: eAmb.nota || "", razones: estSem.razones };
    }
    var claseSem = estSem
      ? " encendido " + (estSem.id === "azul" ? "azulsem" : estSem.id)
      : ((hayConsulta ? " ambar" : " apagado"));
    /* EL MUÑECO DEL SEMÁFORO  ·  26-sep-2026.
       Carlos: «¿se puede poner también en el semáforo general del plan para
       ilustrar cuál es mi estado? o serían muñecos distintos».

       Distintos, sí, y él lo intuyó bien: los seis de la carga contestan a
       «¿qué hiciste?» —pasado, día a día—, y el semáforo contesta a «¿cómo
       estás ahora, puedes apretar hoy?». Otra pregunta, otro dibujo.

       Y uno más que pidió él: como el semáforo NO opina hasta el 15 de octubre
       (necesita tres semanas sin corticoide para calibrar los umbrales), hasta
       entonces sale un muñeco esperando. Así el hueco no está vacío tres
       semanas y de paso se entiende solo por qué no dice nada. */
    var animoSem = estSem ? estSem.id : (hayConsulta ? "ambar" : "espera");
    h += '<div class="ent-sem' + claseSem + '">' +
      '<span class="et">Semáforo</span>' +
      "<b>" + (estSem ? U.esc(estSem.nombre)
                      : (hayConsulta ? "Suave" : "Sin calibrar")) + "</b>" +
      "<small>" + (estSem ? U.esc(estSem.dice)
        : (hayConsulta
          ? "Hoy suave: hay un aviso de consulta sin resolver."
          : textoSemaforoApagado(sem0))) +
      "</small>";
    if (estSem) h += htmlRazones(estSem.razones);
    /* DEBAJO DEL TEXTO, NO EN LA ESQUINA. Primero lo puse arriba a la derecha
       como en la tarjeta del día, pero esta tarjeta es la estrecha de la
       franja: reservarle 84 px de ancho partía «Sin calibrar» en dos líneas y
       el texto de abajo en cuatro. Aquí lo que sobra es alto —la tarjeta de
       avisos de al lado es más alta y manda—, así que el muñeco va centrado
       debajo y el texto recupera todo el ancho. */
    h += '<span class="sem-animo a-sem-' + animoSem + '"></span>';
    h += "</div>";
    h += '<div class="ent-avisos' + (todosAv.length ? " pulsable" : "") + '"' +
      (todosAv.length ? ' role="button" tabindex="0" data-avisos="1"' : "") + ">" +
      '<span class="et">Avisos · ' + todosAv.length + "</span>";
    if (!todosAv.length) {
      h += '<small class="ok">Nada que atender hoy.</small>';
    } else {
      av.forEach(function (a) { h += htmlAviso(a); });
      /* el contador decía dos porque solo caben dos: el resto vive en la ventana */
      h += '<span class="av-mas">' +
        (todosAv.length > av.length
          ? "y " + (todosAv.length - av.length) +
            (todosAv.length - av.length === 1 ? " aviso más" : " avisos más") + " · tócalo para verlos todos"
          : "Tócalo para verlo con su explicación") + "</span>";
    }
    h += "</div></div>";
    if (estSem && estSem.ofrece && estSem.ofrece.length) h += htmlOfrece(hoy, sem, estSem);

    /* 25-sep-2026: la tarjeta grande de cabecera («Semana 1 · El Plan», fechas,
       días seguidos y el selector) se fue. Carlos: «me parece todo muy grande…
       y no sé si poder moverlo para ver las siguientes semanas». Su información
       vive ahora en UNA línea dentro de «La semana», y sigue a las flechas. */

    /* qué decidió el pase del lunes, y por qué esta semana es la que es */
    h += htmlPaseAplicado(sem);

    /* La tira de la semana va ARRIBA: es el selector de día, y elegir el día
       es lo primero que se hace al entrar. Tenerla al final obligaba a bajar
       toda la pantalla para mirar otro día y volver a subir. */
    var lunes = lunesVista || U.lunesDe(hoy);
    /* 29-sep-2026: LA SEMANA VA LO PRIMERO. Se elige el día arriba y todo lo
       de debajo va con él. Lo que había antes (semáforo, avisos, pase) se
       guarda y se pone detrás, con la tarjeta de salud del día delante. */
    var cabeza = h.slice(volver.length);
    h = volver;
    estiloCargas();
    h += '<div class="tarjeta plf-tarj1"><div class="ent-navsem">' +
      /* «HOY» (3-oct-2026). Carlos: «un botón Hoy para volver rápido a la ficha
         activa». Vuelve a la semana de hoy y abre el día de hoy, venga de otra
         semana o de otro día de ésta. Siempre está, en el mismo sitio; cuando ya
         estás en hoy se ve apagado. */
      '<span class="ent-navizq"><button type="button" class="btn icono" data-semana="-1" title="Semana anterior">‹</button>' +
      '<button type="button" class="btn hoy' + (!lunesVista && (!diaSel || diaSel === hoy) ? " en-hoy" : "") +
        '" data-semhoy="1" title="Volver a la semana de hoy y abrir el día de hoy">Hoy</button></span>' +
      "<h2>" + (lunes === U.lunesDe(hoy) ? "La semana" : U.etiquetaRangoCorto(lunes)) +
        (function () {
          var sx = semanaDe(lunes) || semanaDe(U.sumarDias(lunes, 3));
          var c = sx ? cargaDeSemana(sx) : null;
          if (c === null) return "";
          var pr = proyeccionSemana(lunes), ins = "", cls = "sem-carga";
          if (pr !== null) {
            var bn = bandaCarga(sx.carga || c, pr);
            if (bn) cls += " b-" + bn;
            ins = ' <span class="cierra">\u00b7 cierra ' + pr + "</span>";
          }
          return '<small class="' + cls + '">Carga ' + c +
            (sx.carga ? " de " + sx.carga : "") + ins + "</small>";
        })() + "</h2>" +
      '<span class="ent-navder"><button type="button" class="btn icono" data-semana="1" title="Semana siguiente">›</button></span>' +
      "</div>" +
      (function () {
        var sx = semanaDe(lunes) || semanaDe(U.sumarDias(lunes, 3));
        if (!sx) return "";
        var tx = tallaDe(sx), px = P.plantillas[tx] || {};
        var pasada = sx.hasta < hoy, actual = hoy >= sx.desde && hoy <= sx.hasta;
        return '<div class="ent-semlinea">' +
          '<div class="info"><b>Semana ' + sx.n + " · " + U.esc(String(px.nombre || tx).replace(/^Semana\s+/, "")) + "</b> · " +
            U.etiquetaFecha(sx.desde) + " – " + U.etiquetaFecha(sx.hasta) +
            (sx.nota ? '<span class="nota"> · ' + U.esc(sx.nota) + "</span>" : "") + "</div>" +
          '<div class="ctrl">' +
            (actual ? '<span class="racha-mini"><b>' + racha() + "</b> días seguidos</span>" : "") +
            '<label>va como <select id="ent-talla" data-sem-desde="' + sx.desde + '"' +
              (pasada ? " disabled" : "") + ' title="' + U.esc(px.pie || "") + '">' +
            ["R", "A", "B", "S"].map(function (k) {
              return '<option value="' + k + '"' + (k === tx ? " selected" : "") + ">" +
                U.esc(P.plantillas[k].nombre) + "</option>";
            }).join("") + "</select></label></div></div>";
      })() +
      "";
    /* ---------- LA BANDEJA Y EL TABLERO (24-sep-2026) ----------
       La tira de los siete días pasa a ser el tablero donde se reparten los
       bloques. Arriba, lo que queda por colocar. Se mueve con dos toques: el
       bloque y después el día. */
    /* EL DÍA ABIERTO SE CALCULA AQUÍ, ANTES DE PINTAR LA TIRA. Estaba más
       abajo, así que cuando la tira preguntaba `f === dia` la variable valía
       undefined y la casilla del día elegido NUNCA se marcaba. Fallo viejo,
       visto al probar el tablero. (24-sep-2026.) */
    var dia = (diaSel && semanaDe(diaSel)) ? diaSel : hoy;

    var sueltos = sinColocar(lunes);
    if (bloqueSel) {
      var semMov = semanaDe(bloqueSel.desde), bMov = null;
      if (semMov) (bolsilloDe(semMov) || []).forEach(function (x) { if (x.id === bloqueSel.bid) bMov = x; });
      if (bMov) {
        h += '<div class="bl-moviendo">Moviendo <b>' + U.esc(bMov.t) +
          (bMov.min ? ", " + bMov.min + " min" : "") + "</b>. Toca el día donde lo pones" +
          '<button type="button" class="bl-quitar" data-blq-a="bandeja">dejarlo sin colocar</button>' +
          '<button type="button" class="bl-quitar" data-quitar="' + bloqueSel.desde + ":" + bloqueSel.bid +
            '">no lo voy a hacer…</button>' +
          '<button type="button" class="bl-cancela" data-blq-a="nada">cancelar</button></div>';
      }
    }
    /* LA BANDEJA SIEMPRE ESTÁ  ·  6-oct-2026. Carlos: «tienes que dejar una
       ventana sobre los bloques donde dejar los bloques a retirar... a veces
       sale con todos los bloques vacíos y los ejercicios arriba».

       Antes la bandeja sólo se dibujaba cuando YA había algo suelto, y ahí
       estaba el absurdo: con la semana llena no hay sitio donde soltar, así que
       arrastrar no servía para sacar un bloque de su día. Había que tocarlo y
       usar «dejarlo sin colocar», que es otro camino y no se ve. Ahora la zona
       está siempre, vacía o no, y vale para las dos cosas: sacar arrastrando y
       devolver arrastrando. */
    var semBand = semanaDe(lunes) || (sueltos.length ? sueltos[0].sem : null);
    if (semBand && (bolsilloDe(semBand) || []).length) {
      h += '<div class="bl-bandeja' + (sueltos.length ? "" : " vacia") +
           '"><span class="et">Sin colocar</span><div class="bl-chips">';
      sueltos.forEach(function (x) {
        h += '<button type="button" class="dia-bl' + (x.b.largo ? " largo" : "") +
          (x.b.fam === "fuerza" ? " fuerza" : "") +
          (bloqueSel && bloqueSel.bid === x.b.id ? " elegido" : "") +
          '" draggable="true" data-blq="' + x.sem.desde + ":" + x.b.id + '">' +
          U.esc(x.b.t) + (x.b.min ? " · " + x.b.min + " min" : "") + "</button>";
      });
      if (!sueltos.length) {
        h += '<span class="bl-pista">Arrastra aqu\u00ed lo que quieras sacar de un d\u00eda</span>';
      }
      /* UN TOQUE EN VEZ DE SEIS  ·  1-oct-2026. Cuando una semana se queda con
         los bloques sueltos —pasó esa tarde arreglando los ids— colocarlos uno a
         uno son seis o siete toques. Este botón aplica el reparto automático a la
         semana entera y luego él retoca lo que no le cuadre, que es como eligió
         que funcionara el tablero desde el principio. */
      if (sueltos.length) {
        h += '<button type="button" class="bl-quitar" data-repartir="' +
             U.esc(sueltos[0].sem.desde) + '">Repartirlos por m\u00ed</button>';
      }
      h += "</div></div>";
    }
    h += '<div class="ent-semana">';
    for (var i = 0; i < 7; i++) {
      var f = U.sumarDias(lunes, i), fd = U.desdeISO(f), semF = semanaDe(f);
      var ssTodas = semF ? (sesionesDe(f, semF, tallaDe(semF)) || []) : [];
      var ss = sinDiaria(ssTodas);
      /* Cuatro estados, y el color dice de qué habla cada uno:
         ámbar claro = fuera del plan, no hay nada que juzgar (los días
         anteriores al 18 de septiembre); verde = día terminado y cumplido;
         rojo = día terminado sin cumplir; azul = lo vigente y lo que viene.
         Hoy se queda azul aunque ya esté hecho: todavía está corriendo. */
      var cumplido = semF && diaCumplido(f, semF, tallaDe(semF));
      /* ÁMBAR: el día pasó sin cumplirse pero todavía quedan días hábiles donde
         meter lo que falta. Rojo solo cuando ya no hay dónde. (Carlos, 24-sep.) */
      var resc = (semF && f < hoy && !cumplido) ? estadoRescate(semF, f) : null;
      var noHab = noHabilDe(f);
      var estadoDia = !semF ? "fuera"
        : (noHab ? "nohabil"
        : (f > hoy ? "pend" : (f === hoy ? "pend"
        : (cumplido ? "ok" : (resc && resc.estado === "ambar" ? "ambar" : "fallo")))));
      var ok = (estadoDia === "ok") || (f === hoy && cumplido);

      /* EL MUÑECO OCUPA EL SITIO DEL PUNTO, NO UNO NUEVO  ·  26-sep-2026.
         Primer intento: ponerlo en el hueco entre el punto y la carga, como
         él lo pidió. Medido en el banco: en el portátil sobran 80 px, pero en
         un móvil de 430 quedan 25 y en uno de 360 solo 8 — y al meterlo, el
         «13 (18)» se partía en dos líneas y la casilla crecía. Peor que antes.

         Y mirándolo bien, sobraba una cosa: el punto y el muñeco dicen LO
         MISMO, y encima el fondo de la casilla ya está teñido (verde cumplido,
         ámbar a tiempo, rojo fallado). O sea que el punto repetía por tercera
         vez un dato que ya estaba dos veces. Quitarlo no pierde nada y el
         muñeco entra sin robarle un píxel al número. */
      var cDia = (semF && !noHab) ? cargaDeDia(f) : null;
      var gDia = (semF && !noHab && f <= hoy) ? cargasDia(f, ss) : null;
      var anDia = (semF && !noHab) ? animoDia(f, cDia || 0, gDia, ss, f === hoy, f > hoy) : "";

      h += '<div class="ent-dia ' + estadoDia + (f === hoy ? " hoy" : "") + (f === dia ? " sel" : "") + (ok ? " ok" : "") +
        '" data-dia="' + f + '" role="button" tabindex="0">' +
        /* LA CABECERA, EN DOS COLUMNAS como el pie: fecha a la izquierda y NO DISP
           a la derecha. Antes la × iba en posición absoluta sobre la esquina y en
           el móvil se comía la fecha. (Carlos, 24-sep-2026: «en el móvil se ven
           juntos».) */
        '<span class="cab"><span class="fecha">' +
        '<span class="d">' + DIA_CORTO[fd.getDay()] + '</span><span class="f">' + fd.getDate() + "</span></span>" +
        /* NO DISP, EN LA TIRA  ·  24-sep-2026. Estaba en la ficha del día y Carlos
           lo dijo claro: «debería salir en La Semana… más fácil de encontrar que
           donde está». Un toque marca, otro desmarca. El motivo se afina luego en
           la ficha del día, que no hace falta elegirlo para marcarlo. */
        (semF ? '<button type="button" class="dia-nd' + (noHab ? " puesto" : "") +
          '" data-nd="' + f + '" title="' + (noHab ? "Volver a d\u00eda h\u00e1bil" : "Marcar como no disponible") +
          '"><b>\u00d7</b><span>no disp</span></button>' : "") +
        "</span>" +
        '<span class="q' + (ss.length && ss[0].bid ? " bloques" : "") + '">' +
        (noHab ? U.esc(nombreNoHabil(noHab.m))
        : (!semF ? "—" : (!ss.length ? "descanso"
          : (ss[0].bid
            ? ss.map(function (s, i) {
                /* un bloque QUITADO con motivo se ve tachado: sigue ahí, cuenta como
                   no hecho, y se nota de un vistazo que no fue un olvido */
                var quit = semF && s.bid ? quitadoDe(semF, s.bid) : null;
                /* HECHO: lo dice `sesionHecha`, que ya mira las dos vías —la
                   actividad del reloj que empareja y pasa del umbral, o la
                   casilla marcada a mano— y respeta el «no» cuando lo pusiste.
                   El índice es el de la lista SIN la movilidad diaria, que va
                   la última, así que coincide con el que guarda las marcas.
                   Un bloque quitado no se pinta hecho aunque hubiera actividad:
                   el tachado manda. */
                var hecho = !quit && sesionHecha(f, s, i);
                return '<button type="button" class="dia-bl' + (s.largo ? " largo" : "") +
                  (quit ? " quitado" : "") + (hecho ? " hecho" : "") +
                  (s.fam === "fuerza" ? " fuerza" : "") +
                  (bloqueSel && bloqueSel.bid === s.bid && bloqueSel.desde === semF.desde ? " elegido" : "") +
                  '" draggable="true" data-blq="' + semF.desde + ":" + s.bid + '">' +
                  (hecho ? "✓ " : "") + U.esc(cortoBloque(s)) + "</button>";
              }).join("")
            : U.esc(ss.map(function (s) { return s.t.split(":")[0].split(",")[0]; }).join(" · ")))))) +
        '</span>' + movDeDia(f, ssTodas, noHab) + agendaDeDia(f) +
        '<span class="pie"><span class="p"></span>' +
        (anDia ? '<span class="animo a-' + anDia + '" title="' +
                   U.esc(ANIMO_TITULO[anDia] || "") + '"></span>' : "") +
        (function () {
          if (!semF || noHab) return "";
          /* PREVISTO (HECHO), CON LA BANDA DEL ±10 %  ·  26-sep-2026.
             Carlos: «se podría poner entre paréntesis lo hecho de verdad con un
             color sobre si se ha alcanzado el objetivo (verde) no se ha llegado
             (rojo) o se ha sobrepasado (morado)».

             HOY NO SE PINTA ROJO. El día todavía está corriendo, y decirle a
             media tarde que va corto es ruido: solo se colorea cuando ya
             alcanzó o pasó, o cuando el día terminó. */
          /* ya calculados arriba, para el muñeco: no se repite el trabajo */
          var c = cDia, g = gDia;
          var hayFuerza = false;
          ss.forEach(function (x) { if (x.fam === "fuerza") hayFuerza = true; });
          var piezas = [];

          if (c !== null) {
            if (!c && hayFuerza && !(g && g.hecho)) {
              /* UN «0 CARGA» EN UN DÍA QUE ENTRENASTE ES MENTIRA POR OMISIÓN
                 (25-sep-2026). La fuerza no puntúa —decidido por él, y la rampa
                 se calculó sin ella—, así que el cero es correcto; lo que se
                 arregla es lo que se lee. */
              piezas.push('<span class="dc solo-fuerza" title="La fuerza no puntúa en la carga: ' +
                'se cuenta por sesiones hechas o no hechas."><i>fuerza</i></span>');
            } else {
              var cls = "dc", ins = "", prev = String(c);
              if (g && (f < hoy || g.hecho > 0)) {
                var bn = bandaCarga(c, g.hecho);
                if (f === hoy && bn === "bajo") bn = "";
                if (bn) cls += " b-" + bn;
                /* lo PREVISTO pasa a gris y lo HECHO se lleva el peso y el
                   color: los dos números en negrita del mismo tamaño se leían
                   como un borrón. */
                prev = '<span class="prev">' + c + "</span>";
                ins = " <em>(" + g.hecho + ")</em>";
              }
              piezas.push('<span class="' + cls + '"><b>' + prev + ins + "</b><i>carga</i></span>");
            }
          }
          /* la carga extra va APARTE y nunca se suma al previsto: es lo que se
             movió fuera del plan, y mezclarla falsearía el seguimiento. */
          /* EL EXTRA ES PASEOS + FUERZA  ·  5-oct-2026. Carlos sumaba la casilla
             y no le cuadraba con el total de Mis Avances: la fuerza puntuaba en
             el total pero aquí no salía en ningún sitio. «En el tablero pon el
             extra como la suma de los dos: paseos y fuerza». Solo cambia lo que
             se enseña: el aviso del día y la carga extra siguen con los paseos. */
          var exT = g ? (g.extra || 0) + (g.fuerza || 0) : 0;
          if (exT > 0) {
            var exPartes = [];
            if (g.extra > 0) exPartes.push("paseos " + g.extra);
            if (g.fuerza > 0) exPartes.push("fuerza " + g.fuerza);
            piezas.push('<span class="dc extra" title="Fuera del plan: ' + exPartes.join(" + ") +
              '. No cuenta para la rampa; s\u00ed en la carga total."><b>+' + exT + "</b><i>extra</i></span>");
          }
          /* LA BARRA DEL CANTO. Lo que se ve antes de leer ningún número. */
          if (g && c > 0 && (f < hoy || g.hecho > 0)) {
            var bb = bandaCarga(c, g.hecho);
            if (f === hoy && bb === "bajo") bb = "";
            piezas.push('<span class="barra-carga' + (bb ? " b-" + bb : "") + '"><i style="width:' +
              Math.min(100, Math.round((g.hecho / c) * 100)) + '%"></i></span>');
          }
          return piezas.join("");
        })() + "</span></div>";
    }
    h += "</div>";
    /* LA LEYENDA. Sin ella los colores son un acertijo: Carlos pidió «mejorar
       la visibilidad» y un código de color que nadie explica no es información,
       es decoración. (26-sep-2026.) */
    h += '<p class="leyenda-carga"><b>Carga: prevista (hecha).</b>' +
      '<span><u class="v"></u>en su sitio</span>' +
      '<span><u class="r"></u>por debajo</span>' +
      '<span><u class="m"></u>por encima</span>' +
      '<span><u class="a"></u>fuera del plan</span>' +
      "<span>margen del 10 %</span></p>";
    h += '<p class="nota-peque" style="margin-top:6px">' + U.esc(P.suelo) + "</p>";
    /* EL PLANIFICADOR DEL DÍA (7-oct-2026): el balance, la salida y los avisos
       pasan a 2/3 del ancho y el planificador ocupa el 1/3 derecho. En el móvil
       el planificador no se pinta: sale el botón, que lo abre para mirar. */
    h += botonPlanificador(dia);
    h += "</div>";
    /* 29-sep-2026, orden pedido por Carlos: la semana, el semáforo y Hoy
       (sesiones, medidas, lo que ha afectado), la medicación, Esta mañana con
       la revisión, lo que estoy midiendo y lo que ha pasado esta semana.

       FILAS DE 60 px  ·  7-oct-2026. Carlos: «y si el bloque semáforo pasa a
       2/3 y se usa ese hueco para el planificador haciendo las filas más
       altas?», y eligió 60 px por hora. Para eso la tarjeta de la semana se
       parte en dos: la tira y la leyenda siguen a todo el ancho; debajo, la
       columna de 2/3 lleva el balance, la salida y los avisos (en su tarjeta)
       y detrás el semáforo, los avisos de salud y el pase del lunes, que antes
       iban a todo el ancho. El planificador ocupa el 1/3 de al lado, ahora
       bastante más alto. El orden de lectura no cambia, y en el móvil las dos
       tarjetas se juntan y se ve como antes. */
    var bajoTira = fichaBalanceSemana(lunes) + fichaSalida(lunes) + panelAmbar(lunes) +
      panelAvisos(lunes) + panelCargaExtra(lunes);
    h += '<div class="plf-fila"><div class="plf-izq">';
    if (bajoTira) h += '<div class="tarjeta plf-tarj2">' + bajoTira + "</div>";
    h += cabeza;
    h += "</div>" + cajaPlanificador(dia) + "</div>";

    /* el día abierto: hoy, o el que se haya pulsado en la tira de la semana.
       Se calculó arriba, antes de la tira, para que la casilla salga marcada. */
    var semDia = semanaDe(dia) || sem, tallaDia = tallaDe(semDia);
    var d = U.desdeISO(dia), esHoy = (dia === hoy);
    var titulo = esHoy
      ? "Hoy, " + DIA_LARGO[d.getDay()] + " " + U.etiquetaFecha(dia)
      : DIA_LARGO[d.getDay()].charAt(0).toUpperCase() + DIA_LARGO[d.getDay()].slice(1) + " " + U.etiquetaFecha(dia);

    /* EL MUÑECO GRANDE  ·  26-sep-2026.
       Carlos, sobre una captura con el hueco rodeado: «¿y si en el móvil el
       muñeco saliese en el hueco amarillo?». Y tiene razón: en la casilla de
       la tira caben 22 píxeles y ahí no hay dibujo que valga, pero al lado del
       título del día abierto sobran 120 en el portátil y 90 en el móvil. Es
       donde un dibujo con detalle se puede ver de verdad.

       El pequeño de la tira y el grande de aquí son EL MISMO fichero: uno solo
       que hay que generar, y escala. Por eso el fondo cuelga de la clase de
       estado y no del sitio donde se pinta. */
    var ssAbierto = ssDe(dia);
    var anAbierto = animoDia(dia, cargaDeDia(dia) || 0,
                             dia <= hoy ? cargasDia(dia, ssAbierto) : null,
                             ssAbierto, dia === hoy, dia > hoy);
    /* DOS COLUMNAS EN EL BLOQUE DEL DÍA  ·  26-sep-2026.
       Carlos: «¿puedes dividir en 2 columnas el bloque del día, para dejar el
       muñeco a la derecha centrado en el bloque?». Antes iba en posición
       absoluta sobre la esquina del título, que es un apaño: el dibujo quedaba
       pegado arriba y el texto tenía que reservarle ancho a mano con un
       padding. Con dos columnas de verdad, el muñeco se centra solo respecto a
       lo que haya —una sesión o cuatro— y el texto usa el ancho que le sobra
       sin que nadie calcule nada. */
    /* QUE SE VEA QUE NO ES HOY  ·  26-sep-2026.
       Carlos abrió el lunes 21 sin darse cuenta y echó en falta el gemelo y la
       grasa, que ese día aún no medía. Tenía razón el enfado: la ficha de un
       día pasado se parecía demasiado a la de hoy —cambiaba el título y poco
       más—. Su idea: «marcar el día con un color relacionado en cómo acabó».

       Así que la marca no es solo «esto no es hoy»: lleva el color de cómo
       terminó ese día, el mismo de la tira y de la leyenda, para que la ficha
       diga de un vistazo dónde estás y qué pasó. */
    var marcaDia = "", textoMarca = "";
    if (dia !== hoy) {
      if (dia > hoy) { marcaDia = "futuro"; textoMarca = "Día por venir"; }
      else if (noHabilDe(dia)) { marcaDia = "nohabil"; textoMarca = "Día pasado · no disponible"; }
      else {
        var comoAcabo = { "en-su-sitio": ["dentro", "en su sitio"],
                          "pasado": ["alto", "por encima"],
                          "corto": ["bajo", "por debajo"],
                          "fuerza": ["fuerza", "día de fuerza"],
                          "descanso": ["nohabil", "descanso"] }[anAbierto];
        marcaDia = comoAcabo ? comoAcabo[0] : "nohabil";
        textoMarca = "Día pasado" + (comoAcabo ? " · " + comoAcabo[1] : "");
      }
    }
    h += '<div class="tarjeta dia-abierto' + (marcaDia ? " otro-dia d-" + marcaDia : "") +
      '"><h2>' + titulo +
      (textoMarca ? '<span class="chip-dia">' + U.esc(textoMarca) + "</span>" : "") +
      "</h2>" + '<div class="dia-cab"><div class="dia-cab-txt">';
    if (!esHoy) h += '<button type="button" class="ent-volver" data-dia="' + hoy + '">‹ volver a hoy</button>';

    /* MARCAR EL DÍA COMO NO HÁBIL. Va aquí, en la ficha del día abierto, y no en la
       casilla de la tira: en el móvil la casilla ya tiene un toque para abrir el
       día y otro para soltar un bloque, y un tercero sería un campo de minas. */
    var nh = noHabilDe(dia);
    if (nh) {
      /* Marcado ya está (con la × de la tira): aquí solo se afina EL PORQUÉ, que es
         lo único que hace falta pensar. Los motivos son etiquetas y no cambian
         ningún cálculo. */
      h += '<div class="nohab-caja puesto"><b>Día no disponible</b>' +
        '<span class="nota-peque">Cuenta como descanso, no como incumplido. Su carga ya está repartida en los días que quedan.' +
        (nh.m === "viaje" ? " De viaje no se pide nada esa mañana: ni tensión, ni ECG, ni peso, ni medidas." : "") + "</span>" +
        '<div class="nohab-bot">';
      MOTIVOS_NOHABIL.forEach(function (m) {
        h += '<button type="button" class="sal-hora' + (nh.m === m.id ? " elegido" : "") +
          '" data-nohabil="' + dia + ":" + m.id + '">' + U.esc(m.n) + "</button>";
      });
      h += '<button type="button" class="sal-hora" data-nohabil="' + dia + ':">Vuelve a estar disponible</button>';
      h += "</div></div>";
    }

    var ses = sesionesDe(dia, semDia, tallaDia), filas = [];
    /* El orden de pintar. Desde el 5-oct-2026 ninguna sesión llega con
       `ligada` —la movilidad es una fila diaria suelta— y este bucle deja la
       lista en su orden natural; se conserva porque sigue siendo el sitio
       donde colocar una sesión que deba pintarse junto a otra. El índice `i`
       es siempre el de la lista, que es con el que se guardan las marcas. */
    var orden = [];
    ses.forEach(function (s, i) {
      if (s.ligada) return;
      ses.forEach(function (o, j) { if (o.ligada && o.ligada === (s.bid || ("k" + i))) orden.push(j); });
      orden.push(i);
    });
    ses.forEach(function (s, i) { if (s.ligada && orden.indexOf(i) < 0) orden.push(i); });
    orden.forEach(function (i) {
      var s = ses[i];
      var id = s.mid || ("s" + i);
      var m = s.diaria ? marcaDiariaMov(dia) : marcaDe(dia, id);
      var v = valorMarca(m), reloj = relojPara(dia, s);
      var aMano = sinReloj(s);
      var tarde = (!aMano && v === "no") ? desmienteAlNo(dia, s, m) : null;
      var porElReloj = (!aMano && v !== true && (v !== "no" || tarde) && !!reloj);
      var ayuda;
      if (aMano) {
        ayuda = (v === true ? "Marcada. " : "") + (P.textoSinReloj || "El reloj no mide esto: la marcas tú.");
      } else if (tarde) {
        /* la habías dado por no hecha y luego saliste: manda el dato */
        ayuda = "La habías marcado como no hecha, pero después el reloj midió " + tarde.min +
          " min de «" + tarde.nombre + "». Cuenta como hecha.";
      } else if (porElReloj) {
        ayuda = "El reloj midió " + reloj.min + " min de «" + reloj.nombre + "». Si no la hiciste, desmárcala y se queda desmarcada.";
      } else if (v === "no") {
        ayuda = "La has marcado como no hecha.";
      } else if (v === true) {
        ayuda = "La has marcado a mano.";
      } else {
        ayuda = s.grande ? P.diaGrande.aviso : P.textos.auto;
      }
      filas.push({
        id: id, nombre: s.t + (s.min ? " · " + s.min + " min" : ""),
        hecho: sesionHecha(dia, s, i), ayuda: ayuda,
        sello: porElReloj ? "reloj" : "",
        /* 1-oct-2026, Carlos: «cuando hago una actividad por el reloj se tacha…
           pero no puedo acceder a la ficha más que saliendo a actividades y
           buscarla». La actividad que la dio por hecha, para ir a su ficha. */
        actId: (tarde && tarde.id) || ((porElReloj || v !== "no") && reloj && reloj.id) || null,
        /* sin este enlace no hay forma de volver a «sin marca», que es el único
           estado en el que decide el reloj: marcar guarda true, desmarcar
           guarda «no», y no había tercera posición */
        /* en las que el reloj no mide, «que decida el reloj» sería dejarla sin
           decidir para siempre: no se ofrece */
        borrable: (!aMano && (v === true || v === "no")) ? id : null,
        guia: guiaDeSesion(s.t),
        /* Si la sesión del plan es una de las dos de fuerza, la fila lleva
           enlace a su ficha: qué ejercicios, con qué peso y el vídeo. Es el
           salto que faltaba entre «hoy toca Fuerza A» y saber qué hacer. */
        rutina: rutinaDeTexto(s.t),
        /* 16-nov-2026, Carlos: «la pastilla luego aparece en el plan del día,
           ese es el sitio… puede haber un botón de ver la ficha, igual que
           aparece después de hecho». La sesión de Zwift que le toca, para
           poder enseñar su perfil ANTES de pedalearla. */
        prev: zwiftDeSesion(s, dia)
      });
    });
    tareasDelDia(dia).forEach(function (t) {
      filas.push({ id: t.id, nombre: t.nombre, ayuda: t.ayuda, hecho: marcado(dia, t.id),
        sello: t.sello, claseSello: t.claseSello });
    });

    if (!filas.length) {
      h += '<p class="nota-peque">' + U.esc(P.textos.sinSesion) + "</p>";
    } else {
      h += '<ul class="ent-lista">';
      filas.forEach(function (f) {
        h += '<li><label class="ent-item' + (f.hecho ? " hecho" : "") + '">' +
          '<input type="checkbox" data-check="' + f.id + '"' + (f.hecho ? " checked" : "") + ">" +
          '<span class="txt"><b>' + U.esc(f.nombre) +
            (f.sello ? '<span class="ent-sello ' + (f.claseSello || "") + '">' + U.esc(f.sello) + "</span>" : "") +
            (f.guia ? '<button type="button" class="ent-comose" data-sesion-guia="' + f.guia.id +
              '">cómo se hace</button>' : "") +
            (f.rutina ? '<button type="button" class="ent-comose" data-ver-rutina="' + f.rutina +
              '">ver la rutina</button>' : "") +
            (f.actId && f.hecho ? '<button type="button" class="ent-comose" data-ver-actividad="' + U.esc(f.actId) +
              '">ver la ficha</button>' : "") +
            (f.prev && !f.hecho ? '<button type="button" class="ent-comose" data-ver-previsto="' + U.esc(f.prev) +
              '">ver la ficha</button>' : "") +
          "</b>" + (f.ayuda ? "<small>" + U.esc(f.ayuda) +
            (f.borrable ? ' <button type="button" class="ent-soltar" data-soltar="' + f.borrable +
              '">que decida el reloj</button>' : "") + "</small>" : "") + "</span></label></li>";
      });
      h += "</ul>";
    }

    /* LO QUE HICISTE FUERA DEL PLAN  ·  27-sep-2026.
       Carlos: «las dos cosas de bicicleta que he hecho de más no aparecen en la
       hoja del plan, ha cogido la carga, pero no se ve en ningún sitio».
       La lista de arriba solo enseña SESIONES del plan; una actividad que no
       empareja con ninguna sumaba su carga (la bici cuenta entera) sin dejar
       rastro de qué era. Aquí se enseña cada una, con sus minutos y su carga,
       y diciendo dónde cuenta: en lo hecho (bici, correr), como extra
       (caminar y demás) o en ninguna (fuerza, movilidad). */
    if (dia <= hoy) {
      var empA = emparejaDia(dia, ssAbierto), sueltas = [];
      empA.act.forEach(function (a, j) { if (!empA.usado[j]) sueltas.push(a); });
      if (sueltas.length) {
        h += '<p class="ent-fuera-tit">Además hiciste</p><ul class="ent-lista ent-fuera">';
        sueltas.forEach(function (a) {
          var esf = Math.round(Number(a.esf || 0));
          var R = P.caminataCuenta, nueva = R && dia >= R.desde;
          var donde = FAM_SIN_CARGA[a.fam] ? "no puntúa en la carga"
            : (FAM_ENTERAS[a.fam] ? "suma en lo hecho"
            : (a.fam === "caminar" && nueva
                ? (caminataCuenta(dia, a, false)
                    ? "suma en lo hecho (" + (a.pulso >= R.pulsoMin ? "pulso " + Math.round(a.pulso) : "montaña") + ")"
                    : "paseo de relax: no puntúa" + (a.pulso ? " (pulso " + Math.round(a.pulso) + ", entreno desde " + R.pulsoMin + ")" : ""))
                : "carga extra, fuera del plan"));
          h += '<li><span class="ent-item"><span class="txt"><b>' + U.esc(a.nombre || a.fam || "Actividad") +
            "</b><small>" + Math.round(a.min || 0) + " min" +
            (esf ? " · carga " + esf : "") + " · " + donde + "</small></span></span></li>";
        });
        h += "</ul>";
      }
    }

    /* cierra la columna del texto y entra el muñeco, centrado en el bloque */
    h += "</div>" +
      (anAbierto ? '<span class="animo-grande a-' + anAbierto + '" title="' +
        U.esc(ANIMO_TITULO[anAbierto] || "") + '"></span>' : "") + "</div>";

    /* Las medidas van en dos grupos: las que el método pide HOY, que son las
       obligatorias, y el resto, que están ahí por si te apetece medir.
       La fecha del día abierto es la que se guarda. */
    var tocanHoy = [];
    // 29-oct-2026 (Carlos): fuera «Las demás» — ya no se enseñan medidas sueltas
    // «por si apetece»; solo las que tocan hoy.
    P.medidas.forEach(function (m) {
      if (tocaMedida(m, dia)) { tocanHoy.push(m); return; }
      /* EL ECG QUE LLEGÓ SIN QUE TOCARA  ·  11-nov-2026
         Carlos: «el pulso del ECG debería estar como en los ECG sentado». El 29 de
         octubre él mismo sacó el miércoles de la lista, porque la prueba ortostática
         de ese día acaba con tres minutos sentado que YA cuentan como el ECG del día.
         Pero al sacarlo de la lista se fue también la casilla, así que ese pulso
         existía y no se veía en ningún sitio.
         Ahora la casilla sale cualquier día en que HAYA un ECG, toque o no. Los días
         que no toca y no hay, no aparece: no se vuelve a pedir lo que él quitó, solo
         se enseña lo que ya está medido. */
      if (m.auto === "ecg" && ecgDelDia(dia)) tocanHoy.push(m);
    });

    /* 29-sep-2026: verde = llega sola (correo o intervals); amarillo = a mano. */
    var LLEGAN = { peso: 1, grasa: 1, sistolica: 1, diastolica: 1, pulso: 1, ecg: 1 };
    /* LA GRASA DE LA BÁSCULA  ·  4-oct-2026. Carlos: «¿la grasa corporal llega
       sola? hoy me he dado cuenta de que no estaba». Llegaba —la báscula la
       manda cada mañana a salud.json—, pero esta casilla sólo leía lo tecleado
       a mano: se pintaba en verde («llega sola») y se quedaba vacía. El peso no
       fallaba porque la app lo copia a su histórico al cargar; la grasa no se
       copiaba a ningún sitio. Ahora la casilla mira también salud.json: lo
       tecleado ese día manda; si no hay, lo de la báscula de ese día. */
    var DE_SALUD = { grasa: 1 };
    function deBascula(id, iso) {
      if (!DE_SALUD[id]) return null;
      var s = ultimoDeSalud(id, iso);
      return s && s.f === iso ? s : null;
    }
    function claseOrigen(m) { return LLEGAN[m.id] ? " llega" : " amano"; }
    function pintaMedida(m) {
      /* el ECG no se teclea: la casilla dice si ha llegado y con qué pulso */
      if (m.auto === "ecg") {
        var re = ecgDelDia(dia), tocaE = tocaMedida(m, dia);
        return '<label class="ent-medida' + claseOrigen(m) + (re ? " puesta" : "") + (tocaE ? " toca" : "") + '">' +
          "<span>ECG (" + m.unidad + ")" +
            '<button type="button" class="ent-ver" tabindex="-1" data-historia="ecgFc" title="Ver histórico" aria-label="Ver histórico del ECG">' +
            ICONO_GRAF + "</button>" +
            /* v527: el papel de ese ECG, junto al icono del histórico (dentro del título, que es donde cabe) */
            (re && re.fuente === "propio" ? '<button type="button" class="ent-ver" tabindex="-1" data-ecg-papel-id="' + U.esc(re.id) +
              '" title="Ver en papel y marcar para cardiología" aria-label="Ver este ECG en papel">' + (enCardio(re.id) ? "★" : "📄") + "</button>" : "") +
            "</span>" +
          '<input type="text" readonly tabindex="-1" value="' + (re && re.fc ? Math.round(re.fc) : "") + '"' +
            ' placeholder="' + (re ? "—" : "llega solo") + '">' +
          "<small>" + (re ? (re.revisar ? "con ruido · repítelo"
                                : re.orto ? "prueba ortostática a las " + U.esc(re.h) + " · fuera de la serie sentado"
                                : "hecho a las " + U.esc(re.h) +
                                  (re.fuente === "propio" ? " · QTc " + Math.round(re.qtc) + " · " + re.prematuros +
                                   (re.prematuros === 1 ? " adelantado" : " adelantados") : ""))
            : ((dia >= ECG_PROPIO_DESDE ? SensorLogger : Ecg).estado === "cargando" ? "mirando…"
               : dia >= ECG_PROPIO_DESDE ? "Sensor Logger sentado, por Gmail" : "mándalo por correo")) + "</small>" +
          "</label>";
      }
      var v = valorDe(dia, m.id);
      var puesta = (v !== null && v !== undefined && v !== "");
      var bas = puesta ? null : deBascula(m.id, dia);
      if (bas) { v = bas.v; puesta = true; }
      var ult = puesta ? null : ultimoValor(m.id, dia);
      if (!puesta && DE_SALUD[m.id]) {
        var us = ultimoDeSalud(m.id, dia);
        if (us && (!ult || us.f >= ult.f)) ult = { v: us.v, f: us.f };
      }
      var toca = tocaMedida(m, dia);
      /* la tensión del aparato: si no has tecleado nada, la media de la mañana */
      var auto = null;
      if (!puesta && TENS_CAMPO[m.id]) {
        var tm = tensionManana(dia);
        if (tm && tm[TENS_CAMPO[m.id]] != null) {
          auto = tm; v = tm[TENS_CAMPO[m.id]]; puesta = true;
        } else {
          var ut = ultimaTensionManana(dia);
          if (ut && ut.m && ut.m[TENS_CAMPO[m.id]] != null && (!ult || ut.f >= ult.f))
            ult = { v: ut.m[TENS_CAMPO[m.id]], f: ut.f };
        }
      }
      var dec = (m.paso && m.paso < 1) ? 1 : 0;
      return '<label class="ent-medida' + claseOrigen(m) + (puesta ? " puesta" : "") + (toca ? " toca" : "") + '">' +
        "<span>" + U.esc(m.nombre) + " (" + m.unidad + ")" +
          (defHistoria(m.id) ? '<button type="button" class="ent-ver" tabindex="-1" data-historia="' + m.id +
            '" title="Ver histórico" aria-label="Ver histórico de ' + U.esc(m.nombre) + '">' + ICONO_GRAF + "</button>" : "") +
        "</span>" +
        (m.texto
          ? '<input type="text" inputmode="numeric" placeholder="128/82" data-medida="' + m.id + '" value="' + U.esc(puesta ? v : "") + '">'
          : '<input type="number" step="' + m.paso + '" min="' + m.min + '" max="' + m.max + '"' +
            (ult ? ' placeholder="' + ult.v + '"' : "") +
            ' data-medida="' + m.id + '" value="' + (puesta ? v : "") + '">') +
        '<small>' + (bas ? "de la báscula" : auto ? "media del tensiómetro · " + auto.n + (auto.n === 1 ? " toma" : " tomas") +
              " (" + (auto.h1 === auto.h2 ? auto.h1 : auto.h1 + "–" + auto.h2) + ")"
          : puesta ? "anotado hoy"
          : (ult ? "último " + num(ult.v, dec) + " · " + U.etiquetaFecha(ult.f) : "sin medir todavía")) + "</small>" +
        "</label>";
    }

    /* EL IMC, AL LADO DEL PESO  ·  4-oct-2026. Carlos: «al lado del peso del día
       aparezca una casilla igual con el IMC (como calculado)». No se teclea: sale
       del peso del día y de la altura del perfil (kg / m²). Si ese día no hay
       pesada, el del último peso, diciendo de cuándo. La categoría es la de la
       OMS, solo como referencia. */
    function pintaImc() {
      var alt = Number((A.estado.perfil || {}).altura) || 0;
      if (!alt) return "";
      var kg = pesoDe(dia), deCuando = null;
      if (kg == null) { var up = ultimoValor("peso", dia); if (up) { kg = up.v; deCuando = up.f; } }
      var imc = kg ? kg / Math.pow(alt / 100, 2) : null;
      var cat = !imc ? "" : imc < 18.5 ? "bajo peso" : imc < 25 ? "normal" : imc < 30 ? "sobrepeso" :
                imc < 35 ? "obesidad I" : imc < 40 ? "obesidad II" : "obesidad III";
      return '<label class="ent-medida llega' + (imc && !deCuando ? " puesta" : "") + '">' +
        "<span>IMC (kg/m²)</span>" +
        '<input type="text" readonly tabindex="-1" value="' + (imc && !deCuando ? num(imc, 1) : "") + '"' +
          ' placeholder="' + (imc ? num(imc, 1) : "—") + '">' +
        "<small>" + (imc ? "calculado · " + cat + (deCuando ? " · peso del " + U.etiquetaFecha(deCuando) : "")
                         : "sin peso todavía") + "</small>" +
        "</label>";
    }

    if (P.medidas.length) {
      /* la ayuda, antes de las casillas: se lee antes de medir, no después */
      h += '<button type="button" class="ent-ayuda" data-guia="*">' +
        '<span class="i">?</span>' +
        '<span class="t"><b>Ayuda: cómo se mide cada cosa</b>' +
        "<small>Cintura, cuello, tensión, ECG, tobillo, peso… y cómo funciona esta pantalla</small></span>" +
        '<span class="v">›</span></button>';
      /* EL SUEÑO, ARRIBA Y CORREGIBLE  ·  10-nov-2026
         Carlos: «no debería estar arriba, en hoy toca medir, que aparezcan las
         horas que marca el reloj y yo ahí pueda corregirlo». Tenía razón: el
         botón estaba abajo, en «Lo que estoy midiendo», que es la tarjeta de lo
         que mide ÉL. El sueño llega solo y lo que hace falta es repasarlo donde
         se repasa el día, junto al peso, la tensión y el ECG.
         Va siempre, haya medidas que tocan o no: se duerme todos los días. */
      function pintaSueno() {
        var sc = suenoCorregido(dia), v = valorDia("sueno_min", dia);
        var txt = hhmm(v) || "";
        var pie = sc != null
          ? "corregido a mano" + (sc !== v ? "" : "") +
            ((A.estado.suenoCorregido[dia] || {}).nota ? " · " + U.esc((A.estado.suenoCorregido[dia] || {}).nota) : "")
          : (v != null ? "del reloj, por intervals" : "todavía no ha llegado");
        return '<label class="ent-medida llega' + (v != null ? " puesta" : "") + '">' +
          "<span>Sueño de anoche" +
            '<button type="button" class="ent-ver" tabindex="-1" data-sueno-corr="' + dia +
              '" title="Corregir a mano" aria-label="Corregir el sueño a mano">\u270E</button>' +
            (sc != null ? '<button type="button" class="ent-ver" tabindex="-1" data-sueno-quitar="' + dia +
              '" title="Volver al dato del reloj" aria-label="Volver al dato del reloj">\u21BA</button>' : "") +
            "</span>" +
          '<input type="text" readonly tabindex="-1" value="' + U.esc(txt) + '"' +
            ' placeholder="' + (v != null ? "—" : "llega solo") + '">' +
          "<small>" + pie + "</small>" +
          "</label>";
      }
      var filaSueno = pintaSueno();

      if (tocanHoy.length || filaSueno) {
        var faltan = 0;
        tocanHoy.forEach(function (m) {
          if (m.auto === "ecg") { if (!ecgDelDia(dia)) faltan++; return; }
          var v = valorDe(dia, m.id);
          if ((v === null || v === undefined || v === "") && deBascula(m.id, dia)) return;
          if (TENS_CAMPO[m.id] && (v === null || v === undefined || v === "")) {
            var tmF = tensionManana(dia);
            if (tmF && tmF[TENS_CAMPO[m.id]] != null) return;
          }
          if (v === null || v === undefined || v === "") faltan++;
        });
        h += '<h3 class="ent-subt">Hoy toca medir' +
          '<span class="ent-cuenta">' + (faltan === 0 ? "todas anotadas" : faltan + " sin anotar") + "</span></h3>";
        h += '<p class="ent-origen"><span><u class="llega"></u>llega sola, por correo o de la báscula</span>' +
          '<span><u class="amano"></u>la apuntas tú</span></p>';
        h += '<div class="ent-medidas obligatorias">';
        h += filaSueno;
        tocanHoy.forEach(function (m) { h += pintaMedida(m); if (m.id === "peso") h += pintaImc(); });
        h += "</div>";
      }
      h += htmlObs(dia);
      /* 29-sep-2026: el CSV del tensiómetro ya no se importa aquí. Llega por
         correo y la recogida lo sube a datos/tension.json. htmlImportarTension
         se queda escrita por si algún día hace falta volver. */
    }
    h += "</div>";

    h += htmlRecordatorios(dia);            // v549: congelador, carne picada, agenda y notas del día
    h += htmlMedicacionDia(dia);
    h += panelManana();                     // Esta mañana y Tu revisión
    h += htmlMisMedidas(dia);

    /* lo que sale de todo eso: primero la lectura del día, luego el estado */
    var lec = lecturas(dia);
    if (lec.length) {
      h += '<div class="tarjeta"><h2>Lo que dicen tus medidas</h2>';
      lec.forEach(function (l) {
        var t = l.k ? tendenciaVisible(l.k, dia) : null;
        h += '<div class="ent-estim' + (t ? " con-tend t-" + t.estado : "") + '">' +
          (l.k ? '<div class="est-cab"><b>' + U.esc(l.t) + "</b>" + chispa(l.k, dia) + "</div>"
               : "<b>" + U.esc(l.t) + "</b>") +
          "<small>" + U.esc(l.d) + "</small>" +
          (t && t.estado !== "nada" && t.estado !== "neutro"
            ? '<em class="est-tend">' + U.esc(t.texto) +
              (t.ventana ? " · " + U.esc(t.ventana) : "") +
              (t.n ? " · " + t.n + (t.n === 1 ? " medida" : " medidas") : "") + "</em>" : "") +
          "</div>";
      });
      h += "</div>";
    }

    h += htmlComerFuera(dia);
    h += htmlMiEstado(dia, semDia);


    /* El diario: lo marcado y lo escrito cada día de la semana. Es lo que
       contesta «¿qué lesión era?» cuando se mira esto dentro de tres meses. */
    var diario = "";
    for (var iD = 0; iD < 7; iD++) {
      var fD = U.sumarDias(lunes, iD), oD = obsDe(fD);
      if (!oD || (!(oD.m || []).length && !oD.nota)) continue;
      var fichas = (oD.m || []).map(function (v) {
        var m = motivo(v);
        return m ? m.n : v;
      });
      diario += '<div class="ent-dia-obs"><b>' + U.esc(DIA_CORTO[U.desdeISO(fD).getDay()]) + " " +
        U.desdeISO(fD).getDate() + "</b>" +
        (fichas.length ? '<span class="ms">' + U.esc(fichas.join(" · ")) + "</span>" : "") +
        (oD.nota ? '<small>«' + U.esc(oD.nota) + "»</small>" : "") + "</div>";
    }
    if (diario) {
      h += '<div class="tarjeta"><h2>Lo que ha pasado esta semana</h2>' +
        '<p class="nota-peque evo-pie">Lo que marcaste y lo que escribiste, día a día. De aquí sale el pase del domingo.</p>' +
        diario + "</div>";
    }

    /* (sin botón de volver abajo: El Plan es Inicio) */

    return h;
  }

  /* ==================== MI ESTADO ==================== */

  function hhmm(min) {
    if (!min && min !== 0) return null;
    min = Math.round(min);            // baja · 10-oct-2026: 419,6 min salía «6h60»
    var h = Math.floor(min / 60), m = min % 60;
    return h + "h" + (m < 10 ? "0" : "") + m;
  }

  function fila(nombre, valor, contra, apagada, historia) {
    if (historia && defHistoria(historia)) {
      return '<button type="button" class="ent-fila con-historia' + (apagada ? " apagada" : "") +
        '" data-historia="' + historia + '">' +
        '<span class="n">' + puntoTend(historia) + U.esc(nombre) + ICONO_GRAF + "</span>" +
        '<span class="ch">' + chispa(historia) + "</span>" +
        '<span class="v">' + (valor === null || valor === undefined ? "—" : valor) + "</span>" +
        '<span class="c">' + U.esc(contra || "") + "</span></button>";
    }
    return '<div class="ent-fila' + (apagada ? " apagada" : "") + '">' +
      '<span class="n">' + U.esc(nombre) + "</span>" +
      '<span class="v">' + (valor === null || valor === undefined ? "—" : valor) + "</span>" +
      '<span class="c">' + U.esc(contra || "") + "</span></div>";
  }

  /* carga de la semana derivada de la serie atl */
  /* ===== LO HECHO SE SUMA, NO SE DEDUCE DE UNA CURVA  ·  1-oct-2026 =====
     Carlos, mirando la tabla de la rampa: «no veo de dónde salen los 259 y el
     132 % de exceso… ¿no podemos calcular nosotros el valor con nuestros datos?»

     ANTES esto le daba la vuelta a la fórmula del ATL de intervals, día a día:
     carga = atl(ayer) + 7 × (atl(hoy) − atl(ayer)). Funcionaba, pero tenía tres
     problemas, y el tercero es el que importa:
       · No se puede auditar. Veías un 259 y no había forma de saber de dónde
         salía ni qué sesión había puesto cada punto.
       · Multiplica por SIETE la diferencia de un día al siguiente, así que
         cualquier hueco o redondeo de la curva se amplifica.
       · Y sobre todo: la columna OBJETIVO sale de NUESTRO modelo (`costeSesion`)
         y la columna HECHA salía del suavizado de intervals. Dos varas distintas
         con un porcentaje encima, que es justo por qué el 132 % no cuadraba.

     AHORA se suma `cargasDia`, que ya existía y ya tenía la regla pensada: lo
     emparejado con el plan cuenta como HECHO, la bici y el correr cuentan
     enteros aunque no emparejen, caminar fuera del plan va a EXTRA, y la fuerza
     no puntúa. Las dos columnas se miden con la misma vara.

     Medido con sus datos del 18 al 27-sep: sumando sale 267 y la curva daba 259.
     La diferencia es el suavizado, y ahora cada punto se puede señalar con el
     dedo. */
  /* LAS DOS CARGAS DE UN TRAMO · 4-oct-2026. Carlos: «una carga de
     entrenamiento, que es la que mide, y otra métrica de dato para mí, que es
     la carga total (sumando fuerza y paseos de relax)». `entreno` es lo hecho
     contra el plan; `total`, todo lo que marcó el reloj. Para Mis Avances. */
  function cargasPlanYTotal(desde, hasta) {
    /* 5-oct-2026, Carlos: «parte fuera del plan en paseos y fuerza». Lo que no
       es entrenamiento va en dos montones: paseos (lo extra que no puntúa) y
       fuerza (no puntúa nunca). Entrenamiento + paseos + fuerza = total. */
    var entreno = 0, total = 0, paseos = 0, fuerza = 0, hubo = false, f = desde;
    while (f <= hasta) {
      var c = cargasDia(f);
      if (c) {
        entreno += c.hecho; total += c.activa; paseos += c.extra; fuerza += c.fuerza;
        if (c.activa > 0) hubo = true;
      }
      f = U.sumarDias(f, 1);
    }
    return hubo ? { entreno: Math.round(entreno), total: Math.round(total),
                    paseos: Math.round(paseos), fuerza: Math.round(fuerza) } : null;
  }

  function cargaSemana(lunes, hasta) {
    var r = cargasSemana(lunes, hasta);
    return r ? r.hecho : null;
  }

  /* Lo hecho y lo extra de un tramo, sumando día a día. Devuelve null si no hay
     ni un día con actividades: así la tabla sigue enseñando «—» en las semanas
     que todavía no han pasado, en vez de un cero que parece un incumplimiento. */
  function cargasSemana(lunes, hasta) {
    var hecho = 0, extra = 0, hubo = false, f = lunes;
    while (f <= hasta) {
      var c = cargasDia(f);
      if (c && (c.activa > 0 || c.hecho > 0 || c.extra > 0)) hubo = true;
      if (c) { hecho += c.hecho; extra += c.extra; }
      f = U.sumarDias(f, 1);
    }
    return hubo ? { hecho: Math.round(hecho), extra: Math.round(extra) } : null;
  }

  /* RECORDATORIOS DEL DÍA  ·  v549, 15-oct-2026.
     Carlos: «lo prefiero por la mañana que es cuando miro seguro la app en el
     plan. En hoy, día que se trate, tras algo que haya afectado hoy..
     Recordatorios, y podemos poner los ingredientes del congelador que hay que
     sacar, las citas del calendario y otras cosas que hay que recordar ese día.
     Si hay carne picada debería recordarlo porque puede estar en el congelador
     o no».
     Cuatro fuentes, en este orden:
       1. Sacar del congelador: lo que piden los platos del menú de ESE día cuyo
          estante es «Congelador». No cuenta lo que va directo a la sartén o al
          horno (categoría «Congelados»: patatas prefritas, rollitos, langostinos
          al ajillo) ni el pan (se tuesta congelado). Se saltan las tomas fuera,
          las que no tocan ese día y los platos ya marcados como comidos.
       2. La carne (toda la carnicería menos el chorizo; v550, antes solo la
          picada): va a la nevera o al congelador según el día; se avisa siempre
          que la pida el menú, para mirar dónde está.
       3. La agenda del día (datos/agenda.json, la misma de la casilla).
       4. Las notas que él añade a mano para ese día.
     Cada línea se puede tachar (hecho). Las notas y las marcas se guardan como
     objetos con clave (no listas): así viajan bien entre aparatos y un borrado
     no vuelve (se deja `b:1`). */
  function recEnt() {
    var e = ent();
    if (!e.recordatorios) e.recordatorios = {};
    if (!e.recHechos) e.recHechos = {};
    return e;
  }
  function recCorto(g) {
    var n = String(g.n || g.id || "");
    var i = n.indexOf(" (");
    if (i > 0) n = n.slice(0, i);
    /* sin la marca ni los sellos: «Lomos de merluza austral», no «… MSC Premium La Sirena» */
    return n.replace(/\s+(MSC|ASC|Premium|La Sirena|Hacendado|Cocinas del Mundo|Listisimos)\b.*$/, "");
  }
  function recCantidad(g, q) {
    if (!(q > 0)) return "";
    if (g.u === "ud") {
      var n = Math.round(q * 2) / 2, pz = g.pz || [];
      return num(n, n % 1 ? 1 : 0) + " " + (pz.length ? (n > 1 ? (pz[1] || pz[0]) : pz[0]) : (n > 1 ? "piezas" : "pieza"));
    }
    var gr = Math.round(q / 5) * 5 || Math.round(q);
    var txt = num(gr, 0) + " " + (g.u || "g");
    if (g.pesoUd > 0 && g.u === "g") {
      var pzs = Math.round(q / g.pesoUd);
      if (pzs >= 1) txt += " (" + pzs + (pzs === 1 ? " pieza" : " piezas") + ")";
    }
    return txt;
  }
  function recordatoriosDe(dia) {
    var out = [], plan = (A.estado.plan || {})[dia];
    if (plan) {
      var cong = {}, picada = {};
      (U.TOMAS || []).forEach(function (t) {
        var lista = plan[t.k];
        if (!lista || !lista.length) return;
        if (A.esFuera(dia, t.k) || !A.tomaActiva(dia, t.k)) return;
        var gr = A.agrupar(lista, dia, t.k);
        gr.orden.forEach(function (rid) {
          if (A.estaComido(dia, t.k, rid)) return;
          var r = A.receta(rid), gasto = A.gastoDePlato(dia, t.k, rid) || {};
          if (!r) return;
          (r.ing || []).forEach(function (l) {
            var g = A.ingrediente(l.i);
            if (!g) return;
            /* v550: no solo la picada. Carlos: «aparte de la carne picada, di lo mismo con
               cualquier carne que sea susceptible de ser congelada». Toda la carnicería
               menos el chorizo (curado, no se congela). */
            var esCong = A.sitioDe(g) === "congelador" && g.cat !== "Congelados" && g.cat !== "Panadería";
            var esPicada = !esCong && g.cat === "Carnicería" && !/chorizo/.test(g.id);
            if (!esPicada && !esCong) return;
            var bolsa = esPicada ? picada : cong;
            if (!bolsa[g.id]) bolsa[g.id] = { g: g, q: 0, para: [] };
            bolsa[g.id].q += gasto[g.id] || 0;
            var etq = t.n.toLowerCase() + ": " + (r.nombre || r.n || rid);
            if (bolsa[g.id].para.indexOf(etq) < 0) bolsa[g.id].para.push(etq);
          });
        });
      });
      Object.keys(cong).forEach(function (id) {
        var x = cong[id], c = recCantidad(x.g, x.q);
        out.push({ k: "cong|" + id, tipo: "cong", t: "Sacar del congelador: " + recCorto(x.g) + (c ? ", " + c : ""),
                   d: "para la " + x.para.join(" · ") });
      });
      Object.keys(picada).forEach(function (id) {
        var x = picada[id], c = recCantidad(x.g, x.q);
        out.push({ k: "pic|" + id, tipo: "cong", t: recCorto(x.g) + (c ? ", " + c : "") + ": si está en el congelador, a la nevera",
                   d: "para la " + x.para.join(" · ") });
      });
    }
    var ag = (Agenda.datos && Agenda.datos.dias && Agenda.datos.dias[dia]) || [];
    ag.forEach(function (x) {
      if (!x || !x.t) return;
      out.push({ k: "ag|" + (x.h || "") + "|" + x.t, tipo: "agenda",
                 t: x.c ? x.t : (x.todo ? "Todo el día · " : (x.h ? x.h + " · " : "")) + x.t + (x.d && !x.c ? " (" + x.d + ")" : "") });
    });
    var mias = recEnt().recordatorios[dia] || {};
    Object.keys(mias).sort().forEach(function (id) {
      var m = mias[id];
      if (!m || m.b || !m.t) return;
      out.push({ k: "mio|" + id, tipo: "mio", id: id, t: m.t });
    });
    return out;
  }
  function htmlRecordatorios(dia) {
    var hoy = U.hoyISO();
    if (dia < hoy) return "";
    var l = recordatoriosDe(dia), hechos = recEnt().recHechos[dia] || {};
    var pend = l.filter(function (x) { return hechos[x.k] !== "s"; }).length;
    var h = '<div class="tarjeta recordatorios"><h2>Recordatorios' +
      '<span class="ent-cuenta">' + (l.length ? (pend ? pend + " por hacer" : "todo hecho") : "nada para " + (dia === hoy ? "hoy" : "este día")) + "</span></h2>";
    if (l.length) {
      h += "<ul>";
      l.forEach(function (x) {
        var hecho = hechos[x.k] === "s";
        h += '<li class="rec-' + x.tipo + (hecho ? " hecho" : "") + '">' +
          '<button type="button" class="rec-tick" data-rec-tick="' + U.esc(x.k) + '" aria-label="Hecho">' + (hecho ? "✓" : "") + "</button>" +
          "<span><b>" + U.esc(x.t) + "</b>" + (x.d ? "<small>" + U.esc(x.d) + "</small>" : "") + "</span>" +
          (x.tipo === "mio" ? '<button type="button" class="rec-quitar" data-rec-quitar="' + U.esc(x.id) + '" aria-label="Quitar">×</button>' : "") +
          "</li>";
      });
      h += "</ul>";
    }
    h += '<div class="rec-nuevo"><input type="text" id="rec-nuevo" maxlength="140" placeholder="Algo más que recordar este día">' +
      '<button type="button" class="btn" data-rec-anadir="1">Añadir</button></div>';
    return h + "</div>";
  }

  /* Observaciones: una fila de fichas debajo de las medidas. Multi-selección,
     un toque cada una, y una nota corta si hace falta detalle. */
  function htmlObs(dia) {
    var cfg = P.observaciones;
    if (!cfg) return "";
    var d = obsDe(dia) || { m: [] }, puestos = d.m || [];

    var h = '<h3 class="ent-subt">' + U.esc(cfg.titulo) +
      '<span class="ent-cuenta">' + (puestos.length ? puestos.length + " marcada" + (puestos.length > 1 ? "s" : "") +
        (d.hora ? " · " + U.esc(d.hora) : "") : "día normal") + "</span></h3>";
    h += '<div class="ent-obs">';
    cfg.motivos.forEach(function (m) {
      h += '<button type="button" class="ent-ficha' + (puestos.indexOf(m.v) >= 0 ? " puesta" : "") +
        '" data-obs="' + m.v + '">' + U.esc(m.n) + "</button>";
    });
    h += "</div>";

    /* la explicación solo aparece cuando algo está marcado: si no, estorba */
    var dichos = {};
    puestos.forEach(function (v) {
      var m = motivo(v);
      if (!m) return;
      if (m.ayuda && !dichos["a" + v]) { dichos["a" + v] = 1; h2(m.ayuda); }
      if (m.efecto && cfg.textos[m.efecto] && !dichos[m.efecto]) {
        dichos[m.efecto] = 1;
        h2(cfg.textos[m.efecto]);
      }
    });
    function h2(txt) { h += '<p class="ent-obs-dice">' + U.esc(txt) + "</p>"; }

    h += '<textarea class="ent-nota" data-obs-nota="1" rows="2" placeholder="' +
      U.esc(cfg.nota.ph) + '">' + U.esc(d.nota || "") + "</textarea>";
    return h;
  }

  /* Importar el CSV del tensiómetro desde el propio aparato o el móvil: el
     fichero no sale de aquí, se lee en la app y las tomas se guardan con el
     resto del estado. */
  function htmlImportarTension(dia) {
    var tot = tomasImportadas().length;
    var sem = tomasTension(U.sumarDias(dia, -6), dia).length;
    return '<div class="ent-tension">' +
      '<label class="ent-mini-file"><input type="file" accept=".csv,text/csv,text/plain" data-csv-tension="1">' +
      "<span>Importar CSV del tensiómetro</span></label>" +
      '<small>' + (tot ? tot + " tomas guardadas · " + sem + " esta semana"
        : "Aún no has importado ninguna. Exporta desde la app del tensiómetro y suelta el fichero aquí.") + "</small></div>";
  }

  /* ==================== LO QUE ESTOY MIDIENDO ====================
     Las medidas que se teclean, con el mismo formato que Mi estado: valor,
     dibujito, barra contra la referencia y tendencia con su color. Mientras no
     haya cuatro medidas el semáforo está apagado y dice cuántas faltan — que es
     precisamente el estado en el que están casi todas ahora mismo. */

  var MIS_MEDIDAS = [
    { k: "cintura", n: "Cintura", u: " cm" },
    { k: "cuello",  n: "Cuello",  u: " cm" },
    { k: "tobillo", n: "Tobillo", u: " cm" },
    { k: "muslo",   n: "Muslo",   u: " cm" },
    { k: "gemelo",  n: "Gemelo",  u: " cm" },
    { k: "brazo",   n: "Brazo",   u: " cm" }
  ];

  function htmlMisMedidas(dia) {
    var h = '<div class="tarjeta"><h2>Lo que estoy midiendo</h2>' +
      '<p class="nota-peque">Lo que has anotado tú, con su tendencia. ' +
      "El color aparece a partir de la cuarta medida.</p>";

    MIS_MEDIDAS.forEach(function (m) {
      var u = ultimaMedida(dia, m.k), pie = u ? "" : "sin anotar todavía";
      /* el tobillo se lee contra su propia media: es lo que distingue líquido
         de grasa, y antes se decía en una lectura aparte */
      if (m.k === "tobillo" && u) {
        var tb = serieMedida("tobillo", dia, 21), prev = tb.slice(0, -1), mp = media(prev);
        if (mp !== null) {
          var dt = u.v - mp;
          pie += (pie ? " · " : "") + (Math.abs(dt) < 0.05 ? "igual que tu media de " + prev.length + " días"
            : signo(dt) + " cm sobre tu media de " + prev.length + " días") +
            (dt >= 0.7 ? " — eso es líquido, no grasa" : "");
        }
      }
      /* EL GEMELO SE LEE CONTRA EL TOBILLO. Los dos suben con el líquido, así que
         el gemelo a solas no distingue músculo de retención. Aquí se compara el
         cambio de uno con el del otro desde la medida anterior de gemelo. */
      if (m.k === "gemelo" && u) {
        var gs = serieMedida("gemelo", dia, 400);
        if (gs.length >= 2) {
          var dg = gs[gs.length - 1].v - gs[gs.length - 2].v;
          var tobA = valorMedidaEn("tobillo", gs[gs.length - 2].f);
          var tobB = valorMedidaEn("tobillo", gs[gs.length - 1].f);
          var lect = "";
          if (tobA !== null && tobB !== null) {
            var dtb = tobB - tobA;
            if (dg >= 0.3 && Math.abs(dtb) < 0.3) lect = " — y el tobillo quieto: eso es entrenamiento";
            else if (dg >= 0.3 && dtb >= 0.3) lect = " — pero el tobillo sube igual: es líquido, no músculo";
            else if (dg <= -0.3 && Math.abs(dtb) < 0.3) lect = " — con el tobillo quieto: mira el peso, puede ser pérdida de músculo";
          } else {
            lect = " — sin tobillo ese día no se puede saber si es músculo o líquido";
          }
          pie += (pie ? " · " : "") + (Math.abs(dg) < 0.05 ? "igual que la anterior" : signo(dg) + " cm desde la anterior") + lect;
        }
      }
      h += tarjeta(m.n, u ? num(u.v) + m.u : null, pie, m.k, null, u ? u.v : null, u ? u.f : null);
    });

    /* la tensión va con sus dos cifras, así que se cuenta aparte */
    var mt = mediaTension(U.sumarDias(dia, -6), dia);
    var ultT = null;
    tomasTension(U.sumarDias(dia, -6), dia).forEach(function (x) { if (!ultT || x.f > ultT) ultT = x.f; });
    h += tarjeta("Tensión", mt ? Math.round(mt.sis) + "/" + Math.round(mt.dia) : null,
      mt ? "media de " + mt.n + (mt.n === 1 ? " toma" : " tomas") + " en 7 días · el color lo manda la alta" +
           (mt.alta ? " · en o por encima de 135/85, el umbral en casa: dato para la revisión" : "")
         : "sin tomas anotadas", "tension", null, mt ? mt.sis : null, ultT);
    if (mt && mt.pul) {
      h += tarjeta("Pulso del tensiómetro", Math.round(mt.pul) + " ppm",
        "contraste independiente del pulso del reloj", "pulso", null, mt.pul, ultT);
    }

    /* EL ECG DE LA MAÑANA (28-sep-2026). Tres tarjetas, sin color de bueno o
       malo a propósito: no hay dirección «mejor» para estas cifras y un verde
       o un rojo aquí se leería como un diagnóstico. Solo cuentan los ECG sin
       ruido de contacto. */
    /* v526: las tres salen del Sensor Logger sentado (análisis propio). */
    var ue = ultimoEcg(dia), propio = ue && ue.fuente === "propio";
    var cuandoE = ue ? (ue.f !== dia ? "del " + U.etiquetaFecha(ue.f) + " " : "") + "a las " + ue.h : "";
    var horasP = propio && ue.horas.length
      ? " · a las " + ue.horas.slice(0, 4).join(", ") + (ue.horas.length > 4 ? " y " + (ue.horas.length - 4) + " más" : "") : "";
    h += tarjeta("ECG · pulso sentado", ue && ue.fc ? Math.round(ue.fc) + " lpm" : null,
      ue ? cuandoE + " · QRS " + (ue.qrs ? Math.round(ue.qrs) : "—") + " ms" +
           (propio ? " · Sensor Logger sentado" : " · extrasístoles según la app: " + (ue.ectopicos || 0))
         : "sin ECG todavía: sale solo del Sensor Logger sentado al mandarlo por Gmail",
      "ecgFc", null, ue && ue.fc ? ue.fc : null, ue ? ue.f : null);
    h += tarjeta("ECG · QTc", ue && ue.qtc ? Math.round(ue.qtc) + " ms" : null,
      ue ? cuandoE + (propio ? " · QT " + Math.round(ue.qt) + " ms corregido por el pulso (Bazett). Se mira que no cambie de nivel"
                             : " · la app lo da por normal entre 310 y 470 ms")
         : "del mismo ECG",
      "ecgQtc", null, ue && ue.qtc ? ue.qtc : null, ue ? ue.f : null);
    h += tarjeta("ECG · latidos cortos", ue && ue.cortos_min != null ? num(ue.cortos_min) + " /min" : null,
      ue ? cuandoE + " · " + (propio
             ? ue.prematuros + (ue.prematuros === 1 ? " latido adelantado" : " latidos adelantados") +
               " en el registro (los «ectópicos» de ECG Analysis)" + horasP +
               (ue.forma ? " · " + ue.forma + " de forma distinta" : "")
             : (ue.cortos || 0) + " en el registro: uno que llega antes y otro largo detrás")
         : "latido que llega antes de tiempo",
      "ecgCortos", null, ue && ue.cortos_min != null ? ue.cortos_min : null, ue ? ue.f : null);

    /* las tres de la báscula que intervals no baja y tecleas tú */
    [{ k: "musculo", n: "Músculo", u: " kg",
       vacio: "lo mide tu báscula pero no llega a intervals: anótalo cuando te acuerdes" },
     { k: "agua", n: "Agua corporal", u: " %",
       vacio: "de la misma pantalla de Garmin · sin color a propósito: sube por grasa y por retención" },
     { k: "hueso", n: "Masa ósea", u: " kg",
       vacio: "de la misma pantalla de Garmin · sirve de control de la báscula" }
    ].forEach(function (m) {
      var u = ultimaMedida(dia, m.k) || ultimoDeSalud(m.k, dia);
      h += tarjeta(m.n, u ? num(u.v) + m.u : null,
        u ? "lo anotas tú desde la app de Garmin" : m.vacio,
        m.k, null, u ? u.v : null, u ? u.f : null);
    });

    /* Y AQUÍ SE TECLEAN  ·  2-dic-2026
       Carlos: «hoy me pide recoger músculo, agua y hueso de la pesada de Garmin
       pero no me ofrece dónde anotar las cifras». Tenía razón y el agujero lo
       abrieron dos decisiones suyas al juntarse: el 29-oct quitó «Las demás»
       (sólo se pintan las casillas que tocan hoy) y el 6-nov estas tres
       perdieron su día. Desde entonces las fichas de arriba las ENSEÑAN pero no
       había ninguna casilla donde escribirlas en toda la app.
       Las casillas van aquí, pegadas a las tres fichas que las piden, y no en
       «Hoy toca medir»: él quitó esa petición a propósito y no se le vuelve a
       pedir nada. Se guardan por el camino de siempre (`data-medida`, que ya
       escucha `anotarMedida`), así que lo tecleado manda sobre lo de intervals
       igual que el resto. */
    var aMano = ["musculo", "agua", "hueso"].map(function (k) {
      var def = null;
      (P.medidas || []).forEach(function (x) { if (x.id === k) def = x; });
      return def;
    }).filter(function (x) { return !!x; });
    if (aMano.length) {
      h += '<h3 class="ent-subt">An\u00f3talas aqu\u00ed</h3>' +
        '<p class="nota-peque">Las tres salen en la app de Garmin despu\u00e9s de pesarte y no ' +
        'bajan de intervals. No se te piden ning\u00fan d\u00eda: ap\u00fantalas cuando quieras y ' +
        'se guardan en el d\u00eda abierto.</p><div class="ent-medidas">';
      aMano.forEach(function (m) {
        var hoyV = ultimaMedida(dia, m.id);
        var puesto = !!(hoyV && hoyV.f === dia);
        var ref = puesto ? null : (hoyV || ultimoDeSalud(m.id, dia));
        h += '<label class="ent-medida amano' + (puesto ? " puesta" : "") + '">' +
          "<span>" + U.esc(m.nombre) + " (" + m.unidad + ")" +
            (defHistoria(m.id) ? '<button type="button" class="ent-ver" tabindex="-1" data-historia="' + m.id +
              '" title="Ver hist\u00f3rico" aria-label="Ver hist\u00f3rico de ' + U.esc(m.nombre) + '">' +
              ICONO_GRAF + "</button>" : "") +
          "</span>" +
          '<input type="number" step="' + m.paso + '" min="' + m.min + '" max="' + m.max + '"' +
            (ref ? ' placeholder="' + num(ref.v, 1) + '"' : "") +
            ' data-medida="' + m.id + '" value="' + (puesto ? hoyV.v : "") + '">' +
          "<small>" + (puesto ? "anotado en este d\u00eda"
                     : ref ? "\u00faltimo " + num(ref.v, 1) + " \u00b7 " + U.etiquetaFecha(ref.f)
                           : "sin anotar todav\u00eda") + "</small>" +
          "</label>";
      });
      h += "</div>";
    }

    /* Las dos grasas van juntas y en este orden, porque solo sirven una al
       lado de la otra: la cinta no depende del agua del cuerpo y la báscula
       sí, así que lo que se mira no es cada número, es si se separan. */
    var gc = grasaPorCinta(dia);
    var gb = ultimoDeSalud("grasa", dia);
    h += tarjeta("Grasa por cinta", gc ? num(gc.pct) + " %" : null,
      gc ? "de la cintura y el cuello de ese día · no depende del agua"
         : "hacen falta cintura y cuello", "grasaCinta", null, gc ? gc.pct : null, gc ? gc.fecha : null);
    h += tarjeta("Grasa por báscula", gb ? num(gb.v) + " %" : null,
      gb
        ? "por impedancia, se mueve con el agua" +
          (gc ? " · " + (Math.abs(gc.pct - gb.v) < 1
            ? "a menos de un punto de la cinta: las dos valen"
            : num(Math.abs(gc.pct - gb.v)) + " puntos de diferencia con la cinta") : "")
        : "aún no ha bajado ninguna de intervals",
      "grasa", null, gb ? gb.v : null, gb ? gb.f : null);
    var mg = ultimoDeSalud("magra", dia);
    if (mg) h += tarjeta("Masa magra", num(mg.v) + " kg",
      "de la báscula · lo que el plan quiere que aguante",
      "magra", null, mg.v, mg.f);
    return h + "</div>";
  }

  function htmlMiEstado(dia, sem) {
    /* el botón trae salud.json otra vez sin esperar a que caduque la copia local:
       hace falta justo después de disparar la recolección, para ver lo que ha bajado */
    var h = '<div class="tarjeta"><h2>Mi estado' +
      '<button type="button" class="ent-refresco" data-recargar="1" title="Volver a traer los datos">' +
      (Salud.estado === "cargando" ? "trayendo…" : "actualizar") + "</button></h2>";

    if (!Salud.datos) {
      var por = Salud.estado === "sin-config"
        ? "Para verlo aquí hace falta la sincronización con GitHub: Ajustes → Sincronizar. Es la misma clave que ya usas para los menús."
        : (Salud.estado === "cargando" ? "Trayendo tus datos de intervals…"
          : "No he podido traer <b>datos/salud.json</b>" + (Salud.motivo ? " (" + U.esc(Salud.motivo) + ")" : "") +
            ". Se reintenta solo al volver a entrar.");
      return h + '<p class="nota-peque">' + por + "</p></div>";
    }

    var d = Salud.dia(dia) || Salud.dia(U.sumarDias(dia, -1)) || {};
    var fechaDato = Salud.dia(dia) ? dia : U.sumarDias(dia, -1);
    var farmaco = Salud.conFarmaco(dia);
    var baseVfc = Salud.base("base_vfc"), baseFcr = Salud.base("base_fcr");

    h += '<p class="nota-peque">Automático, de intervals · datos al ' + U.etiquetaFecha(fechaDato) + "</p>";

    var vfcDia = valorDia("vfc", fechaDato);
    h += tarjeta("VFC de anoche", vfcDia ? vfcDia + " ms" : null,
      baseVfc ? "tu base: " + num(baseVfc) + " ms" : "", "vfc", null, vfcDia || null);
    /* Por `valorDia` y no por `d.fcr`: en los días que cubre la exportación
       manda el de Garmin, y si la tarjeta leyera el otro diría un número
       distinto del que pinta la gráfica en esa misma fecha. */
    var fcrDia = valorDia("fcr", fechaDato);
    h += tarjeta("FC en reposo", fcrDia ? fcrDia + " lpm" : null,
      baseFcr ? "tu base: " + num(baseFcr) + " lpm" : "", "fcr", null, fcrDia || null);

    /* POR `valorDia` Y NO POR `Salud.dia` (10-nov-2026): si no, la tarjeta
       enseñaría lo que dijo el reloj y el semáforo decidiría con la corrección,
       dos números distintos en la misma pantalla. */
    var ayerDato = U.sumarDias(fechaDato, -1);
    var m1 = valorDia("sueno_min", fechaDato), m2 = valorDia("sueno_min", ayerDato);
    var s1 = hhmm(m1), s2 = hhmm(m2);
    var corr1 = suenoCorregido(fechaDato) != null, corr2 = suenoCorregido(ayerDato) != null;
    h += tarjeta("Sueño, dos últimas noches",
      (s1 || "—") + (corr1 ? "*" : "") + (s2 ? " · " + s2 + (corr2 ? "*" : "") : ""),
      (corr1 || corr2) ? "* corregido a mano · tu media: 6h24" : "tu media: 6h24",
      "sueno", null, m1 ? m1 / 60 : null);
    /* Los botones de corregir viven ARRIBA, en «Hoy toca medir» (10-nov-2026).
       Aquí solo se ve el resultado, con el asterisco si está corregido: tener la
       misma acción en dos sitios de la misma pantalla sobra. */

    /* Body Battery no baja de Garmin a intervals —no está entre los campos que
       la integración descarga—, así que solo sale los días que lo tienen del
       histórico. En su lugar, la puntuación de sueño, que sí llega. */
    h += tarjeta("Puntuación de sueño", (d.pt_sueno || d.pt_sueno === 0) ? d.pt_sueno : null,
      "de 100, de Garmin", "pt_sueno", null,
      (d.pt_sueno || d.pt_sueno === 0) ? d.pt_sueno : null);

    /* 29-oct-2026: banda de referencia como la del VFC, pero con la misma
       mediana de 14 noches que ya usa el aviso M12 — es la que de verdad
       dice si esta noche está dentro de lo tuyo o no. */
    var spo2D = m12Valor("spo2", fechaDato), spo2B = m12Base("spo2", fechaDato).m;
    h += tarjeta("SpO2 de la noche", spo2D !== null ? num(spo2D) + " %" : null,
      spo2B !== null ? "tu base: " + num(spo2B) + " %" : "", "spo2_noche", null, spo2D);

    var respD = m12Valor("resp", fechaDato), respB = m12Base("resp", fechaDato).m;
    h += tarjeta("Respiración durmiendo", respD !== null ? num(respD) + " rpm" : null,
      respB !== null ? "tu base: " + num(respB) + " rpm" : "", "resp_sueno", null, respD);

    var bal = (typeof d.ctl === "number" && typeof d.atl === "number") ? d.ctl - d.atl : null;
    h += tarjeta("Forma y fatiga", (typeof d.ctl === "number") ? num(d.ctl) + " / " + num(d.atl) : null,
      bal === null ? "" : "Balance " + signo(bal) + " · el color lo manda la forma (CTL)",
      "ctl", null, (typeof d.ctl === "number") ? d.ctl : null);

    var cs = cargaSemana(U.lunesDe(dia), dia);
    h += tarjeta("Carga de la semana", cs === null ? null : cs,
      sem ? "objetivo de la semana: " + sem.carga : "", "carga", tendenciaCarga(sem, dia), null);

    var p = ultimoPeso(dia);
    var baseP = p ? medianaPrevia(serieDe("peso", 180), p.f, 8) : null;
    h += tarjeta("Peso", p ? num(p.kg) + " kg" : null,
      p ? "del " + U.etiquetaFecha(p.f) + (baseP !== null ? " · tu base: " + num(baseP) + " kg" : "") : "",
      "peso", null, p ? p.kg : null);

    /* La grasa de la báscula y la masa magra se han ido arriba, al lado de la
       grasa por cinta: solo dicen algo comparadas entre sí. Y la tensión la
       tecleas tú, así que vive con lo que mides. Un dato en dos sitios sobra
       en uno. */

    if (farmaco) {
      h += '<p class="nota-peque" style="margin-top:12px">Estás dentro de la pauta de corticoide. ' +
        "El fármaco baja la VFC y sube el pulso en reposo por sí solo, así que si esas dos salen en " +
        "rojo, lo más probable es que sea él y no tu entrenamiento. Se ven igual porque esconderlas " +
        "sería esconder tres semanas de datos: a partir del 29 se leen sin asterisco.</p>";
    }
    return h + "</div>";
  }

  /* ==================== EVENTOS ==================== */

  function conectar() {
    var cont = document.getElementById("vista-entreno");

    /* la curva: recuadro con ratón o dedo */
    cont.addEventListener("pointermove", function (e) {
      if (!datoCurva(e)) quitarDatoCurva();
      if (!datoBalance(e)) quitarDatoBalance();
    });
    cont.addEventListener("pointerdown", function (e) {
      if (!datoCurva(e)) quitarDatoCurva();
      if (!datoBalance(e)) quitarDatoBalance();
    });
    /* con el dedo, al levantarlo el navegador dispara «leave»: el recuadro se
       queda puesto hasta que toques fuera de la curva */
    cont.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") { quitarDatoCurva(); quitarDatoBalance(); }
    });

    cont.addEventListener("click", function (e) {
      var t = e.target;
      var volver = t.closest ? t.closest("[data-volver]") : null;
      if (volver) { bloque = "portada"; diaSel = null; matEditando = null; matVista = null; rampaVista = "3m"; pintar(); return; }

      /* Corregir a mano el sueño de una noche (ver «correcciones de sueño») */
      var scorr = t.closest ? t.closest("[data-sueno-corr]") : null;
      if (scorr) {
        var fS = scorr.getAttribute("data-sueno-corr");
        var hoyS = suenoCorregido(fS), sugiere = hoyS ? hhmm(hoyS) : (hhmm(valorDia("sueno_min", fS)) || "");
        var txt = global.prompt("¿Cuánto dormiste de verdad esa noche?\n\nEn horas y minutos, por ejemplo 7:42", sugiere);
        if (txt != null) {
          txt = String(txt).trim().replace(",", ".");
          var mm = null;
          var pm = txt.match(/^(\d{1,2})\s*[:hH]\s*(\d{1,2})$/);
          if (pm) mm = parseInt(pm[1], 10) * 60 + parseInt(pm[2], 10);
          else if (/^\d{1,2}(\.\d+)?$/.test(txt)) mm = Math.round(parseFloat(txt) * 60);
          else if (/^\d{3,4}$/.test(txt)) mm = parseInt(txt, 10);        /* minutos pelados */
          if (mm != null && mm > 0 && mm <= 16 * 60) {
            ponerSuenoCorregido(fS, mm, "Corregido a mano: el reloj midió " + (hhmm(valorDia("sueno_min", fS)) || "nada"));
            pintar();
          } else if (txt !== "") {
            global.alert("No he entendido «" + txt + "». Escríbelo como 7:42, o 7.7, o 462 minutos.");
          }
        }
        return;
      }
      var squit = t.closest ? t.closest("[data-sueno-quitar]") : null;
      if (squit) { ponerSuenoCorregido(squit.getAttribute("data-sueno-quitar"), null); pintar(); return; }

      /* Rampa de Entreno: «Lo que llevo» o «La rampa entera» */
      var rv = t.closest ? t.closest("[data-ramp-vista]") : null;
      if (rv) { rampaVista = rv.getAttribute("data-ramp-vista"); pintarConservando(); return; }

      /* --- material y movimientos: entrar en un bloque y volver a la portada --- */
      var mvIr = t.closest ? t.closest("[data-mv]") : null;
      if (mvIr) { matVista = mvIr.getAttribute("data-mv"); matEditando = null; pintar(); return; }
      var mvAt = t.closest ? t.closest("[data-mv-atras]") : null;
      if (mvAt) { matVista = null; matEditando = null; pintar(); return; }

      var verV = t.closest ? t.closest("[data-video]") : null;
      if (verV) { abrirVideo(verV.getAttribute("data-video")); return; }

      /* --- el semáforo rebaja y se acepta la alternativa --- */
      var alt = t.closest ? t.closest("[data-sem-alt]") : null;
      if (alt) {
        var pa = alt.getAttribute("data-sem-alt").split("|");
        var isoA = pa[0], iA = parseInt(pa[1], 10), kA = parseInt(pa[2], 10);
        var semA = semanaDe(isoA);
        var est = estadoSemaforo(isoA);
        var pr = semA && sesionPrincipal(isoA, semA, tallaDe(semA));
        if (est && pr && est.ofrece[kA]) {
          var nueva = textoAlternativa(pr.s, est.ofrece[kA]);
          var yaA = ajusteDe(isoA);
          /* volver a tocar la que ya está puesta la quita: es el mismo botón */
          if (yaA && yaA.t === nueva.t) ponerAjuste(isoA, null);
          else ponerAjuste(isoA, { i: iA, t: nueva.t, min: nueva.min, descanso: !!nueva.descanso });
          pintarConservando();
        }
        return;
      }
      var desh = t.closest ? t.closest("[data-sem-deshacer]") : null;
      if (desh) { ponerAjuste(desh.getAttribute("data-sem-deshacer"), null); pintarConservando(); return; }

      /* quitar de una vez las repetidas que se colaron en una fusión antigua */
      var lim = t.closest ? t.closest("[data-limpiar]") : null;
      if (lim) { e.preventDefault(); Limpieza.lanzar(); return; }


      /* la × de la tira: marca o desmarca el día sin abrirlo ni soltar bloques */
      var ndB = t.closest ? t.closest("[data-nd]") : null;
      if (ndB) {
        e.preventDefault();
        e.stopPropagation();
        var fnd = ndB.getAttribute("data-nd");
        if (!noHabilDe(fnd) && !confirmaNoHabil(fnd)) return;
        ponerNoHabil(fnd, noHabilDe(fnd) ? null : "otro");
        pintarConservando();
        return;
      }

      /* marcar o desmarcar un día como no hábil */
      var nhB = t.closest ? t.closest("[data-nohabil]") : null;
      if (nhB) {
        e.preventDefault();
        var pr = nhB.getAttribute("data-nohabil").split(":");
        if (pr[1] && !noHabilDe(pr[0]) && !confirmaNoHabil(pr[0])) return;
        ponerNoHabil(pr[0], pr[1] || null);
        pintarConservando();
        return;
      }

      /* rescatar un bloque ámbar: pasarlo al día que propone la app */
      var rsc = t.closest ? t.closest("[data-resc]") : null;
      if (rsc) {
        e.preventDefault();
        var pr2 = rsc.getAttribute("data-resc").split(">");
        var semR = semanaDe(pr2[0]);
        if (semR) {
          var bR = bolsilloDe(semR) || [], mapa = repartoDe(semR) || {}, n = 0;
          var sesR = sesionesDe(pr2[0], semR, tallaDe(semR));
          sesR.forEach(function (x, i) {
            if (!x.bid || !cuentaParaElDia(x)) return;
            if (quitadoDe(semR, x.bid)) return;
            if (sesionHecha(pr2[0], x, i)) return;
            mapa[x.bid] = pr2[1]; n++;
          });
          repartoGuardado()[semR.desde] = mapa;
          sellarReparto(semR.desde);
          A.guardar("entreno");
          if (n && U.toast) U.toast(n === 1 ? "1 bloque movido" : n + " bloques movidos");
        }
        pintarConservando();
        return;
      }

      /* quitar un bloque con motivo: se registra el porqué y cuenta como no hecho */
      var qB = t.closest ? t.closest("[data-quitar]") : null;
      if (qB) {
        e.preventDefault();
        abrirQuitar(qB.getAttribute("data-quitar"));
        return;
      }

      /* la salida de la semana: abrir, elegir terreno, elegir horas */
      var salB = t.closest ? t.closest("[data-salida]") : null;
      if (salB) { e.preventDefault(); abrirSalida(salB.getAttribute("data-salida")); return; }

      /* Desde el plan la rutina se abre EN EMERGENTE y no se cambia de
         sección: así la × devuelve a El Plan, que es de donde se venía. */
      var verR = t.closest ? t.closest("[data-ver-rutina]") : null;
      if (verR) {
        e.preventDefault();
        abrirRutina(verR.getAttribute("data-ver-rutina"));
        return;
      }

      /* --- material: editar, añadir, quitar --- */
      var mNue = t.closest ? t.closest("[data-mat-nuevo]") : null;
      if (mNue) { matEditando = "nuevo"; pintar(); return; }
      var mEdi = t.closest ? t.closest("[data-mat-edita]") : null;
      if (mEdi) { matEditando = mEdi.getAttribute("data-mat-edita"); pintar(); return; }
      var mCan = t.closest ? t.closest("[data-mat-cancela]") : null;
      if (mCan) { matEditando = null; pintar(); return; }
      var mGua = t.closest ? t.closest("[data-mat-guarda]") : null;
      if (mGua) { guardarMat(); return; }
      var mBor = t.closest ? t.closest("[data-mat-borra]") : null;
      if (mBor) { borrarMat(mBor.getAttribute("data-mat-borra")); return; }
      var hr = t.closest ? t.closest("[data-histrango]") : null;
      if (hr) { e.preventDefault(); abrirHistoria(histAbierta, hr.getAttribute("data-histrango")); return; }
      /* El interruptor de las noches vale para las dos gráficas: si está
         abierta la emergente se repinta ella, y si no, la de Evolución. */
      var nb = t.closest ? t.closest("[data-noches]") : null;
      if (nb) {
        e.preventDefault();
        VFC_NOCHES = !nb.classList.contains("activo");
        if (histAbierta) abrirHistoria(histAbierta, rangoHist); else pintar();
        return;
      }
      var sg = t.closest ? t.closest("[data-sesion-guia]") : null;
      if (sg) { e.preventDefault(); abrirGuiaSesion(sg.getAttribute("data-sesion-guia")); return; }
      var sp = t.closest ? t.closest("[data-ver-previsto]") : null;
      if (sp) { e.preventDefault(); abrirFichaPrevista(sp.getAttribute("data-ver-previsto")); return; }
      if (t.closest && t.closest("[data-m12]")) { e.preventDefault(); e.stopPropagation(); abrirM12(); return; }
      var m12s = t.closest ? t.closest("[data-m12sem]") : null;
      if (m12s) { e.preventDefault(); M12_SEM = +m12s.getAttribute("data-m12sem"); pintarConservando(); return; }
      var hb = t.closest ? t.closest("[data-historia]") : null;
      if (hb) { e.preventDefault(); abrirHistoria(hb.getAttribute("data-historia")); return; }
      var pid = t.closest ? t.closest("[data-ecg-papel-id]") : null;
      if (pid) { e.preventDefault(); e.stopPropagation(); abrirEcgPapel(pid.getAttribute("data-ecg-papel-id")); return; }
      if (t.closest && t.closest("[data-cardio-imprimir]")) { e.preventDefault(); imprimirCardio(); return; }
      if (t.closest && t.closest("[data-ecg-papel]")) { e.preventDefault(); abrirEcgPapel(); return; }
      if (t.closest && t.closest("[data-ten-papel]")) { e.preventDefault(); abrirTensionPapel(); return; }
      var verAct = t.closest ? t.closest("[data-ver-actividad]") : null;
      if (verAct) {
        e.preventDefault();
        var idAct = verAct.getAttribute("data-ver-actividad");
        /* Si por lo que sea no se puede montar la emergente, se hace lo de antes
           —irse a Actividades— en vez de dejar el botón muerto. */
        if (!abrirFichaActividad(idAct)) {
          fichaPendiente = { id: idAct, hasta: Date.now() + 8000 };
          bloque = "actividad"; prepararArchivo(); pintar();
        }
        return;
      }
      if (t.closest && t.closest("[data-cit-abrir]")) {
        e.preventDefault(); citEd = { vista: "lista", clave: null, borrando: null, estado: "", pasadas: false };
        if (!hmDatos()) Historial.cargar(function () { abrirEditorCitas(); });
        abrirEditorCitas(); return;
      }
      var cr = t.closest ? t.closest("[data-cita-resumen]") : null;
      if (cr) { e.preventDefault(); abrirResumenCita(cr.getAttribute("data-cita-resumen")); return; }
      if (t.closest && t.closest("[data-med-abrir]")) {
        e.preventDefault(); medEd = { vista: "lista", id: null, dejando: null, borrando: null, estado: "" };
        if (!hmDatos()) Historial.cargar(function () { abrirEditorMed(); });
        abrirEditorMed(); return;
      }
      var ie = t.closest ? t.closest("[data-evo-info]") : null;
      if (ie) { e.preventDefault(); abrirInfoEvo(ie.getAttribute("data-evo-info")); return; }
      /* «que decida el reloj»: borra la marca manual y devuelve la sesión al
         estado neutro. Va dentro de un <label>, así que hay que frenar el
         clic o de paso marcaría la casilla. */
      var sb = t.closest ? t.closest("[data-soltar]") : null;
      if (sb) {
        e.preventDefault();
        e.stopPropagation();
        marcar((diaSel && semanaDe(diaSel)) ? diaSel : U.hoyISO(), sb.getAttribute("data-soltar"), null);
        U.toast("Vuelve a decidirlo el reloj");
        pintarConservando();
        return;
      }
      var ab = t.closest ? t.closest("[data-avisos]") : null;
      if (ab) { e.preventDefault(); abrirAvisos(); return; }
      var gb = t.closest ? t.closest("[data-guia]") : null;
      if (gb) { e.preventDefault(); abrirGuia(gb.getAttribute("data-guia")); return; }
      var rg = t.closest ? t.closest("[data-rango]") : null;
      if (rg) {
        /* «tarjeta:tramo». Se repinta CONSERVANDO el scroll: cambiar el periodo
           de la última gráfica no puede devolverte arriba del todo. */
        var pr = rg.getAttribute("data-rango").split(":");
        if (pr.length > 1) { var vr = vistaDe(pr[0]); vr.r = pr[1]; vr.des = 0; }
        else rangoEvo = pr[0];
        if (pideHistorico() && !Historico.datos) Historico.cargar(function () { pintarConservando(); });
        pintarConservando();
        return;
      }
      var dp = t.closest ? t.closest("[data-desp]") : null;
      if (dp) {
        /* «tarjeta:1» atrás un tramo entero, «tarjeta:-1» adelante, «tarjeta:hoy» a cero */
        var pd = dp.getAttribute("data-desp").split(":"), vd = vistaDe(pd[0]);
        if (pd[1] === "hoy") vd.des = 0;
        else vd.des = Math.max(0, Math.min(desTope(pd[0]), vd.des + parseInt(pd[1], 10)));
        if (vd.des > 0 && !Historico.datos) Historico.cargar(function () { pintarConservando(); });
        pintarConservando();
        return;
      }
      /* recordatorios del día (v549) */
      var rcT = t.closest ? t.closest("[data-rec-tick],[data-rec-quitar],[data-rec-anadir]") : null;
      if (rcT) {
        e.preventDefault();
        var diaR = (diaSel && semanaDe(diaSel)) ? diaSel : U.hoyISO(), eR = recEnt();
        if (rcT.hasAttribute("data-rec-tick")) {
          var kR = rcT.getAttribute("data-rec-tick");
          if (!eR.recHechos[diaR]) eR.recHechos[diaR] = {};
          eR.recHechos[diaR][kR] = eR.recHechos[diaR][kR] === "s" ? "n" : "s";
        } else if (rcT.hasAttribute("data-rec-quitar")) {
          var mR = (eR.recordatorios[diaR] || {})[rcT.getAttribute("data-rec-quitar")];
          if (mR) mR.b = 1;
        } else {
          var inR = document.getElementById("rec-nuevo"), txR = inR ? String(inR.value).trim() : "";
          if (!txR) { U.toast("Escribe primero qué hay que recordar"); return; }
          if (!eR.recordatorios[diaR]) eR.recordatorios[diaR] = {};
          eR.recordatorios[diaR][new Date().toISOString()] = { t: txR };
        }
        A.guardar("entreno");
        pintarConservando();
        return;
      }
      var ob = t.closest ? t.closest("[data-obs]") : null;
      if (ob) {
        e.preventDefault();
        alternarObs((diaSel && semanaDe(diaSel)) ? diaSel : U.hoyISO(), ob.getAttribute("data-obs"));
        pintar();
        return;
      }
      var rc = t.closest ? t.closest("[data-recargar]") : null;
      if (rc) {
        e.preventDefault();
        Salud.cargar(true, function () {
          var n = Salud.sembrarPesos();
          if (n) U.toast(n === 1 ? "1 peso traído de intervals" : n + " pesos traídos de intervals");
          pintar();
        });
        pintar();   // para que el botón diga «trayendo…» mientras tanto
        return;
      }
      if (t.closest && t.closest("[data-semhoy]")) {
        lunesVista = null;
        diaSel = null;
        pintar();
        return;
      }
      var ns = t.closest ? t.closest("[data-semana]") : null;
      if (ns) {
        var base = lunesVista || U.lunesDe(U.hoyISO());
        var nuevo = U.sumarDias(base, 7 * parseInt(ns.getAttribute("data-semana"), 10));
        lunesVista = (nuevo === U.lunesDe(U.hoyISO())) ? null : nuevo;
        /* 29-sep-2026, Carlos: al cambiar de semana se quedaba abierto el día
           de la otra y se liaba. Ahora el día va con la semana: en otra semana
           se abre su lunes; al volver a la de hoy, hoy. */
        diaSel = lunesVista ? nuevo : null;
        pintar();
        return;
      }
      /* Un bloque de la semana: se elige para moverlo, o se suelta si ya
         estaba elegido. EL ATRIBUTO ES `data-blq` Y NO `data-bloque` PORQUE
         ESE YA ESTABA COGIDO: es el de los botones de las secciones de
         Entrenamiento —«plan», «rampa», «evolucion»—, y este manejador va
         delante de aquél. Con el mismo nombre se tragaba todos los clics y no
         abría ninguna sección. (24-sep-2026.) */
      var rep = t.closest ? t.closest("[data-repartir]") : null;
      if (rep) {
        e.preventDefault(); e.stopPropagation();
        var semR = semanaDe(rep.getAttribute("data-repartir"));
        if (semR) {
          var bR = bolsilloDe(semR) || [];
          repartoGuardado()[semR.desde] = repartoPropuesto(semR, bR);
          sellarReparto(semR.desde);
          bloqueSel = null;
          A.guardar("entreno");
          if (U.toast) U.toast("Semana repartida. Mueve lo que no te cuadre.");
          pintar();
        }
        return;
      }
      var bb = t.closest ? t.closest("[data-blq]") : null;
      if (bb) {
        e.preventDefault(); e.stopPropagation();
        var pb = bb.getAttribute("data-blq").split(":");
        bloqueSel = (bloqueSel && bloqueSel.bid === pb[1] && bloqueSel.desde === pb[0])
          ? null : { desde: pb[0], bid: pb[1] };
        pintarConservando();
        return;
      }
      var ba = t.closest ? t.closest("[data-blq-a]") : null;
      if (ba) {
        e.preventDefault(); e.stopPropagation();
        var dest = ba.getAttribute("data-blq-a");
        if (dest === "bandeja" && bloqueSel) {
          var smv = semanaDe(bloqueSel.desde);
          if (smv) moverBloque(smv, bloqueSel.bid, null);
        }
        bloqueSel = null;
        pintarConservando();
        return;
      }
      var dd = t.closest ? t.closest("[data-dia]") : null;
      if (dd) {
        var f = dd.getAttribute("data-dia");
        /* con un bloque en la mano, tocar un día lo coloca ahí en vez de abrirlo */
        if (bloqueSel) {
          var sMov = semanaDe(bloqueSel.desde), sDest = semanaDe(f);
          if (sMov && sDest && sDest.desde === sMov.desde) {
            moverBloque(sMov, bloqueSel.bid, f);
            bloqueSel = null;
            pintarConservando();
            return;
          }
          U.toast("Ese día es de otra semana");
          bloqueSel = null;
          pintarConservando();
          return;
        }
        diaSel = (f === U.hoyISO()) ? null : f;
        pintar();
        return;
      }
      /* Casos: los dos filtros y el botón de abrir el folio */
      var cf = t.closest ? t.closest("[data-caso-fam]") : null;
      if (cf) { casoFam = cf.getAttribute("data-caso-fam") || null; pintar(true); return; }
      var cc = t.closest ? t.closest("[data-caso-causa]") : null;
      if (cc) {
        var vc = cc.getAttribute("data-caso-causa") || null;
        /* pulsar la causa que ya está puesta la quita: es lo que espera
           cualquiera al volver a tocarla */
        casoCausa = (vc && vc === casoCausa) ? null : vc;
        pintar(true);
        return;
      }
      var ce = t.closest ? t.closest("[data-caso-enviar]") : null;
      if (ce) {
        var txtE = ce.getAttribute("data-txt") || ce.textContent;
        ce.setAttribute("data-txt", txtE);
        ce.disabled = true; ce.textContent = "Preparando\u2026";
        Casos.enviar(ce.getAttribute("data-caso-enviar"), ce.getAttribute("data-titulo"), function (ok, aviso) {
          ce.disabled = false;
          if (aviso === "otra-vez") { ce.textContent = "Listo \u00b7 toca para enviar"; return; }
          ce.textContent = txtE;
          if (!ok) U.toast("No he podido enviarlo: " + (aviso || ""));
          else if (aviso === "correo") U.toast("PDF descargado: adjúntalo al correo que se ha abierto");
        });
        return;
      }
      var cp = t.closest ? t.closest("[data-caso-pdf]") : null;
      if (cp) {
        var fichero = cp.getAttribute("data-caso-pdf");
        var antes = cp.textContent;
        cp.disabled = true; cp.textContent = "Trayendo\u2026";
        Casos.abrir(fichero, function (ok, aviso) {
          cp.disabled = false; cp.textContent = antes;
          if (!ok) U.toast("No he podido abrirlo: " + (aviso || ""));
          else if (aviso === "descargado") U.toast("Descargado: el navegador no me dejó abrir la pestaña");
        });
        return;
      }
      var ct = t.closest ? t.closest("[data-cv-tab]") : null;
      if (ct) {
        cvTab = ct.getAttribute("data-cv-tab");
        matVista = null; matEditando = null;
        if (cvTab === "historico") archivoUI = null;       // se monta de nuevo en su hueco
        prepararTabCv();
        pintar();
        return;
      }
      var b = t.closest ? t.closest("[data-bloque]") : null;
      if (b) {
        var bq = BLOQUES.filter(function (x) { return x.id === b.getAttribute("data-bloque"); })[0];
        if (bq && bq.abre) { window.open(bq.abre, "simulador-khb"); return; }   // el simulador va en su pestaña; aquí no cambia nada
        var aTab = EN_PESTANA[b.getAttribute("data-bloque")];
        if (aTab) {                                   // 3-dic-2026: ya no son pantallas sueltas
          bloque = "portada"; cvTab = aTab; matVista = null; matEditando = null;
          if (cvTab === "historico") archivoUI = null;
          prepararTabCv();
          pintar();
          return;
        }
        bloque = b.getAttribute("data-bloque");
        if (bloque === "actividad") prepararArchivo();   // pide sus ficheros al entrar
        if (bloque === "avances") prepararAvances();
        if (bloque === "casos") prepararCasos();
        pintar();
        return;
      }
      /* TOCAR FUERA SUELTA EL BLOQUE QUE LLEVABAS EN LA MANO. Si lo tocaste
         sin querer, no hace falta buscar el «cancelar»: vale con tocar en
         cualquier hueco. Va al final de todo y sólo repinta si de verdad
         había algo cogido. (Carlos, 24-sep-2026.) */
      if (bloqueSel) { bloqueSel = null; pintarConservando(); }
    });

    cont.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var dd = e.target.closest ? e.target.closest("[data-dia]") : null;
      if (dd) { e.preventDefault(); dd.click(); }
    });

    cont.addEventListener("change", function (e) {
      var dia = (diaSel && semanaDe(diaSel)) ? diaSel : U.hoyISO(), t = e.target;
      var tm = t.getAttribute("data-toma");
      if (tm) {
        var dT = t.getAttribute("data-toma-dia") || dia, tt = ent().tomas;
        if (t.checked) { if (!tt[dT]) tt[dT] = {}; tt[dT][tm] = Date.now(); }
        else if (tt[dT]) { delete tt[dT][tm]; if (!Object.keys(tt[dT]).length) delete tt[dT]; }
        A.guardar("entreno");
        pintarConservando();
        return;
      }
      var id = t.getAttribute("data-check");
      if (id) {
        /* al desmarcar una sesión que venía del reloj, se guarda un «no» explícito:
           tu marca manda siempre sobre lo que diga el reloj */
        if (t.checked) marcar(dia, id, true);
        else marcar(dia, id, id.charAt(0) === "s" ? "no" : false);
        pintarConservando();
        return;
      }
      if (t.getAttribute("data-medida")) {
        anotarMedida(dia, t.getAttribute("data-medida"), String(t.value).trim());
        U.toast(dia === U.hoyISO() ? "Anotado" : "Anotado en el " + U.etiquetaFecha(dia));
        pintarConservando();
        return;
      }
      if (t.getAttribute("data-csv-tension")) {
        var fich = t.files && t.files[0];
        if (!fich) return;
        var lector = new FileReader();
        lector.onload = function () {
          var r = leerCsvTension(lector.result);
          if (!r.tomas.length) {
            U.toast(r.error || "No he encontrado ninguna toma en ese fichero");
            return;
          }
          var res = importarTomas(r.tomas);
          U.toast(res.nuevas
            ? res.nuevas + (res.nuevas === 1 ? " toma nueva" : " tomas nuevas") +
              (res.repetidas ? " · " + res.repetidas + " ya estaban" : "")
            : "Nada nuevo: las " + r.tomas.length + " tomas ya estaban");
          pintar();
        };
        lector.onerror = function () { U.toast("No he podido leer el fichero"); };
        lector.readAsText(fich, "utf-8");
        return;
      }
      if (t.getAttribute("data-obs-nota")) {
        anotarNotaObs(dia, String(t.value).trim());
        U.toast("Anotado");
        return;                       // sin repintar: se perdería el cursor del texto
      }
      if (t.id === "ent-talla") {
        /* la semana que se enseña (sigue a las flechas), no siempre la de hoy */
        var desdeT = t.getAttribute("data-sem-desde");
        var sem = desdeT ? semanaDe(desdeT) : semanaDe(U.hoyISO());
        if (sem) { ent().talla[sem.desde] = t.value; A.guardar("entreno"); pintarConservando(); }
      }
    });

    /* cerrar la ventana de la guía: con la × , con «Entendido» o pinchando fuera */
    var modal = document.getElementById("modal");
    if (modal) modal.addEventListener("click", function (e) {
      /* el selector de tramo vive DENTRO de la ventana, así que se atiende aquí:
         el manejador de la pestaña no llega hasta el modal */
      var hr = e.target.closest ? e.target.closest("[data-histrango]") : null;
      if (hr) { e.preventDefault(); abrirHistoria(histAbierta, hr.getAttribute("data-histrango")); return; }
      if (e.target.closest && e.target.closest("[data-m12]")) { e.preventDefault(); abrirM12(); return; }
      var m12s2 = e.target.closest ? e.target.closest("[data-m12sem]") : null;
      if (m12s2) { e.preventDefault(); M12_SEM = +m12s2.getAttribute("data-m12sem"); abrirM12(); return; }
      var nb2 = e.target.closest ? e.target.closest("[data-noches]") : null;
      if (nb2) {
        e.preventDefault();
        VFC_NOCHES = !nb2.classList.contains("activo");
        if (histAbierta) abrirHistoria(histAbierta, rangoHist);
        return;
      }
      /* el motivo por el que se quita un bloque: también en la ventana */
      var qm = e.target.closest ? e.target.closest("[data-quitar-m]") : null;
      if (qm) {
        e.preventDefault();
        var pr = qm.getAttribute("data-quitar-m").split(":");
        var semQ = semanaDe(pr[0]);
        if (semQ) {
          ponerQuitado(semQ, pr[1], pr[2] || null);
          bloqueSel = null;
          if (U.toast) U.toast(pr[2] ? "Bloque quitado" : "Bloque recuperado");
        }
        cerrarGuia();
        pintarConservando();
        return;
      }

      /* LA SALIDA DE LA SEMANA SE ELIGE AQUÍ, no en el manejador de la pestaña.
         Es el mismo motivo de la nota de arriba: la ventana cuelga de `#modal`,
         fuera del contenedor de Entrenamiento, así que aquel `click` no la ve.
         Se aprendió probando: los botones de terreno no hacían nada. */
      var salM = e.target.closest ? e.target.closest("[data-sal-modo]") : null;
      var salH = e.target.closest ? e.target.closest("[data-sal-hora]") : null;
      if (salM || salH) {
        e.preventDefault();
        var semS = semanaActivaSalida();
        if (semS) {
          if (salM) {
            /* sin id = «volver a la propuesta»: se borra lo declarado y la app
               vuelve a proponer terreno y horas. */
            ponerLargo(semS, salM.getAttribute("data-sal-modo") || null, 0);
          } else {
            var Lact = largoDe(semS);
            ponerLargo(semS, Lact ? Lact.modo.id : null,
                       parseFloat(salH.getAttribute("data-sal-hora")));
          }
          var cu = document.getElementById("salida-cuerpo");
          if (cu) cu.innerHTML = cuerpoSalida(semS);
          pintarConservando();
        }
        return;
      }
      /* el «cómo se hace» de la rutina emergente: vive en la ventana */
      var vidM = e.target.closest ? e.target.closest("[data-video]") : null;
      if (vidM) { e.preventDefault(); abrirVideo(vidM.getAttribute("data-video"), rutinaAbierta); return; }
      /* el botón de imprimir el ECG vive en la ventana: se atiende aquí */
      if (e.target.closest && e.target.closest("[data-ecg-imprimir]")) { e.preventDefault(); imprimirEcg(); return; }
      /* v527: para cardiología, desde el papel */
      var cm = e.target.closest ? e.target.closest("[data-cardio-marcar],[data-cardio-quitar],[data-cardio-nota]") : null;
      if (cm) {
        e.preventDefault();
        var cid = cm.getAttribute("data-cardio-marcar") || cm.getAttribute("data-cardio-quitar") || cm.getAttribute("data-cardio-nota");
        var nt = document.getElementById("cardio-nota");
        marcarCardio(cid, !cm.hasAttribute("data-cardio-quitar"), nt ? nt.value : null);
        U.toast(cm.hasAttribute("data-cardio-quitar") ? "Quitado de la lista para cardiología"
              : cm.hasAttribute("data-cardio-nota") ? "Nota guardada" : "Añadido a la lista para cardiología");
        pintarEcgPapel(); pintarConservando();
        return;
      }
      var pidM = e.target.closest ? e.target.closest("[data-ecg-papel-id]") : null;
      if (pidM) { e.preventDefault(); abrirEcgPapel(pidM.getAttribute("data-ecg-papel-id")); return; }
      if (e.target.closest && e.target.closest("[data-ten-imprimir]")) { e.preventDefault(); imprimirTension(); return; }
      if (e.target.closest && e.target.closest("[data-cita-imprimir]")) { e.preventDefault(); imprimirResumenCita(); return; }
      var tdi = e.target.closest ? e.target.closest("[data-ten-dias]") : null;
      if (tdi) { e.preventDefault(); tenPapelDias = parseInt(tdi.getAttribute("data-ten-dias"), 10) || 30; abrirTensionPapel(); return; }
      if (medClick(e)) return;
      if (citClick(e)) return;
      var volR = e.target.closest ? e.target.closest("[data-volver-rutina]") : null;
      if (volR) { e.preventDefault(); abrirRutina(volR.getAttribute("data-volver-rutina")); return; }
      if (e.target === modal || (e.target.closest && e.target.closest("[data-cerrar-guia]"))) cerrarGuia();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarGuia(); });

    var nav = document.getElementById("pestanas");
    if (nav) nav.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-vista]") : null;
      if (!b) return;
      var mia = b.getAttribute("data-vista") === "entreno";
      vestir(mia);
      if (mia) {
        /* SIEMPRE SE ENTRA POR LA PORTADA (21-sep-2026, Carlos). Antes la
           pestaña guardaba el último bloque abierto, así que volver a
           Entrenamiento te dejaba en medio de Evolución o de Material, sin el
           índice a la vista. Entrar siempre por el mismo sitio vale más que
           ahorrarse un clic: la portada es el mapa de la pestaña. */
        /* …salvo cuando es el arranque de la mañana quien pulsa la pestaña:
           entonces va a El Plan. Sin esta excepción la app abría en la
           portada de Entrenamiento y no en El Plan (29-sep-2026). */
        /* EL MENÚ NUEVO (3-dic-2026, Carlos): «Inicio… y sale El Plan. En
           segundo lugar Cómo voy… En tercer lugar Cocina (Recetas/Despensa/
           Compra), en cuarto lugar Menú, en quinto lugar Ajustes». Inicio y
           Cómo voy son dos botones de esta misma vista: el primero abre El
           Plan y el segundo la portada (Cómo voy). */
        bloque = (irAlPlan || b.getAttribute("data-ent") === "plan") ? "plan" : "portada";
        irAlPlan = false;
        diaSel = null; matEditando = null; matVista = null;
        pintar();
      }
      var vc = b.getAttribute("data-vista");
      if (vc === "recetas" || vc === "despensa" || vc === "compra") cocinaUlt = vc;
      setTimeout(sincronizarMenu, 0);
    });
    /* COCINA: un botón del menú para Recetas, Despensa y Compra. Sus tres
       botones de siempre siguen en la barra, escondidos: pulsarlos es lo que
       cambia de vista, así el motor de la app (app.js) no se entera de nada. */
    document.addEventListener("click", function (e) {
      var c = e.target.closest ? e.target.closest("[data-cocina]") : null;
      if (!c) return;
      var cual = c.getAttribute("data-cocina") || cocinaUlt;
      var real = document.querySelector('#pestanas button[data-vista="' + cual + '"]');
      if (real) real.click();
    });
    /* quien cambie de vista sin pasar por la barra (un botón de dentro de la
       app) también deja el menú bien marcado */
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { setTimeout(sincronizarMenu, 0); });
      Array.prototype.forEach.call(document.querySelectorAll("main > .vista"), function (v) {
        mo.observe(v, { attributes: true, attributeFilter: ["class"] });
      });
    }
    sincronizarMenu();

    /* ÉSTE ES EL QUE ÉL SOSPECHABA, Y ACERTABA A MEDIAS: salta con cualquier
       guardado del almacén, y también cuando la sincronización con GitHub trae
       lo del otro aparato y lo funde. Repintaba desde arriba. */
    if (A.suscribir) A.suscribir(function (motivo) {
      if (motivo === "entreno") return;                       // ya repintamos nosotros
      var v = document.getElementById("vista-entreno");
      if (v && v.classList.contains("activa")) pintarConservando();
    });
  }

  /* ==================== LA VENTANITA DE LAS GRÁFICAS ====================
     Al pasar el dedo o el ratón por una gráfica sale el valor y la fecha del
     punto más cercano, con una guía vertical. Se engancha una sola vez y vale
     para todas: las de Evolución, las del pase y las emergentes. */

  var tipPuesto = false;

  /* ==================== EL PLANIFICADOR DEL DÍA  ·  7-oct-2026 ====================
     Boceto aprobado por Carlos el 7-oct («perfecto»): claude/boceto-planificador-v5.html.

     Es una AYUDA ORIENTATIVA para decidir a qué hora entrena: coloca a mano los
     bloques de ese día en una rejilla de 8:00 a 20:00 y ve sus citas de la
     agenda. NO cambia el plan, ni el reparto, ni el cumplimiento: el bloque
     sigue en la tabla del día igual que estaba.

     En el ordenador va a la derecha del balance (1/3 del ancho). En el móvil
     no cabe: sale un botón «Planificador» que abre el día en una ventana, solo
     para mirar —como el stock, se coloca en el ordenador y en el móvil se lee—.

     SE GUARDA SINCRONIZADO (lo eligió Carlos el 7-oct: «es una ayuda… pero si
     se borra…»). En `entreno.planificador[fecha] = { bloques: {id: {ini, fin}},
     citas: {clave: {ida, vuelta}} }`, horas en decimal y minutos de ida y
     vuelta, con su sello por fecha en `entreno.planificadorSello` y que mande el
     último, igual que los días no disponibles (ver github.js). Un día vaciado
     BORRA su clave, y el sello hace que ese borrado también viaje.

     Si un bloque cambia de día en el reparto, la hora que tenía en el día viejo
     simplemente no se enseña: allí ya no está ese bloque. */
  var PLF = { H0: 8, H1: 20, PX: 60, PASO: 0.25 };   // 60 px por hora desde el 7-oct (antes 36)
  var plfPuesto = false, plfLlevando = null;

  function plf2(n) { return (n < 10 ? "0" : "") + n; }
  function plfHora(h) { var m = Math.round(h * 60); return Math.floor(m / 60) + ":" + plf2(m % 60); }
  function plfDur(min) {
    min = Math.round(min);
    if (min >= 60) return Math.floor(min / 60) + "h" + (min % 60 ? plf2(min % 60) : "");
    return min + "'";
  }
  function plfRedondea(h) { return Math.round(h / PLF.PASO) * PLF.PASO; }
  function plfTipo(fam) {
    return fam === "bici" ? "bici" : fam === "fuerza" ? "fuerza" : fam === "caminar" ? "caminar"
      : fam === "movilidad" ? "mov" : "otro";
  }
  function plfNombre(s) {
    if (s.diaria) return "Movilidad";
    if (s.bid) return cortoBloque(s).replace(/\s+\d[^\s]*(\s+h)?$/, "");
    return String(s.t || "").split(",")[0];
  }

  /* Los bloques que el plan pone ESE día, con lo mismo que enseña la tabla del
     día (`sesionesDe`): los del reparto, los escritos a mano y la movilidad
     diaria. Fuera los quitados con motivo. En un día no disponible no hay
     ejercicio que colocar. */
  function plfBloques(f) {
    var sem = semanaDe(f);
    if (!sem || noHabilDe(f)) return [];
    var ss = sesionesDe(f, sem, tallaDe(sem)) || [], out = [], vistos = {};
    ss.forEach(function (s, i) {
      if (!s || s.grande || !(s.min > 0)) return;
      if (s.bid && quitadoDe(sem, s.bid)) return;
      var id = s.bid || (s.diaria ? "mov-dia" : "s" + i);
      if (vistos[id]) return;
      vistos[id] = 1;
      out.push({ id: id, n: plfNombre(s), min: s.min, tipo: plfTipo(s.fam || familia(s.t)) });
    });
    return out;
  }

  /* Las citas con hora de la agenda. Nada de «todo el día» ni cumpleaños: ese
     día no planifica ejercicio. La duración viene escrita como «45'», «1h» o
     «1h30»; si no trae, se cuenta media hora. */
  function plfMin(d) {
    d = String(d || "").replace(/\s/g, "");
    var m = d.match(/^(\d+)h(\d+)?$/);
    if (m) return (+m[1]) * 60 + (+(m[2] || 0));
    m = d.match(/^(\d+)'$/);
    return m ? +m[1] : 0;
  }
  function plfCitas(f) {
    var D = Agenda.datos, l = (D && D.dias && D.dias[f]) || [], out = [];
    l.forEach(function (x) {
      if (!x || x.c || x.todo || !x.h) return;
      var p = String(x.h).split(":"), c0 = (+p[0]) + (+(p[1] || 0)) / 60;
      if (isNaN(c0)) return;
      out.push({ k: f + "|" + x.h + "|" + x.t, n: x.t, c0: c0, c1: c0 + (plfMin(x.d) || 30) / 60 });
    });
    return out;
  }

  function plfGuardado(f) {
    var p = (ent().planificador || {})[f];
    return JSON.parse(JSON.stringify({ bloques: (p && p.bloques) || {}, citas: (p && p.citas) || {} }));
  }
  function plfGuardar(f, p) {
    var e = ent();
    if (!e.planificador) e.planificador = {};
    if (!e.planificadorSello) e.planificadorSello = {};
    var limpio = { bloques: {}, citas: {} }, n = 0, k;
    for (k in p.bloques) {
      var b = p.bloques[k];
      if (b && b.fin > b.ini) { limpio.bloques[k] = { ini: b.ini, fin: b.fin }; n++; }
    }
    for (k in p.citas) {
      var c = p.citas[k];
      if (c && (c.ida > 0 || c.vuelta > 0)) { limpio.citas[k] = { ida: c.ida || 0, vuelta: c.vuelta || 0 }; n++; }
    }
    if (n) e.planificador[f] = limpio; else delete e.planificador[f];
    e.planificadorSello[f] = new Date().toISOString();
    A.guardar("entreno");
  }

  /* Lo que se pinta: bloques (con o sin hora) y citas, con su hueco en la rejilla. */
  function plfItems(f) {
    var g = plfGuardado(f), out = [];
    plfBloques(f).forEach(function (b) {
      var p = g.bloques[b.id];
      b.ini = null; b.fin = null;
      if (p && p.fin > p.ini) {
        b.ini = Math.max(PLF.H0, p.ini); b.fin = Math.min(PLF.H1, p.fin);
        if (b.fin <= b.ini) b.ini = b.fin = null;
      }
      out.push(b);
    });
    plfCitas(f).forEach(function (c, i) {
      var v = g.citas[c.k] || {};
      c.cita = true; c.i = i;
      c.ini = c.c0 - (v.ida || 0) / 60; c.fin = c.c1 + (v.vuelta || 0) / 60;
      out.push(c);
    });
    return out;
  }

  function plfEtiqueta(it) {
    if (it.cita) {
      var ida = Math.round((it.c0 - it.ini) * 60), vu = Math.round((it.fin - it.c1) * 60);
      return plfHora(it.c0) + "–" + plfHora(it.c1) + (ida > 0 ? " · ida " + plfDur(ida) : "") +
        (vu > 0 ? " · vuelta " + plfDur(vu) : "");
    }
    var hueco = (it.fin - it.ini) * 60;
    return plfHora(it.ini) + "–" + plfHora(it.fin) + (hueco > it.min + 0.5 ? " · +" + plfDur(hueco - it.min) + " prep." : "");
  }

  function plfInterior(f, mirar) {
    var PX = PLF.PX, H0 = PLF.H0, H1 = PLF.H1, items = plfItems(f), h = "";
    var libres = items.filter(function (x) { return !x.cita && x.ini === null; });
    h += '<div class="plf-bols"><div class="plf-tit">Sin asignar <small>· bloques de este día sin hora</small></div><div class="plf-chips">';
    if (!libres.length) {
      h += '<span class="plf-vacio">' + (items.some(function (x) { return !x.cita; })
        ? "Todos los bloques del día tienen hora" : "Este día no tiene bloques") + "</span>";
    }
    libres.forEach(function (b) {
      h += '<span class="plf-chip plf-t-' + b.tipo + '"' + (mirar ? "" : ' draggable="true" data-plf-id="' + U.esc(b.id) + '"') +
        ">" + U.esc(b.n) + " " + plfDur(b.min) + "</span>";
    });
    h += "</div></div>";

    h += '<div class="plf-rej" data-plf-dia="' + f + '" style="height:' + ((H1 - H0) * PX) + 'px">';
    for (var hr = H0; hr < H1; hr++) {
      h += '<div class="plf-franja' + (hr % 2 ? "" : " par") + '" style="top:' + ((hr - H0) * PX) + "px;height:" + PX + 'px"></div>' +
        '<div class="plf-hora" style="top:' + ((hr - H0) * PX) + 'px">' + hr + ":00</div>";
    }
    h += '<div class="plf-hora" style="top:' + ((H1 - H0) * PX) + 'px">' + H1 + ':00</div>' +
      '<div class="plf-ult" style="top:' + ((H1 - H0) * PX) + 'px"></div>';

    var puestos = items.filter(function (x) { return x.ini !== null && x.fin > H0 && x.ini < H1; });
    /* las citas debajo y los bloques encima: si se pisan, se ve lo que él ha
       movido y la cita asoma con su borde rojo */
    puestos.sort(function (a, b) { return (a.cita ? 0 : 1) - (b.cita ? 0 : 1); });
    puestos.forEach(function (it) {
      var a = Math.max(H0, it.ini), z = Math.min(H1, it.fin);
      var choca = puestos.some(function (o) { return o !== it && o.ini < it.fin && o.fin > it.ini; });
      var cls = "plf-ev" + (it.cita ? " cita" : " plf-t-" + it.tipo) + (z - a <= PLF.PASO + 0.001 ? " corto" : "") +
        (choca ? " choca" : "");
      var at = it.cita ? ' data-plf-cita="' + it.i + '"' : ' data-plf-id="' + U.esc(it.id) + '"' + (mirar ? "" : ' draggable="true"');
      h += '<div class="' + cls + '"' + at + ' style="top:' + ((a - H0) * PX + 1) + 'px;height:' + ((z - a) * PX - 1) +
        'px" title="' + U.esc(it.n + " · " + plfEtiqueta(it)) + '">';
      if (it.cita) {
        if (it.c0 > a) h += '<div class="plf-viaje" style="top:0;height:' + ((it.c0 - a) * PX) + 'px"></div>';
        if (z > it.c1) h += '<div class="plf-viaje" style="bottom:0;height:' + ((z - it.c1) * PX) + 'px"></div>';
      } else if ((it.fin - it.ini) * 60 > it.min + 0.5) {
        h += '<div class="plf-prep" style="top:' + (it.min / 60 * PX) + 'px"></div>';
      }
      h += '<div class="plf-txt"><b>' + U.esc(it.n) + "</b> <small>" + U.esc(plfEtiqueta(it)) + "</small></div>";
      if (!mirar) {
        if (!it.cita) h += '<span class="plf-x" title="Quitar la hora">×</span>';
        h += '<div class="plf-asa arr" title="' + (it.cita ? "Tiempo de ida" : "Preparación antes") + '"></div>' +
          '<div class="plf-asa abj" title="' + (it.cita ? "Tiempo de vuelta" : "Preparación después") + '"></div>';
      }
      h += "</div>";
    });
    h += "</div>";
    if (mirar) h += '<p class="plf-pie">Las horas se colocan en el ordenador. El plan del día no cambia.</p>';
    return h;
  }

  /* la caja del ordenador (1/3) */
  function cajaPlanificador(f) {
    return '<div class="plf" data-plf-dia="' + f + '"><div class="plf-cab"><b>Planificador</b></div>' +
      '<div class="plf-cuerpo">' + plfInterior(f, false) + "</div></div>";
  }
  /* el botón del móvil, entre la tabla de la semana y el balance */
  function botonPlanificador(f) {
    return '<button type="button" class="btn plf-abrir" data-plf-abrir="' + f + '">Planificador</button>';
  }
  function plfRepintar(f) {
    var c = document.querySelector('.plf[data-plf-dia="' + f + '"] .plf-cuerpo');
    if (c) c.innerHTML = plfInterior(f, false);
  }
  function abrirPlanificador(f) {
    var caja = document.getElementById("modal-caja"), modal = document.getElementById("modal");
    if (!caja || !modal) return;
    var d = U.desdeISO(f), nom = DIA_LARGO[d.getDay()];
    caja.innerHTML = "<header><h2>Planificador · " + U.esc(nom.charAt(0).toUpperCase() + nom.slice(1) + " " +
      U.etiquetaFecha(f)) + "</h2>" +
      '<button class="cerrar" type="button" data-cerrar-guia="1" aria-label="Cerrar">×</button></header>' +
      '<div class="plf plf-mirar" data-plf-dia="' + f + '">' + plfInterior(f, true) + "</div>";
    modal.classList.add("abierta");
  }

  function plfItemDe(el, f) {
    var items = plfItems(f), id = el.getAttribute("data-plf-id"), ci = el.getAttribute("data-plf-cita");
    for (var i = 0; i < items.length; i++) {
      if (id !== null && !items[i].cita && items[i].id === id) return items[i];
      if (ci !== null && items[i].cita && String(items[i].i) === ci) return items[i];
    }
    return null;
  }

  /* Estirar por arriba o por abajo, de 15 en 15 min. En un bloque, lo que pase
     de su duración es preparación; en una cita, ida y vuelta, y la hora real de
     la cita no se puede recortar. */
  function plfEstirar(e, asa) {
    var ev = asa.closest(".plf-ev"), rej = asa.closest(".plf-rej");
    if (!ev || !rej) return;
    var f = rej.getAttribute("data-plf-dia"), it = plfItemDe(ev, f);
    if (!it) return;
    e.preventDefault(); e.stopPropagation();
    ev.setAttribute("draggable", "false");
    var arr = asa.classList.contains("arr"), PX = PLF.PX, H0 = PLF.H0, H1 = PLF.H1, P = PLF.PASO;
    var txt = ev.querySelector("small");
    function mover(m) {
      var h = plfRedondea(H0 + (m.clientY - rej.getBoundingClientRect().top) / PX);
      if (arr) it.ini = Math.max(H0, Math.min(h, it.cita ? it.c0 : it.fin - P));
      else it.fin = Math.min(H1, Math.max(h, it.cita ? it.c1 : it.ini + P));
      ev.style.top = ((it.ini - H0) * PX + 1) + "px";
      ev.style.height = ((it.fin - it.ini) * PX - 1) + "px";
      if (txt) txt.textContent = plfEtiqueta(it);
    }
    function soltar() {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      var g = plfGuardado(f);
      if (it.cita) g.citas[it.k] = { ida: Math.round((it.c0 - it.ini) * 60), vuelta: Math.round((it.fin - it.c1) * 60) };
      else g.bloques[it.id] = { ini: it.ini, fin: it.fin };
      plfGuardar(f, g);
      plfRepintar(f);
    }
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  }

  function ponerPlanificador() {
    if (plfPuesto) return;
    plfPuesto = true;
    var s = document.createElement("style");
    s.textContent = [
      ".plf-fila{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px;align-items:start}",
      ".plf-izq{min-width:0}",
      ".plf{border:1px solid var(--borde,#e3e7ec);border-radius:var(--radio,12px);background:#fff;margin-bottom:12px;box-shadow:var(--sombra,none)}",
      ".plf-cab{padding:10px 12px;border-bottom:1px solid #e3e7ec}.plf-cab b{font-size:15px}",
      ".plf-bols{padding:10px 12px;border-bottom:1px solid #e3e7ec;min-height:60px}",
      ".plf-bols.encima{background:#f2f7fd}",
      ".plf-tit{font-size:11px;letter-spacing:.04em;color:#6b7480;text-transform:uppercase}",
      ".plf-tit small{text-transform:none;letter-spacing:0;font-size:11px}",
      ".plf-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}",
      ".plf-chip{border-radius:8px;padding:4px 8px;font-size:12px;color:#fff;cursor:grab;user-select:none}",
      ".plf-vacio{font-size:12px;color:#6b7480}",
      ".plf-rej{position:relative;margin:10px 8px 12px 46px}",
      ".plf-rej.encima .plf-franja{background:#f2f7fd}",
      ".plf-hora{position:absolute;left:-40px;width:34px;text-align:right;font-size:11px;color:#6b7480;transform:translateY(-7px)}",
      ".plf-franja{position:absolute;left:0;right:0;border-top:1px solid #e3e7ec}",
      ".plf-franja::after{content:\"\";position:absolute;left:0;right:0;top:50%;border-top:1px dashed #f0f2f5}",
      ".plf-franja.par{background:#fcfdfe}",
      ".plf-ult{position:absolute;left:0;right:0;border-top:1px solid #e3e7ec}",
      ".plf-ev{position:absolute;left:2px;right:2px;border-radius:6px;padding:1px 6px;font-size:11px;line-height:1.2;" +
        "color:#fff;cursor:grab;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.12);user-select:none}",
      ".plf-ev .plf-txt{position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:10px}",
      ".plf-ev small{opacity:.85;font-size:inherit}",
      ".plf-ev.corto{padding:0 6px;font-size:10px;line-height:14px}",
      ".plf-ev.corto .plf-asa{height:4px}.plf-ev.corto .plf-x{font-size:11px;line-height:14px}",
      ".plf-ev.cita{background:#eef0f3;color:#1d2329;border-left:3px solid #9aa3ad;cursor:default}",
      ".plf-x{position:absolute;right:4px;top:0;cursor:pointer;opacity:.85;z-index:3}",
      ".plf-asa{position:absolute;left:0;right:0;height:6px;cursor:ns-resize;z-index:2}",
      ".plf-asa.arr{top:0}.plf-asa.abj{bottom:0}",
      ".plf-ev:hover .plf-asa{background:rgba(255,255,255,.35)}",
      ".plf-ev.cita:hover .plf-asa{background:rgba(0,0,0,.08)}",
      ".plf-ev.choca{outline:2px solid #c0392b;outline-offset:1px}",
      ".plf-ev.choca:not(.cita){opacity:.92}",
      ".plf-prep{position:absolute;left:0;right:0;bottom:0;pointer-events:none;" +
        "background:repeating-linear-gradient(45deg,rgba(255,255,255,.28) 0 4px,transparent 4px 8px)}",
      ".plf-viaje{position:absolute;left:0;right:0;pointer-events:none;" +
        "background:repeating-linear-gradient(45deg,rgba(0,0,0,.08) 0 4px,transparent 4px 8px)}",
      ".plf-t-bici{background:#4a78b8}.plf-t-fuerza{background:#8e5bb5}.plf-t-caminar{background:#5a9e5a}",
      ".plf-t-mov{background:#3aa0a0}.plf-t-otro{background:#7a8794}",
      "#vista-entreno .plf-fila>.plf{border-top:3px solid var(--azul)}",
      ".plf-mirar{border:0;margin:0}.plf-mirar .plf-ev,.plf-mirar .plf-chip{cursor:default}",
      ".plf-pie{font-size:12px;color:#6b7480;margin:0 12px 6px}",
      ".plf-abrir{display:none}",
      "@media (max-width:900px){.plf-fila{display:block}.plf-fila>.plf{display:none}" +
        ".plf-abrir{display:block;width:100%;margin:10px 0 0}" +
        /* en el móvil las dos tarjetas de la semana se ven como una sola */
        ".plf-tarj1:has(+ .plf-fila .plf-tarj2){margin-bottom:0;border-bottom:0;" +
          "border-bottom-left-radius:0;border-bottom-right-radius:0;padding-bottom:4px}" +
        "#vista-entreno .plf-tarj2{border-top:0;border-top-left-radius:0;border-top-right-radius:0;padding-top:4px}}"
    ].join("\n");
    document.head.appendChild(s);

    function zona(e) {
      var t = e.target;
      return (t && t.closest) ? (t.closest(".plf:not(.plf-mirar) .plf-rej") || t.closest(".plf:not(.plf-mirar) .plf-bols")) : null;
    }
    document.addEventListener("dragstart", function (e) {
      var t = e.target, el = (t && t.closest) ? t.closest(".plf:not(.plf-mirar) [data-plf-id]") : null;
      if (!el) return;
      var caja = el.closest(".plf");
      plfLlevando = { id: el.getAttribute("data-plf-id"), dia: caja.getAttribute("data-plf-dia"),
                      agarre: el.classList.contains("plf-ev") ? (e.clientY - el.getBoundingClientRect().top) : 0 };
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", "plf:" + plfLlevando.id); } catch (x) {}
      }
    });
    document.addEventListener("dragend", function () {
      plfLlevando = null;
      var v = document.querySelectorAll(".plf-rej.encima, .plf-bols.encima");
      for (var i = 0; i < v.length; i++) v[i].classList.remove("encima");
    });
    document.addEventListener("dragover", function (e) {
      if (!plfLlevando) return;
      var z = zona(e);
      if (!z) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      z.classList.add("encima");
    });
    document.addEventListener("dragleave", function (e) {
      var z = zona(e);
      if (z && !z.contains(e.relatedTarget)) z.classList.remove("encima");
    });
    document.addEventListener("drop", function (e) {
      if (!plfLlevando) return;
      var z = zona(e), L = plfLlevando;
      plfLlevando = null;
      if (!z) return;
      e.preventDefault();
      z.classList.remove("encima");
      var f = L.dia, g = plfGuardado(f), b = null, bl = plfBloques(f);
      for (var i = 0; i < bl.length; i++) if (bl[i].id === L.id) b = bl[i];
      if (!b) return;
      if (z.classList.contains("plf-bols")) {
        delete g.bloques[b.id];
      } else {
        var prev = g.bloques[b.id];
        var largo = (prev && prev.fin > prev.ini) ? prev.fin - prev.ini : Math.ceil(b.min / 15) * PLF.PASO;
        largo = Math.min(largo, PLF.H1 - PLF.H0);
        var ini = plfRedondea(PLF.H0 + (e.clientY - z.getBoundingClientRect().top - L.agarre) / PLF.PX);
        ini = Math.max(PLF.H0, Math.min(ini, PLF.H1 - largo));
        g.bloques[b.id] = { ini: ini, fin: ini + largo };
      }
      plfGuardar(f, g);
      plfRepintar(f);
    });
    document.addEventListener("pointerdown", function (e) {
      var t = e.target, asa = (t && t.closest) ? t.closest(".plf:not(.plf-mirar) .plf-asa") : null;
      if (asa) plfEstirar(e, asa);
    });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var x = t.closest(".plf:not(.plf-mirar) .plf-x");
      if (x) {
        e.preventDefault(); e.stopPropagation();
        var ev = x.closest(".plf-ev"), f = x.closest(".plf").getAttribute("data-plf-dia"), g = plfGuardado(f);
        delete g.bloques[ev.getAttribute("data-plf-id")];
        plfGuardar(f, g);
        plfRepintar(f);
        return;
      }
      var ab = t.closest("[data-plf-abrir]");
      if (ab) { e.preventDefault(); abrirPlanificador(ab.getAttribute("data-plf-abrir")); }
    }, true);
  }

  /* ==================== ARRASTRAR BLOQUES ====================
     Los dos toques —bloque y luego día— son lo que funciona en el móvil. Pero
     en el ordenador lo natural es arrastrar, y así estaba en el boceto que
     Carlos aprobó: probó a arrastrar, no pasó nada, y con razón dijo que no
     coincidía. Las dos formas conviven: el arrastre para el ratón, los dos
     toques para el dedo. (24-sep-2026.) */
  var arrastrePuesto = false, llevando = null;

  function ponerArrastre() {
    if (arrastrePuesto) return;
    arrastrePuesto = true;

    function bloqueDe(e) {
      var t = e.target;
      return (t && t.closest) ? t.closest("[data-blq]") : null;
    }
    function destinoDe(e) {
      var t = e.target;
      if (!t || !t.closest) return null;
      return t.closest("[data-dia]") || t.closest(".bl-bandeja");
    }
    document.addEventListener("dragstart", function (e) {
      var b = bloqueDe(e);
      if (!b) return;
      var pb = b.getAttribute("data-blq").split(":");
      llevando = { desde: pb[0], bid: pb[1] };
      bloqueSel = null;                       // arrastrando no hace falta el aviso
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", b.getAttribute("data-blq")); } catch (x) {}
      }
      b.classList.add("llevando");
      /* LA ZONA DE SOLTAR SE ENCIENDE AL ARRASTRAR  ·  6-oct-2026. Carlos:
         «esa ventana debería aparecer si arrastras y si lo dejas ahí se queda
         esperando». La bandeja está siempre, pero en reposo es una línea
         discreta; en cuanto coges un bloque se ilumina para que se vea dónde
         soltarlo. */
      document.body.classList.add("arrastrando-bloque");
    });
    document.addEventListener("dragend", function () {
      llevando = null;
      document.body.classList.remove("arrastrando-bloque");
      var v = document.querySelectorAll(".dia-bl.llevando, .ent-dia.encima, .bl-bandeja.encima");
      for (var i = 0; i < v.length; i++) v[i].classList.remove("llevando", "encima");
    });
    document.addEventListener("dragover", function (e) {
      if (!llevando) return;
      var d = destinoDe(e);
      if (!d) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      d.classList.add("encima");
    });
    document.addEventListener("dragleave", function (e) {
      var d = destinoDe(e);
      if (d) d.classList.remove("encima");
    });
    document.addEventListener("drop", function (e) {
      if (!llevando) return;
      var d = destinoDe(e);
      if (!d) return;
      e.preventDefault();
      d.classList.remove("encima");
      document.body.classList.remove("arrastrando-bloque");
      var sMov = semanaDe(llevando.desde);
      if (!sMov) { llevando = null; return; }
      if (d.classList.contains("bl-bandeja")) {
        moverBloque(sMov, llevando.bid, null);
      } else {
        var iso = d.getAttribute("data-dia"), sDest = semanaDe(iso);
        if (!sDest || sDest.desde !== sMov.desde) {
          U.toast("Ese día es de otra semana");
          llevando = null; pintarConservando(); return;
        }
        moverBloque(sMov, llevando.bid, iso);
      }
      llevando = null;
      pintarConservando();
    });
  }

  function ponerTip() {
    if (tipPuesto) return;
    tipPuesto = true;

    function mover(e) {
      var caja = e.target.closest ? e.target.closest(".graf-caja") : null;
      if (!caja) { quitar(); return; }
      var svg = caja.querySelector(".evo-svg"), tip = caja.querySelector(".graf-tip"),
          guia = caja.querySelector(".graf-guia");
      if (!svg || !tip) return;
      var esc = (svg.getAttribute("data-esc") || "").split("|");
      var pts = (svg.getAttribute("data-pts") || "").split(",").filter(function (x) { return x; });
      var pts2 = (svg.getAttribute("data-pts2") || "").split(",").filter(function (x) { return x; });
      var lab1 = svg.getAttribute("data-lab1") || "", lab2 = svg.getAttribute("data-lab2") || "";
      if (esc.length < 10 || !pts.length) return;

      var t0 = +esc[0], t1 = +esc[1], min = +esc[2], max = +esc[3], W = +esc[4],
          H = +esc[5], L = +esc[6], R = +esc[7], T = +esc[8], B = +esc[9];
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var px = (e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0));
      var xVb = (px - r.left) * (W / r.width);                 // píxeles → unidades del viewBox
      var frac = (xVb - L) / (W - L - R);
      var t = t0 + frac * (t1 - t0);

      /* el punto más cercano en el tiempo */
      var mejor = null, mejorD = Infinity, iMejor = -1;
      pts.forEach(function (par, i) {
        var c = par.split(":");
        var ms = U.desdeISO(c[0]).getTime(), d = Math.abs(ms - t);
        if (d < mejorD) { mejorD = d; iMejor = i; mejor = { f: c[0], v: parseFloat(c[1]), ms: ms }; }
      });
      if (!mejor) return;

      var xPt = L + (W - L - R) * ((mejor.ms - t0) / (t1 - t0));
      var yPt = T + (H - T - B) * (1 - (mejor.v - min) / (max - min));
      var esc2 = r.width / W;                                   // unidades → píxeles
      var uni = svg.getAttribute("data-uni") || "";

      /* el compañero del mismo día, si lo hay: la baja junto a la alta */
      var v2 = null;
      if (pts2.length) {
        /* con varias tomas el mismo día, la pareja es la de la misma posición */
        if (pts2.length === pts.length && iMejor >= 0 &&
            pts2[iMejor].split(":")[0] === mejor.f) {
          v2 = parseFloat(pts2[iMejor].split(":")[1]);
        } else {
          pts2.forEach(function (par2) {
            var c2 = par2.split(":");
            if (c2[0] === mejor.f) v2 = parseFloat(c2[1]);
          });
        }
      }
      function numTip(x) { return Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : num(x); }
      var texto = v2 !== null
        ? (lab1 ? U.esc(lab1) + " " : "") + U.esc(numTip(mejor.v)) + " · " +
          (lab2 ? U.esc(lab2) + " " : "") + U.esc(numTip(v2)) + (uni ? " " + U.esc(uni) : "")
        : U.esc(numTip(mejor.v)) + (uni ? " " + U.esc(uni) : "");
      var conAno = svg.getAttribute("data-ano") === "1";
      tip.innerHTML = "<b>" + texto + "</b>" +
        "<span>" + U.esc(U.etiquetaFecha(mejor.f) +
          (conAno ? " de " + U.desdeISO(mejor.f).getFullYear() : "")) + "</span>";
      tip.style.display = "block";
      var ancho = tip.offsetWidth || 90;
      var x = xPt * esc2 - ancho / 2;
      if (x < 0) x = 0;
      if (x + ancho > r.width) x = r.width - ancho;
      tip.style.left = x + "px";
      tip.style.top = Math.max(0, yPt * esc2 - tip.offsetHeight - 8) + "px";
      if (guia) {
        guia.style.display = "block";
        guia.style.left = (xPt * esc2) + "px";
      }
    }

    function quitar() {
      var t = document.querySelectorAll(".graf-tip, .graf-guia");
      for (var i = 0; i < t.length; i++) t[i].style.display = "none";
    }

    document.addEventListener("mousemove", mover, { passive: true });
    document.addEventListener("touchmove", mover, { passive: true });
    document.addEventListener("touchend", quitar, { passive: true });
    /* nada de mouseleave en captura: salta al pasar por cada hijo de la propia
       gráfica y apagaba la ventanita al instante. Con salirse de la caja basta. */
  }

  /* ==================== ARRANQUE ==================== */

  /* Al abrir la app se aterriza en El Plan, no en el menú. Es lo primero que
     se hace por la mañana: pesarse, anotar las medidas y ver qué toca. Antes
     había que cambiar de pestaña cada día para llegar.

     Se espera a que el vídeo de bienvenida se quite solo: mientras está, la
     portada tapa todo y cambiar de pestaña detrás no serviría de nada. */
  function abrirEnElPlan() {
    var vueltas = 0;
    (function esperar() {
      if (document.getElementById("portada") && vueltas++ < 900) {
        return setTimeout(esperar, 100);                      // hasta un minuto y medio
      }
      var btn = document.querySelector('#pestanas [data-vista="entreno"]');
      if (!btn) return;                                       // sin pestaña no hay nada que hacer
      irAlPlan = true;                                        // lo lee el manejador de la pestaña
      lunesVista = null;                                      // la semana de hoy
      btn.click();                                            // reusa el cambio de vista de siempre
    })();
  }

  /* CADA MAÑANA, AUNQUE LA APP NO SE HAYA CERRADO  ·  29-sep-2026.
     En el móvil la app se queda dormida en segundo plano y al volver sigue
     donde se dejó: el arranque de arriba no se repite. Así que al volver a
     verla, si la última vez que se vio fue otro día, se va a El Plan de hoy. */
  var ultimoDiaVisto = U ? U.hoyISO() : null;
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") return;
    var hoyV = U.hoyISO();
    if (ultimoDiaVisto && hoyV !== ultimoDiaVisto) abrirEnElPlan();
    ultimoDiaVisto = hoyV;
  });

  function arrancar() {
    if (!U || !A || !P) return;
    if (!A.estado) { setTimeout(arrancar, 80); return; }      // esperamos a que app.js inicie el almacén
    /* Se espera al almacén grande de las cachés, como mucho 1,5 s: si tarda
       más, se arranca igual leyendo de lo que haya (v523). */
    if (!CacheGrande.listo() && !arrancar.esperado) {
      arrancar.esperado = true;
      var yaVa = false, go = function () { if (!yaVa) { yaVa = true; arrancar(); } };
      CacheGrande.alListo(go); setTimeout(go, 1500);
      return;
    }
    inyectarEstilos();
    inyectarHtml();
    conectar();
    ponerTip();
    ponerArrastre();
    ponerPlanificador();
    if (Salud.deCache()) Salud.sembrarPesos();                // lo de la última vez, para pintar ya
    try { migrarIdsBloques(); } catch (e) { if (global.console) global.console.warn("migrar ids:", e); }
    pintar();
    abrirEnElPlan();
    /* el ECG y la tensión del correo: dos ficheros pequeños, en paralelo */
    var repintaSiDentro = function () {
      var v = document.getElementById("vista-entreno");
      if (v && v.classList.contains("activa")) pintarConservando();
    };
    Ecg.cargar(repintaSiDentro);
    SensorLogger.cargar(repintaSiDentro);                     // v526: el ECG propio
    EcgUltimo.cargar(repintaSiDentro);
    RevGarmin.cargar(repintaSiDentro);
    DiarioSalud.cargar(repintaSiDentro);
    Agenda.cargar(repintaSiDentro);
    TensionCorreo.cargar(repintaSiDentro);
    Historial.cargar(repintaSiDentro);
    Salud.cargar(false, function () {                         // y en segundo plano, lo de hoy
      var n = Salud.sembrarPesos();
      if (n) U.toast(n === 1 ? "1 peso traído de intervals" : n + " pesos traídos de intervals");
      var v = document.getElementById("vista-entreno");
      /* Y éste es el que más veces le habrá saltado: al arrancar se pinta con
         la copia guardada y uno o dos segundos después llega salud.json. */
      if (v && v.classList.contains("activa")) pintarConservando();
    });
  }

  /* ==================== EL PUENTE CON LA COMIDA ====================

     La otra mitad de la app —el menú— necesita saber dos cosas que sólo viven
     aquí: qué te toca hacer hoy según el plan, y qué hiciste de verdad según
     intervals. Con lo primero puede subir el objetivo de calorías por la
     mañana; con lo segundo, corregirlo por la tarde.

     Se publica como un objeto en la ventana y no metiendo el plan en el
     almacén, porque el cálculo de qué sesión toca cada día no es una tabla:
     depende de la semana, del desfase que llevas y de la talla que eligieras,
     y eso es de aquí. Duplicarlo en el otro fichero era garantizar que un día
     dijeran cosas distintas.

     LAS KILOCALORÍAS NO SALEN DE UNA TABLA DE MET: salen de SUS PROPIAS
     SALIDAS del último año. Y la diferencia no es pequeña — medido el
     20-sep-2026, su rodillo pasó de 9,6 kcal/min de mediana histórica a 5,6 en
     el último año: la misma hora que antes le costaba 574 kcal ahora le cuesta
     333, porque mueve menos vatios. Una tabla fija le habría regalado un 70%
     en cada sesión, justo en el deporte donde más entrena. */

  /* De qué familia es cada deporte, para juntar sus kilocalorías por minuto.
     El senderismo va aparte de caminar a propósito: 6,9 contra 4,9. */
  var FAM_KCAL = {
    and: "caminar", pas: "caminar", cor: "correr", sen: "sender",
    bici: "bici", rod: "bici", fue: "fuerza"
  };
  /* Lo medido el 20-sep-2026 sobre sus salidas, por si algún día no hubiera
     bastantes para calcularlo en caliente. No es una tabla de manual: son sus
     propias medianas. */
  var KCAL_MIN_BASE = { caminar: 4.9, sender: 6.9, bici: 5.6, fuerza: 5.2,
                        correr: 4.7, movilidad: 0, otra: 4.0 };
  var cacheTasas = null;

  /* Mediana de kcal por minuto de cada familia, con SUS salidas del último año.
     Sólo cuentan las que midió el reloj y pasan del cuarto de hora: una sesión
     de diez minutos no mide nada, y una estimación no puede calibrar a otra. */
  function tasasKcalMin() {
    if (cacheTasas) return cacheTasas;
    var por = {}, lista = actividadesJuntas(), desde = U.sumarDias(U.hoyISO(), -365);
    lista.forEach(function (a) {
      var f = FAM_KCAL[a.dep];
      if (!f) return;
      var k = a.kcal_netas, m = a.min_mov;
      if (!k || !m || m < 15) return;
      if (String(a.fecha || "").slice(0, 10) < desde) return;
      (por[f] = por[f] || []).push(k / m);
    });
    var out = {}, f2;
    for (f2 in KCAL_MIN_BASE) out[f2] = KCAL_MIN_BASE[f2];
    for (f2 in por) {
      var v = por[f2];
      if (v.length < 5) continue;                 // con cuatro salidas no se calibra
      v.sort(function (a, b) { return a - b; });
      var i = Math.floor(v.length / 2);
      out[f2] = v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2;
      out[f2 + "_n"] = v.length;
    }
    cacheTasas = out;
    return out;
  }

  /* La familia de una sesión del plan, por su texto. `familia()` mete el
     senderismo dentro de caminar —allí le vale—, pero aquí no: cuesta un 40%
     más y son 100 kcal de diferencia en una hora. */
  function famDeTexto(txt) {
    /* Con los acentos quitados, como hace `familia()`. Sin esto «Elíptica» no
       casaba con `eliptic` y se iba al saco de «otra» — un fallo que sólo
       aparece con los nombres que escribe él, no con los que pone Garmin. */
    var t = String(txt || "").toLowerCase()
      .replace(/[áà]/g, "a").replace(/[éè]/g, "e").replace(/[íì]/g, "i")
      .replace(/[óò]/g, "o").replace(/[úù]/g, "u");
    /* «montañ» Y «montan»: la eñe no se toca al normalizar, así que una sola de
       las dos dejaría fuera la mitad de los nombres. */
    if (/sender|montañ|montan|cumbre|pico/.test(t)) return "sender";
    /* TODO LO DE GIMNASIO ES LA MISMA FAMILIA, y no por lo que trabaja sino por
       el hueco que ocupa: si el plan pedía una sesión de sala y fuiste a la
       sala, da igual que acabaras haciendo remo, pilates o elíptica — esa
       sesión ya está hecha y su previsión sobra. Separarlas dejaría la
       previsión de fuerza esperando para siempre y sumaría las dos cosas.
       Va antes que `familia()` porque allí el remo tiene cajón propio, que le
       sirve para marcar la casilla del plan pero no para esto. */
    if (/remo|row|pilates|eliptic|elliptic|gimnas|maquin|circuito|funcional/.test(t)) return "fuerza";
    var f = familia(txt);
    if (f === "caminar") return "caminar";
    if (f === "bici") return "bici";
    if (f === "fuerza") return "fuerza";
    if (f === "correr") return "correr";
    if (f === "movilidad") return "movilidad";
    /* Lo que no se reconoce cae aquí, y cae junto: una previsión sin clasificar
       la taparía cualquier salida sin clasificar. De sus 360 actividades
       recientes sólo caía una, y era un «Rowing» que ahora va a sala. */
    return "otra";
  }

  global.KHBEntreno = {
    /* ¿PUEDO YA CONTESTAR? (2-oct-2026). El menú se pinta antes de que lleguen
       los datos de salud, así que `real()` devuelve lista vacía durante los
       primeros segundos y `previsto()` también mientras no esté el plan. Quien
       pregunte en ese rato se lleva un «hoy no entrenas» que no es verdad.
       Esto devuelve un sello que cambia en cuanto el puente tiene con qué
       responder, para que el que guarde la respuesta sepa cuándo tirarla.
       (Carlos, 2-oct-2026: «¿por qué hoy no puedo elegir merienda o almuerzo?»,
       con la ficha del día diciendo +156 kcal de entreno.) */
    sello: function () {
      return (Salud.datos ? "s" : "-") + (P && P.rampa ? "p" : "-");
    },

    /* LA RUTINA QUE TOCABA, para la ficha de una sesión de fuerza.
       Los nombres de los ejercicios sólo llegan con la exportación de Garmin
       —cada dos meses—, así que entre medias la ficha enseña tres filas que
       dicen «sin identificar» y nada más. Con esto puede enseñar al lado lo que
       el plan mandaba hacer, marcado como previsto, hasta que llegue lo real.

       Se busca por el nombre de la actividad: «Fuerza A corta» lleva dentro
       «Fuerza A». Si no cuadra ninguna, se devuelve null y la ficha no inventa
       nada: no se adivina por el día de la semana, porque una sesión movida de
       día daría la rutina equivocada con toda la seguridad del mundo. */
    rutinaPrevista: function (nombre) {
      var s = sesionDeTexto(nombre);
      if (!s) return null;
      return { n: s.n, min: s.min, mov: s.mov.map(function (m) {
        return { n: m.n, s: m.s, r: m.r, kg: m.kg || null, goma: m.goma || null,
                 nota: m.nota || "" };
      }) };
    },

    /* Qué toca hoy según el plan, con lo que costaría. Los días fuera del plan
       devuelven lista vacía, no ceros. */
    previsto: function (iso) {
      if (!P || !P.rampa) return [];
      var sem = semanaDe(iso);
      if (!sem) return [];
      var tasas = tasasKcalMin();
      return sesionesDe(iso, sem, tallaDe(sem)).map(function (s) {
        /* 22-oct-2026: el bolsillo ya trae `fam` bueno en cada bloque («largo»
           es bici porque lo dice `mete(fam,…)»), pero esto lo tiraba y volvía a
           adivinarlo del TEXTO con `famDeTexto`. «Salida larga» no lleva
           ninguna palabra de las que reconoce («bici», «rodillo», «ciclis»…),
           así que caía en «otra» y el ciclismo real del reloj —family «bici»—
           nunca la tapaba: las dos sumaban al objetivo del día. Usar el `fam`
           del bloque cuando ya viene (plantillas sueltas y excepciones no lo
           traen, y ahí sigue haciendo falta adivinarlo del texto). */
        var f = s.fam || famDeTexto(s.t);
        var min = s.min || 0;
        return { t: s.t, min: min, fam: f, grande: !!s.grande,
                 kcal: Math.round(min * (tasas[f] || 0)) };
      }).filter(function (s) { return s.min > 0; });
    },

    /* Qué hiciste de verdad, según intervals. Las kilocalorías son las NETAS
       —lo que costó moverse por encima de estar vivo— porque el objetivo del
       día ya cuenta el metabolismo basal de esas horas. */
    real: function (iso) {
      if (!Salud.datos) return [];
      return Salud.actividades(iso).map(function (a) {
        /* La familia sale del nombre y del tipo, que es lo único que trae
           salud.json: el deporte lo decide la app al pintar, no el fichero.
           Hace falta para emparejar cada salida con la sesión que la esperaba. */
        return { id: a.id, nombre: a.nombre || a.tipo || "Actividad",
                 min: Math.round(a.min_mov || 0),
                 kcal: (a.kcal_netas != null) ? Math.round(a.kcal_netas) : null,
                 fam: famDeTexto((a.nombre || "") + " " + (a.tipo || "")),
                 dep: a.dep || null };
      });
    },

    /* Para poder enseñar de dónde sale el número, que si no parece magia. */
    tasas: tasasKcalMin
  };

  /* cuando la sincronización termina, el pase pendiente se calcula ya y, si
     cambia algo, se repinta lo que se esté viendo */
  global.addEventListener("khb-sync-al-dia", function () {
    try {
      if (aplicarPases() > 0 && document.getElementById("vista-entreno")) pintarConservando();
    } catch (e) { console.warn("pase tras sincronizar:", e); }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();

})(window);
