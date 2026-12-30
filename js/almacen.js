/* almacen.js — estado de la aplicación, cálculos y persistencia local */
(function (global) {

  /* Qué venía del catálogo grande, apuntado antes de mezclar `datos/nuevos.js`.
     Sirve para saber qué es tuyo y qué es mío sin tener que marcarlo a mano. */
  var SEMILLA_BASE = null;

  /* COMPARAR DOS FICHAS SIN QUE EL ORDEN DE LOS CAMPOS MIENTA.
     El 22-sep-2026 la primera subida se llevó 34 ingredientes y 36 recetas que
     no habían cambiado en nada: se comparó el texto tal cual, y {n, sal} no es
     la misma cadena que {sal, n} aunque digan lo mismo. Aquí se ordenan las
     claves antes de comparar, y se ignora `tocado`, que es la hora y no el dato. */
  function canon(x) {
    if (x === null || typeof x !== "object") return JSON.stringify(x === undefined ? null : x);
    if (Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
    var ks = Object.keys(x).sort(), partes = [];
    for (var i = 0; i < ks.length; i++) {
      if (ks[i] === "tocado") continue;
      if (x[ks[i]] === undefined) continue;
      partes.push(JSON.stringify(ks[i]) + ":" + canon(x[ks[i]]));
    }
    return "{" + partes.join(",") + "}";
  }

  "use strict";

  var CLAVE = "asistente-alimentacion-v1";

  /* M9 · 10-oct-2026 — SI NO SE PUEDE GUARDAR, SE DICE.
     Había unos ochenta `try { setItem } catch {}` vacíos: si la memoria del
     navegador se llenaba, lo apuntado se perdía al recargar y nadie se enteraba.
     Ahora todos pasan por aquí. Si falla, sale una franja roja que no se va
     sola, con el tamaño del estado, y queda apuntado en `Almacen.errorGuardar`
     (lo enseña también el medidor de Ajustes). */
  /* M10 · 10-oct-2026 — EL MENÚ PRIMERO, LAS CACHÉS DESPUÉS.
     La franja roja salió con el estado en 0,35 MB: no estaba lleno el menú,
     estaban llenas las cachés de salud y entreno (copias de ficheros del
     repositorio, más de 2,5 MB) que comparten los ~5 MB del navegador.
     Esas cachés se vuelven a bajar solas, así que si el menú no cabe se
     tiran y se reintenta UNA vez. También se tiran al arrancar las versiones
     viejas que se quedaron olvidadas (p. ej. khb-trazos-strava-v3 cuando ya
     se usa la v4). Solo se tocan claves de esta lista: nada de lo que
     apunta Carlos (khb-sobran-pedidas, menús, borradores) entra aquí. */
  var CACHES_KHB = /^khb-(salud-cache|salud-hist|archivo-actividad|act-hist|trazos-strava|curva|rodillo|revisiones|monte|ecg|tension-correo|historial|ecg-ultimo|rev-garmin|diario-salud|agenda|fuerza|casos|nombres|rutas-nuevas|rutas-indice)-v(\d+)$/;

  function clavesCache() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), m = k && k.match(CACHES_KHB);
        if (m) out.push({ k: k, base: m[1], ver: +m[2], tam: (localStorage.getItem(k) || "").length });
      }
    } catch (e) {}
    return out;
  }

  /* Tira las versiones viejas (se queda con la más alta de cada caché). */
  function limpiarCachesViejas() {
    var lista = clavesCache(), mayor = {}, n = 0;
    lista.forEach(function (c) { if (!(c.base in mayor) || c.ver > mayor[c.base]) mayor[c.base] = c.ver; });
    lista.forEach(function (c) {
      if (c.ver < mayor[c.base]) { try { localStorage.removeItem(c.k); n++; } catch (e) {} }
    });
    return n;
  }

  /* Tira TODAS las cachés, de la más grande a la más pequeña. */
  function vaciarCaches() {
    var lista = clavesCache().sort(function (a, b) { return b.tam - a.tam; }), n = 0;
    lista.forEach(function (c) { try { localStorage.removeItem(c.k); n++; } catch (e) {} });
    return n;
  }

  /* EL CATÁLOGO NO SE GUARDA EN EL NAVEGADOR  ·  1-dic-2026
     Carlos, con el aviso rojo delante: «no se ha podido guardar en este aparato
     (memoria del navegador llena, 1,78 MB)». De esos 1,78 millones de letras,
     más de un millón eran una COPIA del catálogo —todas las recetas y todos los
     ingredientes— que la app ya se carga de `datos/recetas.js` y
     `datos/ingredientes.js` en cada arranque. Se guardaba dos veces lo mismo y
     el navegador, que cuenta dos bytes por letra sobre un tope de 5 MB para
     todo el sitio, se quedó sin sitio.
     Lo que sube a GitHub ya iba podado por `paquete()` desde hace meses: 851 KB
     contra 1,78 MB. Aquí se hace lo mismo y por el mismo criterio —se queda lo
     que NO es idéntico al catálogo publicado— con una diferencia importante:
     una receta que él borró lleva `borrada` y por tanto NO es idéntica, así que
     se guarda y no vuelve a aparecer al arrancar. `paquete()` sí la quita, y por
     eso no se reutiliza aquí.
     Al volver a abrir, el bloque de ALTAS NUEVAS de `reparar()` repone lo que
     falta desde los ficheros de datos: eso ya existía y es lo que hace que esto
     sea un cambio pequeño. Si por lo que sea no hay semilla todavía, se guarda
     entero: mejor grande que incompleto. */
  function paraGuardar(est) {
    var base = SEMILLA_BASE;
    if (!est || !base || !base.ing || !base.rec) return est;
    var delCatalogo = function (x, dic) {
      if (!x || !x.id) return false;
      /* `tocado` NO SE PIERDE. `canon` lo ignora a propósito al comparar, pero es
         la hora con la que la sincronización decide quién manda al juntar dos
         aparatos: una ficha que él corrigió y que luego absorbí en el catálogo
         queda igual que la mía y aun así tiene que viajar con su hora. Si la
         poda se la llevara, el otro aparato podría quedarse con la copia vieja.
         Son 81 fichas de las suyas y pesan nada. */
      if (x.tocado) return false;
      var b = dic[x.id];
      return b !== undefined && canon(x) === b;
    };
    var copia = {}, k;
    for (k in est) { if (Object.prototype.hasOwnProperty.call(est, k)) copia[k] = est[k]; }
    copia.ingredientes = (est.ingredientes || []).filter(function (x) { return !delCatalogo(x, base.ing); });
    copia.recetas = (est.recetas || []).filter(function (x) { return !delCatalogo(x, base.rec); });
    copia.catalogoFuera = 1;        /* marca: al leerlo hay que reponer el catálogo */
    return copia;
  }

  function escribirEstado(est, reintento) {
    var txt;
    try { txt = JSON.stringify(paraGuardar(est)); } catch (e0) { return false; }
    try {
      localStorage.setItem(CLAVE, txt);
      if (global.Almacen && global.Almacen.errorGuardar) {
        global.Almacen.errorGuardar = null;
        var vieja = global.document && document.getElementById("aviso-sin-guardar");
        if (vieja) vieja.remove();
      }
      if (global.Almacen) global.Almacen.tamGuardado = txt.length;
      return true;
    } catch (e) {
      if (!reintento && vaciarCaches() > 0) return escribirEstado(est, true);
      var info = { f: new Date().toISOString(), tam: txt.length, porque: String((e && e.name) || e) };
      if (global.Almacen) global.Almacen.errorGuardar = info;
      try {
        if (global.document && document.body && !document.getElementById("aviso-sin-guardar")) {
          var d = document.createElement("div");
          d.id = "aviso-sin-guardar";
          d.setAttribute("role", "alert");
          /* En el flujo de la página y no fija encima: fija tapaba la barra y
             las pestañas, justo las que llevan a Ajustes → «Subir ahora». */
          d.style.cssText = "position:relative;background:#b23a30;color:#fff;" +
                            "padding:10px 14px;font:600 14px/1.35 system-ui,sans-serif;text-align:center";
          d.textContent = "\u26a0 No se ha podido guardar en este aparato (memoria del navegador llena, " +
                          (Math.round(info.tam / 1024 / 10.24) / 100) + " MB). Lo último puede perderse al " +
                          "recargar: sincroniza con GitHub ahora.";
          document.body.insertBefore(d, document.body.firstChild);
        }
      } catch (e2) {}
      return false;
    }
  }

  var Almacen = {
    estado: null,
    suscriptores: [],

    /* ---------- arranque ---------- */
    iniciar: function () {
      limpiarCachesViejas();
      var guardado = null;
      try { guardado = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { guardado = null; }
      this.estado = guardado && guardado.v ? guardado : this.estadoInicial();
      this.reparar();
      this._griegoCena8oct();
      this._despensaSinCobrar8nov();
      this._devolver5nov();
      this._devolver5nov();
      /* Si el arranque ha congelado días, se escribe ya: si no, a la próxima
         recarga se volvería a congelar contra unas recetas que quizá hayan
         cambiado entretanto, que es justo lo que esto viene a evitar. */
      if (this._fotosNuevas) { escribirEstado(this.estado); }
      this._reiniciarFotoDias();   /* punto de partida: nada ha cambiado todavía */
      return this.estado;
    },

    /* EL YOGUR GRIEGO DE LA CENA DEL 8-OCT (8-oct-2026). Carlos lo pasó a «solo
       Carlos» después de marcarlo comido, y el descuento se quedó en dos.
       La v506 lo arreglaba UNA VEZ al arrancar, con marca, y falló: el aparato
       que la abrió primero aún no tenía el cambio a «solo Carlos» (llegó al
       sincronizar, después), no hizo nada y puso la marca, y la marca viajó a
       los demás. Ahora no lleva marca: mira el dato. Si la cena de ese día
       sigue con dos descontados y es solo suya, devuelve uno; al hacerlo la
       nota queda en uno y ya no vuelve a actuar. Se mira al arrancar y después
       de cada sincronización. */
    /* EL ✓ QUE NO DESCONTABA  ·  una sola vez, 8-nov-2026.
       Del 6 de noviembre en adelante el ✓ de la vista de dia escribia la marca
       y no llamaba a `marcarComido` del motor, asi que no hacia la foto del
       plato ni tocaba la despensa. Medido en las copias diarias del repo: del
       29-oct al 4-nov el gasto seguia al ✓ casi plato por plato; el 6 de
       noviembre, 12 platos marcados y CERO descuentos; el 7 y el 8 igual. No se
       perdio por el camino: no llego a hacerse.
       Esto cobra lo que quedo sin cobrar entre el 5 y el 8 de noviembre.
       `gastarDespensa` no descuenta dos veces —mira si ya hay nota de gasto de
       ese plato—, asi que pasar por encima de lo que si se cobro no hace nada.
       Probado en seco contra su estado del 8-nov a las 19:36: 31 platos, 34
       ingredientes, y las nueces bajando solo los 10 g de la tosta del dia 7
       porque la correccion de «hoy no las puse» de los macarrones se respeta.
       Los huevos se quedan en 0 y marcados «corto»: comio mas de los que habia
       apuntados, y eso es lo que de verdad paso. */
    _despensaSinCobrar8nov: function () {
      try {
        if (this.estado.reparadoDespensa8nov) return 0;
        var self = this, n = 0;
        Object.keys(this.estado.comido || {}).forEach(function (F) {
          if (F < "2026-11-05" || F > "2026-11-08") return;
          self.TOMAS_Y_CAPRICHO.forEach(function (T) {
            ((self.estado.comido[F] || {})[T] || []).forEach(function (R) {
              if (self.gastoApuntado(F, T, R)) return;
              try { self.gastarDespensa(F, T, R); } catch (e) {}
              if (self.gastoApuntado(F, T, R)) n++;
            });
          });
        });
        this.estado.reparadoDespensa8nov = new Date().toISOString();
        escribirEstado(this.estado);
        return n;
      } catch (e2) { return 0; }
    },

    /* Y LO DEL DIA 5 VUELVE  ·  una sola vez, 8-nov-2026.
       La reparacion de arriba cobro desde el 5 de noviembre, y eso estuvo mal:
       el DIA 6 Carlos conto a mano la despensa entera —172 ingredientes con
       `contado` y fecha 2026-11-06—, asi que ese recuento YA era posterior a lo
       que se comio el dia 5. Cobrarlo encima es cobrarlo dos veces.
       Lo canto el propio Carlos: «huevos quedan 4». La reparacion se habia
       llevado los 4 de la tortilla del dia 5 y los habia dejado en 0.
       Los dias 6, 7 y 8 no tienen este problema: no hay ningun ingrediente con
       la despensa contada despues de esos dias.
       Se devuelven las cantidades exactas que cobro el dia 5, y solo esas. Las
       NOTAS de gasto se quedan: comer, se comio, y la nota es lo que impide que
       se vuelva a cobrar. */
    _devolver5nov: function () {
      try {
        if (this.estado.devuelto5nov) return 0;
        var DEV = {
          ajo: 1, aove: 23, berenjena: 1, cebolla_dulce: 1, comino: 2,
          copos_avena: 20, huevo: 4, miel: 8, pan_ortiz: 3, pan_ortiz_bajosal: 2,
          perejil: 3, setas: 250, sodastream_limon: 66, yogur_activia: 2
        };
        var self = this, n = 0;
        Object.keys(DEV).forEach(function (k) {
          var f = self.fichaStock(k);
          var habia = (f && f.c > 0) ? f.c : 0;
          self.estado.stock[k] = { c: Math.round((habia + DEV[k]) * 100) / 100,
                                   f: (f && f.f) || null,
                                   pte: (f && f.pte === "corto") ? false : ((f && f.pte) || false) };
          n++;
        });
        if (n) this._sellarStock();
        this.estado.devuelto5nov = new Date().toISOString();
        escribirEstado(this.estado);
        return n;
      } catch (e2) { return 0; }
    },

    /* Y LO DEL DIA 5 VUELVE  ·  8-nov-2026, y a prueba de manos.
       La reparacion de arriba cobro desde el 5 de noviembre, y eso estuvo mal:
       el DIA 6 Carlos conto a mano la despensa entera —172 ingredientes con
       `contado` y fecha 2026-11-06—, asi que ese recuento YA era posterior a lo
       que se comio el dia 5, y cobrarlo encima es cobrarlo dos veces. Lo canto
       el: «huevos quedan 4», cuando la reparacion los habia dejado en 0.
       Los dias 6, 7 y 8 no tienen este problema: ningun ingrediente tiene la
       despensa contada despues de esos dias.
       NO SUMA: PONE EL VALOR BUENO, y solo si el ingrediente sigue exactamente
       como lo dejo el cobro de mas. Si ya esta en su sitio —porque Carlos lo
       contara a mano mientras tanto, que es justo lo que hizo con los huevos—
       no lo toca. Asi da igual el orden en que pasen las cosas.
       Las NOTAS de gasto se quedan: comer, se comio, y la nota es lo que impide
       que se vuelva a cobrar. */
    _devolver5nov: function () {
      try {
        if (this.estado.devuelto5novB) return 0;
        var DEV = [
          ["ajo", 24, 25], ["aove", 311.6, 334.6], ["berenjena", 1, 2],
          ["cebolla_dulce", 8.24, 9.24], ["comino", 56, 58], ["copos_avena", 320, 340],
          ["huevo", 0, 4], ["miel", 487, 495], ["pan_ortiz", 69.12, 72.12],
          ["pan_ortiz_bajosal", 10, 12], ["perejil", 2, 5], ["setas", 0, 250],
          ["sodastream_limon", 1562, 1628], ["yogur_activia", 17, 19]
        ];
        var self = this, n = 0;
        DEV.forEach(function (x) {
          var k = x[0], malo = x[1], bueno = x[2];
          var f = self.fichaStock(k);
          var hay = (f && typeof f.c === "number") ? f.c : null;
          if (hay === null || Math.abs(hay - malo) > 0.02) return;   /* ya está bien, o lo tocó él */
          self.estado.stock[k] = { c: bueno, f: (f && f.f) || null,
                                   pte: (f && f.pte === "corto") ? false : ((f && f.pte) || false) };
          n++;
        });
        if (n) this._sellarStock();
        this.estado.devuelto5novB = new Date().toISOString();
        escribirEstado(this.estado);
        return n;
      } catch (e2) { return 0; }
    },

    _griegoCena8oct: function () {
      try {
        var F = "2026-10-08", T = "cena", R = "solo_yogur_griego_hacendado_1";
        var ap = this.gastoApuntado(F, T, R);
        if (!ap || ap.yogur_griego_hacendado !== 2 || this.quienDe(F, T, R) !== "carlos") return;
        this.reajustarGasto(F, T, R);
        escribirEstado(this.estado);
      } catch (e2) {}
    },

    estadoInicial: function () {
      return {
        v: 1,
        config: {
          personas: 2,
          /* Topes de SAL (no de sodio: 1 g de sal = 0,4 g de sodio).
             Los fijó Carlos el 17-sep-2026: 4 g de sal al día como techo, que
             son 1.600 mg de sodio. El ámbar está mucho más abajo a propósito,
             porque su criterio es «reducir todo lo posible», no «llegar al tope». */
          /* 29-sep-2026: sube a 4,75 g (1.900 mg de sodio), el máximo de su pauta
             para el hidrops. Lo decidió Carlos. */
          limiteSal: 4.75,     // g de sal/día: por encima = rojo
          /* Subido de 2,0 a 3,5 el 21-sep-2026. Los dos son gramos de SAL, no de
             sodio: 3,5 g de sal son 1.400 mg de sodio, dentro de la horquilla
             de una pauta baja en sodio (1.500-2.000 mg) y bastante por debajo
             de los 5 g de sal que la OMS da para población general. El 2,0 de
             antes (800 mg de sodio) era más estricto que cualquier recomendación
             publicada y dejaba el menú en rojo casi todos los días por décimas,
             que es la forma más rápida de que un aviso deje de mirarse. */
          avisoSal: 3.5,       // g de sal/día: por encima = ámbar
          objetivoKcal: 2000,  // kcal/día
          objetivoProt: 90,    // g de proteína/día
          margenKcal: 10,      // % de holgura antes de marcar el día en rojo
          pctGrasa: 30,        // % de las calorías del día que van en grasa

          /* Cuánto de lo PREVISTO por el plan se adelanta antes de hacerlo.
             ENTERO, y no a medias, porque la previsión está para preparar la
             comida: si sólo contara la mitad no serviría para lo que es. Lo que
             evita que se regale un déficit no es descontarla, es que CADUCA —en
             un día ya pasado, una previsión que nunca llegó no cuenta— y que la
             SUSTITUYE la medida real en cuanto entra de intervals. */
          previsionEjercicio: 1,
          /* Cuánto de lo que quemas entrenando sube al objetivo del día.
             No es 100% a propósito, y conviene saber por qué:
             (a) las tablas de MET estiman por encima de lo que mide un reloj,
             (b) devolver el 100% borra el déficit justo los días que más entrenas.
             El 70% es el valor que se usa habitualmente. Se cambia en Ajustes. */
          devolucionEjercicio: 0.70,

          /* Entreno previsto de un día normal. Se pone solo al rellenar la semana
             y se edita día a día: es una previsión, no un compromiso. Los días de
             ruta no lo llevan (ya tienen su salida). */
          entrenoEstandar: [
            { a: "bici_moderada",  min: 90 },
            { a: "musculacion",    min: 30 },
            { a: "caminar_ligero", min: 60 }
          ],

          /* Tomas con regla propia. El almuerzo y la merienda son solo suyos —su pareja
             no los hace— y además solo se los toma los días que entrena; un día de
             descanso van a cero y no se planifican ni entran en la compra. */
          tomasEspeciales: {
            almuerzo: { comensales: 1, soloSiEntreno: true },
            merienda: { comensales: 1, soloSiEntreno: true }
          },

          /* Lo que va TODOS LOS DÍAS en comida y cena, sin tener que ponerlo. No son
             parte de la plantilla: son suyos y van igual el día que improvisa. La app
             los pone sola al rellenar o al completar el día. */
          fijos: [
            { r: "postre_yogur_avena",     tomas: ["comida", "cena"] },
            { r: "pan_tostado_mesa",       tomas: ["comida", "cena"] },
            { r: "pan_ortiz_mesa",         tomas: ["comida", "cena"] },
            /* La bebida de la mesa (1-oct-2026). Carlos: «también debería apuntar
               750 ml de agua con gas con un sirope». El sabor se elige borrando
               éste y poniendo otro desde el +; borrado no vuelve ese día. */
            { r: "beb_agua_gas_limon_750", tomas: ["comida", "cena"] }
          ],

          /* Cómo se reparte el objetivo del día entre las cinco tomas. Es el reparto
             español de toda la vida, y solo lo usa el botón de completar para saber
             qué tamaño de plato buscar en cada hueco. */
          repartoTomas: { desayuno: 0.22, almuerzo: 0.10, comida: 0.33, merienda: 0.10, cena: 0.25 },

          /* Lo que se ESTIMA cuando marcas una toma como «fuera de casa». Son números
             inventados a partir de lo que suele llevar un menú del día, no medidas: lo
             importante es que el día no se quede cojo y que la sal de fuera se vea, que
             es donde de verdad se dispara (un menú del día ronda los 3-4 g él solo, casi
             el tope diario entero). Editables en Ajustes. */
          fueraEstimado: {
            desayuno: { k: 320, sal: 1.2, p: 10, g: 12, h: 42 },
            almuerzo: { k: 200, sal: 0.7, p: 5,  g: 9,  h: 24 },
            comida:   { k: 1200, sal: 3.5, p: 53, g: 51, h: 127 },
            merienda: { k: 260, sal: 0.8, p: 7,  g: 11, h: 32 },
            cena:     { k: 1200, sal: 3.0, p: 57, g: 51, h: 123 }
          },

          github: { usuario: "", repo: "", rama: "main", token: "" }
        },
        ingredientes: JSON.parse(JSON.stringify(global.DATOS_INGREDIENTES || [])),
        recetas: JSON.parse(JSON.stringify(global.DATOS_RECETAS || [])),
        plantillas: JSON.parse(JSON.stringify(global.DATOS_PLANTILLAS || [])),
        hogarLista: JSON.parse(JSON.stringify(global.DATOS_HOGAR || [])),
                               /* LIMPIEZA, MENAJE, ASEO Y MASCOTA. Catálogo aparte del de
                                  comida a propósito: no tiene calorías ni entra en una
                                  receta, y meterlo con los ingredientes obligaría a que
                                  cada cuenta del menú tuviera que saltarse estas líneas. */
        hogar: {},             /* { hogarId: { falta: true, c: 2 } } — lo que marcas que
                                  te falta. Es del día a día, no del catálogo. */
        quiero: {},            /* { ingId: { p: piezas, f: "YYYY-MM-DD" } } — lo que quieres
                                  ESTA vez. Entra en la próxima lista y al confirmar la
                                  compra se borra. No es un mínimo: no promete nada. */
        pedidoSello: null,     /* cuándo se tocó por última vez lo pedido a mano (hogar +
                                  quiero). Hace que borrar viaje entre aparatos. */
        perfil: {
          sexo: "h",           // "h" | "m"
          edad: null, altura: null, peso: null, pesoObjetivo: null,
          actividadBase: 1.2,  // factor sobre el metabolismo basal, sin contar el ejercicio que registres
          ritmo: 0.5           // kg por semana que quieres perder (0 = mantener)
        },
        pesos: [],             // [{f:"YYYY-MM-DD", kg:95}]  histórico
        actividades: JSON.parse(JSON.stringify(global.DATOS_ACTIVIDADES || [])),
        actividad: {},         // { "YYYY-MM-DD": [{a:"bici_suave", min:30}] }
        plan: {},              // { "YYYY-MM-DD": { desayuno:[], almuerzo:[], comida:[], merienda:[], cena:[] } }
        comido: {},            // { "YYYY-MM-DD": { comida:["receta_id", …] } }  lo que se comió de verdad
        comprado: {},          // igual, pero lo que ya está COMPRADO (no se vuelve a pedir)
        fotos: {},             // { "YYYY-MM-DD": { recetaId: {n,r,k,p,g,h,s} } }  la foto de lo comido
        corregido: {},         // { "YYYY-MM-DD": "YYYY-MM-DD" }  día pasado retocado a mano, y cuándo
        despensa: {},          // { ingredienteId: true }  -> ya lo tengo en casa
        stock: {},             /* { ingredienteId: { c: cantidad, f: "AAAA-MM-DD" } }
                                  LO QUE HAY EN CASA, en la unidad del ingrediente, con la
                                  fecha en que se confirmó a mano. Sustituye al sí/no de
                                  `despensa`, que no servía para saber si llegaba. */
        stockSitios: {},       /* { sitio: "AAAA-MM-DD" } — cuándo se contó cada sitio
                                  de la casa por última vez. Cada uno va por su cuenta:
                                  la nevera se repasa cada semana y el armario, no. */
        gastado: {},           /* { fecha: { toma: { recetaId: { ingId: cantidad } } } }
                                  LO QUE SE DESCONTÓ DE LA DESPENSA al marcar ese plato
                                  como comido. Se guarda por una razón concreta: quitar
                                  el ✓ tiene que devolver EXACTAMENTE lo que se quitó, y
                                  recalcularlo no vale porque el descuento se queda en
                                  cero cuando la cuenta iba corta. Sin esto, desmarcar
                                  inventaría comida que nunca hubo. */
        real: {},              /* { fecha: { toma: { recetaId: {c, u} } } }
                                  LO QUE COMISTE DE VERDAD, cuando no fue lo previsto.
                                  Vive en el día, nunca en la receta ni en el plan: que
                                  hoy el plátano pesara 104 g no puede cambiar el
                                  plátano de mañana ni la ficha del plátano. */
        compraMarcada: {},     /* { ingredienteId: true } -> PEDIDO (tachado en la lista).
                                  Tachar es pedir, no recibir: lo que entra en casa entra
                                  al confirmar la llegada. */
        recados: {},           /* { id: { c, f, tipo } } — lo que falló y hay que buscar
                                  en otro sitio. Se queda aquí hasta que se resuelva. */
        favoritos: [],
        valoraciones: {},      /* { recetaId: { e: 1-5, f: "AAAA-MM-DD" } } — sus estrellas (v370) */
        sync: { sha: null, ultima: null }
      };
    },

    reparar: function () {
      /* ¿El estado guardado venía podado? Entonces las «altas» de más abajo no
         son novedades del catálogo: son lo que se dejó fuera al guardar, y no
         hay que anunciarlas ni volver a escribir por ellas (1-dic-2026). */
      var rehidratando = !!(this.estado && this.estado.catalogoFuera);
      if (rehidratando) { delete this.estado.catalogoFuera; }
      /* ---------- TUS NOVEDADES ----------
         `datos/nuevos.js` trae lo que has creado o corregido tú desde la app y
         que la app subió al repositorio. Se mezcla con la semilla ANTES de nada,
         así que entra por el mismo camino que todo lo demás: alta por id y
         sustitución por `rev`. Antes de mezclar se apunta qué venía del catálogo
         grande, y eso es lo que luego distingue lo tuyo de lo mío. */
      if (!SEMILLA_BASE) {
        SEMILLA_BASE = { ing: {}, rec: {} };
        SEMILLA_BASE.ingObj = {}; SEMILLA_BASE.recObj = {};
        /* Copia intacta del catalogo publicado. Tres lineas mas abajo, las copias
           guardadas del movil se escriben ENCIMA de DATOS_INGREDIENTES, asi que a
           partir de ahi el catalogo bueno ya no existe en memoria: esta solo aqui.
           Sin esto, comparar «tu copia» con «el catalogo» era comparar una cosa
           consigo misma, y por eso el trabajo de marcas no llegaba a la pantalla. */
        (global.DATOS_INGREDIENTES || []).forEach(function (x) {
          SEMILLA_BASE.ing[x.id] = canon(x);
          SEMILLA_BASE.ingObj[x.id] = JSON.parse(JSON.stringify(x));
        });
        (global.DATOS_RECETAS || []).forEach(function (x) {
          SEMILLA_BASE.rec[x.id] = canon(x);
          SEMILLA_BASE.recObj[x.id] = JSON.parse(JSON.stringify(x));
        });
        var nv = global.DATOS_NUEVOS || {};
        [["ingredientes", "DATOS_INGREDIENTES"], ["recetas", "DATOS_RECETAS"]].forEach(function (par) {
          var lista = global[par[1]] || (global[par[1]] = []);
          var pos = {};
          lista.forEach(function (x, i) { pos[x.id] = i; });
          (nv[par[0]] || []).forEach(function (x) {
            if (!x || !x.id) return;
            if (pos[x.id] == null) { lista.push(x); return; }
            /* SE COMPLETA, NO SE SUSTITUYE. (25-sep-2026.) Antes la ficha de
               `nuevos.js` pisaba entera a la del catálogo, así que una ficha
               añadida sobre la marcha se quedaba congelada en la forma que
               tenía ese día: cualquier campo posterior del catálogo —`sitio`,
               `formato`— desaparecía sin dejar rastro. Se notó porque el
               solomillo y los taquitos de chorizo no salían en el estante de
               Carne y parecía un fallo del estante.
               Manda el catálogo, que es lo curado; de `nuevos` sólo se cogen
               los campos que el catálogo no tiene. */
            var base = lista[pos[x.id]];
            Object.keys(x).forEach(function (k) {
              if (base[k] === undefined || base[k] === null || base[k] === "") base[k] = x[k];
            });
          });
        });
      }

      var e = this.estado;
      if (!e.config) e.config = this.estadoInicial().config;
      if (!e.config.github) e.config.github = { usuario: "", repo: "", rama: "main", token: "" };

      /* LA BEBIDA DE LA MESA (1-oct-2026). Los fijos viven en el estado guardado,
         que manda sobre los de fábrica: añadirlo a la configuración inicial no le
         llega a un móvil que ya tiene los suyos. Se añade aquí, con marca, para
         que si algún día lo quita no se lo volvamos a plantar al arrancar.

         Y LOS DÍAS QUE YA ESTABAN MONTADOS. Primer intento, v327: se añadió el
         fijo y no apareció en ninguna comida. Carlos: «no me ha añadido la
         bebida». El fijo estaba puesto y la receta también; lo que pasa es que un
         fijo sólo entra en un día cuando pones un plato o pulsas «Completar», y
         en una comida ya montada no vuelve a pasar nadie. Así que se mete también
         en lo ya planificado, con tres cautelas: sólo de hoy en adelante, sólo
         donde YA hay algo puesto —un día vacío se queda vacío, que para eso está
         «Completar»— y nunca donde se come fuera o donde él la haya quitado.

         La marca es un número, no un sí/no: la v327 dejó `1` en los móviles que
         ya la recibieron, y esto tiene que correr también ahí. */
      if (!e.config.fijos) e.config.fijos = [];
      if (!(e.config.bebidaDeMesa >= 2)) {
        var yaFijo = e.config.fijos.some(function (f) { return /^beb_agua_gas/.test(f.r); });
        if (!yaFijo) e.config.fijos.push({ r: "beb_agua_gas_limon_750", tomas: ["comida", "cena"] });
        var laBebida = (e.config.fijos.filter(function (f) { return /^beb_agua_gas/.test(f.r); })[0] || {}).r;
        var desde = Util.hoyISO(), metidas = 0, self2 = this;
        if (laBebida) {
          Object.keys(e.plan || {}).forEach(function (f) {
            if (f < desde) return;
            ["comida", "cena"].forEach(function (t) {
              var lista = (e.plan[f] || {})[t];
              if (!lista || !lista.length) return;                  /* vacía: no se rellena */
              if (self2.esFuera(f, t)) return;                      /* fuera de casa no se sirve */
              if (self2.estaQuitado(f, t, laBebida)) return;        /* la quitaste tú */
              if (lista.some(function (id) { return /^beb_agua_gas/.test(id); })) return;
              lista.push(laBebida); metidas++;
            });
          });
        }
        e.config.bebidaDeMesa = 2;
        if (metidas && global.console) {
          console.log("Bebida de mesa puesta en " + metidas +
            (metidas === 1 ? " toma ya planificada" : " tomas ya planificadas"));
        }
      }
      if (!e.ingredientes || !e.ingredientes.length) e.ingredientes = JSON.parse(JSON.stringify(global.DATOS_INGREDIENTES || []));
      if (!e.recetas || !e.recetas.length) e.recetas = JSON.parse(JSON.stringify(global.DATOS_RECETAS || []));
      /* sólo si no hay ni la lista: si las ha borrado todas, es decisión suya */
      if (!e.plantillas) e.plantillas = JSON.parse(JSON.stringify(global.DATOS_PLANTILLAS || []));
      if (!e.plan) e.plan = {};
      if (!e.comido) e.comido = {};
      if (!e.selloDia) e.selloDia = {};
      if (!e.perfil) e.perfil = this.estadoInicial().perfil;
      if (!e.pesos) e.pesos = [];
      if (!e.actividad) e.actividad = {};
      if (!e.actividades || !e.actividades.length)
        e.actividades = JSON.parse(JSON.stringify(global.DATOS_ACTIVIDADES || []));

      /* Los datos guardados mandan sobre los que trae la app, así que cuando se añaden
         campos nuevos (kcal y macros, 17-sep-2026) hay que completarlos en lo ya guardado.
         Solo se rellena lo que falte: nunca se pisa un valor que hayas corregido tú. */
      var semilla = {};
      (global.DATOS_INGREDIENTES || []).forEach(function (s) { semilla[s.id] = s; });
      var completados = 0;
      e.ingredientes.forEach(function (ing) {
        var ref = semilla[ing.id];
        ["k", "p", "g", "h"].forEach(function (campo) {
          if (typeof ing[campo] !== "number") {
            ing[campo] = ref && typeof ref[campo] === "number" ? ref[campo] : 0;
            completados++;
          }
        });
        /* CAMPOS DE TEXTO NUEVOS, con la misma regla y por el mismo motivo.
           Esta lista existía sólo para los cuatro números de arriba, y eso
           convertía cualquier campo nuevo en papel mojado: se publicaba en el
           catálogo y no llegaba nunca a la copia guardada, así que la app
           seguía comportándose igual y parecía que el cambio no se había hecho.
           (24-sep-2026, al añadir `sitio`.)
           `sitio` = dónde vive en casa. Hasta hoy se deducía de la sección del
           supermercado, y por eso los seis pescados congelados estaban fichados
           en la nevera: su sección es Pescadería. Abrías el congelador en la
           app y no estaba el bacalao que tenías dentro. */
        /* LA LISTA TIENE QUE CRECER CON CADA CAMPO NUEVO, y olvidarlo cuesta
           caro: el 25-sep-2026 el solomillo y los taquitos de chorizo no
           aparecían en el estante de Carne y parecía un fallo del estante. Lo
           que pasaba es que esas dos fichas viven en `nuevos.js` —se añadieron
           sobre la marcha— y ahí no llegaban ni `sitio` ni `formato`, así que
           la app las trataba como si no tuvieran sitio.
           `formato` = en qué viene y cómo se cuenta (bolsa, tarro, ración…). */
        ["sitio", "formato", "producto", "suplente"].forEach(function (campo) {
          if (!ing[campo] && ref && ref[campo]) { ing[campo] = ref[campo]; completados++; }
        });
        /* Y los números del envase, que deciden cuánto es «una ración» o «media
           bolsa». Sólo si faltan o están a cero: un valor tuyo no se pisa. */
        ["envase", "racion", "pesoUd"].forEach(function (campo) {
          if (!(ing[campo] > 0) && ref && ref[campo] > 0) { ing[campo] = ref[campo]; completados++; }
        });
      });
      if (completados) {
        escribirEstado(e);
        if (global.console) console.log("Nutrición completada en " + completados + " campos.");
      }
      /* Plantillas: igual que ingredientes y recetas. Sin esto, añadir el pan de
         mesa a las dos semanas no habría llegado nunca a las plantillas guardadas. */
      var plaSemilla = {};
      (global.DATOS_PLANTILLAS || []).forEach(function (x) { if (x.rev) plaSemilla[x.id] = x; });
      var plaRefrescadas = [];
      e.plantillas.forEach(function (pl, i) {
        var nueva = plaSemilla[pl.id];
        if (!nueva || pl.editado) return;
        if ((pl.rev || 1) >= nueva.rev) return;
        e.plantillas[i] = JSON.parse(JSON.stringify(nueva));
        plaRefrescadas.push(nueva.nombre);
      });
      if (plaRefrescadas.length) {
        escribirEstado(e);
        if (global.console) console.log("Plantillas actualizadas: " + plaRefrescadas.join(", "));
      }

      /* ALTAS NUEVAS. El `rev` de más abajo solo sirve para CAMBIAR algo que ya
         está guardado; una receta o un ingrediente que no existían en el móvil no
         llegaban nunca, porque los datos guardados mandan sobre la semilla. Sin
         esto, las ocho recetas de mochila no habrían aparecido jamás en su app.
         Solo da de alta lo que falta por id: nunca pisa ni borra nada suyo. */
      var altas = [];
      [["ingredientes", global.DATOS_INGREDIENTES], ["recetas", global.DATOS_RECETAS],
       ["plantillas", global.DATOS_PLANTILLAS], ["actividades", global.DATOS_ACTIVIDADES],
       ["hogarLista", global.DATOS_HOGAR]
      ].forEach(function (par) {
        var clave = par[0], datos = par[1] || [];
        if (!e[clave]) return;
        /* una plantilla que él borró no vuelve de la semilla (10-oct-2026) */
        if (clave === "plantillas") datos = datos.filter(function (x) { return !(e.plantillasBorradas || {})[x.id]; });
        var hay = {};
        e[clave].forEach(function (x) { hay[x.id] = true; });
        datos.forEach(function (x) {
          if (!x || !x.id || hay[x.id]) return;
          e[clave].push(JSON.parse(JSON.stringify(x)));
          if (!rehidratando) altas.push(x.n || x.nombre || x.id);
        });
      });
      if (altas.length) {
        escribirEstado(e);
        if (global.console) console.log("Altas nuevas (" + altas.length + "): " + altas.join(", "));
      }

      /* Ingredientes: igual que las recetas. Rellenar lo que falta no basta cuando
         un valor de la app cambia (la lubina pasó de salvaje a la de acuicultura que
         compra Carlos): hay que SUSTITUIR, y para eso está `rev`. Lo que él haya
         corregido en Despensa lleva `editado` y no se toca nunca. */
      var ingSemilla = {};
      var _catIng = (SEMILLA_BASE && SEMILLA_BASE.ingObj) || {};
      Object.keys(_catIng).forEach(function (k) { if (_catIng[k].rev) ingSemilla[k] = _catIng[k]; });
      var ingRefrescados = [];
      e.ingredientes.forEach(function (ing, i) {
        var nuevo = ingSemilla[ing.id];
        if (!nuevo || ing.editado) return;
        if ((ing.rev || 1) >= nuevo.rev) return;
        /* LO SUYO SOBREVIVE AL REFRESCO (25-sep-2026). Subir el `rev` de una
           ficha sustituye la ficha entera por la mía, así que arreglarle una
           caloría le borraba la forma de pedir que había elegido en el gestor.
           Esos tres campos no son míos: los decide él y no viajan en el
           catálogo. Se rescatan antes de sustituir. */
        /* Y EL ESTANTE TAMBIÉN ES SUYO (25-sep-2026). Poniendo la marca en los
           nombres se le subió el `rev` a 130 fichas, y con él se llevó por
           delante el estante de 27: el bacon, la burrata, los jamones, los
           quesos… todos a «sin sitio». DÓNDE GUARDA CADA COSA EN SU CASA no lo
           sabe el catálogo, lo decide él en la app, así que se rescata igual
           que la forma de pedir. `formato` va por el mismo camino y por el
           mismo motivo. */
        var suyo = { pedir: ing.pedir, minimo: ing.minimo, lote: ing.lote,
                     sitio: ing.sitio, formato: ing.formato };
        e.ingredientes[i] = JSON.parse(JSON.stringify(nuevo));
        Object.keys(suyo).forEach(function (k) {
          if (suyo[k] !== undefined && suyo[k] !== null) e.ingredientes[i][k] = suyo[k];
        });
        ingRefrescados.push(nuevo.n);
      });
      if (ingRefrescados.length) {
        escribirEstado(e);
        if (global.console) console.log("Ingredientes actualizados: " + ingRefrescados.join(", "));
      }

      /* Recetas: lo mismo que arriba pero al revés. Cuando mejoro una receta de la
         app le subo el campo `rev`, y aquí sustituyo la copia guardada por la nueva.
         Nunca toco una receta con `editado`: esa es tuya y manda sobre la mía. */
      var recSemilla = {};
      var _catRec = (SEMILLA_BASE && SEMILLA_BASE.recObj) || {};
      Object.keys(_catRec).forEach(function (k) { if (_catRec[k].rev) recSemilla[k] = _catRec[k]; });
      var refrescadas = [];
      /* REFRESCAR UNA RECETA GANA A `editado`, UNA SOLA VEZ (3-oct-2026).
         El hermano del sello de los ingredientes (2-oct). Lo pidió el tomate para
         rallar: los macarrones con chorizo entraron importados por IA, quedaron
         marcados `editado` y desde el 22-sep no recibían nada del catálogo —ni el
         chorizo arreglado del 25-sep ni los 1,5 tomates de hoy—. Si la receta del
         catálogo trae `refrescar:"AAAA-MM-DD"`, la copia guardada se sustituye una
         vez por la del catálogo. El sello se apunta en el estado (no en la receta,
         que el editor rehace entera), así que si él la vuelve a editar, lo suyo
         se queda. */
      /* ARREGLO DE UNA VEZ (3-oct-2026): Carlos pidió quitar la salida
         planificada del 27-sep, que nunca se hizo. Sólo esa, y sólo si sigue
         sin confirmar y no viene del reloj. */
      if (!e.arreglos) e.arreglos = {};
      /* ARREGLO DE UNA VEZ (15-dic-2026): Carlos sube la estimación de comer
         y cenar fuera a 1.200 kcal cada una («es más realista»). La sal se deja
         como estaba; proteína, grasa e hidratos suben en proporción. */
      if (!e.arreglos["2026-12-15-fuera-1200"]) {
        if (!e.config) e.config = {};
        if (!e.config.fueraEstimado) e.config.fueraEstimado = {};
        e.config.fueraEstimado.comida = { k: 1200, sal: 3.5, p: 53, g: 51, h: 127 };
        e.config.fueraEstimado.cena = { k: 1200, sal: 3.0, p: 57, g: 51, h: 123 };
        e.arreglos["2026-12-15-fuera-1200"] = true;
      }
      /* EL PAN PASA AL TOSTADO DE SUSANA (15-dic-2026). Carlos: el panecillo sin
         sal «es complejo logísticamente... ocupa mucho congelador... un panecillo
         es muchas calorías, he intentado comer medio pero no soy capaz»;
         «sacrificaría un poco de sal por tomar lo de Susana». Su fijo de comida
         y cena pasa a `pan_tostado_carlos_mesa` (3 rebanadas classic Hacendado,
         137 kcal y 0,62 g de sal; el panecillo eran 208 y 0). Igual que el
         30-oct: en los días desde mañana sin marcar como comidos se cambia; lo
         pasado no se toca. El panecillo se queda en el recetario. */
      if (!e.arreglos["2026-12-15-pan-tostado"]) {
        if (!e.config) e.config = {};
        (e.config.fijos || []).forEach(function (f) { if (f.r === "pan_panecillo_mesa") f.r = "pan_tostado_carlos_mesa"; });
        var hoyPT = Util.hoyISO(), ahoraPT = new Date().toISOString();
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f <= hoyPT) return;
          var d = e.plan[f], cambia = false;
          if (!d) return;
          ["comida", "cena"].forEach(function (t) {
            if (!Array.isArray(d[t])) return;
            var com = ((e.comido || {})[f] || {})[t] || [];
            if (com.indexOf("pan_panecillo_mesa") >= 0) return;
            d[t] = d[t].map(function (id) {
              if (id !== "pan_panecillo_mesa") return id;
              cambia = true; return "pan_tostado_carlos_mesa";
            });
          });
          if (d.quitados) Object.keys(d.quitados).forEach(function (t) {
            d.quitados[t] = d.quitados[t].map(function (id) { return id === "pan_panecillo_mesa" ? "pan_tostado_carlos_mesa" : id; });
          });
          if (cambia) { if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraPT; }
        });
        if (!e.recetaVista) e.recetaVista = {};
        e.recetaVista["pan_tostado_carlos_mesa"] = { v: "ok", f: Util.hoyISO() };
        e.arreglos["2026-12-15-pan-tostado"] = true;
      }
      /* DESAYUNO DE 200 ML Y MENÚ LIGERO (15-dic-2026). Carlos: «el desayuno
         siempre será café con leche desnatada calcio (200 ml)». El fijo pasa de
         `des_cafe_leche_carlos` (250 ml, hasta el 15-dic) a
         `des_cafe_leche_carlos_200` (80 kcal) desde el 16-dic; en los días
         planificados desde mañana sin marcar como comidos se cambia. Además se
         dan por vistas las 10 fichas del menú ligero diseñadas con él ese día
         (4 comidas y 6 cenas, `menu_*`): son suyas, no propuestas mías. */
      if (!e.arreglos["2026-12-15-desayuno-200-y-menu"]) {
        if (!e.config) e.config = {};
        if (!e.config.fijos) e.config.fijos = [];
        e.config.fijos.forEach(function (f) {
          if (f.r === "des_cafe_leche_carlos" && !f.hasta) f.hasta = "2026-12-15";
        });
        if (!e.config.fijos.some(function (f) { return f.r === "des_cafe_leche_carlos_200"; }))
          e.config.fijos.push({ r: "des_cafe_leche_carlos_200", tomas: ["desayuno"], desde: "2026-12-16", papel: "desayuno" });
        var hoyD2 = Util.hoyISO(), ahoraD2 = new Date().toISOString();
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f <= hoyD2) return;
          var d = e.plan[f];
          if (!d || !Array.isArray(d.desayuno)) return;
          var com = ((e.comido || {})[f] || {}).desayuno || [];
          if (com.indexOf("des_cafe_leche_carlos") >= 0) return;
          var k = d.desayuno.indexOf("des_cafe_leche_carlos");
          if (k >= 0) { d.desayuno.splice(k, 1, "des_cafe_leche_carlos_200"); if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraD2; }
        });
        if (!e.recetaVista) e.recetaVista = {};
        ["des_cafe_leche_carlos_200", "menu_entrecot_panaderas", "menu_lomo_tomates", "menu_solomillo_gajos", "menu_pechuga_pina", "menu_caprese", "menu_lubina_cachelos", "menu_lacon_cachelos", "menu_ensalada_mango_cottage", "menu_ensalada_atun_tomate", "menu_tortilla_calabacin_3h"].forEach(function (id) { e.recetaVista[id] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-12-15-desayuno-200-y-menu"] = true;
      }
      /* PLAN DE RÉGIMEN (15-dic-2026). Lo decidido con Carlos en el chat del cambio
         de objetivo:
         · Almuerzo y merienda existen también los días sin entreno (soloSiEntreno
           false): el almuerzo es batido si hay entreno y fruta si no; la merienda
           se compone por la tarde con «Completar» según lo que falte.
         · Merienda en ESCALERA de bloques de ~100 kcal: los dos primeros
           saciantes (o proteicos si el día va corto de proteína), del tercero en
           adelante concentrados.
         · Plantillas Régimen A y B alternándose desde el lunes 28-dic-2026.
         · La revisión de la báscula cuenta desde el mismo día. */
      /* LA MAHOU DEJA DE SER «NO DEBE FALTAR» (15-dic-2026). Carlos: «Susana ha
         decidido no tomar en casa cerveza y saldría siempre». Pasa a «lo pide
         el menú»; el 7 y el 12 se quedan guardados (ver `ponerModoPedir`). */
      if (!e.arreglos["2026-12-15-sin-cerveza"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g && g.id === "cerveza") { g.pedir = "menu"; g.editado = true; g.tocado = new Date().toISOString(); }
        });
        e.arreglos["2026-12-15-sin-cerveza"] = true;
      }
      if (!e.arreglos["2026-12-15-regimen"]) {
        if (!e.config) e.config = {};
        if (!e.config.tomasEspeciales) e.config.tomasEspeciales = {};
        ["almuerzo", "merienda"].forEach(function (tr) {
          if (!e.config.tomasEspeciales[tr]) e.config.tomasEspeciales[tr] = { comensales: 1 };
          e.config.tomasEspeciales[tr].soloSiEntreno = false;
        });
        e.config.regimen = { inicio: "2026-12-28", plantillas: ["regimen_A", "regimen_B"], semanasVista: 4 };
        e.config.almuerzoRegimen = { entreno: "bat_evowhey_desnatada",
          fruta: ["solo_platano_1", "solo_manzana_reineta_1", "solo_pera_1", "solo_mandarina_2"] };
        e.config.meriendaEscalera = {
          minimo: 60, maxBloques: 6, umbralProteina: 110,
          saciantes: ["blq_queso_batido_miel_chia", "blq_flan_mandarina", "blq_leche_prot_cacao",
                      "blq_activia_frambuesa_chia", "solo_manzana_reineta_1", "solo_pera_1", "blq_queso_crema_kiwi"],
          proteicos: ["k100_evowhey", "blq_2_flanes", "blq_leche_prot_cacao", "blq_queso_batido_miel_chia"],
          concentrados: ["k100_almendras", "k100_cacahuetes_sinsal", "k100_mango_deshidratado",
                         "k100_nueces", "k100_datiles", "k100_chocolate_negro"]
        };
        if (!e.perfil) e.perfil = {};
        if (!e.perfil.ajusteUltima) e.perfil.ajusteDesde = "2026-12-28";
        if (!e.recetaVista) e.recetaVista = {};
        ["menu_arroz_tinta", "menu_macarrones_gorgonzola_pollo", "menu_bacalao_setas_panaderas", "menu_tostas_sardinillas", "menu_secreto_berenjena_cherry", "menu_cous_setas_langostinos", "menu_tostas_queso_crema", "menu_albondigas_panaderas", "menu_dorada_gajos", "menu_pasta_carne_picada", "menu_risotto_queso_batido", "blq_queso_batido_miel_chia", "blq_flan_mandarina", "blq_leche_prot_cacao", "blq_activia_frambuesa_chia", "blq_2_flanes", "blq_queso_crema_kiwi"].forEach(function (id) { e.recetaVista[id] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-12-15-regimen"] = true;
      }
      try { Almacen.rellenarRegimen(); } catch (_rr) { if (global.console) console.log("rellenarRegimen: " + _rr.message); }
      if (!e.arreglos["2026-12-15-menu-B"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["menu_ensalada_cherry_pera", "menu_salmon_tomates", "menu_revuelto_boletus", "menu_ensalada_sardinillas_mango", "menu_tostas_guacamole_gambon", "menu_parrillada_cottage_trufa"].forEach(function (id) { e.recetaVista[id] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-12-15-menu-B"] = true;
      }
      if (!e.arreglos["2026-12-15-calculo-nuevo"]) {
        if (!e.config) e.config = {};
        e.config.devolucionFamilia = { bici: 1, sender: 1, caminar: 1, fuerza: 1, movilidad: 1, otra: 1 };
        if (!e.perfil) e.perfil = {};
        if (!e.perfil.ajusteDesde) e.perfil.ajusteDesde = "2027-01-04";
        e.arreglos["2026-12-15-calculo-nuevo"] = true;
      }
      try { if (Almacen.revisarAjuste(e)) escribirEstado(e); } catch (_r) {}
      if (!e.arreglos["2026-10-03-ruta27"]) {
        var l27 = (e.actividad || {})["2026-09-27"];
        if (l27) {
          var q27 = l27.filter(function (x) { return !(x.ref === "ruta" && !x.confirmada && x.fuente !== "garmin"); });
          if (q27.length) e.actividad["2026-09-27"] = q27; else delete e.actividad["2026-09-27"];
        }
        e.arreglos["2026-10-03-ruta27"] = true;
        escribirEstado(e);
      }
      /* LAS MARCAS VIEJAS PASAN AL SELECTOR (v378, decidido con Carlos): «no me
         cuenta» → solo Susana; «solo yo» y «hoy me lo tomo yo» → solo Carlos.
         Si el plato ya tiene marca nueva, manda la nueva. Corre en cada
         arranque y es inofensivo: así también traduce lo que llegue de un
         aparato que aún no se haya puesto al día. */
      Object.keys(e.plan || {}).forEach(function (f) {
        var d = e.plan[f];
        if (!d || (!d.ajenos && !d.mios && !d.soloYo)) return;
        [["ajenos", "susana"], ["mios", "carlos"], ["soloYo", "carlos"]].forEach(function (par) {
          var viejo = d[par[0]];
          if (!viejo) return;
          Object.keys(viejo).forEach(function (toma) {
            (viejo[toma] || []).forEach(function (id) {
              if (!d.quien) d.quien = {};
              if (!d.quien[toma]) d.quien[toma] = {};
              if (!d.quien[toma][id]) d.quien[toma][id] = par[1];
            });
          });
          delete d[par[0]];
        });
      });
      /* LAS 4 BOLSAS DE VERDURAS ASADAS LISTÍSIMOS (3-oct-2026). Carlos: «me han
         dado cuatro de regalo hoy en una compra de Sirena que he metido al
         stock». No llegaron a entrar: el producto no tenía ficha. Se apuntan
         aquí una vez, y sólo si ese producto no tiene ya nada contado, para no
         pisar lo que él cuente después. */
      if (!e.stock) e.stock = {};
      if (!e.stock.guarnicion_verduras_asadas || e.stock.guarnicion_verduras_asadas.pte) {
        e.stock.guarnicion_verduras_asadas = { c: 800, piezas: 4, f: "2026-10-03", contado: true, nivel: "contado" };
      }
      /* LA SALSA DE TRUFA, DETRÁS DE LA CEBOLLA CARAMELIZADA (3-oct-2026).
         Carlos: «después de la cebolla caramelizada Vegecampo DIA en puerta de
         nevera». El orden de cada estante vive en el estado, y lo nuevo cae al
         final; así que se coloca aquí. Sólo si aún no está en la lista: si él
         la mueve luego, ya está y no se vuelve a tocar. Sin sello de hora a
         propósito, para no ganarle al orden del otro aparato al sincronizar. */
      if (e.ordenCasa && Array.isArray(e.ordenCasa.puerta) && e.ordenCasa.puerta.indexOf("salsa_trufa") < 0) {
        var iCeb = e.ordenCasa.puerta.indexOf("cebolla_caramelizada");
        if (iCeb >= 0) e.ordenCasa.puerta.splice(iCeb + 1, 0, "salsa_trufa");
        else e.ordenCasa.puerta.push("salsa_trufa");
      }
      /* CAMBIOS DE ESTANTE (4-oct-2026, Carlos). El estante que ya tiene la
         ficha guardada es suyo y el catálogo no lo pisa al refrescar, así que
         estos cambios pedidos se aplican aquí, una vez. Sólo si la ficha no se
         ha movido después de hoy (para no deshacer lo que él toque luego). */
      if (!e.arreglos["2026-10-04-estantes"]) {
        var MOV = { limon_exprimido: "est_arriba", tomate_rallado: "est_arriba",
                    ajo: "basicos", cebolla_dulce: "basicos", fumet_hacendado: "esencial" };
        ["albahaca", "ensalada_gourmet", "champinones", "brotes_verdes", "espinacas", "perejil",
         "picada_ajo_perejil", "pina_fresca", "setas", "tomate", "tomate_cherry"]
          .forEach(function (k) { MOV[k] = "est_abajo"; });
        var ahoraM = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          var dest = MOV[g.id];
          if (!dest || g.sitio === dest || (g.tocado || "") >= "2026-10-05") return;
          g.sitio = dest; g.tocado = ahoraM;
          if (e.stockSitios) delete e.stockSitios[dest];
        });
        e.arreglos["2026-10-04-estantes"] = true;
        escribirEstado(e);
      }
      /* SEGUNDA PASADA (4-oct-2026, v386). La primera se aplicó, pero el
         repositorio la deshizo al sincronizar (ver «CADA FICHA, LA DEL ÚLTIMO
         QUE LA TOCÓ» en github.js) y la marca de hecho se quedó. Carlos seguía
         viendo los ajos en Conserva y la cebolla dulce en el Frutero. Se repite
         con todos los cambios de estante de hoy, Evowhey incluida. */
      if (!e.arreglos["2026-10-04-estantes-2"]) {
        var MOV2 = { limon_exprimido: "est_arriba", tomate_rallado: "est_arriba",
                     ajo: "basicos", cebolla_dulce: "basicos", fumet_hacendado: "esencial",
                     evowhey: "sports" };
        ["albahaca", "ensalada_gourmet", "champinones", "brotes_verdes", "espinacas", "perejil",
         "picada_ajo_perejil", "pina_fresca", "setas", "tomate", "tomate_cherry"]
          .forEach(function (k) { MOV2[k] = "est_abajo"; });
        var ahoraM2 = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          var dest = MOV2[g.id];
          if (!dest || (g.tocado || "") >= "2026-10-05") return;
          if (g.sitio !== dest && e.stockSitios) delete e.stockSitios[dest];
          g.sitio = dest; g.tocado = ahoraM2;     /* con hora aunque ya esté bien: así gana al sincronizar */
        });
        e.arreglos["2026-10-04-estantes-2"] = true;
        escribirEstado(e);
      }
      /* EL CALDO DE POLLO, A DESPENSA · ESENCIAL (4-oct-2026, v388). Carlos lo
         pidió junto al fumet («Caldo Fumet caldo de pescado, pasan a Despensa -
         Esencial») y yo lo leí como un solo producto. Con hora, para que gane
         al sincronizar (ver github.js). */
      if (!e.arreglos["2026-10-04-caldo"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "caldo_pollo_bajo_sal" || (g.tocado || "") >= "2026-10-05") return;
          if (g.sitio !== "esencial" && e.stockSitios) delete e.stockSitios.esencial;
          g.sitio = "esencial"; g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-04-caldo"] = true;
        escribirEstado(e);
      }
      /* EL PURÉ HERO, FUERA DE CUALQUIER RECETA GUARDADA (4-oct-2026, v390).
         Carlos: «¿las recetas que usaban puré de pera han cambiado al que
         hacemos nosotros?». En el catálogo sólo lo usaba la ensalada de alubias,
         ya cambiada; pero una receta retocada a mano no la refresca el catálogo.
         Corre en cada arranque y sólo actúa si queda alguna línea: 25 g = 1
         cubito, mínimo uno. */
      (e.recetas || []).forEach(function (r) {
        var cambia = false;
        (r.ing || []).forEach(function (l) {
          if (l && l.i === "pure_manzana_pera") {
            l.i = "pure_pera_casero"; l.c = Math.max(1, Math.round((Number(l.c) || 50) / 25)); cambia = true;
          }
        });
        if (cambia) r.tocado = new Date().toISOString();
      });
      /* EL GUACAMOLE, A CAJONES (4-oct-2026, v391). Carlos: «va a cajones, con
         mozzarella de búfala, escamas de grana padano y demás». Estante con
         hora (para que gane al sincronizar) y, en el orden de casa, detrás de
         las escamas de Grana Padano. Sólo si aún no está en esa lista. */
      if (!e.arreglos["2026-10-04-guacamole"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "guacamole" || (g.tocado || "") >= "2026-10-05") return;
          if (g.sitio !== "cajones" && e.stockSitios) delete e.stockSitios.cajones;
          g.sitio = "cajones"; g.tocado = new Date().toISOString();
        });
        if (e.ordenCasa && Array.isArray(e.ordenCasa.cajones) && e.ordenCasa.cajones.indexOf("guacamole") < 0) {
          var iGr = e.ordenCasa.cajones.indexOf("parmigiano_reggiano_en_cuna_ra");
          if (iGr < 0) iGr = e.ordenCasa.cajones.indexOf("mozzarella_fresca");
          if (iGr >= 0) e.ordenCasa.cajones.splice(iGr + 1, 0, "guacamole");
          else e.ordenCasa.cajones.push("guacamole");
        }
        e.arreglos["2026-10-04-guacamole"] = true;
        escribirEstado(e);
      }
      /* EL GAZPACHO, A NEVERA · ESTANTE ABAJO (4-oct-2026, v392). Carlos: «no
         encuentro este ingrediente en nevera estante abajo» — estaba en la
         Puerta desde el 29-sep y ahora lo guarda abajo. Con hora, para que gane
         al sincronizar. */
      if (!e.arreglos["2026-10-04-gazpacho"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "gazpacho" || (g.tocado || "") >= "2026-10-05") return;
          if (g.sitio !== "est_abajo" && e.stockSitios) delete e.stockSitios.est_abajo;
          g.sitio = "est_abajo"; g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-04-gazpacho"] = true;
        escribirEstado(e);
      }
      /* EL GAZPACHO, DE VUELTA (4-oct-2026, v393). Tras publicar la v392 no
         salía en Estante abajo ni en el buscador: en su copia estaba retirado
         (`oculta`, quitado desde la app en algún momento), y lo retirado no se
         ve en ningún estante aunque se le cambie el sitio. Carlos lo quiere en
         Nevera · Estante abajo: se recupera una vez, visible y con hora para
         que gane al sincronizar. Si ni siquiera estuviera en la lista, entra
         la ficha del catálogo. */
      if (!e.arreglos["2026-10-04-gazpacho-2"]) {
        var gzEnc = false, ahoraGz = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "gazpacho") return;
          gzEnc = true;
          delete g.oculta; g.sitio = "est_abajo"; g.tocado = ahoraGz;
        });
        if (!gzEnc && SEMILLA_BASE && SEMILLA_BASE.ingObj && SEMILLA_BASE.ingObj.gazpacho) {
          var gzN = JSON.parse(JSON.stringify(SEMILLA_BASE.ingObj.gazpacho));
          delete gzN.oculta; gzN.sitio = "est_abajo"; gzN.tocado = ahoraGz;
          (e.ingredientes = e.ingredientes || []).push(gzN);
        }
        if (e.stockSitios) delete e.stockSitios.est_abajo;
        e.arreglos["2026-10-04-gazpacho-2"] = true;
        escribirEstado(e);
      }
      /* LA ALUBIA BLANCA, DE VUELTA A ESTANTE ABAJO (4-oct-2026, v394). Carlos
         la había puesto en Nevera · Estante abajo y volvió a Conserva por la
         mezcla de fichas al sincronizar (ver «MISMA HORA, DISTINTO CONTENIDO»
         en github.js). Se devuelve una vez, con hora para que gane. */
      if (!e.arreglos["2026-10-04-alubia"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "alubia_blanca_cocida" || (g.tocado || "") >= "2026-10-05") return;
          g.sitio = "est_abajo"; g.editado = true; g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-04-alubia"] = true;
        escribirEstado(e);
      }
      /* DESAYUNO Y POSTRES, UN SOLO ESTANTE (4-oct-2026, v396). Carlos:
         «podríamos unir la categoría desayuno y postres en una sola que se
         llame desayuno y postres». Lo de Postres pasa a Desayuno con hora (para
         que gane al sincronizar), su orden va detrás del de Desayuno, y lo
         apuntado de Postres se suelta. */
      if (!e.arreglos["2026-10-04-desayuno-postres"]) {
        var ahoraDP = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (g.sitio !== "postres") return;
          g.sitio = "desayuno"; g.tocado = ahoraDP;
        });
        if (e.ordenCasa && (e.ordenCasa.postres || e.ordenCasa.desayuno)) {
          var oD = (e.ordenCasa.desayuno || []).slice();
          (e.ordenCasa.postres || []).forEach(function (id) { if (oD.indexOf(id) < 0) oD.push(id); });
          e.ordenCasa.desayuno = oD;
          delete e.ordenCasa.postres;
          if (!e.ordenSello) e.ordenSello = {};
          if (!e.ordenSello.casa) e.ordenSello.casa = {};
          e.ordenSello.casa.desayuno = ahoraDP;
        }
        if (e.stockSitios) { delete e.stockSitios.postres; delete e.stockSitios.desayuno; }
        if (e.sitiosSaltados) delete e.sitiosSaltados.postres;
        e.arreglos["2026-10-04-desayuno-postres"] = true;
        escribirEstado(e);
      }
      /* LA FRUTA, UNA A UNA (4-oct-2026, v397). Carlos: «fruta de temporada es
         un poco abstracto, deberíamos añadir la fruta de forma individual».
         1) El albaricoque estaba retirado en su copia y el catálogo nunca
            des-oculta: se recupera una vez, con hora.
         2) Cualquier receta guardada que aún pida el comodín —una retocada a
            mano no la refresca el catálogo— pasa a kiwi, pieza por pieza. Corre
            en cada arranque y sólo actúa si queda alguna línea. */
      if (!e.arreglos["2026-10-04-albaricoque"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "albaricoque") return;
          delete g.oculta; g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-04-albaricoque"] = true;
        escribirEstado(e);
      }
      (e.recetas || []).forEach(function (r) {
        if (r.oculta) return;
        var cambiaF = false;
        (r.ing || []).forEach(function (l) {
          if (l && l.i === "fruta_temporada") { l.i = "kiwi"; cambiaF = true; }
        });
        if (cambiaF) r.tocado = new Date().toISOString();
      });
      /* EL ORDEN DE SUS LISTAS DE MERCADONA (4-oct-2026, v398). Carlos manda
         capturas de cada lista de Mercadona, de arriba abajo, y aquí se escribe
         ese orden tal cual en «Orden de compra» de una vez, en lugar de subir y
         bajar producto a producto. Arriba queda lo último que metió en
         Mercadona; lo que no está en su lista sale arriba del todo, que es donde
         Mercadona pone lo nuevo. Cada lista se aplica una vez (su marca en
         `arreglos`), con hora por estante para que gane al sincronizar. */
      var LISTAS_MERCADONA = {
        /* Lo de casa: una clave por apartado de Hogar (sus listas «Hogar» y
           «Menaje cocina» de Mercadona). */
        "Mercadona|hog_limpieza": { f: "2026-10-04", ids: [
            "limpiamuebles", "detergente_a_mano", "detergente_de_lavadora", "antipolillas", "quitagrasas",
            "antical", "antimosquitos_pastillas", "antimosquitos_liquido", "bolsas_de_basura_grandes", "bolsas_de_basura_pequenas",
            "guantes_latex", "limpia_vitroceramica", "guantes_de_fregar", "estropajo_bano", "estropajo_delicado",
            "estropajo_almohadilla", "estropajos", "quitamanchas", "gel_wc_desinfectante", "cesta_wc",
            "lavavajillas_a_mano", "limpiacristales", "friegasuelos", "ambientador_lavavajillas", "abrillantador_de_lavavajillas",
            "limpiamaquinas_lavavajillas", "bayeta_polvo", "bayeta_cristales", "bayetas", "pastillas_de_lavavajillas",
            "suavizante", "lejia" ] },
        /* Aseo puesto al día el 9-oct-2026 con su captura (33 productos). El
           cepillo Deliplus lo quita de Mercadona: va por suscripción de Amazon. */
        "Mercadona|hog_aseo": { f: "2026-10-09", ids: [
            "balsamo_labios", "protector_labial_fps30", "solar_facial_fps50", "solar_spray_fps50", "mascarillas_quirurgicas", "povidona_yodada",
            "vaselina", "banda_adhesiva_cortar", "locion_corporal", "desodorante", "lagrimas_hidratantes", "gasas_esteriles",
            "tiritas_aqua", "tiritas_espuma", "esparadrapo", "tiritas_classic", "alcohol_96", "agua_oxigenada",
            "limpieza_ortodoncia", "champu", "champu_deliplus", "cera_pelo", "esponja_de_bano",
            "jabon_de_manos", "desodorante_rollon", "desodorante_viaje", "crema_de_manos", "crema_cara_cuerpo_manos", "toallitas_refrescantes",
            "panuelos_de_papel", "papel_higienico", "gel_de_ducha" ] },
        "Mercadona|hog_menaje": { f: "2026-10-04", ids: [
            "servilletas_de_papel", "papel_de_cocina", "bolsas_de_cierre_zip", "bolsas_de_congelacion", "papel_de_horno",
            "film_transparente", "papel_de_aluminio" ] },
        "Mercadona|alacena": { f: "2026-10-04", ids: [
            "ajo", "cebolla_dulce", "cebolla_morada", "batata_pieza_pelada_330_g", "patata", "pimenton",
            "tomillo", "sal", "romero", "pimienta", "oregano", "nuez_moscada",
            "laurel", "jengibre", "eneldo", "comino", "cayena", "canela",
            "ajo_polvo" ] },
        "Mercadona|despensa": { f: "2026-10-04c", ids: [
            "fumet_hacendado", "caldo_pollo_bajo_sal", "avellanas", "bebida_isotonica", "cerveza", "crema_cacahuete",
            "chia", "miel", "chocolate_leche", "copos_avena", "edulcorante_comprimidos", "galletas_maria",
            "chocolate_negro", "cacao_puro", "limonada_light", "leche_desnatada", "fanta_nar_zero", "cocacola_zero",
            "fanta_lim_zero", "cerveza_sin_tostada", "cerveza_sin_rubia", "pan_ortiz", "pan_molde",
            "magdalena", "donut_panrico", "croissant", "pistachos_sinsal", "tortitas_maiz", "tortitas_arroz_yogur",
            "patatas_bolsa", "pasas", "cacahuetes_sinsal", "orejones", "nueces", "doritos",
            "mango_deshidratado", "maiz_palomitas", "datiles", "almendras", "pasta_fusilli", "pasta",
            "lentejas", "cous_cous", "arroz_redondo", "calamares_tinta", "atun_lata_natural", "anchoas",
            "aceitunas_negras", "aceitunas_rell", "vinagre", "vinagre_balsamico", "aove" ] },
        "Mercadona|nevera": { f: "2026-10-04d", ids: [
            "pan_panecillo_sinsal", "alubia_blanca_cocida", "lima", "mandarina", "naranja", "kiwi", "limon_exprimido", "salsa_trufa",
            "tomate_rallado", "zanahoria", "tomate", "tomate_cherry", "setas", "puerro",
            "platano", "pina_fresca", "pera", "manzana_reineta", "mango", "limon",
            "ensalada_gourmet", "guacamole", "espinacas", "brotes_verdes", "champinones", "cebolla_verde",
            "melocoton", "calabacin", "berenjena", "frambuesas", "arandanos", "perejil",
            "picada_ajo_perejil", "albahaca", "pina_conserva", "queso_curado", "zumo_granini", "sardina_ahumada",
            "salmon_ahumado", "salchichas_oscar_mayer_tipo_fr", "requeson", "queso_untar_light", "queso_tierno", "queso_semicurado",
            "gorgonzola", "queso_crema", "queso_cottage", "pavo_lonchas", "mozzarella_vaca", "parmigiano_reggiano_en_cuna_ra",
            "mozzarella_fresca", "jamon_cocido_mano", "lacon_lonchas", "jamon_iberico", "jamon_cocido", "burrata",
            "bacon_lonchas", "bacalao_ahumado", "ketchup_bajo_sal", "chorizo_sarta_en_tacos", "yogur_activia", "cerdo_lomo_trozo",
            "cerdo_solomillo", "lomo_iberico_adobado", "hamburguesa_finca", "cerdo_secreto", "pesto_genovese", "pollo_pechuga",
            "flan_proteinas", "ternera_entrecot", "ternera_picada", "salsa_miel_mostaza", "vino_blanco",
            "queso_el_caserio_rallado_espec", "mostaza_dijon", "parmesano_rallado", "nata_cocinar_ligera", "mermelada_naranja", "mermelada_fresa",
            "mayonesa", "mantequilla_sinsal", "huevo", "gazpacho" ] }
      };
      Object.keys(LISTAS_MERCADONA).forEach(function (clave) {
        var L = LISTAS_MERCADONA[clave], marca = "orden-" + clave + "-" + L.f;
        if (e.arreglos[marca]) return;
        if (!e.ordenCompra) e.ordenCompra = {};
        e.ordenCompra[clave] = L.ids.slice();
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        e.ordenSello.compra[clave] = new Date().toISOString();
        e.arreglos[marca] = true;
        escribirEstado(e);
      });
      /* CUATRO DE ASEO, A MERCADONA (4-oct-2026, v403). Estaban en el súper sin
         tienda y salían en «Sin tienda asignada»; están en su lista Aseo de
         Mercadona. Para la copia que no refresque el catálogo (editada). */
      if (!e.arreglos["2026-10-04-aseo-tienda"]) {
        (e.hogarLista || []).forEach(function (x) {
          if (["desodorante", "jabon_de_manos", "panuelos_de_papel", "papel_higienico"].indexOf(x.id) < 0) return;
          if (!x.tienda) { x.tienda = "Mercadona"; x.tocado = new Date().toISOString(); }
        });
        e.arreglos["2026-10-04-aseo-tienda"] = true;
        escribirEstado(e);
      }
      /* FANTAS Y ALBARICOQUE, A MERCADONA (4-oct-2026, v405). Carlos: «Fanta
         naranja y Fanta limón son productos de Mercadona, albaricoque es
         producto de Mercadona… No hay nada de Amazon». Salían en Amazon en el
         Orden de compra: las Fantas tenían el súper sin tienda en el catálogo y
         su copia guardada decía Amazon; el albaricoque no tenía ni tienda ni
         cajón, y sin cajón la app supone Amazon. Con hora, para que gane. */
      if (!e.arreglos["2026-10-04-mercadona-fantas"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (["fanta_lim_zero", "fanta_nar_zero", "albaricoque"].indexOf(g.id) < 0) return;
          g.cajon = "super"; g.tienda = "Mercadona"; g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-04-mercadona-fantas"] = true;
        escribirEstado(e);
      }
      /* LA ALUBIA BLANCA ES DE SUSANA (4-oct-2026, v406). Carlos: «yo no la
         como, solo la come ella; no tiene por qué ser baja en sal». Pasa a la
         Hacendado de Mercadona y la ensalada de alubias con atún queda como
         plato de ella. Su copia de la ficha está editada (la movió de estante),
         así que el catálogo no la refresca: se copian los datos del producto
         nuevo y se le respeta el estante. Igual con la receta, por si la tocó. */
      if (!e.arreglos["2026-10-04-alubia-susana"]) {
        var semAl = SEMILLA_BASE && SEMILLA_BASE.ingObj && SEMILLA_BASE.ingObj.alubia_blanca_cocida;
        (e.ingredientes || []).forEach(function (g, i) {
          if (g.id !== "alubia_blanca_cocida" || !semAl) return;
          var sitioAl = g.sitio;
          e.ingredientes[i] = JSON.parse(JSON.stringify(semAl));
          if (sitioAl) e.ingredientes[i].sitio = sitioAl;
          e.ingredientes[i].tocado = new Date().toISOString();
        });
        (e.recetas || []).forEach(function (r) {
          if (r.id === "ensalada_alubias_atun" && !r.dueno) { r.dueno = "ella"; r.tocado = new Date().toISOString(); }
        });
        e.arreglos["2026-10-04-alubia-susana"] = true;
        escribirEstado(e);
      }
      /* Y la proteína Evowhey a Alacena · Sports (Carlos, 4-oct-2026). */
      if (!e.arreglos["2026-10-04-sports"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g.id !== "evowhey" || g.sitio === "sports" || (g.tocado || "") >= "2026-10-05") return;
          g.sitio = "sports"; g.tocado = new Date().toISOString();
          if (e.stockSitios) delete e.stockSitios.sports;
        });
        e.arreglos["2026-10-04-sports"] = true;
        escribirEstado(e);
      }

      /* La bandeja de filetes de cabeza de lomo es nueva en su lista de
         Mercadona, así que tiene que salir ARRIBA, como hace Mercadona con lo
         nuevo. NO se reaplica la lista de la nevera: eso le borraría los cambios
         que haya hecho a mano. Basta sacar la ficha de su orden guardado, porque
         lo que no está ordenado sube solo (posEnCompra devuelve -1). */
      if (!e.arreglos["2026-10-05-lomo-arriba"]) {
        var ordNev = (e.ordenCompra || {})["Mercadona|nevera"];
        if (ordNev && ordNev.indexOf("cerdo_lomo") >= 0) {
          e.ordenCompra["Mercadona|nevera"] = ordNev.filter(function (x) { return x !== "cerdo_lomo"; });
          if (!e.ordenSello) e.ordenSello = {};
          if (!e.ordenSello.compra) e.ordenSello.compra = {};
          e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        }
        e.arreglos["2026-10-05-lomo-arriba"] = true;
        escribirEstado(e);
      }

      /* EL STOCK DEL LOMO, EN GRAMOS. Carlos, 5-oct-2026: «el stock es 1
         ración». La ficha pasó de ración de 200 g a 163, y lo que se guarda
         son gramos: los 200 g de antes saldrían como 1,23 raciones. Se dejan
         en 163 para que ponga 1 ración justa. */
      if (!e.arreglos["2026-10-05-lomo-stock"]) {
        if (!e.stock) e.stock = {};
        e.stock["cerdo_lomo"] = { c: 163, f: Util.hoyISO() };
        if (!e.stockSitios) e.stockSitios = {};
        e.stockSitios["est_arriba"] = Util.hoyISO();
        e.arreglos["2026-10-05-lomo-stock"] = true;
        escribirEstado(e);
      }

      /* EL RÓTULO LLEGA TAMBIÉN A LAS FICHAS QUE ÉL TOCÓ (5-oct-2026). Una
         ficha con `editado` no la refresca el catálogo NUNCA, así que subir el
         rev no bastaba: el nombre de la pieza se habría quedado sin poner en
         buena parte de las 49. Y el rótulo es mío, no suyo, así que se puede
         copiar sin preguntar: se copia SOLO `pz` y no se toca nada más de lo
         que él haya corregido (ni estante, ni formato, ni forma de pedir). */
      if (!e.arreglos["2026-10-05-nombre-pieza"]) {
        var semPZ = (SEMILLA_BASE && SEMILLA_BASE.ingObj) || {};
        (e.ingredientes || []).forEach(function (g) {
          var sPZ = g && g.id ? semPZ[g.id] : null;
          if (!sPZ || !sPZ.pz) return;
          g.pz = sPZ.pz.slice();
        });
        e.arreglos["2026-10-05-nombre-pieza"] = true;
        escribirEstado(e);
      }

      /* EL YOGUR GRIEGO, EL PRIMERO DE LA LISTA (5-oct-2026). Carlos: «en la
         lista el primero antes de la carne de cerdo de hoy». Las dos fichas
         están fuera de su orden guardado y por eso suben solas arriba, pero
         entre ellas el comparador desempata por NOMBRE, así que «Filetes de
         cabeza de lomo» se pondría delante de «Yogur griego». Se fijan los dos
         primeros puestos a mano y el resto de su lista no se toca. */
      if (!e.arreglos["2026-10-05-yogur-primero"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        var ordYG = (e.ordenCompra["Mercadona|nevera"] || []).filter(function (x) {
          return x !== "yogur_griego_hacendado" && x !== "cerdo_lomo";
        });
        e.ordenCompra["Mercadona|nevera"] = ["yogur_griego_hacendado", "cerdo_lomo"].concat(ordYG);
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        e.arreglos["2026-10-05-yogur-primero"] = true;
        escribirEstado(e);
      }

      /* EL MEMBRILLO, EL PRIMERO DE LA LISTA (6-oct-2026). Carlos: «hay que
         añadir este producto a nevera, estante arriba y al principio de la lista
         de compra de Nevera». El estante lo trae la ficha del catálogo y entra
         solo por ALTAS NUEVAS, que es ficha nueva y no hay copia suya que
         rescatar. Lo que no entra solo es el puesto en la lista: su orden
         guardado es una lista explícita de ids y lo que no está en ella flota
         arriba desempatando por nombre, que no es lo mismo que estar el primero.
         Se mete a mano en el puesto 1 y el resto de su orden no se toca.
         NO se toca la `f` de LISTAS_MERCADONA: eso le borraría la lista entera. */
      if (!e.arreglos["2026-10-06-membrillo-primero"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        var ordMB = (e.ordenCompra["Mercadona|nevera"] || []).filter(function (x) {
          return x !== "dulce_membrillo";
        });
        e.ordenCompra["Mercadona|nevera"] = ["dulce_membrillo"].concat(ordMB);
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        e.arreglos["2026-10-06-membrillo-primero"] = true;
        escribirEstado(e);
      }

      /* EL PURÉ DE TARRITO, EL PRIMERO DE LA LISTA (7-oct-2026). Carlos:
         «Sustituye a mi puré casero congelado, pero en nevera estante arriba y
         el primero de orden de compra». El estante lo trae la ficha nueva y entra
         solo por ALTAS NUEVAS; el puesto en la lista no, porque su orden guardado
         es una lista explicita de ids y lo que no está en ella flota arriba
         desempatando por nombre, que no es estar el primero. Mismo patrón que el
         yogur griego del 5-oct y el membrillo del 6-oct: se mete a mano en el
         puesto 1 y el resto de su orden no se toca.
         NO se toca la `f` de LISTAS_MERCADONA: eso le borraría la lista entera. */
      if (!e.arreglos["2026-10-07-pure-tarrina-primero"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        var ordPT = (e.ordenCompra["Mercadona|nevera"] || []).filter(function (x) {
          return x !== "pure_pera_manzana_tarrina";
        });
        e.ordenCompra["Mercadona|nevera"] = ["pure_pera_manzana_tarrina"].concat(ordPT);
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        /* Y EL CASERO SE APARTA A MANO. Subirle el `rev` no basta: si alguna vez
           tocó esa ficha en Despensa lleva `editado` y el refresco no la mira. */
        (e.ingredientes || []).forEach(function (g) {
          if (g && g.id === "pure_pera_casero") { g.oculta = true; g.reserva = true; }
        });
        (e.recetas || []).forEach(function (r) {
          if (r && r.id === "lote_pure_pera_manzana") { r.oculta = true; r.grupo = "retirado"; }
        });
        e.arreglos["2026-10-07-pure-tarrina-primero"] = true;
        escribirEstado(e);
      }

      /* LAS FICHAS DE PESO VARIABLE, MARCADAS A MANO (7-oct-2026). Subirles el
         `rev` basta para las que no haya tocado, pero una ficha con `editado`
         no la mira el refresco, y entonces su plato no ofrecería pesar la
         carne. Son once: ocho de carnicería y tres de pescado fresco. Lo de
         La Sirena y los ahumados se queda fuera a propósito: vienen con peso
         declarado. Palabras de Carlos: «creo que son los de la carne y poco
         más». */
      if (!e.arreglos["2026-10-07-peso-variable"]) {
        var VAR11 = ["ternera_entrecot","hamburguesa_finca","cerdo_secreto","cerdo_lomo",
                     "cerdo_lomo_trozo","cerdo_solomillo","pollo_pechuga",
                     "lomo_iberico_adobado","lubina","salmon_lomo","atun_fresco"];
        (e.ingredientes || []).forEach(function (g) {
          if (g && VAR11.indexOf(g.id) >= 0) g.pesoVar = true;
        });
        e.arreglos["2026-10-07-peso-variable"] = true;
        escribirEstado(e);
      }

      /* EL LOMO CONGELADO EN LA REV 6 (7-oct-2026). Carlos, desde el ordenador:
         le salía «Cabeza de lomo de cerdo Duroc en pieza, sin cortar (1,14 kg)»
         con ración de 200 g, y en el catálogo ese id es desde hace días la
         BANDEJA DE FILETES de 650 g con ración de 162. Encontrado en las copias
         publicadas: es `cerdo_lomo` en su rev 6 del 29-sep, cuando ese id era
         la pieza entera. Luego el producto cambió bajo el mismo id y la pieza
         se llevó a una ficha propia, `cerdo_lomo_trozo`.
         No se enteró por la TRAMPA DEL `editado`: una ficha que él haya tocado
         no la mira nunca el refresco por `rev`, y por eso tres subidas de
         versión le pasaron por encima sin tocarla.
         Se pone al día a mano RESCATANDO LO SUYO —cómo la pide, su mínimo, su
         lote, su estante y su formato—, que es exactamente lo que rescata el
         refresco normal, y se le quita el `editado` para que a partir de ahora
         siga al catálogo como las demás. Conserva su id, así que no se mueve
         del sitio que ocupa en el estante ni pierde su stock. */
      if (!e.arreglos["2026-10-07-cerdo-lomo-al-dia"]) {
        var buenoCL = ((SEMILLA_BASE && SEMILLA_BASE.ingObj) || {})["cerdo_lomo"];
        if (buenoCL) {
          (e.ingredientes || []).forEach(function (g, i) {
            if (!g || g.id !== "cerdo_lomo") return;
            if ((g.rev || 1) >= (buenoCL.rev || 1) && !g.editado) return;
            var suyoCL = { pedir: g.pedir, minimo: g.minimo, lote: g.lote,
                           sitio: g.sitio, formato: g.formato };
            e.ingredientes[i] = JSON.parse(JSON.stringify(buenoCL));
            Object.keys(suyoCL).forEach(function (k) {
              if (suyoCL[k] !== undefined && suyoCL[k] !== null) e.ingredientes[i][k] = suyoCL[k];
            });
          });
        }
        e.arreglos["2026-10-07-cerdo-lomo-al-dia"] = true;
        escribirEstado(e);
      }

      /* EL LOMO, OTRA VEZ, Y AHORA CON HORA (8-oct-2026). El arreglo de arriba
         puso la ficha al día el 7-oct, pero en el repositorio seguía la copia
         vieja (rev 6: pieza de 1,14 kg, 129 kcal, ración 200, sin peso
         variable) y al sincronizar volvía: las dos copias sin hora y, campo a
         campo, gana la que se aparta del catálogo —que era justo la vieja—.
         Visto en su estado real del 8-oct, guardado ya con la v499. Ahora la
         ficha buena lleva `tocado`, y una ficha con hora gana a una sin hora. */
      if (!e.arreglos["2026-10-08-cerdo-lomo-con-hora"]) {
        var buenoCL2 = ((SEMILLA_BASE && SEMILLA_BASE.ingObj) || {})["cerdo_lomo"];
        if (buenoCL2) {
          (e.ingredientes || []).forEach(function (g, i) {
            if (!g || g.id !== "cerdo_lomo") return;
            if ((g.rev || 1) >= (buenoCL2.rev || 1) && !g.editado && g.k === buenoCL2.k) return;
            var suyoCL2 = { pedir: g.pedir, minimo: g.minimo, lote: g.lote, sitio: g.sitio };
            e.ingredientes[i] = JSON.parse(JSON.stringify(buenoCL2));
            Object.keys(suyoCL2).forEach(function (k) {
              if (suyoCL2[k] !== undefined && suyoCL2[k] !== null) e.ingredientes[i][k] = suyoCL2[k];
            });
            e.ingredientes[i].tocado = new Date().toISOString();
          });
        }
        e.arreglos["2026-10-08-cerdo-lomo-con-hora"] = true;
        escribirEstado(e);
      }

      /* EL NOMBRE DE LA PIEZA QUE SE PERDIÓ (8-oct-2026). Repaso de las fichas
         con `editado` de su estado real: en tres faltaba `pz` (alitas,
         panecillos, vasos de limonada), que el arreglo del 5-oct copió y la
         sincronización devolvió sin él, igual que pasó con el lomo. Solo se
         copia `pz`, con hora para que gane; lo demás de esas fichas es suyo
         (estante del panecillo en el congelador, «nunca» de las alitas…). */
      if (!e.arreglos["2026-10-08-pz-con-hora"]) {
        var semPZ = ((SEMILLA_BASE && SEMILLA_BASE.ingObj) || {});
        (e.ingredientes || []).forEach(function (g) {
          if (!g || g.pz || !semPZ[g.id] || !semPZ[g.id].pz) return;
          if (["bk_alita", "pan_panecillo_sinsal", "limonada_light"].indexOf(g.id) < 0) return;
          g.pz = semPZ[g.id].pz.slice();
          g.tocado = new Date().toISOString();
        });
        e.arreglos["2026-10-08-pz-con-hora"] = true;
        escribirEstado(e);
      }

      /* LA CABEZA DE LOMO, OTRA VEZ, Y AHORA EN TODOS LOS APARATOS (8-oct-2026).
         Carlos, en el móvil: «me sigue saliendo cabeza de lomo de cerdo Duroc en
         pieza sin cortar 1,14 kg». El arreglo del lomo corrió en un aparato, su
         marca viajó a los demás y éstos ya no lo hicieron; la ficha buena no
         viajaba porque era igual que el catálogo (ver `paquete` en github.js,
         que ya la sube). Se repite con marca nueva para los que se lo saltaron. */
      if (!e.arreglos["2026-10-08-cerdo-lomo-3"]) {
        var buenoCL3 = ((SEMILLA_BASE && SEMILLA_BASE.ingObj) || {})["cerdo_lomo"];
        if (buenoCL3) {
          (e.ingredientes || []).forEach(function (g, i) {
            if (!g || g.id !== "cerdo_lomo") return;
            if ((g.rev || 1) >= (buenoCL3.rev || 1) && !g.editado && g.k === buenoCL3.k) {
              g.tocado = new Date().toISOString();      /* la buena, con hora: que viaje */
              return;
            }
            var suyoCL3 = { pedir: g.pedir, minimo: g.minimo, lote: g.lote, sitio: g.sitio };
            e.ingredientes[i] = JSON.parse(JSON.stringify(buenoCL3));
            Object.keys(suyoCL3).forEach(function (k) {
              if (suyoCL3[k] !== undefined && suyoCL3[k] !== null) e.ingredientes[i][k] = suyoCL3[k];
            });
            e.ingredientes[i].tocado = new Date().toISOString();
          });
        }
        e.arreglos["2026-10-08-cerdo-lomo-3"] = true;
        escribirEstado(e);
      }

      /* EL CHOCOLATE NEGRO Y EL DESCAFEINADO, FIJADOS (8-oct-2026). Desde el 5-oct
         un aparato guardaba la copia vieja de estas dos fichas (Lindt con flor de
         sal; L'Or con «solo capricho» y nota de Mercadona) y los otros la del
         catálogo, y al sincronizar ganaba la última guardada: más de treinta
         cambios de una a otra. Carlos: «El Lindt no lo compro, usaré el Hacendado
         pero casi nunca. El café compro en DIA la de L'Or». Manda el catálogo, con
         hora para que gane en todos los aparatos; del chocolate se queda «solo
         capricho» porque lo compra casi nunca. Se respeta dónde lo guarda. */
      if (!e.arreglos["2026-10-08-choco-desca"]) {
        var semCD = ((SEMILLA_BASE && SEMILLA_BASE.ingObj) || {});
        var ahoraCD = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g, i) {
          if (!g || (g.id !== "chocolate_negro" && g.id !== "cafe_desca") || !semCD[g.id]) return;
          var suyoCD = { sitio: g.sitio, minimo: g.minimo, lote: g.lote };
          var nuevoCD = JSON.parse(JSON.stringify(semCD[g.id]));
          Object.keys(suyoCD).forEach(function (k) {
            if (suyoCD[k] !== undefined && suyoCD[k] !== null) nuevoCD[k] = suyoCD[k];
          });
          if (nuevoCD.renombrar) nuevoCD.renombrado = nuevoCD.renombrar;
          if (nuevoCD.refrescar) nuevoCD.refrescado = nuevoCD.refrescar;
          if (g.id === "chocolate_negro") nuevoCD.pedir = "capricho";
          else delete nuevoCD.pedir;
          delete nuevoCD.editado;
          nuevoCD.tocado = ahoraCD;
          e.ingredientes[i] = nuevoCD;
        });
        e.arreglos["2026-10-08-choco-desca"] = true;
        escribirEstado(e);
      }

      /* Y LOS FILETES, DETRÁS DEL YOGUR GRIEGO EN LA LISTA (7-oct-2026).
         Carlos: «los filetes de lomo de cerdo cabeza han de ocupar el sitio en
         el estante del stock de la pieza sin cortar y en la lista de la compra
         aparecer entre yogur griego y panecillo sin sal». El estante lo
         conserva solo, porque es el mismo id. El puesto en la lista no: su
         orden guardado es una lista explícita de ids. El panecillo vive en
         PANADERÍA y el yogur en la NEVERA, que son dos listas distintas, así
         que «entre los dos» dentro de la de nevera quiere decir detrás del
         yogur griego, que es lo último antes de cambiar de zona. */
      if (!e.arreglos["2026-10-07-filetes-tras-yogur"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        var ordFL = (e.ordenCompra["Mercadona|nevera"] || []).filter(function (x) {
          return x !== "cerdo_lomo";
        });
        var posYG = ordFL.indexOf("yogur_griego_hacendado");
        if (posYG >= 0) ordFL.splice(posYG + 1, 0, "cerdo_lomo");
        else ordFL.push("cerdo_lomo");
        e.ordenCompra["Mercadona|nevera"] = ordFL;
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        e.arreglos["2026-10-07-filetes-tras-yogur"] = true;
        escribirEstado(e);
      }

      /* LA TORTILLA FRANCESA, REVISADA (7-oct-2026). Carlos, al final del dia:
         «la tortilla francesa vale con los pesos de ingredientes que tiene».
         Es la de calabacin pochado, la unica tortilla francesa visible del
         recetario; la de espinacas esta oculta. 380 kcal, 23,9 g de proteina y 0,57 g
         de sal por racion. CORREGIDO un minuto despues: «no me gusta esa
         receta». Las cantidades le parecian bien, el plato no. Queda marcada
         «no me vale», que es reversible de un toque en la app., con 2 huevos, medio calabacin y 80 g de requeson. */
      if (!e.arreglos["2026-10-07-tortilla-revisada"]) {
        if (!e.recetaVista) e.recetaVista = {};
        e.recetaVista["tortilla_calabacin"] = { v: "no", f: Util.hoyISO() };
        e.arreglos["2026-10-07-tortilla-revisada"] = true;
        escribirEstado(e);
      }

      /* DOS MAS DADAS POR BUENAS (7-oct-2026). «La de cous cous dulce con
         leche sirve como esta» y «la de entrecot de angus a la plancha me
         sirve» y «la hamburguesa con cebolla caramelizada y queso fundido
         tambien vale» y «las de lubina estan bien las dos». La del cous cous de solomillo NO entra aqui: le baja la carne
         a media racion en esta misma version y hay que volver a mirarla. */
      if (!e.arreglos["2026-10-07-cous-y-entrecot"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["cous_dulce_leche_datiles", "entrecot_plancha",
         "hamburguesa_cebolla_queso",
         "lubina_espalda", "lubina_horno_verduras"].forEach(function (idCE) {
          e.recetaVista[idCE] = { v: "ok", f: Util.hoyISO() };
        });
        e.arreglos["2026-10-07-cous-y-entrecot"] = true;
        escribirEstado(e);
      }

      /* LA TORTILLA DE CALABACIN, A «ME VALE» (8-oct-2026). Carlos: «la tortilla de
         calabacín le quitamos el no me vale, estaba muy rica ayer». La cocinó el 7-oct
         con la rev 6 (el requesón en el minuto 16 y la pimienta en dos mitades). */
      if (!e.arreglos["2026-10-08-tortilla-calabacin-ok"]) {
        if (!e.recetaVista) e.recetaVista = {};
        e.recetaVista["tortilla_calabacin"] = { v: "ok", f: Util.hoyISO() };
        e.arreglos["2026-10-08-tortilla-calabacin-ok"] = true;
        escribirEstado(e);
      }

      /* LAS SEIS RAPIDAS DE LATA, REVISADAS UNA A UNA (8-oct-2026, v484). Carlos las
         fue validando: albóndigas (freidora al minuto 10), pasta con carne picada,
         macarrones con chorizo (vuelve a 50 g por ración: «10 g de chorizo no es nada»),
         macarrones gratinados, lentejas (media lata) y bacalao. */
      if (!e.arreglos["2026-10-08-rapidas-ok"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["albondigas_tomate_lata", "pasta_bolonesa_lata", "ia_macarrones_chorizo_lata",
         "macarrones_gratinados_bolonesa_lata", "lentejas_estofadas_lata",
         "bacalao_tomate_lata"].forEach(function (idRL) {
          e.recetaVista[idRL] = { v: "ok", f: Util.hoyISO() };
        });
        e.arreglos["2026-10-08-rapidas-ok"] = true;
        escribirEstado(e);
      }

      /* TODO LO PENDIENTE DE VER, DADO POR BUENO (8-oct-2026, v485). Carlos: «haz los
         cambios que consideres en todas, los aceptaría de todos modos, cuando hagamos
         la receta se verá si son adecuados». Las trece de tomate rallado (revisadas y
         arregladas en esta versión), la berenjena rellena, el yogur griego con mango y
         las cinco cambiadas esta mañana en la v483. */
      if (!e.arreglos["2026-10-08-pendientes-ok"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["des_tostada_tomate", "lentejas_estofadas", "arroz_calamar",
         "arroz_meloso_solomillo_setas", "ia_macarrones_con_chorizo_cebolla_car",
         "pasta_bolonesa", "macarrones_gratinados_bolonesa", "mochila_bocadillo_lomo",
         "albondigas_tomate", "bacalao_tomate", "tosta_sardinillas",
         "tosta_sardina_ahumada", "salsa_tomate_casera",
         "berenjena_rellena_carne", "snack_yogur_griego_mango",
         "cous_solomillo_orejones_datiles", "cous_pollo_verduras_pasas",
         "cous_berenjena_miel_pollo", "des_ruta_porridge", "postre_yogur_avena"
        ].forEach(function (idPO8) {
          e.recetaVista[idPO8] = { v: "ok", f: Util.hoyISO() };
        });
        e.arreglos["2026-10-08-pendientes-ok"] = true;
        escribirEstado(e);
      }

      /* DOS ENVASES CORREGIDOS (8-oct-2026). El solomillo pasa de «paquete 500 g» a
         pieza de 370 g (Carlos: el 7-oct no había de 500; la suya pesó 370, a 7,80 €/kg)
         y el chorizo de 200 a 100 g (la barqueta es de 100, «el paquete son 100g»).
         Si su copia de la ficha está `editado`, el refresco por `rev` no la toca: se
         le pone a mano SOLO el nombre y el envase, y se respeta todo lo demás suyo. */
      if (!e.arreglos["2026-10-08-envases-solomillo-chorizo"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if (g.id === "cerdo_solomillo") { g.envase = 370; g.n = "Solomillo de cerdo (pieza de 350-400 g)"; }
          if (g.id === "chorizo_sarta_en_tacos") { g.envase = 100; }
        });
        e.arreglos["2026-10-08-envases-solomillo-chorizo"] = true;
        escribirEstado(e);
      }

      /* LA RACION DEL LANGOSTINO, 60 g (6-oct-2026). Carlos: «pondría 60 gr por
         ración para sacar 6 raciones por bolsa de La Sirena». El catálogo ya la
         tenía en 60, pero si su copia de la ficha está `editado` el catálogo no
         la refresca NUNCA y se le quedaría la vieja. Se le pone a mano, que es
         un número y no pisa nada suyo: `racion` no está entre los campos que él
         decide (pedir, minimo, lote, sitio, formato). */
      if (!e.arreglos["2026-10-06-langostino-60"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (g && g.id === "langostino_cocido" && g.racion !== 60) {
            g.racion = 60;
            g.tocado = new Date().toISOString();
          }
        });
        e.arreglos["2026-10-06-langostino-60"] = true;
        escribirEstado(e);
      }

      /* LA CEBOLLA, UN CUARTO POR COMENSAL (6-oct-2026). Carlos: «en cebolla uso
         media cebolla para dos raciones, 1/4 por ración si cocino para dos». La
         ficha decía 1 cebolla entera, que es cuatro veces lo que se pone de
         verdad. Se le corrige a mano por si su copia está `editado`. */
      if (!e.arreglos["2026-10-06-cebolla-cuarto"]) {
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if ((g.id === "cebolla_dulce" || g.id === "cebolla_morada") && g.racion !== 0.25) {
            g.racion = 0.25;
            g.tocado = new Date().toISOString();
          }
        });
        e.arreglos["2026-10-06-cebolla-cuarto"] = true;
        escribirEstado(e);
      }

      /* DESHACER SU EDICIÓN DEL BATIDO Y DEVOLVERLO AL CATÁLOGO (6-oct-2026).
         Carlos: «no había visto el otro... puedes deshacer mi cambio y dejarla
         como tuya». Subió la leche del batido de EvoWhey de 250 ml sin saber
         que el de 400 ya existía como receta aparte. Y al editarla, la receta
         quedó marcada `editado`: una receta así NO la refresca el catálogo
         nunca, así que lo que mejoremos después no le llegaría. Se le devuelve
         la del catálogo entera, sin la marca, con la hora de ahora para que
         este arreglo mande también en los otros aparatos.

         Y las dos quedan marcadas como vistas, que es lo que pidió: ya las ha
         mirado y le valen las dos. */
      if (!e.arreglos["2026-10-06-batidos-evowhey"]) {
        var catBT = (SEMILLA_BASE && SEMILLA_BASE.recObj) || {};
        var cBT = catBT["cap_batido_evowhey"];
        if (cBT) {
          (e.recetas || []).forEach(function (r, i) {
            if (!r || r.id !== "cap_batido_evowhey") return;
            e.recetas[i] = JSON.parse(JSON.stringify(cBT));
            e.recetas[i].tocado = new Date().toISOString();
          });
        }
        if (!e.recetaVista) e.recetaVista = {};
        ["cap_batido_evowhey", "bat_evowhey_desnatada"].forEach(function (idBT) {
          e.recetaVista[idBT] = { v: "ok", f: Util.hoyISO() };
        });
        e.arreglos["2026-10-06-batidos-evowhey"] = true;
        escribirEstado(e);
      }

      /* LAS TRES DE CARNE PICADA, REVISADAS (6-oct-2026). Carlos las repasó una
         a una conmigo y pidió marcarlas: «marca las tres como revisadas».

         Son el primer repaso hecho como él quería —cocinando y de una en una—
         y las tres quedan cuadradas con la ración de carne de 125 g, que es
         media bandeja de las de 250. */
      if (!e.arreglos["2026-10-06-carne-picada-revisadas"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["albondigas_tomate", "pasta_bolonesa", "macarrones_gratinados_bolonesa"]
          .forEach(function (idCP) { e.recetaVista[idCP] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-carne-picada-revisadas"] = true;
        escribirEstado(e);
      }

      /* LAS NUEVE DE ARROZ, REVISADAS (6-oct-2026). Carlos: «pon todas como
         revisadas», después de repasarlas una a una: el arroz a 70 g en las
         nueve, el solomillo a 75 por comensal, el pollo del salteado a 75 con
         dos huevos, y el arroz con leche confirmado en sus 20 g, que para un
         postre no es poco. */
      if (!e.arreglos["2026-10-06-arroces-revisados"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["arroz_langostinos_tinta", "arroz_calamar", "arroz_oriental",
         "risotto_limon_langostinos", "risotto_pera_gorgonzola_boletus",
         "arroz_meloso_solomillo_setas", "arroz_con_leche",
         "ensalada_arroz_mango_pollo", "arroz_bacalao_alcachofas"]
          .forEach(function (idAR) { e.recetaVista[idAR] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-arroces-revisados"] = true;
        escribirEstado(e);
      }

      /* FUERA LA RECETA DEL YOGUR GRIEGO SUELTO (6-oct-2026). Carlos: «yogur
         griego 1 unidad.. no puede ser receta, se usa como ingrediente solo..
         elimina la receta». Quitarla del catálogo no basta: una receta que ya
         está en su móvil vive en `e.recetas`, y de ahí no sale nunca sola. El
         catálogo da de alta por id y sustituye por `rev`, pero NO BORRA: es el
         único camino que no existe. Así que se borra aquí, y con ella cualquier
         hueco del plan, de lo comido o de las marcas de revisión que la
         señalara, porque una receta fantasma en un hueco del plan no se puede
         ni abrir ni quitar. */
      if (!e.arreglos["2026-10-06-fuera-solo-yogur-griego"]) {
        var MUERTA = "solo_yogur_griego";
        var fueraYG = 0, refsYG = 0;
        if (e.recetas && e.recetas.length) {
          var antesYG = e.recetas.length;
          e.recetas = e.recetas.filter(function (r) { return !r || r.id !== MUERTA; });
          fueraYG = antesYG - e.recetas.length;
        }
        var raizYG = {};
        Object.keys(e).forEach(function (k) {
          if (k === "recetas" || k === "ingredientes") return;
          raizYG[k] = e[k];
        });
        (function limpiar(x, hondo) {
          if (hondo > 8 || !x || typeof x !== "object") return;
          if (Object.prototype.toString.call(x) === "[object Array]") {
            for (var i = x.length - 1; i >= 0; i--) {
              if (x[i] === MUERTA) { x.splice(i, 1); refsYG++; }
              else limpiar(x[i], hondo + 1);
            }
            return;
          }
          Object.keys(x).forEach(function (k) {
            if (k === MUERTA || x[k] === MUERTA) { delete x[k]; refsYG++; return; }
            limpiar(x[k], hondo + 1);
          });
        })(raizYG, 0);
        e.arreglos["2026-10-06-fuera-solo-yogur-griego"] = true;
        escribirEstado(e);
        if (global.console && (fueraYG || refsYG))
          console.log("Yogur griego suelto: recetas borradas " + fueraYG + ", referencias limpiadas " + refsYG);
      }

      /* LAS TOSTAS, REVISADAS (6-oct-2026). Carlos: «el resto de tostas las
         podemos dar por revisadas, me parece que están bien todas», después de
         subir el salmón ahumado de 40 a 50 g en las tres que lo llevan, para
         que el paquete de 100 g se vaya en dos cenas y no quede medio abierto
         en la nevera. Entra también el yogur con mango y chía, que en la misma
         tanda pasa al mango congelado de La Sirena.
         La gemela nueva —yogur GRIEGO con mango y chía— se queda SIN VER a
         propósito: la cantidad es suya, pero los textos son míos y no los ha
         leído. */
      if (!e.arreglos["2026-10-06-tostas-revisadas"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["tosta_salmon_ahumado", "tosta_salmon_yogur_eneldo", "tosta_salmon_aguacate_lima",
         "tosta_sardinillas", "tosta_sardina_ahumada", "tosta_burgos_nueces_miel",
         "tosta_champinones_huevo", "tosta_requeson_pera_gorgonzola", "tosta_burrata_tomate",
         "tosta_atun_cebolla_cherry", "tosta_aguacate_cherry_lima",
         "tosta_pesto_mozzarella_cherry", "tosta_langostinos_salsa_rosa",
         "des_tostada_tomate", "snack_yogur_mango"]
          .forEach(function (idTO) { e.recetaVista[idTO] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-tostas-revisadas"] = true;
        escribirEstado(e);
      }

      /* EL ATÚN Y LA BERENJENA, REVISADOS (6-oct-2026). Carlos: «el atún fresco
         sellado porque no está revisada?». Pues porque las marcas no se ponen
         solas: salen de un arreglo de estos, y la tanda del v470 no llevaba
         ninguno. Van las cuatro que él cerró esa tarde:
           · el atún a 150 g, que es la ración de la ficha y media bandeja
           · el atún con mango, con 75 de mango y 25 de canónigos y rúcula
           · las dos guarniciones de berenjena, a media pieza por comensal
         NO entra `berenjena_rellena_carne`, que es nueva y la escribí yo: esa
         se queda sin ver hasta que la lea. Tampoco `snack_yogur_griego_mango`,
         por lo mismo. */
      if (!e.arreglos["2026-10-06-atun-y-berenjena-revisados"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["atun_sellado_solo", "atun_mango_rucula",
         "guar_berenjena_tomillo", "guar_zanahoria_miel"]
          .forEach(function (idAB) { e.recetaVista[idAB] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-atun-y-berenjena-revisados"] = true;
        escribirEstado(e);
      }

      /* LOS MACARRONES DE GORGONZOLA, REVISADOS (6-oct-2026). Carlos: «están
         bien salvo que la cantidad de pollo o solomillo no son 200 gramos, son
         150 gramos, 75 por ración». Las dos fichas, la de pollo y la de
         solomillo, con esa única corrección hecha. */
      if (!e.arreglos["2026-10-06-macarrones-gorgonzola-revisados"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["macarrones_gorgonzola_pera_pollo", "macarrones_gorgonzola_pera_solomillo"]
          .forEach(function (idMG) { e.recetaVista[idMG] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-macarrones-gorgonzola-revisados"] = true;
        escribirEstado(e);
      }

      /* LOS OTROS DOS MACARRONES Y EL MENÚ DEL McDONALD'S (6-oct-2026).
         Carlos: «lo mismo le pasa a otras dos recetas de macarrones con
         solomillo y macarrones con pollo. La de macarrones con solomillo tiene
         52,5 gramos cebolla caramelizada por ración y con 30 gramos estaría
         bien». Hecho lo uno y lo otro, se dan por revisadas. Y aparte:
         «McDonalds, wrap, patatas medianas y coca cola zero está bien puedes
         darlo por revisado». */
      if (!e.arreglos["2026-10-06-macarrones-y-mcdonalds-revisados"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["macarrones_pollo_setas_nata", "macarrones_solomillo_cebolla_caram_nueces",
         "cap_mcd_menu"]
          .forEach(function (idMM) { e.recetaVista[idMM] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-macarrones-y-mcdonalds-revisados"] = true;
        escribirEstado(e);
      }

      /* EL SALMÓN Y LOS DESAYUNOS (6-oct-2026). Carlos: «Salmón, todas las
         recetas llevan como unidad de salmón los 125 gr que pesa un lomo de
         salmón, el que lleve setas gasta la bolsa de 450 gramos por dos
         raciones». Hecho en las cuatro que no lo cumplían; la del cous cous ya
         estaba bien y entra también. Y el porridge de cacao, con sus 250 ml de
         leche y el plátano entero.

         «Leche con café» entra también. Estuvo un rato marcada en PENDIENTE
         porque esa receta tenía escrito «descafeinado siempre» por la pauta del
         oído y el Lavazza Qualità Oro lleva cafeína; él lo resolvió el mismo
         día: «voy a tomar cafeína, un café al día por la mañana, si el oído va
         mal tomaré la decisión más adelante». Decidido, así que va como las
         demás. El aviso no se borra: vive en los trucos de la receta. */
      if (!e.arreglos["2026-10-06-salmon-y-desayunos"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["salmon_freidora", "salmon_verduras_horno", "salmon_airfryer_cherry",
         "salmon_lekue_setas", "cous_salmon_calabacin_limon", "des_porridge_cacao",
         "des_leche_cafe"]
          .forEach(function (idSD) { e.recetaVista[idSD] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-salmon-y-desayunos"] = true;
        escribirEstado(e);
      }

      /* LA MEDIDA DE LOS PORRIDGE (6-oct-2026). Carlos: «todos los porridge
         tienen 30gr de copos de avena y 250ml de leche desnatada». Hecho en los
         tres que no la cumplían; el de cacao ya la tenía de la tanda anterior.
         El «Porridge grande de día de ruta» NO entra: lleva 90 g de avena a
         propósito, porque es el desayuno de un día de monte, y sus 250 ml de
         leche ya estaban bien. Queda preguntado en el chat. */
      if (!e.arreglos["2026-10-06-medida-porridge"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["des_porridge_rojos", "des_porridge_manzana", "des_overnight"]
          .forEach(function (idPO) { e.recetaVista[idPO] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-medida-porridge"] = true;
        escribirEstado(e);
      }

      /* LAS DOS DE MERLUZA (6-oct-2026). Carlos: «una receta de lomos de
         merluza al vapor con calabacín y berenjena tiene para dos raciones 220
         gramos y debe tener 290 gramos como la otra. con este cambio están las
         dos bien». La del Lékué con batata ya estaba en 290. */
      if (!e.arreglos["2026-10-06-merluzas-revisadas"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["merluza_vapor", "merluza_lekue_batata"]
          .forEach(function (idME) { e.recetaVista[idME] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-06-merluzas-revisadas"] = true;
        escribirEstado(e);
      }

      /* LAS DOS QUE ESCRIBI YO, REVISADAS (7-oct-2026). Carlos: «la de
         berenjenas y yogur con mango están bien, dalas por revisadas». Son las
         dos que nacieron sin ver a proposito el 6-oct porque la cantidad era
         suya pero el texto mio: la berenjena rellena de carne picada y el yogur
         griego con mango y chia. Ya las ha leido. Y con ellas la primera de las
         gemelas de lata del 7-oct: «la de albondigas con salsa de tomate de lata
         tambien esta bien, dala por revisada». Y las dos de bacalao con tomate,
         la de rallado y la de lata: «estan bien de cantidades». */
      if (!e.arreglos["2026-10-07-berenjena-y-yogur-griego-revisadas"]) {
        if (!e.recetaVista) e.recetaVista = {};
        ["berenjena_rellena_carne", "snack_yogur_griego_mango",
         "albondigas_tomate_lata", "bacalao_tomate", "bacalao_tomate_lata"]
          .forEach(function (idBY) { e.recetaVista[idBY] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-07-berenjena-y-yogur-griego-revisadas"] = true;
        escribirEstado(e);
      }

      /* SIEMBRA DE LAS RECETAS YA VISTAS (6-oct-2026). Empezar con las 290 en
         «sin ver» sería empezar con una montaña y eso es exactamente lo que
         mata sus proyectos. Las que ya ha tocado o cocinado entran marcadas:
           · las que él editó a mano (`editado`), que son suyas por definición
           · las que han estado alguna vez en el plan o en lo comido
         El resto se queda sin ver, que es la verdad. */
      if (!e.arreglos["2026-10-06-recetas-vistas"]) {
        if (!e.recetaVista) e.recetaVista = {};
        var idsRec = {};
        (e.recetas || []).forEach(function (r) { if (r && r.id) idsRec[r.id] = true; });
        var tocadas = {};
        /* recorrido ciego: el plan ha cambiado de forma tres veces y lo que
           interesa es cualquier id de receta que aparezca, esté donde esté */
        function rastrear(x, hondo) {
          if (!x || hondo > 6) return;
          if (typeof x === "string") { if (idsRec[x]) tocadas[x] = true; return; }
          if (Object.prototype.toString.call(x) === "[object Array]") {
            x.forEach(function (y) { rastrear(y, hondo + 1); });
            return;
          }
          if (typeof x === "object") {
            Object.keys(x).forEach(function (k) { rastrear(x[k], hondo + 1); });
          }
        }
        rastrear(e.plan, 0);
        rastrear(e.comido, 0);
        (e.recetas || []).forEach(function (r) { if (r && r.editado) tocadas[r.id] = true; });
        var hoyV = Util.hoyISO(), puestas = 0;
        Object.keys(tocadas).forEach(function (id) {
          if (e.recetaVista[id]) return;
          e.recetaVista[id] = { v: "ok", f: hoyV };
          puestas++;
        });
        e.arreglos["2026-10-06-recetas-vistas"] = true;
        escribirEstado(e);
        if (global.console) console.log("Recetas marcadas como vistas: " + puestas);
      }

      /* LAS MALLAS SE CUENTAN EN MALLAS (5-oct-2026). Carlos, sobre la patata:
         «no se sabe cuántas patatas vienen, vienen 3 kg». Lo mismo con el ajo y
         las cebollas: vienen en malla cerrada por peso y contar las piezas no se
         puede. La salida NO es pasar las recetas a gramos —«media cebolla» es
         como se cocina—, sino cambiar el FORMATO: contadas en mallas, con
         atajos de media y entera, igual que las galletas por paquetes. Las
         recetas no se tocan: por dentro se siguen guardando piezas y el peso
         sale igual.
         Hay que hacerlo con arreglo porque `formato` es de los campos SUYOS que
         el refresco del catálogo respeta, así que subir el rev no bastaría. Y se
         les quita `pz`, que si no el rótulo diría «1 patata» en vez de «1 malla». */
      if (!e.arreglos["2026-10-05-mallas"]) {
        var MALLAS = { patata: "malla", ajo: "malla", cebolla_dulce: "malla",
                       cebolla_morada: "malla", zanahoria: "paquete" };
        (e.ingredientes || []).forEach(function (g) {
          if (!g || !MALLAS[g.id]) return;
          g.formato = MALLAS[g.id];
          if (g.pz) delete g.pz;
        });
        e.arreglos["2026-10-05-mallas"] = true;
        escribirEstado(e);
      }

      /* EL REQUESÓN GUARDADO SE QUEDÓ SIENDO EL PASTORET (5-oct-2026). Carlos
         enseñó la ficha del pase: salía «Requesón El Pastoret fresco (o ricotta)»
         y «Sale en 13 platos», cuando en el catálogo el id `requeson` es desde el
         30-sep el Requesón mezcla Hacendado de Mercadona. El cambio de aquel día
         nunca llegó a su copia, porque una ficha con `editado` no la refresca el
         catálogo NUNCA — la misma trampa del nombre de la pieza y del formato.
         Efecto real: dieciséis recetas llevaban una semana contando el requesón a
         98 kcal en vez de a 139. Se copia la ficha buena y se le respeta el
         estante, igual que se hizo con la alubia de Susana el 4-oct. */
      if (!e.arreglos["2026-10-05-requeson-hacendado"]) {
        var semRQ = SEMILLA_BASE && SEMILLA_BASE.ingObj && SEMILLA_BASE.ingObj.requeson;
        (e.ingredientes || []).forEach(function (g, i) {
          if (!g || g.id !== "requeson" || !semRQ) return;
          var suyoRQ = { sitio: g.sitio, pedir: g.pedir, minimo: g.minimo, lote: g.lote };
          e.ingredientes[i] = JSON.parse(JSON.stringify(semRQ));
          Object.keys(suyoRQ).forEach(function (k) {
            if (suyoRQ[k] !== undefined && suyoRQ[k] !== null) e.ingredientes[i][k] = suyoRQ[k];
          });
          e.ingredientes[i].tocado = new Date().toISOString();
          delete e.ingredientes[i].editado;
        });
        e.arreglos["2026-10-05-requeson-hacendado"] = true;
        escribirEstado(e);
      }

      /* SEGUNDO INTENTO CON LAS MALLAS (5-oct-2026). El arreglo de arriba entró
         en el ajo y en la cebolla dulce, pero la cebolla roja y la patata
         seguían en unidades. La diferencia con el del requesón, que sí entró, es
         que aquél SELLABA LA HORA y éste no: sin `tocado`, una copia de otro
         aparato con el formato viejo puede volver a ganar al sincronizar («cada
         ficha, la del último que la tocó»). Se repite con sello y con clave
         nueva para que vuelva a correr. */
      if (!e.arreglos["2026-10-05-mallas-2"]) {
        var MALLAS2 = { patata: "malla", ajo: "malla", cebolla_dulce: "malla",
                        cebolla_morada: "malla", zanahoria: "paquete" };
        var ahoraML = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g || !MALLAS2[g.id]) return;
          if (g.formato === MALLAS2[g.id] && !g.pz) return;   /* ya está bien */
          g.formato = MALLAS2[g.id];
          if (g.pz) delete g.pz;
          g.tocado = ahoraML;
        });
        e.arreglos["2026-10-05-mallas-2"] = true;
        escribirEstado(e);
      }

      /* EL PASTORET DEJA DE SER SUPLENTE (5-oct-2026). Carlos: «quita el papel
         de suplente». Era la reserva del requesón y es de Amazon, a 9,40 euros/kg
         contra los 5,00 del de Mercadona, así que ofrecerlo cuando el titular no
         llegue no servía de nada. Se le quita el `suplenteId` al requesón y la
         marca `reserva` al Pastoret, que se queda retirado y sin papel. Con sello
         de hora, para que gane al sincronizar. */
      if (!e.arreglos["2026-10-05-pastoret-sin-papel"]) {
        var ahoraPS = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if (g.id === "requeson" && g.suplenteId) { delete g.suplenteId; g.tocado = ahoraPS; }
          if (g.id === "requeson_pastoret") {
            if (g.reserva) delete g.reserva;
            g.oculta = true;
            g.tocado = ahoraPS;
          }
        });
        if (e.quiero) delete e.quiero["requeson_pastoret"];
        e.arreglos["2026-10-05-pastoret-sin-papel"] = true;
        escribirEstado(e);
      }
      if (!e.recRefrescadas) e.recRefrescadas = {};
      e.recetas.forEach(function (r, i) {
        var nueva = recSemilla[r.id];
        if (nueva && nueva.refrescar && e.recRefrescadas[r.id] !== nueva.refrescar) {
          e.recetas[i] = JSON.parse(JSON.stringify(nueva));
          /* Con hora de ahora: si no, la copia vieja de `nuevos.js` (que lleva la
             suya, del 22-sep) volvería a ganar más abajo por «último que la tocó». */
          e.recetas[i].tocado = new Date().toISOString();
          e.recRefrescadas[r.id] = nueva.refrescar;
          refrescadas.push(nueva.n);
          return;
        }
        if (!nueva || r.editado) return;
        if ((r.rev || 1) >= nueva.rev) return;
        e.recetas[i] = JSON.parse(JSON.stringify(nueva));
        refrescadas.push(nueva.n);
      });
      if (refrescadas.length) {
        escribirEstado(e);
        if (global.console) console.log("Recetas actualizadas: " + refrescadas.join(", "));
      }

      /* RETIRAR UN PRODUCTO DEL CATÁLOGO GANA A `editado` (25-sep-2026).
         Depurando el catálogo con Carlos: la leche sin lactosa que él no compra
         estaba marcada `editado` en su copia, así que el `rev` no la alcanzaba y
         la ficha seguía viva en su móvil por muchas veces que yo la retirase.
         Que un producto salga del catálogo NO es un dato de la ficha —una
         caloría, un envase: eso lo corrige él y manda lo suyo—: es que ese
         producto ya no existe para la app. Así que esto se aplica siempre y no
         toca nada más de su ficha. Y se lleva por delante la cantidad apuntada
         en el stock, que si no queda contando algo que ya no se ve. */
      var retiradas = [];
      e.ingredientes.forEach(function (ing) {
        var s = ingSemilla[ing.id];
        if (!s || !s.oculta || ing.oculta) return;
        ing.oculta = true;
        if (e.stock) delete e.stock[ing.id];
        retiradas.push(ing.n);
      });
      (e.recetas || []).forEach(function (r) {
        var s = recSemilla[r.id];
        if (!s || !s.oculta || r.oculta) return;
        r.oculta = true;
        retiradas.push(r.n);
      });
      if (retiradas.length) {
        escribirEstado(e);
        if (global.console) console.log("Retirados del catálogo (" + retiradas.length + "): " + retiradas.join(", "));
      }

      /* UN RENOMBRADO GANA A `editado`, PERO UNA SOLA VEZ (25-sep-2026).
         Poniendo la marca en los nombres del catálogo, tres fichas suyas no se
         enteraban —el café descafeinado y los dos chocolates— porque estaban
         marcadas como corregidas a mano y su copia manda. Carlos pidió que se
         les pusiera igualmente el nombre con marca.
         No se hace pisando el nombre siempre: eso le borraría cualquier nombre
         que escriba él a partir de ahora. Se hace con un sello: el catálogo
         dice «este renombrado es del 25-sep», y se aplica al que no lo tenga.
         Aplicado una vez, queda el sello y no vuelve a tocarse nunca. Si él lo
         renombra después, el suyo se queda. */
      var renombradas = [];
      e.ingredientes.forEach(function (ing) {
        var s = ingSemilla[ing.id];
        if (!s || !s.renombrar || ing.renombrado === s.renombrar) return;
        ing.n = s.n;
        ing.renombrado = s.renombrar;
        renombradas.push(s.n);
      });
      if (renombradas.length) {
        escribirEstado(e);
        if (global.console) console.log("Renombrados (" + renombradas.length + "): " + renombradas.join(", "));
      }

      /* CAMBIAR DE PRODUCTO GANA A `editado`, UNA SOLA VEZ (2-oct-2026).
         El mismo truco que el renombrado de arriba y por el mismo motivo. Carlos
         cambió el descafeinado de Hacendado a las cápsulas L'Or de DIA, se puso
         la ficha nueva en el catálogo… y no le llegaba, porque su copia estaba
         marcada `editado` y entonces el `rev` no la alcanza nunca. Y no es un
         caso raro: cada vez que un producto se cambia de marca o de tienda pasa
         lo mismo, y arreglarlo a mano en el móvil es justo lo que no queremos.
         Se hace con sello, igual que el renombrado: el catálogo dice «esta ficha
         se refrescó el 2-oct», se aplica a quien no lo tenga y queda el sello.
         Aplicado una vez, no vuelve a tocarse nunca.
         SE COPIA LO QUE ES DEL PRODUCTO —nombre, marca, tienda, precios, envase,
         valores— y NO lo que es una decisión suya: el estante donde lo guarda, el
         mínimo en casa, el lote, la ración o si lo ha marcado como básico. Esas
         siguen siendo suyas aunque el producto cambie. */
      var DEL_PRODUCTO = ["n", "producto", "suplente", "tienda", "cajon", "precios",
                          "envase", "pesoUd", "u", "cat", "sal", "k", "p", "g", "h",
                          "sinAporte", "precioVariable", "formato", "compra",
                          "nota", "nota2", "nota3"];
      var refrescadas = [];
      e.ingredientes.forEach(function (ing) {
        var s2 = ingSemilla[ing.id];
        if (!s2 || !s2.refrescar || ing.refrescado === s2.refrescar) return;
        DEL_PRODUCTO.forEach(function (c) { if (s2[c] !== undefined) ing[c] = s2[c]; });
        ing.refrescado = s2.refrescar;
        refrescadas.push(s2.n);
      });
      if (refrescadas.length) {
        escribirEstado(e);
        if (global.console) console.log("Fichas refrescadas (" + refrescadas.length + "): " + refrescadas.join(", "));
      }

      /* HOGAR: lo mismo que arriba, y FALTABA (23-sep-2026). Sin este bloque, un
         cambio en un artículo YA GUARDADO no llegaba jamás al móvil: por `altas`
         solo entran los ids nuevos, así que corregir una marca, cambiar un cajón o
         retirar un producto no servía de nada. Se vio porque el Ariel enseñaba
         «Ponle tu marca y formato» llevando marca y formato desde hacía días: lo que
         mandaba era la copia guardada, con el `pendiente` de meses atrás.
         Lo que esté editado a mano lleva `editado` y no se toca, igual que siempre. */
      var hogSemilla = {};
      (global.DATOS_HOGAR || []).forEach(function (x) { if (x.rev) hogSemilla[x.id] = x; });
      var hogRefrescados = [];
      (e.hogarLista || []).forEach(function (x, i) {
        var nuevo = hogSemilla[x.id];
        if (!nuevo || x.editado) return;
        if ((x.rev || 1) >= nuevo.rev) return;
        e.hogarLista[i] = JSON.parse(JSON.stringify(nuevo));
        hogRefrescados.push(nuevo.n);
      });
      if (hogRefrescados.length) {
        escribirEstado(e);
        if (global.console) console.log("Hogar actualizado (" + hogRefrescados.length + "): " + hogRefrescados.join(", "));
      }

      /* Y RETIRAR UN ARTÍCULO DE HOGAR GANA A `editado`, igual que en el
         catálogo de comida (26-sep-2026). Mismo motivo: que un producto salga
         de la lista no es un dato de la ficha que su copia pueda ganar, es que
         ese producto ya no se compra. Se lleva por delante lo apuntado de él. */
      var hogRetirados = [];
      (e.hogarLista || []).forEach(function (x) {
        var s = hogSemilla[x.id];
        if (!s || !s.oculta || x.oculta) return;
        x.oculta = true;
        delete (e.hogar || {})[x.id];
        hogRetirados.push(x.n);
      });
      if (hogRetirados.length) {
        escribirEstado(e);
        if (global.console) console.log("Hogar retirado (" + hogRetirados.length + "): " + hogRetirados.join(", "));
      }

      /* ── METER UN PRODUCTO EN LA LISTA DESDE EL CATÁLOGO (27-sep-2026) ─────
         Carlos: «¿no puedes meter productos a la lista de la compra?». Le dije
         que no y era falso a medias: la marca de «falta» vive en `estado.hogar`,
         que es del aparato, y yo solo publico `datos/hogar.js` — pero el
         catálogo ya entra en el estado por aquí, así que basta con abrirle una
         puerta más.
         Una ficha con `aLaLista:"AAAA-MM-DD"` se marca como que falta la primera
         vez que la app ve ESA fecha, y nunca más. Es idempotente, así que no
         pelea con él: si la desmarca, no resucita, porque la fecha ya está
         aplicada. Para volver a meterla se pone una fecha nueva.
         `hogarPuesto` es un objeto id→fecha, y la fusión del sync une objetos
         clave a clave, así que la marca viaja bien entre el móvil y el portátil. */
      if (!e.hogar) e.hogar = {};
      if (!e.hogarPuesto) e.hogarPuesto = {};
      var hogPuestos = [];
      (global.DATOS_HOGAR || []).forEach(function (x) {
        if (!x || !x.id || !x.aLaLista || x.oculta) return;
        if (e.hogarPuesto[x.id] === x.aLaLista) return;      /* esa fecha ya se aplicó */
        e.hogarPuesto[x.id] = x.aLaLista;
        if (e.hogar[x.id] && e.hogar[x.id].falta) return;    /* ya estaba en la lista */
        e.hogar[x.id] = { falta: true, c: 1 };
        hogPuestos.push(x.n || x.id);
      });
      if (hogPuestos.length) {
        escribirEstado(e);
        if (global.console) console.log("Hogar a la lista (" + hogPuestos.length + "): " + hogPuestos.join(", "));
      }

      /* ---------- LO QUE HAS CORREGIDO DESDE OTRO APARATO ----------
         Un ingrediente que ya tenías y que cambiaste en el móvil no puede entrar
         por `rev`: el `rev` es mío, de cuando mejoro el catálogo, y no sabe nada
         de tus correcciones. Entra por `tocado`, que es la hora a la que lo
         guardaste: gana el último que lo tocó, igual que todo lo demás en esta
         app. En el aparato donde lo escribiste la hora es la misma, así que ahí
         no se toca nada. */
      var nvz = global.DATOS_NUEVOS || {};
      var corregidos = [];
      var _catIng2 = { ingredientes: (SEMILLA_BASE && SEMILLA_BASE.ingObj) || {},
                       recetas:      (SEMILLA_BASE && SEMILLA_BASE.recObj) || {} };
      [["ingredientes", "ingredientes"], ["recetas", "recetas"]].forEach(function (par) {
        var porId = {};
        (nvz[par[0]] || []).forEach(function (x) { if (x && x.id && x.tocado) porId[x.id] = x; });
        (e[par[1]] || []).forEach(function (x, i) {
          var n = porId[x.id];
          if (!n) return;
          if (String(x.tocado || "") >= String(n.tocado)) return;
          /* Si el catalogo va por delante de esa copia, manda el catalogo (23-sep-2026).
             Una copia se marcaba como «tuya» solo por no coincidir —aunque no la
             hubieras tocado— y desde entonces ganaba siempre, por vieja que fuese.
             Lo que editas a mano lleva `editado` y no lo toca nadie, como siempre. */
          var s = _catIng2[par[1]][x.id];
          if (s && !x.editado && (s.rev || 0) > (n.rev || 0)) return;
          var copia = JSON.parse(JSON.stringify(n));
          /* NO SE PIERDE LO QUE EL CATÁLOGO SABE Y TU COPIA NO. (25-sep-2026.)
             Esto sustituía la ficha entera, así que una corrección hecha en el
             móvil hace semanas borraba cualquier campo añadido al catálogo
             después —`sitio`, `formato`, el envase—. Se vio con el solomillo y
             los taquitos de chorizo, que no aparecían en el estante de Carne.
             Tu corrección sigue mandando en lo que tocaste; lo que no trae, lo
             pone el catálogo. */
          if (s) Object.keys(s).forEach(function (k) {
            if (copia[k] === undefined || copia[k] === null || copia[k] === "") copia[k] = s[k];
          });
          e[par[1]][i] = copia;
          corregidos.push(n.n);
        });
      });
      if (corregidos.length) {
        escribirEstado(e);
        if (global.console) console.log("Tus correcciones traídas: " + corregidos.join(", "));
      }

      /* LAS MARCAS QUE YA HABÍA, SELLADAS CON SU VERSIÓN (8-oct-2026). Va aquí y
         no con los demás arreglos porque tiene que ir DESPUÉS del refresco de
         recetas: si se sellara antes, las que acaban de cambiar en esta misma
         versión saldrían como «ha cambiado» sin que hubiera nada que mirar. El
         8-oct se revisó todo, así que la versión de hoy es la que vio. */
      if (!e.arreglos) e.arreglos = {};
      if (!e.arreglos["2026-10-08-vista-con-rev"]) {
        var revPorId = {};
        (e.recetas || []).forEach(function (r) { if (r && r.id) revPorId[r.id] = r.rev || 1; });
        Object.keys(e.recetaVista || {}).forEach(function (id) {
          var m = e.recetaVista[id];
          if (m && m.r == null && revPorId[id] != null) m.r = revPorId[id];
        });
        e.arreglos["2026-10-08-vista-con-rev"] = true;
        escribirEstado(e);
      }

      /* LOS DOS CAFÉS DEL DESAYUNO (8-oct-2026). Carlos: «en desayuno debe salir
         café con leche (la normal para Susana) y café con leche proteína (la de
         proteínas para mí)». Pasan a ser FIJOS del desayuno, y en los días que
         vienen la «Leche con café» de siempre se cambia por los dos. Lo pasado y
         lo ya marcado como comido no se tocan: es lo que se tomó. Cada día que
         cambia lleva su sello, para que viaje igual a los otros aparatos. */
      if (!e.arreglos["2026-10-08-dos-cafes"]) {
        if (!e.config) e.config = {};
        if (!e.config.fijos) e.config.fijos = [];
        ["des_cafe_leche_susana", "des_leche_cafe_proteinas"].forEach(function (idC) {
          var ya = e.config.fijos.some(function (f) { return f.r === idC; });
          if (!ya) e.config.fijos.push({ r: idC, tomas: ["desayuno"] });
        });
        var hoyDC = Util.hoyISO(), ahoraDC = new Date().toISOString();
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f < hoyDC) return;
          var d = e.plan[f];
          if (!d || !Array.isArray(d.desayuno)) return;
          var com = ((e.comido || {})[f] || {}).desayuno || [];
          var i = d.desayuno.indexOf("des_leche_cafe");
          if (i < 0 || com.indexOf("des_leche_cafe") >= 0) return;
          d.desayuno.splice(i, 1, "des_cafe_leche_susana");
          if (d.desayuno.indexOf("des_leche_cafe_proteinas") < 0) d.desayuno.splice(i + 1, 0, "des_leche_cafe_proteinas");
          if (!e.selloDia) e.selloDia = {};
          e.selloDia[f] = ahoraDC;
        });
        e.arreglos["2026-10-08-dos-cafes"] = true;
        escribirEstado(e);
      }

      /* EL CAFÉ VUELVE A SER EL NORMAL PARA LOS DOS (30-oct-2026). Carlos:
         «desde el 2 de noviembre los dos tomamos café con leche normal, como
         el de Susana, que salga por defecto al empezar semana todos los
         días». Los dos cafés separados del 8-oct-2026 dejan de ser fijos
         desde esa fecha (se quedan en el recetario, pero no se añaden solos);
         «Leche con café», que ya era de los dos y nunca se borró, vuelve a
         ser el fijo del desayuno desde el 2-nov-2026. Esto sólo cambia el
         FIJO; lo ya planificado lo corrige el bloque de más abajo, el que
         corre en cada arranque. */
      if (!e.arreglos["2026-10-30-cafe-vuelve-a-normal"]) {
        if (!e.config) e.config = {};
        if (!e.config.fijos) e.config.fijos = [];
        e.config.fijos.forEach(function (f) {
          if (f.r === "des_cafe_leche_susana" || f.r === "des_leche_cafe_proteinas") f.hasta = "2026-11-01";
        });
        if (!e.config.fijos.some(function (f) { return f.r === "des_leche_cafe" && (f.tomas || []).indexOf("desayuno") >= 0; })) {
          e.config.fijos.push({ r: "des_leche_cafe", tomas: ["desayuno"], desde: "2026-11-02" });
        }
        if (!e.recetaVista) e.recetaVista = {};
        ["des_leche_cafe", "des_cafe_leche_susana", "des_leche_cafe_proteinas"]
          .forEach(function (idCV) { e.recetaVista[idCV] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-30-cafe-vuelve-a-normal"] = true;
        escribirEstado(e);
      }

      /* CORRECCIÓN DEL MISMO DÍA: NO ES UN CAFÉ COMPARTIDO, SON DOS (30-oct-2026,
         por la tarde). El arreglo de arriba puso «Leche con café» como fijo único
         de los dos. Carlos, al ver que le salía un café descafeinado y no el
         suyo: «para los desayunos desde el día 2 tomamos 2 cafés con leche (el
         de Susana), uno cada uno, no hay descafeinado». O sea: dos recetas, no
         una. Flag NUEVO porque el de arriba ya corrió en su aparato y «ya pasé»
         no es «ya hice esto» (ver nutricion-y-perfil.md, el mismo fallo con el
         128/144). Deshace lo de arriba y deja «Café con leche (Susana)» fija
         siempre, con «Café con leche (tuyo)» como su pareja desde el 2-nov. */
      if (!e.arreglos["2026-10-30-cafe-dos-normales"]) {
        if (!e.config) e.config = {};
        if (!e.config.fijos) e.config.fijos = [];
        e.config.fijos = e.config.fijos.filter(function (f) { return f.r !== "des_leche_cafe"; });
        e.config.fijos.forEach(function (f) {
          if (f.r === "des_cafe_leche_susana") delete f.hasta;   // ésta no deja de ser fija
        });
        if (!e.config.fijos.some(function (f) { return f.r === "des_cafe_leche_carlos" && (f.tomas || []).indexOf("desayuno") >= 0; })) {
          e.config.fijos.push({ r: "des_cafe_leche_carlos", tomas: ["desayuno"], desde: "2026-11-02" });
        }
        if (!e.recetaVista) e.recetaVista = {};
        ["des_cafe_leche_susana", "des_cafe_leche_carlos", "des_leche_cafe_proteinas", "des_leche_cafe"]
          .forEach(function (idCV) { e.recetaVista[idCV] = { v: "ok", f: Util.hoyISO() }; });
        e.arreglos["2026-10-30-cafe-dos-normales"] = true;
        escribirEstado(e);
      }

      /* EL PAN INTEGRAL PASA A SER EL DE DIARIO (8-oct-2026). Carlos: «el pan lo
         voy a cambiar por el que te he puesto, haz los cambios también para que
         sea lo que aparezca automáticamente en tostas y servicios de comida.
         Deja el panecillo para algún día que apetezca un pan más blando».
         · El fijo de comida y cena pasa de «medio panecillo» a «2 rebanadas de
           pan integral». El panecillo sigue en el recetario para ponerlo a mano.
         · En los días de hoy en adelante, sin marcar como comidos, se cambia.
         · Las recetas que cambiaron de pan hoy y él ya había dado por buenas
           siguen buenas: el cambio lo pidió él, no hay nada que volver a mirar.
           Entran también los cuatro batidos, que pasaron a la leche +Proteínas
           por petición suya («esos batidos son míos»). */
      if (!e.arreglos["2026-10-08-pan-integral"]) {
        if (!e.config) e.config = {};
        (e.config.fijos || []).forEach(function (f) { if (f.r === "pan_tostado_mesa") f.r = "pan_integral_mesa"; });
        var hoyPI = Util.hoyISO(), ahoraPI = new Date().toISOString();
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f <= hoyPI) return;      /* desde mañana: hoy aún no tiene el pan en casa */
          var d = e.plan[f], cambia = false;
          if (!d) return;
          ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (t) {
            if (!Array.isArray(d[t])) return;
            var com = ((e.comido || {})[f] || {})[t] || [];
            if (com.indexOf("pan_tostado_mesa") >= 0) return;
            d[t] = d[t].map(function (id) {
              if (id !== "pan_tostado_mesa") return id;
              cambia = true; return "pan_integral_mesa";
            });
          });
          if (d.quitados) Object.keys(d.quitados).forEach(function (t) {
            d.quitados[t] = d.quitados[t].map(function (id) { return id === "pan_tostado_mesa" ? "pan_integral_mesa" : id; });
          });
          if (cambia) { if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraPI; }
        });
        var revPI = {};
        (e.recetas || []).forEach(function (r) { if (r && r.id) revPI[r.id] = r.rev || 1; });
        ["tosta_sardinillas", "tosta_sardina_ahumada", "tosta_salmon_ahumado", "tosta_burgos_nueces_miel",
         "des_tostada_tomate", "snack_pan_requeson", "revuelto_calabacin", "mochila_huevos_cocidos",
         "des_ruta_revuelto", "cap_batido_evowhey", "bat_evowhey_desnatada",
         "snack_batido_cacao", "des_batido"].forEach(function (id) {
          var m = (e.recetaVista || {})[id];
          if (m && m.v === "ok" && revPI[id] != null) m.r = revPI[id];
        });
        e.arreglos["2026-10-08-pan-integral"] = true;
        escribirEstado(e);
      }

      /* EL PAN VUELVE AL PANECILLO, PERO ENTERO (30-oct-2026). Carlos vació la
         semana del 2-nov para mirar qué entra solo, y seguía saliendo «mi pan
         integral 2 rebanadas»: «en lugar de las dos rebanadas de pan tostado
         integral hay que poner un panecillo sin sal de 85 gramos... y solo
         eso». Mismo sitio que las dos rebanadas —un panecillo en la comida y
         otro en la cena—, no el medio panecillo de antes del 8-oct.
         · El fijo de comida y cena pasa de `pan_integral_mesa` a
           `pan_panecillo_mesa`. Las dos rebanadas se quedan en el recetario
           para ponerlas a mano: «si no lo tomo ya lo cambiaré yo por las dos
           tostadas».
         · En los días de hoy en adelante, sin marcar como comidos, se cambia. */
      if (!e.arreglos["2026-10-30-pan-panecillo-entero"]) {
        if (!e.config) e.config = {};
        (e.config.fijos || []).forEach(function (f) { if (f.r === "pan_integral_mesa") f.r = "pan_panecillo_mesa"; });
        var hoyPE = Util.hoyISO(), ahoraPE = new Date().toISOString();
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f <= hoyPE) return;      /* desde mañana: hoy aún no tiene el panecillo en casa */
          var d = e.plan[f], cambia = false;
          if (!d) return;
          ["comida", "cena"].forEach(function (t) {
            if (!Array.isArray(d[t])) return;
            var com = ((e.comido || {})[f] || {})[t] || [];
            if (com.indexOf("pan_integral_mesa") >= 0) return;
            d[t] = d[t].map(function (id) {
              if (id !== "pan_integral_mesa") return id;
              cambia = true; return "pan_panecillo_mesa";
            });
          });
          if (d.quitados) Object.keys(d.quitados).forEach(function (t) {
            d.quitados[t] = d.quitados[t].map(function (id) { return id === "pan_integral_mesa" ? "pan_panecillo_mesa" : id; });
          });
          if (cambia) { if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraPE; }
        });
        if (!e.recetaVista) e.recetaVista = {};
        ["pan_panecillo_mesa", "pan_integral_mesa"].forEach(function (idPE) {
          e.recetaVista[idPE] = { v: "ok", f: Util.hoyISO() };
        });
        e.arreglos["2026-10-30-pan-panecillo-entero"] = true;
        escribirEstado(e);
      }

      /* LA CARNE SE CUENTA EN ENVASES, NO EN RACIONES (30-oct-2026). Carlos, en
         «¿Lo tengo?»: «la bandeja de filetes de cabeza de lomo de cerdo Duroc
         650, pero pregunta raciones y he puesto 4. Carne picada viene en 2
         paquetes de 250 gramos que son 4 raciones. Debería poner el número de
         paquetes y que la app ponga cuántas raciones equivalen. En la carne
         pasa en general». El 25-sep se pasó la carne a raciones copiando al
         pescado; para la carne no le sirve: lo que ve en la nevera son
         bandejas y paquetes. La ración sigue en la ficha y es la que traduce.
         El formato es suyo y no lo pisa el refresco del catálogo, por eso va
         aquí, una vez, con `tocado` para que gane al sincronizar. Lo que ya
         tenía apuntado no cambia: se guarda en gramos.
         Y de paso: «mini rollitos 300 g, 1 caja - 2 raciones» → ración 150 g. */
      if (!e.arreglos["2026-10-30-carne-en-envases"]) {
        var CARNE = { cerdo_secreto: "bandeja", ternera_picada: "paquete",
                      chorizo_sarta_en_tacos: "bandeja", ternera_entrecot: "paquete",
                      entrecot_iberico_marinado: "bandeja", lomo_iberico_adobado: "paquete",
                      cerdo_lomo: "bandeja", cerdo_lomo_trozo: "pieza",
                      pollo_pechuga: "bandeja", cerdo_solomillo: "pieza" };
        var ahoraCE = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if (CARNE[g.id] && g.formato === "racion") {
            g.formato = CARNE[g.id];
            if (g.id === "ternera_picada") g.piezaML = 250;   /* la bandeja trae 2 paquetes de 250 g */
            g.tocado = ahoraCE;
          }
          if (g.id === "rollitos_primavera" && g.racion === 100) { g.racion = 150; g.tocado = ahoraCE; }
        });
        e.arreglos["2026-10-30-carne-en-envases"] = true;
        escribirEstado(e);
      }

      /* EL PESCADO, IGUAL QUE LA CARNE (30-oct-2026). Carlos: «el langostino
         vannamei cocido sigue preguntando raciones… el calamar puntilla le pasa
         lo mismo, tengo 2 bolsas que son 8 raciones. Filetes de lubina son 2
         paquetes con 2 raciones cada uno. En lomos de salmón se cuenta bien por
         raciones, puedes poner lomos como con el bacalao, los lomos de merluza
         igual. Solomillos de atún 1 paquete - 2 raciones».
         El catálogo ya decía «bolsa» para el langostino y el calamar, pero la
         copia guardada conservaba «ración»: el formato es suyo y el refresco no
         lo pisa. Así que va aquí, una vez y con `tocado`. Salmón y merluza se
         cuentan en LOMOS (un lomo, una ración), con su peso de pieza. */
      if (!e.arreglos["2026-10-30-pescado-en-envases"]) {
        var PESC = {
          langostino_cocido: { formato: "bolsa" },
          calamar_fresco:    { formato: "bolsa" },
          lubina:            { formato: "paquete" },
          atun_fresco:       { formato: "paquete" },
          salmon_lomo:       { formato: "filete", pz: ["lomo", "lomos"], piezaML: 125 },
          merluza_lomo:      { formato: "filete", pz: ["lomo", "lomos"], piezaML: 145 }
        };
        var ahoraPS = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          var cambio = g && PESC[g.id];
          if (!cambio) return;
          Object.keys(cambio).forEach(function (k) { g[k] = JSON.parse(JSON.stringify(cambio[k])); });
          g.tocado = ahoraPS;
        });
        e.arreglos["2026-10-30-pescado-en-envases"] = true;
        escribirEstado(e);
      }

      /* EL GAMBÓN, A 60 g POR RACIÓN (30-oct-2026). Carlos: «el gambón son 425
         gramos - 7 raciones x 60 gramos». Igual que la cola de langostino. Se
         cuenta en bolsas, como el resto del pescado en bolsa. */
      if (!e.arreglos["2026-10-30-gambon-60"]) {
        var ahoraGB = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g || g.id !== "gambon_austral") return;
          g.racion = 60; g.formato = "bolsa"; g.tocado = ahoraGB;
        });
        e.arreglos["2026-10-30-gambon-60"] = true;
        escribirEstado(e);
      }

      /* LA DORADA, COMO LA LUBINA (30-oct-2026). Carlos: «los filetes de dorada
         son como los filetes de lubina, un paquete 180 gramos - 2 raciones». */
      if (!e.arreglos["2026-10-30-dorada-paquete"]) {
        var ahoraDO = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g || g.id !== "dorada_filete") return;
          g.racion = 90; g.formato = "paquete"; g.tocado = ahoraDO;
        });
        e.arreglos["2026-10-30-dorada-paquete"] = true;
        escribirEstado(e);
      }

      /* LA SEPIA, 4 RACIONES POR BOLSA (30-oct-2026). Carlos: «la sepia son
         bolsas de 510 gramos - 4 raciones de 127,5 gramos». */
      if (!e.arreglos["2026-10-30-sepia-4"]) {
        var ahoraSE = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g || g.id !== "sepia_limpia") return;
          g.racion = 127.5; g.formato = "bolsa"; delete g.pz; g.tocado = ahoraSE;   /* se cuenta la bolsa, no las piezas */
        });
        e.arreglos["2026-10-30-sepia-4"] = true;
        escribirEstado(e);
      }

      /* LAS SETAS CONGELADAS, EN BOLSAS DE 2 RACIONES (30-oct-2026). Carlos:
         «Surtido de setas con boletus silvestres 500 g - 2 raciones x 250;
         surtido de setas troceadas Basic 450 g - 2 x 225; boletus troceados
         Premium 300 g - 2 x 150». */
      if (!e.arreglos["2026-10-30-setas-bolsa"]) {
        var SETAS = { setas_boletus: 250, setas_congeladas: 225, boletus_troceados: 150 };
        var ahoraST = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g || !SETAS[g.id]) return;
          g.racion = SETAS[g.id]; g.formato = "bolsa"; g.tocado = ahoraST;
        });
        e.arreglos["2026-10-30-setas-bolsa"] = true;
        escribirEstado(e);
      }

      /* EL ORDEN DE LA COMPRA PARA LO NUEVO (8-oct-2026). Carlos: «Leche proteína
         es el último, el primero que debe aparecer en la lista en despensa,
         detrás de él va el pan integral bajo en sal. El queso fresco batido va en
         nevera en primer lugar por ahora. El panecillo sin sal se queda». Lo
         demás de cada sección no se mueve. Sellado, para que gane al sincronizar. */
      /* LA NOCHE DEL 10-NOV, CORREGIDA A MANO. Garmin dio las 3:56 como hora
         de dormirse; Carlos durmió de 1:00 a 8:42, que son 462 minutos. Se deja
         puesta aquí para que no tenga que teclearla él, y porque es el día en
         que el semáforo decidía con el dato malo. Solo esa noche, y solo si
         nadie la ha corregido ya. */
      if (!e.arreglos["2026-11-10-sueno"]) {
        if (!e.suenoCorregido) e.suenoCorregido = {};
        if (!e.suenoCorregido["2026-11-10"]) {
          e.suenoCorregido["2026-11-10"] = { min: 462, t: new Date().toISOString(),
            nota: "De 1:00 a 8:42, dicho por Carlos. El reloj puso el inicio a las 3:56" };
        }
        e.arreglos["2026-11-10-sueno"] = true;
        escribirEstado(e);
      }

      /* CEBOLLAS POR UNIDADES Y AJOS POR CABEZAS (11-nov-2026). Antes de la
         pasada para regularizar la despensa, Carlos: «prefiero contar cebollas
         pero el ajo por dientes, no… será por ajos mejor».
         Las tres iban en formato `malla`, así que el control pedía MALLAS: una
         de cebolla roja son 4 cebollas, una de dulce 6, y una de ajos 50
         dientes. De ahí venían los 5,22 que él decía que no eran suyos («no
         tengo 5 cebollas rojas»): el número era de cebollas y los botones
         hablaban de mallas.
         El formato de cada ficha lo decide él en la app y el refresco por `rev`
         lo rescata a propósito (25-sep-2026), así que subirlo en el catálogo no
         bastaba: tiene que venir por aquí. El diente sigue siendo la unidad de
         las recetas; lo único que cambia es en qué se cuenta. */
      if (!e.arreglos["2026-11-11-cebollas-ajo"]) {
        var ahoraCA = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if (g.id === "cebolla_morada" || g.id === "cebolla_dulce") {
            g.formato = "suelto"; g.tocado = ahoraCA;
          } else if (g.id === "ajo") {
            g.formato = "cabeza"; g.piezaML = 12; g.tocado = ahoraCA;
          }
        });
        e.arreglos["2026-11-11-cebollas-ajo"] = true;
        escribirEstado(e);
      }

      /* LAS MARCAS DE UNA COMPRA QUE NO SE CERRÓ (11-nov-2026). Después de
         contar la despensa entera, la lista de Mercadona le salía con doce
         líneas y once de ellas a «0 g». Carlos: «no se porque sale todo esto».
         El motivo: `generarCompra` esconde lo que no falta SALVO que esté
         tachado, y habían quedado 23 ingredientes tachados de una compra que no
         llegó a cerrarse. Tachar es PEDIR, no recibir, así que esas marcas se
         borran al confirmar… pero `confirmarCompra` sólo limpia las líneas que
         tiene delante, y las de otras tiendas se quedaron.
         Aquí se borran todas, y SOLO las marcas: el stock no se toca, que es lo
         que importa — acababa de contarlo a mano y «Pedido recibido» le habría
         sumado encima lo de esa compra vieja.
         Se sella el pedido para que el borrado gane al sincronizar: sin sello,
         la copia remota devuelve las marcas, igual que pasaba con la despensa
         el 25-sep. Sólo si no hay ningún pedido abierto. */
      if (!e.arreglos["2026-11-11-marcas-huerfanas"]) {
        var abiertoMH = Object.keys(e.compraPedido || {}).length > 0;
        if (!abiertoMH) {
          var nMH = Object.keys(e.compraMarcada || {}).length;
          if (nMH) {
            e.compraMarcada = {};
            e.pedidoSello = new Date().toISOString();
            if (global.console) console.log("Marcas de compra sin cerrar borradas: " + nMH);
          }
          e.arreglos["2026-11-11-marcas-huerfanas"] = true;
          escribirEstado(e);
        }
      }

      /* LOS MÍNIMOS DE CASA, AL DÍA (11-nov-2026). Carlos, al ver la cerveza y
         el zumo en una lista recién contada: «la leche no hace falta, ya sale
         planificada… Ahora con Mercadona el lote de cerveza rubia son 12 latas
         y de zumo son 6 briks».
         `minimo` y `lote` son SUYOS: el refresco por `rev` los rescata junto a
         `pedir`, `sitio` y `formato`, así que cambiarlos en el catálogo no le
         llega. Tiene que venir por aquí.
         La leche se queda sin mínimo y vuelve a pedirse por menú, que es como
         debe ser cuando el plan ya la lleva. */
      if (!e.arreglos["2026-11-11-minimos"]) {
        var ahoraMI = new Date().toISOString();
        (e.ingredientes || []).forEach(function (g) {
          if (!g) return;
          if (g.id === "cerveza") { g.lote = 12; g.tocado = ahoraMI; }
          else if (g.id === "zumo_granini") { g.lote = 6; g.tocado = ahoraMI; }
          else if (g.id === "leche_desnatada") {
            delete g.minimo; delete g.lote;
            if (g.pedir === "minimo") delete g.pedir;
            g.tocado = ahoraMI;
          }
        });
        e.arreglos["2026-11-11-minimos"] = true;
        escribirEstado(e);
      }

      if (!e.arreglos["2026-10-08-orden-pan-leche-queso"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        var delanteOC = { "Mercadona|despensa": ["leche_proteinas", "pan_ortiz_bajosal"],
                          "Mercadona|nevera": ["queso_batido_0"] };
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        Object.keys(delanteOC).forEach(function (clave) {
          var primeros = delanteOC[clave];
          var resto = (e.ordenCompra[clave] || []).filter(function (x) { return primeros.indexOf(x) < 0; });
          e.ordenCompra[clave] = primeros.concat(resto);
          e.ordenSello.compra[clave] = new Date().toISOString();
        });
        e.arreglos["2026-10-08-orden-pan-leche-queso"] = true;
        escribirEstado(e);
      }

      /* EL CONTRAMUSLO EN SU SITIO (9-oct-2026). Carlos: «En nevera - estante
         superior, al lado de pechuga de pollo. En lista de la compra la primera
         de Nevera». Lo demás no se mueve. Sellado, para que gane al sincronizar. */
      if (!e.arreglos["2026-10-09-orden-contramuslo"]) {
        if (!e.ordenCompra) e.ordenCompra = {};
        if (!e.ordenCasa) e.ordenCasa = {};
        if (!e.ordenSello) e.ordenSello = {};
        if (!e.ordenSello.compra) e.ordenSello.compra = {};
        if (!e.ordenSello.casa) e.ordenSello.casa = {};
        var restoCM = (e.ordenCompra["Mercadona|nevera"] || []).filter(function (x) { return x !== "pollo_contramuslo"; });
        e.ordenCompra["Mercadona|nevera"] = ["pollo_contramuslo"].concat(restoCM);
        e.ordenSello.compra["Mercadona|nevera"] = new Date().toISOString();
        var casaCM = (e.ordenCasa["est_arriba"] || []).filter(function (x) { return x !== "pollo_contramuslo"; });
        var posCM = casaCM.indexOf("pollo_pechuga");
        if (posCM >= 0) casaCM.splice(posCM + 1, 0, "pollo_contramuslo"); else casaCM.push("pollo_contramuslo");
        e.ordenCasa["est_arriba"] = casaCM;
        e.ordenSello.casa["est_arriba"] = new Date().toISOString();
        e.arreglos["2026-10-09-orden-contramuslo"] = true;
        escribirEstado(e);
      }

      /* LA PASTA ES LA HACENDADO DE 1 KG (13-oct-2026). Carlos: «la pasta es la de
         1 kg de hacendado». Su ficha `pasta` decía Gallo Maccheroni 450 g desde el
         5-oct, con su hora, así que el catálogo no la podía corregir y el ticket del
         13-oct (Macarrón Hacendado 1 kg) entraba como 450 g. Se pone la del
         catálogo con la hora de ahora: gana al sincronizar y la app la vuelve a
         subir a lo tuyo. Y el lacón, si quedó en Pendiente, se quita: la receta
         de lacón a la gallega pasa al jamón cocido Noel en lonchas gruesas. */
      if (!e.arreglos["2026-10-13-pasta-hacendado"]) {
        var catPasta = (global.DATOS_INGREDIENTES || []).filter(function (x) { return x.id === "pasta"; })[0];
        if (catPasta && Array.isArray(e.ingredientes)) {
          var nuevaP = JSON.parse(JSON.stringify(catPasta));
          nuevaP.tocado = new Date().toISOString();
          var hayP = false;
          e.ingredientes = e.ingredientes.map(function (x) { if (x && x.id === "pasta") { hayP = true; return nuevaP; } return x; });
          if (!hayP) e.ingredientes.push(nuevaP);
        }
        if (e.recados && e.recados.lacon_lonchas) delete e.recados.lacon_lonchas;
        e.arreglos["2026-10-13-pasta-hacendado"] = true;
        escribirEstado(e);
      }

      /* LOS DOS CAFÉS Y EL PAN INTEGRAL, TAMBIÉN EN LOS DÍAS QUE LLEGAN DE FUERA
         (8-oct-2026). Los dos arreglos de arriba corren una sola vez y sobre lo
         que el aparato tiene EN ESE MOMENTO. Si el aparato arrancaba con el plan
         viejo sin esos días, el arreglo no cambiaba nada, se daba por hecho, y
         luego la sincronización traía los días 9, 10 y 11 con el café de siempre
         y el medio panecillo. Pasó así en el estado de Carlos a las 21:09.
         Por eso esto NO lleva marca: se repite en cada arranque y después de
         cada sincronización (reemplazar llama a reparar). Sólo toca días que
         nadie ha tocado desde que salió el cambio —sello anterior al CORTE—, y
         al cambiarlos los sella, así que un día que él cambie a mano después
         se respeta y no se vuelve a tocar nunca. */
      (function () {
        var CORTE = "2026-10-08T19:00:00Z";
        var hoyDV = Util.hoyISO(), ahoraDV = new Date().toISOString(), tocado = false;
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f < hoyDV) return;
          if (f >= "2026-11-02") return;  /* desde esta fecha manda el cambio del 30-oct-2026, más abajo */
          var d = e.plan[f];
          if (!d) return;
          var s1 = (e.selloDia || {})[f] || "", s2 = (e.corregido || {})[f] || "";
          if ((s1 > s2 ? s1 : s2) >= CORTE) return;
          var com = (e.comido || {})[f] || {}, cambia = false;
          if (Array.isArray(d.desayuno) && (com.desayuno || []).indexOf("des_leche_cafe") < 0) {
            var i = d.desayuno.indexOf("des_leche_cafe");
            if (i >= 0) {
              d.desayuno.splice(i, 1, "des_cafe_leche_susana");
              if (d.desayuno.indexOf("des_leche_cafe_proteinas") < 0) d.desayuno.splice(i + 1, 0, "des_leche_cafe_proteinas");
              cambia = true;
            }
          }
          if (f > hoyDV) {
            ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (t) {
              if (!Array.isArray(d[t]) || (com[t] || []).indexOf("pan_tostado_mesa") >= 0) return;
              d[t] = d[t].map(function (id) {
                if (id !== "pan_tostado_mesa") return id;
                cambia = true; return "pan_integral_mesa";
              });
            });
            [d.quitados, d.guardadoFuera].forEach(function (o) {
              if (o) Object.keys(o).forEach(function (t) {
                if (!Array.isArray(o[t])) return;
                o[t] = o[t].map(function (id) {
                  if (id !== "pan_tostado_mesa") return id;
                  cambia = true; return "pan_integral_mesa";
                });
              });
            });
          }
          if (cambia) { if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraDV; tocado = true; }
        });
        if (tocado) { escribirEstado(e); }
      })();

      /* EL CAFÉ, DÍA A DÍA (30-oct-2026, versión corregida). Son DOS cafés
         normales desde el 2-nov-2026, no uno compartido: «Café con leche
         (Susana)» se queda donde estaba, y «Café con leche proteína (tuyo)»
         se cambia por «Café con leche (tuyo)». Si alguna sincronización
         anterior llegó a poner «Leche con café» sola, se quita aquí. Sólo
         toca lo que nadie ha marcado como comido, y lo sella al cambiarlo, así
         que un ajuste suyo a mano después no se vuelve a tocar. Se repite en
         cada arranque y sincronización. */
      (function () {
        var DESDE_CAFE = "2026-11-02";
        var hoyCN = Util.hoyISO(), ahoraCN = new Date().toISOString(), tocadoCN = false;
        Object.keys(e.plan || {}).forEach(function (f) {
          if (f < DESDE_CAFE) return;
          var d = e.plan[f];
          if (!d || !Array.isArray(d.desayuno)) return;
          var comDes = ((e.comido || {})[f] || {}).desayuno || [];
          var cambiaCN = false;
          if (comDes.indexOf("des_leche_cafe") < 0) {
            var iShared = d.desayuno.indexOf("des_leche_cafe");
            if (iShared >= 0) { d.desayuno.splice(iShared, 1); cambiaCN = true; }
          }
          if (comDes.indexOf("des_leche_cafe_proteinas") < 0) {
            var iP = d.desayuno.indexOf("des_leche_cafe_proteinas");
            if (iP >= 0) { d.desayuno.splice(iP, 1, "des_cafe_leche_carlos"); cambiaCN = true; }
          }
          if (cambiaCN) { if (!e.selloDia) e.selloDia = {}; e.selloDia[f] = ahoraCN; tocadoCN = true; }
        });
        if (tocadoCN) { escribirEstado(e); }
      })();

      /* LAS MARCAS CON NOMBRE DE PESTAÑA, FUERA (8-oct-2026). Desde el 6-oct cada
         cambio de pestaña guardaba en `recetaVista` una marca vacía con el nombre
         de la pestaña («recetas», «menu», «entreno»…). Se quitan las que no son
         de ninguna receta y no tienen estado. No se mira cuándo: nunca hubo
         ninguna buena con esa forma. Se repite en cada arranque porque otro
         aparato todavía sin actualizar puede volver a traerlas al sincronizar. */
      if (e.recetaVista) {
        var idsRec = {};
        (e.recetas || []).forEach(function (r) { if (r && r.id) idsRec[r.id] = true; });
        var basura = Object.keys(e.recetaVista).filter(function (id) {
          var m = e.recetaVista[id];
          return !idsRec[id] && (!m || !m.v);
        });
        if (basura.length) {
          basura.forEach(function (id) { delete e.recetaVista[id]; });
          escribirEstado(e);
        }
      }

      /* ---------- RECETAS QUE APUNTAN A FANTASMAS ----------
         Una línea de receta que señala una ficha OCULTA o que ya no existe deja
         esa receta rota para siempre y en silencio: nunca se puede completar,
         la lista de la compra pide algo que no está en ningún estante, y en el
         selector sale «te falta» algo que sí tienes con otro nombre.

         Encontrado el 25-sep-2026 persiguiendo dos quejas suyas: «me ofrece
         perritos pero creo que no tengo salchichas» y «macarrones con chorizo…
         solo falta el queso para gratinar». Ninguna de las dos era lo que
         parecía. Medido: 4 líneas rotas en 2 recetas, las dos de las importadas
         por IA y las dos marcadas como suyas —`editado`—, así que el catálogo
         no las podía corregir nunca por mucho que yo les subiera el `rev`.

         Dos reparaciones, las dos automáticas y las dos conservadoras:
           1. El duplicado numerado. `chorizo_sarta_en_tacos_2` está oculta y
              `chorizo_sarta_en_tacos` existe y se ve: es la misma cosa.
           2. La versión del catálogo. Si la receta existe en la semilla con el
              MISMO número de ingredientes y en esa posición hay una ficha que
              sí se ve, se coge esa. Es como pasó con el pan, el kétchup y la
              mahonesa de los perritos: la semilla ya tenía los nombres buenos.
         Lo que no se pueda resolver así se queda como está y sale en el aviso
         del catálogo: mejor una receta rota a la vista que una arreglada a
         ojo. */
      var _semRec = (SEMILLA_BASE && SEMILLA_BASE.recObj) || {};
      var arregladas = [];
      (e.recetas || []).forEach(function (r) {
        if (!r || !r.ing || !r.ing.length) return;
        var sem = _semRec[r.id];
        var cambios = [];
        r.ing.forEach(function (l, idx) {
          var g = null;
          for (var q = 0; q < e.ingredientes.length; q++)
            if (e.ingredientes[q].id === l.i) { g = e.ingredientes[q]; break; }
          if (g && !g.oculta) return;                 // la línea está bien
          function viva(id) {
            for (var q2 = 0; q2 < e.ingredientes.length; q2++)
              if (e.ingredientes[q2].id === id && !e.ingredientes[q2].oculta) return true;
            return false;
          }
          var base = String(l.i).replace(/_\d+$/, "");
          if (base !== l.i && viva(base)) { cambios.push(l.i + " -> " + base); l.i = base; return; }
          if (sem && sem.ing && sem.ing.length === r.ing.length) {
            var sid = sem.ing[idx] && sem.ing[idx].i;
            if (sid && sid !== l.i && viva(sid)) { cambios.push(l.i + " -> " + sid); l.i = sid; }
          }
        });
        if (cambios.length) arregladas.push(r.n + ": " + cambios.join(", "));
      });
      if (arregladas.length) {
        escribirEstado(e);
        if (global.console) console.log("Recetas reparadas (" + arregladas.length + "): " +
          arregladas.join(" | "));
      }

      /* Los topes de sal viejos (2,0 y 1,5) venían de confundir miligramos de sodio
         con gramos de sal, y apretaban 2,5 veces más de lo que Carlos quería. Se
         suben a los que él fijó. Solo si siguen en los valores de fábrica: si los
         ha cambiado a mano, mandan los suyos. */
      /* Ajustes nuevos de v17. Solo se rellenan si NO existen: si él los ha tocado,
         mandan los suyos. */
      var añadidos = [];
      if (typeof e.config.devolucionEjercicio !== "number") {
        e.config.devolucionEjercicio = 0.70;
        añadidos.push("devolución del ejercicio al 70%");
      }
      if (!e.config.entrenoEstandar) {
        e.config.entrenoEstandar = [
          { a: "bici_moderada",  min: 90 },
          { a: "musculacion",    min: 30 },
          { a: "caminar_ligero", min: 60 }
        ];
        añadidos.push("entreno estándar");
      }
      if (!e.comprado) { e.comprado = {}; añadidos.push("registro de lo comprado"); }
      if (!e.config.tomasEspeciales) {
        e.config.tomasEspeciales = {
          almuerzo: { comensales: 1, soloSiEntreno: true },
          merienda: { comensales: 1, soloSiEntreno: true }
        };
        añadidos.push("almuerzo y merienda: solo para él y solo si entrena");
      }
      /* EL ESTANTE «CARNE» SE RETIRÓ el 1-oct-2026 y lo que siguiera allí se
         pasa a «Estante arriba», que es donde están en su nevera. Sin esto, una
         ficha con el estante viejo se quedaría sin sitio y caería a Pendiente:
         funcionaría, pero le haría recolocar a mano algo que ya estaba bien. */
      if (!e.config.carneRetirada) {
        var _movidas = 0;
        (e.ingredientes || []).forEach(function (g) {
          if (g && g.sitio === "carne") { g.sitio = "est_arriba"; _movidas++; }
        });
        if (e.ordenCasa && e.ordenCasa.carne) delete e.ordenCasa.carne;
        if (e.ordenSello && e.ordenSello.casa && e.ordenSello.casa.carne) delete e.ordenSello.casa.carne;
        if (e.stockSitios && e.stockSitios.carne) delete e.stockSitios.carne;
        e.config.carneRetirada = 1;
        if (_movidas) añadidos.push(_movidas + " de Carne a Estante arriba");
      }

      if (!e.config.fijos) {
        e.config.fijos = [
          { r: "postre_yogur_avena", tomas: ["comida", "cena"] },
          { r: "pan_tostado_mesa",   tomas: ["comida", "cena"] },
          { r: "pan_ortiz_mesa",     tomas: ["comida", "cena"] }
        ];
        añadidos.push("fijos de comida y cena");
      }
      /* EL PAN DE SUSANA ENTRA UNA SOLA VEZ (30-sep-2026). Quien ya tenía sus
         fijos guardados no los recibe por la línea de arriba, que solo actúa
         cuando no hay ninguno. Se añade aquí, y se deja la marca para no volver
         a ponerlo nunca más: si él lo quita, se queda quitado. */
      if (!e.config.panDeElla) {
        var _yaEsta = false;
        (e.config.fijos || []).forEach(function (f) { if (f.r === "pan_ortiz_mesa") _yaEsta = true; });
        if (!_yaEsta) {
          e.config.fijos.push({ r: "pan_ortiz_mesa", tomas: ["comida", "cena"] });
          añadidos.push("el pan tostado de Susana en comida y cena");
        }
        e.config.panDeElla = 1;
      }
      if (!e.config.repartoTomas) {
        e.config.repartoTomas = { desayuno: 0.22, almuerzo: 0.10, comida: 0.33, merienda: 0.10, cena: 0.25 };
        añadidos.push("reparto de calorías por toma");
      }
      if (!e.config.fueraEstimado) {
        e.config.fueraEstimado = {
          desayuno: { k: 320, sal: 1.2, p: 10, g: 12, h: 42 },
          almuerzo: { k: 200, sal: 0.7, p: 5,  g: 9,  h: 24 },
          comida:   { k: 1200, sal: 3.5, p: 53, g: 51, h: 127 },
          merienda: { k: 260, sal: 0.8, p: 7,  g: 11, h: 32 },
          cena:     { k: 1200, sal: 3.0, p: 57, g: 51, h: 123 }
        };
        añadidos.push("estimación de lo que se come fuera");
      }
      if (!e.perfil) e.perfil = {};
      if (!e.perfil.ritmo) { e.perfil.ritmo = 0.5; añadidos.push("ritmo de 0,5 kg por semana"); }

      /* «Come fuera» era un TIPO de día y bloqueaba la comida entera. Ahora es una marca
         por toma, porque lo que pasa de verdad es comer fuera una comida, o una cena, o
         una merienda, no el día completo. Los días que ya estuvieran marcados así pasan
         a día normal con la comida marcada fuera, que es lo que querían decir. */
      Object.keys(e.plan || {}).forEach(function (f) {
        var d = e.plan[f];
        if (d && d.tipo === "fuera") {
          d.tipo = "casa";
          if (!d.fuera) d.fuera = ["comida"];
          añadidos.push("día " + f + " pasado a «comida fuera»");
        }
      });
      if (añadidos.length) {
        escribirEstado(e);
        if (global.console) console.log("Ajustes nuevos: " + añadidos.join(", "));
      }

      if (e.config.limiteSal === 2.0 && e.config.avisoSal === 1.5) {
        e.config.limiteSal = 4.0;
        e.config.avisoSal = 2.0;
        escribirEstado(e);
        if (global.console) console.log("Topes de sal actualizados a 4,0 / 2,0 g.");
      }

      /* TOPE DE SAL A 4,75 g  ·  29-sep-2026. Carlos: «subimos la sal a 4,75g».
         Su 4 estaba grabado en el estado, así que cambiar el valor por omisión
         no le llegaba: se sube una vez y se marca. Si lo cambia a mano, se respeta. */
      if (!e.config.v_sal475) {
        if (e.config.limiteSal === 4 || e.config.limiteSal === 4.0) e.config.limiteSal = 4.75;
        e.config.v_sal475 = 1;
        escribirEstado(e);
      }

      /* CORRECCIÓN DE UNA SOLA VEZ. Durante unos minutos del 21-sep-2026 se
         publicó la previsión del plan al 50%, y la app guarda en su estado los
         valores por omisión en cuanto arranca: quien abriera la app en ese rato
         se quedó con el 0,5 grabado, y cambiar el valor por omisión ya no le
         llega. Se sube a 1 una sola vez y se deja una marca para no volver a
         tocarlo nunca más — si algún día lo baja a mano, se respeta. */
      if (!e.config.v_prevision) {
        e.config.previsionEjercicio = 1;
        e.config.v_prevision = 1;
      }
      if (typeof e.config.previsionEjercicio !== "number") e.config.previsionEjercicio = 1;
      if (typeof e.config.objetivoKcal !== "number") e.config.objetivoKcal = 2000;
      if (typeof e.config.objetivoProt !== "number") e.config.objetivoProt = 90;
      /* DE 1,6 A 1,8 SIN TENER QUE VOLVER A AJUSTES (21-sep-2026). El objetivo
         guardado manda sobre la fórmula, así que cambiarla no movía el número de
         nadie. Se sube solo, y SÓLO si lo guardado es clavado a lo que salía con
         1,6: si Carlos lo había puesto a mano, no se toca. Una vez hecho queda
         la marca y no se vuelve a mirar. */
      /* LA MARCA CAMBIA DE NOMBRE, y hay que contar por qué. La primera versión
         de esta migración sólo subía el 128; al correr, dejó puesta la marca
         `v_prot18` y se dio por hecha. Cuando al día siguiente se amplió para
         cubrir también el 90 de fábrica —que era justo el caso de Carlos—, la
         marca vieja ya impedía que volviera a entrar, así que el número no se
         movía por mucho que se publicara. Una migración que se amplía necesita
         marca nueva: la vieja dice «ya pasé», no «ya hice esto». */
      if (!e.config.v_prot18b) {
        var _po = (e.perfil && (e.perfil.pesoObjetivo || e.perfil.peso)) || 0;
        /* Se sube en dos casos, y sólo en esos dos:
             · lo guardado es clavado a lo que salía con 1,6 (128 con 80 kg);
             · o sigue en el 90 de fábrica, que es el valor con el que nace la
               app antes de que haya perfil. El 21-sep-2026 se vio que el de
               Carlos seguía ahí —nunca llegó a pulsar «usar el sugerido»—, así
               que la ficha le contaba la proteína contra 90 g y salía 150 %
               cuando en realidad iba justo.
           Cualquier otro número es uno que él puso a mano, y no se toca. */
        if (_po && (e.config.objetivoProt === Math.round(_po * 1.6) ||
                    e.config.objetivoProt === 90)) {
          e.config.objetivoProt = Math.round(_po * 1.8);
        }
        e.config.v_prot18b = 1;
      }
      if (typeof e.config.margenKcal !== "number") e.config.margenKcal = 10;
      if (typeof e.config.pctGrasa !== "number") e.config.pctGrasa = 30;
      /* El aviso de sal guardado también manda sobre la semilla, así que sube
         solo si está en el 2,0 de antes y nadie lo ha tocado. */
      if (!e.config.v_sal35) {
        if (e.config.avisoSal === 2 || e.config.avisoSal === 2.0) e.config.avisoSal = 3.5;
        e.config.v_sal35 = 1;
      }
      if (!e.despensa) e.despensa = {};
      if (!e.stock) e.stock = {};
      if (!e.hogar) e.hogar = {};
      if (!e.quiero) e.quiero = {};
      if (!e.hogarLista) e.hogarLista = JSON.parse(JSON.stringify(global.DATOS_HOGAR || []));
      if (!e.stockSitios) e.stockSitios = {};
      /* LO QUE HABÍA MARCADO CON EL SÍ/NO VIEJO no se tira: pasa a stock como
         «esto lo tienes, pero no sé cuánto». Cuenta como cero —más vale que la
         lista lo pida de más a que te quedes sin ello— y sale el primero en la
         revisión, para que la primera cuenta empiece por ahí. */
      Object.keys(e.despensa || {}).forEach(function (id) {
        if (e.stock[id]) return;
        e.stock[id] = { c: 0, f: null, pte: true };
      });
      if (!e.real) e.real = {};
      if (!e.fotos) e.fotos = {};
      if (!e.corregido) e.corregido = {};
      if (!e.compraMarcada) e.compraMarcada = {};
      if (!e.sugerido) e.sugerido = {};
      if (!e.recados) e.recados = {};
      if (!e.favoritos) e.favoritos = [];
      if (!e.valoraciones) e.valoraciones = {};
      if (!e.sync) e.sync = { sha: null, ultima: null };
      /* LOS PLATOS DEL RÉGIMEN, EN PIEZAS  ·  27-dic-2026
         Carlos, viendo la semana en el planificador: «sale solomillo de cerdo en
         freidora con gajos de patata y cherry... cuando lo que debería salir es
         solomillo de cerdo en freidora y guarnición 1 gajos de patata y cherry».
         Tenía razón: el lote del 15-dic escribió esos platos PLANOS —una ficha de
         bloque con nombre largo— y así no se puede cambiar una guarnición sin
         reescribir el plato entero.
         Aquí se convierten en platos montados de verdad. Los factores no son
         inventados: las fichas planas se hicieron escalando estas mismas piezas,
         así que salen de dividir las cantidades de la plana entre las de la pieza.
         Comprobado uno a uno: ocho de los diez quedan a 0-3 kcal de la ficha plana
         y los otros dos a 4 y 0. Se hace UNA vez; si falta alguna pieza no se
         marca y se vuelve a intentar al siguiente arranque. */
      /* DESHECHO el 27-dic-2026 por la tarde. Carlos: «no me entiendes... quiero
         que me presente lacón, otra fila con cachelos y otra fila con la segunda
         guarnición si es necesario... así si no tengo patatas puedo poner setas
         como guarnición y descontarlo».
         Lo que hice fue un plato montado, que en el planificador sigue siendo UNA
         línea con nombre largo — justo lo contrario de lo que pide. Y además los
         platos montados son `oculta`, y el planificador filtra las ocultas al
         copiar una semana (`vivaFicha`), así que le vació huecos del plan y le
         dijo «5 fichas ya no existen». Se revierte entero. */
      if (!e.config.v_regimen_desmontado) {
        var TOMASD = ["desayuno", "almuerzo", "comida", "merienda", "cena"];
        var vueltos = [];
        (e.recetas || []).forEach(function (D) {
          if (!D.montadoYa) return;
          var nid = D.montadoYa, viejo = D.id;
          var volver = function (lista) {
            if (!Array.isArray(lista)) return lista;
            return lista.map(function (x) {
              if (x === nid) return viejo;
              if (x && typeof x === "object" && x.id === nid) { x.id = viejo; }
              return x;
            });
          };
          Object.keys(e.plan || {}).forEach(function (f) {
            var dia = e.plan[f];
            if (!dia || typeof dia !== "object") return;
            TOMASD.forEach(function (tm) { if (Array.isArray(dia[tm])) dia[tm] = volver(dia[tm]); });
          });
          (e.plantillas || []).forEach(function (pl) {
            (pl.dias || []).forEach(function (d) {
              TOMASD.forEach(function (tm) { if (Array.isArray(d[tm])) d[tm] = volver(d[tm]); });
            });
          });
          delete D.oculta;
          delete D.montadoYa;
          if (D.nota) D.nota = D.nota.replace(/ ?RETIRADA el 27-dic-2026:[^]*$/, "");
          vueltos.push(viejo);
        });
        e.config.v_regimen_desmontado = 1;
        if (vueltos.length) {
          escribirEstado(e);
          if (global.console) console.log("Deshecha la conversión; vuelven las fichas: " + vueltos.join(", "));
        } else { escribirEstado(e); }
      }

      /* CADA PLATO, EN SUS FILAS  ·  27-dic-2026, por la noche
         Carlos: «la receta son dos platos separados que has metido juntos en un
         solo campo». Esa ficha se cambia en el plan y en las plantillas por SUS
         FICHAS del catálogo, una por fila: así, si un día no hay cherry, se quita
         la fila de los gajos y se pone tomate asado, y la despensa descuenta lo
         que toca.
         Las calorías no se escalan: las piezas van a ración normal y él ajusta al
         comer —«si veo que el menú tiene poco añado más guarnición y digo que he
         comido 1,2 raciones o x gramos»—, que para eso está «¿cuánto comiste?».
         Las fichas de bloque NO se ocultan: ocultarlas fue el error de la tarde,
         porque el planificador descarta las ocultas y le vació huecos. */
      /* EL EJERCICIO ENTERO, Y EL TOPE EN LA MERIENDA  ·  27-dic-2026
         Carlos: «suma todas las calorías de ejercicio, lo que se exceda se
         recupera en las meriendas y almuerzos pero con un límite, no pasar de
         300 kcal por almuerzo o merienda... pero si un ejercicio hace 600 kcal
         hay que sumarlas a la necesidad calórica de ese día».
         Y sobre los paseos: «mete el ejercicio, si se anda se gastan calorías».
         Por qué se puede contar entero: el solapamiento con el metabolismo de
         esas horas YA está descontado dos veces antes de llegar aquí —las
         actividades del reloj entran por `kcal_netas`, y a las estimadas se les
         resta 1 MET en `kcalDeEntrada`—. El factor por familia del 15-dic venía
         en realidad de que la báscula no se movía, que es otra cosa y tiene su
         propio mando: `perfil.ajusteKcal` en la revisión de las 4 semanas.
         El freno pasa a estar donde él lo ha puesto: la merienda no puede pasar
         de 300 kcal (3 bloques de 100), así que un día de monte de 1.300 kcal
         devuelve 300 y el resto se queda como déficit de ese día.
         Si algún día los cambia a mano, se respetan: esto se hace una vez. */
      if (!e.config.v_ejercicio_entero) {
        e.config.devolucionFamilia = { bici: 1, sender: 1, caminar: 1, fuerza: 1, movilidad: 1, otra: 1 };
        if (e.config.meriendaEscalera) e.config.meriendaEscalera.maxBloques = 3;
        e.config.v_ejercicio_entero = 1;
        escribirEstado(e);
        if (global.console) console.log("Ejercicio al 100 % y merienda con tope de 300 kcal.");
      }

      if (!e.config.v_regimen_piezas) {
        var TOMASP = ["desayuno", "almuerzo", "comida", "merienda", "cena"];
        var PIEZAS = {
          menu_solomillo_gajos: ["base_solomillo_freidora", "guar_patata_cherry"],
          menu_entrecot_panaderas: ["entrecot_plancha", "guar_patatas_panaderas_freidora"],
          menu_lomo_tomates: ["base_lomo_plancha", "tomates_airfryer"],
          menu_pechuga_pina: ["base_pechuga_plancha", "guar_pina_dorada"],
          menu_salmon_tomates: ["salmon_freidora", "tomates_airfryer"],
          menu_bacalao_setas_panaderas: ["bacalao_lekue_setas_solo", "guar_patatas_panaderas_freidora", "tost_r_cebolla_caram"],
          menu_albondigas_panaderas: ["albondigas_tomate", "guar_patatas_panaderas_freidora"],
          menu_risotto_queso_batido: ["risotto_pera_gorgonzola_boletus", "tost_a_batido"],
          menu_lubina_cachelos: ["lubina_horno_verduras", "guar_cachelos_vapor"],
          menu_lacon_cachelos: ["lacon_lonchas_pimenton", "guar_cachelos_vapor"],
          menu_dorada_gajos: ["base_dorada_freidora", "guar_patata_cherry", "base_gambon_ajillo"]
        };
        var selfP = this, falta = false, tocados = 0;
        Object.keys(PIEZAS).forEach(function (k) {
          PIEZAS[k].forEach(function (pid) { if (!selfP.receta(pid)) falta = true; });
        });
        if (!falta) {
          var abrir = function (lista) {
            if (!Array.isArray(lista)) return lista;
            var out = [], cambio = false;
            lista.forEach(function (x) {
              var id = (typeof x === "string") ? x : (x && x.id);
              var ps = PIEZAS[id];
              if (!ps) { out.push(x); return; }
              cambio = true;
              ps.forEach(function (pid) { if (out.indexOf(pid) < 0) out.push(pid); });
            });
            if (cambio) tocados++;
            return out;
          };
          Object.keys(e.plan || {}).forEach(function (f) {
            var dia = e.plan[f];
            if (!dia || typeof dia !== "object") return;
            TOMASP.forEach(function (tm) { if (Array.isArray(dia[tm])) dia[tm] = abrir(dia[tm]); });
          });
          (e.plantillas || []).forEach(function (pl) {
            (pl.dias || []).forEach(function (d) {
              TOMASP.forEach(function (tm) { if (Array.isArray(d[tm])) d[tm] = abrir(d[tm]); });
            });
          });
          e.config.v_regimen_piezas = 1;
          escribirEstado(e);
          if (global.console) console.log("Platos del régimen abiertos en filas: " + tocados + " tomas.");
        }
      }

      if (false && !e.config.v_regimen_montado) {
        var selfR = this;
        var TOMAS = ["desayuno", "almuerzo", "comida", "merienda", "cena"];
        var TABLA = [
          { plano: "menu_solomillo_gajos", p: "base_solomillo_freidora", g: "guar_patata_cherry", x: { p: 1.25, g: 1.6 } },
          { plano: "menu_entrecot_panaderas", p: "entrecot_plancha", g: "guar_patatas_panaderas_freidora" },
          { plano: "menu_lomo_tomates", p: "base_lomo_plancha", g: "tomates_airfryer", x: { p: 1.32 } },
          { plano: "menu_pechuga_pina", p: "base_pechuga_plancha", g: "guar_pina_dorada" },
          { plano: "menu_salmon_tomates", p: "salmon_freidora", g: "tomates_airfryer" },
          { plano: "menu_bacalao_setas_panaderas", p: "bacalao_lekue_setas_solo", g: "guar_patatas_panaderas_freidora",
            g2: "tost_r_cebolla_caram", x: { p: 1.2, g2: 2.67 } },
          { plano: "menu_albondigas_panaderas", p: "albondigas_tomate", g: "guar_patatas_panaderas_freidora", x: { p: 0.83 } },
          { plano: "menu_risotto_queso_batido", p: "risotto_pera_gorgonzola_boletus", g: "tost_a_batido", x: { p: 1.14, g: 6.67 } },
          { plano: "menu_lubina_cachelos", p: "lubina_horno_verduras", g: "guar_cachelos_vapor" },
          { plano: "menu_dorada_gajos", p: "base_dorada_freidora", g: "guar_patata_cherry",
            g2: "base_gambon_ajillo", x: { g: 1.9, g2: 0.32 } }
        ];
        var montados = [], faltaAlgo = false;
        TABLA.forEach(function (t) {
          var D = selfR.receta(t.plano);
          if (!D || D.montadoYa) return;
          if (!selfR.receta(t.p) || !selfR.receta(t.g) || (t.g2 && !selfR.receta(t.g2))) { faltaAlgo = true; return; }
          var nid = selfR.idConjunto(t.p, t.g, t.g2 || null, null, t.x || null);
          var r = null, k;
          for (k = 0; k < e.recetas.length; k++) if (e.recetas[k].id === nid) r = e.recetas[k];
          if (!r) {
            var cj = { p: t.p, g: t.g };
            if (t.g2) cj.g2 = t.g2;
            if (t.x) cj.x = t.x;
            r = { id: nid, conj: cj, oculta: true, editado: true,
                  n: "", tipo: [], grupo: "", raciones: 1, min: 0, tools: [], ing: [], pasos: [] };
            e.recetas.push(r);
          }
          selfR.armarConjunto(r, true);
          if (!r.n) { faltaAlgo = true; return; }
          /* el plato montado hereda de la ficha plana en qué tomas encaja */
          if ((D.tipo || []).length) r.tipo = D.tipo.slice();
          var cambiar = function (lista) {
            if (!Array.isArray(lista)) return lista;
            return lista.map(function (x) {
              if (x === t.plano) return nid;
              if (x && typeof x === "object" && x.id === t.plano) { x.id = nid; }
              return x;
            });
          };
          Object.keys(e.plan || {}).forEach(function (f) {
            var dia = e.plan[f];
            if (!dia || typeof dia !== "object") return;
            TOMAS.forEach(function (tm) { if (Array.isArray(dia[tm])) dia[tm] = cambiar(dia[tm]); });
          });
          (e.plantillas || []).forEach(function (pl) {
            (pl.dias || []).forEach(function (d) {
              TOMAS.forEach(function (tm) { if (Array.isArray(d[tm])) d[tm] = cambiar(d[tm]); });
            });
          });
          /* La ficha plana no se borra —puede estar en días ya congelados— pero
             sale del recetario para que no la elijas por error. */
          D.oculta = true;
          D.montadoYa = nid;
          D.nota = (D.nota ? D.nota + " " : "") +
                   "RETIRADA el 27-dic-2026: este plato ahora se monta con sus piezas (" +
                   t.p + " + " + t.g + (t.g2 ? " + " + t.g2 : "") + "), para poder cambiar una guarnición sin tocar el resto.";
          montados.push(t.plano);
        });
        if (montados.length) {
          escribirEstado(e);
          if (global.console) console.log("Platos del régimen convertidos en montados: " + montados.join(", "));
        }
        if (!faltaAlgo) { e.config.v_regimen_montado = 1; escribirEstado(e); }
      }

      /* EL CIERRE DEL DÍA: todo día ya pasado se congela aquí. Ver «la foto de
         lo comido» más abajo. Se hace al final, cuando el recetario ya está
         completo, y no guarda: de eso se encarga quien haya llamado. */
      this._fotosNuevas = this.congelarPasado();
    },

    /* ---------- persistencia ---------- */
    _sello: 0,
    _compCache: null,
    _compSello: -1,

    /* ─── SELLAR SOLOS LOS DÍAS QUE CAMBIAN (23-sep-2026) ───────────────────
       El sello por día lo ponían sólo `marcarComido` y `tocarDia`. Todo lo demás
       —poner un plato, quitarlo, el contador ×N, comer fuera, los caprichos, los
       comensales— cambiaba un día SIN dejar rastro, y al unir dos aparatos ese
       día lo decidía el reloj global de todo el estado: un aparato que no sabía
       nada podía pisarlo por guardar un segundo después.
       Instrumentar los dieciséis sitios que tocan un día era garantía de
       olvidarse de uno. Se hace en el único sitio por el que pasan todos:
       al guardar se compara con la foto anterior y se sella lo que haya
       cambiado. Es una comparación de textos sobre nueve días: no se nota. */
    _fotoDias: null,

    /* A4 · 10-oct-2026 — EL RETRATO MIRA TODO LO QUE VIVE POR DÍA.
       Antes sólo miraba plan y comido: un día en el que sólo se apuntaba una
       actividad, una foto, lo comido de verdad, lo comprado o lo gastado de la
       despensa NO recibía sello, y en la fusión ganaba el reloj global. */
    _retratarDias: function () {
      var f = {}, e = this.estado;
      [["p", "plan"], ["c", "comido"], ["a", "actividad"], ["f", "fotos"],
       ["r", "real"], ["b", "comprado"], ["g", "gastado"]].forEach(function (par) {
        var o = e[par[1]] || {};
        Object.keys(o).forEach(function (d) { f[par[0] + d] = JSON.stringify(o[d]); });
      });
      return f;
    },

    /* A4 · Las actividades de un día no llevan id. Para poder juntar las de dos
       aparatos sin perder ninguna ni resucitar las borradas, cada una se
       identifica por su contenido más el número de vez que aparece ese mismo
       contenido en el día. Lo que entra deja su hora en `actividadAlta`; lo que
       sale, en `actividadQuitada`. Cambiar los minutos es quitar una y poner otra. */
    _firmasActividad: function (lista) {
      var vistas = {};
      return (lista || []).map(function (x) {
        var c = JSON.stringify(x, Object.keys(x || {}).sort());
        vistas[c] = (vistas[c] || 0) + 1;
        return c + "#" + vistas[c];
      });
    },

    _sellarActividad: function (antes, iso) {
      var e = this.estado, self = this;
      var dias = {};
      Object.keys(antes).forEach(function (d) { dias[d] = 1; });
      Object.keys(e.actividad || {}).forEach(function (d) { dias[d] = 1; });
      Object.keys(dias).forEach(function (d) {
        var A0 = {}, A1 = {};
        self._firmasActividad(antes[d]).forEach(function (s) { A0[s] = 1; });
        self._firmasActividad((e.actividad || {})[d]).forEach(function (s) { A1[s] = 1; });
        Object.keys(A1).forEach(function (s) {
          if (A0[s]) return;
          if (!e.actividadAlta) e.actividadAlta = {};
          (e.actividadAlta[d] = e.actividadAlta[d] || {})[s] = iso;
        });
        Object.keys(A0).forEach(function (s) {
          if (A1[s]) return;
          if (!e.actividadQuitada) e.actividadQuitada = {};
          (e.actividadQuitada[d] = e.actividadQuitada[d] || {})[s] = iso;
        });
      });
    },

    _sellarLoCambiado: function () {
      var ahora = this._retratarDias();
      if (!this._fotoDias) { this._fotoDias = ahora; this._fotoActividad = JSON.parse(JSON.stringify(this.estado.actividad || {})); return; }
      var antes = this._fotoDias, tocados = {}, k;
      for (k in ahora) if (ahora[k] !== antes[k]) tocados[k.slice(1)] = 1;
      for (k in antes) if (!(k in ahora)) tocados[k.slice(1)] = 1;
      var dias = Object.keys(tocados);
      var iso = new Date().toISOString();
      if (dias.length) {
        if (!this.estado.selloDia) this.estado.selloDia = {};
        var s = this.estado.selloDia;
        dias.forEach(function (d) { s[d] = iso; });
      }
      this._sellarActividad(this._fotoActividad || {}, iso);
      this._sellarStockPorFicha(iso);
      this._sellarConfigPorClave(iso);
      this._fotoDias = ahora;
      this._fotoActividad = JSON.parse(JSON.stringify(this.estado.actividad || {}));
    },

    /* M12 · 10-oct-2026 — LA DESPENSA, FICHA A FICHA.
       La despensa viajaba como una foto entera: si se contaba la nevera en el
       móvil y el congelador en el ordenador a la vez, el segundo en guardar se
       llevaba por delante todo lo del primero. Ahora cada ficha que cambia (o se
       borra) deja su hora en `stockHora`, y al juntar gana, ficha a ficha, el
       que la tocó más tarde. Lo que nadie tocó desde esta versión sigue con la
       foto de siempre. */
    _retratarStock: function () {
      var f = {}, st = this.estado.stock || {};
      Object.keys(st).forEach(function (id) { f[id] = JSON.stringify(st[id]); });
      return f;
    },
    _sellarStockPorFicha: function (iso) {
      var ahora = this._retratarStock(), antes = this._fotoStock;
      this._fotoStock = ahora;
      if (!antes) return;
      var e = this.estado, id;
      for (id in ahora) if (ahora[id] !== antes[id]) { (e.stockHora = e.stockHora || {})[id] = iso; }
      for (id in antes) if (!(id in ahora)) { (e.stockHora = e.stockHora || {})[id] = iso; }
    },

    /* M13 · 9-nov-2026 — LA CONFIGURACIÓN, CLAVE A CLAVE.
       Carlos, 9-nov: «el móvil sigue pisando datos en lugar de actualizarlos».
       El objetivo de proteína pasó de 144 a 90 y vuelta varias veces en una
       mañana. La configuración no tenía sello propio: la decidía ENTERA el
       reloj global del estado, así que un aparato con los Ajustes viejos que
       guardase cualquier otra cosa después se llevaba por delante la
       configuración buena. Es el mismo agujero que ya se tapó para los días
       (23-sep), las fichas (4-oct) y las pesadas (8-oct); la configuración se
       había quedado fuera. Ahora cada clave que cambia deja su hora en
       `configHora` y al juntar gana, clave a clave, quien la tocó más tarde.
       `github` y `catalogo` se quedan fuera a propósito: son de ESTE aparato
       (su clave, su pausa) y se vuelven a poner en cada descarga. */
    _CONFIG_SIN_SELLO: { github: 1, catalogo: 1 },
    _retratarConfig: function () {
      var f = {}, c = this.estado.config || {}, fuera = this._CONFIG_SIN_SELLO;
      Object.keys(c).forEach(function (k) { if (!fuera[k]) f[k] = JSON.stringify(c[k]); });
      return f;
    },
    _sellarConfigPorClave: function (iso) {
      var ahora = this._retratarConfig(), antes = this._fotoConfig;
      this._fotoConfig = ahora;
      if (!antes) return;
      var e = this.estado, k;
      for (k in ahora) if (ahora[k] !== antes[k]) { (e.configHora = e.configHora || {})[k] = iso; }
      for (k in antes) if (!(k in ahora)) { (e.configHora = e.configHora || {})[k] = iso; }
    },

    /* LO PEDIDO A MANO TAMBIÉN ES UNA FOTO (25-sep-2026).
       Mismo agujero que se tapó con `stockSello`: `fusionar` es aditiva, así que
       una marca borrada aquí volvía del repositorio. Con lo apuntado en la
       despensa pasó y se vio; con lo pedido a mano pasaba igual y no se había
       visto todavía —al confirmar la compra se borran las faltas de hogar y los
       caprichos, y el siguiente aparato las resucitaba—. Así que hogar y quiero
       mandan enteros desde el lado que los tocó el último. */
    _sellarPedido: function () { this.estado.pedidoSello = new Date().toISOString(); },

    guardar: function (motivo) {
      if (motivo === "hogar" || motivo === "quiero" || motivo === "compra") this._sellarPedido();
      this._sellarLoCambiado();
      this._sello++;              /* invalida la cuenta de lo comprometido */
      this._cacheEntreno = null;          // ver `hayEntreno`
      this.estado.actualizado = new Date().toISOString();
      escribirEstado(this.estado);
      this.avisar(motivo || "cambio");
      if (global.Sync && global.Sync.programarGuardado) global.Sync.programarGuardado();
    },

    /* Se llama al acabar de cargar o de reemplazar: fija el punto de partida
       para que el primer `guardar` no crea que ha cambiado el mundo entero. */
    _reiniciarFotoDias: function () {
      this._fotoDias = this._retratarDias();
      this._fotoActividad = JSON.parse(JSON.stringify(this.estado.actividad || {}));
      this._fotoStock = this._retratarStock();
      this._fotoConfig = this._retratarConfig();
    },

    reemplazar: function (nuevo) {
      /* LA CLAVE Y LA PAUSA SON DE ESTE APARATO, NO DE LA COPIA (23-sep-2026).
         Restaurar una copia sustituía el estado entero, config incluida, y se
         llevaba por delante el token. Y pasa siempre que la copia venga del
         repositorio, porque allí el token va en blanco A PROPÓSITO para que no
         viaje nunca. Resultado: restaurar dejaba el aparato desconectado y
         Carlos teniendo que ir a buscar la clave a otro sitio.
         Lo de este aparato se queda en este aparato. */
      var mio = (this.estado && this.estado.config && this.estado.config.github) || {};
      var miCat = (this.estado && this.estado.config && this.estado.config.catalogo && this.estado.config.catalogo.token) || "";
      this.estado = nuevo;
      if (miCat) {                                    // M11: la clave del catálogo, igual que la de GitHub
        if (!this.estado.config) this.estado.config = {};
        if (!this.estado.config.catalogo) this.estado.config.catalogo = {};
        if (!this.estado.config.catalogo.token) this.estado.config.catalogo.token = miCat;
      }
      if (mio.token || mio.pausada != null) {
        if (!this.estado.config) this.estado.config = {};
        if (!this.estado.config.github) this.estado.config.github = {};
        var g = this.estado.config.github;
        if (mio.token && !g.token) g.token = mio.token;
        if (mio.pausada != null) g.pausada = mio.pausada;
      }
      this.reparar();
      this._griegoCena8oct();
      this._despensaSinCobrar8nov();
      this._devolver5nov();
      this._devolver5nov();
      this._reiniciarFotoDias();
      escribirEstado(this.estado);
      this.avisar("recarga");
    },

    suscribir: function (fn) { this.suscriptores.push(fn); },
    avisar: function (motivo) { this.suscriptores.forEach(function (f) { try { f(motivo); } catch (e) {} }); },

    /* ---------- consultas ---------- */
    receta: function (id) {
      for (var i = 0; i < this.estado.recetas.length; i++) if (this.estado.recetas[i].id === id) {
        var r = this.estado.recetas[i];
        if (r.conj) this.armarConjunto(r);
        return r;
      }
      return null;
    },

    /* ---------- PLATO + GUARNICIÓN (v369, 3-oct-2026) ----------
       Carlos: «si elijo un principal me deja elegir guarniciones… y me presenta
       ingredientes, información nutricional, proceso de cocinado como si fuese
       un plato solo en el menú, que confirmo comido y cuenta las calorías
       totales». Y antes, al estudiar las opciones: nada de una receta escrita
       por cada combinación (37 principales × 13 guarniciones), y el conjunto
       «se guarda por si aparece otra vez».

       Cómo: el par se guarda como UNA receta más del recetario, escondida
       (`oculta`, no sale en el selector ni en el recetario) y marcada con
       `conj:{p,g}`. Para todo lo demás —ficha, kcal, sal, lista de la compra,
       «comido», foto— es un plato normal, y por eso no hay que tocar nada de
       eso. Lo que lleva dentro NO se guarda a mano: se REHACE de las dos
       recetas cada vez que alguna cambia (firma `_firma`), así que arreglar
       la guarnición arregla todos los conjuntos que la usan.

       Los relojes: si van en aparatos distintos, empieza el que tarda más y
       los dos acaban a la vez. Si los dos necesitan el mismo aparato al mismo
       tiempo (casi siempre la freidora, que es UNA cesta), la app no puede
       saber si caben juntos: los pone uno detrás de otro y lo marca
       `sinCuadrar`. Esos se cuadran a mano por lotes y quedan en
       DATOS_CUADRES (final de datos/recetas.js), que manda sobre lo automático. */
    apDePaso: null,          /* lo pone app.js: es su `aparatoPaso` */

    /* ---------- LAS ESTRELLAS (v370, 3-oct-2026) ----------
       Carlos, tras probar el risotto de pera, gorgonzola y boletus: «calificar
       con estrellas la receta y añadir un apartado de favoritas en el selector».
       Decidió: sólo puntúa él; se pregunta AL MARCAR COMIDO (una vez, si aún no
       tiene nota); favoritas son las de 4 y 5; y el completador las tiene en
       cuenta «con cuidado»: las de 4-5 salen algo más, las de 1-2 dejan de
       proponerse, y las que no tienen nota siguen igual para no perder variedad.
       Un plato + guarnición se puntúa como lo que es, el conjunto; y su nota
       cuenta también para el principal cuando éste no tiene la suya. */
    estrellas: function (id) {
      var v = (this.estado.valoraciones || {})[id];
      return (v && v.e) || 0;
    },
    estrellasPlato: function (id) {
      var propia = this.estrellas(id);
      if (propia) return propia;
      var self = this, mejor = 0;
      Object.keys(this.estado.valoraciones || {}).forEach(function (k) {
        if (k.indexOf("conj_" + id + "__") === 0) mejor = Math.max(mejor, self.estrellas(k));
      });
      return mejor;
    },
    valorar: function (id, n) {
      if (!this.estado.valoraciones) this.estado.valoraciones = {};
      n = Math.max(0, Math.min(5, Math.round(n)));
      if (!n) delete this.estado.valoraciones[id];
      else this.estado.valoraciones[id] = { e: n, f: Util.hoyISO() };
      this.guardar("valoracion");
    },
    /* Se puntúa lo que se cocina: no un yogur suelto, una bebida o el pan. */
    valorable: function (r) {
      if (!r || r.borrada || r.grupo === "suelto" || r.grupo === "retirado" || r.grupo === "restaurante") return false;
      if ((r.tools || []).indexOf("sin-cocinar") >= 0 && !r.conj) return false;
      return true;
    },
    /* Las favoritas de una toma: 4 y 5 estrellas, las de 5 primero. Incluye los
       platos + guarnición puntuados, que están escondidos en el recetario. */
    favoritas: function (toma) {
      var self = this, fuera = [];
      Object.keys(this.estado.valoraciones || {}).forEach(function (id) {
        if (self.estrellas(id) < 4) return;
        var r = self.receta(id);
        if (!r || r.borrada || (r.oculta && !r.conj)) return;
        if (toma && (r.tipo || []).indexOf(toma) < 0) return;
        fuera.push(r);
      });
      return fuera.sort(function (a, b) {
        return (self.estrellas(b.id) - self.estrellas(a.id)) || a.n.localeCompare(b.n);
      });
    },
    /* EL TERCER HUECO: EL ADEREZO (11-nov-2026). Carlos: «las recetas se
       dividen en tres cosas… base, el relleno o guarnición, y la salsa o
       aderezo», y «la salsa es opcional, se puede poner la opción sin salsa».
       El id de los pares de antes no cambia, así que los conjuntos que ya
       existen siguen valiendo tal cual. */
    /* ============ LAS PIEZAS PARA MONTAR UN PLATO (11-nov-2026) ============
       Carlos, montando el modelo: «se empieza por lo que caduca». Y la regla es
       una sola aunque se vea de dos maneras: en carne y pescado lo que caduca es
       la propia BASE, así que se elige primero; en pasta, arroz, cous cous y
       huevos la base está en el armario y no caduca nunca, así que lo primero es
       el RELLENO. «Tengo arroz, tengo pasta, tengo lentejas, tengo pan… lo suyo
       es que se gaste primero lo que hay».
       Esto devuelve las tres cestas con lo que haría falta para decidir: qué le
       falta a cada pieza, cuánto fresco salvaría haciéndola, y si vale ella sola
       para esa toma —que es la opción «solo, de cena» que él pidió—.
       El orden lo deja hecho: delante lo que se puede hacer entero, y dentro de
       eso, lo que más gasta de lo que corre prisa. */
    montables: function (toma) {
      var self = this, libres = this.libresTodo();
      var out = { bases: [], acompana: [], aderezos: [] };
      var FUERA = { retirado: 1, suelto: 1, restaurante: 1 };
      (this.estado.recetas || []).forEach(function (r) {
        if (!r || r.borrada || r.oculta || r.conj) return;
        if (FUERA[r.grupo]) return;
        if (!(r.ing || []).length) return;
        if (self.vistaReceta(r.id) === "no") return;        /* un «no me vale» no se monta */
        var tipos = r.tipo || [];
        /* UNA BASE ES LO QUE ESTÁ MARCADO COMO BASE (11-nov-2026). Antes era «todo
           lo que no sea guarnición, relleno ni salsa», y por eso el montador le
           ofrecía a Carlos un arroz con calamar YA RELLENO y encima le pedía otro
           relleno: «esto no está bien». Una base no es un plato, es el hidrato o la
           proteína con su método, y eso hay que decirlo en la ficha, no adivinarlo.
           «guarnición» con tilde se acepta también: la salsa de tomate casera estaba
           escrita así y se caía de las tres cestas. */
        /* UNA PIEZA PUEDE ESTAR EN DOS CESTAS (11-nov-2026). La carne picada es el
           ejemplo: con una guarnición al lado es el plato, y dentro de una pasta o de
           una berenjena es el relleno. Antes cada ficha caía en una sola cesta y había
           que elegir, que es una elección falsa. */
        var cestas = [];
        if (tipos.indexOf("salsa") >= 0) cestas.push("aderezos");
        if (tipos.indexOf("base") >= 0) cestas.push("bases");
        if (tipos.indexOf("guarnicion") >= 0 || tipos.indexOf("guarnición") >= 0 ||
            tipos.indexOf("relleno") >= 0) cestas.push("acompana");
        if (!cestas.length) return;
        /* Si la base dice para qué toma vale, se respeta; si no dice nada —una pasta
           cocida, un arroz suelto— vale para las dos, que para eso es una pieza. El
           filtro es solo de la cesta de bases: de relleno vale igual a cualquier hora. */
        if (toma && (tipos.indexOf("comida") >= 0 || tipos.indexOf("cena") >= 0) &&
            tipos.indexOf(toma) < 0) {
          cestas = cestas.filter(function (k) { return k !== "bases"; });
          if (!cestas.length) return;
        }
        var f = self.faltaParaHacer(r, libres);
        var pieza = {
          id: r.id, n: r.n, corto: self.cortoDe(r), grupo: r.grupo, min: r.min || 0,
          k: Math.round(self.nutrReceta(r).k || 0),
          sal: Math.round(self.salReceta(r) * 1000) / 1000,
          falta: f.faltan, faltaMayor: f.faltanMayores,
          fresco: Math.round(f.fresco),
          listo: !f.faltanMayores.length,
          /* ¿vale ella sola para esta toma? es la opción «solo, de cena» */
          solo: !!(toma && tipos.indexOf(toma) >= 0),
          /* A QUÉ FAMILIAS LE VALE ESTE ACOMPAÑAMIENTO (11-nov-2026, Carlos: «los
             cachelos no pueden ir en una tosta»). Si la ficha no lo dice, vale para
             todo MENOS para las tostas, que son el caso raro: casi ninguna guarnición
             se sube a un pan, y los rellenos de tosta no bajan a un plato. */
          va: (r.va && r.va.length) ? r.va.slice() : null,
          /* ¿esta base pide aderezo? Es del MÉTODO, no del alimento: un risotto y un
             arroz meloso traen su crema y su fondo; un arroz al vapor sale blanco.
             Las fichas que no lo dicen se tratan como que sí, que es lo prudente. */
          pide: (r.pideAderezo === false) ? false : true
        };
        cestas.forEach(function (k) { out[k].push(pieza); });
      });
      ["bases", "acompana", "aderezos"].forEach(function (k) {
        out[k].sort(function (a, b) {
          if (a.listo !== b.listo) return a.listo ? -1 : 1;
          if (b.fresco !== a.fresco) return b.fresco - a.fresco;
          return String(a.n).localeCompare(String(b.n));
        });
      });
      return out;
    },

    /* SEGUNDA GUARNICIÓN  ·  27-dic-2026
       Carlos: «podríamos poner... lubina - guarnición 1 tomate, berenjena y
       calabacín - guarnición 2 (si es preciso) - cachelos.. y si tengo que gastar
       unas setas y no tengo cachelos, puedo hacer el cambio». Hasta hoy el plato
       montado era base + guarnición + salsa, así que las verduras y los cachelos
       tenían que ir fundidos en una sola ficha y no se podía cambiar uno sin
       reescribir el otro. La segunda guarnición es OPCIONAL y se porta igual que
       la primera: pieza caliente que acaba a la vez que las demás.
       El identificador de los platos que YA existen no cambia —`conj_p__g`—,
       porque esos están puestos en el plan. */
    idConjunto: function (pId, gId, g2Id, sId, fac) {
      /* Las raciones a medida entran en el identificador: el mismo trío de piezas
         con los cachelos al 60% y al 100% son DOS platos distintos, y si
         compartieran identificador el segundo se quedaría con las raciones del
         primero sin avisar. Sin factores el identificador no cambia. */
      var r = "";
      ["p", "g", "g2", "s"].forEach(function (k) {
        var v = fac && Number(fac[k]);
        if (v && isFinite(v) && v > 0 && v !== 1) r += "-" + k + Math.round(v * 100);
      });
      return "conj_" + pId + "__" + gId + (g2Id ? "__g2-" + g2Id : "") + (sId ? "__s-" + sId : "") +
             (r ? "__r" + r : "");
    },
    crearConjunto: function (pId, gId, g2Id, sId, fac) {
      if (!this.receta(pId) || !this.receta(gId)) return null;
      if (g2Id && !this.receta(g2Id)) return null;
      if (sId && !this.receta(sId)) return null;
      var id = this.idConjunto(pId, gId, g2Id, sId, fac);
      var r = null;
      for (var i = 0; i < this.estado.recetas.length; i++) if (this.estado.recetas[i].id === id) r = this.estado.recetas[i];
      /* Los platos con aderezo de antes del 27-dic llevan el identificador viejo
         (`conj_p__g__s`). Si existe uno, se reaprovecha en vez de crear un gemelo
         escondido con el nombre nuevo. */
      if (!r && !g2Id && sId) {
        var idV = "conj_" + pId + "__" + gId + "__" + sId;
        for (var j = 0; j < this.estado.recetas.length; j++) if (this.estado.recetas[j].id === idV) { r = this.estado.recetas[j]; id = idV; }
      }
      if (!r) {
        var cj = { p: pId, g: gId };
        if (g2Id) cj.g2 = g2Id;
        if (sId) cj.s = sId;
        if (fac) cj.x = fac;
        r = { id: id, conj: cj,
              oculta: true, editado: true,
              n: "", tipo: [], grupo: "", raciones: 1, min: 0, tools: [], ing: [], pasos: [] };
        this.estado.recetas.push(r);
      }
      this.armarConjunto(r, true);
      this.guardar("conjunto");
      return id;
    },
    cortoDe: function (r) { return r.corto || String(r.n || "").split(" ")[0]; },
    armarConjunto: function (r, forzar) {
      if (this._armando) return;
      var P = null, G = null, G2 = null, S = null, i;
      for (i = 0; i < this.estado.recetas.length; i++) {
        var x = this.estado.recetas[i];
        if (x.id === r.conj.p) P = x;
        if (x.id === r.conj.g) G = x;
        if (r.conj.g2 && x.id === r.conj.g2) G2 = x;
        if (r.conj.s && x.id === r.conj.s) S = x;
      }
      if (!P || !G) return;
      if (r.conj.g2 && !G2) return;
      if (r.conj.s && !S) return;
      /* La clave de los cuadres a mano se deja IGUAL cuando no hay segunda
         guarnición, que si no se perderían los que ya están guardados. */
      var clave = r.conj.p + "|" + r.conj.g + (r.conj.g2 ? "|g2-" + r.conj.g2 : "") +
                  (r.conj.s ? "|" + r.conj.s : "");
      var cu = (global.DATOS_CUADRES || {})[clave] || null;
      var deG2 = G2 ? [G2.n, G2.raciones, G2.ing, G2.pasos, G2.trucos, G2.tools] : null;
      var deS = S ? [S.n, S.raciones, S.ing, S.pasos, S.trucos, S.tools] : null;
      var firma = JSON.stringify([5, r.conj.x || null,
                                  P.n, P.raciones, P.ing, P.pasos, P.trucos, P.tipo, P.grupo, P.tools,
                                  G.n, G.raciones, G.ing, G.pasos, G.trucos, G.tools, deG2, deS, cu]);
      if (!forzar && r._firma === firma) return;
      this._armando = true;
      try { this._armar(r, P, G, G2, S, cu); } finally { this._armando = false; }
      r._firma = firma;
    },
    _armar: function (r, P, G, G2, S, cu) {
      var self = this;
      var PIEZAS = [P, G]; if (G2) PIEZAS.push(G2); if (S) PIEZAS.push(S);
      var cP = this.cortoDe(P), cG = this.cortoDe(G),
          cG2 = G2 ? this.cortoDe(G2) : "", cS = S ? this.cortoDe(S) : "";
      /* INGREDIENTES: por ración de cada una, sumados. El conjunto es de 1 ración
         y la ficha lo escala a los comensales como cualquier plato. */
      /* CUÁNTO DE CADA PIEZA  ·  27-dic-2026
         Las piezas del catálogo están escritas a ración normal, y los platos del
         plan de régimen no: la cena pide 425-450 kcal y la comida 650-670. Montar
         la cena de lubina con las tres piezas tal cual da 515, y la comida de
         dorada 391. Antes esto obligaba a escribir el plato entero en una ficha
         plana —que es justo lo que Carlos no quería, porque así no se puede
         cambiar una guarnición—, o a duplicar cada guarnición en versión grande y
         pequeña, que es el doble de fichas que mantener.
         Con `conj.x` el PLATO dice cuánto lleva de cada pieza: {g2: 0.6} son seis
         décimos de esa guarnición. La pieza no se toca, así que sigue valiendo
         igual en los demás platos. Por defecto, 1. */
      var FAC = r.conj && r.conj.x ? r.conj.x : {};
      var factorDe = function (C) {
        var f = C === P ? FAC.p : C === G ? FAC.g : C === G2 ? FAC.g2 : C === S ? FAC.s : 1;
        f = Number(f);
        return (isFinite(f) && f > 0) ? f : 1;
      };
      var ing = [], pos = {};
      PIEZAS.forEach(function (C) {
        var rc = (C.raciones || 1) / factorDe(C);
        (C.ing || []).forEach(function (l) {
          var k = l.i + "|" + (l.uso || "");
          var c = Math.round(l.c / rc * 1000) / 1000;
          if (pos[k] != null) { ing[pos[k]].c = Math.round((ing[pos[k]].c + c) * 1000) / 1000; return; }
          var n = { i: l.i, c: c }; if (l.uso) n.uso = l.uso;
          pos[k] = ing.length; ing.push(n);
        });
      });
      var union = function (a, b) {
        var o = (a || []).slice();
        (b || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); });
        return o;
      };
      /* PASOS: los de texto (preparación antes del reloj, y lo de después) con
         el nombre corto delante; los de reloj, en una sola línea de tiempo. */
      var partes = function (C, corto) {
        var antes = [], reloj = [], despues = [], prev = null;
        (C.pasos || []).forEach(function (p) {
          if (p && typeof p === "object" && typeof p.min === "number") {
            var a = p.ap || (self.apDePaso ? self.apDePaso(p, C, prev) : null);
            if (a && a !== "no") prev = a;
            var q = { min: p.min, t: p.t, d: p.d, ap: a || "no", de: corto };
            reloj.push(q);
          } else {
            var txt = typeof p === "string" ? p : (p && p.t) || "";
            (reloj.length ? despues : antes).push(corto + " · " + txt);
          }
        });
        var fin = 0;
        reloj.forEach(function (q) {
          var m = /(\d+(?:[.,]\d+)?)\s*(?:minutos?|min\b)/i.exec(q.t || "");
          fin = Math.max(fin, q.min + (m ? parseFloat(m[1].replace(",", ".")) : 0));
        });
        return { antes: antes, reloj: reloj, despues: despues, fin: Math.round(fin * 10) / 10 };
      };
      var a = partes(P, cP), b = partes(G, cG), b2 = G2 ? partes(G2, cG2) : null,
          c = S ? partes(S, cS) : null;
      var ocupa = function (pt, off) {          /* {aparato: [[desde, hasta]]} */
        var o = {};
        pt.reloj.forEach(function (q, k) {
          if (!q.ap || q.ap === "no") return;
          var hasta = k + 1 < pt.reloj.length ? pt.reloj[k + 1].min : pt.fin;
          if (hasta <= q.min) hasta = q.min + 1;
          (o[q.ap] = o[q.ap] || []).push([q.min + off, hasta + off]);
        });
        return o;
      };
      var choca = function (o1, o2) {
        var hay = null;
        Object.keys(o1).forEach(function (ap) {
          (o2[ap] || []).forEach(function (y) {
            o1[ap].forEach(function (x) { if (x[0] < y[1] && y[0] < x[1]) hay = ap; });
          });
        });
        return hay;
      };
      var NOMBRE = { airfryer: "la freidora", micro: "el microondas", sarten: "la sartén", horno: "el horno", cazuela: "la cazuela" };
      var reloj, fin, nota, sinCuadrar = false;
      var qEs = S ? (G2 ? "Plato, guarniciones y aderezo" : "Plato, guarnición y aderezo")
                  : (G2 ? "Plato y guarniciones" : "Plato y guarnición");
      var nomG = "«" + G.n + "»" + (G2 ? " + «" + G2.n + "»" : "");
      var preparacion = a.antes.concat(b.antes, b2 ? b2.antes : [], c ? c.antes : []);
      if (cu) {
        reloj = cu.pasos;
        fin = cu.min || 0;
        nota = qEs + ": «" + P.n + "» + " + nomG +
               (S ? " + «" + S.n + "»" : "") + ". Cuadrado a mano y guardado." +
               (cu.nota ? " " + cu.nota : "");
      } else {
        /* UNA PIEZA FRÍA NO HACE COLA (11-nov-2026). Carlos montó contramuslo +
           gajos + crema de hierbas y le salió un reloj de 42 minutos con el pollo
           reposando en el minuto 35 y cuatro minutos más de salsa después, con la
           carne enfriándose encima de la encimera: «no veo bien el cronómetro, mete
           la salsa al final pero dice que tiene que reposar».
           El motivo era que el plato y la guarnición chocaban en la freidora, y al
           ponerlos uno detrás de otro se ponía DETRÁS también el aderezo — que no
           usa ningún aparato y por tanto no puede chocar con nada.
           Una pieza cuyos pasos no encienden nada se hace EN PARALELO Y DESDE EL
           MINUTO CERO. Y además es lo que conviene: las once salsas piden media
           hora de nevera, así que la primera de la lista tiene que ser la salsa. */
        /* EL TIEMPO MUERTO (11-nov-2026). Carlos: «está bien esa salsa, dice de
           montarla al final y dejarla reposar, no me cuadra bien el tiempo». Tenía
           razón por partida doble: una salsa en frío no son solo sus 5 minutos de
           bol, son esos 5 MÁS la media hora de nevera que pide para saber a algo.
           Eso no estaba en ningún sitio, así que el reloj daba un total que no se
           podía cumplir. Ahora la ficha lo dice en `espera` y, si no cabe dentro
           del plato, se avisa ANTES de encender nada. */
        var espS = (S && S.espera) ? Number(S.espera) : 0;
        var cFrio = !!(c && (c.reloj || []).length &&
                       (c.reloj || []).every(function (q) { return !q.ap || q.ap === "no"; }));
        var E = Math.max(a.fin, b.fin, b2 ? b2.fin : 0, (c && !cFrio) ? c.fin : 0);
        var offA = E - a.fin, offB = E - b.fin, offB2 = b2 ? E - b2.fin : 0,
            offC = c ? (cFrio ? 0 : E - c.fin) : 0;
        var ap = choca(ocupa(a, offA), ocupa(b, offB));
        if (!ap && b2) ap = choca(ocupa(a, offA), ocupa(b2, offB2)) || choca(ocupa(b, offB), ocupa(b2, offB2));
        if (!ap && c && !cFrio) ap = choca(ocupa(a, offA), ocupa(c, offC)) || choca(ocupa(b, offB), ocupa(c, offC)) ||
                                     (b2 ? choca(ocupa(b2, offB2), ocupa(c, offC)) : null);
        if (ap) {
          /* TODO A LA VEZ, AUNQUE CHOQUE  ·  11-nov-2026
             Antes, si dos piezas querían el mismo aparato, se ponían una detrás de
             otra por prudencia, con la guarnición esperando tapada. Carlos lo probó y
             no vale: «haces las patatas y luego el solomillo, 20 minutos después de
             salir las patatas están frías. Mejor que hagas las recetas todo a la vez,
             si hay problemas ya lo veré al cocinar».
             Tiene razón y el criterio anterior era mío, no suyo: una guarnición que
             espera veinte minutos tapada ya no es una guarnición, y quien ve la cesta
             es él, no la app. Así que los tiempos se cuadran igual que si no chocaran
             —todos acabando a la vez— y el choque se queda en un AVISO que se lee
             antes de empezar. Los offsets de arriba ya son los buenos: no se tocan.
             El aviso nombra SOLO lo que choca de verdad: una salsa en frío no
             enciende nada (Carlos, 11-nov, viendo su contramuslo con piña). */
          sinCuadrar = true;
          nota = "OJO AL COCINAR: «" + P.n + "» y «" + G.n + "»" + (G2 ? " y «" + G2.n + "»" : "") +
                 ((S && !cFrio) ? " y «" + S.n + "»" : "") +
                 " quieren " + (NOMBRE[ap] || ap) +
                 " a la vez. Van en paralelo para que todo salga caliente y junto (" +
                 Math.round(E) + " min). Si no caben, saca primero lo que mejor aguante tapado y dímelo: lo dejo cuadrado y deja de avisar." +
                 (cFrio ? " El aderezo no ocupa aparato: se hace al principio." : "");
        } else {
          var nCal = 2 + (G2 ? 1 : 0) + ((S && !cFrio) ? 1 : 0);
          nota = qEs + ": «" + P.n + "» + " + nomG +
                 (S ? " + «" + S.n + "»" : "") + ". Los tiempos los ha cuadrado la app: " +
                 "empieza el que tarda más y " + (nCal > 2 ? "todas acaban" : "los dos acaban") + " a la vez." +
                 (cFrio ? " El aderezo va el primero, en paralelo, porque no ocupa aparato." : "");
        }
        var desplaza = function (pt, off) {
          return pt.reloj.map(function (q) {
            var n = {}; Object.keys(q).forEach(function (k) { n[k] = q[k]; });
            n.min = Math.round((q.min + off) * 10) / 10; return n;
          });
        };
        var relB = desplaza(b, offB);
        var relB2 = b2 ? desplaza(b2, offB2) : [];
        var relC = c ? desplaza(c, offC) : [];
        if (relC.length && cFrio) {
          var ultF = relC[relC.length - 1];
          ultF.d = (ultF.d ? ultF.d + " " : "") + "A la nevera tapada hasta servir: va primero porque no ocupa ningún aparato y porque reposada sabe mejor.";
        } else if (sinCuadrar && relC.length) {
          var ultC = relC[relC.length - 1];
          ultC.d = (ultC.d ? ultC.d + " " : "") + "Resérvalo tapado hasta el final.";
        }
        reloj = desplaza(a, offA).concat(relB, relB2, relC);
        reloj.sort(function (x, y) { return x.min - y.min; });   /* estable: a igual minuto, el principal primero */
        /* Con cinco minutos de margen: avisar porque falta uno es ruido. */
        if (cFrio && espS > 0 && (c.fin + espS) > E + 5) {
          preparacion.unshift("ANTES DE EMPEZAR · «" + S.n + "» pide " + espS +
            " minutos de nevera y este plato se hace en " + Math.round(E) +
            ". Hazla con antelación —aguanta días— o acepta que repose menos y sepa menos.");
        }
        /* EL ADEREZO SE ECHA AL FINAL, SIEMPRE. Una salsa se hace aparte y se
           pone encima: es el enganche más simple de los cuatro que hay que
           montar, y el único que necesita el aderezo. */
        if (S) reloj.push({ min: Math.round(E * 10) / 10, t: "«" + S.n + "» por encima, al servir",
                            d: "El aderezo va al final y en crudo: calentado pierde.", ap: "no", de: cS });
        fin = E;
      }
      r.n = P.n + " + " + G.n + (G2 ? " + " + G2.n : "") + (S ? " + " + S.n : "");
      /* NOMBRE CORTO PARA LA TARJETA  ·  11-nov-2026. En el planificador el plato
         montado ocupaba cuatro líneas, porque el conjunto se quedaba con el nombre
         largo de cada pieza: «Cerdo · solomillo a la freidora + Patatas fritas de
         patata fresca en airfryer + Crema de queso azul con queso batido». Cada
         pieza ya tiene su nombre corto, así que la tarjeta usa esos y el largo
         sigue estando al pasar por encima. */
      r.corto = cP + " + " + cG + (G2 ? " + " + cG2 : "") + (S ? " + " + cS : "");
      r.tipo = (P.tipo || []).slice();
      r.grupo = P.grupo;
      r.raciones = 1;
      r.min = Math.round(fin) || Math.max(P.min || 0, G.min || 0, G2 ? (G2.min || 0) : 0, S ? (S.min || 0) : 0);
      var tls = union(P.tools, G.tools); if (G2) tls = union(tls, G2.tools); if (S) tls = union(tls, S.tools);
      var cst = union(P.cesta, G.cesta); if (G2) cst = union(cst, G2.cesta); if (S) cst = union(cst, S.cesta);
      r.tools = tls;
      r.cesta = cst;
      r.ing = ing;
      r.pasos = preparacion.concat(reloj, a.despues, b.despues, b2 ? b2.despues : [], c ? c.despues : []);
      r.trucos = (P.trucos || []).map(function (t) { return cP + " · " + t; })
                 .concat((G.trucos || []).map(function (t) { return cG + " · " + t; }),
                         G2 ? (G2.trucos || []).map(function (t) { return cG2 + " · " + t; }) : [],
                         S ? (S.trucos || []).map(function (t) { return cS + " · " + t; }) : []);
      /* Si alguna pieza no va a ración entera, que se lea en la ficha: el plato
         dice «tres cuartos de los cachelos» y no hay que adivinarlo. */
      var dich = [];
      [[P, cP], [G, cG], [G2, cG2], [S, cS]].forEach(function (par) {
        if (!par[0]) return;
        var f = factorDe(par[0]);
        if (f !== 1) dich.push(par[1] + " al " + Math.round(f * 100) + "%");
      });
      if (dich.length) nota += " Raciones a medida: " + dich.join(", ") + ".";
      r.nota = nota;
      r.sinCuadrar = sinCuadrar;
      r.oculta = true;
      r.editado = true;
    },
    /* Los pares que esperan cuadre a mano: se miran todos de una vez. */
    conjuntosSinCuadrar: function () {
      var self = this;
      return this.estado.recetas.filter(function (r) {
        if (!r.conj) return false;
        self.armarConjunto(r);
        return r.sinCuadrar;
      }).map(function (r) {
        return r.conj.p + "|" + r.conj.g + (r.conj.g2 ? "|g2-" + r.conj.g2 : "") +
               (r.conj.s ? "|" + r.conj.s : "");
      });
    },
    ingrediente: function (id) {
      for (var i = 0; i < this.estado.ingredientes.length; i++) if (this.estado.ingredientes[i].id === id) return this.estado.ingredientes[i];
      return null;
    },

    /* gramos de sal de una línea de ingrediente */
    salDeLinea: function (linea) {
      var ing = this.ingrediente(linea.i);
      if (!ing) return 0;
      var gramos = ing.u === "ud" ? (linea.c * (ing.pesoUd || 100)) : linea.c;
      return gramos * (ing.sal || 0) / 100;
    },

    /* gramos de sal POR RACIÓN de una receta */
    salReceta: function (rec, pesos) {
      if (!rec) return 0;
      if (typeof rec.salManual === "number") return rec.salManual;
      var total = 0, self = this;
      (rec.ing || []).forEach(function (l) {
        if (pesos && typeof pesos[l.i] === "number") {
          var ing = self.ingrediente(l.i);
          total += self.gramosLineaCon(l, pesos, rec) * ((ing && ing.sal) || 0) / 100;
        } else {
          total += self.salDeLinea(l);
        }
      });
      return total / (rec.raciones || 1);
    },

    /* ---------- comensales y comidas fuera, TOMA A TOMA ----------
       Lo de «somos dos» es cierto casi siempre, pero no siempre: el miércoles por la
       tarde y alguna cena del viernes come solo. Y comer fuera pasa por tomas sueltas
       (una comida, una cena), no por días enteros. Las dos cosas van por toma. */

    /* Cuántos comen de esa toma. Solo se guardan las excepciones; el resto sale de
       `config.personas`. */
    /* Reglas fijas de una toma, las mismas todos los días. Vienen de cómo come él de
       verdad: el almuerzo y la merienda son SUYOS —su pareja no los hace— y además
       solo se los toma los días que entrena. Ver `config.tomasEspeciales`. */
    reglaToma: function (toma) {
      return (this.estado.config.tomasEspeciales || {})[toma] || null;
    },

    /* ¿Ese día hay entreno? Cuenta cualquier actividad registrada, sea la prevista o
       la que midió el reloj. Un día sin nada apuntado es un día de descanso. */
    /* ¿Entrena ese día? Esto decide si se planifican el almuerzo y la merienda.

       MIRABA UNA SOLA DE LAS TRES PROCEDENCIAS. Solo veía `estado.actividad`, o sea
       lo apuntado a mano y lo que trajo el reloj, y NO la previsión del plan. Con un
       día que el plan da como «Fuerza A» y «Caminar», la merienda seguía diciendo
       «Solo los días que entrenas» — justo al revés de para lo que sirve, porque la
       comida se prepara ANTES del día, cuando lo único que hay es la previsión.

       Cuenta cualquier entreno que siga en pie: real, apuntado o previsto. NO cuenta
       el previsto CADUCADO —día pasado que se quedó sin hacer—, porque ese día no
       entrenó y no había que meterle merienda. El `tapada` sí cuenta: significa que la
       previsión la sustituyó una sesión de verdad, así que entrenó igual. */
    hayEntreno: function (fecha) {
      if (((this.estado.actividad || {})[fecha] || []).length > 0) return true;
      /* `tomaActiva` se llama por cada día y cada toma —la lista de la compra de dos
         semanas son setenta llamadas—, así que la respuesta se guarda. Se tira entera
         en cada `guardar`. */
      if (!this._cacheEntreno) this._cacheEntreno = {};
      /* LA CACHÉ SE TIRA CUANDO EL PUENTE CAMBIA DE ESTADO (2-oct-2026).
         El menú se pinta antes de que lleguen los datos de salud: en ese momento
         el puente contesta «no hay entreno» porque todavía no tiene nada, y ese
         «no» se quedaba guardado hasta el siguiente guardado. Resultado: la ficha
         del día sumaba +156 kcal de entreno —ese número se calcula sin caché— y a
         la vez cerraba el almuerzo y la merienda diciendo «sólo los días que
         entrenas». Dos respuestas distintas a la misma pregunta.
         El sello del puente cambia en cuanto tiene datos, y aquí se tira lo
         guardado. La caché sigue sirviendo para lo que se hizo: las setenta
         llamadas de la lista de la compra. */
      var pu0 = this.puenteEntreno();
      var sello = pu0 && pu0.sello ? pu0.sello() : (pu0 ? "x" : "-");
      if (this._selloEntreno !== sello) { this._cacheEntreno = {}; this._selloEntreno = sello; }
      if (this._cacheEntreno[fecha] != null) return this._cacheEntreno[fecha];
      var hay = false, lista = [];
      try { lista = this.entrenoDelDia(fecha) || []; } catch (e) { lista = []; }
      for (var i = 0; i < lista.length; i++) {
        var e2 = lista[i];
        if (e2.caducada || e2.pisada) continue;
        if ((e2.kcal || 0) <= 0 && (e2.min || 0) <= 0) continue;
        hay = true; break;
      }
      this._cacheEntreno[fecha] = hay;
      return hay;
    },

    /* ¿Esa toma se planifica ese día? El almuerzo y la merienda, solo si entrena. */
    tomaActiva: function (fecha, toma) {
      var r = this.reglaToma(toma);
      if (r && r.soloSiEntreno && !this.hayEntreno(fecha)) return false;
      return true;
    },

    comensales: function (fecha, toma) {
      var d = this.estado.plan[fecha];
      var n = d && d.comensales && d.comensales[toma];
      if (n > 0) return n;                                  // lo que él haya puesto manda
      var r = this.reglaToma(toma);
      if (r && r.comensales > 0) return r.comensales;       // almuerzo y merienda: él solo
      return this.estado.config.personas || 1;
    },
    ponerComensales: function (fecha, toma, n) {
      var d = this.asegurarDia(fecha);
      if (!d.comensales) d.comensales = {};
      var r = this.reglaToma(toma);
      var porDefecto = (r && r.comensales > 0) ? r.comensales : (this.estado.config.personas || 1);
      if (n === porDefecto) delete d.comensales[toma];
      else d.comensales[toma] = n;
      if (!Object.keys(d.comensales).length) delete d.comensales;
      /* LOS FIJOS DE SUSANA SIGUEN AL NÚMERO (15-dic-2026). Carlos: «arregla lo
         de Susana los miércoles, o el día que ponga que come 1». Al bajar una
         toma a 1 se quitan sus fijos (su pan, su café…) salvo lo ya marcado como
         comido; al volver a 2, `ponerFijos` los repone. Días pasados no se tocan. */
      if (!this.esPasado(fecha)) {
        var self = this;
        if (this.comensales(fecha, toma) < 2) {
          (this.estado.config.fijos || []).forEach(function (f) {
            if (!self.esDeOtro(f.r) || !d[toma]) return;
            var i = d[toma].indexOf(f.r);
            if (i >= 0 && !self.estaComido(fecha, toma, f.r)) d[toma].splice(i, 1);
          });
        } else {
          this.ponerFijos(fecha);
        }
      }
      this.ultimoReajuste = this.reajustarToma(fecha, toma);
      this.guardar("comensales");
    },

    /* ¿Esa toma se come fuera de casa? */
    esFuera: function (fecha, toma) {
      var d = this.estado.plan[fecha];
      return !!(d && d.fuera && d.fuera.indexOf(toma) >= 0);
    },
    /* MARCAR «FUERA» APARTA LO QUE HABÍA PLANIFICADO, no lo deja contando.
       Desde que lo apuntado manda sobre la estimación (22-sep-2026), dejar los
       platos ahí significaría que marcar «cenamos fuera» sigue contando la
       tortilla que no te comiste. Y marcar fuera quiere decir justo eso: que el
       plan de esa toma no pasó.

       Se aparta, no se borra: vuelve entero al desmarcar. Así el botón sigue
       siendo reversible y un toque por error no cuesta nada. Lo que apuntes
       DESPUÉS —el menú del McDonald's— se queda donde está y cuenta. */
    ponerFuera: function (fecha, toma, si) {
      var d = this.asegurarDia(fecha);
      if (!d.fuera) d.fuera = [];
      var i = d.fuera.indexOf(toma);
      if (si && i < 0) {
        d.fuera.push(toma);
        if ((d[toma] || []).length) {
          if (!d.guardadoFuera) d.guardadoFuera = {};
          d.guardadoFuera[toma] = d[toma].slice();
          d[toma] = [];
        }
      }
      if (!si && i >= 0) {
        d.fuera.splice(i, 1);
        if (d.guardadoFuera && d.guardadoFuera[toma]) {
          /* Sólo se devuelve el plan si no has apuntado nada mientras tanto:
             lo que escribiste tú vale más que lo que había planificado. */
          if (!(d[toma] || []).length) d[toma] = d.guardadoFuera[toma].slice();
          delete d.guardadoFuera[toma];
          if (!Object.keys(d.guardadoFuera).length) delete d.guardadoFuera;
        }
      }
      if (!d.fuera.length) delete d.fuera;
      this.guardar("fuera");
    },

    /* Lo que se estima que comes fuera. Es un número INVENTADO a propósito, sacado de
       lo que suele llevar un menú del día: no es lo que has comido, es un relleno para
       que el recuento del día no se quede cojo. Editable en Ajustes. */
    estimacionFuera: function (toma) {
      var e = (this.estado.config.fueraEstimado || {})[toma];
      return e ? { k: e.k || 0, sal: e.sal || 0, p: e.p || 0, g: e.g || 0, h: e.h || 0 } : null;
    },

    /* ---------- LA FOTO DE LO COMIDO: EL PASADO NO SE REESCRIBE ----------
       Una ficha de día guarda IDS de recetas, no platos. Mientras la receta no
       cambie da lo mismo, pero el 22-sep-2026 pasó lo que tenía que pasar: ocho
       recetas conservaron su id y cambiaron de contenido —«Zanahorias a la miel»
       pasó a ser berenjena— y las fichas de los días YA COMIDOS se reescribieron
       solas. Carlos había apuntado zanahoria y al día siguiente ponía berenjena.

       La solución es la de cualquier contabilidad: cuando un plato pasa de plan
       a HECHO se le hace una FOTO —el nombre y los cinco números por ración— y
       desde ese momento ese día lee la foto y no la receta. Cambiar una receta
       cambia el futuro; lo comido queda como fue.

       La foto se toma en tres momentos:
         · al marcar el ✓ de comido,
         · al arrancar, para todo día ya pasado que aún no la tenga (el cierre),
         · al tocar un día pasado con «Editar», para lo que se añada.
       Y NUNCA se pisa una foto ya hecha: en eso consiste todo. */
    fotoPlato: function (fecha, id) {
      var d = this.estado.fotos && this.estado.fotos[fecha];
      var f = d && d[id];
      return (f && typeof f.k === "number") ? f : null;
    },

    /* Los valores POR RACIÓN de un plato EN ESE DÍA: la foto si la hay, la
       receta de hoy si no. Todo lo que suma un día pasa por aquí. */
    nutrEn: function (fecha, id) {
      var f = this.fotoPlato(fecha, id);
      if (f) return { k: f.k || 0, p: f.p || 0, g: f.g || 0, h: f.h || 0 };
      return this.nutrReceta(this.receta(id));
    },
    salEn: function (fecha, id) {
      var f = this.fotoPlato(fecha, id);
      if (f) return f.s || 0;
      return this.salReceta(this.receta(id));
    },
    /* El nombre que tenía el plato ESE día. Sirve además para los platos
       borrados del recetario: la foto los sigue nombrando. */
    nombreEn: function (fecha, id) {
      var f = this.fotoPlato(fecha, id);
      if (f && f.n) return f.n;
      var r = this.receta(id);
      return r ? r.n : "";
    },
    /* ---------- CERRAR EL DÍA A MANO (1-oct-2026) ----------
       Carlos: «las fichas de los días de menú que tengan, además de completar y
       vaciar, un botón de cerrar para fijar cuando se acabe el día y se haya
       comido todo».

       Hasta hoy un día sólo se cerraba de dos maneras: marcando el ✓ plato a
       plato, o esperando a que pasara de fecha y lo cerrara el arranque. Cerrar
       a mano hace de golpe lo mismo que haría el ✓ en cada plato, que es más de
       lo que parece: le hace la FOTO —los números quedan fijos aunque la receta
       cambie mañana— y lo SACA DE LA DESPENSA, que es el único momento en que la
       app sabe que la comida se consumió de verdad.

       Dos cuidados. Uno: se recorre `agrupar`, no la lista pelada, porque un
       plato puesto dos veces tiene un solo ✓ y descontarlo dos veces vaciaría la
       despensa de mentira. Dos: la marca `cerrado` es explícita y no se deduce de
       que haya fotos — un día a medio marcar tiene fotos y no está cerrado. */
    cerrarDia: function (fecha) {
      var d = this.estado.plan[fecha];
      if (!d) return 0;
      var self = this, n = 0;
      Util.TOMAS.forEach(function (t) {
        var g = self.agrupar(d[t.k]);
        g.orden.forEach(function (id) {
          if (self.estaComido(fecha, t.k, id)) return;
          self.marcarComido(fecha, t.k, id, true);
          n++;
        });
      });
      /* los caprichos no llevan ✓ —se apuntan después de comerlos— pero su foto
         sí hay que hacerla, o mañana los reescribiría el recetario */
      (d.capricho || []).forEach(function (id) { self.congelarPlato(fecha, id); });
      d.cerrado = new Date().toISOString();
      this.sellarDia(fecha);
      this.guardar("cerrar");
      return n;
    },
    abrirDia: function (fecha) {
      var d = this.estado.plan[fecha];
      if (!d || !d.cerrado) return false;
      delete d.cerrado;
      this.sellarDia(fecha);
      this.guardar("cerrar");
      return true;
    },
    diaCerrado: function (fecha) {
      var d = this.estado.plan[fecha];
      return !!(d && d.cerrado);
    },
    /* cuántos platos quedan por marcar, para poder avisar antes de cerrar */
    sinMarcar: function (fecha) {
      var d = this.estado.plan[fecha];
      if (!d) return 0;
      var self = this, n = 0;
      Util.TOMAS.forEach(function (t) {
        self.agrupar(d[t.k]).orden.forEach(function (id) {
          if (!self.estaComido(fecha, t.k, id)) n++;
        });
      });
      return n;
    },

    /* ¿este día está congelado? (para decirlo en la ficha) */
    diaCongelado: function (fecha) {
      var d = this.estado.fotos && this.estado.fotos[fecha];
      return !!(d && Object.keys(d).length);
    },

    congelarPlato: function (fecha, id, rehacer, pesos) {
      var r = this.receta(id);
      if (!r) return false;                      // borrada: no hay nada que fotografiar
      if (!this.estado.fotos) this.estado.fotos = {};
      if (!this.estado.fotos[fecha]) this.estado.fotos[fecha] = {};
      var vieja = this.estado.fotos[fecha][id];
      if (vieja && !rehacer) return false;
      /* EL PESO PESADO SOBREVIVE A LA FOTO (7-oct-2026). Si ya pesaste la carne
         antes de cocinar, el ✓ no puede volver a hacer la foto con los gramos
         del catálogo y borrarte la corrección. Pasar `pesos` explícitamente la
         cambia; no pasar nada conserva la que hubiera; pasar null la quita. */
      if (pesos === undefined) pesos = (vieja && vieja.pesos) || null;
      var n = this.nutrReceta(r, pesos), s = this.salReceta(r, pesos);
      var d1 = function (x) { return Math.round((x || 0) * 10) / 10; };
      var foto = {
        n: r.n, r: r.raciones || 1,
        k: d1(n.k), p: d1(n.p), g: d1(n.g), h: d1(n.h),
        s: Math.round((s || 0) * 1000) / 1000
      };
      if (pesos && Object.keys(pesos).length) foto.pesos = pesos;
      this.estado.fotos[fecha][id] = foto;
      return true;
    },

    /* PESAR LA CARNE DE UN PLATO DE UN DÍA. Gramos POR RACIÓN, que es lo que se
       tiene en la mano. 0 o nada borra el peso y el plato vuelve al catálogo.
       NO toca la despensa: eso lo sigue haciendo el ✓, y en raciones. */
    /* ---------- GUARNICIÓN AJUSTADA A LO QUE TE QUEDA (8-oct-2026) ----------
       Fase 1 de las recetas variables (encargo del 7-oct). Al elegir guarnición
       para un principal, cuánto le queda a ESA toma: la cuota, menos lo que ya
       hay puesto, menos los fijos que entrarán con el plato (los que cuentan
       para Carlos: los de Susana no) y menos el principal. No toca nada. */
    huecoGuarnicion: function (fecha, toma, principalId) {
      var cuota = Math.round(((this.cuotaTomas(fecha) || {})[toma]) || 0);
      var P = this.receta(principalId);
      if (!cuota || !P) return null;
      var ya = this.nutrToma(fecha, toma).k, fijos = 0, self = this;
      var puestos = ((this.estado.plan[fecha] || {})[toma]) || [];
      if (!this.esPasado(fecha) && !this.esFuera(fecha, toma) &&
          this.fichaTipoDia(fecha).mochila.indexOf(toma) < 0) {
        (this.estado.config.fijos || []).forEach(function (f) {
          var rf = self.receta(f.r);
          if (!rf || (f.tomas || []).indexOf(toma) < 0) return;
          if (puestos.indexOf(f.r) >= 0 || self.estaQuitado(fecha, toma, f.r)) return;
          if (self.esDeOtro(f.r)) return;
          fijos += self.nutrReceta(rf).k;
        });
      }
      var kP = this.nutrReceta(P).k;
      return { cuota: cuota, ya: Math.round(ya), fijos: Math.round(fijos), principal: Math.round(kP),
               hueco: Math.round(cuota - ya - fijos - kP) };
    },
    /* Cuánto de la guarnición cabe en ese hueco, en pasos de 5 % y nunca por
       debajo del 40 %. Devuelve null si cabe entera o si ni el 40 % cabe; en
       ese caso `noCabe` dice cuánto se pasaría entera. */
    ajusteGuarnicion: function (hueco, g) {
      var kG = this.nutrReceta(g).k;
      if (!(kG > 0) || hueco == null) return null;
      if (kG <= hueco + 20) return null;
      var f = Math.floor(hueco / kG * 20) / 20;
      if (f < 0.4) return { noCabe: Math.round(kG - hueco) };
      if (f >= 0.95) return null;
      /* la línea que más pesa, para enseñar los gramos que salen */
      var self = this, rc = g.raciones || 1, mayor = null;
      (g.ing || []).forEach(function (l) {
        var gr = self.gramosDeLinea(l) / rc;
        if (!mayor || gr > mayor.gr) mayor = { i: l.i, gr: gr };
      });
      var ing = mayor && this.ingrediente(mayor.i);
      return { f: f, kcal: Math.round(kG * f), principal: mayor ? Math.round(mayor.gr * f) : null,
               nombre: ing ? this.cortoIngrediente(ing) : "" };
    },
    cortoIngrediente: function (g) {
      return String(g.n || "").replace(/\s*\(.*$/, "").split(" ").slice(0, 2).join(" ").toLowerCase();
    },
    /* Lo aplica al plato YA PUESTO: cada línea de la guarnición que pese 5 g o
       más pasa a f veces lo suyo, sumado a lo que ponga el principal del mismo
       ingrediente (el conjunto los junta en una línea). Va a la foto del plato
       como el lápiz: sólo ese día, la receta no cambia y la despensa sigue
       gastando una ración. Si un ingrediente sale en dos líneas no se toca. */
    aplicarAjusteGuarnicion: function (fecha, conjId, f) {
      var C = this.receta(conjId);
      if (!C || !C.conj) return 0;
      var G = this.receta(C.conj.g), self = this, n = 0;
      if (!G) return 0;
      var cuenta = {};
      (C.ing || []).forEach(function (l) { cuenta[l.i] = (cuenta[l.i] || 0) + 1; });
      var rc = G.raciones || 1;
      (G.ing || []).forEach(function (lg) {
        if (cuenta[lg.i] !== 1) return;
        var gG = self.gramosDeLinea(lg) / rc;
        if (!(gG >= 5)) return;
        var lc = null;
        (C.ing || []).forEach(function (l) { if (l.i === lg.i) lc = l; });
        if (!lc) return;
        var gC = self.gramosDeLinea(lc) / (C.raciones || 1);
        self.ponerPesoReal(fecha, conjId, lg.i, gC - (1 - f) * gG);
        n++;
      });
      return n;
    },

    /* CERO ES UN PESO, NO UN BORRADO (Carlos, 8-nov-2026: «se olvidó poner las
       nueces en la receta»). `ponerPesoReal` nació para pesar la carne y usa el
       cero como «olvida mi corrección y vuelve a contar por el catálogo» — eso
       es lo que hacen sus botones «Reiniciar» y «Volver a la receta», y no se
       toca. Para decir «hoy ESTE ingrediente no lo puse» hace falta guardar un
       cero de verdad, y eso es lo que hace `ponerPesoDia`: `cant` null borra la
       corrección, cualquier número —el 0 incluido— la guarda. */
    ponerPesoReal: function (fecha, id, ingId, gramos) {
      var g = Math.round(gramos || 0);
      return this.ponerPesoDia(fecha, id, ingId, g > 0 ? g : null);
    },
    ponerPesoDia: function (fecha, id, ingId, cant) {
      var r = this.receta(id);
      if (!r) return false;
      var pesos = {}, vieja = this.fotoPlato(fecha, id);
      if (vieja && vieja.pesos) {
        Object.keys(vieja.pesos).forEach(function (k) { pesos[k] = vieja.pesos[k]; });
      }
      if (cant === null || cant === undefined) delete pesos[ingId];
      else pesos[ingId] = Math.max(0, Math.round(Number(cant) || 0));
      this.congelarPlato(fecha, id, true, Object.keys(pesos).length ? pesos : null);
      this.sellarDia(fecha);
      this.guardar("peso");
      return true;
    },

    TOMAS_Y_CAPRICHO: ["desayuno", "almuerzo", "comida", "merienda", "cena", "capricho"],

    congelarDia: function (fecha, rehacer) {
      var dia = this.estado.plan[fecha];
      if (!dia) return 0;
      var self = this, n = 0;
      this.TOMAS_Y_CAPRICHO.forEach(function (t) {
        (dia[t] || []).forEach(function (id) { if (self.congelarPlato(fecha, id, rehacer)) n++; });
      });
      return n;
    },

    /* EL CIERRE. Al arrancar, todo día ya pasado que no tenga foto la tiene. */
    congelarPasado: function () {
      var hoy = Util.hoyISO(), self = this, n = 0;
      Object.keys(this.estado.plan || {}).forEach(function (f) {
        if (f < hoy) n += self.congelarDia(f);
      });
      return n;
    },

    /* SE HA TOCADO UN DÍA. Lo que se acaba de poner se fotografía ya —si lo
       apuntas hoy, lo de hoy es lo que comiste—, lo que se ha quitado suelta su
       foto, y si el día ya había pasado queda la marca de «corregido a mano».
       Se llama DESPUÉS de cambiar el plan y ANTES de guardar. */
    /* EL SELLO, SOLO SI HA CAMBIADO ALGO (8-nov-2026). Sellaba el día cada vez
       que se entraba aquí, cambiara o no. Un sello nuevo con contenido viejo es
       exactamente lo que hace perder un día al juntar dos aparatos. Lo que sí
       cambie de verdad se sigue sellando: al guardar, `_sellarLoCambiado` mira
       las siete cosas que viven por día y sella las que se hayan movido. */
    tocarDia: function (fecha) {
      var dia = this.estado.plan[fecha];
      if (!dia) return;
      var self = this, dentro = {}, cambio = false;
      this.TOMAS_Y_CAPRICHO.forEach(function (t) {
        (dia[t] || []).forEach(function (id) { dentro[id] = 1; if (self.congelarPlato(fecha, id)) cambio = true; });
      });
      var d = this.estado.fotos && this.estado.fotos[fecha];
      if (d) {
        Object.keys(d).forEach(function (id) { if (!dentro[id]) { delete d[id]; cambio = true; } });
        if (!Object.keys(d).length) delete this.estado.fotos[fecha];
      }
      if (this.esPasado(fecha)) {
        if (!this.estado.corregido) this.estado.corregido = {};
        /* Con HORA, no solo el día (23-sep-2026). El desempate entre dos aparatos
           que corrigen el mismo día necesita más resolución que la fecha, y la
           cabecera sigue leyendo bien: coge los caracteres 8-9 y 5-6, que en
           "2026-09-23T12:31:07.000Z" siguen siendo el día y el mes. */
        this.estado.corregido[fecha] = new Date().toISOString();
        cambio = true;                 /* «corregido» no lo vigila el guardado */
      }
      if (cambio) this.sellarDia(fecha);
    },

    corregidoEl: function (fecha) { return (this.estado.corregido || {})[fecha] || null; },

    /* La hora en que este aparato tocó por última vez ese día: el ✓ de comido o
       una corrección. No es lo mismo que `corregido`, que además pinta el sello
       «Corregido a mano» en la cabecera y sólo vale para días pasados. */
    sellarDia: function (fecha) {
      if (!this.estado.selloDia) this.estado.selloDia = {};
      this.estado.selloDia[fecha] = new Date().toISOString();
    },
    selloDeDia: function (fecha) {
      var a = (this.estado.selloDia || {})[fecha] || "";
      var b = (this.estado.corregido || {})[fecha] || "";
      return a > b ? a : b;
    },

    /* sal total de un día del plan (por persona), con lo comido fuera estimado */
    /* `soloComido` (9-nov-2026). Carlos, el 17 de octubre: el día ponía 899 kcal
       —lo que tenía marcado— y al lado 8,32 g de sal, el 238 % del techo, que
       era la comida y la cena ENTERAS sin comer. La sal era la única suma del
       motor que no sabía distinguir lo planificado de lo comido: `nutrToma` y
       `nutrDia` tienen el interruptor desde siempre y aquí no estaba, porque la
       sal del día no pasa por ahí, tiene su propia suma (ver el comentario del
       pan de Susana, más abajo). Mismo agujero, mismo sitio.
       OJO AL USARLO: el planificador TIENE que seguir pidiendo el día entero.
       Si contase solo lo comido, por la mañana creería que queda margen y te
       metería un plato salado. Solo se pone a `true` donde se está juzgando lo
       que has comido: la nota del día y el panel del día. */
    salDia: function (fecha, soloComido) {
      var dia = this.estado.plan[fecha];
      if (!dia) return 0;
      var total = 0, self = this;
      ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (toma) {
        if (self.esFuera(fecha, toma)) {
          /* Igual que en las calorías: lo apuntado manda sobre la estimación. */
          var puestos = dia[toma] || [];
          if (puestos.length) {
            var gf = self.agrupar(puestos, fecha, toma);
            gf.orden.forEach(function (id) {
              if (soloComido && !self.estaComido(fecha, toma, id)) return;
              if (self.noMeCuenta(fecha, toma, id)) return;   /* tampoco fuera de casa */
              total += self.salEn(fecha, id) * self.factorPlato(fecha, toma, id, gf.veces[id]);
            });
            return;
          }
          if (soloComido && !self.fueraComido(fecha, toma)) return;
          var e = self.estimacionFuera(toma);
          if (e) total += e.sal;
          return;                                   // fuera no se cocina: nada más que sumar
        }
        var g = self.agrupar(dia[toma], fecha, toma);
        g.orden.forEach(function (id) {
          /* EL PAN DE SUSANA NO SUMA SU SAL (1-oct-2026). El filtro estaba en
             `nutrToma` —las calorías— y aquí no, porque la sal del día no pasa
             por ahí: tiene su propia suma. Medido: 3 rebanadas en comida y cena
             le metían 1,24 g de sal al día, el 62 % de su umbral ámbar, de pan
             que no se come él. El comentario de `duenoDe` decía que `nutrToma`
             era «por donde pasan todas las sumas del día»; no era verdad. */
          if (soloComido && !self.estaComido(fecha, toma, id)) return;
          if (self.noMeCuenta(fecha, toma, id)) return;
          total += self.salEn(fecha, id) * self.factorPlato(fecha, toma, id, g.veces[id]);
        });
      });
      /* Los caprichos cuentan SIEMPRE, igual que en las calorías: un capricho se
         apunta después de comerlo, así que pedirle además el visto sería pedir
         dos veces lo mismo. */
      (dia.capricho || []).forEach(function (id) { total += self.salEn(fecha, id); });
      return total;
    },

    semaforo: function (sal, fecha) {
      /* En un día de ruta el tope no se aplica: ese día se pierde más sodio
         sudando del que el tope permite comer. Ver TIPOS_DIA. */
      if (fecha && !this.fichaTipoDia(fecha).topeSal) return "libre";
      var c = this.estado.config;
      if (sal > c.limiteSal) return "rojo";
      if (sal > c.avisoSal) return "ambar";
      return "verde";
    },

    /* ---------- energía y macros ---------- */
    /* gramos que aporta una línea de ingrediente */
    gramosDeLinea: function (linea) {
      var ing = this.ingrediente(linea.i);
      if (!ing) return 0;
      return ing.u === "ud" ? (linea.c * (ing.pesoUd || 100)) : linea.c;
    },

    /* EL PESO REAL DE LA CARNE (7-oct-2026). Carlos: «es dejar todo como está,
       solo adaptar las calorías de mi ingesta a la carne real que he comido».
       Un entrecot o un solomillo no pesan lo que dice su ficha, y hasta hoy el
       plato contaba por el catálogo: medido, un entrecot de 230 g contado como
       los 180 de la receta son 101 kcal de menos EN UN SOLO PLATO.
       `pesos` es {idIngrediente: gramos POR RACIÓN} y sólo existe para un día y
       un plato concretos; vive dentro de la foto del plato, que ya se fusiona
       por día y ya está a salvo de los líos de sincronización. La RACIÓN no se
       toca: la despensa sigue gastando una, pese lo que pese. */
    gramosLineaCon: function (l, pesos, rec) {
      if (pesos && typeof pesos[l.i] === "number") {
        return pesos[l.i] * ((rec && rec.raciones) || 1);
      }
      return this.gramosDeLinea(l);
    },
    /* Las líneas de una receta cuyo ingrediente es de peso variable. Son las
       únicas que preguntan: once fichas de carnicería y pescadería. */
    lineasVariables: function (rec) {
      var self = this;
      return ((rec && rec.ing) || []).filter(function (l) {
        var g = self.ingrediente(l.i);
        return !!(g && g.pesoVar);
      });
    },
    /* Lo que pesó de verdad ese plato ese día, si se pesó. */
    pesosDe: function (fecha, id) {
      var f = this.fotoPlato(fecha, id);
      return (f && f.pesos) || null;
    },

    /* {k,p,g,h} POR RACIÓN de una receta */
    nutrReceta: function (rec, pesos) {
      var vacio = { k: 0, p: 0, g: 0, h: 0 };
      if (!rec) return vacio;
      /* UN CAPRICHO NO TIENE INGREDIENTES. Un helado de una heladería no se
         despieza: se sabe lo que pone más o menos y poco más. Así que puede
         traer sus valores puestos a mano, igual que `salManual` lleva haciendo
         desde siempre con la sal. Si están, mandan. */
      if (rec.nutrManual) {
        return { k: rec.nutrManual.k || 0, p: rec.nutrManual.p || 0,
                 g: rec.nutrManual.g || 0, h: rec.nutrManual.h || 0 };
      }
      var t = { k: 0, p: 0, g: 0, h: 0 }, self = this;
      (rec.ing || []).forEach(function (l) {
        var ing = self.ingrediente(l.i);
        if (!ing) return;
        var gr = self.gramosLineaCon(l, pesos, rec) / 100;
        t.k += gr * (ing.k || 0);
        t.p += gr * (ing.p || 0);
        t.g += gr * (ing.g || 0);
        t.h += gr * (ing.h || 0);
      });
      var r = rec.raciones || 1;
      return { k: t.k / r, p: t.p / r, g: t.g / r, h: t.h / r };
    },

    /* {k,p,g,h} de un día. soloComido = suma únicamente lo marcado como comido */
    /* {k,p,g,h} DE UNA SOLA TOMA. Sale de aquí y no de una cuenta aparte para
       que la suma de las cinco tomas dé EXACTAMENTE el total del día: `nutrDia`
       llama a esta función, así que no pueden separarse nunca aunque cambien las
       reglas de lo que cuenta. (Pedido por Carlos el 23-sep-2026: quería ver las
       calorías al lado del nombre de cada toma.) */
    nutrToma: function (fecha, toma, soloComido) {
      var dia = this.estado.plan[fecha];
      var t = { k: 0, p: 0, g: 0, h: 0 };
      if (!dia) return t;
      var self = this;
      if (self.esFuera(fecha, toma)) {
        /* SI SABES QUÉ COMISTE, MANDA LO QUE COMISTE. La estimación de «fuera
           de casa» está para cuando no lo sabes —una comida de trabajo, una
           boda—, no para tapar lo que sí puedes apuntar. Carlos, 22-sep-2026:
           una cena en el McDonald's se marca fuera Y se apunta el menú, y lo
           que tiene que contar es el menú.
           MARCAR «FUERA» DICE DONDE, NO QUE YA HAYAS COMIDO (Carlos,
           7-nov-2026: «imagina que hoy no como, que planeo comer fuera pero por
           algo no como... se quedaria marcado»). Hasta hoy lo de fuera contaba
           siempre en «solo lo comido», tambien en dias que no habian llegado, y
           las casillas de una cena de fuera no servian para nada: medido con su
           cena del 6, marcadas o desmarcadas daban las mismas 524 kcal. Ahora
           se comporta como una comida de casa: cuenta lo que esta marcado.
           Si hay platos apuntados mandan ellos y cada uno lleva su marca; si no
           hay ninguno, la estimacion de Ajustes cuenta cuando se marca la toma
           entera, con `marcarFueraComido`. En la vista de plan —sin
           `soloComido`— no cambia nada: sigue contando todo. */
        var puestos = dia[toma] || [];
        if (puestos.length) {
          var gf = self.agrupar(puestos, fecha, toma);
          gf.orden.forEach(function (id) {
            if (soloComido && !self.estaComido(fecha, toma, id)) return;
            if (self.noMeCuenta(fecha, toma, id)) return;   /* tampoco fuera de casa */
            var nn = self.nutrEn(fecha, id);
            var f = self.factorPlato(fecha, toma, id, gf.veces[id]);
            t.k += nn.k * f; t.p += nn.p * f; t.g += nn.g * f; t.h += nn.h * f;
          });
          return t;
        }
        if (soloComido && !self.fueraComido(fecha, toma)) return t;
        var e = self.estimacionFuera(toma);
        if (e) { t.k += e.k; t.p += e.p; t.g += e.g; t.h += e.h; }
        return t;
      }
      var g = self.agrupar(dia[toma], fecha, toma);
      g.orden.forEach(function (id) {
        if (soloComido && !self.estaComido(fecha, toma, id)) return;
        if (self.noMeCuenta(fecha, toma, id)) return;   /* el plato de Susana no son tus calorías */
        var n = self.nutrEn(fecha, id);
        var f = self.factorPlato(fecha, toma, id, g.veces[id]);
        t.k += n.k * f; t.p += n.p * f; t.g += n.g * f; t.h += n.h * f;
      });
      return t;
    },

    nutrDia: function (fecha, soloComido) {
      var dia = this.estado.plan[fecha];
      var t = { k: 0, p: 0, g: 0, h: 0 };
      if (!dia) return t;
      var self = this;
      ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (toma) {
        var x = self.nutrToma(fecha, toma, soloComido);
        t.k += x.k; t.p += x.p; t.g += x.g; t.h += x.h;
      });
      /* LOS CAPRICHOS CUENTAN SIEMPRE, también en «sólo lo comido». Un capricho
         se apunta DESPUÉS de comerlo —nadie planifica un helado de bar—, así que
         pedirle además el visto sería pedir dos veces lo mismo.
         Van fuera de `nutrToma` a propósito: no pertenecen a ninguna toma. */
      (dia.capricho || []).forEach(function (id) {
        var n = self.nutrEn(fecha, id);
        t.k += n.k; t.p += n.p; t.g += n.g; t.h += n.h;
      });
      return t;
    },

    /* UN CAPRICHO NUEVO, creado sobre la marcha y GUARDADO EN EL RECETARIO.
       Carlos eligió que los caprichos salieran del recetario, pero un helado de
       una heladería no está ahí. Así que la primera vez se escribe el nombre y
       las calorías y queda dentro, en el grupo «capricho»: la segunda vez ya se
       elige de la lista como cualquier otro plato. Al cabo de un mes el
       recetario sabe lo que te gusta sin que hayas tenido que catalogarlo. */
    /* UN INGREDIENTE SOLO, PUESTO COMO PLATO.
       Una manzana en el almuerzo, 30 g de pistachos en la merienda. Hasta hoy
       lo único que se podía apuntar sin receta era un capricho, y eso está mal
       para esto: el capricho es lo que te comiste fuera del plan y por eso NO
       se compra. Una manzana del almuerzo sí está planificada, así que cuenta
       en calorías, en macros y —la diferencia que importa— EN LA LISTA DE LA
       COMPRA.
       Queda guardado en el recetario, así que la segunda manzana ya está hecha.
       Y si ya existe uno igual, se reutiliza en vez de duplicarlo. */
    /* ¿ESTÁ ESTA RECETA USADA EN ALGÚN SITIO? Para saber si se puede borrar sin
       estropear nada: cualquier día del plan —pasado incluido, que ahí está lo
       que comiste— o la lista de fijos. (1-oct-2026, para poder tirar los
       «ingredientes solos» que salen de un dedazo.) */
    recetaEnUso: function (id) {
      var usada = false;
      (this.estado.config.fijos || []).forEach(function (f) { if (f.r === id) usada = true; });
      if (usada) return true;
      var plan = this.estado.plan || {};
      Object.keys(plan).forEach(function (f) {
        if (usada) return;
        ["desayuno", "almuerzo", "comida", "merienda", "cena", "capricho"].forEach(function (t) {
          if (usada) return;
          if ((plan[f][t] || []).indexOf(id) >= 0) usada = true;
        });
      });
      return usada;
    },

    crearSuelto: function (idIng, cant, tomas) {
      var g = this.ingrediente(idIng);
      cant = Number(cant);
      if (!g || !(cant > 0)) return null;
      cant = Math.round(cant * 100) / 100;

      var previo = null;
      this.estado.recetas.forEach(function (r) {
        if (previo || r.grupo !== "suelto" || (r.ing || []).length !== 1) return;
        if (r.ing[0].i === idIng && Math.abs(r.ing[0].c - cant) < 0.001) previo = r;
      });
      if (previo) {
        if (previo.borrada) { delete previo.borrada; this.guardar("suelto"); }
        return previo.id;
      }

      var nombre = g.n + " · " + Util.cantidadReceta(cant, g.u, g.pesoUd);
      var base = "solo_" + String(idIng).slice(0, 26) + "_" +
                 String(cant).replace(".", "_");
      var id = base, n = 2;
      while (this.receta(id)) { id = base + "_" + n; n++; }

      var t = (tomas && tomas.length) ? tomas.slice() : ["almuerzo", "merienda"];
      if (t.indexOf("almuerzo") < 0) t.push("almuerzo");
      if (t.indexOf("merienda") < 0) t.push("merienda");

      this.estado.recetas.push({
        id: id, n: nombre, tipo: t, grupo: "suelto",
        raciones: 1, min: 0, tools: ["sin-cocinar"],
        llevable: true,
        ing: [{ i: idIng, c: cant }],
        pasos: ["Tal cual, sin preparar nada."],
        trucos: [], nota: "Ingrediente solo. Cuenta para la lista de la compra.",
        editado: true
      });
      this.guardar("suelto");
      return id;
    },

    /* PASAR UN CAPRICHO A INGREDIENTE SOLO.
       Se convierte EN SU SITIO, conservando el id, y eso no es un detalle: los
       días en los que ya lo tenías apuntado siguen apuntando a él. Si se
       borrara y se creara otro, esos días se quedarían con un plato fantasma.

       Al dejar de ser capricho gana lo que un capricho no tiene: ingredientes
       de verdad, así que a partir de aquí cuenta macros y entra en la lista de
       la compra. Y pierde las calorías escritas a mano, que ya las calcula el
       ingrediente. */
    pasarASuelto: function (idReceta, idIng, cant) {
      var r = this.receta(idReceta), g = this.ingrediente(idIng);
      cant = Number(cant);
      if (!r || !g || !(cant > 0)) return false;
      r.grupo = "suelto";
      r.tipo = ["almuerzo", "merienda"];
      r.ing = [{ i: idIng, c: Math.round(cant * 100) / 100 }];
      r.raciones = r.raciones || 1;
      r.min = 0;
      r.tools = ["sin-cocinar"];
      r.llevable = true;
      r.pasos = ["Tal cual, sin preparar nada."];
      r.nota = "Ingrediente solo. Cuenta para la lista de la compra.";
      r.editado = true;
      delete r.nutrManual;
      delete r.salManual;
      this.guardar("suelto");
      return true;
    },

    /* A QUÉ INGREDIENTE SE PARECE ESTE NOMBRE.
       Sirve para rellenar solo la pantalla de ordenar caprichos: «Pistachos»
       encuentra «Pistachos crudos» sin que él tenga que buscarlo. No acierta
       siempre, y por eso lo que propone se ve y se puede cambiar antes de
       aplicar nada. */
    pareceIngrediente: function (nombre) {
      var n = String(nombre || "").toLowerCase()
        .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
        .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u");
      if (!n) return null;
      var mejor = null, mejorLargo = 0;
      this.estado.ingredientes.forEach(function (g) {
        var m = String(g.n).toLowerCase()
          .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
          .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u");
        /* Se comparan palabras de 4 letras o más: «de», «sin» o «con» casarían
           media despensa con cualquier cosa. */
        m.split(/[^a-z0-9]+/).forEach(function (p) {
          if (p.length < 4 || p.length <= mejorLargo) return;
          if (n.indexOf(p) >= 0) { mejor = g.id; mejorLargo = p.length; }
        });
        n.split(/[^a-z0-9]+/).forEach(function (p) {
          if (p.length < 4 || p.length <= mejorLargo) return;
          if (m.indexOf(p) >= 0) { mejor = g.id; mejorLargo = p.length; }
        });
      });
      return mejor;
    },

    crearCapricho: function (nombre, kcal) {
      nombre = String(nombre || "").trim();
      kcal = Math.round(Number(kcal) || 0);
      if (!nombre || kcal <= 0) return null;
      var base = "cap_" + nombre.toLowerCase()
        .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
        .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u").replace(/ñ/g, "n")
        .replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32);
      var id = base, n = 2;
      while (this.receta(id)) { id = base + "_" + n; n++; }
      this.estado.recetas.push({
        id: id, n: nombre, tipo: ["capricho"], grupo: "capricho",
        raciones: 1, min: 0, ing: [],
        /* Sin macros: de un capricho se sabe lo que engorda, no cómo se reparte.
           Inventarlos sería peor que dejarlos en blanco. */
        nutrManual: { k: kcal, p: 0, g: 0, h: 0 },
        salManual: 0,
        nota: "Capricho apuntado a mano. Las calorías son las que pusiste tú."
      });
      this.guardar("capricho");
      return id;
    },

    /* ══════════ LA NOTA DEL DÍA ══════════
       Cierra un día ya vivido: lo previsto contra lo conseguido, en un número
       del 0 al 100 y un signo. Carlos, 21-sep-2026: «ponderado, que la sal y la
       proteína no sean muy castigadores a no ser que sea un consumo excesivo
       excesivo». Así que:

       · MANDAN LAS CALORÍAS. Son el 100 de partida. Dentro del margen de holgura
         —el mismo 10 % que ya usa el resto de la app— la nota no baja nada: un
         día no se estropea por comer doce calorías de más. A partir de ahí se
         pierden 3 puntos por cada punto porcentual de desvío, así que un día un
         20 % desviado se queda en 70 y hace falta irse al 43 % para llegar a 0.
         Da igual el lado: quedarse corto adelgaza igual de mal que pasarse.

       · LA PROTEÍNA SÓLO RESTA SI EL DÍA SE QUEDA CORTO DE VERDAD, por debajo
         del 80 % del objetivo, y como mucho quita 15 puntos. Pasarse no resta
         nada: no es un problema.

       · LA SAL SÓLO RESTA POR ENCIMA DEL TECHO ROJO (4 g), no del aviso ámbar.
         El aviso está para mirarlo, no para castigar; el techo es el que
         significa «hoy te has pasado». Como mucho, otros 15 puntos.

       Los dos juntos no pueden bajar la nota más de 30 puntos: un día que cuadra
       en calorías nunca suspende por la sal.

       `motivos` devuelve en palabras qué la bajó, que es lo que hace que la nota
       sirva para algo. Un número sin explicación no se corrige. */
    notaDia: function (fecha) {
      var objetivo = this.objetivoDelDia(fecha);
      var comido = this.nutrDia(fecha, true);
      if (!objetivo || !comido.k) return null;

      var c = this.estado.config;
      var obj = this.objetivosMacros(fecha);
      var motivos = [];

      // ---- calorías ----
      var desvio = Math.abs(comido.k - objetivo) / objetivo * 100;
      var holgura = c.margenKcal || 10;
      var nota = 100;
      if (desvio > holgura) {
        nota -= (desvio - holgura) * 3;
        motivos.push((comido.k > objetivo ? "te pasaste " : "te quedaste ") +
                     Math.round(Math.abs(comido.k - objetivo)) + " kcal");
      }

      // ---- proteína: sólo si falta de verdad ----
      var pctProt = obj.p ? comido.p / obj.p * 100 : 100;
      if (pctProt < 80) {
        var castigoP = Math.min(15, (80 - pctProt) * 0.7);
        nota -= castigoP;
        motivos.push("poca proteína (" + Math.round(comido.p) + " de " + obj.p + " g)");
      }

      // ---- sal: sólo por encima del techo ----
      var sal = this.salDia(fecha, true);   /* lo comido, igual que las kcal de arriba */
      var techo = c.limiteSal || 4;
      if (this.fichaTipoDia(fecha).topeSal && sal > techo) {
        var castigoS = Math.min(15, (sal - techo) * 8);
        nota -= castigoS;
        motivos.push("sal por encima del techo (" + Util.sal(sal) + ")");
      }

      nota = Math.max(0, Math.min(100, Math.round(nota)));
      return {
        nota: nota,
        signo: nota >= 80 ? "+" : (nota >= 55 ? "~" : "\u2212"),
        clase: nota >= 80 ? "bien" : (nota >= 55 ? "regular" : "mal"),
        objetivo: Math.round(objetivo),
        comido: Math.round(comido.k),
        motivos: motivos
      };
    },

    /* UN INGREDIENTE PROPUESTO POR UNA IA, metido en la despensa.
       Llega de `+ Con una IA` cuando la receta usa algo que Carlos no tenía:
       nombre, unidad y los valores por 100 g. Se guarda igual que uno creado a
       mano —se puede corregir después en Despensa—, con la marca `de: "ia"` por
       si algún día quiere repasarlos todos de una vez: son los únicos valores
       del catálogo que no ha mirado él. */
    crearIngredienteIA: function (d) {
      if (!d || !d.n) return null;
      var nombre = String(d.n).trim().slice(0, 60);
      if (!nombre) return null;
      var base = nombre.toLowerCase()
        .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
        .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u").replace(/ñ/g, "n")
        .replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
      if (!base) return null;
      var id = base, n = 2;
      while (this.ingrediente(id)) { id = base + "_" + n; n++; }
      function num(v, def) { var x = parseFloat(v); return isNaN(x) ? def : x; }
      var u = (d.u === "ml" || d.u === "ud") ? d.u : "g";
      var ing = {
        id: id, n: nombre, cat: String(d.cat || "Despensa").slice(0, 30), u: u,
        sal: num(d.sal, 0), k: num(d.k, 0), p: num(d.p, 0),
        g: num(d.g, 0), h: num(d.h, 0),
        de: "ia"
      };
      if (u === "ud") ing.pesoUd = num(d.pesoUd, 100);
      this.estado.ingredientes.push(ing);
      this.guardar("ingrediente");
      return id;
    },

    /* LO QUE HAS CREADO O CORREGIDO TÚ.
       Es exactamente lo que sube a `datos/nuevos.js` del repositorio público:
       los ingredientes y recetas que no venían en el catálogo grande, más los
       que venían pero has corregido (`editado`) y los que propuso una IA
       (`de:"ia"`). Nada más: el plan, la despensa, las medidas y el peso viajan
       aparte, al repositorio privado, por `github.js`. */
    canon: canon,

    novedades: function () {
      var base = SEMILLA_BASE || { ing: {}, rec: {} };
      /* Es tuyo si no venía en el catálogo grande, o si venía y lo has cambiado.
         Lo segundo se mira COMPARANDO, no por la marca `editado`: si no, un
         ingrediente que corregiste hace meses y que ya absorbí en el catálogo
         seguiría subiendo una copia idéntica para siempre. */
      function esqConj(c) {
        var o = { p: c.p, g: c.g };
        if (c.g2) o.g2 = c.g2;
        if (c.s) o.s = c.s;
        if (c.x) o.x = c.x;
        return o;
      }
      function mio(x, dic) {
        if (!x || !x.id) return false;
        var base = dic[x.id];
        if (base === undefined) return true;
        return canon(x) !== base;
      }
      return {
        ingredientes: (this.estado.ingredientes || []).filter(function (x) { return mio(x, base.ing); }),
        /* Un plato + guarnición viaja en ESQUELETO: el otro aparato lo rehace
           con sus recetas al abrirlo (`armarConjunto`). Entero pesaría lo que
           sus fichas juntas, y el estado tiene tope.
           EL ESQUELETO LLEVA LAS CUATRO PIEZAS (27-dic-2026): antes copiaba solo
           `p` y `g`, así que un plato con aderezo PERDÍA la salsa al viajar entre
           el PC y el móvil. Ninguno de los platos montados de hoy lleva salsa, así
           que nunca llegó a morder; con la segunda guarnición habría pasado igual
           y esa sí se va a usar. */
        recetas: (this.estado.recetas || []).filter(function (x) { return mio(x, base.rec) && !x.borrada; })
          .map(function (x) {
            return x.conj ? { id: x.id, conj: esqConj(x.conj), oculta: true, editado: true,
                              n: x.n, tipo: [], grupo: "", raciones: 1, ing: [], pasos: [] } : x;
          })
      };
    },

    /* ---------- LO QUE COMISTE DE VERDAD, EN CANTIDAD ----------
       Al planificar se pone la ración estándar, que es lo razonable. Pero el
       plátano pesó 104 g y las nueces fueron 20: son 79 kcal de diferencia en un
       solo picoteo, y en una semana de almuerzos eso es medio día de déficit.

       La corrección SUSTITUYE la aportación entera de ese plato en esa toma,
       también si estaba puesto dos veces: has dicho exactamente cuánto comiste.
       Y no toca la lista de la compra: compraste un plátano entero, no 104 g. */

    /* En qué se mide la corrección: un producto de un solo ingrediente se corrige
       en gramos o mililitros; una receta de varias cosas, en raciones, porque
       nadie pesa cada ingrediente de unas lentejas. */
    /* ---------- EN QUÉ SE MIDE UNA RACIÓN (1-oct-2026) ----------
       Normalmente, si la receta es un solo ingrediente, se mide en lo que se
       mida ese ingrediente: 15 g de almendra se apuntan en gramos de almendra.
       Pero hay recetas donde eso es FALSO y engaña, y hoy pasó:

         «Agua con gas de limón · 750 ml» lleva UN ingrediente, 44 ml de
         concentrado. Al marcarla, la casilla pedía mililitros y Carlos escribió
         750 —el vaso, que es lo que se bebe y lo que dice el nombre—. La app
         entendió 750 ml DE SIROPE y le puso 3,00 g de sal en el día en vez de
         0,18: 2,87 g fantasma, de los 7,91 que marcaba.

       No era culpa suya: el nombre decía 750 y la casilla pedía otra cosa. Así
       que una receta puede declarar `medida: {c, u}` —«esto se mide en 750 ml de
       bebida»— y entonces manda eso. Vale para cualquier receta cuya ración no
       sea el peso de su ingrediente: un concentrado, un sobre que se disuelve,
       un caldo. Y media botella son 375: el factor sale solo. */
    unidadReal: function (rec) {
      if (rec && rec.medida && rec.medida.u) return rec.medida.u;
      if (!rec || (rec.ing || []).length !== 1) return "rac";
      var g = this.ingrediente(rec.ing[0].i);
      if (!g) return "rac";
      return g.u === "ml" ? "ml" : "g";
    },

    /* Lo previsto, en esa misma unidad. */
    cantidadPrevista: function (rec) {
      if (rec && rec.medida && rec.medida.u && rec.medida.c > 0) return rec.medida.c;
      if (this.unidadReal(rec) === "rac") return 1;
      return this.gramosDeLinea(rec.ing[0]);
    },

    cantidadReal: function (fecha, toma, recetaId) {
      var d = this.estado.real && this.estado.real[fecha];
      var t = d && d[toma];
      return (t && t[recetaId]) || null;
    },

    ponerCantidadReal: function (fecha, toma, recetaId, c) {
      if (!this.estado.real) this.estado.real = {};
      var r = this.estado.real;
      if (c === null || !(Number(c) >= 0)) {
        if (r[fecha] && r[fecha][toma]) {
          delete r[fecha][toma][recetaId];
          if (!Object.keys(r[fecha][toma]).length) delete r[fecha][toma];
          if (!Object.keys(r[fecha]).length) delete r[fecha];
        }
      } else {
        if (!r[fecha]) r[fecha] = {};
        if (!r[fecha][toma]) r[fecha][toma] = {};
        r[fecha][toma][recetaId] = { c: Number(c), u: this.unidadReal(this.receta(recetaId)) };
      }
      /* SELLAR EL DÍA (7-oct-2026): sin esto, una corrección de «lo que comí
         de verdad» no pasaba por el guardián de días al sincronizar, y
         quitarla no viajaba. Misma familia que `gastado`. */
      this.ultimoReajuste = this.reajustarGasto(fecha, toma, recetaId);
      this.sellarDia(fecha);
      this.guardar("real");
    },

    /* POR CUÁNTO SE MULTIPLICA ese plato en ese día. Sin corrección, por las
       veces que esté puesto. Con corrección, por lo que diga la corrección, que
       ya es el total. */
    /* ---------- DE QUIÉN ES EL PLATO (30-sep-2026) ----------
       Carlos: «mi pan es 1/2 de panecillo sin sal de mercadona y cuenta en las
       calorías. Susana toma 3 tostadas pan tostado de Mercadona y no cuenta para
       las calorías».

       Una receta puede llevar `dueno`:
         "yo"    el plato es suyo: se compra UNA ración aunque comáis dos, y cuenta.
         "ella"  el plato es de Susana: se compra UNA ración, SALE de la despensa
                 igual que cualquier otra cosa, y NO cuenta en sus calorías ni en
                 su sal. Solo se pone los días que ella come.
         (nada)  es de los dos: se compra por comensales y cuenta una ración.

       El yogur con copos es el tercer caso y por eso ya funcionaba bien: la compra
       pide dos y las calorías cuentan una. El pan era el que fallaba por los dos
       lados. Ver `claude/cada-uno-come-su-pan.md`.

       OJO, LA DISTINCIÓN QUE IMPORTA: esto NO se resuelve en `factorPlato`. Ese
       factor lo usan también el compromiso de despensa y el descuento al marcar
       comido, y el pan de Susana SÍ sale de la despensa: si allí valiera cero, el
       stock contaría pan que ya os habéis comido. Lo que no cuenta son sus
       calorías y su sal, y eso se filtra en DOS sitios, no en uno: `nutrToma`
       para las calorías y `salDia` para la sal. Este comentario decía «nutrToma,
       que es por donde pasan todas las sumas del día» y era falso: la sal tiene
       su propia suma y durante un día entero contó la de ella (1-oct-2026). */
    duenoDe: function (recetaId) {
      var rec = typeof recetaId === "string" ? this.receta(recetaId) : recetaId;
      return (rec && rec.dueno) || "";
    },
    /* ¿Este plato se lo come otro? Entonces no suma en TUS números. */
    esDeOtro: function (recetaId) {
      var d = this.duenoDe(recetaId);
      return !!d && d !== "yo";
    },

    /* ---------- «ESTO NO ME CUENTA», PLATO A PLATO (1-oct-2026) ----------
       Carlos: «cervezas son cosas que bebe Susana y puedo apuntar pero las
       calorías no me cuentan».

       El dueño de la receta (`dueno`) sirve para lo que es SIEMPRE de uno —su
       panecillo, el pan tostado de ella— y hay que escribirlo en la ficha. Esto
       es lo otro: una cerveza es de ella HOY, y mañana a lo mejor te la tomas
       tú. Se marca en el día y en la toma, no en la receta, y hace lo mismo que
       el dueño: no suma calorías ni sal, pero se compra y sale de la despensa
       para una persona, porque alguien se la bebe. */
    /* ---------- QUIÉN SE LO COME: UN SOLO SELECTOR POR PLATO (v378, 3-oct-2026) ----------
       Carlos, después de ver el botón «solo yo»: «en cada plato añadido poder
       elegir: los dos, solo yo, solo Susana… que elija quién ha comido; todo
       anula todas las reglas anteriores. Si solo hay un comensal se resta una,
       si hay dos, dos; y solo suma para mí lo de los dos y solo Carlos. No
       hacen falta botones de solo yo, reglas de cuenta para uno y cuenta para
       otro, y todos los ingredientes se tratan igual».

       Así que hay UNA marca por plato, toma y día: `plan[f].quien[toma][id]`,
       con "dos", "carlos" o "susana". Lo que diga manda sobre todo:
         dos     → se compra y se descuenta por los comensales de la toma; cuenta
         carlos  → para uno; cuenta
         susana  → para uno; NO cuenta (ni calorías ni sal)
       Sin marca, el plato arranca en su habitual (decidido con él): «dos»,
       salvo lo que la ficha dice que es de uno (`dueno`: su pan → carlos, el pan
       de ella → susana). Es sólo el punto de partida; el selector lo cambia.

       Las marcas viejas (`ajenos`, `mios`, `soloYo`) se traducen al abrir: ver
       `reparar`. Las funciones viejas siguen existiendo como atajos hacia ésta,
       para que nada que las llame se rompa. */
    QUIEN: ["dos", "carlos", "susana"],
    quienHabitual: function (recetaId) {
      var d = this.duenoDe(recetaId);
      return d === "yo" ? "carlos" : (d ? "susana" : "dos");
    },
    quienDe: function (fecha, toma, recetaId) {
      var d = this.estado.plan[fecha];
      var q = d && d.quien && d.quien[toma] && d.quien[toma][recetaId];
      return q || this.quienHabitual(recetaId);
    },
    ponerQuien: function (fecha, toma, recetaId, q) {
      this._quien(fecha, toma, recetaId, q);
      this.ultimoReajuste = this.reajustarGasto(fecha, toma, recetaId);
    },
    _quien: function (fecha, toma, recetaId, q) {
      var d = this.asegurarDia(fecha);
      if (q && this.QUIEN.indexOf(q) < 0) return;
      if (!q || q === this.quienHabitual(recetaId)) {
        /* volver a lo habitual es quitar la marca: el día queda limpio */
        if (d.quien && d.quien[toma]) {
          delete d.quien[toma][recetaId];
          if (!Object.keys(d.quien[toma]).length) delete d.quien[toma];
          if (!Object.keys(d.quien).length) delete d.quien;
        }
        return;
      }
      if (!d.quien) d.quien = {};
      if (!d.quien[toma]) d.quien[toma] = {};
      d.quien[toma][recetaId] = q;
    },
    /* Los atajos de antes, ya sobre el selector. */
    marcarAjeno: function (fecha, toma, receta, si) { this.ponerQuien(fecha, toma, receta, si ? "susana" : null); },
    esAjeno: function (fecha, toma, receta) { return this.quienDe(fecha, toma, receta) === "susana"; },
    marcarMio: function (fecha, toma, receta, si) { this.ponerQuien(fecha, toma, receta, si ? "carlos" : null); },
    esMio: function (fecha, toma, receta) { return this.quienDe(fecha, toma, receta) === "carlos"; },
    marcarSoloYo: function (fecha, toma, receta, si) { this.ponerQuien(fecha, toma, receta, si ? "carlos" : null); },
    esSoloYo: function (fecha, toma, receta) { return this.quienDe(fecha, toma, receta) === "carlos"; },

    /* ¿Suma este plato a TUS números? Sólo «los dos» y «solo Carlos». */
    noMeCuenta: function (fecha, toma, receta) {
      if (!fecha || !toma) return this.esDeOtro(receta);
      return this.quienDe(fecha, toma, receta) === "susana";
    },
    /* Para cuántos se compra y se descuenta: los comensales de la toma si es de
       los dos; uno si es de uno solo, sea quien sea. */
    comensalesDePlato: function (rec, personas, fecha, toma) {
      var id = rec && rec.id ? rec.id : rec;
      if (!fecha || !toma) return this.duenoDe(rec) ? 1 : personas;
      return this.quienDe(fecha, toma, id) === "dos" ? personas : 1;
    },

    factorPlato: function (fecha, toma, recetaId, veces) {
      var real = this.cantidadReal(fecha, toma, recetaId);
      if (!real) return veces || 1;
      var rec = this.receta(recetaId);
      if (!rec) return veces || 1;

      /* ========== LA CORRECCIÓN Y LA RECETA TIENEN QUE HABLAR LA MISMA LENGUA
         (1-oct-2026, después de que la app enseñara 64.000 kcal) ==========

         Aquí se multiplica el plato por lo que de verdad comiste. Si la receta se
         mide en RACIONES, el factor es ese número tal cual; si se mide en gramos,
         es gramos partido por los gramos previstos. El fallo estaba en que nadie
         comprobaba que las dos cosas fueran lo mismo: unas fichas se publicaron
         sin ingredientes, `unidadReal` no supo en qué se miden y contestó
         «raciones», y entonces los 400 ml apuntados de leche se tomaron como 400
         RACIONES. 160 kcal × 400 = 64.000. Lo mismo con 15 g de almendra: 1.394.

         Dos guardias, y las dos son baratas: una receta sin ingredientes no
         multiplica nada, y una corrección en gramos no se usa jamás como si
         fuera un número de raciones. Ante la duda, el factor son las veces que
         está puesto el plato, que es lo que siempre fue antes de corregir. */
      if (!(rec.ing || []).length) return veces || 1;
      var uni = this.unidadReal(rec);
      if ((real.u === "rac") !== (uni === "rac")) return veces || 1;
      if (uni === "rac") return real.c;
      var prev = this.cantidadPrevista(rec);
      return prev > 0 ? (real.c / prev) : (veces || 1);
    },

    /* Los ids de una toma agrupados: { rid: veces }. Lo usan las sumas del día
       para poder aplicar un factor por PLATO y no por cada repetición. */
    agrupar: function (lista, fecha, toma) {
      var m = {}, orden = [], self = this;
      (lista || []).forEach(function (id) {
        if (m[id] === undefined) { m[id] = 0; orden.push(id); }
        m[id]++;
      });
      /* MEDIA RACIÓN (v494): con día y toma, un plato marcado a media cuenta
         medio menos. Sin día ni toma, las veces de siempre. */
      if (fecha && toma) orden.forEach(function (id) { if (self.esMedia(fecha, toma, id)) m[id] -= 0.5; });
      return { veces: m, orden: orden };
    },

    /* ================= MEDIA RACIÓN (8-oct-2026, v494) =================
       Carlos: «además del más que dobla ración, poner un menos que baja a la
       mitad la ración». Para poner en una cena media de unas tostas y media de
       otras. Se guarda en el DÍA, como `quien`: `plan[f].medias[toma] = [ids]`,
       y viaja con él al sincronizar. Significa «la última ración de este plato
       es media»: puesto una vez cuenta ½, dos veces 1½. */
    esMedia: function (fecha, toma, recetaId) {
      var d = this.estado.plan[fecha];
      return !!(d && d.medias && d.medias[toma] && d.medias[toma].indexOf(recetaId) >= 0);
    },
    ponerMedia: function (fecha, toma, recetaId, si) {
      var d = this.estado.plan[fecha];
      if (!d) return;
      if (si) {
        if (!d.medias) d.medias = {};
        if (!d.medias[toma]) d.medias[toma] = [];
        if (d.medias[toma].indexOf(recetaId) < 0) d.medias[toma].push(recetaId);
      } else if (d.medias && d.medias[toma]) {
        d.medias[toma] = d.medias[toma].filter(function (x) { return x !== recetaId; });
        if (!d.medias[toma].length) delete d.medias[toma];
        if (!Object.keys(d.medias).length) delete d.medias;
      }
      this.ultimoReajuste = this.reajustarGasto(fecha, toma, recetaId);
    },
    /* Raciones puestas de un plato en una toma: las veces, menos media si toca. */
    racionesPuestas: function (fecha, toma, recetaId, veces) {
      var v = veces || 1;
      return this.esMedia(fecha, toma, recetaId) ? Math.max(0.5, v - 0.5) : v;
    },

    /* ================= LA DESPENSA CON CANTIDADES =================
       Tres números, y solo el primero se guarda:

         STOCK        lo que hay en casa ahora mismo.
         COMPROMETIDO lo que piden los platos ya planificados de hoy en adelante
                      y todavía sin comer. NO SE GUARDA, SE CALCULA.
         LIBRE        stock − comprometido. Es lo único que se puede planificar.

       Que el compromiso no se guarde es la decisión que sostiene todo esto.
       Guardarlo obligaría a acordarse de devolverlo en cinco sitios —al borrar un
       plato, al cambiar de día, al marcar la toma como fuera, al vaciar la semana,
       al cambiar la cantidad— y el día que uno de los cinco fallara, el número
       empezaría a mentir sin avisar. Calculándolo no hay nada que devolver.

       El stock NO BLOQUEA NADA. Sugiere. Nunca impide planificar algo. */

    /* ============ DÓNDE ESTÁ EN LA CASA: ZONAS Y ESTANTES ============
       La sección del supermercado es la ruta de la tienda y sirve para la lista
       de la compra. Esto es otra cosa: el recorrido de SU cocina, y lo dictó él
       el 24-sep-2026 después de colocar las 209 fichas una a una.

       Tres zonas, y el orden es el orden en que se recorren. Dentro de cada una,
       los estantes en el orden en que se miran.

       POR QUÉ NO SE DEDUCE NADA. Hasta hoy el sitio salía de la sección del
       súper, y por eso los seis pescados congelados estaban fichados en la
       nevera. Se intentó afinar con subgrupos y Carlos lo tumbó con dos frases:
       «las salsas están en la nevera» y «lácteos hay en nevera y la leche en
       brick en el armario». O sea que los lácteos van a la nevera MENOS el
       brick, y las salsas a la despensa MENOS cuando están abiertas. Eso no es
       una categoría: es cómo está montada su cocina.

       Lo midió el reparto que hizo: de las 209 que yo había deducido, me
       corrigió 43 —el 21 %—, y los fallos no eran al azar. TODO lo que falla es
       lo que se abre: la mermelada cerrada es despensa y abierta es puerta de
       nevera; el brick de leche justo al revés.

       Así que una ficha sin `sitio` escrito NO SE COLOCA SOLA: va a Pendiente.
       Es lo que él pidió — «cualquier ingrediente nuevo debe aparecer en
       pendiente» — y es más honrado que inventarle un estante. */
    ZONAS: [
      { k: "nevera", n: "Nevera", estantes: [
        { k: "puerta",     n: "Puerta" },
        { k: "est_arriba", n: "Estante arriba" },
        { k: "est_abajo",  n: "Estante abajo" },
        { k: "cajones",    n: "Cajones" },
        /* EL ESTANTE «CARNE» SE RETIRA (Carlos, 1-oct-2026): «Carne pasa todo a
           Estante arriba y desaparece». Nació el 25-sep para que las catorce
           fichas de carnicería, que no tenían sitio, salieran en algún pase. Ya
           están colocadas en «Estante arriba», que es donde están de verdad en
           su nevera, y el estante se quedó vacío: un estante vacío en el pase es
           una pregunta de más cada vez. Lo que quede marcado con el estante
           viejo se pasa solo a «Estante arriba» al abrir la app, ver más abajo. */
        { k: "frutero",    n: "Frutero" },
        { k: "congelador", n: "Congelador" }
      ] },
      { k: "despensa", n: "Despensa", estantes: [
        { k: "esencial",  n: "Esencial" },
        { k: "conserva",  n: "Conserva" },
        { k: "panaderia", n: "Panadería" },
        { k: "aperitivo", n: "Aperitivo" },
        { k: "bases",     n: "Bases" },
        /* Desayuno y Postres, en uno (Carlos, 4-oct-2026). La clave sigue
           siendo "desayuno"; lo que aún diga "postres" se lee como aquí. */
        { k: "desayuno",  n: "Desayuno y postres" },
        { k: "bebida",    n: "Bebida" }
      ] },
      { k: "alacena", n: "Alacena", estantes: [
        { k: "sports",   n: "Sports" },
        { k: "basicos",  n: "Básicos" },
        { k: "especias", n: "Especias" },
        { k: "otros",    n: "Otros" }
      ] },

      /* HOGAR ES UNA ZONA MÁS (25-sep-2026). Carlos: «Hogar es una nueva
         localización con 4 estantes y se pasa y se borra con la lista».

         Tiene razón y es lo que faltaba para que el ciclo sea UNO: dar la
         vuelta a la casa es dar la vuelta a la casa entera, y el armario de la
         limpieza está en la casa. Tenerlo en una pestaña aparte obligaba a
         acordarse de ir, y lo que no se recuerda no se hace.

         `soloHogar` marca la zona para que no se ofrezca como sitio donde
         colocar comida: en Limpieza no va un yogur. Y `hogar` en cada estante
         dice de qué apartado de `hogarLista` saca sus fichas, porque aquí no
         hay ingredientes: hay bayetas.

         La diferencia con los demás estantes es la pregunta. En los otros es
         «cuánto hay»; aquí es «me falta o no», y lo que contestes va derecho a
         la lista de la compra. */
      { k: "hogar", n: "Hogar", soloHogar: true, estantes: [
        { k: "hog_limpieza", n: "Limpieza",         hogar: "Limpieza" },
        { k: "hog_menaje",   n: "Menaje de cocina", hogar: "Menaje" },
        { k: "hog_aseo",     n: "Aseo",             hogar: "Aseo" },
        { k: "hog_mascota",  n: "Mascota",          hogar: "Mascota" }
      ] }
    ],

    /* De qué apartado de Hogar es este estante, o null si es de comida. */
    catHogarDe: function (k) {
      var cat = null;
      this.ZONAS.forEach(function (z) {
        z.estantes.forEach(function (e) { if (e.k === k && e.hogar) cat = e.hogar; });
      });
      return cat;
    },
    /* Las fichas de Hogar de un estante, ordenadas. */
    hogarDeEstante: function (k) {
      var cat = this.catHogarDe(k);
      if (!cat) return null;
      /* En el orden de casa (4-oct-2026): el que Carlos pone en Hogar con las
         flechas o arrastrando. Lo que no ha colocado va al final, por nombre. */
      return this.ordenarComoEnCasa(k, (this.estado.hogarLista || [])
        .filter(function (x) { return !x.oculta && x.cat === cat; }));
    },

    /* La lista plana de estantes, que es lo que usan el stock y la pasada.
       `SITIOS` conserva el nombre de antes para no tocar lo que ya lo pedía. */
    get SITIOS() {
      if (this._sitiosPlanos) return this._sitiosPlanos;
      var out = [];
      this.ZONAS.forEach(function (z) {
        z.estantes.forEach(function (e) {
          out.push({ k: e.k, n: e.n, zona: z.k, zonaN: z.n, cats: [] });
        });
      });
      this._sitiosPlanos = out;
      return out;
    },
    zonaDe: function (estante) {
      var z = null;
      this.ZONAS.forEach(function (Z) {
        Z.estantes.forEach(function (e) { if (e.k === estante) z = Z; });
      });
      return z;
    },

    /* ================= EL ORDEN DE LA COMPRA =================
       Carlos, 29-sep-2026: «cuando me presentas la lista, has de presentarme
       lista por tienda y zona (en Mercadona las seis que dijimos) y ahí puedo en
       cada zona yo ordenar los productos como están en la lista de la compra de
       Mercadona».

       NO es el orden de casa. El de casa es cómo está colocada su nevera; éste
       es el orden en que están los productos en SU lista de Mercadona, que se
       llena según los va añadiendo y que él no puede reordenar allí. Así que se
       reordena aquí hasta que las dos coincidan, y entonces comprar es bajar por
       la lista sin buscar nada.

       Va por TIENDA + ZONA porque ésas son sus listas: Nevera, Despensa,
       Alacena, Hogar, Aseo y Menaje cocina.

       LO NUEVO VA ARRIBA, no abajo: «los productos nuevos se pondrán al
       principio de la lista en Mercadona». Un producto que todavía no está
       ordenado sale el primero, que es justo donde Mercadona lo pone. */
    claveCompra: function (tienda, zonaK) {
      return String(tienda || "?") + "|" + String(zonaK || "?");
    },

    zonaDeIngrediente: function (id) {
      var s = this.sitioDe(id);
      if (!s) return null;
      var z = this.zonaDe(s);
      return z ? z.k : null;
    },

    posEnCompra: function (clave, id) {
      var l = (this.estado.ordenCompra || {})[clave] || [];
      var i = l.indexOf(id);
      return i < 0 ? -1 : i;        /* lo que no está ordenado, arriba */
    },

    ordenarComoEnCompra: function (clave, lista) {
      var self = this;
      return lista.slice().sort(function (a, b) {
        var pa = self.posEnCompra(clave, a.id), pb = self.posEnCompra(clave, b.id);
        if (pa !== pb) return pa - pb;
        return String(a.nombre || a.n || "").localeCompare(String(b.nombre || b.n || ""));
      });
    },

    /* Subir (-1) o bajar (1) dentro de su lista de la tienda. `ids` es la lista
       tal y como se está viendo en pantalla: así lo que se guarda es exactamente
       el orden que él ve, sin depender de lo que hubiera guardado antes. */
    moverEnCompra: function (clave, ids, id, dir) {
      var lista = (ids || []).slice();
      var i = lista.indexOf(id);
      if (i < 0) return false;
      var j = i + (dir < 0 ? -1 : 1);
      if (j < 0 || j >= lista.length) return false;
      lista[i] = lista[j]; lista[j] = id;
      if (!this.estado.ordenCompra) this.estado.ordenCompra = {};
      this.estado.ordenCompra[clave] = lista;
      this.sellarOrden("compra", clave);
      this.guardar("ordenCompra");
      return true;
    },

    sitioDe: function (id) {
      var g = typeof id === "string" ? this.ingrediente(id) : id;
      if (!g) return null;
      /* SÓLO LO ESCRITO. Sin `sitio` no hay estante: devuelve null y la ficha
         sale en Pendiente. Ver la nota larga de ZONAS. */
      if (!g.sitio) return null;            // sin colocar: va a Pendiente
      if (g.sitio === "postres") return "desayuno";   /* estante unido (v396) */
      var vale = false;
      this.SITIOS.forEach(function (s) { if (s.k === g.sitio) vale = true; });
      return vale ? g.sitio : null;         // un estante que ya no existe, también pendiente
    },
    /* Mover algo de estante. Es lo único que coloca: no hay regla que lo haga
       por su cuenta (ver ZONAS). */
    /* ---------- «ESTO LO HE CAMBIADO YO» ----------
       La app ya tenía dos marcas para eso —`editado`, que impide que el
       catálogo pise una ficha, y `tocado`, la hora que decide quién gana entre
       aparatos— pero mover un ingrediente de estante y borrarlo no las ponían.
       Mientras nadie tocaba esas fichas no se notaba; en cuanto el catálogo
       sube de revisión, tu cambio se revierte solo al abrir el otro aparato.
       (25-sep-2026: ese mismo día subí la revisión de 46 fichas.) */
    marcarTuyo: function (g) {
      if (!g) return;
      g.editado = true;
      g.tocado = new Date().toISOString();
    },

    ponerSitio: function (id, sitio) {
      var g = this.ingrediente(id);
      if (!g) return false;
      var vale = false;
      this.SITIOS.forEach(function (s) { if (s.k === sitio) vale = true; });
      if (!vale) return false;
      g.sitio = sitio;
      this.marcarTuyo(g);
      /* el sitio de destino queda sin confirmar: acabas de meterle una línea
         que no estaba cuando lo contaste */
      if (!this.estado.stockSitios) this.estado.stockSitios = {};
      delete this.estado.stockSitios[sitio];
      this.guardar("ingrediente");
      return true;
    },

    /* ================= EL ORDEN DE CASA =================
       Carlos, 29-sep-2026: «Localización me dice dónde están las cosas, quiero
       ordenarlas para seguir en orden visual de la nevera... huevos, mermeladas,
       mantequilla, salsas, gazpacho. La cosa es que al preguntar ¿Lo tengo? me
       pregunte en orden».

       Hasta hoy el pase preguntaba por orden ALFABÉTICO, que no es el orden de
       ninguna nevera: saltaba del entrecot al flan.

       POR QUÉ NO VA DENTRO DE LA FICHA. Lo natural sería un campo `orden` en
       cada ingrediente, pero cambiar una ficha obliga a marcarla como «tuya», y
       una ficha tuya ya no la vuelve a actualizar el catálogo nunca. Ordenar 190
       fichas las congelaría todas. Así que el orden vive aparte, en
       `estado.ordenCasa = { estante: [ids] }`: la ficha no se toca y el catálogo
       sigue pudiendo corregirle la marca, el precio o la sal.

       Lo que no esté en la lista cae al final, por nombre. Así lo nuevo no se
       cuela en medio sin avisar, que es lo que hace también Mercadona. */
    /* ---------- LA HORA DE CADA ESTANTE (1-oct-2026) ----------
       Carlos: «en el móvil solo leeré el stock… y la ordenaré en el ordenador».

       El orden de casa y el de compra viajaban entre aparatos con UN SOLO sello
       de hora para todo el estado. Así que bastaba con hacer el stock en el
       móvil para que el móvil ganara en todo —también en un orden que nunca
       había tocado— y le borrase al ordenador lo que acababa de colocar. Es el
       mismo fallo que se llevó por delante los días 21 y 22, los ✓ de lo comido
       y la despensa del 25-sep, y se arregla igual: cada cosa con su hora.

       Desde hoy, cada estante guarda CUÁNDO se ordenó. Al sincronizar gana el
       aparato que tocó ESE estante más tarde, no el que guardó cualquier otra
       cosa después. Un aparato que solo lee no tiene hora y por tanto no pisa
       nada. */
    sellarOrden: function (grupo, clave) {
      if (!this.estado.ordenSello) this.estado.ordenSello = {};
      if (!this.estado.ordenSello[grupo]) this.estado.ordenSello[grupo] = {};
      this.estado.ordenSello[grupo][clave] = new Date().toISOString();
    },

    posEnCasa: function (estanteK, id) {
      var l = (this.estado.ordenCasa || {})[estanteK] || [];
      var i = l.indexOf(id);
      return i < 0 ? 99999 : i;
    },

    /* Ordena CUALQUIER lista que tenga `id` y `n`: sirve igual para las fichas
       del catálogo que para las líneas ya calculadas de la despensa. */
    ordenarComoEnCasa: function (estanteK, lista) {
      var self = this;
      return lista.slice().sort(function (a, b) {
        var pa = self.posEnCasa(estanteK, a.id), pb = self.posEnCasa(estanteK, b.id);
        if (pa !== pb) return pa - pb;
        return String(a.n || "").localeCompare(String(b.n || ""));
      });
    },

    /* Los ingredientes que viven hoy en un estante, ya en su orden. */
    loDeEsteEstante: function (estanteK) {
      var self = this;
      var casa = (this.estado.ingredientes || []).filter(function (g) {
        return !g.oculta && g.cat !== "Restaurante y bar" && self.sitioDe(g) === estanteK;
      });
      return this.ordenarComoEnCasa(estanteK, casa);
    },

    /* Subir (dir -1) o bajar (dir 1) un ingrediente dentro de su estante. */
    moverEnCasa: function (estanteK, id, dir) {
      var lista = this.loDeEsteEstante(estanteK).map(function (g) { return g.id; });
      var i = lista.indexOf(id);
      if (i < 0) return false;
      var j = i + (dir < 0 ? -1 : 1);
      if (j < 0 || j >= lista.length) return false;
      lista[i] = lista[j]; lista[j] = id;
      if (!this.estado.ordenCasa) this.estado.ordenCasa = {};
      this.estado.ordenCasa[estanteK] = lista;
      this.sellarOrden("casa", estanteK);
      this.guardar("orden");
      return true;
    },

    /* Soltar un ingrediente en una posición concreta: lo que hace falta para
       arrastrar en el ordenador. */
    colocarEnCasa: function (estanteK, id, destino) {
      var lista = this.loDeEsteEstante(estanteK).map(function (g) { return g.id; });
      var i = lista.indexOf(id);
      if (i < 0) return false;
      lista.splice(i, 1);
      if (destino < 0) destino = 0;
      if (destino > lista.length) destino = lista.length;
      lista.splice(destino, 0, id);
      if (!this.estado.ordenCasa) this.estado.ordenCasa = {};
      this.estado.ordenCasa[estanteK] = lista;
      this.sellarOrden("casa", estanteK);
      this.guardar("orden");
      return true;
    },

    /* ================= ARRASTRAR: GUARDAR LO QUE SE VE =================
       Carlos, 29-sep-2026: «las flechas sirven pero son lentas».
       Al soltar, la pantalla ya tiene el orden bueno: se guarda tal cual, sin
       recalcular nada. Sólo se acepta la lista ENTERA del estante (arrastrar
       queda apagado mientras haya un filtro de busqueda puesto), para no
       borrar del orden lo que en ese momento no se estuviera viendo. */
    fijarOrdenCasa: function (estanteK, ids) {
      if (!estanteK || !ids || !ids.length) return false;
      if (!this.estado.ordenCasa) this.estado.ordenCasa = {};
      this.estado.ordenCasa[estanteK] = ids.slice();
      this.sellarOrden("casa", estanteK);
      this.guardar("orden");
      return true;
    },

    fijarOrdenCompra: function (clave, ids) {
      if (!clave || !ids || !ids.length) return false;
      if (!this.estado.ordenCompra) this.estado.ordenCompra = {};
      this.estado.ordenCompra[clave] = ids.slice();
      this.sellarOrden("compra", clave);
      this.guardar("ordenCompra");
      return true;
    },

    /* ================= EL RECORRIDO: ¿LO TENGO? =================
       Carlos, 24-sep-2026: «voy mirando en el móvil para anotar lo que tengo,
       desde la nevera a la alacena».

       Es la pasada de la despensa, pero recorriendo la CASA en vez del menú.
       La otra —la de antes de comprar— pregunta «¿hay bastante para lo que pide
       la semana?» y sabe la cantidad que hace falta. Ésta no tiene menú
       delante: se hace ANTES de planificar, que es justo cuando todavía no hay
       nada planificado. Así que la pregunta es otra y la respuesta también:

         HAY        hay lo normal: un envase. Es lo que se ve de un vistazo
                    sin contar, y para el 90 % de las líneas basta.
         QUEDA ALGO se escribe la cifra. Es para la media pizza y los 200 g de
                    avena que quedan en la bolsa: lo único que una marca no
                    puede decir.
         NO QUEDA   cero.

       Devuelve las zonas con sus estantes y lo que vive en cada uno, tenga
       cifra o no: lo que se recorre es el mueble, no la lista de lo apuntado. */
    recorrido: function () {
      var self = this, hoy = Util.hoyISO(), comp = this.comprometidoTodo();
      var casa = (this.estado.ingredientes || []).filter(function (g) {
        return !g.oculta && g.cat !== "Restaurante y bar";
      });
      return this.ZONAS.map(function (z) {
        var estantes = z.estantes.map(function (e) {
          var hg = self.hogarDeEstante(e.k);
          if (hg) {
            var contadoH = (self.estado.stockSitios || {})[e.k] || null;
            return { k: e.k, n: e.n, esHogar: true,
                     ing: hg.map(function (x) {
                       return { id: x.id, n: x.n, hogar: true,
                                falta: self.faltaHogar(x.id),
                                cantidad: self.cantidadHogar(x.id) || 1 };
                     }),
                     anotados: hg.filter(function (x) { return self.faltaHogar(x.id); }).length,
                     contado: contadoH,
                     dias: contadoH ? Util.diasEntre(contadoH, hoy) : null };
          }
          var l = casa.filter(function (g) { return self.sitioDe(g) === e.k; })
            .map(function (g) {
              var f = self.fichaStock(g.id);
              var c = (f && f.c > 0) ? f.c : 0;
              var ffm = self.fichaFormato(g);
              return {
                id: g.id, n: g.n, u: g.u, pesoUd: g.pesoUd || 0, envase: g.envase || 0,
                /* lo mismo que enseña el pase, para que la lista no hable otro
                   idioma: cuántos envases hay y cómo se llama el envase */
                pieza: self.tamanoPieza(g), piezas: self.piezasDe(g.id),
                piezaUno: self.nombrePieza(g, 1), piezaVarias: self.nombrePieza(g, 2),
                piezaUd: g.u === "ud",
                racion: g.racion || 0, nivel: (f && f.nivel) || null,
                c: c, anotado: !!f, f: (f && f.f) || null,
                pte: (f && f.pte) || false,
                dias: (f && f.f) ? Util.diasEntre(f.f, hoy) : null,
                comprometido: comp[g.id] || 0,
                libre: Math.max(0, c - (comp[g.id] || 0))
              };
            });
          l.sort(function (a, b) { return a.n.localeCompare(b.n); });
          var contado = (self.estado.stockSitios || {})[e.k] || null;
          return { k: e.k, n: e.n, ing: l,
                   anotados: l.filter(function (x) { return x.nivel; }).length,
                   contado: contado,
                   dias: contado ? Util.diasEntre(contado, hoy) : null };
        });
        return { k: z.k, n: z.n, estantes: estantes,
                 total: estantes.reduce(function (a, x) { return a + x.ing.length; }, 0),
                 anotados: estantes.reduce(function (a, x) { return a + x.anotados; }, 0) };
      });
    },

    /* ---------- LA RESPUESTA DEL RECORRIDO: EN PLATOS, NO EN ENVASES ----------
       Carlos, 24-sep-2026: «lo anoto con más o menos la cantidad: poco /
       suficiente / mucho». Ningún número que teclear, por una razón suya: un
       stock exacto que nadie mantiene acaba mintiendo, y lo ha sufrido
       llevándolo en logística.

       Y el 25-sep, la medida de esos niveles, también suya:
         «poco = un plato, suficiente = dos platos, mucho = más de dos».

       ES MEJOR QUE LO QUE HABÍA. Antes el nivel era una fracción del ENVASE, y
       el envase no dice nada de lo que se cocina. Medido el 24-sep sobre sus
       fichas: el limón y el ajo tenían envase 0, así que sus tres niveles eran
       1 / 1 / 2 —marcarlos no informaba de nada—; y «mucho» de leche eran
       12.000 ml. En platos, «un plato» sale de las propias recetas en 110 de
       los 210 ingredientes (la mediana de lo que piden por ración), de la
       ración en 97 y del envase en 3. Ninguno se queda sin fuente.

       «NADA» NO ES LO MISMO QUE NO MARCADO. (Carlos, 25-sep, con la idea del
       pase ficha a ficha.) Sin marcar significa «no lo he mirado»; «nada»
       significa «he mirado y no hay». Las dos valen cero para la compra, pero
       sólo la segunda dice que el estante está repasado, y esa diferencia es lo
       que permite avisar de «llevas seis semanas sin abrir el congelador» en
       vez de creer que está vacío. */
    /* ---------- DOS MANERAS DE MIRAR UNA COSA ----------
       Carlos, 25-sep-2026, repasando la puerta de la nevera conmigo:

         «En la puerta están los huevos — cantidad de huevos.
          Las salsas todas: botes (lleno - mitad - cuarto).
          El vino blanco son briks pequeños — cantidad de briks: 2, 3, 0,5.
          Mermelada: lleno - mitad - cuarto.»

       Eso es mejor que los cuatro regímenes que yo había calculado, y por una
       razón sencilla: «lleno / mitad / cuarto» es lo que VES al abrir un bote,
       mientras que «poco / suficiente / mucho» era una abstracción mía que
       además había que traducir. Así que quedan dos:

         CONTAR   lo que viene en piezas — huevos, briks, latas, botellas,
                  bandejas, lomos, piezas de fruta. Se cuentan, con medias.
         BOTE     lo que abres y miras por dentro — salsas, mermeladas, cremas,
                  bolsas, especias. Nada / Cuarto / Mitad / Lleno.

       Y la pieza se detecta sola en dos de cada tres fichas: por la unidad
       (`ud`), por el tamaño que el propio nombre declara —«(lata 330 ml)»,
       «(brik 1 L)», «(bandeja 300 g)»— o porque el envase entero es una sola
       ración, que es el caso de las ensaladas preparadas y la lubina. Lo que no
       tiene pieza es, justamente, lo que va en bote. */
    /* ---------- EL FORMATO MANDA ----------
       Carlos, 25-sep-2026, al ver que el mismo producto se comportaba de dos
       maneras según cómo estuviera escrito el nombre:

         «Cacahuetes contaría bolsas: 1,5 · 0,5, y ahí salen los gramos en los
          dos. Doritos, bolsas. Patatas fritas, bolsas. Las almendras como los
          cacahuetes, contar bolsas. Y los pistachos, los dátiles, orejones.»

       Antes, «Cacahuetes tostados con sal (bolsa 200 g)» se contaba en bolsas y
       «Cacahuetes tostados SIN sal» se medía en cuartos de bote, porque uno
       declaraba el tamaño entre paréntesis y el otro no. Eso no era un sistema,
       era un accidente de tecleo.

       Ahora cada ficha lleva `formato` y de ahí sale todo. Y las dos maneras
       que parecían distintas eran la misma: «medio bote» son 0,5 botes y «dos
       latas» son 2 latas. Se cuentan envases con decimales, siempre. Lo único
       que cambia con el formato son LOS ATAJOS que se ofrecen, porque en un
       tarro quieres cuartos y en las latas quieres docenas. */
    FORMATOS: {
      suelto:   { n: ["unidad", "unidades"],   atajos: [0, 1, 2, 3, 4, 6, 12], suelta: true },
      /* LA TERCERA UNIDAD. Carlos, 25-sep-2026: «el pescado va por raciones —
         tengo 4 raciones de bacalao, de salmón, de merluza. La carne debería
         ser igual». No son piezas (un lomo puede ser media ración o dos) ni
         envases (una bandeja trae varias), es lo que vas a poner en un plato.
         Y lo que se guarda son gramos, como siempre: la ración de la ficha es
         la que traduce. */
      racion:   { n: ["ración", "raciones"],   atajos: [0, 1, 2, 3, 4, 6], racion: true },
      lata:     { n: ["lata", "latas"],        atajos: [0, 1, 2, 3, 4, 6, 12] },
      brik:     { n: ["brik", "briks"],        atajos: [0, 0.5, 1, 2, 3, 6] },
      botella:  { n: ["botella", "botellas"],  atajos: [0, 0.25, 0.5, 0.75, 1, 2] },
      tarro:    { n: ["tarro", "tarros"],      atajos: [0, 0.25, 0.5, 0.75, 1, 2] },
      bote:     { n: ["bote", "botes"],        atajos: [0, 0.25, 0.5, 0.75, 1, 2] },
      bolsa:    { n: ["bolsa", "bolsas"],      atajos: [0, 0.25, 0.5, 1, 1.5, 2] },
      paquete:  { n: ["paquete", "paquetes"],  atajos: [0, 0.25, 0.5, 1, 1.5, 2] },
      bandeja:  { n: ["bandeja", "bandejas"],  atajos: [0, 0.5, 1, 2, 3] },
      tarrina:  { n: ["tarrina", "tarrinas"],  atajos: [0, 0.5, 1, 2, 3] },
      caja:     { n: ["caja", "cajas"],        atajos: [0, 1, 2, 3, 4] },
      tableta:  { n: ["tableta", "tabletas"],  atajos: [0, 0.5, 1, 2, 3] },
      malla:    { n: ["malla", "mallas"],      atajos: [0, 0.5, 1, 2] },
      /* LA CABEZA DE AJO (11-nov-2026). Carlos, antes de la pasada de stock:
         «el ajo por dientes, no… será por ajos mejor, no crees?». Tenía razón:
         la malla de 250 g son 50 dientes, así que contar dientes obligaba a
         escribir 0,46 mallas para los 23 que tenía. Se cuentan cabezas, y la
         ficha dice con `piezaML` cuántos dientes trae una. El diente sigue
         siendo la unidad de las recetas: eso no se toca. */
      cabeza:   { n: ["cabeza", "cabezas"],    atajos: [0, 1, 2, 3, 4, 6] },
      /* La pieza entera de carne (lomo en trozo, solomillo), 30-oct-2026. */
      pieza:    { n: ["pieza", "piezas"],      atajos: [0, 0.25, 0.5, 1, 1.5, 2] },
      rebanada: { n: ["rebanada", "rebanadas"], atajos: [0, 2, 4, 6, 8, 12] },
      filete:   { n: ["filete", "filetes"],    atajos: [0, 1, 2, 3, 4, 6] },
      barra:    { n: ["barra", "barras"],      atajos: [0, 0.5, 1, 2] },
      sobre:    { n: ["sobre", "sobres"],      atajos: [0, 1, 2, 3, 5, 10] },
      capsula:  { n: ["cápsula", "cápsulas"],  atajos: [0, 5, 10, 20, 30, 50], suelta: true },
      /* v415: el vaso de los arándanos y la pastilla de mantequilla tenían
         formato escrito pero no existía, y se contaban como «botes». */
      vaso:     { n: ["vaso", "vasos"],        atajos: [0, 0.5, 1, 2, 3] },
      pastilla: { n: ["pastilla", "pastillas"], atajos: [0, 0.25, 0.5, 0.75, 1, 2] },
      /* Lo hecho en casa y congelado en la cubitera (v382): se cuenta en cubitos. */
      cubito:   { n: ["cubito", "cubitos"],    atajos: [0, 2, 4, 6, 8, 12, 16], suelta: true }
    },

    formatoDe: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return "suelto";
      if (g.formato && this.FORMATOS[g.formato]) return g.formato;
      /* UN FORMATO QUE NO EXISTE NO PUEDE ACABAR EN «BOTE» (v415). Carlos,
         4-oct-2026, con el queso de Burgos: «¿la unidad es una tarrina de las 4
         del paquete, o los paquetes de 4? Lo que hay me ha confundido». Doce
         fichas llevaban «pack», «vaso», «skinpack» o «pastilla», que no son
         formatos, y se contaban como botes en cuartos: medio «bote» de queso
         eran 31 g. Si la ficha guardada trae uno que no existe, manda el del
         catálogo, que ya está corregido. */
      var sem = g.id ? this.semillaIng(g.id) : null;
      if (sem && sem.formato && this.FORMATOS[sem.formato]) return sem.formato;
      return g.u === "ud" ? "suelto" : "bote";
    },

    /* ---------- LOS ATAJOS DE CONTAR, CUANDO EL PRODUCTO VIENE EN PACK ----------
       Carlos, 1-oct-2026: «en Activia yogur el máximo de stock podría ser mayor».
       Tenía razón y el defecto era de fábrica: los atajos del formato «suelto»
       son 0-1-2-3-4-6-12, pensados para piezas que se compran a granel, y el
       Activia viene en pack de OCHO. Con dos packs en casa hay 16 yogures y el
       atajo más alto llegaba a 12, así que había que dar doce toques al + o
       conformarse con un número falso. Lo mismo con el flan, que viene de cuatro:
       ni el 8 estaba en la lista.

       Si el producto declara `envase`, los atajos salen de ahí: medio pack, el
       pack, dos packs. Es la misma idea que ya había —«en un tarro quieres
       cuartos y en las latas quieres docenas»— un paso más allá: en un pack
       quieres packs. Sólo donde se cuentan piezas enteras; donde se cuenta con
       decimales (tarros, botellas, bolsas) no se toca nada. */
    atajosDe: function (g, ff) {
      ff = ff || this.fichaFormato(g);
      if (!ff || !ff.atajos) return [0, 1, 2, 3, 4];
      var base = Number(g && g.envase) || 0;
      /* EN PACKS DE PIEZAS QUE NO SON «ud» (v415): cuatro tarrinas de queso,
         seis latas de atún, cuatro lomos de salmón. Se añaden el pack entero y
         dos packs, que es lo que hay en casa después de comprar. */
      if (g && g.u !== "ud" && base > 0) {
        var tamP = this.tamanoPieza(g), nP = tamP > 0 ? base / tamP : 0;
        if (nP >= 3 && nP <= 12 && Math.abs(nP - Math.round(nP)) < 0.01) {
          nP = Math.round(nP);
          var vistos = {}, lista = [];
          ff.atajos.concat([nP, nP * 2]).forEach(function (v) {
            if (v > 24 || vistos[v]) return;
            vistos[v] = 1; lista.push(v);
          });
          return lista.sort(function (a, b) { return a - b; });
        }
      }
      if (!g || g.u !== "ud") return ff.atajos;
      /* Los del formato NO SE QUITAN, se añade lo que falta: el pack y dos packs.
         Quitarlos sería peor el remedio —el pack de 2 se quedaría sin el 3 y sin
         el 6— y además los atajos son sugerencias, no una lista cerrada.

         Y SE PONE UN TOPE DE 12 POR PACK, medido sobre sus 316 fichas: por
         encima de esa docena, `envase` ya no cuenta cosas que se cuenten de una
         en una, cuenta rebanadas, galletas, pastillas de sacarina o dientes de
         ajo. Sin tope salían atajos de 143 galletas y de 1.700 pastillas. Donde
         se cuenta con decimales (el pan de molde son medios paquetes) tampoco se
         toca: si algún atajo del formato lleva coma, se deja como está. */
      if (base < 3 || base > 12 || base !== Math.round(base)) return ff.atajos;
      if (!ff.atajos.every(function (v) { return v === Math.round(v); })) return ff.atajos;
      var fuera = {}, limpio = [];
      ff.atajos.concat([base, base * 2]).forEach(function (v) {
        if (v > 24 || fuera[v]) return;
        fuera[v] = 1; limpio.push(v);
      });
      return limpio.sort(function (a, b) { return a - b; });
    },

    fichaFormato: function (g) { return this.FORMATOS[this.formatoDe(g)]; },

    nombrePieza: function (g, n) {
      if (typeof g === "string") g = this.ingrediente(g);
      var una = (n === 1 || n === -1);
      /* EL NOMBRE DEL PRODUCTO MANDA SOBRE EL DEL FORMATO. Carlos, 5-oct-2026:
         «en zumos pones 0 brik, en tomate 0 tarrina, sería más claro 2 (o 0)
         hamburguesas». Los formatos con nombre de envase (brik, tarrina, lata,
         bote) ya se leen solos; el comodín `suelto` decía «unidades», que no
         dice nada. Con `pz:["hamburguesa","hamburguesas"]` en la ficha, la
         cuenta se rotula con el producto. Sin `pz`, todo sigue igual. Es sólo
         el rótulo: no cambia ni lo que se cuenta ni los atajos. */
      if (g && g.pz && g.pz[0]) return una ? g.pz[0] : (g.pz[1] || g.pz[0]);
      var f = this.fichaFormato(g);
      return una ? f.n[0] : f.n[1];
    },

    /* Todo se cuenta en envases; lo que falta es saber cuánto pesa uno. Si la
       pieza no se puede deducir, el envase entero ES la pieza. */
    /* El tamaño que el nombre o el producto declaran: «(lata 330 ml)»,
       «(bandeja 300 g)», «Don Simón Vino Blanco Brik, 3 × 187 ml». */
    RE_PIEZA: /\((?:[^()]*?,\s*)?(?:lata|latas|brik|briks|botella|bandeja|tarrina|caja|unidad|rebanada|tableta|bolsa|frasco|sobre|filete|barra)\s*(?:de\s*)?([\d.,]+)\s*(g|kg|ml|l)\b/i,
    RE_PIEZA_COLA: /,\s*([\d.,]+)\s*(g|kg|ml|l)\s*\)\s*$/i,
    RE_PACK: /(\d+)\s*(?:x|×)\s*([\d.,]+)\s*(g|kg|ml|l)\b/i,

    piezaDe: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return null;
      if (g.piezaML > 0) return { c: g.piezaML, de: "ficha" };
      var semP = g.id ? this.semillaIng(g.id) : null;     /* v415: la ficha guardada puede no traerla */
      if (semP && semP.piezaML > 0 && this.formatoDe(g) === semP.formato)
        return { c: semP.piezaML, de: "catálogo" };
      if (g.u === "ud") return { c: 1, de: "unidad" };
      var mp = this.RE_PACK.exec(g.producto || "");
      if (mp) {
        var vp = parseFloat(String(mp[2]).replace(",", "."));
        var up = String(mp[3]).toLowerCase();
        if (up === "kg" || up === "l") vp *= 1000;
        if (vp > 0) return { c: vp, de: "pack del producto" };
      }
      var m = this.RE_PIEZA.exec(g.n) || this.RE_PIEZA_COLA.exec(g.n);
      if (m) {
        var v = parseFloat(String(m[1]).replace(",", "."));
        var u = String(m[2]).toLowerCase();
        if (u === "kg" || u === "l") v *= 1000;
        if (v > 0 && (!(g.envase > 0) ||
            Math.abs(g.envase / v - Math.round(g.envase / v)) < 0.03)) {
          return { c: v, de: "nombre" };
        }
      }
      if (g.envase > 0 && this.racionUso(g) > 0 && g.envase / this.racionUso(g) <= 1.6)
        return { c: g.envase, de: "el envase es la pieza" };
      return null;
    },

    /* LO QUE SE CUENTA ES EL ENVASE, salvo cuando las piezas quedan sueltas.
       Un paquete de pan de molde son dieciséis rebanadas, pero tú ves el
       paquete y dices «me queda medio»; en cambio una malla de cebollas se
       abre y quedan tres cebollas encima de la encimera, y ahí cuentas
       cebollas. Los formatos con `suelta` cuentan la pieza; el resto, el
       envase. (Carlos, 25-sep: «el formato manda».) */
    tamanoPieza: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return 1;
      var ff = this.fichaFormato(g);
      if (ff && ff.racion) return g.racion > 0 ? g.racion : this.racionUso(g);
      if (ff && ff.suelta) return g.u === "ud" ? 1 : (g.racion > 0 ? g.racion : 1);
      var p = this.piezaDe(g);
      if (p && p.c > 0 && !(g.u === "ud" && p.de === "unidad")) return p.c;
      if (g.envase > 0) return g.envase;
      if (g.racion > 0) return g.racion;
      return 1;
    },

    /* Cuántas piezas hay ahora apuntadas. */
    /* Cuántos envases hay apuntados. Usa `tamanoPieza`, la MISMA que pinta la
       ficha y la misma con la que escribe `contarStock`: si las tres no usan
       el mismo tamaño, el + y el − dejan de cuadrar con lo que se ve. */
    piezasDe: function (id) {
      var g = this.ingrediente(id);
      if (!g) return 0;
      var tam = this.tamanoPieza(g);
      if (!(tam > 0)) return 0;
      return Math.round(this.stockDe(id) / tam * 100) / 100;
    },

    /* Cuánto de este ingrediente se lleva UN plato. La mediana y no la media:
       una receta que use medio kilo no debe arrastrar al resto. Se usa para
       decir «este bote te da para catorce platos», que era la idea de Carlos
       del 25-sep puesta donde sí significa algo. */
    racionUso: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return 1;
      if (!this._racUso) this._racUso = {};
      if (this._racUsoSello !== this._sello) { this._racUso = {}; this._racUsoSello = this._sello; }
      if (this._racUso[g.id] != null) return this._racUso[g.id];
      var usos = [];
      this.visibles().forEach(function (r) {
        (r.ing || []).forEach(function (l) {
          if (l.i === g.id && l.c > 0) usos.push(l.c / (r.raciones || 1));
        });
      });
      var v;
      if (usos.length) {
        usos.sort(function (a, b) { return a - b; });
        var m2 = Math.floor(usos.length / 2);
        v = usos.length % 2 ? usos[m2] : (usos[m2 - 1] + usos[m2]) / 2;
      } else v = g.racion > 0 ? g.racion : (g.envase > 0 ? g.envase : 1);
      this._racUso[g.id] = v;
      return v;
    },

    /* ---------- RECETAS VISTAS Y SIN VER (6-oct-2026) ----------
       Carlos, hoy: «hemos generado muchas recetas nuevas que no he mirado. En
       algunas estaré de acuerdo con tu sugerencia y en otras no». Y antes:
       «por eso te dije que habría que ir repasando receta a receta».

       MEDIDO el 6-oct sobre su copia del 1-oct: de 223 recetas, 64 habían
       pasado alguna vez por el plan y 159 NUNCA. O sea que el recetario mezcla
       sin distinguir los platos que cocina con los que le he propuesto y no ha
       visto. Mientras no se distingan, un repaso en bloque de raciones afina
       comida imaginaria, que es justo lo que pasó esta mañana.

       Esto NO va en el catálogo: es un juicio suyo, como `editado`, y vive en
       su estado. El catálogo no sabe ni tiene por qué saber lo que le gusta.

         e.recetaVista[idReceta] = { v: "ok" | "no", f: "AAAA-MM-DD" }

       REGLA DE TRABAJO que va con esto, y es la mitad del arreglo: los repasos
       en bloque solo tocan recetas marcadas. Lo que está sin ver es propuesta
       mía y se cambia cuando él la mire, no antes. */
    vistaReceta: function (id) {
      var m = (this.estado.recetaVista || {})[id];
      return (m && m.v) || null;
    },
    marcarReceta: function (id, v) {
      /* sólo recetas que existan y sólo los tres estados: ver el arreglo del
         8-oct de las marcas con nombre de pestaña */
      if (!this.receta(id) || ["ok", "pte", "no"].indexOf(v) < 0) return this.vistaReceta(id);
      if (!this.estado.recetaVista) this.estado.recetaVista = {};
      var antes = this.estado.recetaVista[id];
      /* volver a pulsar lo que ya está puesto lo quita: se puede desdecir */
      if (this.vistaReceta(id) === v) delete this.estado.recetaVista[id];
      else {
        /* LA VERSIÓN QUE VISTE (8-oct-2026): `r` es el `rev` de la receta al
           marcarla. Si luego la cambio, la ficha avisa. Ver `cambioDesdeVista`. */
        var rvM = this.receta(id);
        this.estado.recetaVista[id] = { v: v, f: Util.hoyISO(), r: (rvM && rvM.rev) || 1 };
        /* la nota del pendiente sobrevive mientras siga pendiente */
        if (v === "pte" && antes && antes.nota) this.estado.recetaVista[id].nota = antes.nota;
      }
      this.guardar("receta");
      return this.vistaReceta(id);
    },
    /* POR QUÉ ESTÁ PENDIENTE (6-oct-2026). Carlos: «si veo algo al hacer una
       receta que me chirríe lo corregimos». Lo que chirría se apunta en el
       momento, cocinando, que es cuando se sabe; si no, para mañana se ha
       olvidado y la receta vuelve a la cola sin que nadie sepa qué le pasaba. */
    notaReceta: function (id) {
      var m = (this.estado.recetaVista || {})[id];
      return (m && m.nota) || "";
    },
    apuntarReceta: function (id, nota) {
      if (!this.estado.recetaVista) this.estado.recetaVista = {};
      var m = this.estado.recetaVista[id];
      if (!m) { m = this.estado.recetaVista[id] = { v: "pte", f: Util.hoyISO() }; }
      nota = String(nota || "").trim();
      if (nota) m.nota = nota; else delete m.nota;
      this.guardar("receta");
    },
    recetasPendientes: function () {
      var self = this;
      return (this.estado.recetas || []).filter(function (r) {
        return r && !r.oculta && r.grupo !== "suelto" && self.vistaReceta(r.id) === "pte";
      });
    },
    /* Cuántas quedan por mirar, contando solo las que se ofrecen de verdad:
       ni retiradas, ni «ingredientes solos», ni platos de restaurante. */
    recetasSinVer: function () {
      var self = this;
      return (this.estado.recetas || []).filter(function (r) {
        if (!r || r.oculta || r.grupo === "suelto") return false;
        if (r.cat === "Restaurante y bar" || r.grupo === "restaurante") return false;
        return !self.vistaReceta(r.id);
      });
    },
    /* ¿HA CAMBIADO DESDE QUE LA DISTE POR BUENA? (8-oct-2026). Ese día pasó
       varias veces: las trece de tomate rallado cambiaron el 7-oct y seguían
       con el «me vale» de antes. La marca no se quita sola —sigue siendo tu
       juicio—, pero la ficha avisa. Sin `r` (marcas antiguas) no se sabe, y
       no se avisa. */
    cambioDesdeVista: function (id) {
      var m = (this.estado.recetaVista || {})[id];
      if (!m || m.v !== "ok" || m.r == null) return null;
      var r = this.receta(id);
      if (!r || !((r.rev || 1) > m.r)) return null;
      return { f: m.f, antes: m.r, ahora: r.rev || 1 };
    },
    recetasCambiadas: function () {
      var self = this;
      return (this.estado.recetas || []).filter(function (r) {
        return r && !r.oculta && r.grupo !== "suelto" && !!self.cambioDesdeVista(r.id);
      });
    },
    /* «Sigue valiendo»: la vuelve a sellar con la versión de ahora, sin el
       vaivén de `marcarReceta`, que quita la marca si se pulsa la misma. */
    reconfirmarReceta: function (id) {
      var m = (this.estado.recetaVista || {})[id];
      var r = this.receta(id);
      if (!m || !r) return;
      m.r = r.rev || 1; m.f = Util.hoyISO();
      this.guardar("receta");
    },

    platosQueDa: function (g, cantidad) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return 0;
      var r = this.racionUso(g);
      return r > 0 ? Math.round(cantidad / r * 10) / 10 : 0;
    },

    /* El nivel del bote, traducido a cantidad. */
    /* Puente para la vista de lista, que todavía habla de niveles. Los traduce
       a envases: cuarto 0,25 · mitad 0,5 · lleno 1. */
    NIVELES_BOTE: { nada: 0, cuarto: 0.25, mitad: 0.5, lleno: 1,
                    poco: 0.25, suficiente: 1, mucho: 2 },
    nivelesDe: function (g) { return ["nada", "cuarto", "mitad", "lleno"]; },
    cantidadNivel: function (g, nivel) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return 0;
      var factor = this.NIVELES_BOTE[nivel];
      if (!(factor > 0)) return 0;
      return Math.round(this.tamanoPieza(g) * factor * 100) / 100;
    },

    responderRecorrido: function (id, nivel) {
      var g = this.ingrediente(id);
      if (!g) return false;
      if (!this.estado.stock) this.estado.stock = {};
      if (!nivel) {
        delete this.estado.stock[id];               // volver a «sin mirar»
      } else if (this.NIVELES_BOTE[nivel] == null) {
        return false;
      } else {
        var fac = this.NIVELES_BOTE[nivel];
        this.estado.stock[id] = { c: this.cantidadNivel(g, nivel), piezas: fac,
                                  nivel: nivel, f: Util.hoyISO(), t: new Date().toISOString() };
      }
      this.sellarSitio(id);
      this.guardar("stock");
      return true;
    },

    /* ---------- LO QUE SE CUENTA, SE CUENTA ----------
       Carlos, 24-sep-2026: «hay productos que no vale con mucho / poco /
       suficiente… los huevos por ejemplo, hay que saber si hay 2, 4».
       Tiene razón y se puede medir: de sus 210 ingredientes de casa, 56 van por
       unidades, y ahí el nivel es una estimación cuando el dato exacto está a
       la vista —abres la huevera y los cuentas—. Así que los «ud» se cuentan y
       el resto se estima. La regla es la unidad de la ficha, no una lista de
       productos elegidos a mano. */
    /* n son PIEZAS, no gramos: «2 briks», «3 huevos», «media bandeja». */
    contarStock: function (id, n) {
      var g = this.ingrediente(id);
      if (!g) return false;
      if (!this.estado.stock) this.estado.stock = {};
      n = Number(n);
      /* LA MISMA PIEZA QUE ENSEÑA LA FICHA. Esto llamaba a `piezaDe`, que sólo
         sabe de piezas DECLARADAS, así que en un bote de mayonesa devolvía
         nulo y media unidad se guardaba como 0,5 g; y en la merluza cogía la
         caja de 400 en vez de la ración de 200. `tamanoPieza` es la que manda:
         respeta el formato —ración, envase o pieza suelta— y es la que se
         pinta. (25-sep-2026, probando el + y el − en el móvil.) */
      var tam = this.tamanoPieza(g);
      if (!(n >= 0)) { delete this.estado.stock[id]; }
      else {
        this.estado.stock[id] = {
          c: Math.round(n * tam * 100) / 100, piezas: n,
          f: Util.hoyISO(), t: new Date().toISOString(), contado: true,
          nivel: n <= 0 ? "nada" : "contado"
        };
      }
      this.sellarSitio(id);
      this.guardar("stock");
      return true;
    },

    sellarSitio: function (id) {
      this._sellarStock();
      var k = this.sitioDe(id);
      if (!k) return;
      if (!this.estado.stockSitios) this.estado.stockSitios = {};
      this.estado.stockSitios[k] = Util.hoyISO();
    },

    /* ---------- LOS PLATOS DE UN INGREDIENTE ----------
       Para la ficha del pase, y no de adorno: es la LISTA DE LO QUE BLOQUEA EL
       BORRADO. Carlos, 25-sep-2026: «por eso poner las recetas de cada
       ingrediente, para no eliminar un ingrediente hasta haber modificado la
       receta». Los planificados van primero: si el ingrediente sale en la cena
       del jueves, eso pesa más que salir en una receta que no piensas hacer. */
    platosDe: function (id) {
      /* «PLANIFICADO» ES LO QUE ESTÁ POR COMER, no lo que aparece en el plan.
         Esto marcaba como planificado cualquier plato que estuviera en el plan,
         incluidos los de días pasados y los que ya tienen el tic de comido; y
         entonces la ficha se contradecía sola: arriba «ninguno planificado» —que
         usa la cuenta buena— y abajo un plato marcado en negrita que él se había
         comido el lunes. (Carlos, 25-sep-2026.)
         Ahora se usa la misma regla que `comprometidoTodo`, y lo ya comido se
         dice, que es un dato útil: sabes por qué se gastó. */
      var self = this, hoy = Util.hoyISO(), planif = {}, comido = {};
      Object.keys(this.estado.plan || {}).forEach(function (f) {
        var dia = self.estado.plan[f];
        if (!dia) return;
        ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (t) {
          (dia[t] || []).forEach(function (rid) {
            if (self.estaComido(f, t, rid)) { comido[rid] = f; return; }
            if (f < hoy) return;                       // el pasado ya no espera
            if (self.esFuera(f, t)) return;            // eso no sale de tu despensa
            /* 30-oct-2026: si está PUESTO, cuenta, aunque ese día la toma esté
               apagada por no haber entreno. La regla de «solo si entrenas» es
               para que la app no lo proponga sola, no para que lo que tú
               apuntes a mano desaparezca de lo planificado. */
            planif[rid] = true;
          });
        });
      });
      var out = [];
      this.visibles().forEach(function (r) {
        (r.ing || []).forEach(function (l) {
          if (l.i !== id) return;
          if (out.some(function (x) { return x.id === r.id; })) return;
          /* CUÁNTO LLEVA POR RACIÓN, no el total de la receta. Carlos,
             5-oct-2026: «debería salir en los ingredientes las recetas donde
             aparecen y lo que se usa por ración de esa receta». Es lo que
             permite ver de un vistazo si una receta se sale de la ración. */
          out.push({ id: r.id, n: r.n, c: l.c,
                     rac: r.raciones || 1,
                     porRacion: l.c / (r.raciones || 1),
                     planificado: !!planif[r.id],
                     comido: comido[r.id] || null });
        });
      });
      out.sort(function (a, b) {
        if (a.planificado !== b.planificado) return a.planificado ? -1 : 1;
        if (!!a.comido !== !!b.comido) return a.comido ? -1 : 1;
        return a.n.localeCompare(b.n);
      });
      return out;
    },

    /* ---------- BORRAR UN PRODUCTO DE TU CASA ----------
       Carlos, 25-sep-2026: «tengo dos gazpachos, sólo compro uno; el que no
       compro, si no aparece en ninguna receta, ya no quiero que aparezca como
       ingrediente». Y la guarda, que es suya también: si SÍ aparece en alguna
       receta no se borra — primero se cambia la receta.

       Medido: de los 132 del pase, 69 no salen en ninguna receta (se borran sin
       tocar nada) y 63 están bloqueados. Sus tres gazpachos están en el primer
       grupo. No se destruye la ficha: se oculta, y se recupera desde Catálogo. */
    puedeBorrar: function (id) {
      var platos = this.platosDe(id);
      return { si: !platos.length, platos: platos };
    },

    borrarIngrediente: function (id) {
      var g = this.ingrediente(id);
      if (!g) return { ok: false, motivo: "no existe" };
      var p = this.puedeBorrar(id);
      if (!p.si) return { ok: false, motivo: "lo usan platos", platos: p.platos };
      g.oculta = true;
      this.marcarTuyo(g);
      if (this.estado.stock) delete this.estado.stock[id];
      this._sello++; this._compCache = null;
      this.guardar("ingredientes");
      this.guardar("stock");
      return { ok: true };
    },

    /* ---------- EL PASE FICHA A FICHA ----------
       Carlos, 25-sep-2026: «¿Lo tengo? es un pase de fichas que pasa de una a
       otra al marcar el producto». Un estante cada vez, decisión suya: la
       nevera entera son 61 fichas y su puerta 11, y un túnel largo es como se
       le han muerto otros proyectos. Al acabar el estante se sella con la
       fecha; si lo deja a medias, NO se sella, que es lo que evita creer que
       has hecho la pasada cuando te quedaste en la ficha 60.

       Devuelve todo lo que la ficha necesita ya calculado: la pantalla no tiene
       que saber de recetas ni de raciones. */
    pase: function (estanteK) {
      var self = this, hoy = Util.hoyISO(), comp = this.comprometidoTodo();
      var zona = null, est = null;
      this.ZONAS.forEach(function (z) {
        z.estantes.forEach(function (e) { if (e.k === estanteK) { zona = z; est = e; } });
      });
      if (!est) return null;

      /* ---- un estante de Hogar: aquí no se cuenta, se decide ---- */
      var hog = this.hogarDeEstante(estanteK);
      if (hog) {
        var selH = (this.estado.stockSitios || {})[estanteK] || null;
        return {
          estante: est.n, zona: zona.n, k: estanteK, estanteK: estanteK, esHogar: true,
          total: hog.length,
          dias: selH ? Util.diasEntre(selH, hoy) : null,
          marcados: hog.filter(function (x) { return self.faltaHogar(x.id); }).length,
          fichas: hog.map(function (x) {
            return {
              id: x.id, n: x.n, hogar: true,
              producto: x.pendiente ? "" : (x.generico || ""),
              pendiente: !!x.pendiente,
              cajon: self.cajonDe ? (x.cajon || "amazon") : "amazon",
              cajonN: self.nombreCajon(x.cajon || "amazon"),
              suplente: x.suplente || "",
              falta: self.faltaHogar(x.id),
              cantidad: self.cantidadHogar(x.id) || 1
            };
          })
        };
      }

      /* En TU orden, no en el alfabético: el pase sigue el recorrido de la
         nevera. Ver «EL ORDEN DE CASA». */
      var casa = this.loDeEsteEstante(estanteK);
      var fichas = casa.map(function (g) {
        var f = self.fichaStock(g.id);
        var platos = self.platosDe(g.id);
        var fmt = self.formatoDe(g), ff = self.FORMATOS[fmt];
        var tam = self.tamanoPieza(g);
        return {
          id: g.id, n: g.n, u: g.u, pesoUd: g.pesoUd || 0,
          producto: g.producto || "", suplente: g.suplente || "",
          formato: fmt,
          pieza: tam,
          piezaUno: self.nombrePieza(g, 1),
          piezaVarias: self.nombrePieza(g, 2),
          atajos: self.atajosDe(g, ff),
          piezaUd: g.u === "ud",
          racionUso: self.racionUso(g),
          racion: g.racion || 0,
          basico: !!g.basico,
          envase: g.envase || 0,
          /* LAS DOS CIFRAS DE LA FICHA TIENEN QUE DIVIDIR POR LO MISMO
             (5-oct-2026). Carlos, mirando el solomillo: «500 gramos, cada ración
             son 220 gramos.. no pueden salir 4 platos que serían 880 gramos». Y
             tenía razón: «cada ración son X g» salía del campo `racion` y «para N
             platos» de la MEDIANA de lo que gastaban las recetas, que era otra
             cosa. Ahora que él ha fijado la ración de cada producto a mano, la
             ración manda: el paquete da envase ÷ ración y la frase cuadra sola.
             Sin `racion` se sigue cayendo a la mediana, como antes. */
          porEnvase: (g.racion > 0 && g.envase > 0)
            ? Math.round(g.envase / g.racion * 10) / 10
            : self.platosQueDa(g, g.envase > 0 ? g.envase : self.racionUso(g)),
          piezas: self.piezasDe(g.id),
          nivel: (f && f.nivel) || null,
          c: (f && f.c > 0) ? f.c : 0,
          contado: !!(f && f.contado),
          marcada: !!f,
          platosLibres: self.platosQueDa(g, Math.max(0, ((f && f.c > 0) ? f.c : 0) - (comp[g.id] || 0))),
          dias: (f && f.f) ? Util.diasEntre(f.f, hoy) : null,
          comprometido: comp[g.id] || 0,
          platos: platos,
          borrable: !platos.length
        };
      });
      var contado = (this.estado.stockSitios || {})[estanteK] || null;
      return {
        zona: zona.n, zonaK: zona.k, estante: est.n, estanteK: estanteK,
        fichas: fichas, total: fichas.length,
        marcadas: fichas.filter(function (x) { return x.marcada; }).length,
        conAlgo: fichas.filter(function (x) { return x.c > 0; }).length,
        dias: contado ? Util.diasEntre(contado, hoy) : null
      };
    },

    /* ---------- EMPEZAR UNA RONDA ----------
       Carlos, 25-sep-2026: «hay un botón que reinicia el control de stock:
       empiezo, lo pulso y comienza por estantes; estante mirado se queda
       marcado, puedo marcar un estante sin mirarlo».

       NO BORRA LAS CANTIDADES. Sólo pone todos los estantes en «sin repasar».
       Lo apuntado la vez anterior sigue valiendo hasta que lo pises, y eso es
       lo que hace que saltarse las especias signifique «siguen como estaban» y
       no «no hay nada» —que metería el estante entero en la lista de la compra
       y es justo el error que la pasada existe para evitar—. Lo que se pierde
       al reiniciar no es el dato, es la CONFIANZA en el dato: la ficha dirá
       «apuntado hace 12 días» hasta que vuelvas a mirarla. */
    /* ---------- EL CORTE DE LA DESPENSA (9-nov-2026) ----------
       Carlos: «el miércoles después de la compra hago un stock completo y
       tomamos ese punto de corte».
       Viene del lío de los huevos: él contó a mano y dijo «huevos quedan 4»,
       y la app decía que no había. Lo que descuadra un recuento es que DESPUÉS
       un día anterior vuelva a tocar la despensa: marcas un ✓ que se te había
       olvidado del lunes, o corriges un día viejo, y eso descuenta otra vez
       sobre lo que acabas de contar con las manos.
       Un recuento es la verdad en ese momento. Así que desde el día en que
       empiezas una ronda, los días ANTERIORES dejan de mover el stock: ni un ✓
       descuenta, ni una ✕ devuelve. Las calorías, los macros y la sal de esos
       días se siguen contando igual; lo único que se congela es la despensa.
       El día del corte sí funciona normal, porque es el día en el que cuentas:
       lo que comas después del recuento tiene que descontarse. */
    corteDespensa: function () { return this.estado.corteDespensa || null; },
    antesDelCorte: function (fecha) {
      var c = this.estado.corteDespensa;
      return !!(c && String(fecha) < String(c));
    },

    iniciarRonda: function () {
      this.estado.stockSitios = {};
      this.estado.rondaStock = Util.hoyISO();
      /* El recuento que empieza hoy fija el corte: lo de antes ya no se toca. */
      this.estado.corteDespensa = Util.hoyISO();
      this._sellarStock();
      this.guardar("stock");
      return true;
    },

    /* ---------- BORRAR DE VERDAD ----------
       «Empezar una ronda» no borra: desprecinta los estantes y conserva las
       cantidades, que es lo que hace que saltarse las especias signifique
       «siguen como estaban». Pero hace falta la otra: empezar de cero sin nada
       apuntado, para probar sin ensuciar y para cuando la despensa ya no se
       parece a lo que dice la app. Va aparte y con confirmación, porque
       deshacerla cuesta una pasada entera. */
    /* ---------- EL SELLO DE LA FOTO DE LA DESPENSA ----------
       Lo apuntado en una pasada es una FOTO, no una suma de trozos: si un
       aparato dice dos botellas y otro dice ninguna, no se fusionan, gana la
       foto más reciente. Y sobre todo: sin esto, BORRAR NO SE PROPAGA. La
       fusión con GitHub coge de la copia remota cualquier clave que falte en
       la tuya, así que vaciar la despensa aquí y sincronizar la devolvía
       entera. (Carlos, 25-sep-2026: «he dado borrar todo lo apuntado, dice que
       lo ha borrado, pone guardado, y al entrar en Puerta siguen los productos
       del pase anterior».) */
    _sellarStock: function () {
      this.estado.stockSello = new Date().toISOString();
    },

    /* «BORRAR TODO LO APUNTADO» SE LLEVA TAMBIÉN LOS CAPRICHOS (25-sep-2026).
       Carlos: «lo quiero esta vez también debe borrarse al ir a iniciar un
       nuevo stock con el botón».

       Y es coherente con lo que acabamos de montar: desde la v229 los caprichos
       se piden DENTRO del pase, con el producto delante. Así que pertenecen a
       esa ronda, no al mundo. Empezar de cero es empezar de cero: ni cantidades
       ni encargos de la vuelta anterior.
       Lo de Hogar no se toca: eso se marca en su propio pase y va por su lado. */
    borrarStock: function () {
      var n = Object.keys(this.estado.stock || {}).length;
      var q = Object.keys(this.estado.quiero || {}).length;
      this.estado.stock = {};
      this.estado.stockSitios = {};
      this.estado.sitiosSaltados = {};
      this.estado.rondaStock = null;
      /* Y LO DE HOGAR TAMBIÉN (25-sep-2026). Desde que Hogar es una zona más
         del recorrido, empezar de cero tiene que dejar también su armario sin
         marcar: si no, la vuelta siguiente arrastraría lo de la anterior. */
      var h = Object.keys(this.estado.hogar || {}).length;
      if (q || h) {
        this.estado.quiero = {};
        this.estado.hogar = {};
        this._sellarPedido();
      }
      this._sello++; this._compCache = null;
      this._sellarStock();
      this.guardar("stock");
      return { fichas: n, caprichos: q, hogar: h };
    },

    /* Dar un estante por visto sin pasar sus fichas. Para las especias, que
       duran meses, o para lo que hoy no piensas abrir. Queda sellado igual,
       pero se anota que no se miró, para poder distinguirlo luego. */
    darPorVisto: function (estanteK) {
      if (!this.estado.stockSitios) this.estado.stockSitios = {};
      this.estado.stockSitios[estanteK] = Util.hoyISO();
      if (!this.estado.sitiosSaltados) this.estado.sitiosSaltados = {};
      this.estado.sitiosSaltados[estanteK] = Util.hoyISO();
      this._sellarStock();
      this.guardar("stock");
      return true;
    },

    /* Al empezar a pasar un estante de verdad, deja de estar «saltado». */
    marcarMirado: function (estanteK) {
      if (this.estado.sitiosSaltados) delete this.estado.sitiosSaltados[estanteK];
      if (!this.estado.stockSitios) this.estado.stockSitios = {};
      this.estado.stockSitios[estanteK] = Util.hoyISO();
      this._sellarStock();
      this.guardar("stock");
      return true;
    },

    /* Cómo va la ronda: qué estantes quedan y cuáles se dieron por vistos. */
    /* Cuántas fichas hay en un estante. Un estante de Hogar cuenta sus
       bayetas; los demás, sus ingredientes. Se usa en los cuatro sitios que
       recorren la casa, para que ninguno se deje media vuelta. */
    cuantasEnEstante: function (k) {
      var h = this.hogarDeEstante(k);
      if (h) return h.length;
      var self = this;
      return (this.estado.ingredientes || []).filter(function (g) {
        return !g.oculta && g.cat !== "Restaurante y bar" && self.sitioDe(g) === k;
      }).length;
    },

    /* ---------- CUÁNDO EMPEZÓ LA RONDA ----------
       Antes esto sólo sabía de rondas empezadas con el botón, y contaba como
       hecho lo sellado HOY. Dos consecuencias, las dos falsas:
         - Carlos dio la vuelta entera a la casa sin pulsar «Empezar una ronda»
           —que no hace falta para nada— y la pantalla le decía «Sin ronda
           empezada» con 209 fichas apuntadas.
         - Y al día siguiente le habría dicho que no había repasado nada, porque
           los sellos ya no serían de hoy.
       (Carlos, 25-sep-2026: «debería poner ronda iniciada el día de hacer
       stock».)

       Ahora la ronda se deduce de los hechos: empieza cuando se selló el
       PRIMER estante de la vuelta en curso, y un estante está hecho si su sello
       es de esa fecha o posterior. Si pulsas el botón, manda la fecha del
       botón, que es lo que significa «empiezo otra vuelta». */
    estadoRonda: function () {
      var self = this, sellado = this.estado.stockSitios || {},
          saltado = this.estado.sitiosSaltados || {}, hoy = Util.hoyISO();

      var desde = this.estado.rondaStock || null;
      if (!desde) {
        Object.keys(sellado).forEach(function (k) {
          var f = sellado[k];
          if (f && (!desde || f < desde)) desde = f;
        });
      }

      var out = [], hechos = 0, saltados = 0, ultimo = null, viejo = null;
      this.ZONAS.forEach(function (z) {
        z.estantes.forEach(function (e) {
          var n = self.cuantasEnEstante(e.k);
          if (!n) return;
          var f = sellado[e.k] || null;
          if (f && (!ultimo || f > ultimo)) ultimo = f;
          /* EL ESLABÓN MÁS DÉBIL. Lo que decide si te puedes fiar de la foto de
             la despensa no es cuándo diste la última vuelta: es el estante que
             lleva MÁS tiempo sin mirarse. Se guarda con nombre y todo, porque
             saber que hay un dato de hace cuatro meses no sirve de nada si no
             sabes cuál. */
          if (f && (!viejo || f < viejo.f)) viejo = { k: e.k, n: e.n, f: f };
          var hecho = !!(f && desde && f >= desde);
          if (hecho) { hechos++; if (saltado[e.k] && saltado[e.k] >= desde) saltados++; }
          out.push({ k: e.k, n: e.n, zona: z.n, fichas: n, hecho: hecho, esHogar: !!e.hogar,
                     saltado: !!(saltado[e.k] && desde && saltado[e.k] >= desde),
                     dias: f ? Util.diasEntre(f, hoy) : null });
        });
      });
      return { estantes: out, total: out.length, hechos: hechos, saltados: saltados,
               ronda: desde,
               conBoton: !!this.estado.rondaStock,
               ultimo: ultimo,
               diasUltimo: ultimo ? Util.diasEntre(ultimo, hoy) : null,
               masViejo: viejo ? { k: viejo.k, n: viejo.n, f: viejo.f,
                                   dias: Util.diasEntre(viejo.f, hoy) } : null,
               diasDesde: desde ? Util.diasEntre(desde, hoy) : null };
    },

    /* El estante siguiente en el recorrido, para encadenar sin volver al índice. */
    estanteSiguiente: function (estanteK) {
      var planos = [], self = this;
      this.ZONAS.forEach(function (z) {
        z.estantes.forEach(function (e) {
          if (self.cuantasEnEstante(e.k)) planos.push(e.k);
        });
      });
      var i = planos.indexOf(estanteK);
      return (i >= 0 && i + 1 < planos.length) ? planos[i + 1] : null;
    },

    /* ---------- LO QUE NO TIENE SITIO ----------
       Carlos, 24-sep-2026: «cualquier ingrediente nuevo debe aparecer en
       pendiente, y si se usa una receta con él aparece un aviso de que el
       ingrediente no tiene localización».
       Las dos mitades de esa frase están aquí: la lista para la pestaña de
       Localización, y el aviso para cuando ya está metido en un plato. */
    sinColocar: function () {
      var self = this, out = [];
      (this.estado.ingredientes || []).forEach(function (g) {
        if (g.oculta) return;
        if (g.cat === "Restaurante y bar") return;   // no se guarda en casa
        if (self.sitioDe(g)) return;
        out.push(g);
      });
      out.sort(function (a, b) { return a.n.localeCompare(b.n); });
      return out;
    },

    /* Los ingredientes sin estante que usa un plato. Vacío = todo colocado. */
    sinSitioDeReceta: function (recetaId) {
      var self = this, rec = this.receta(recetaId), out = [];
      if (!rec) return out;
      (rec.ing || []).forEach(function (l) {
        var g = self.ingrediente(l.i);
        if (!g || g.oculta) return;
        if (g.cat === "Restaurante y bar") return;
        if (self.sitioDe(g)) return;
        if (out.indexOf(g) < 0) out.push(g);
      });
      return out;
    },

    /* Lo mismo para todo lo planificado de hoy en adelante: lo que alimenta el
       aviso de la pestaña. Devuelve { ingrediente: [nombres de plato] }. */
    avisoSinSitio: function () {
      var self = this, hoy = Util.hoyISO(), fuera = {};
      Object.keys(this.estado.plan || {}).forEach(function (fecha) {
        if (fecha < hoy) return;
        var dia = self.estado.plan[fecha];
        if (!dia) return;
        ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (toma) {
          if (self.esFuera(fecha, toma)) return;
          (dia[toma] || []).forEach(function (rid) {
            var rec = self.receta(rid);
            if (!rec) return;
            self.sinSitioDeReceta(rid).forEach(function (g) {
              if (!fuera[g.id]) fuera[g.id] = { n: g.n, platos: [] };
              if (fuera[g.id].platos.indexOf(rec.n) < 0) fuera[g.id].platos.push(rec.n);
            });
          });
        });
      });
      return fuera;
    },

    nombreSitio: function (k) {
      var n = k;
      this.SITIOS.forEach(function (s) { if (s.k === k) n = s.n; });
      return n;
    },

    /* ---------- stock ---------- */
    fichaStock: function (id) { return (this.estado.stock || {})[id] || null; },
    stockDe: function (id) {
      var f = this.fichaStock(id);
      return f && f.c > 0 ? f.c : 0;
    },
    /* Escribir la cifra es confirmarla: se sella con la fecha de hoy y deja de
       estar pendiente. Cero no se borra —«hoy no queda» es un dato—, pero sí se
       limpia si nunca se había contado. */
    ponerStock: function (id, c) {
      if (!this.estado.stock) this.estado.stock = {};
      c = Number(c);
      if (!(c >= 0)) { delete this.estado.stock[id]; }
      else this.estado.stock[id] = { c: Math.round(c * 100) / 100, f: Util.hoyISO(), t: new Date().toISOString() };
      this._sellarStock();
      var sitio = this.sitioDe(id);
      if (sitio) {
        if (!this.estado.stockSitios) this.estado.stockSitios = {};
        this.estado.stockSitios[sitio] = Util.hoyISO();
      }
      this.guardar("stock");
    },

    /* ---------- comprometido ----------
       Se calcula de una vez para todos los ingredientes y se guarda en caché
       hasta el siguiente guardado: preguntarlo ingrediente a ingrediente
       recorrería el plan entero ciento ochenta veces. */
    /* `hastaISO` (v415): sólo lo comprometido HASTA esa fecha. Ver `generarCompra`. */
    comprometidoTodo: function (hastaISO) {
      if (!hastaISO && this._compCache && this._compSello === this._sello) return this._compCache;
      var self = this, hoy = Util.hoyISO(), fuera = {}, tandas = {};
      Object.keys(this.estado.plan || {}).forEach(function (fecha) {
        if (fecha < hoy) return;                       // el pasado no compromete nada
        if (hastaISO && fecha > hastaISO) return;
        var dia = self.estado.plan[fecha];
        if (!dia) return;
        ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (toma) {
          if (self.esFuera(fecha, toma)) return;       // lo de fuera no sale de tu despensa
          /* 30-oct-2026: ya no se salta por toma apagada. Carlos: «si me lo
             tomo tiene que borrarlo de la despensa y pedirlo». Lo que de
             verdad está puesto compromete despensa igual, haya entreno o no;
             la toma apagada solo deja de RELLENARSE sola (ver `completarDia`
             y el refuerzo de calorías, que sí siguen mirando `tomaActiva`). */
          var personas = self.comensales(fecha, toma);
          var g = self.agrupar(dia[toma], fecha, toma);
          g.orden.forEach(function (rid) {
            if (self.estaComido(fecha, toma, rid)) return;   // ya comido: ya descontado
            var rec = self.receta(rid);
            if (!rec) return;
            var raciones = self.comensalesDePlato(rec, personas, fecha, toma) * g.veces[rid];
            if (rec.tanda) { tandas[rid] = (tandas[rid] || 0) + raciones; return; }
            var factor = raciones / (rec.raciones || 1);
            (rec.ing || []).forEach(function (l) {
              fuera[l.i] = (fuera[l.i] || 0) + l.c * factor;
            });
          });
        });
      });
      /* Una tanda se hace entera aunque solo se coma una porción: compromete
         tandas completas, igual que la compra las pide completas. */
      Object.keys(tandas).forEach(function (rid) {
        var rec = self.receta(rid);
        if (!rec) return;
        var n = Math.ceil(tandas[rid] / (rec.raciones || 1)) || 1;
        (rec.ing || []).forEach(function (l) { fuera[l.i] = (fuera[l.i] || 0) + l.c * n; });
      });
      if (hastaISO) return fuera;
      this._compCache = fuera;
      this._compSello = this._sello;
      return fuera;
    },
    comprometido: function (id) { return this.comprometidoTodo()[id] || 0; },
    libre: function (id) {
      var l = this.stockDe(id) - this.comprometido(id);
      return l > 0 ? l : 0;
    },

    /* ================= COMER GASTA DE LA DESPENSA (24-sep-2026) =================
       El tercer movimiento del stock, y faltaba. Sin él la despensa sólo sabía
       subir: entraba al comprar y no salía nunca, así que se inflaba sola hasta
       el siguiente recuento. Medido antes de arreglarlo, con una pizza de 320 g
       y media por cena:

         planifico   stock   0 · comprometido 320 · libre   0
         compro      stock 320 · comprometido 320 · libre   0
         me la como  stock 320 · comprometido   0 · libre 320   <- mentira

       Te la habías comido y la despensa ofrecía una pizza entera. Y encima el
       error crecía al revés de como se espera: comer SUBÍA lo libre, porque lo
       comprometido caía y el stock no.

       CUÁNTAS RACIONES SALEN DE CASA. No son las que come Carlos: son las de
       todos los que se sientan. Pero la corrección de cantidad real («hoy el
       plátano pesó 104 g») es SUYA, de su ración, no de la de los demás. Así
       que las raciones del hogar son las de los otros comensales tal como se
       planificaron, más la suya con su corrección:

           raciones = (personas − 1) × veces  +  factorPlato

       Con un solo comensal queda `factorPlato`, que es la corrección pura. Sin
       corrección, `factorPlato` vale `veces` y queda `personas × veces`, que es
       exactamente lo que comprometió el plato. Los dos extremos salen bien, y
       marcar comido deshace justo lo que reservó planificar. */
    racionesDeCasa: function (fecha, toma, recetaId, veces) {
      var personas = this.comensales(fecha, toma) || 1;
      /* Un plato con dueño sale de la despensa para uno solo (30-sep-2026). */
      personas = this.comensalesDePlato(this.receta(recetaId), personas, fecha, toma) || 1;
      var f = this.factorPlato(fecha, toma, recetaId, veces || 1);
      return (personas - 1) * (veces || 1) + f;
    },

    /* Cuántas veces está puesto ese plato en esa toma. */
    vecesEnToma: function (fecha, toma, recetaId) {
      var dia = this.estado.plan[fecha];
      var lista = (dia && dia[toma]) || [];
      var n = 0;
      lista.forEach(function (x) { if (x === recetaId) n++; });
      return this.racionesPuestas(fecha, toma, recetaId, n || 1);
    },

    /* Lo que ese plato saca de la despensa, ingrediente a ingrediente. */
    gastoDePlato: function (fecha, toma, recetaId) {
      var rec = this.receta(recetaId);
      if (!rec) return null;
      var veces = this.vecesEnToma(fecha, toma, recetaId);
      var factor = this.racionesDeCasa(fecha, toma, recetaId, veces) / (rec.raciones || 1);
      if (!(factor > 0)) return null;
      var out = {}, self = this;
      /* Y LO QUE SALE DE LA DESPENSA ES LO QUE PUSISTE, NO LO QUE PIDE LA FICHA
         (Carlos, 8-nov-2026). Hasta hoy esto contaba siempre `l.c`, asi que un
         peso corregido del dia cambiaba las calorias y la sal del plato pero no
         lo que se descontaba: pesabas 220 g de salmon en vez de 150 y la
         despensa seguia quitando 150. Con un ingrediente que NO pusiste la
         diferencia es entera.
         Se escala cada linea por la razon entre lo pesado y lo que pide la
         receta, y asi se respeta la unidad de la linea: las peras siguen
         contandose en peras y no en gramos. Sin peso, la razon es 1 y aqui no
         cambia nada. */
      var pesos = this.pesosDe(fecha, recetaId);
      (rec.ing || []).forEach(function (l) {
        var q = l.c * factor;
        if (pesos && typeof pesos[l.i] === "number") {
          var g0 = self.gramosDeLinea(l);
          q = (g0 > 0) ? q * (self.gramosLineaCon(l, pesos, rec) / g0) : 0;
        }
        if (q > 0) out[l.i] = (out[l.i] || 0) + q;
      });
      return out;
    },

    gastoApuntado: function (fecha, toma, recetaId) {
      var d = this.estado.gastado && this.estado.gastado[fecha];
      var t = d && d[toma];
      return (t && t[recetaId]) || null;
    },

    /* ---------- al marcar comido ----------
       Lo de fuera de casa no sale de tu despensa, igual que no compromete.
       Si la cuenta se queda corta, el stock va a CERO y la línea queda marcada
       `pte`: en su sitio de la despensa se ve como «por confirmar» y el aviso
       de repasar ese sitio salta solo. No bloquea nada — decisión de Carlos,
       24-sep-2026: «a cero y marcado para repasar». */
    /* ---------- CAMBIAR UN PLATO YA COMIDO RECOLOCA LA DESPENSA (8-oct-2026) ----------
       Carlos: «había puesto dos yogures griegos por error… ahora he editado,
       puesto que solo lo tomé yo, y no ha devuelto uno». El ✓ descontaba lo
       que el plato pedía EN ESE MOMENTO, y cambiar después quién se lo come,
       la media ración, los comensales o la cantidad real ya no tocaba la
       despensa: la nota de lo gastado se quedaba con la cuenta vieja.
       Ahora, si el plato ya había descontado, se recalcula lo que pide y se
       devuelve (o se quita) SOLO LA DIFERENCIA, y la nota queda al día. Se
       aplica aunque la línea esté contada a mano: el cambio es tuyo y es
       posterior, y dice que comiste otra cosa de la que se apuntó. */
    reajustarGasto: function (fecha, toma, recetaId) {
      if (this.antesDelCorte(fecha)) return null;  /* ver «el corte de la despensa» */
      var antes = this.gastoApuntado(fecha, toma, recetaId);
      if (!antes) return null;
      var nuevo = this.esFuera(fecha, toma) ? {} : (this.gastoDePlato(fecha, toma, recetaId) || {});
      var self = this, nota = {}, cambios = [];
      var ids = {};
      Object.keys(antes).forEach(function (id) { ids[id] = 1; });
      Object.keys(nuevo).forEach(function (id) { ids[id] = 1; });
      Object.keys(ids).forEach(function (id) {
        var g = self.ingrediente(id);
        if (!g || !self.sitioDe(g)) return;
        var era = antes[id] || 0;
        var es = Math.round((nuevo[id] || 0) * 100) / 100;
        var delta = Math.round((es - era) * 100) / 100;     /* + quita más, − devuelve */
        if (es > 0) nota[id] = es;
        if (!delta) return;
        var f = self.fichaStock(id);
        var habia = (f && f.c > 0) ? f.c : 0;
        var corto = delta > habia;
        var queda = corto ? 0 : habia - delta;
        if (corto) nota[id] = Math.round((era + habia) * 100) / 100;
        self.estado.stock[id] = { c: Math.round(queda * 100) / 100,
                                  f: (f && f.f) || null,
                                  pte: corto ? "corto" : ((f && f.pte) || false) };
        cambios.push({ id: id, n: g.n.split(" (")[0], delta: delta });
      });
      if (!cambios.length && JSON.stringify(nota) === JSON.stringify(antes)) return null;
      if (cambios.length) this._sellarStock();
      if (Object.keys(nota).length) this.estado.gastado[fecha][toma][recetaId] = nota;
      else this._olvidarGasto(fecha, toma, recetaId);
      return cambios.length ? cambios : null;
    },
    /* Lo mismo para todos los platos ya descontados de una toma (comensales). */
    reajustarToma: function (fecha, toma) {
      var t = this.estado.gastado && this.estado.gastado[fecha] && this.estado.gastado[fecha][toma];
      if (!t) return null;
      var self = this, todos = [];
      Object.keys(t).forEach(function (rid) {
        var c = self.reajustarGasto(fecha, toma, rid);
        if (c) todos = todos.concat(c);
      });
      return todos.length ? todos : null;
    },

    gastarDespensa: function (fecha, toma, recetaId) {
      if (this.antesDelCorte(fecha)) return;      /* ver «el corte de la despensa» */
      if (this.esFuera(fecha, toma)) return;
      if (this.gastoApuntado(fecha, toma, recetaId)) return;   // ya estaba descontado
      var gasto = this.gastoDePlato(fecha, toma, recetaId);
      if (!gasto) return;
      var self = this, hecho = {};
      Object.keys(gasto).forEach(function (id) {
        var g = self.ingrediente(id);
        if (!g || !self.sitioDe(g)) return;        // restaurante y bar no tiene despensa
        var f = self.fichaStock(id);
        var habia = (f && f.c > 0) ? f.c : 0;
        var quita = gasto[id];
        var corto = quita > habia;
        var queda = corto ? 0 : habia - quita;
        hecho[id] = Math.round((corto ? habia : quita) * 100) / 100;
        /* `pte: "corto"` y no `true` a secas: el `pte` de siempre significa
           «lo tienes pero no sabemos cuánto», y el aviso de la despensa lo dice
           con esas palabras. Aquí lo que ha pasado es lo contrario —se gastó
           más de lo que había apuntado—, y con el mismo aviso quedaría al revés
           de lo que ocurrió. Los dos siguen siendo verdad al preguntar `!!pte`. */
        self.estado.stock[id] = { c: Math.round(queda * 100) / 100,
                                  f: (f && f.f) || null,
                                  pte: corto ? "corto" : ((f && f.pte) || false) };
      });
      if (!Object.keys(hecho).length) return;
      /* EL ✓ CAMBIA LA FOTO DE LA DESPENSA, Y TIENE QUE DECIRLO (8-oct-2026).
         Carlos: «ayer hice tortilla de calabacín y hoy seguían los 4 huevos».
         El descuento no ponía la hora de la despensa, así que al sincronizar
         los dos aparatos tenían la MISMA hora y cada uno se quedaba con su
         foto: el ✓ viajaba, el descuento no. Medido antes del arreglo: móvil
         con 0 huevos tras el ✓, ordenador con 4 después de sincronizar. */
      this._sellarStock();
      if (!this.estado.gastado) this.estado.gastado = {};
      if (!this.estado.gastado[fecha]) this.estado.gastado[fecha] = {};
      if (!this.estado.gastado[fecha][toma]) this.estado.gastado[fecha][toma] = {};
      this.estado.gastado[fecha][toma][recetaId] = hecho;
    },

    /* Borra la nota de gasto de un plato SIN devolver nada a la despensa. */
    _olvidarGasto: function (fecha, toma, recetaId) {
      var g = this.estado.gastado;
      if (!g || !g[fecha] || !g[fecha][toma] || !g[fecha][toma][recetaId]) return false;
      delete g[fecha][toma][recetaId];
      if (!Object.keys(g[fecha][toma]).length) delete g[fecha][toma];
      if (!Object.keys(g[fecha]).length) delete g[fecha];
      return true;
    },

    /* Quitar el ✓ devuelve EXACTAMENTE lo que se quitó, ni más. */
    /* LO CONTADO A MANO MANDA SOBRE LO DEVUELTO (7-oct-2026). Si descuentas al
       marcar el ✓ y DESPUÉS cuentas ese producto en la despensa, tu cuenta ya
       sabe lo que te comiste: es lo que hay en la nevera. Devolverle encima lo
       del ✓ lo cuenta dos veces. Hasta hoy pasaba, porque la línea de stock
       sólo guardaba el DÍA en que se contó y no se podía saber si la cuenta fue
       antes o después. Ahora las tres vías de contar a mano sellan la hora en
       `t`, y `gastar` y `devolver` escriben la línea sin ella: si la línea
       TRAE `t`, lo último que la tocó fuiste tú contando, y no se devuelve. */
    devolverDespensa: function (fecha, toma, recetaId) {
      if (this.antesDelCorte(fecha)) return null;  /* ver «el corte de la despensa» */
      var hecho = this.gastoApuntado(fecha, toma, recetaId);
      if (!hecho) return null;
      var self = this, respetados = [];
      Object.keys(hecho).forEach(function (id) {
        var f = self.fichaStock(id);
        if (f && f.t) {
          var gi = self.ingrediente(id);
          respetados.push(gi ? gi.n.split(" (")[0] : id);
          return;
        }
        var habia = (f && f.c > 0) ? f.c : 0;
        self.estado.stock[id] = { c: Math.round((habia + hecho[id]) * 100) / 100,
                                  f: (f && f.f) || null, pte: !!(f && f.pte) };
      });
      this._sellarStock();   // devolver también cambia la foto (ver gastarDespensa)
      var g = this.estado.gastado;
      if (g && g[fecha] && g[fecha][toma]) {
        delete g[fecha][toma][recetaId];
        if (!Object.keys(g[fecha][toma]).length) delete g[fecha][toma];
        if (!Object.keys(g[fecha]).length) delete g[fecha];
      }
      return respetados.length ? respetados : null;
    },

    /* Lo que hay en un sitio de la casa, con su cuenta hecha. */
    loQueHayEn: function (sitio) {
      var self = this, comp = this.comprometidoTodo(), fuera = [];
      (this.estado.ingredientes || []).forEach(function (g) {
        if (g.oculta) return;
        if (self.sitioDe(g) !== sitio) return;
        var f = self.fichaStock(g.id);
        if (!f) return;
        var c = f.c > 0 ? f.c : 0;
        if (!c && !f.pte) return;             // sin nada y ya contado: no estorba
        fuera.push({ id: g.id, n: g.n, u: g.u, pesoUd: g.pesoUd, envase: g.envase,
                     racion: g.racion, formato: self.formatoDe(g),
                     pieza: self.tamanoPieza(g),
                     piezaUno: self.nombrePieza(g, 1), piezaVarias: self.nombrePieza(g, 2),
                     c: c, f: f.f, pte: !!f.pte,
                     comprometido: comp[g.id] || 0,
                     libre: Math.max(0, c - (comp[g.id] || 0)) });
      });
      return this.ordenarComoEnCasa(sitio, fuera);
    },

    /* ================= LO QUE PUEDES GASTAR =================
       Lo primero que sale al añadir un plato: lo que YA está en casa y está
       libre. El orden lo manda lo perecedero —nevera y frutero primero—, porque
       sin fechas de caducidad el sitio donde se guarda algo ya dice lo que corre
       prisa. (Carlos, 22-sep-2026.)

       Dos cosas distintas:
         PRODUCTOS  lo que se come tal cual y está libre. Se reconoce porque el
                    ingrediente tiene `racion`: alguien ya dijo cuánto es una vez.
         RECETAS    las que gastan algo FRESCO que quede libre —solo nevera y
                    frutero—, la que más gasta primero. Con el arroz o el aceite
                    no se ofrece nada: no corren prisa y saldría medio recetario. */

    /* EL CONGELADOR ENTRA (24-sep-2026). Estaba fuera con este motivo escrito
       arriba: «con el arroz o el aceite no se ofrece nada: no corren prisa y
       saldría medio recetario». Para el armario sigue siendo verdad —el aceite
       está en media cocina—, pero en el congelador lo que hay es un lomo de
       bacalao concreto, una bandeja de calamar, unas setas. Carlos lo describió
       así: «si hay bacalao, setas, mango… lo anoto. Luego hago una receta de
       bacalao que necesita cebolla caramelizada. Pues planifica el bacalao y
       sólo pide la cebolla». Con el congelador fuera, esa receta no se ofrecía
       nunca y acababa comprando otro pescado teniendo ése dentro.
       El armario sigue fuera, y a propósito. */
    /* LO QUE CORRE PRISA ES LA NEVERA ENTERA, Y ESTO ESTABA MAL (25-sep-2026).
       Decía `["nevera", "frutero", "congelador"]`, y ahí hay un error de bulto:
       «nevera» es el nombre de la ZONA, no de un estante, y esto se compara
       contra el estante que devuelve `sitioDe`. O sea que nunca encajaba con
       nada: sólo colaban el frutero y el congelador, que resulta que sí son
       estantes.
       Medido: 23 fichas de la nevera no contaban como perecederas —las 12 de
       Carne y las 11 de la Puerta—. Carlos lo cazó con lo suyo: «me debería
       ofrecer una receta con lomo de cerdo Duroc, que es la carne que tengo».
       Estaba en Carne, y Carne no existía para esta cuenta.
       Ahora se pregunta por la ZONA, que es lo que se quería decir desde el
       principio: lo de la nevera corre prisa, lo del armario no. */
    ZONAS_URGENTES: ["nevera"],
    esUrgente: function (sitio) {
      if (!sitio) return false;
      var z = null;
      this.SITIOS.forEach(function (s2) { if (s2.k === sitio) z = s2.zona; });
      return !!z && this.ZONAS_URGENTES.indexOf(z) >= 0;
    },

    ACOMPANAN: ["guarnicion", "postre"],
    vaEnLaToma: function (r, toma) {
      var t = r.tipo || [];
      if (!t.length) return false;
      if (t.indexOf(toma) >= 0) return true;
      if (toma !== "comida" && toma !== "cena") return false;
      for (var i = 0; i < this.ACOMPANAN.length; i++)
        if (t.indexOf(this.ACOMPANAN[i]) >= 0) return true;
      return false;
    },

    /* LO QUE HAY DE VERDAD DISPONIBLE, ingrediente a ingrediente: el stock menos
       lo que ya está prometido a un plato del plan. Lo usan el selector manual y
       el completador, y por eso vive aquí y no dentro de ninguno de los dos. */
    /* LO YA PEDIDO CUENTA COMO SI YA LO TUVIERAS (23-oct-2026). Carlos, sobre
       «Recetas disponibles»: lo que ya está en un pedido ABIERTO de
       Mercadona o Amazon —pedido hecho, todavía sin «Pedido recibido»— va a
       llegar igual que si ya estuviera en casa. No está en el stock (sigue
       en el súper) ni se ha restado de lo comprometido (eso mide lo que
       hace falta, no lo que ya está en camino), así que sumarlo aquí no
       duplica nada: es la pieza que faltaba para que «lo libre» sea de
       verdad lo que vas a tener disponible, no solo lo que hay ahora mismo
       en la despensa. */
    pedidoEnCamino: function () {
      var self = this, en = {};
      Object.keys(this.estado.compraPedido || {}).forEach(function (nom) {
        var p = self.estado.compraPedido[nom];
        if (!p || !p.ids) return;
        Object.keys(p.ids).forEach(function (id) {
          var ing = self.ingrediente(id);
          if (!ing) return;                     // lo de casa no entra en recetas
          var g = ing.envase > 0 ? p.ids[id] * ing.envase : p.ids[id];
          en[id] = (en[id] || 0) + g;
        });
      });
      return en;
    },
    libresTodo: function () {
      var self = this, comp = this.comprometidoTodo(), enCamino = this.pedidoEnCamino(), libres = {};
      (this.estado.ingredientes || []).forEach(function (g) {
        if (g.oculta) return;
        var c = self.stockDe(g.id) + (enCamino[g.id] || 0) - (comp[g.id] || 0);
        if (c > 0.0001) libres[g.id] = { c: c, sitio: self.sitioDe(g) || "", g: g };
      });
      return libres;
    },

    /* ================= ¿QUÉ ME FALTA PARA HACER ESTE PLATO? =================
       Extraído el 1-oct-2026 de dentro de `loQuePuedesGastar`, donde vivía como
       un puñado de funciones privadas. El motivo: «Completar» va a usar la MISMA
       regla que el selector manual, y una regla que vive en dos sitios acaba
       diciendo dos cosas distintas. Aquí está entera y la usan los dos.
       No se ha cambiado ni una coma de la lógica: sólo ha cambiado de casa. */
    /* ¿TENGO ESTA LÍNEA DE LA RECETA EN CASA? Mira lo LIBRE, no el stock: lo que
       ya está prometido a otro plato no se puede prometer dos veces. */
    tengoLinea: function (l, libres) {
      var self = this;
      var g = self.ingrediente(l.i);
      if (!g) return false;
      if (g.basico) return self.stockDe(l.i) > 0.0001 || !self.fichaStock(l.i) ||
                          !!(self.fichaStock(l.i) || {}).pte;
      var x = libres[l.i];
      return !!x && x.c >= l.c - 0.0001;
    },
    /* Un ingrediente MENOR no define el plato: los básicos, las especias, el
       pan y las bebidas. Es la misma familia que ya se salta la app para
       decidir cuál es el ingrediente principal de una receta.

       CON UNA EXCEPCIÓN, y se vio probándolo: el arroz es básico, así que en
       un arroz meloso quedaba de accesorio y la receta salía como «te falta
       poco» faltando el arroz. El ingrediente PRINCIPAL de una receta nunca
       es menor, sea lo que sea. Principal = el primero que no es pan, especia
       ni bebida, que es la regla ya medida en el catálogo (96 % de acierto
       contra lo que Carlos diría). */
    MENOR_CAT: ["Especias y arom\u00e1ticos", "Panader\u00eda", "Bebidas"],
    /* minúsculas y sin tildes, para comparar nombres */
    _pelado: function (x) {
      x = String(x || "").toLowerCase();
      try { return x.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
      catch (e) { return x; }
    },
    /* BUSCAR POR PALABRAS, NO POR UNA CADENA PEGADA (26-oct-2026). Carlos
       escribió «queso cottage» en el + de Pendiente y no salió nada: el
       nombre real es «Queso FRESCO cottage semidesnatado…», y comparar el
       texto escrito como UNA sola cadena no encuentra dos palabras con otra
       de por medio. Cada buscador de la app que compara "lo que escribes"
       contra el nombre de un ingrediente debería pasar por aquí: cada
       palabra escrita tiene que estar en el nombre, en cualquier orden y con
       lo que sea entre medias — así «queso cottage», «cottage queso» o
       «fresco cottage» encuentran la misma ficha. */
    coincideTexto: function (nombre, texto) {
      var n = this._pelado(nombre);
      var palabras = this._pelado(texto).trim().split(/\s+/).filter(Boolean);
      if (!palabras.length) return true;
      return palabras.every(function (p) { return n.indexOf(p) >= 0; });
    },
    principalDe: function (r) {
      var lin = r.ing || [];
      for (var k = 0; k < lin.length; k++) {
        var g = this.ingrediente(lin[k].i);
        if (!g) continue;
        if (this.MENOR_CAT.indexOf(g.cat) < 0) return lin[k].i;
      }
      return null;
    },
    gramosDeLinea: function (l) {
      var g = this.ingrediente(l.i);
      if (!g) return 0;
      return g.u === "ud" ? l.c * (g.pesoUd || 100) : l.c;
    },
    /* ¿EL PLATO LLEVA ESTE INGREDIENTE EN EL NOMBRE? Si el nombre lo dice, es
       del plato por definición: «macarrones con CHORIZO» sin chorizo no son
       esos macarrones, por pocos gramos que sean. */
    nombradoEn: function (r, l) {
      var g = this.ingrediente(l.i);
      if (!g) return false;
      var t = this._pelado(r.n);
      var pal = this._pelado(g.n).split(/[^a-z0-9]+/);
      for (var k = 0; k < pal.length; k++) {
        if (pal[k].length > 4 && t.indexOf(pal[k]) >= 0) return true;
      }
      return false;
    },
    /* ACCESORIO POR CANTIDAD, NO SÓLO POR CATEGORÍA (25-sep-2026).
       Carlos: «Macarrones con chorizo, cebolla caramelizada: solo falta el
       queso para gratinar… debería ser otra opción relevante».

       Tenía razón y la regla se quedaba corta. Iba por categoría, y el
       parmesano es «Lácteos y huevos» igual que el requesón: uno son 110 g y
       el plato se cae sin él, el otro son 15 g de escamas por encima. Lo que
       los separa no es la categoría, es CUÁNTO pesa en el plato.

       Medido sobre las 99 recetas con el umbral del 5 %: cambia 22, y lo que
       degrada es exactamente lo que uno llamaría adorno — las nueces de las
       ensaladas, las escamas de parmesano, la chía, el tomate deshidratado,
       la albahaca. Ninguna receta se queda sin ingredientes mayores.

       Con el freno del nombre: si el plato se llama por ello, es mayor
       aunque sean diez gramos. */
    menorEnPlato: function (l, princ, r, total) {
      var g = this.ingrediente(l.i);
      if (!g) return true;
      if (l.i === princ) return false;
      if (this.nombradoEn(r, l)) return false;
      if (g.basico) return true;
      if (this.MENOR_CAT.indexOf(g.cat) >= 0) return true;
      return total > 0 && this.gramosDeLinea(l) / total < 0.05;
    },


    /* El resumen por receta: qué falta, qué de lo que falta importa, y cuánto
       fresco salvarías haciéndola. Es lo que antes calculaba a mano el bucle de
       `loQuePuedesGastar` y ahora comparte con el completador. */
    faltaParaHacer: function (r, libres) {
      var self = this, lineas = r.ing || [];
      var princ = this.principalDe(r), totalG = 0;
      lineas.forEach(function (l) { totalG += self.gramosDeLinea(l); });
      var faltan = [], faltanMayores = [], fresco = 0, mayoresEnCasa = 0, mayores = 0;
      lineas.forEach(function (l) {
        var g = self.ingrediente(l.i);
        /* UN OPCIONAL NUNCA FALTA (11-nov-2026). Carlos, con el risotto pidiendo
           salsa de trufa: «me gustaría que fuera más flexible el sistema». Un
           ingrediente marcado `op` es un adorno: si lo tienes se lo echas, y si
           no, el plato se hace igual y no bloquea nada. */
        if (l.op) { return; }
        var esMenor = self.menorEnPlato(l, princ, r, totalG);
        if (!esMenor) mayores++;
        if (!self.tengoLinea(l, libres)) {
          faltan.push(g ? g.n : l.i);
          if (!esMenor) faltanMayores.push(g ? g.n : l.i);
          return;
        }
        if (!esMenor) mayoresEnCasa++;
        var x = libres[l.i];
        if (x && self.esUrgente(x.sitio)) fresco += Math.min(l.c, x.c);
      });
      return { faltan: faltan, faltanMayores: faltanMayores, fresco: fresco,
               mayores: mayores, mayoresEnCasa: mayoresEnCasa, lineas: lineas.length };
    },

    loQuePuedesGastar: function (toma) {
      var self = this, comp = this.comprometidoTodo();
      var orden = {}, i;
      for (i = 0; i < this.SITIOS.length; i++) orden[this.SITIOS[i].k] = i;

      /* lo libre, por ingrediente */
      /* TENERLO NO DEPENDE DE HABERLO COLOCADO (25-sep-2026). Esto se saltaba
         todo lo que no tuviera estante, y con ello se caían fichas con stock
         apuntado: la mozzarella, el requesón y el parmesano no están colocados,
         así que unos macarrones con los trece ingredientes contados en casa
         salían como que faltaban tres. Carlos lo vio al revés —«solo falta el
         queso para gratinar»— y tenía más razón de la que creía: no faltaba ni
         eso.
         El estante sirve para saber si algo CORRE PRISA y para ordenar, no para
         saber si lo tienes. Lo que dice si lo tienes es la cifra. */
      var libres = this.libresTodo();

      /* --- productos listos para comer tal cual --- */
      var productos = [];
      Object.keys(libres).forEach(function (id) {
        var x = libres[id];
        if (x.g.racion == null) return;              // no es algo que se coma solo
        var cant = Math.min(x.g.racion, x.c);
        if (!(cant > 0)) return;
        productos.push({ id: id, n: x.g.n, u: x.g.u, pesoUd: x.g.pesoUd,
                         sitio: x.sitio, libre: x.c, racion: cant });
      });
      productos.sort(function (a, b) {
        /* lo que no tiene estante va al final, no delante por ser `undefined` */
        var oa = orden[a.sitio] === undefined ? 999 : orden[a.sitio];
        var ob = orden[b.sitio] === undefined ? 999 : orden[b.sitio];
        if (oa !== ob) return oa - ob;
        return a.n.localeCompare(b.n);
      });

      /* ============ LO QUE PUEDES HACER HOY SIN COMPRAR NADA ============
         Carlos, 25-sep-2026, nada más terminar la primera ronda de stock:
         «debería ofrecer platos que se puedan hacer aunque sea de despensa… si
         puedo hacer un arroz entero y unos macarrones debería ser lo primero
         entre lo que elegir».

         Es una regla DISTINTA de la que había, y las dos valen:
           gastar lo perecedero  el bacalao que se estropea (lo de antes)
           poder cocinarlo hoy   el arroz entero, sin pisar el súper (esto)
         La segunda es la que convierte el stock en un menú, y por eso va
         primero: acabas de recorrer la casa apuntando lo que hay, y lo que
         quieres ver es qué cenas salen de ahí.

         Aquí el armario SÍ cuenta. Estaba fuera a propósito para la regla de lo
         perecedero —«con el arroz o el aceite saldría medio recetario»—, pero
         para esta pregunta el arroz es justo lo que la contesta.

         LOS BÁSICOS SE DAN POR SUPUESTOS. Son 22: el aceite, la sal, el arroz,
         la pasta. Si hubiera que tenerlos apuntados uno a uno, con no haber
         contado el aceite NINGUNA receta saldría completa nunca. Es el mismo
         criterio que ya usa la lista de la compra, que los saca aparte en
         «Revisa la despensa» en vez de pedirlos por cuenta. Si apuntas que no
         hay, entonces sí falta.

         Y dos escalones, porque medido sobre el recetario: 44 de las 99 recetas
         llevan de 7 a 10 ingredientes. Exigir las diez exactas dejaría la lista
         vacía casi siempre, y por eso existe «te falta poco»: están todos los
         ingredientes que definen el plato y falta algo de acompañamiento. */
      /* ¿ESTA RECETA PINTA EN ESTA TOMA? No basta con mirar `tipo`: hay 12
         guarniciones y 18 postres que no llevan «comida» ni «cena» y sin
         embargo es justo donde van. Se vio al podar por toma: desapareció
         «Tomates asados en airfryer», que es una guarnición de comida de toda
         la vida. En un picoteo no entran: un almuerzo no lleva guarnición. */
      var enteras = [], casi = [], recetas = [];
      this.visibles().forEach(function (r) {
        if (r.grupo === "suelto") return;            // eso ya sale como producto
        var lineas = r.ing || [];
        if (!lineas.length) return;
        /* UN INGREDIENTE NO ES UN PLATO (25-sep-2026). Carlos: «no debería
           ofrecer pan tostado Ortiz… y poco más debería ofrecer». Son siete en
           todo el recetario —pan de mesa, pan tostado, agua con gas, Pepsi,
           plátano, pistachos y patatas de bolsa— y ninguno es algo que decidas
           cocinar: son acompañamientos, y el pan además entra solo como fijo.
           Salían arriba del todo porque con un ingrediente siempre los tienes
           completos. Para eso está la sección «Un ingrediente solo». */
        if (lineas.length < 2) return;
        var propia = self.vaEnLaToma(r, toma);

        /* ---- ¿la puedo hacer entera? ---- */
        var res = self.faltaParaHacer(r, libres);
        var faltan = res.faltan, faltanMayores = res.faltanMayores;
        var frescoQueGasta = res.fresco, mayoresEnCasa = res.mayoresEnCasa;

        if (!faltan.length) {
          enteras.push({ id: r.id, n: r.n, propia: propia, fresco: frescoQueGasta,
                         ing: lineas.length });
          return;
        }
        /* «Te falta poco» exige que quede algo del plato en pie: sin ningún
           ingrediente mayor en casa no te falta poco, te falta el plato. Se vio
           con «Pan tostado Ortiz», cuyo único ingrediente es el propio pan: sin
           pan salía como «te falta poco» faltando todo. */
        if (!faltanMayores.length && mayoresEnCasa > 0 && faltan.length <= 3) {
          casi.push({ id: r.id, n: r.n, propia: propia, fresco: frescoQueGasta,
                      faltan: faltan });
          return;
        }
        /* ---- si no, ¿al menos gasta algo que corre prisa? ---- */
        var gasta = 0, cuales = [];
        lineas.forEach(function (l) {
          var x = libres[l.i];
          if (!x || !self.esUrgente(x.sitio)) return;
          gasta += Math.min(l.c, x.c);
          cuales.push(x.g.n);
        });
        if (!gasta) return;
        /* También dice QUÉ FALTA. Carlos, 25-sep-2026: «me ofrece perritos pero
           creo que no tengo salchichas». Y no las tiene: la ficha de las
           salchichas ni siquiera está colocada. La receta salía aquí porque
           gasta una cebolla del frutero, que es verdad, pero enseñada a secas
           parecía un «puedes hacer esto». Ahora se ve el precio. */
        recetas.push({ id: r.id, n: r.n, gasta: gasta, cuales: cuales, propia: propia,
                       faltan: faltan, faltanMayores: faltanMayores });
      });

      /* Dentro de cada escalón: primero lo que encaja con la toma, y luego lo
         que más fresco gasta — así, entre dos platos que puedes hacer enteros,
         gana el que salva algo que se estropea. */
      function ordenar(a, b) {
        if (a.propia !== b.propia) return a.propia ? -1 : 1;
        if (b.fresco !== a.fresco) return b.fresco - a.fresco;
        return a.n.localeCompare(b.n);
      }
      enteras.sort(ordenar);
      casi.sort(ordenar);
      recetas.sort(function (a, b) {
        if (a.propia !== b.propia) return a.propia ? -1 : 1;
        /* a igualdad, primero lo que menos te falta: una receta a la que le
           falta un ingrediente es más útil que una a la que le faltan seis */
        if (a.faltanMayores.length !== b.faltanMayores.length)
          return a.faltanMayores.length - b.faltanMayores.length;
        return b.gasta - a.gasta;
      });

      /* FUERA LOS DESAYUNOS DE UNA COMIDA (25-sep-2026). Carlos: «me ofrece
         desayunos y cosas poco relevantes». La regla de antes era no descartar
         nunca por toma —«las tomas son una sugerencia»— y con un solo escalón
         se aguantaba, porque la lista era corta. Con tres escalones, el de «lo
         puedes hacer entero» se llenaba de yogur con avena y leche con café:
         son las recetas de dos ingredientes, y por eso salen completas siempre.
         Ahora, si hay al menos tres de la toma en un escalón, las de otra toma
         sobran. Si no llega a tres, se quedan: más vale una sugerencia rara que
         una lista vacía. */
      function podar(lista) {
        var propias = lista.filter(function (x) { return x.propia; });
        /* Sólo las de la toma, y punto. El primer intento dejaba pasar las
           demás cuando el escalón quedaba vacío, con el argumento de que más
           vale una sugerencia rara que nada. Probándolo se ve que no: en una
           COMIDA, «lo puedes hacer entero: leche con café descafeinado» es peor
           que no enseñar nada, porque el escalón de abajo sí trae las buenas.
           Un escalón vacío no deja tirado a nadie: los otros dos siguen, y
           arriba está el buscador con el recetario entero. */
        return propias;
      }
      return { productos: productos.slice(0, 14),
               enteras: podar(enteras).slice(0, 10),
               casi: podar(casi).slice(0, 8),
               recetas: podar(recetas).slice(0, 8),
               /* las listas completas, sin recortar: sólo las usan las pruebas */
               _todas: { enteras: podar(enteras), casi: podar(casi), recetas: podar(recetas) } };
    },

    /* ================= HOGAR =================
       Limpieza, menaje de cocina, aseo y mascota. La línea ES el producto, con
       su marca y su formato: lo que viaja a Amazon es ese nombre, así que una
       línea sin marca no es comprable. Las que vienen de fábrica traen un nombre
       genérico y `pendiente:true`; al ponerles marca dejan de estar pendientes y
       el genérico se guarda debajo para poder reconocerlas dentro de seis meses.

       Nada de stock aquí: estas listas son manuales, marcas lo que te falta y ya.
       Llevar el inventario de las bayetas es trabajo que no paga. */

    APARTADOS: [
      { k: "Limpieza", n: "Limpieza" },
      { k: "Menaje",   n: "Menaje de cocina" },
      { k: "Aseo",     n: "Aseo" },
      { k: "Mascota",  n: "Mascota" }
    ],
    CAJONES: [
      { k: "amazon",      n: "Amazon" },
      { k: "super",       n: "Súper" },
      { k: "suscripcion",  n: "Suscripción" },
      { k: "aparte",      n: "Compra aparte" }
    ],
    nombreCajon: function (k) {
      var n = k;
      this.CAJONES.forEach(function (c) { if (c.k === k) n = c.n; });
      return n;
    },

    hogarDe: function (id) {
      var fuera = null;
      (this.estado.hogarLista || []).forEach(function (x) { if (x.id === id) fuera = x; });
      return fuera;
    },
    faltaHogar: function (id) {
      var m = (this.estado.hogar || {})[id];
      return !!(m && m.falta);
    },
    cantidadHogar: function (id) {
      var m = (this.estado.hogar || {})[id];
      return (m && m.c > 0) ? m.c : 1;
    },
    /* Marcar que falta. Un producto de suscripción marcado «si lo necesitas
       ahora» sale esa vez por Amazon sin dejar de ser de suscripción. */
    marcarFaltaHogar: function (id, si, c) {
      if (!this.estado.hogar) this.estado.hogar = {};
      if (si) this.estado.hogar[id] = { falta: true, c: (c > 0 ? c : 1) };
      else delete this.estado.hogar[id];
      this.guardar("hogar");
    },
    /* Editar la línea: al ponerle marca deja de ser genérica. El nombre de
       fábrica se queda como `generico` para poder reconocerla. */
    guardarHogar: function (id, datos) {
      var x = this.hogarDe(id);
      if (!x) return false;
      if (datos.n && datos.n !== x.n) {
        if (x.pendiente && !x.generico) x.generico = x.n;
        x.n = String(datos.n).slice(0, 90);
        delete x.pendiente;
      }
      if (datos.suplente !== undefined) {
        if (datos.suplente) x.suplente = String(datos.suplente).slice(0, 90);
        else delete x.suplente;
      }
      if (datos.cajon) x.cajon = datos.cajon;
      if (datos.cat) x.cat = datos.cat;
      x.editado = true;
      this.guardar("hogar");
      return true;
    },
    crearHogar: function (n, cat, cajon) {
      n = String(n || "").trim().slice(0, 90);
      if (!n) return null;
      var id = "hg_" + Date.now().toString(36);
      if (!this.estado.hogarLista) this.estado.hogarLista = [];
      this.estado.hogarLista.push({ id: id, n: n, rev: 1,
        cat: cat || "Limpieza", cajon: cajon || "amazon", editado: true });
      this.guardar("hogar");
      return id;
    },
    borrarHogar: function (id) {
      var x = this.hogarDe(id);
      if (!x) return;
      x.oculta = true; x.editado = true;     /* se retira, no se borra */
      delete (this.estado.hogar || {})[id];
      this.guardar("hogar");
    },
    /* Lo de Hogar que hay que comprar, repartido por cajón. La suscripción no
       sale nunca: llega sola. */
    compraHogar: function () {
      var self = this, fuera = { amazon: [], super: [] };
      (this.estado.hogarLista || []).forEach(function (x) {
        if (x.oculta) return;
        if (!self.faltaHogar(x.id)) return;
        if (x.cajon === "aparte") return;                       /* se pide por su cuenta */
        var cajon = x.cajon === "super" ? "super" : "amazon";   /* suscripción marcada = Amazon esta vez */
        fuera[cajon].push({ id: x.id, n: x.n, cat: x.cat, suplente: x.suplente || "",
                            c: self.cantidadHogar(x.id), pendiente: !!x.pendiente,
                            tienda: x.tienda || "",
                            suscripcion: x.cajon === "suscripcion" });
      });
      ["amazon", "super"].forEach(function (k) {
        fuera[k].sort(function (a, b) {
          if (a.cat !== b.cat) return String(a.cat).localeCompare(String(b.cat));
          return a.n.localeCompare(b.n);
        });
      });
      return fuera;
    },

    /* ================= LOS CAJONES DE LA COMPRA =================
       Amazon · Súper · Suscripción. Es una propiedad del PRODUCTO, y vale igual
       para la comida y para lo de casa.

       POR DEFECTO, AMAZON. Carlos compra casi todo en Amazon Fresh, fresco
       incluido (22-sep-2026). Antes el reparto era al revés —solo el armario a
       Amazon— y estaba del revés: con Fresh, la carne y la verdura también
       necesitan marca y formato, porque ese nombre es el que viaja al pedido.

       Lo que NO se compra ahí lleva su `cajon` escrito y entonces manda el suyo:
       el pan sin sal es de Ahorramás y no va a estar en Amazon nunca. */
    /* La SEMILLA del catálogo, por id. Hace falta para dos campos que son míos y
       no tuyos: dónde se compra algo no es una corrección de etiqueta. */
    semillaIng: function (id) {
      if (!this._semIng) {
        this._semIng = {};
        var c = (SEMILLA_BASE && SEMILLA_BASE.ingObj) || null;
        if (c) { Object.keys(c).forEach(function (k) { this._semIng[k] = c[k]; }, this); }
        else (global.DATOS_INGREDIENTES || []).forEach(function (x) { if (x && x.id) this._semIng[x.id] = x; }, this);
      }
      return this._semIng[id] || null;
    },

    /* EN QUÉ TIENDA, cuando el cajón es «super». Nunca se edita a mano en la app,
       así que manda siempre la semilla: si tú corregiste una ficha en el móvil el
       22-sep, tu versión no puede saber nada de un campo que nació el 23. */
    /* Las tiendas donde se compra algo del catálogo (v416): son las casillas
       de la compra, aunque esa vez no haya nada que comprar en ellas. */
    tiendasConocidas: function () {
      var self = this, vistas = {}, out = [];
      var poner = function (t) { if (t && !vistas[t]) { vistas[t] = 1; out.push(t); } };
      (this.estado.ingredientes || []).forEach(function (g) {
        if (g.oculta || self.modoPedir(g) === "nunca") return;
        var c = self.cajonDe(g);
        if (c === "amazon") poner("Amazon");
        else if (c === "super") poner(self.tiendaDe(g));
      });
      (this.estado.hogarLista || []).forEach(function (x) {
        if (x.oculta || x.cajon === "aparte") return;
        poner(x.cajon === "super" ? x.tienda : "Amazon");
      });
      /* «MERCADONA TIENDA» (23-oct-2026). Carlos: cuando baja a la tienda en
         persona —no el pedido online de siempre— prefiere una lista propia
         para anotar ahí lo que compra con el «+», separada del pedido
         online. No la pide ningún ingrediente —no es la tienda de ficha de
         nada—, así que se añade a mano, siempre, vacía hasta que se use el
         «+». */
      poner("Mercadona Tienda");
      return out;
    },

    tiendaDe: function (id) {
      var g = typeof id === "string" ? this.ingrediente(id) : id;
      var s = this.semillaIng(g ? g.id : id);
      return (g && g.tienda) || (s && s.tienda) || "";
    },

    cajonDe: function (id) {
      var g = typeof id === "string" ? this.ingrediente(id) : id;
      if (!g) return "amazon";
      /* EL CAJÓN «APARTE» MANDA DESDE LA SEMILLA, y solo ése (23-sep-2026). Nació
         hoy, así que ninguna ficha guardada puede llevarlo elegido a mano: si la
         semilla lo dice, es mío y es nuevo. Sin esto, un ingrediente que hubieras
         corregido antes —el Evowhey, sin ir más lejos— conservaría su cajón viejo
         y se colaría en la lista de Súper, que es justo lo que queremos evitar.
         Los demás cajones NO se tocan: ahí mandas tú, que puedes cambiarlos en la
         ficha del ingrediente. */
      var s = this.semillaIng(g.id);
      if (s && s.cajon === "aparte") return "aparte";
      return g.cajon || "amazon";
    },

    /* ---------- ESTADOS DE UNA LÍNEA DE LA COMPRA ----------
       por pedir → pedido → comprado, y «falta» como excepción.
       Tachar es PEDIR, no recibir: lo que entra en casa entra al confirmar. */
    /* LA RESPUESTA A «¿QUIERES COMPRARLO ESTA VEZ?» (11-nov-2026).
       `n > 0` es que sí, con esa cantidad en piezas; `0` o nada es que no.
       Las dos duran hasta la siguiente compra: `confirmarCompra` las borra. */
    responderSugerido: function (id, n) {
      if (!this.estado.sugerido) this.estado.sugerido = {};
      n = Number(n);
      if (n > 0) this.estado.sugerido[id] = { n: n, t: new Date().toISOString() };
      else this.estado.sugerido[id] = { no: true, t: new Date().toISOString() };
      this.guardar("compra");
      return true;
    },
    /* Volver a dejarlo sin contestar: la pregunta reaparece. */
    olvidarSugerido: function (id) {
      if (this.estado.sugerido) delete this.estado.sugerido[id];
      this.guardar("compra");
      return true;
    },
    estaPedido: function (id) { return !!this.estado.compraMarcada[id]; },
    ponerPedido: function (id, si) {
      if (si) this.estado.compraMarcada[id] = true;
      else delete this.estado.compraMarcada[id];
      this.guardar("compra");
    },

    /* CONFIRMAR LA COMPRA. Lo normal es que todo haya llegado: solo se pasan las
       excepciones. `faltas` es { ingredienteId: cuantosEnvasesLlegaron }.
       Lo que llega sube el stock; lo que no, se va a la lista de recados. */
    /* ============ CÓMO SE PIDE CADA COSA ============
       La tercera pata, después de DÓNDE está en casa (`sitio`) y EN QUÉ viene
       (`formato`). Contesta a una pregunta que hasta ahora no tenía respuesta
       escrita en ningún sitio: **cuando ningún plato lo pide, ¿qué pasa?**

       Y no era una pregunta menor. Medido el 25-sep-2026 sobre las 235 fichas
       visibles: 71 —el 30 %— no las pide ninguna receta Y no tienen mínimo. O
       sea que NUNCA entran solas en una lista de la compra. Son los yogures, el
       pan, la fruta que se come sin receta, la cerveza. Todo eso se compraba de
       memoria, fuera de la app.

       Cuatro formas, y la elige Carlos ficha a ficha desde el gestor:
         menu      solo cuando un plato lo pide. Es lo de siempre y el defecto.
         minimo    además se repone solo: si baja del mínimo, entra el lote.
                   Es una ORDEN PERMANENTE, y por eso tiene que ser para pocas
                   cosas — «la leche sí, las fantas zero no».
         capricho  hay que pedirlo a mano. No se repone nunca solo, pero la app
                   te lo pone a un toque en «lo quiero esta vez».
         nunca     no entra en ninguna lista, lo pida quien lo pida: lo de
                   restaurante, la suscripción de SodaStream, lo de HSN y
                   Decathlon que pide él aparte.

       Lo de `nunca` ESTABA YA, pero escondido en dos condiciones dentro de
       `generarCompra` —«si es Restaurante y bar, fuera» y «si el cajón es
       suscripción o aparte, fuera»—. Eso es una regla de negocio metida en el
       código donde nadie la ve ni la puede cambiar. Ahora está en la ficha. */
    MODOS_PEDIR: [
      { k: "menu",     n: "Lo pide el menú",   c: "Solo cuando un plato lo necesita" },
      { k: "minimo",   n: "No debe faltar",    c: "Se repone solo hasta el mínimo" },
      { k: "capricho", n: "Solo si lo pido",   c: "A mano, cuando lo quieras" },
      { k: "nunca",    n: "Nunca en la lista", c: "No se compra por aquí" }
    ],

    /* El modo de una ficha. Si no lo ha puesto él, se DEDUCE — y se deduce de
       forma que la lista salga exactamente igual que salía antes de existir
       este campo. Eso es lo que permite estrenarlo sin que cambie nada el
       primer día: lo que cambia es que ahora se ve y se puede tocar. */
    modoPedir: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      if (!g) return "menu";
      if (g.pedir) return g.pedir;
      if (g.cat === "Restaurante y bar") return "nunca";
      /* Por `cajonDe`, no por `g.cajon`: «aparte» puede venir de la semilla
         aunque la copia guardada diga otra cosa, y así era como lo miraba la
         lista antes. Mismo resultado exacto. */
      var caj = this.cajonDe(g);
      if (caj === "suscripcion" || caj === "aparte") return "nunca";
      if (g.minimo > 0) return "minimo";
      return "menu";
    },
    nombreModo: function (k) {
      for (var i = 0; i < this.MODOS_PEDIR.length; i++)
        if (this.MODOS_PEDIR[i].k === k) return this.MODOS_PEDIR[i].n;
      return k;
    },

    ponerModoPedir: function (id, modo) {
      var g = this.ingrediente(id);
      if (!g) return false;
      g.pedir = modo;
      /* Poner «no debe faltar» sin decir cuánto no significa nada: se arranca
         con un mínimo de 1 y un lote de 1, y él lo ajusta.

         AL SALIR DE ESE MODO LOS NÚMEROS NO SE BORRAN (25-sep-2026). Los
         borraba, con el argumento de no dejar una orden permanente dormida.
         Pero la orden no la da el número: la da el MODO, y `generarCompra` ya
         no mira el mínimo de nada que no esté en «no debe faltar». Borrarlos
         solo servía para que un botón de lote —«todas las latas a lo pide el
         menú»— se llevara por delante el 7 y el 24 de la Mahou, que costaron
         una conversación entera. Se quedan guardados y en silencio. */
      if (modo === "minimo") { if (!(g.minimo > 0)) g.minimo = 1; if (!(g.lote > 0)) g.lote = 1; }
      this.marcarTuyo(g);
      this.guardar("catalogo");
      return true;
    },

    /* En LOTE, que es como trabaja él: «todas las latas de bebida, no debe
       faltar». Nunca una decisión por elemento. */
    modoPedirLote: function (ids, modo) {
      var self = this, n = 0;
      (ids || []).forEach(function (id) { if (self.ponerModoPedir(id, modo)) n++; });
      return n;
    },

    ponerMinimoLote: function (id, minimo, lote) {
      var g = this.ingrediente(id);
      if (!g) return false;
      g.minimo = minimo > 0 ? minimo : 1;
      g.lote = lote > 0 ? lote : 1;
      g.pedir = "minimo";
      this.marcarTuyo(g);
      this.guardar("catalogo");
      return true;
    },

    /* Poner el contenedor de golpe a un grupo: las 68 fichas sin formato no se
       arreglan una a una. */
    ponerFormatoLote: function (ids, formato) {
      var self = this, n = 0;
      (ids || []).forEach(function (id) {
        var g = self.ingrediente(id);
        if (!g) return;
        g.formato = formato;
        self.marcarTuyo(g);
        n++;
      });
      if (n) this.guardar("catalogo");
      return n;
    },

    /* LO QUE VE EL GESTOR: las fichas agrupadas por contenedor, que es el eje
       que eligió Carlos — «todas las bolsas juntas» — porque es el que permite
       decidir por lotes y el que deja a la vista las que no tienen contenedor. */
    gestorPedir: function (filtro) {
      var self = this, grupos = {}, cuenta = { menu: 0, minimo: 0, capricho: 0, nunca: 0 };
      var q = filtro ? String(filtro).trim().toLowerCase() : "";
      (this.estado.ingredientes || []).forEach(function (g) {
        if (g.oculta) return;
        var modo = self.modoPedir(g);
        cuenta[modo] = (cuenta[modo] || 0) + 1;
        if (q && g.n.toLowerCase().indexOf(q) < 0) return;
        var k = g.formato || "";
        if (!grupos[k]) grupos[k] = { k: k, fichas: [], modos: { menu: 0, minimo: 0, capricho: 0, nunca: 0 } };
        grupos[k].modos[modo]++;
        grupos[k].fichas.push({
          id: g.id, n: g.n, cat: g.cat, modo: modo,
          minimo: g.minimo || 0, lote: g.lote || 0,
          pieza: self.tamanoPieza(g), u: g.u, pesoUd: g.pesoUd || 0,
          puesto: !!g.pedir,
          platos: self.cuantasRecetas(g.id)
        });
      });
      var fuera = Object.keys(grupos).map(function (k) {
        var ff = self.FORMATOS[k];
        grupos[k].n = ff ? (ff.n[1].charAt(0).toUpperCase() + ff.n[1].slice(1)) : "Sin contenedor";
        grupos[k].fichas.sort(function (a, b) { return a.n.localeCompare(b.n); });
        return grupos[k];
      });
      /* Las que no tienen contenedor, primero: son las que hay que arreglar. */
      fuera.sort(function (a, b) {
        if (!a.k !== !b.k) return a.k ? 1 : -1;
        return b.fichas.length - a.fichas.length;
      });
      return { grupos: fuera, cuenta: cuenta };
    },

    /* En cuántas recetas sale. Se usa para avisar antes de poner «nunca» en
       algo que un plato necesita. */
    cuantasRecetas: function (id) {
      if (!this._cacheUsos) {
        var u = {};
        (this.estado.recetas || []).forEach(function (r) {
          (r.ing || []).forEach(function (l) { u[l.i] = (u[l.i] || 0) + 1; });
        });
        this._cacheUsos = u;
      }
      return this._cacheUsos[id] || 0;
    },
    _cacheUsos: null,

    /* ---------- «LO QUIERO ESTA VEZ» ----------
       Carlos, 25-sep-2026, al ver adónde llevaba ponerle mínimo a todo: «no voy
       a tener refrescos azucarados, no deberían tener un stock mínimo; debería
       añadirse una categoría para añadir a la lista de la compra algo por
       capricho».

       Y tenía razón en lo de fondo: un mínimo es una ORDEN PERMANENTE —la app
       se compromete a que en tu casa siempre haya siete cervezas—. Eso vale
       para la leche y es justo lo contrario de lo que quiere para un capricho.
       Así que hay tres cosas distintas y esta era la que faltaba:
         lo pide el menú   -> entra solo
         no puede faltar   -> mínimo, y que sean pocas cosas
         lo quiero HOY     -> esto: un toque, entra en la próxima compra, y al
                              confirmarla se borra. Sin permanencia.
       Por defecto, lo que no tiene mínimo NO está en casa: si quiere una bolsa
       de doritos la pide esa semana a propósito, y ese pequeño esfuerzo es la
       fricción que hoy no existía. */
    /* ---------- LO HECHO EN CASA (v382, 4-oct-2026) ----------
       Carlos: «Control de stock en congelador y, si no hay, cuando haga el stock
       aparezca un botón de "Renovar ingredientes", y al pulsarlo añada a la lista
       de la compra las dos peras y la manzana. Vale para productos que hago yo y,
       si no hay, tengo que volver a preparar». Y decidió: que salga cuando quede
       POCO (menos de lo que pide una receta), y un botón «Lo he preparado» que
       sume al stock y descuente los ingredientes.

       Una ficha casera lleva `casero: { receta, rinde }`: la receta del LOTE y
       cuánto sale (en las unidades de la ficha: cubitos). Nunca se compra
       (`pedir: "nunca"`), pero tiene stock como cualquier otra cosa y el menú
       la descuenta al comer. */
    esCasero: function (g) {
      if (typeof g === "string") g = this.ingrediente(g);
      return !!(g && g.casero && g.casero.receta);
    },
    /* Poco = lo que queda libre (descontado lo que ya pide el menú) no llega
       para una receta: la ración de la ficha es lo que lleva un plato. */
    caseroPoco: function (id) {
      var g = this.ingrediente(id);
      if (!this.esCasero(g)) return false;
      var libre = this.stockDe(id) - ((this.comprometidoTodo() || {})[id] || 0);
      return libre < (g.racion > 0 ? g.racion : 1);
    },
    /* Pide para la próxima compra lo que lleva el lote. Sin los básicos (la
       canela, el aceite…), que ya tienen su propio mínimo y se reponen solos. */
    renovarCasero: function (id) {
      var g = this.ingrediente(id), self = this, puestos = [];
      if (!this.esCasero(g)) return puestos;
      var r = this.receta(g.casero.receta);
      if (!r) return puestos;
      (r.ing || []).forEach(function (l) {
        var ing = self.ingrediente(l.i);
        if (!ing || ing.basico || self.modoPedir(ing) === "nunca") return;
        var tam = self.tamanoPieza(ing) || 1;
        var piezas = Math.max(1, Math.ceil(l.c / tam - 0.001));
        var ya = ((self.estado.quiero || {})[l.i] || {}).p || 0;
        self.quererEstaVez(l.i, true, ya + piezas);
        puestos.push(piezas + " " + ing.n);
      });
      return puestos;
    },
    /* Lo has hecho: suben los cubitos y bajan los ingredientes del lote. */
    prepararCasero: function (id) {
      var g = this.ingrediente(id), self = this;
      if (!this.esCasero(g)) return null;
      var r = this.receta(g.casero.receta);
      var rinde = g.casero.rinde || g.envase || 1;
      if (!this.estado.stock) this.estado.stock = {};
      var nuevo = Math.round((this.stockDe(id) + rinde) * 100) / 100;
      var tamC = this.tamanoPieza(g) || 1;
      this.estado.stock[id] = { c: nuevo, piezas: Math.round(nuevo / tamC * 100) / 100,
                                f: Util.hoyISO(), contado: true, nivel: "contado" };
      var gastados = [];
      ((r && r.ing) || []).forEach(function (l) {
        var s = self.estado.stock[l.i], ing = self.ingrediente(l.i);
        if (!s || !ing) return;
        var c = Math.max(0, Math.round(((s.c || 0) - l.c) * 100) / 100);
        var tam = self.tamanoPieza(ing) || 1;
        s.c = c; s.piezas = Math.round(c / tam * 100) / 100;
        if (c <= 0) s.nivel = "nada";
        gastados.push(ing.n);
      });
      this._sellarStock();
      this.guardar("stock");
      return { rinde: rinde, nuevo: nuevo, gastados: gastados };
    },

    quiereEstaVez: function (id) {
      return !!(this.estado.quiero || {})[id];
    },
    /* `donde` fuerza la tienda SOLO para esta vez (lo usa el suplente). */
    quererEstaVez: function (id, si, piezas, donde) {
      var g = this.ingrediente(id);
      if (!g) return false;
      if (!this.estado.quiero) this.estado.quiero = {};
      if (si === false) delete this.estado.quiero[id];
      else {
        var q = { p: piezas > 0 ? piezas : 1, f: Util.hoyISO() };
        if (donde) q.donde = donde;
        this.estado.quiero[id] = q;
      }
      this.guardar("quiero");
      return true;
    },

    /* ================= EL SUPLENTE =================
       Carlos, 30-sep-2026: «una cosa es dejar los productos de amazon para
       ofrecer sustituto si no viene el de Mercadona… pido cottage y no hay o lo
       anulan, al ponerlo como no entregado sugiere el sustituto de amazon».

       Hay DOS clases de suplente, y las dos salieron de su catálogo el mismo día:

         · OTRO PRODUCTO de reserva. La ficha titular lleva `suplenteId` con el id
           de la reserva; la reserva lleva `reserva:true` y `oculta:true` para que
           no se compre sola. Es el caso del requesón (El Pastoret cubre al de
           Mercadona) y del cottage (el Arla cubre al Hacendado).

         · EL MISMO PRODUCTO en otra tienda. La ficha lleva `tiendaAlt`. Es el de
           las salchichas Oscar Mayer: «si no la hay en mercadona, la misma se
           compra en amazon».

       Ojo con el campo `suplente` a secas, que YA existía en cinco fichas: es
       texto libre para leerlo tú, no un id. No se toca. */
    elSuplenteDe: function (id) {
      var g = this.ingrediente(id);
      if (!g) return null;
      if (g.suplenteId) {
        var s = this.ingrediente(g.suplenteId);
        if (s) return { tipo: "otro", id: s.id, n: s.n,
                        donde: this.tiendaDe(s) || "Amazon" };
      }
      if (g.tiendaAlt) return { tipo: "mismo", id: g.id, n: g.n, donde: g.tiendaAlt };
      return null;
    },
    loQueQuieres: function () {
      var self = this, out = [];
      Object.keys(this.estado.quiero || {}).forEach(function (id) {
        var g = self.ingrediente(id);
        /* Una RESERVA está oculta para que no se compre sola, pero si se ha
           pedido a propósito —porque el titular no llegó— tiene que salir. */
        if (!g || (g.oculta && !g.reserva)) return;
        var ff = self.FORMATOS[self.formatoDe(g)];
        var p = self.estado.quiero[id].p || 1;
        out.push({ id: id, n: g.n, piezas: p, u: g.u, pesoUd: g.pesoUd || 0,
                   pieza: self.tamanoPieza(g),
                   comoSeLlama: self.nombrePieza(g, p),
                   desde: self.estado.quiero[id].f || null });
      });
      out.sort(function (a, b) { return a.n.localeCompare(b.n); });
      return out;
    },

    confirmarCompra: function (lineas, faltas, alSuplente) {
      var self = this;
      faltas = faltas || {};
      alSuplente = alSuplente || {};
      if (!this.estado.recados) this.estado.recados = {};
      var entraron = 0, aRecados = 0, suplentes = 0;
      (lineas || []).forEach(function (l) {
        if (!self.estaPedido(l.id)) return;
        var pedidos = l.envases || 1;
        var llegaron = (faltas[l.id] === undefined) ? pedidos : Math.max(0, Number(faltas[l.id]) || 0);
        if (llegaron > 0) {
          var g = self.ingrediente(l.id);
          var cuanto = g && g.envase ? g.envase * llegaron : l.cantidad;
          var f = self.fichaStock(l.id);
          var ahora = (f && f.c > 0 ? f.c : 0) + cuanto;
          self.estado.stock[l.id] = { c: Math.round(ahora * 100) / 100, f: Util.hoyISO() };
          entraron++;
        }
        /* EL BORRADO DEL CAPRICHO VA ANTES QUE EL SUPLENTE, y no es un detalle:
           cuando el suplente es EL MISMO producto en otra tienda, lo que se
           apunta en `quiero` lleva su propio id, y si el borrado fuera despues
           se borraria a si mismo. Lo destapo la prueba de las salchichas. */
        /* si venía en un ticket y estaba en Pendiente, ya no está pendiente */
        if (llegaron > 0 && ((self.estado.quiero || {})[l.id] || {}).ticket) delete self.estado.recados[l.id];
        if (self.estado.quiero) delete self.estado.quiero[l.id];
        if (llegaron < pedidos) {
          var sup = alSuplente[l.id] ? self.elSuplenteDe(l.id) : null;
          if (sup) {
            /* Al suplente, no a recados: lo que no llegó se pide en la otra
               tienda ESTA VEZ. Si es el mismo producto, va con la tienda
               forzada; si es otro, su ficha ya sabe dónde se compra. */
            self.quererEstaVez(sup.id, true, pedidos - llegaron,
                               sup.tipo === "mismo" ? sup.donde : null);
            suplentes++;
          } else {
            /* `q` es lo que entra en la despensa cuando por fin se compre, y
               `t` la tienda donde no estaba, para que se vea en Pendiente. */
            var gq = self.ingrediente(l.id);
            var q = gq && gq.envase ? gq.envase * (pedidos - llegaron)
                                    : (l.cantidad || 0) * (pedidos - llegaron) / pedidos;
            self.estado.recados[l.id] = { c: pedidos - llegaron, q: Math.round(q * 100) / 100,
                                          t: l.cajon === "amazon" ? "Amazon" : (l.tienda || ""),
                                          f: Util.hoyISO(), tipo: "comida" };
            aRecados++;
          }
        }
        /* LO QUE NO PEDISTE PORQUE NO CABÍA, A PENDIENTE (30-oct-2026). Se suma a
           lo que ya hubiera pendiente de ese producto, y la cifra que bajaste
           queda gastada para que no recorte la compra siguiente. */
        if (l.recorte > 0) {
          var gR = self.ingrediente(l.id), prevR = self.estado.recados[l.id];
          self.estado.recados[l.id] = {
            c: ((prevR && prevR.c) || 0) + l.recorte,
            q: Math.round((((prevR && prevR.q) || 0) + (gR && gR.envase ? gR.envase * l.recorte : 0)) * 100) / 100,
            t: "no se pidió entero", f: Util.hoyISO(), tipo: "comida" };
          aRecados++;
        }
        if (self.estado.topeCompra && self.estado.topeCompra[l.id])
          self.estado.topeCompra[l.id].u = new Date().toISOString();
        delete self.estado.compraMarcada[l.id];
      });
      /* COMPRA CERRADA, PREGUNTAS OLVIDADAS (11-nov-2026). El «no» del mínimo
         valía para esta compra, no para siempre: en la siguiente se vuelve a
         preguntar. */
      this.estado.sugerido = {};
      if (entraron) this._sellarStock();   // lo comprado entra en la foto de la despensa
      this.guardar("compra");
      return { entraron: entraron, recados: aRecados, suplentes: suplentes };
    },

    /* EL TICKET A LA LISTA, EN ENVASES (A5 + A6 · 10-oct-2026).
       El camino es el de siempre: el botón pone el pedido en la lista ya
       marcado, y con «Comprado» sale la ventana para desmarcar lo que no llegó
       antes de que entre en la despensa. Lo que se corrige son dos cuentas:
         · `p` del ticket son ENVASES y `quiero` cuenta PIEZAS: 2 packs de flan
           salían 4 flanes en vez de 8, y 2 packs de Activia 8 yogures, no 16.
           Ahora se guarda `env` (los envases del ticket) y `p` en piezas.
         · lo que el menú ya pedía se sumaba al capricho: la sepia salía 1020 g
           en vez de los 510 g de la bolsa. Una línea del ticket (`ticket:true`)
           pide EXACTAMENTE lo del ticket, ni lo que falte para el menú encima
           ni descontando lo que ya hubiera en casa: es lo que ha llegado.
       Devuelve { puestas, sinFicha }. */
    cargarTicketEnLista: function (lineas, opciones) {
      var self = this, puestas = 0, sinFicha = [];
      if (!this.estado.quiero) this.estado.quiero = {};
      if (!this.estado.compraMarcada) this.estado.compraMarcada = {};
      (lineas || []).forEach(function (l) {
        if (!l || !l.i) return;
        var g = self.ingrediente(l.i);
        if (!g) {
          /* lo de casa (papel, toallitas) no tiene despensa: se archiva con su
             precio y sale marcado al recibir, pero no es «sin ficha» (13-oct-2026) */
          if (!(self.hogarDe && self.hogarDe(l.i))) sinFicha.push(l.i);
          return;
        }
        var env = l.p > 0 ? l.p : 1;
        var tam = self.tamanoPieza(g) || 1;
        var piezas = g.envase > 0 ? Math.round(env * g.envase / tam * 100) / 100 : env;
        /* `donde`: la tienda DEL TICKET, no la de la ficha. Si no, el tomate
           triturado (ficha: DIA) salía en la lista de DIA y al pulsar «Comprado»
           en Mercadona no entraba en la despensa. */
        self.estado.quiero[l.i] = { p: piezas, env: env, ticket: true, f: Util.hoyISO(),
                                    donde: (opciones && opciones.tienda) || "Mercadona" };
        self.estado.compraMarcada[l.i] = true;
        puestas++;
      });
      this.archivarTicket(lineas, opciones || {});
      this._sellarPedido();
      this.guardar("quiero");
      return { puestas: puestas, sinFicha: sinFicha };
    },

    /* EL TICKET SE ARCHIVA, CON SUS PRECIOS (10-oct-2026). Carlos aceptó que cada
       ticket que le leo guarde lo que costó cada línea. Hasta hoy el precio de un
       producto era UNO, casi todos apuntados el 29-30 de septiembre, y el ticket
       solo traía cantidades.
         · `estado.tickets[ref]`        el ticket entero: fecha, tienda, líneas y total.
         · `estado.preciosCompra[id][ref]` lo que costó UN ENVASE en esa compra.
       Los dos van por clave (ref), no en listas: así la sincronización los suma
       de los dos aparatos sin perder ninguno. Una línea sin precio se archiva
       igual, sin precio. */
    archivarTicket: function (lineas, c) {
      if (!c.ref) return;
      var self = this, f = c.fecha || Util.hoyISO(), donde = c.tienda || "Mercadona", total = 0;
      if (!this.estado.tickets) this.estado.tickets = {};
      if (!this.estado.preciosCompra) this.estado.preciosCompra = {};
      var ls = [];
      (lineas || []).forEach(function (l) {
        if (!l || !l.i) return;
        var env = l.p > 0 ? l.p : 1;
        var x = { i: l.i, p: env };
        if (l.e > 0) {
          x.e = Math.round(l.e * 100) / 100;
          total += x.e;
          if (self.ingrediente(l.i)) {
            if (!self.estado.preciosCompra[l.i]) self.estado.preciosCompra[l.i] = {};
            self.estado.preciosCompra[l.i][c.ref] = { f: f, e: Math.round(l.e / env * 1000) / 1000, donde: donde };
          }
        }
        ls.push(x);
      });
      this.estado.tickets[c.ref] = { f: f, n: c.n || "", donde: donde, lineas: ls,
                                     total: Math.round(total * 100) / 100,
                                     extra: c.extra > 0 ? c.extra : 0 };   // envío, bolsas: lo que no es producto
    },

    /* LO QUE CUESTA UNA UNIDAD DE DESPENSA (g, ml o ud) de un producto, con el
       precio más reciente que haya: el de un ticket o el de la ficha. Devuelve
       { e, f, donde, de } o null si no hay ninguno. */
    precioUnidad: function (id) {
      var g = this.ingrediente(id);
      if (!g) return null;
      var mejor = null;
      var pc = (this.estado.preciosCompra || {})[id] || {};
      Object.keys(pc).forEach(function (ref) {
        var x = pc[ref];
        if (!x || !(x.e > 0)) return;
        if (!mejor || String(x.f) > String(mejor.f)) mejor = { porEnvase: x.e, f: x.f, donde: x.donde, de: "ticket" };
      });
      (g.precios || []).forEach(function (x) {
        if (!x || !(x.p > 0 || x.pu > 0)) return;
        if (mejor && String(mejor.f) >= String(x.f)) return;
        mejor = { porEnvase: x.p, pu: x.pu, u: x.u, f: x.f, donde: x.donde, de: "ficha" };
      });
      if (!mejor) return null;
      var e = null;
      if (mejor.porEnvase > 0 && g.envase > 0) e = mejor.porEnvase / g.envase;
      else if (mejor.pu > 0) {
        var u = String(mejor.u || "").toLowerCase();
        if ((u === "kg" && g.u === "g") || (u === "l" && g.u === "ml")) e = mejor.pu / 1000;
        else if (u === "ud" && g.u === "ud") e = mejor.pu;
        else if (u === "docena" && g.u === "ud") e = mejor.pu / 12;
        else if (u === "kg" && g.u === "ud" && g.pesoUd > 0) e = mejor.pu * g.pesoUd / 1000;
      }
      else if (mejor.porEnvase > 0) e = mejor.porEnvase;     // sin envase: el precio es de la pieza
      if (!(e > 0)) return null;
      return { e: e, f: mejor.f, donde: mejor.donde, de: mejor.de };
    },

    /* COSTE DE UNA RACIÓN de una receta, con los precios de arriba. `n` es
       cuántos ingredientes entran y `con` cuántos tienen precio: si falta
       alguno, la cifra se queda corta y la pantalla lo dice. */
    costeReceta: function (rec) {
      if (typeof rec === "string") rec = this.receta(rec);
      if (!rec || rec.nutrManual) return null;
      if (rec.conj && !(rec.ing || []).length) this.armarConjunto(rec);
      var self = this, t = 0, n = 0, con = 0, faltan = [];
      (rec.ing || []).forEach(function (l) {
        var g = self.ingrediente(l.i);
        if (!g || !(l.c > 0)) return;
        var pu = self.precioUnidad(l.i);
        /* lo básico (aceite, especias) cuenta si tiene precio; si no, no se
           da por «falta»: son céntimos y siempre hay en casa */
        if (g.basico && !pu) return;
        n++;
        if (!pu) { faltan.push(g.n); return; }
        con++;
        t += l.c * pu.e;
      });
      if (!n) return null;
      return { e: t / (rec.raciones || 1), n: n, con: con, faltan: faltan };
    },

    /* COSTE DE LA SEMANA: cada plato planificado (no los de fuera) por su
       ración y por quien lo come. */
    costeSemana: function (lunesISO) {
      var self = this, t = 0, n = 0, con = 0;
      for (var i = 0; i < 7; i++) {
        var f = Util.sumarDias(lunesISO, i), d = this.estado.plan[f];
        if (!d) continue;
        Util.TOMAS.forEach(function (tm) {
          if (self.esFuera(f, tm.k)) return;
          var pers = self.comensales(f, tm.k);
          (d[tm.k] || []).forEach(function (rid) {
            var r = self.receta(rid);
            if (!r || r.grupo === "restaurante") return;
            var c = self.costeReceta(r);
            if (!c) return;
            var quien = self.comensalesDePlato(r, pers, f, tm.k);
            t += c.e * quien; n += c.n; con += c.con;
          });
        });
      }
      return { e: t, n: n, con: con };
    },

    /* LO QUE SE HA GASTADO DE VERDAD en un mes, sumando los tickets archivados. */
    gastoMes: function (mes) {
      var self = this, t = 0, k = 0;
      Object.keys(this.estado.tickets || {}).forEach(function (ref) {
        var x = self.estado.tickets[ref];
        if (!x || String(x.f).slice(0, 7) !== mes) return;
        t += (x.total || 0) + (x.extra || 0); k++;
      });
      return { e: t, tickets: k };
    },

    /* Lo de Hogar, al confirmar: no hay stock que subir, solo se quita la marca
       o se manda a recados. */
    confirmarHogar: function (ids, faltas) {
      var self = this;
      faltas = faltas || {};
      if (!this.estado.recados) this.estado.recados = {};
      (ids || []).forEach(function (id) {
        if (faltas[id]) {
          var x = self.hogarDe(id);
          self.estado.recados[id] = { c: self.cantidadHogar(id), f: Util.hoyISO(),
                                      tipo: "hogar", n: x ? x.n : id,
                                      t: (faltas[id] && faltas[id].t) || "" };
        }
        delete (self.estado.hogar || {})[id];
      });
      this.guardar("hogar");
    },

    recadosPendientes: function () {
      var self = this, fuera = [];
      Object.keys(this.estado.recados || {}).forEach(function (id) {
        var r = self.estado.recados[id];
        var n = r.n;
        if (!n) { var g = self.ingrediente(id); n = g ? g.n : id; }
        var cuando = (r.tipo || "comida") === "comida" ? self.primerDiaQueLoPide(id) : null;
        fuera.push({ id: id, n: n, c: r.c, q: r.q || 0, t: r.t || "", f: r.f,
                     tipo: r.tipo || "comida", cuando: cuando });
      });
      /* Lo que antes pide el menú, arriba. Lo que no pide ningún plato
         (un mínimo, un capricho, lo de casa) va detrás, por nombre. */
      fuera.sort(function (a, b) {
        var fa = a.cuando ? a.cuando.f : "9999", fb = b.cuando ? b.cuando.f : "9999";
        return fa !== fb ? (fa < fb ? -1 : 1) : a.n.localeCompare(b.n);
      });
      return fuera;
    },
    quitarRecado: function (id) {
      delete (this.estado.recados || {})[id];
      this.guardar("compra");
    },
    /* «Empezar de cero» (22-oct-2026): vacía TODO Pendiente de golpe. Para cuando
       Pendiente se ha llenado de ruido (el pedido se quedó atascado y todo lo
       nuevo caía ahí solo) y lo que vale es lo que diga menos stock en vez de
       repasar línea a línea. No entra nada en la despensa: solo se borra. */
    vaciarPendiente: function () {
      this.estado.recados = {};
      this.guardar("compra");
    },

    /* EL PRIMER DÍA QUE EL MENÚ LO PIDE, de hoy en adelante (v414). Es lo que
       dice Pendiente: «pera · se necesita para el jueves». Se salta lo ya
       comido y lo que se come fuera. Mira cinco semanas, que es más de lo que
       se planifica nunca. Devuelve { f, plato } o null. */
    primerDiaQueLoPide: function (id) {
      var hoy = Util.hoyISO(), self = this;
      for (var i = 0; i < 35; i++) {
        var f = Util.sumarDias(hoy, i);
        var dia = this.estado.plan[f];
        if (!dia) continue;
        var hallado = null;
        Util.TOMAS.forEach(function (t) {
          if (hallado) return;
          if (self.esFuera(f, t.k)) return;             // lo de fuera no sale de tu despensa
          (dia[t.k] || []).forEach(function (rid) {      // 30-oct-2026: puesto es puesto, haya o no entreno
            if (hallado || self.estaComido(f, t.k, rid)) return;
            var rec = self.receta(rid);
            if (!rec) return;
            if ((rec.ing || []).some(function (l) { return l.i === id; })) hallado = { f: f, plato: rec.n };
          });
        });
        if (hallado) return hallado;
      }
      return null;
    },

    /* COMPRADO DESDE PENDIENTE (v414). Lo de comida entra en la despensa con
       lo que faltaba; lo de casa no lleva stock y solo se quita. Hasta la v413
       «Ya lo tengo» lo borraba sin meterlo en la despensa, y la lista lo
       volvía a pedir. */
    /* LO QUITADO QUE LLEGÓ IGUALMENTE (11-oct-2026). Algo salió de la lista
       después de hacer el pedido —calabacines y cherry que le dieron en el
       pueblo— y no dio tiempo a quitarlo del pedido: llega y tiene que entrar
       en la despensa aunque la lista ya no lo pida. `envases` en unidades de
       compra, como el pedido. */
    entrarEnDespensa: function (id, envases) {
      var g = this.ingrediente(id);
      if (!g || !(envases > 0)) return false;
      var cuanto = (g.envase > 0 ? g.envase : (this.tamanoPieza(g) || 1)) * envases;
      var f = this.fichaStock(id);
      var ahora = (f && f.c > 0 ? f.c : 0) + cuanto;
      if (!this.estado.stock) this.estado.stock = {};
      var tam = this.tamanoPieza(g) || 1;
      this.estado.stock[id] = { c: Math.round(ahora * 100) / 100, piezas: Math.round(ahora / tam * 100) / 100,
                                f: Util.hoyISO(), t: new Date().toISOString() };
      this._sellarStock();
      return true;
    },

    /* CUÁNTO HAS COMPRADO DE VERDAD (23-oct-2026). Carlos: compró el mango
       deshidratado en DIA —el suplente, que viene en bolsa de otro tamaño—
       y entraron solo los 60 g que decía Pendiente, no los 270 g que
       compró realmente. Hasta hoy «Comprado» metía SIEMPRE la cifra que
       calculó el menú, sin dejar corregirla. `cantidadReal`, si se pasa,
       manda sobre esa cifra. */
    comprarPendiente: function (id, cantidadReal) {
      var r = (this.estado.recados || {})[id];
      if (!r) return false;
      if ((r.tipo || "comida") === "comida") {
        var g = this.ingrediente(id);
        var q = (cantidadReal != null && cantidadReal >= 0) ? cantidadReal :
                (r.q > 0 ? r.q : (g && g.envase ? g.envase * (r.c || 1) : 0));
        if (q > 0) {
          var fch = this.fichaStock(id);
          var ahora = (fch && fch.c > 0 ? fch.c : 0) + q;
          this.estado.stock[id] = { c: Math.round(ahora * 100) / 100, f: Util.hoyISO() };
          this._sellarStock();
          this.guardar("stock");
        }
      }
      delete this.estado.recados[id];
      delete this.estado.compraMarcada[id];
      this.guardar("compra");
      return true;
    },

    /* AÑADIR ALGO QUE NO ESTABA EN LA LISTA, A LA LISTA (23-oct-2026). Carlos,
       comprando en DIA: «he comprado sepia y setas con boletus que no
       estaban en la lista». Primera versión (descartada): entraba directo
       al stock. Carlos: «quiero que lo pase a la lista de la compra, y
       luego cuando yo ponga que he salido de la tienda ya añada todo al
       stock». Así que es el capricho de toda la vida —`quererEstaVez`,
       antes solo accesible desde «lo quiero esta vez» en una ficha—, con
       la tienda forzada a la que tienes abierta y ya marcado como cogido:
       aparece en SU lista, y entra en el stock con el resto al confirmar
       esa tienda, por el mismo camino de siempre (`confirmarCompra`). */

    /* AÑADIR ALGO DIRECTO A PENDIENTE (26-oct-2026). Carlos: el queso cottage
       no llegó en el pedido de Mercadona, no se dio cuenta al revisar y pulsó
       «Pedido recibido» con la casilla marcada; como no quedó desmarcada, no
       se generó el recado de siempre. Para ese caso —algo que ya se escapó del
       camino normal («no ha llegado» en el pedido, o desmarcar al confirmar)—
       hace falta una puerta de atrás: meterlo en Pendiente a mano, sin tienda,
       porque Pendiente es justo «cómpralo donde sea». Mismo criterio de
       cantidad por defecto que ya usa el + de cada tienda: el envase si lo
       tiene, si no la ración, si no 100. */
    anadirPendienteManual: function (id, cantidad) {
      var g = this.ingrediente(id);
      if (!g) return false;
      if (!this.estado.recados) this.estado.recados = {};
      var q = (cantidad > 0) ? cantidad : (g.envase > 0 ? g.envase : (g.racion > 0 ? g.racion : 100));
      this.estado.recados[id] = { c: 1, q: Math.round(q * 100) / 100, f: Util.hoyISO(),
                                   tipo: "comida", n: g.n, t: "añadido a mano" };
      this.guardar("compra");
      return true;
    },

    /* SACAR UNA FICHA DE OCULTA (26-oct-2026). Carlos: el queso cottage que
       usa en una receta de verdad, que sale en la lista de la compra y que
       tiene en la despensa, NO aparecía al buscarlo en Ingredientes —ni
       poniendo el nombre entero—. La única explicación que cuadra con todo
       eso es que su copia guardada de esa ficha quedó marcada `oculta` en
       algún momento (un repaso de duplicados que la pilló por medio,
       probablemente), y al llevar también `editado` el catálogo nunca se lo
       iba a corregir solo: una ficha editada no la toca el refresco, ni
       para esto.
       No hay ningún botón en la app para esto porque nunca hacía falta: lo
       oculto es siempre un duplicado retirado a propósito, no algo que haya
       que recuperar. Aquí sí hace falta, así que se añade la puerta de
       vuelta: quita `oculta` y marca la ficha como tocada a mano para que
       nada vuelva a escondérsela sin que él lo pida. */
    recuperarIngrediente: function (id) {
      var g = this.ingrediente(id);
      if (!g) return false;
      g.oculta = false;
      g.editado = true;
      g.tocado = new Date().toISOString();
      this.guardar("ingredientes");
      return true;
    },

    /* ---------- registro de lo que se come de verdad ---------- */
    estaComido: function (fecha, toma, recetaId) {
      var d = this.estado.comido[fecha];
      return !!(d && d[toma] && d[toma].indexOf(recetaId) >= 0);
    },

    /* ---------- COMPRADO, que no es lo mismo que COMIDO ----------
       Son dos cosas distintas y confundirlas rompía la lista de la compra:
         · COMPRADO = los ingredientes de ese plato ya están en casa. No se vuelven
           a comprar, aunque el plato no se haya cocinado todavía.
         · COMIDO   = el plato se consumió. Cuenta en las calorías del día.
       Lo normal es comprar el domingo para toda la semana: el martes no hay nada
       comido de miércoles a domingo, y sin embargo ya está todo en la nevera. Usar
       «comido» para filtrar la compra —como estaba hasta la v29— te habría hecho
       comprar dos veces la misma semana.
       Y lo COMPRADO PERO NO COMIDO es lo que se queda en la despensa: ver
       `pendientesDespensa()`, que es lo que permite replanificarlo en vez de tirarlo. */
    estaComprado: function (fecha, toma, recetaId) {
      var d = this.estado.comprado[fecha];
      return !!(d && d[toma] && d[toma].indexOf(recetaId) >= 0);
    },

    marcarComprado: function (fecha, toma, recetaId, si) {
      if (!this.estado.comprado[fecha]) this.estado.comprado[fecha] = {};
      var d = this.estado.comprado[fecha];
      if (!d[toma]) d[toma] = [];
      var i = d[toma].indexOf(recetaId);
      if (si && i < 0) d[toma].push(recetaId);
      if (!si && i >= 0) d[toma].splice(i, 1);
      if (!d[toma].length) delete d[toma];
      if (!Object.keys(d).length) delete this.estado.comprado[fecha];
      this.guardar("comprado");
    },

    /* Da por comprado TODO lo planificado en un rango. Es el gesto natural al volver
       del súper: se compró la lista entera, no plato a plato. */
    marcarRangoComprado: function (desdeISO, dias, si) {
      var n = 0, self = this;
      for (var i = 0; i < dias; i++) {
        var f = Util.sumarDias(desdeISO, i);
        var dia = this.estado.plan[f];
        if (!dia) continue;
        Util.TOMAS.forEach(function (t) {
          if (self.esFuera(f, t.k)) return;
          (dia[t.k] || []).forEach(function (rid) {
            if (self.estaComprado(f, t.k, rid) === !!si) return;
            if (!self.estado.comprado[f]) self.estado.comprado[f] = {};
            var d = self.estado.comprado[f];
            if (!d[t.k]) d[t.k] = [];
            var j = d[t.k].indexOf(rid);
            if (si && j < 0) d[t.k].push(rid);
            if (!si && j >= 0) d[t.k].splice(j, 1);
            n++;
          });
        });
      }
      if (n) this.guardar("comprado");
      return n;
    },

    /* Platos COMPRADOS que NO se comieron y cuyo día ya pasó: esa comida está en la
       nevera esperando. Ni se vuelve a comprar ni se tira: se replanifica. */
    pendientesDespensa: function () {
      var self = this, fuera = [];
      Object.keys(this.estado.comprado).forEach(function (f) {
        if (!self.esPasado(f)) return;
        var d = self.estado.comprado[f];
        Object.keys(d).forEach(function (toma) {
          (d[toma] || []).forEach(function (rid) {
            if (self.estaComido(f, toma, rid)) return;
            var rec = self.receta(rid);
            if (!rec) return;
            fuera.push({ f: f, toma: toma, id: rid, n: rec.n });
          });
        });
      });
      fuera.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
      return fuera;
    },

    /* Lleva un pendiente de vuelta al menú. Se conserva la marca de comprado, porque
       los ingredientes siguen siendo los mismos.

       DOS PASADAS, y la segunda importa: con la semana planificada entera, «el primer
       día con esa toma libre» no existe, y el botón se quedaba sin hacer nada. Así que
       si no hay hueco vacío, se pone JUNTO a lo que ya había en el primer día que no
       vaya muy cargado. Eso sube las kcal de ese día, y está bien que las suba: si te
       lo vas a comer, se come.

       Devuelve null si no hay sitio, o { f: fecha, junto: true|false }. */
    reprogramarPendiente: function (fecha, toma, recetaId) {
      var hoy = Util.hoyISO(), self = this;

      function valeElDia(f) {
        var ficha = self.fichaTipoDia(f);
        if (self.esFuera(f, toma) || ficha.mochila.indexOf(toma) >= 0) return false;
        var d = self.estado.plan[f];
        if (d && (d[toma] || []).indexOf(recetaId) >= 0) return false;   // ya está puesto ahí
        return true;
      }
      function ponerlo(f, junto) {
        var dia = self.asegurarDia(f);
        dia[toma] = (dia[toma] || []).concat([recetaId]);
        self.marcarComprado(fecha, toma, recetaId, false);
        self.marcarComprado(f, toma, recetaId, true);
        self.guardar("reprogramar");
        return { f: f, junto: junto };
      }

      var i, f, d;
      /* 1ª pasada: un hueco de verdad, esa toma vacía */
      for (i = 0; i < 21; i++) {
        f = Util.sumarDias(hoy, i);
        if (!valeElDia(f)) continue;
        d = this.estado.plan[f];
        if (d && (d[toma] || []).length) continue;
        return ponerlo(f, false);
      }
      /* 2ª pasada: acompañando, en el primer día que tenga esa toma poco cargada */
      for (i = 0; i < 21; i++) {
        f = Util.sumarDias(hoy, i);
        if (!valeElDia(f)) continue;
        d = this.estado.plan[f];
        if (d && (d[toma] || []).length >= 3) continue;
        return ponerlo(f, true);
      }
      return null;
    },

    marcarComido: function (fecha, toma, recetaId, comido) {
      if (!this.estado.comido[fecha]) this.estado.comido[fecha] = {};
      var d = this.estado.comido[fecha];
      if (!d[toma]) d[toma] = [];
      var i = d[toma].indexOf(recetaId);
      var estaba = i >= 0;
      if (comido && i < 0) d[toma].push(recetaId);
      if (!comido && i >= 0) d[toma].splice(i, 1);
      /* LA TOMA VACÍA SE QUEDA, COMO LÁPIDA (8-oct-2026). Al quitar el único ✓
         de una toma se borraba la clave, y al sincronizar «la toma que el
         ganador no tiene» se conserva del otro aparato: el ✓ volvía. Medido:
         desmarcar en uno y en el otro seguía marcado. Una lista vacía sí dice
         «aquí no hay nada», y la fusión la respeta. */
      /* EL ✓ ES EL MOMENTO EN QUE EL PLATO DEJA DE SER PLAN Y PASA A SER UN
         HECHO: aquí se le hace la foto. Quitar el ✓ no la borra, porque lo que
         sigue puesto en el día sigue siendo lo que había ese día. */
      if (comido) this.congelarPlato(fecha, recetaId);
      /* Y SALE DE LA DESPENSA. El ✓ es el único momento en que se sabe que la
         comida se ha consumido de verdad; hasta el 24-sep-2026 no lo tocaba y
         el stock sólo sabía subir. Ver `gastarDespensa`. */
      /* NOTA DE GASTO FANTASMA (7-oct-2026). `gastarDespensa` no descuenta dos
         veces, y para saberlo mira si ya hay nota de gasto de ese plato. Si el
         plato NO estaba marcado y aun así hay nota, esa nota no puede ser de
         este ✓: es una que volvió de GitHub después de desmarcar. Dejarla
         estar es lo que hacía que marcar no descontara y desmarcar sí
         devolviera, regalando una ración por vuelta. Se tira y se descuenta de
         verdad. Esto cura solo lo que ya esté torcido, sin tocarle la
         despensa: tirar la nota no suma ni resta nada. */
      if (comido && !estaba) this._olvidarGasto(fecha, toma, recetaId);
      if (comido) this.gastarDespensa(fecha, toma, recetaId);
      var respetados = comido ? null : this.devolverDespensa(fecha, toma, recetaId);
      /* SELLO DE DÍA (23-sep-2026). Marcar un ✓ era lo único deliberado que NO
         dejaba rastro por día, así que al unir dos aparatos lo decidía el reloj
         global de todo el estado y un aparato que no sabía nada borraba los ✓.
         Carlos: «marcas, la app dice guardando, guardado… sales y al volver
         aparecen desmarcados». Con este sello, `github.js` sabe qué lado tocó
         ESE día más tarde. */
      this.sellarDia(fecha);
      this.guardar("comido");
      return respetados;
    },

    /* LA TOMA DE FUERA SIN PLATOS, MARCADA ENTERA (7-nov-2026).
       Una comida fuera de la que no apuntas nada no tiene ningun plato que
       tachar, asi que la marca va sobre la toma. Se guarda en la misma lista
       de `comido` con una senal que ningun plato puede llevar, para que viaje
       a GitHub y se desmarque igual que lo demas. No pasa por `marcarComido`
       a proposito: ese congela el plato y descuenta despensa, y aqui no hay
       plato ni despensa que tocar —lo de fuera nunca sale de tu nevera. */
    SENAL_FUERA: "__fuera__",
    fueraComido: function (fecha, toma) {
      var d = this.estado.comido[fecha];
      return !!(d && d[toma] && d[toma].indexOf(this.SENAL_FUERA) >= 0);
    },
    /* SI NO CAMBIA NADA, NO SE TOCA EL DÍA (8-nov-2026, tras el borrado del 7).
       Esta función sellaba el día SIEMPRE, aunque la casilla ya estuviera como
       se pedía. Y el sello es lo que decide qué aparato se queda con el día
       entero al sincronizar: bastaba rozar la casilla en un aparato con el plan
       viejo para que ese plan pasara a ser «el más reciente» y se impusiera. La
       noche del 7 se perdieron así la comida y la merienda enteras. Además
       creaba una entrada vacía en `comido` que tampoco hacía falta. */
    marcarFueraComido: function (fecha, toma, si) {
      var e0 = this.estado.comido[fecha];
      var tenia = !!(e0 && e0[toma] && e0[toma].indexOf(this.SENAL_FUERA) >= 0);
      if (!!si === tenia) return tenia;            /* nada que hacer */
      if (!this.estado.comido[fecha]) this.estado.comido[fecha] = {};
      var d = this.estado.comido[fecha];
      if (!d[toma]) d[toma] = [];
      var i = d[toma].indexOf(this.SENAL_FUERA);
      if (si && i < 0) d[toma].push(this.SENAL_FUERA);
      if (!si && i >= 0) d[toma].splice(i, 1);
      this.tocarDia(fecha);
      this.guardar("comido");
      return this.fueraComido(fecha, toma);
    },

    /* ¿queda algo del día sin marcar? */
    hayComidoAlgo: function (fecha) {
      var d = this.estado.comido[fecha];
      return !!(d && Object.keys(d).some(function (t) { return (d[t] || []).length; }));
    },

    /* LOS OBJETIVOS DE CADA MACRO PARA UN DÍA CONCRETO.
       Cada uno se fija de una manera distinta, y no por capricho:

       · La PROTEÍNA va en gramos y no en porcentaje, porque no depende de lo que
         comas ese día sino del músculo que quieres conservar: 1,8 g por kilo de
         peso objetivo. Un día que entrenas y comes 400 kcal más no necesitas más
         proteína, necesitas más comida.
       · La GRASA va en porcentaje de las calorías del día —30 % por defecto—,
         que es como se maneja y como se mueve sola cuando el objetivo sube.
       · Los HIDRATOS son LO QUE QUEDA. Si se fijaran los tres por separado, los
         días de entreno sumarían más del 100 % y ninguno cuadraría.
       · La SAL es el aviso ámbar (2 g), no el techo rojo (4): el criterio de
         Carlos es reducir todo lo posible, no llegar al tope.

       Devuelve gramos, no porcentajes: el porcentaje lo saca quien lo pinta. */
    objetivosMacros: function (fecha) {
      var c = this.estado.config;
      var kcal = (fecha ? this.objetivoDelDia(fecha) : 0) || c.objetivoKcal || 2000;
      var prot = c.objetivoProt || 90;
      var grasa = Math.round(kcal * (typeof c.pctGrasa === "number" ? c.pctGrasa : 30) / 100 / 9);
      var hid = Math.round(Math.max(0, kcal - prot * 4 - grasa * 9) / 4);
      return { k: kcal, p: prot, g: grasa, h: hid, sal: c.avisoSal || 2 };
    },

    semaforoKcal: function (kcal, objetivo) {
      var c = this.estado.config;
      if (objetivo == null) objetivo = c.objetivoKcal;
      if (!objetivo) return "verde";
      var margen = objetivo * (c.margenKcal || 10) / 100;
      if (kcal > objetivo + margen) return "rojo";
      if (kcal < objetivo - margen * 2) return "ambar";   // quedarse muy corto también avisa
      return "verde";
    },

    /* medias de la semana: {kcal, sal, prot} por día con algo planificado */
    resumenSemana: function (lunesISO) {
      var t = { k: 0, p: 0, g: 0, h: 0 }, sal = 0, dias = 0;
      for (var i = 0; i < 7; i++) {
        var f = Util.sumarDias(lunesISO, i);
        var dia = this.estado.plan[f];
        if (!dia) continue;
        var algo = false;
        ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (x) {
          if ((dia[x] || []).length) algo = true;
        });
        if (!algo) continue;
        var n = this.nutrDia(f);
        t.k += n.k; t.p += n.p; t.g += n.g; t.h += n.h;
        sal += this.salDia(f);
        dias++;
      }
      if (!dias) return null;
      return { dias: dias, k: t.k / dias, p: t.p / dias, g: t.g / dias, h: t.h / dias, sal: sal / dias };
    },

    /* ---------- perfil, gasto y actividad ---------- */
    actividad: function (id) {
      var l = this.estado.actividades || [];
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },

    /* Metabolismo basal — Mifflin-St Jeor */
    tmb: function () {
      var p = this.estado.perfil || {};
      if (!p.peso || !p.altura || !p.edad) return 0;
      var base = 10 * p.peso + 6.25 * p.altura - 5 * p.edad;
      return p.sexo === "m" ? base - 161 : base + 5;
    },

    /* Gasto diario sin contar el ejercicio que se registre a mano */
    gastoBase: function () {
      var p = this.estado.perfil || {};
      return this.tmb() * (p.actividadBase || 1.2);
    },

    /* kcal de UNA entrada de actividad: la medida por el reloj si la hay, si no la estimada.
       Se resta 1 MET a propósito, y no es un detalle: el objetivo del día ya incluye lo
       que gastas estando vivo esas horas. La fórmula bruta (met × 3,5 × kg / 200) cuenta
       ese metabolismo basal OTRA VEZ. En una sesión de 40 minutos sobran 30 kcal y da
       igual; en una ruta de seis horas sobran casi 600, y ahí ya no da igual.
       Lo que devuelve es el gasto NETO: las calorías de más que te ha costado moverte. */
    kcalDeEntrada: function (x) {
      if (typeof x.kcal === "number" && x.kcal > 0) return x.kcal;
      var peso = (this.estado.perfil || {}).peso || 0;
      var a = this.actividad(x.a);
      if (!a || !peso) return 0;
      var met = Math.max(0, a.met - 1);

      /* SEGUNDA CORRECCIÓN (17-sep-2026). La fórmula clásica da por hecho que 1 MET
         son 3,5 ml de O2 por kg y minuto, o sea 0,0175 kcal/kg/min, para todo el
         mundo. Eso es la media de una persona de unos 70 kg, y en alguien con
         sobrepeso sobrestima: la grasa pesa en el denominador pero gasta mucho menos
         que el músculo. Un trabajo del International Journal of Obesity lo midió y
         encontró sobrestimaciones del 16,6% al 38,8% según el IMC.
         Aquí no hace falta un factor de corrección inventado, porque ya tenemos SU
         metabolismo basal calculado por Mifflin-St Jeor: 1 MET es, por definición,
         su gasto en reposo. Se usa eso. Para él son 0,0133 kcal/kg/min en vez de
         0,0175: la constante le sobrestimaba un 32%.
         Sin perfil no hay TMB, y entonces se cae a la constante de siempre. */
      var tmbMin = this.tmb() / 1440;
      if (tmbMin > 0) return met * tmbMin * (x.min || 0);
      return met * 3.5 * peso / 200 * (x.min || 0);
    },

    /* ==================== EL ENTRENO DEL DÍA ====================

       Tres procedencias y UNA regla: lo real SUSTITUYE a lo que lo esperaba.

         del plan   lo que toca hoy. Está para poder preparar la comida.
         apuntado   lo que añades a mano porque vas a hacer algo no previsto.
         real       lo que midió el reloj, vía intervals.

       Si el plan preveía pesas por 200 kcal y la serie sale en 300, las 300
       SUSTITUYEN a las 200: se suman 100 más, no 300 más. Y si además haces
       algo que no estaba previsto, eso SÍ se suma entero, porque no había
       ninguna previsión ocupando su sitio.

       El emparejamiento es por FAMILIA —caminar, bici, fuerza, correr…— que es
       lo único que se puede saber sin adivinar: salud.json no dice el deporte,
       lo dice el nombre. Una salida real tapa una previsión de su familia, y
       sólo una: dos paseos el mismo día tapan la previsión de caminar y el
       segundo se suma.

       LO PREVISTO CADUCA. Cuenta hoy y en los días que vienen, que es para lo
       que sirve —saber con qué cuentas al preparar la comida—. En un día ya
       pasado, una previsión que nunca se cumplió no es una caloría: es un
       entreno que no hiciste, y contarla sería regalarte el déficit de ese día
       sin enterarte. */

    puenteEntreno: function () {
      return (typeof window !== "undefined" && window.KHBEntreno) ? window.KHBEntreno : null;
    },

    /* La familia de una entrada apuntada a mano, por su actividad del catálogo. */
    famDeActividad: function (id) {
      var t = String(id || "").toLowerCase();
      if (t.indexOf("sender") === 0) return "sender";
      if (t.indexOf("caminar") === 0) return "caminar";
      if (t.indexOf("bici") === 0) return "bici";
      if (t.indexOf("muscula") === 0) return "fuerza";
      if (t.indexOf("estira") === 0) return "movilidad";
      if (t.indexOf("nata") === 0) return "otra";
      return "otra";
    },

    /* El entreno del día, ya resuelto: qué cuenta, qué sustituye a qué y por qué.
       Devuelve una lista en orden de lectura con `clase` y, si toca, `tapada`. */
    entrenoDelDia: function (fecha) {
      var self = this, pu = this.puenteEntreno();
      var hoy = (new Date()).toISOString().slice(0, 10);
      var pasado = fecha < hoy;
      var out = [];

      /* 1 · LO REAL. Lo que midió el reloj cuenta siempre y entero. Si ese día
         importaste el fichero de Garmin a mano, manda lo tuyo: contar las dos
         cosas sería contar el entreno dos veces. */
      var guardadas = ((this.estado.actividad || {})[fecha] || []);
      var importado = guardadas.some(function (x) { return x.fuente === "garmin"; });
      var reales = [];
      if (pu && !importado) {
        (pu.real(fecha) || []).forEach(function (a) {
          if (a.kcal == null || a.kcal <= 0) return;
          reales.push({ n: a.nombre, min: a.min, kcal: a.kcal, fam: a.fam,
                        clase: "real", id: a.id });
        });
      }

      /* Cuántas salidas reales hay de cada familia: cada una tapa UNA previsión. */
      var tapas = {};
      reales.forEach(function (r) { tapas[r.fam] = (tapas[r.fam] || 0) + 1; });
      guardadas.forEach(function (x) {
        if (x.fuente !== "garmin") return;
        var f = self.famDeActividad(x.a);
        tapas[f] = (tapas[f] || 0) + 1;
      });

      /* SENDERISMO Y CAMINAR TAPAN LA MISMA BOLSA  ·  24-oct-2026 (repuesto el 26-oct)
         El reloj nunca escribe «senderismo» en el nombre de la actividad —todo
         lo que anda sale «Caminata»—, así que la familia «sender» de lo real
         jamás se llenaba y una ruta de monte prevista se quedaba sin su real
         aunque la hubiera hecho. Carlos: «la previsión se tapa por lo que se
         haya hecho». `tapaDe(fam)` consume de la bolsa exacta y, si no hay, de
         la hermana (sender ↔ caminar). No toca `famDeTexto` ni las tasas de
         kcal/min (6,9 contra 4,9): esto es sólo qué tapa qué.
         OJO: se publicó el 24-oct sólo desde el buzón y el 26-oct lo pisó un
         almacen.js hecho desde esta copia. Los arreglos van SIEMPRE aquí. */
      /* UNA SALIDA LARGA TAPA VARIAS PREVISIONES  ·  30-dic-2026
         Carlos tenía dos sesiones de bici el mismo día (150' y 90') y las hizo en una sola salida de 231 minutos: «no da
         como hecho el de 90 minutos, por lo tanto las calorías de ese suman a las necesidades calóricas». Cada salida real
         tapaba UNA previsión, así que la segunda se quedaba «del plan» y sus kilocalorías se sumaban encima de las reales.
         Ahora, cuando ya no quedan salidas sin usar, la previsión se tapa igual si cabe en el tiempo: los minutos de las
         previsiones tapadas de esa familia no pasan de lo que duró lo real más un 10 %. La misma regla, para dar la
         sesión por hecha en El Plan, está en entrenamiento.js (`emparejaDia`). */
      var minReal = {}, minTapado = {};
      reales.forEach(function (r) { minReal[r.fam] = (minReal[r.fam] || 0) + (r.min || 0); });
      guardadas.forEach(function (x) {
        if (x.fuente !== "garmin") return;
        var fg = self.famDeActividad(x.a);
        minReal[fg] = (minReal[fg] || 0) + (x.min || 0);
      });
      function tapaDe(fam, min) {
        var usada = null;
        if (tapas[fam] > 0) { tapas[fam]--; usada = fam; }
        else {
          var hermana = (fam === "sender") ? "caminar" : (fam === "caminar" ? "sender" : null);
          if (hermana && tapas[hermana] > 0) { tapas[hermana]--; usada = hermana; }
        }
        if (usada) { minTapado[usada] = (minTapado[usada] || 0) + (min || 0); return true; }
        if (min > 0 && minReal[fam] > 0 && minTapado[fam] != null && minTapado[fam] + min <= minReal[fam] / 0.9) {
          minTapado[fam] += min;
          return true;
        }
        return false;
      }

      /* 2 · LO APUNTADO A MANO. Lo tapa una salida real de su familia, igual
         que al plan: lo escribiste porque ibas a hacerlo, y ya se midió.

         EL ENTRENO ESTÁNDAR NO ES «APUNTADO», ES «PREVISTO»  ·  24-sep-2026
         Las entradas con `ref:"estandar"` las pone el botón del entreno
         estándar, no la mano. Se guardaban igual que lo apuntado, así que
         contaban al 70 % y —esto es lo gordo— NO CADUCABAN NUNCA: un día que
         pasó sin hacerlas seguía sumando sus calorías para siempre. Carlos lo
         vio en el día 23: dos líneas de «Bici indoor moderada» y «Musculación
         en casa» que él no había puesto, sumando 188 kcal al objetivo, con la
         ficha del día ya cerrada. Y encima la pantalla las rotulaba
         «previsto» mientras la cuenta las llamaba «lo que añadiste»: el
         rótulo decía una cosa y el número otra.
         Ahora son previsión de verdad: las tapa una salida real de su familia
         y caducan solas en cuanto el día pasa sin hacerlas. */
      guardadas.forEach(function (x, idx) {
        var f = (x.fuente === "garmin") ? self.famDeActividad(x.a) : self.famDeActividad(x.a);
        var esReloj = x.fuente === "garmin";
        var esEstandar = !esReloj && x.ref === "estandar";
        /* LO PLANIFICADO SÓLO CUENTA SI SE HIZO  ·  3-oct-2026
           Carlos: «solo cuentan si tienen medida de reloj o están confirmadas
           por mí en la ficha del día». Lo vio en la semana del 21 al 27-sep: la
           salida planificada del día 27 (`ref:"ruta"`, 5 h de senderismo,
           2.492 kcal) se sumaba como hecha encima de lo que midió el reloj, que
           fue una caminata de 1 h 10. Ahora la ruta planificada es previsión,
           igual que el estándar: la tapa lo real de su familia, caduca si el día
           pasa sin hacerse, y sólo cuenta como hecha si él pulsa «La hice»
           (`confirmada`). Lo que él apunta a mano con el «+» sigue contando. */
        var esPlanificada = !esReloj && (x.ref === "estandar" || x.ref === "ruta") && !x.confirmada;
        var tapada = false;
        if (!esReloj) {
          tapada = tapaDe(f, x.min || 0);
        }
        out.push({ x: x, idx: idx, n: self.nombreDeEntrada(x), min: x.min || 0,
                   kcal: Math.round(self.kcalDeEntrada(x)), fam: f,
                   clase: esReloj ? "real" : (esPlanificada ? "previsto" : "apuntado"),
                   tapada: tapada,
                   caducada: esPlanificada && !tapada && pasado });
      });

      /* 3 · LO PREVISTO POR EL PLAN. Lo tapa una salida real de su familia, y
         caduca si el día ya pasó sin que llegara. */
      if (pu) {
        (pu.previsto(fecha) || []).forEach(function (sx) {
          if (!sx.kcal) return;
          var tapada = tapaDe(sx.fam, sx.min || 0);
          out.push({ n: sx.t, min: sx.min, kcal: sx.kcal, fam: sx.fam,
                     clase: "previsto", tapada: tapada,
                     caducada: !tapada && pasado });
        });
      }

      /* Las reales van al final de la lista pero primero en la cuenta. */
      reales.forEach(function (r) { out.push(r); });
      return out;
    },

    /* Lo que suma cada procedencia, ya descontado lo tapado y lo caducado. */
    kcalPorProcedencia: function (fecha) {
      var r = { real: 0, previsto: 0, apuntado: 0, tapado: 0, caducado: 0,
                realDev: 0, previstoDev: 0, apuntadoDev: 0 };
      var self = this;
      this.entrenoDelDia(fecha).forEach(function (e) {
        if (e.pisada) return;
        if (e.tapada) { r.tapado += e.kcal; return; }
        if (e.caducada) { r.caducado += e.kcal; return; }
        var fd = self.factorFamilia(e.fam);
        if (e.clase === "real") { r.real += e.kcal; r.realDev += e.kcal * fd; }
        else if (e.clase === "previsto") { r.previsto += e.kcal; r.previstoDev += e.kcal * fd; }
        else { r.apuntado += e.kcal; r.apuntadoDev += e.kcal * fd; }
      });
      return r;
    },

    /* kcal que quema la actividad registrada un día.
       La salida PLANIFICADA de un día de ruta (`ref: "ruta"`) es una estimación hecha
       con tablas de MET, que es lo mejor que se puede hacer por adelantado. En cuanto
       llega la medida del reloj, esa estimación sobra: si no se descartara, el día
       contaría la ruta dos veces, la prevista y la real. Manda siempre el reloj. */
    kcalActividad: function (fecha) {
      var lista = this.estado.actividad[fecha] || [];
      var self = this, total = 0;
      var hayReloj = lista.some(function (x) { return x.fuente === "garmin"; });
      lista.forEach(function (x) {
        if (hayReloj && x.ref === "ruta") return;
        total += self.kcalDeEntrada(x);
      });
      return total;
    },

    nombreDeEntrada: function (x) {
      if (x.n) return x.n;
      var a = this.actividad(x.a);
      return a ? a.n : x.a;
    },

    /* CUÁNTO DEL EJERCICIO SE DEVUELVE PARA COMER, POR FAMILIA · 15-dic-2026
       Carlos: el ejercicio de más no debe darle más comida. La báscula llevaba
       diez semanas quieta devolviendo el 100 % de lo medido, y la hora de bici
       ya está en parte dentro del gasto de base. Decidido: bici, monte, fuerza
       y lo demás devuelven la MITAD; caminar (los paseos) NADA. */
    factorFamilia: function (fam) {
      var t = (this.estado.config || {}).devolucionFamilia;
      if (!t) t = { bici: 1, sender: 1, caminar: 1, fuerza: 1, movilidad: 1, otra: 1 };
      var v = t[fam];
      if (typeof v !== "number") v = (typeof t.otra === "number") ? t.otra : 0.5;
      return v;
    },

    /* Déficit diario que sale del ritmo de pérdida elegido (1 kg de grasa ≈ 7.700 kcal),
       más el ajuste que deja la revisión de cada 4 semanas (`perfil.ajusteKcal`:
       negativo = comer menos). */
    deficitDiario: function () {
      var p = this.estado.perfil || {};
      return (p.ritmo || 0) * 7700 / 7 - (p.ajusteKcal || 0);
    },

    /* REVISIÓN AUTOMÁTICA CADA 4 SEMANAS · 15-dic-2026
       Carlos lo aprobó: la app mira la báscula y corrige sola el objetivo, sin
       pedirle nada. Compara la media de pesadas de la primera semana del tramo
       con la de la cuarta (3 semanas de distancia). Si baja menos de 0,3 kg por
       semana, quita 150 kcal; si baja más de 0,7, devuelve 150. Solo decide si
       hay al menos 2 pesadas en cada una de esas semanas y 24 de los 28 días
       con comida y cena apuntadas; si no, lo anota y no toca nada.
       Topes del ajuste acumulado: −450 y +300. Empieza el 4-ene-2027 (no se
       mide sobre Navidad). Cada revisión queda en `perfil.ajustes`. */
    revisarAjuste: function (e) {
      e = e || this.estado;
      var p = e.perfil || (e.perfil = {});
      if (!p.ajusteDesde) return false;
      function mas(f, n) { var d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
      function media(a, b) {
        var v = (e.pesos || []).filter(function (x) { return x.f >= a && x.f < b && x.kg > 0; })
                               .map(function (x) { return x.kg; });
        return { n: v.length, m: v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null };
      }
      var hoy = (new Date()).toISOString().slice(0, 10), cambiado = false;
      var ini = p.ajusteUltima || p.ajusteDesde;
      while (mas(ini, 28) <= hoy) {
        var fin = mas(ini, 28);
        var w1 = media(ini, mas(ini, 7)), w4 = media(mas(ini, 21), fin);
        var apunt = 0;
        for (var i = 0; i < 28; i++) {
          var c = (e.comido || {})[mas(ini, i)];
          if (c && c.comida && c.comida.length && c.cena && c.cena.length) apunt++;
        }
        var reg = { f: fin, desde: ini, apuntados: apunt, cambio: 0 };
        if (w1.n < 2 || w4.n < 2) reg.motivo = "faltan pesadas";
        else if (apunt < 24) reg.motivo = "faltan días apuntados (" + apunt + " de 28)";
        else {
          var ritmo = (w1.m - w4.m) / 3;
          reg.ritmo = Math.round(ritmo * 100) / 100;
          var antes = p.ajusteKcal || 0, nuevo = antes;
          if (ritmo < 0.3) nuevo = antes - 150;
          else if (ritmo > 0.7) nuevo = antes + 150;
          nuevo = Math.max(-450, Math.min(300, nuevo));
          reg.cambio = nuevo - antes;
          reg.motivo = reg.cambio < 0 ? "bajas menos de 0,3 kg/semana"
                     : reg.cambio > 0 ? "bajas más de 0,7 kg/semana" : "ritmo dentro de lo previsto";
          p.ajusteKcal = nuevo;
        }
        p.ajustes = (p.ajustes || []).concat([reg]);
        p.ajusteUltima = fin;
        ini = fin; cambiado = true;
      }
      return cambiado;
    },

    /* Lo que GASTAS ese día: el gasto de estar vivo más el ejercicio.
       Del ejercicio se cuenta solo una parte (`devolucionEjercicio`, 70% de serie)
       porque las tablas de MET estiman por encima de lo que mide un reloj. */
    gastoDelDia: function (fecha) {
      var c = this.estado.config;
      var dev = typeof c.devolucionEjercicio === "number" ? c.devolucionEjercicio : 0.70;
      /* Cuánto de lo PREVISTO por el plan se adelanta antes de hacerlo. A la
         mitad: comerse entero un entreno que aún no has hecho es la forma más
         silenciosa de quedarse sin déficit. Cuando llega la medida del reloj,
         la previsión se cae y cuenta lo real entero. */
      var pre = typeof c.previsionEjercicio === "number" ? c.previsionEjercicio : 1;
      var k = this.kcalPorProcedencia(fecha);
      /* EL 70% ES PARA LAS TABLAS DE MET, NO PARA EL RELOJ.
         Ese descuento existe porque «las tablas de MET estiman por encima de lo
         que mide un reloj». Aplicárselo a una medida del reloj es descontarle
         un 30% a un dato bueno: una ruta de 900 kcal medidas contaba 630.
         Lo medido cuenta entero; lo estimado, descontado. */
      /* 15-dic-2026: cada entreno suma según su familia (ver `factorFamilia`). */
      return this.gastoBase() + k.realDev + k.apuntadoDev * dev + k.previstoDev * pre;
    },

    /* Lo que deberías COMER ese día = lo que gastas menos el déficit programado.
       Esta es la cadena entera: actividad → gasto → calorías del día → menú.
       Si el perfil no tiene edad, altura y peso no hay TMB y no hay cadena; en ese
       caso se cae al objetivo fijo de Ajustes para no dejar la app sin números. */
    /* ================= CUÁNTO NECESITA CADA TOMA (1-oct-2026) =================
       Carlos: «se debe repartir la necesidad calórica entre las cinco tomas… eso
       debe aparecer en cada toma como necesito / planificado».

       El reparto viejo era cinco porcentajes fijos (22/10/33/10/25) y fallaba por
       dos sitios a la vez, los dos medidos el 1-oct-2026 con sus números reales
       (2.208 de base, 550 de déficit, 1.658 a comer):

         1. Al desayuno le reservaba el 22 % —365 kcal— y su desayuno es un café
            con leche de 100. Sobraban 265 que no se le daban a nadie.
         2. Almuerzo y merienda solo existen los días que entrena. Los demás días
            su 20 % no se reasignaba, así que el reparto solo repartía el 80 %.

       Juntos dejaban casi 600 kcal sin asignar en un día de descanso, y por eso
       «Completar» se quedaba corto.

       CÓMO SE REPARTE AHORA, en tres pasos:

         1. El DESAYUNO se lleva una cantidad FIJA, no un porcentaje: lo que pesa
            su café con leche. No se le da más por mucho que suba el día.
         2. El EXTRA DEL EJERCICIO va al avituallamiento —almuerzo y merienda—,
            que es como se come de verdad un día de bici: las comidas principales
            no cambian de tamaño porque hayas salido.
         3. Con TECHO. Carlos lo puso como condición: «siempre que las meriendas,
            almuerzos no sean más grandes que la cena… 600 cada merienda no es
            viable». Así que ninguna pasa de `techoAvituallamiento`, y lo que se
            desborda baja a comida y cena, que es donde cabe.

       Lo que queda —la base menos el desayuno, más lo que desbordó— se reparte
       entre comida y cena en la proporción de siempre (57/43).

       CON SUS NÚMEROS:
         día de descanso   100 desayuno · 888 comida · 670 cena
         entreno de +280   100 · 888 · 670 · 140 almuerzo · 140 merienda
         ruta de +1.200    100 · 1.048 · 910 · 400 · 400   (los dos en el techo)
    */
    objetivoBase: function () {
      if (!this.tmb()) return this.estado.config.objetivoKcal || 0;
      var minimo = (this.estado.perfil || {}).sexo === "m" ? 1200 : 1500;
      return Math.max(minimo, Math.round(this.gastoBase() - this.deficitDiario()));
    },

    /* Lo que ese día te da el ejercicio por encima de un día de sofá. */
    extraDelDia: function (fecha) {
      return Math.max(0, this.objetivoDelDia(fecha) - this.objetivoBase());
    },

    cuotaTomas: function (fecha) {
      var c = this.estado.config, self = this;
      var desFijo = typeof c.desayunoFijo === "number" ? c.desayunoFijo : 100;
      var techo   = typeof c.techoAvituallamiento === "number" ? c.techoAvituallamiento : 400;
      var pc      = (c.repartoBase && typeof c.repartoBase.comida === "number")
                      ? c.repartoBase.comida : 0.57;
      var objetivo = this.objetivoDelDia(fecha);
      var extra    = this.extraDelDia(fecha);
      var base     = Math.max(0, objetivo - extra);

      /* LO DE FUERA OCUPA SU SITIO (9-oct-2026). Carlos: «hoy ceno fuera y la
         comida dice que tengo que comer 1500 kcal». La toma de fuera se
         quitaba del reparto como si no existiera y su parte se iba entera a la
         comida. Pero fuera también se come: cuenta lo apuntado o, si no hay
         nada, la estimación de Ajustes (cena 800). Ahora el reparto se hace
         como si se comiera en casa, la toma de fuera se queda con lo que va a
         contar, y la diferencia —a favor o en contra— la absorben las tomas de
         casa, sin bajar de cero (el desayuno, de su parte fija). Si lo de fuera
         ya se come todo el día, el día se pasa: eso no lo arregla el reparto. */
      var fuera = {};
      var activa = {};
      ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (t) {
        activa[t] = self.tomaActiva(fecha, t);
        fuera[t] = activa[t] && self.esFuera(fecha, t);
      });
      var q = { desayuno: 0, almuerzo: 0, comida: 0, merienda: 0, cena: 0 };

      /* 1. el desayuno, su cantidad fija */
      if (activa.desayuno) q.desayuno = Math.min(desFijo, base);
      var suelo = { desayuno: q.desayuno };      /* su café no se recorta (domingo 11-oct) */
      var restoBase = base - q.desayuno;

      /* 2. el extra al avituallamiento, sin pasar del techo */
      var sobra = extra;
      var avit = [];
      if (activa.almuerzo) avit.push("almuerzo");
      if (activa.merienda) avit.push("merienda");
      if (avit.length && extra > 0) {
        var porCabeza = extra / avit.length;
        avit.forEach(function (t) { q[t] = Math.min(techo, porCabeza); sobra -= q[t]; });
      }

      /* 3. la base y lo que desbordó, a comida y cena */
      var grande = restoBase + Math.max(0, sobra);
      if (activa.comida && activa.cena) { q.comida = grande * pc; q.cena = grande * (1 - pc); }
      else if (activa.comida) q.comida = grande;
      else if (activa.cena)   q.cena   = grande;
      else if (avit.length)   avit.forEach(function (t) { q[t] += grande / avit.length; });
      else if (activa.desayuno) q.desayuno += grande;

      /* 4. lo de fuera: se queda con lo que va a contar y el resto se ajusta */
      var delta = 0;
      Object.keys(q).forEach(function (t) {
        if (!fuera[t]) return;
        var kf = 0;
        try { kf = self.nutrToma(fecha, t, false).k || 0; } catch (eF) { kf = 0; }
        delta += q[t] - kf;
        q[t] = kf;
      });
      if (delta) {
        var casa = ["comida", "cena"].filter(function (t) { return activa[t] && !fuera[t]; });
        if (!casa.length) casa = ["almuerzo", "merienda", "desayuno"].filter(function (t) { return activa[t] && !fuera[t]; });
        if (casa.length) {
          var suma = 0;
          casa.forEach(function (t) { suma += q[t]; });
          casa.forEach(function (t) {
            var parte = suma > 0 ? q[t] / suma : 1 / casa.length;
            q[t] = Math.max(suelo[t] || 0, q[t] + delta * parte);
          });
        }
      }

      /* 5. CON EL RÉGIMEN, LA CUOTA ES LO PLANIFICADO (15-dic-2026). Carlos: «el
         día que entreno pones almuerzo 284 / 284 y merienda 0 / 0; merienda
         tiene previsto si hay exceso de esos 284 con el gasto previsto». Los
         platos los fija la plantilla, así que cada toma con algo puesto tiene
         de cuota lo que lleva; la merienda se queda con lo que sobra del día
         (objetivo − todo lo demás) y, si son menos de 60 kcal, con nada. */
      var esc = c.meriendaEscalera;
      if (esc) {
        var otras = 0;
        ["desayuno", "almuerzo", "comida", "cena"].forEach(function (t) {
          if (!activa[t]) { q[t] = 0; return; }
          if (!fuera[t]) {
            var kp = 0;
            try { kp = self.nutrToma(fecha, t, false).k || 0; } catch (eP) { kp = 0; }
            if (kp > 0) q[t] = kp;
          }
          otras += q[t];
        });
        if (activa.merienda) {
          var resto = objetivo - otras;
          q.merienda = resto >= (esc.minimo || 60) ? resto : 0;
        }
      }

      Object.keys(q).forEach(function (k) { q[k] = Math.round(q[k]); });
      return q;
    },

    cuotaToma: function (fecha, toma) {
      return this.cuotaTomas(fecha)[toma] || 0;
    },

    objetivoDelDia: function (fecha) {
      var c = this.estado.config;
      var dev = typeof c.devolucionEjercicio === "number" ? c.devolucionEjercicio : 0.70;
      var pre = typeof c.previsionEjercicio === "number" ? c.previsionEjercicio : 1;
      var gasto = this.gastoDelDia(fecha);
      if (!this.tmb()) {
        var kk = this.kcalPorProcedencia(fecha);
        return (c.objetivoKcal || 0) +
               Math.round(kk.real + kk.apuntado * dev + kk.previsto * pre);
      }
      var obj = Math.round(gasto - this.deficitDiario());
      /* Suelo de seguridad: por debajo de esto no se baja aunque lo pida el ritmo. */
      var minimo = (this.estado.perfil || {}).sexo === "m" ? 1200 : 1500;
      return Math.max(minimo, obj);
    },

    /* ¿El objetivo de hoy está tocando el suelo de seguridad? Sirve para avisar. */
    objetivoEnSuelo: function (fecha) {
      if (!this.tmb()) return false;
      var minimo = (this.estado.perfil || {}).sexo === "m" ? 1200 : 1500;
      return Math.round(this.gastoDelDia(fecha) - this.deficitDiario()) < minimo;
    },

    /* ---------- entreno previsto ---------- */
    /* El entreno estándar de la config, con su nombre y sus kcal ya calculadas. */
    fichaEntrenoEstandar: function () {
      var self = this;
      var lista = (this.estado.config.entrenoEstandar || []).map(function (x) {
        var a = self.actividad(x.a);
        return { a: x.a, n: a ? a.n : x.a, min: x.min,
                 kcal: Math.round(self.kcalDeEntrada({ a: x.a, min: x.min })) };
      }).filter(function (x) { return x.n; });
      var total = 0, min = 0;
      lista.forEach(function (x) { total += x.kcal; min += x.min; });
      return { lista: lista, kcal: total, min: min };
    },

    /* Pone el entreno estándar en un día. Solo si ese día no tiene NADA apuntado:
       una previsión no pisa nunca lo que ya hayas puesto tú ni lo que traiga el reloj.
       Los días de ruta se saltan: ya tienen su salida planificada. */
    aplicarEntrenoEstandar: function (fecha, forzar) {
      if (this.esPasado(fecha)) return 0;              // no se inventa un entreno pasado
      if (this.fichaTipoDia(fecha).ruta) return 0;
      var lista = this.estado.actividad[fecha] || [];
      if (lista.length && !forzar) return 0;
      if (forzar) {
        /* al forzar se quitan solo las previsiones anteriores, nunca lo medido */
        for (var i = lista.length - 1; i >= 0; i--) {
          if (lista[i].ref === "estandar") lista.splice(i, 1);
        }
        if (lista.some(function (x) { return x.fuente === "garmin"; })) return 0;
      }
      var puestos = 0, self = this;
      (this.estado.config.entrenoEstandar || []).forEach(function (x) {
        if (!self.actividad(x.a) || !(x.min > 0)) return;
        if (!self.estado.actividad[fecha]) self.estado.actividad[fecha] = [];
        self.estado.actividad[fecha].push({ a: x.a, min: x.min, ref: "estandar" });
        puestos++;
      });
      if (puestos) this.guardar("entreno");
      return puestos;
    },

    /* Cambia los minutos de una entrada de actividad ya puesta. */
    ajustarActividad: function (fecha, idx, min) {
      var l = this.estado.actividad[fecha];
      if (!l || !l[idx]) return;
      if (!(min > 0)) { this.quitarActividad(fecha, idx); return; }
      l[idx].min = Math.round(min);
      /* si la entrada traía kcal medidas por el reloj, cambiar los minutos a mano
         las invalida: se borran y se vuelve a estimar */
      if (l[idx].fuente !== "garmin") delete l[idx].kcal;
      this.guardar("actividad");
    },

    /* Objetivo que sale del perfil: gasto menos el déficit del ritmo elegido
       (1 kg de grasa ≈ 7.700 kcal) */
    objetivoSugerido: function () {
      var G_PROT_KG = 1.8;
      var g = this.gastoBase();
      if (!g) return null;
      var p = this.estado.perfil || {};
      var deficit = (p.ritmo || 0) * 7700 / 7;
      var kcal = Math.round((g - deficit) / 10) * 10;
      var minimo = p.sexo === "m" ? 1200 : 1500;          // suelo de seguridad
      var limitado = kcal < minimo;
      if (limitado) kcal = minimo;
      var refPeso = p.pesoObjetivo || p.peso || 0;
      return {
        tmb: Math.round(this.tmb()),
        gasto: Math.round(g),
        deficit: Math.round(deficit),
        kcal: kcal,
        /* 1,8 g por kilo de PESO OBJETIVO, no del de hoy: la proteína la necesita
           el músculo que quieres conservar, no la grasa que quieres perder. Con
           80 kg de objetivo son 144 g al día.
           Se subió de 1,6 a 1,8 el 21-sep-2026 a petición de Carlos. La horquilla
           que se maneja en déficit haciendo fuerza va de 1,6 a 2,2; 1,6 era el
           extremo bajo —el que se cumple comiendo normal— y 2,2 pedía batidos. */
        prot: Math.round(refPeso * G_PROT_KG),
        limitado: limitado,
        semanas: (p.peso && p.pesoObjetivo && p.ritmo)
          ? Math.ceil((p.peso - p.pesoObjetivo) / p.ritmo) : null
      };
    },

    /* CADA PESADA CON SU HORA (8-oct-2026). `t` es cuándo se apuntó; con ella la
       sincronización junta las pesadas de los dos aparatos por fecha en vez de
       quedarse con la lista entera del que guardó lo último. Ver github.js. */
    anotarPeso: function (fecha, kg) {
      var lista = this.estado.pesos, t = new Date().toISOString();
      if (this.estado.pesosBorrados) delete this.estado.pesosBorrados[fecha];
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].f === fecha) { lista[i].kg = kg; lista[i].t = t; this.estado.perfil.peso = lista[lista.length - 1].kg; this.guardar("peso"); return; }
      }
      lista.push({ f: fecha, kg: kg, t: t });
      lista.sort(function (a, b) { return a.f < b.f ? -1 : 1; });
      this.estado.perfil.peso = lista[lista.length - 1].kg;
      this.guardar("peso");
    },

    /* Borrar una pesada deja constancia de cuándo, para que otro aparato que
       todavía la tenga no la devuelva al sincronizar (8-oct-2026). */
    quitarPeso: function (fecha) {
      this.estado.pesos = (this.estado.pesos || []).filter(function (x) { return x.f !== fecha; });
      if (!this.estado.pesosBorrados) this.estado.pesosBorrados = {};
      this.estado.pesosBorrados[fecha] = new Date().toISOString();
      if (this.estado.pesos.length) this.estado.perfil.peso = this.estado.pesos[this.estado.pesos.length - 1].kg;
      this.guardar("peso");
    },

    anadirActividad: function (fecha, idAct, min, extra) {
      if (!this.estado.actividad[fecha]) this.estado.actividad[fecha] = [];
      var e = { a: idAct, min: min };
      if (extra) {
        if (extra.kcal) e.kcal = Math.round(extra.kcal);
        if (extra.n) e.n = extra.n;
        if (extra.fuente) e.fuente = extra.fuente;
        if (extra.ref) e.ref = extra.ref;        // identificador para no importar dos veces
      }
      this.estado.actividad[fecha].push(e);
      this.guardar("actividad");
      return e;
    },

    /* ¿ya está importada esta actividad? (misma referencia del fichero) */
    yaImportada: function (fecha, ref) {
      var l = this.estado.actividad[fecha] || [];
      for (var i = 0; i < l.length; i++) if (ref && l[i].ref === ref) return true;
      return false;
    },

    /* «La hice»: una salida planificada o el entreno estándar pasan a contar
       como hechos (al 70 %, como todo lo apuntado). Y se puede deshacer. */
    confirmarActividad: function (fecha, idx, si) {
      var l = this.estado.actividad[fecha];
      if (!l || !l[idx]) return;
      if (si) l[idx].confirmada = true; else delete l[idx].confirmada;
      this.guardar("actividad");
    },

    quitarActividad: function (fecha, idx) {
      var l = this.estado.actividad[fecha];
      if (!l) return;
      l.splice(idx, 1);
      if (!l.length) delete this.estado.actividad[fecha];
      this.guardar("actividad");
    },

    /* ---------- plan ---------- */
    /* ==================== TIPOS DE DÍA ====================
       Un día no siempre se come igual. Los tres tipos cambian qué recetas
       se ofrecen, si se aplica el tope de sal y qué entra en la compra.

       «ruta» es el importante: en una jornada larga de monte o bici se pierde
       MUCHO sodio sudando —unos 2,1 g de sal por litro de sudor, y en cuatro
       horas se sudan dos o tres litros—, más de lo que el tope diario deja
       comer. Restringir ese día no solo no ayuda: sudar mucho, beber agua sola
       y comer poco sodio es el cuadro de la hiponatremia por ejercicio, y para
       el oído es el mismo vaivén de osmolaridad que la dieta quiere evitar,
       solo que hacia el otro lado. Por eso el semáforo de sal se apaga. */
    /* `mochila` son las tomas que ese día se comen FUERA DE CASA y por tanto solo
       admiten recetas `llevable`. En un día de ruta el desayuno y la cena se hacen
       en casa: sales por la mañana y vuelves para cenar, así que restringirlos a
       comida de mochila no tenía ningún sentido. Solo van a la mochila el almuerzo,
       la comida y la merienda, que son las tres tomas que caen en el monte. */
    TIPOS_DIA: {
      casa: { n: "En casa",           icono: "🏠", topeSal: true,  mochila: [], ruta: false },
      ruta: { n: "Outdoor", icono: "🥾", topeSal: false, ruta: true,   /* era «Ruta o bici larga»:
                 no cabía en la fila del día junto a Completar y Vaciar. Carlos, 23-sep-2026.
                 «Fuera» estaba descartado: ya significa comer fuera de casa en esa misma ficha. */
              mochila: ["almuerzo", "comida", "merienda"] }
    },

    /* Salidas que se pueden planificar en un día de ruta. El id apunta al catálogo
       de actividades, y `h` son las horas que se proponen por defecto. */
    DEPORTES_RUTA: [
      { id: "senderismo",        h: 4 },
      { id: "senderismo_fuerte", h: 4 },
      { id: "bici_carretera",    h: 3 },
      { id: "bici_btt",          h: 3 },
      { id: "bici_paseo",        h: 2 }
    ],

    /* ---------- la guarda del pasado ----------
       Un día que ya ha pasado no se planifica: no tiene sentido que «Rellenar huecos»
       le ponga la cena del martes que viene, ni que el entreno estándar le invente
       una sesión de bici que no hiciste. Y sobre todo, no debe pisar el registro de
       lo que comiste y entrenaste de verdad, que es el único dato honesto que hay.
       HOY NO cuenta como pasado: el día en curso se planifica con normalidad. */
    esPasado: function (fecha) { return fecha < Util.hoyISO(); },

    tipoDia: function (fecha) {
      var d = this.estado.plan[fecha];
      var t = d && d.tipo;
      return this.TIPOS_DIA[t] ? t : "casa";
    },
    /* CAMBIAR EL DÍA A «EN CASA» TIENE QUE DESHACER LA SALIDA (25-sep-2026).
       Carlos: «he quitado el domingo como día de ruta, lo he cambiado a en casa
       y no ha quitado la ruta de senderismo».

       Y no la quitaba porque planificar una ruta hace TRES cosas —marca el día,
       guarda la salida en `d.ruta` y registra la actividad en el día, que es lo
       que sube el objetivo de calorías— y esto sólo deshacía la primera. El
       senderismo se quedaba registrado en un día «en casa», sumando cuatro
       horas de calorías a un domingo de sofá.

       Se borra sólo la actividad marcada `ref:"ruta"`, que es la que puso el
       planificador. Lo que venga de Garmin o lo que hayas apuntado a mano lleva
       otra marca y no se toca: si la ruta SE HIZO, eso es registro y se queda. */
    ponerTipoDia: function (fecha, tipo) {
      if (!this.TIPOS_DIA[tipo]) return;
      var d = this.asegurarDia(fecha);
      var quitada = null;
      if (!this.TIPOS_DIA[tipo].ruta && d.ruta) {
        quitada = d.ruta;
        delete d.ruta;
        var lista = (this.estado.actividad || {})[fecha];
        if (lista) {
          for (var i = lista.length - 1; i >= 0; i--) if (lista[i].ref === "ruta") lista.splice(i, 1);
          if (!lista.length) delete this.estado.actividad[fecha];
        }
      }
      d.tipo = tipo;
      this.guardar("tipo-dia");
      return quitada;
    },
    fichaTipoDia: function (fecha) { return this.TIPOS_DIA[this.tipoDia(fecha)]; },

    /* `capricho` es el sexto cajón del día, y no es una toma más: no se planifica,
       no tiene comensales, no se come fuera y no entra en la lista de la compra.
       Es lo que te comiste sin que estuviera previsto. */
    diaVacio: function () { return { tipo: "casa", desayuno: [], almuerzo: [], comida: [], merienda: [], cena: [], capricho: [] }; },

    asegurarDia: function (fecha) {
      if (!this.estado.plan[fecha]) this.estado.plan[fecha] = this.diaVacio();
      if (!this.estado.plan[fecha].tipo) this.estado.plan[fecha].tipo = "casa";
      /* Los días guardados antes del 21-sep-2026 no traen el cajón */
      if (!this.estado.plan[fecha].capricho) this.estado.plan[fecha].capricho = [];
      return this.estado.plan[fecha];
    },

    /* Recetas que se pueden meter en una mochila: se comen frías, no se
       derraman y aguantan horas sin nevera. */
    llevables: function () {
      return this.estado.recetas.filter(function (r) { return r.llevable && !r.oculta; });
    },

    /* `oculta: true` retira una receta sin borrarla. Hace falta porque la app no borra
       recetas: lo que está guardado en el móvil se queda. Cuando una deja de interesar
       (las de espinacas, 17-sep-2026), se marca oculta y se le sube el `rev`; entonces
       desaparece del buscador, del selector y de todo lo automático, pero si estaba en
       un menú pasado sigue viéndose, que es lo correcto: eso ya te lo comiste. */
    visibles: function () {
      return this.estado.recetas.filter(function (r) { return !r.oculta; });
    },

    /* La receta más calórica de una toma. En un día de ruta el desayuno se hace en
       casa y es la comida que prepara toda la jornada: ahí no interesa el desayuno
       de diario de 250 kcal, interesa el más fuerte que haya. */
    masCalorica: function (toma) {
      var self = this, mejor = null, maxK = -1;
      this.estado.recetas.forEach(function (r) {
        if ((r.tipo || []).indexOf(toma) < 0) return;
        var k = self.nutrReceta(r).k;
        if (k > maxK) { maxK = k; mejor = r; }
      });
      return mejor;
    },

    /* Rellena un día entero con lo que le toca según su tipo. Respeta lo que
       ya haya puesto: solo completa las tomas vacías.
       Decide TOMA A TOMA, no el día entero: en un día de ruta el desayuno y la
       cena salen de la plantilla (se hacen en casa) y solo el almuerzo, la comida
       y la merienda salen del cajón de la mochila. */
    rellenarDia: function (fecha, plantillaId) {
      if (this.esPasado(fecha)) return 0;              // el pasado no se planifica
      var d = this.asegurarDia(fecha);
      var ficha = this.fichaTipoDia(fecha);
      var self = this;
      var puesto = 0;
      var pool = ficha.mochila.length ? this.llevables() : [];

      var p = null, plId = plantillaId || "A";
      this.estado.plantillas.forEach(function (x) { if (x.id === plId) p = x; });
      var molde = null;
      if (p) {
        var idx = Util.diasEntre(Util.lunesDe(fecha), fecha);
        molde = p.dias[idx] || p.dias[0];
      }
      /* CENA FUERA DESDE LA PLANTILLA (15-dic-2026). Carlos: «el día libre que
         ceno fuera de casa es los viernes». Un día del molde puede traer
         `fuera: ["cena"]`: esa toma se marca fuera (igual que el botón) si
         está vacía, y así no se planifica ni entra en la compra. */
      if (molde && Array.isArray(molde.fuera)) molde.fuera.forEach(function (tf) {
        if (!(d[tf] || []).length && !self.esFuera(fecha, tf)) self.ponerFuera(fecha, tf, true);
      });
      /* COMENSALES DESDE LA PLANTILLA (15-dic-2026). Carlos come solo la comida
         del día que Susana trabaja (en el régimen, el miércoles). El molde puede
         traer `comensales: {comida: 1}`; se aplica sólo a una toma vacía y sin
         número puesto a mano. Si otra semana come solo otro día, basta con poner
         «1» en esa toma: los fijos de Susana se quitan solos (ponerComensales). */
      if (molde && molde.comensales) Object.keys(molde.comensales).forEach(function (tc) {
        if ((d[tc] || []).length) return;
        if (d.comensales && d.comensales[tc] > 0) return;
        if (!d.comensales) d.comensales = {};
        d.comensales[tc] = molde.comensales[tc];
      });

      Util.TOMAS.forEach(function (t) {
        if ((d[t.k] || []).length) return;                 // ya hay algo puesto: no se toca
        if (self.esFuera(fecha, t.k)) return;              // esa toma se come fuera
        if (!self.tomaActiva(fecha, t.k)) return;          // p.ej. merienda en día de descanso

        if (ficha.mochila.indexOf(t.k) >= 0) {
          if (!pool.length) return;
          var aptas = pool.filter(function (r) { return !r.oculta && !self.esDeOtro(r) && (r.tipo || []).indexOf(t.k) >= 0 &&
                                                       self.vistaReceta(r.id) !== "no"; });   // ni «no me vale»
          if (!aptas.length) aptas = pool.filter(function (r) { return self.vistaReceta(r.id) !== "no"; });
          if (!aptas.length) return;
          /* reparto estable: el mismo día siempre propone lo mismo */
          var semilla = 0, s = fecha + t.k;
          for (var i = 0; i < s.length; i++) semilla = (semilla * 31 + s.charCodeAt(i)) % 100000;
          d[t.k] = [aptas[semilla % aptas.length].id];
          puesto++;
          return;
        }

        /* Almuerzo del régimen: batido si hay entreno, fruta si no (15-dic-2026). */
        if (t.k === "almuerzo" && !ficha.ruta && self.estado.config.almuerzoRegimen) {
          var alR = self.almuerzoRegimen(fecha);
          if (alR) { d[t.k] = [alR]; puesto++; return; }
        }
        /* Se come en casa. En día de ruta, el desayuno va a por el más fuerte. */
        if (ficha.ruta && t.k === "desayuno") {
          var fuerte = self.masCalorica("desayuno");
          if (fuerte) { d[t.k] = [fuerte.id]; puesto++; return; }
        }
        if (!molde) return;
        /* M8 de verdad (10-oct-2026, v525). El filtro de la v520 se puso en
           `aplicarPlantilla`, que ya no tiene botón; «Copiar plantilla» viene por
           aquí y seguía copiando los platos retirados a la compra. Ahora tampoco. */
        d[t.k] = (molde[t.k] || []).filter(function (rid) {
          var r = self.receta(rid);
          return r && !r.borrada && !r.oculta && r.grupo !== "retirado";
        });
        if (d[t.k].length) puesto++;
      });

      /* el yogur y el pan tostado de comida y cena van siempre */
      /* La plantilla REHACE el día desde el molde, así que aquí sí se olvida
         todo lo que habías decidido para ese día: las tomas que vaciaste y los
         fijos que quitaste. Es lo que quieres al empezar de cero. */
      this.olvidarVaciadas(fecha);
      this.olvidarQuitados(fecha);
      puesto += this.ponerFijos(fecha);

      /* El bidón entra SIEMPRE en un día de ruta: es el único sitio del recetario
         donde reponer sodio es lo correcto, y si no se pone solo se olvida justo
         el día que hace falta. */
      if (ficha.ruta) {
        var bid = "mochila_bebida_reposicion";
        if (this.receta(bid)) {
          var yaEsta = Util.TOMAS.some(function (t) { return (d[t.k] || []).indexOf(bid) >= 0; });
          if (!yaEsta) { d.almuerzo.push(bid); puesto++; }
        }
      }
      return puesto;
    },

    /* ---------- fijos de todos los días ----------
       El yogur con avena y el pan tostado van en comida y cena SIEMPRE. No se ponen
       en las tomas que se comen fuera (no las cocina él) ni en las de mochila de un
       día de ruta (el pan tostado en una mochila acaba hecho migas). */
    /* UNA TOMA QUE VACÍAS TÚ NO SE VUELVE A LLENAR SOLA (23-sep-2026).
       Carlos: «borro todo hasta los yogures con copos que pone por defecto, añado
       el yogur griego y vuelven a aparecer el yogur con copos y el pan de mesa».
       La regla de «si la toma estaba vacía es que la montas desde cero, así que
       entran los fijos» sirve para una semana nueva, pero al vaciar a propósito
       hace justo lo contrario de lo que quieres. Queda anotado en el día, y lo
       borran los rellenos que pides tú a posta: «Completar» y la plantilla. */
    marcarVaciada: function (fecha, toma, si) {
      var d = this.asegurarDia(fecha);
      if (si) { if (!d.sinFijos) d.sinFijos = {}; d.sinFijos[toma] = 1; return; }
      if (d.sinFijos) { delete d.sinFijos[toma]; if (!Object.keys(d.sinFijos).length) delete d.sinFijos; }
    },
    estaVaciada: function (fecha, toma) {
      var d = this.estado.plan[fecha];
      return !!(d && d.sinFijos && d.sinFijos[toma]);
    },
    olvidarVaciadas: function (fecha) {
      var d = this.estado.plan[fecha];
      if (d) delete d.sinFijos;
    },

    /* ---------- QUITAR UN FIJO SIN VACIAR LA TOMA (25-sep-2026) ----------
       El guardián de arriba mira si la TOMA quedó vacía. Carlos borró sólo el
       yogur con copos de una comida que tenía otros cuatro platos, así que la
       toma nunca estuvo vacía, no quedó ninguna marca, y al pulsar «Completar»
       el yogur volvió. Su frase: «no sé si ese yogur con copos de avena lo
       borré, volvió a ponerse solo.. creo recordar que lo borré».

       Y lo había borrado. El fallo es que la app anotaba «has vaciado esta
       toma» cuando lo que él había dicho era «hoy este plato no». Son dos cosas
       distintas y ahora se anotan por separado: la decisión es POR PLATO.

       Cuánto dura: sobrevive a «Completar», que sólo rellena huecos y no tiene
       por qué resucitar lo que acabas de quitar. La PLANTILLA sí lo olvida,
       porque rehace el día entero desde el molde — ahí estás empezando de cero
       a propósito. Y volver a ponerlo a mano lo borra, como es lógico. */
    quitarFijo: function (fecha, toma, receta) {
      var esFijo = false;
      (this.estado.config.fijos || []).forEach(function (f) {
        if (f.r === receta && (f.tomas || []).indexOf(toma) >= 0) esFijo = true;
      });
      if (!esFijo) return false;
      var d = this.asegurarDia(fecha);
      if (!d.quitados) d.quitados = {};
      if (!d.quitados[toma]) d.quitados[toma] = [];
      if (d.quitados[toma].indexOf(receta) < 0) d.quitados[toma].push(receta);
      return true;
    },
    olvidarQuitado: function (fecha, toma, receta) {
      var d = this.estado.plan[fecha];
      if (!d || !d.quitados || !d.quitados[toma]) return;
      d.quitados[toma] = d.quitados[toma].filter(function (x) { return x !== receta; });
      if (!d.quitados[toma].length) delete d.quitados[toma];
      if (!Object.keys(d.quitados).length) delete d.quitados;
    },
    olvidarQuitados: function (fecha) {
      var d = this.estado.plan[fecha];
      if (d) delete d.quitados;
    },
    estaQuitado: function (fecha, toma, receta) {
      var d = this.estado.plan[fecha];
      return !!(d && d.quitados && d.quitados[toma] &&
                d.quitados[toma].indexOf(receta) >= 0);
    },

    /* ---------- EL ORDEN DE UNA TOMA (1-oct-2026) ----------
       Carlos: «he añadido otra receta para aumentar las calorías y me sale abajo
       de la lista; ¿podrían los platos principales de la comida ocupar los
       platos principales arriba?».

       La regla ya existía en «Completar» —«el plato va DELANTE de los fijos, que
       son el acompañamiento»— pero sólo allí: al añadir a mano, el plato se
       empujaba al final de la lista y acababa debajo del pan. Aquí se ordena de
       una vez y para todos los caminos: lo que eliges tú arriba, el
       acompañamiento de siempre abajo, y dentro de cada grupo nadie se mueve. */
    ordenarToma: function (fecha, toma) {
      var d = this.estado.plan[fecha];
      if (!d || !d[toma] || d[toma].length < 2) return;
      var esFijo = {};
      (this.estado.config.fijos || []).forEach(function (f) {
        if ((f.tomas || []).indexOf(toma) >= 0) esFijo[f.r] = true;
      });
      var propios = [], fijos = [];
      d[toma].forEach(function (id) { (esFijo[id] ? fijos : propios).push(id); });
      d[toma] = propios.concat(fijos);
    },

    /* LOS FIJOS, LA SEMANA ENTERA DE UNA VEZ (30-oct-2026). Carlos: «quiero que
       al añadir un plato cualquier día de esa semana los recurrentes se
       completen en los 7 días». Antes `ponerFijos` solo tocaba el día que
       estabas editando, así que para ver el pan y el yogur en toda la semana
       había que ir día por día poniendo algo en cada uno. `ponerFijos` ya sabe
       no tocar el pasado ni lo que hayas vaciado o quitado a mano, así que
       recorrer los 7 días es seguro: en los que no toca no hace nada. */
    ponerFijosSemana: function (fecha) {
      var lunes = Util.lunesDe(fecha), total = 0;
      for (var i = 0; i < 7; i++) total += this.ponerFijos(Util.sumarDias(lunes, i));
      return total;
    },

    ponerFijos: function (fecha) {
      if (this.esPasado(fecha)) return 0;
      var d = this.asegurarDia(fecha);
      var ficha = this.fichaTipoDia(fecha);
      var self = this, puestos = 0;
      (this.estado.config.fijos || []).forEach(function (f) {
        if (!self.receta(f.r)) return;
        /* FIJOS CON FECHA (30-oct-2026): un fijo puede llevar `desde`/`hasta`
           (AAAA-MM-DD) para dejar de aplicarse o empezar a hacerlo un día
           concreto, sin tocar los días ya planificados. Lo estrena el cambio
           del café del 2-nov-2026. */
        if (f.desde && fecha < f.desde) return;
        if (f.hasta && fecha > f.hasta) return;
        (f.tomas || []).forEach(function (toma) {
          if (self.esFuera(fecha, toma)) return;
          if (self.estaVaciada(fecha, toma)) return;   /* la vaciaste tú */
          if (self.estaQuitado(fecha, toma, f.r)) return;  /* este plato lo quitaste tú */
          if (ficha.mochila.indexOf(toma) >= 0) return;
          /* EL PLATO DE SUSANA SOLO LOS DÍAS QUE ELLA COME (30-sep-2026). Carlos:
             «estos productos se ponen si es comida para 2, si es comida para una
             solo sale el panecillo». */
          if (self.esDeOtro(f.r) && self.comensales(fecha, toma) < 2) return;
          if (!d[toma]) d[toma] = [];
          if (d[toma].indexOf(f.r) >= 0) return;
          d[toma].push(f.r);
          puestos++;
        });
      });
      return puestos;
    },

    /* ---------- completar el día hasta el objetivo ----------
       Elige platos para los huecos buscando que el día CUADRE con las calorías que
       toca comer. No es un optimizador: es una propuesta razonable y rápida que luego
       se retoca a mano, que es como se usa esto de verdad.

       Cómo elige, por orden de importancia:
       1. El tamaño del plato: cada toma tiene su parte del día (ver `repartoTomas`)
          y se busca la receta que más se le acerque con lo que queda de presupuesto.
       2. La sal: a igualdad de calorías gana la que menos lleve. Es el criterio de
          fondo del recetario y aquí no se abandona.
       3. La variedad: penaliza lo que ya esté esa misma semana, para no acabar con
          lentejas cuatro días seguidos.
       Nunca quita nada de lo que ya hay puesto, y nunca toca un día pasado. */
    /* Cuánto penaliza la sal de un plato al elegirlo. No es un número fijo: depende
       de cuánta sal lleve ya el día. Un día normal tiene margen y 250 puntos por
       gramo basta para desempatar; un día que ya viene cargado —porque come fuera,
       por ejemplo, que son 3,5 g de un golpe— tiene que apretar mucho más, o el
       resto del día lo remata. En un día de ruta no se penaliza: ahí no hay tope. */
    penalizaSal: function (fecha, salYa, salPlato) {
      if (!this.fichaTipoDia(fecha).topeSal) return 0;
      var tope = this.estado.config.limiteSal || 4;
      var aviso = this.estado.config.avisoSal || 2;
      var total = salYa + salPlato;
      var nota = salPlato * 250;
      if (total > aviso) nota += (total - aviso) * 400;     // ya en ámbar: aprieta
      if (total > tope)  nota += (total - tope) * 2500;     // pasarse del tope, casi vetado
      return nota;
    },

    /* ---------- CUÁNTO PENALIZA TENER QUE IR A COMPRAR ----------
       Carlos, 1-oct-2026: «cuando planifico una toma intentará ofrecerme platos
       que tengan casi todos los ingredientes en stock». El selector manual ya lo
       hacía desde el 25-sep; el botón «Completar» no miraba la despensa en
       absoluto: elegía por tamaño del plato, sal y variedad, y nada más.

       POR QUÉ NO SE CUENTA «FALTAN 2 DE 7». Medido sobre las 86 recetas con tres
       o más ingredientes valorados: el ingrediente más caro se lleva el 56 % del
       coste en la receta mediana, y en 55 de las 86 se lleva más de la mitad.
       Mientras tanto el aceite sale en 72 recetas y pesa el 3,4 % del coste, y la
       pimienta en 49 pesando el 0,6 %. Contar cosas pondría el orégano al nivel
       del salmón. Lo que decide si puedes cenar eso hoy es si tienes el pescado.

       Así que se cuenta lo que ya distingue el selector: los ingredientes MAYORES
       —el principal, los que dan nombre al plato, y todo lo que no sea básico,
       especia, pan o bebida ni un adorno de menos del 5 % del peso—. Misma regla,
       misma casa: `faltaParaHacer`.

       `pesoDespensa` es el precio en puntos de que falte TODO lo importante. A 300
       equivale a repetir un plato esa semana, que es el otro criterio blando. En 0
       el completador vuelve a ignorar la despensa. Si se sube mucho, se acaba
       comiendo lo mismo hasta vaciar la nevera, y por eso no se sube solo. */
    penalizaDespensa: function (r, libres) {
      var peso = this.estado.config.pesoDespensa;
      if (peso === 0) return 0;
      if (!(peso > 0)) peso = 300;
      if (!libres || !(r.ing || []).length) return 0;
      var f = this.faltaParaHacer(r, libres);
      if (!f.faltan.length) return 0;                       // entero en casa: sale gratis
      /* falta sólo acompañamiento: casi gratis, pero no gratis del todo */
      if (!f.faltanMayores.length) return peso * 0.15;
      return peso * (f.faltanMayores.length / (f.mayores || 1));
    },

    /* ============ LA MERIENDA NO SE ESCRIBE, SE COMPONE (1-oct-2026) ============
       Carlos: «Las meriendas no tienen recetas como así. Son combinaciones de
       ingredientes únicos: pieza de fruta, ración de frutos secos, batido de
       proteína, batido de recuperación... La idea de ir sumando ingredientes
       únicos o recetas pequeñas para que sumen la cantidad de calorías
       precisas.» Y los patrones, con sus palabras: «batido de proteínas
       (leche+proteína), recuperador (agua+evorecovery), combinaciones de fruta y
       fruto seco, combinación de dátiles/orejones/pasas + fruto seco, yogur y
       fruto seco».

       EL MODELO NO HACE FALTA CAMBIARLO. Una toma del plan ya es una LISTA de
       recetas, así que «manzana y 25 g de almendras» es la toma con dos piezas
       dentro. No hay que inventar un plato nuevo ni guardar gramajes sueltos:
       se eligen piezas del repertorio de «ingrediente solo» (ver la cabecera de
       las piezas en datos/recetas.js) y la toma suma lo que sumen.

       LA REGLA, MEDIDA ANTES DE ESCRIBIRLA. Hay dos clases de pieza y no se
       comportan igual: la que no se puede partir (una pera son 97 kcal, un mango
       282, te lo comes entero o no) y la que se pesa (frutos secos, desecados,
       polvos). Con 24 piezas y parejas, los objetivos de 140 y 300 kcal se
       cuadran con holgura y el de 400 se queda corto si no se repite pieza. De
       ahí: DE UNA A TRES PIEZAS, y una misma pieza puede ir dos veces (50 g de
       almendra son dos raciones de 25, no una receta nueva).

       LAS FAMILIAS VAN AQUÍ, EN EL CÓDIGO, NO EN LAS FICHAS. Por dos razones.
       Una: el `cat` del catálogo mete en «Aperitivos y frutos secos» las
       almendras, los dátiles y la crema de cacahuete, que en una merienda no
       hacen el mismo papel. Y dos, la que de verdad manda: una ficha que Carlos
       haya tocado en el móvil lleva `editado` y NO recibe campos nuevos del
       catálogo, así que una familia guardada en la ficha llegaría a unos
       productos y a otros no, y el compositor funcionaría distinto aquí y allí.
       El código viaja entero siempre. Para añadir un producto a una familia se
       escribe aquí y se sube; no hay que tocar ninguna ficha. */
    FAMILIAS_MERIENDA: {
      fruta: ["platano", "pera", "mango", "pina_fresca", "frambuesas", "arandanos",
              "manzana_golden", "manzana_reineta", "melocoton",
              "albaricoque", "naranja", "kiwi", "uvas", "sandia", "melon", "ciruela",
              "nectarina", "higos", "cerezas", "mandarina", "fresas", "pomelo"],
      seco: ["almendras", "avellanas", "nueces", "pistachos_sinsal", "pistachos_sal",
             "cacahuetes_sinsal", "cacahuetes_sal", "pinones", "anacardos"],
      desecado: ["datiles", "orejones", "pasas", "mango_deshidratado", "ciruelas_pasas",
                 "higos_secos", "arandanos_rojos_secos"],
      lacteo: ["yogur_activia", "yogur_griego", "yogur_natural", "requeson",
               "queso_cottage", "flan_proteinas", "leche_desnatada", "leche",
               "leche_sin_lactosa", "skyr", "kefir"],
      polvo: ["evowhey", "evorecovery"],
      /* el `extra` no estructura una merienda, la remata: va de tercero y solo
         uno. Medio pan de chocolate negro o una cucharada de crema. */
      extra: ["chocolate_negro", "crema_cacahuete", "miel", "copos_avena",
              "cacao_puro", "chia", "canela"]
    },

    /* LOS PATRONES, los suyos. Dos son RECETAS y no mezclas de familias: un
       batido es proteína disuelta en leche, no «un lácteo y un polvo juntos», y
       el recuperador es el Evorecovery en agua. Por eso esos dos llevan `exige`:
       no basta con que las familias cuadren, tiene que estar la pieza que les da
       nombre. Sin esto el compositor ofrecía «Batido de proteínas: Evowhey + un
       yogur Activia», que no es un batido ni es nada. */
    PATRONES_MERIENDA: [
      { k: "batido",        n: "Batido de proteínas",          fam: ["lacteo", "polvo", "fruta"], exige: "batido" },
      { k: "recuperador",   n: "Recuperador",                  fam: ["polvo", "fruta"], exige: "recuperador" },
      { k: "polvo-fruta",   n: "Proteína y fruta",             fam: ["polvo", "fruta"] },
      { k: "fruta-seco",    n: "Fruta y fruto seco",           fam: ["fruta", "seco"] },
      { k: "desecado-seco", n: "Desecados y fruto seco",       fam: ["desecado", "seco"] },
      { k: "lacteo-seco",   n: "Yogur y fruto seco",           fam: ["lacteo", "seco"] },
      { k: "fruta-lacteo",  n: "Fruta y lácteo",               fam: ["fruta", "lacteo"] },
      { k: "fruta-desecado",n: "Fruta y desecados",            fam: ["fruta", "desecado"] },
      { k: "lacteo-fruta-seco", n: "Yogur con fruta y fruto seco", fam: ["lacteo", "fruta", "seco"] },
      { k: "fruta",         n: "Fruta",                        fam: ["fruta"] },
      { k: "seco",          n: "Frutos secos",                 fam: ["seco"] },
      { k: "desecado",      n: "Desecados",                    fam: ["desecado"] },
      { k: "lacteo",        n: "Lácteos",                      fam: ["lacteo"] }
    ],

    /* QUÉ PAPEL HACE UNA PIEZA. Se miran TODOS sus ingredientes, no sólo el
       primero: una receta es mezclable sólo si todo lo que lleva cae en alguna
       familia. Con eso, los «Bastones de calabacín con crema de requesón» y el
       «Pan sin sal con requesón» salen solos del juego de las mezclas —el
       calabacín y el pan no son familia de merienda— en vez de colarse como
       lácteos y acabar emparejados con un batido de proteínas.

       Devuelve: fams (las familias que aporta, sin contar los extras), otro (si
       lleva algo que no es de ninguna familia: entonces va sola), papel (batido o
       recuperador, cuando la receta ES eso) y extraSola (la pieza que es sólo un
       remate: chocolate, miel, crema de cacahuete). */
    papelDePieza: function (r) {
      var fams = this.FAMILIAS_MERIENDA, nombres = Object.keys(fams);
      var ing = r.ing || [], lista = [], otro = false, extras = 0;
      ing.forEach(function (l) {
        var f = null;
        for (var j = 0; j < nombres.length; j++) {
          if (fams[nombres[j]].indexOf(l.i) >= 0) { f = nombres[j]; break; }
        }
        if (!f) { otro = true; return; }
        if (f === "extra") { extras++; return; }
        if (lista.indexOf(f) < 0) lista.push(f);
      });
      var papel = "";
      if (lista.indexOf("polvo") >= 0 && lista.indexOf("lacteo") >= 0) papel = "batido";
      else if (ing.length === 1 && ing[0].i === "evorecovery") papel = "recuperador";
      return {
        fams: lista, otro: otro, papel: papel,
        compuesta: ing.length > 1,
        extraSola: ing.length === 1 && extras === 1 && !lista.length
      };
    },

    /* EL REPERTORIO para una toma: recetas pequeñas, suyas, no retiradas, que
       valgan para esa toma. El tope de tamaño evita que entre un plato de
       verdad: una merienda de 300 no se compone con una lasaña de 600. */
    piezasDeMerienda: function (toma, busco, pool) {
      var self = this;
      var tope = Math.max(360, (busco || 0) * 1.35);
      return (pool || this.estado.recetas)
        .filter(function (r) {
          if (r.oculta || self.esDeOtro(r)) return false;
          if ((r.tipo || []).indexOf(toma) < 0) return false;
          if (!(r.ing || []).length) return false;
          var k = self.nutrReceta(r).k;
          return k >= 20 && k <= tope;
        })
        .map(function (r) {
          var pap = self.papelDePieza(r);
          return { r: r, id: r.id, n: r.n, k: self.nutrReceta(r).k,
                   sal: self.salReceta(r), fams: pap.fams, otro: pap.otro,
                   papel: pap.papel, compuesta: pap.compuesta, extraSola: pap.extraSola };
        });
    },

    /* ¿ES UNA MEZCLA QUE TIENE SENTIDO? Una pieza sola siempre vale. Para dos o
       tres: nada que lleve ingredientes de fuera de las familias, las familias
       que hay tienen que caber en UN patrón —y si el patrón exige una pieza, que
       esté—, un remate como mucho, y ninguna pieza más de dos veces. Repetir
       vale para lo que es una sola cosa (50 g de almendra son dos raciones de
       25), no para una receta: dos manzanas asadas no son una merienda.
       Devuelve el patrón que la explica, o null. */
    patronDe: function (piezas) {
      if (!piezas.length || piezas.length > 3) return null;
      if (piezas.length === 1) return { k: "sola", n: piezas[0].n, sola: true };
      var cuenta = {}, fam = {}, extras = 0, papeles = {}, malo = false;
      piezas.forEach(function (p) {
        cuenta[p.id] = (cuenta[p.id] || 0) + 1;
        if (p.otro) malo = true;
        if (p.compuesta && cuenta[p.id] > 1) malo = true;
        if (cuenta[p.id] > 2) malo = true;
        if (p.extraSola) extras++;
        if (p.papel) papeles[p.papel] = true;
        p.fams.forEach(function (f) { fam[f] = true; });
      });
      if (malo || extras > 1) return null;
      var familias = Object.keys(fam);
      if (!familias.length) return null;           /* sólo remates no es una merienda */
      /* el patrón que la explica es el MÁS AJUSTADO de los que la admiten: entre
         «Fruta» y «Fruta y fruto seco», dos peras son «Fruta». */
      var mejor = null;
      this.PATRONES_MERIENDA.forEach(function (pat) {
        if (pat.exige && !papeles[pat.exige]) return;
        var cabe = familias.every(function (f) { return pat.fam.indexOf(f) >= 0; });
        if (!cabe) return;
        if (!mejor || pat.fam.length < mejor.fam.length) mejor = pat;
      });
      return mejor;
    },

    /* Cuántas veces sale cada plato en la semana de esa fecha. Lo usa el
       compositor para no ofrecerte el lunes lo mismo que ya comes el martes. */
    vecesEnLaSemana: function (fecha) {
      var cuenta = {}, lunes = Util.lunesDe(fecha), self = this;
      for (var i = 0; i < 7; i++) {
        var d = this.estado.plan[Util.sumarDias(lunes, i)];
        if (!d) continue;
        Util.TOMAS.forEach(function (t) {
          (d[t.k] || []).forEach(function (id) { cuenta[id] = (cuenta[id] || 0) + 1; });
        });
      }
      return cuenta;
    },

    /* CUÁNTO CABE TODAVÍA EN ESTA TOMA: la misma cuenta que hace «Completar»,
       sacada aparte para que el selector pueda ofrecer combinaciones del tamaño
       que de verdad toca y no del tamaño de un plato cualquiera. El suelo de 80
       es el mismo de allí: por debajo no hay nada que proponer. */
    huecoDeToma: function (fecha, toma, crudo) {
      var cuota = (this.cuotaTomas(fecha) || {})[toma] || 0;
      var ya = this.nutrToma(fecha, toma).k;
      var restante = this.objetivoDelDia(fecha) - this.nutrDia(fecha).k;
      var h = Math.round(Math.min(cuota - ya, restante));
      /* `crudo` devuelve lo que de verdad cabe, aunque sea cero o negativo: el
         selector lo necesita para no anunciar «combinaciones de 80 kcal» cuando
         lo que pasa es que esa toma ya está llena (2-oct-2026). */
      return crudo ? h : Math.max(80, h);
    },

    /* ---------- EL COMPOSITOR ----------
       Devuelve las mejores combinaciones de 1 a 3 piezas para la cuota `busco`.
       Se prueban todas (24 piezas son 24 + 300 + 2.600 combinaciones: nada) y se
       puntúan con los mismos criterios que el resto del completador —distancia a
       la cuota, sal del día, lo que falta de la despensa, repetir en la semana—
       más dos propios: cuantas menos piezas mejor, y pasarse de la cuota pesa
       más que quedarse corto, porque una merienda se queda corta y no pasa nada.
       `cuantas` es cuántas ideas distintas se devuelven, para poder ofrecerlas. */
    /* ALMUERZO DEL RÉGIMEN (15-dic-2026). Carlos: «por la mañana batido de
       proteína con leche con proteína de Mercadona, eso cada día que entrene. Si
       no entreno almuerzo una pieza de fruta». Entreno = bici o monte del día
       (real o previsto, que no haya caducado). La fruta rota por fecha. */
    almuerzoRegimen: function (fecha) {
      var c = (this.estado.config || {}).almuerzoRegimen;
      if (!c) return null;
      var entreno = false;
      try {
        entreno = this.entrenoDelDia(fecha).some(function (x) {
          return !x.caducada && !x.pisada && (x.fam === "bici" || x.fam === "sender");
        });
      } catch (e) {}
      if (entreno && this.receta(c.entreno)) return c.entreno;
      var fr = (c.fruta || []).filter(function (id) { return !!this.receta(id); }, this);
      if (!fr.length) return null;
      var s = Util.diasEntre("2026-01-01", fecha);
      return fr[((s % fr.length) + fr.length) % fr.length];
    },

    /* MERIENDA EN ESCALERA (15-dic-2026). Carlos: «que tengan un lote que sea de
       100 kcal saciante que se ofrezca primero; si hacen falta 200 se añade otro
       lote de 100 saciante; y si hacen falta 300 se sacan las 100 de un producto
       calórico que no tenga volumen» — «y lo mismo si hicieran falta 400».
       Los días cortos de proteína (lo planificado no llega a `umbralProteina`)
       los dos primeros salen de los proteicos (EvoWhey con agua, 2 flanes…).
       Se calcula con lo que ya hay en el día: por eso se pide por la tarde, con
       el entreno medido. Rota por fecha y no repite bloque en el mismo día. */
    escaleraMerienda: function (fecha) {
      var c = (this.estado.config || {}).meriendaEscalera;
      if (!c) return [];
      var self = this;
      var nu = this.nutrDia(fecha) || { k: 0, p: 0 };
      var falta = (this.objetivoDelDia(fecha) || 0) - (nu.k || 0);
      if (falta < (c.minimo || 60)) return [];
      /* Redondeo hacia abajo salvo que falten menos de 30 kcal para el siguiente
         bloque: mejor quedarse un poco corto que pasarse. */
      var n = Math.min(c.maxBloques || 6, Math.max(1, Math.floor((falta + 30) / 100)));
      var corto = (nu.p || 0) < (c.umbralProteina || 110);
      var primeros = (corto ? c.proteicos : c.saciantes) || [];
      var s = 0;
      for (var i = 0; i < fecha.length; i++) s = (s * 31 + fecha.charCodeAt(i)) % 100000;
      var usados = {}, out = [];
      function coge(lista, k) {
        for (var j = 0; j < lista.length; j++) {
          var id = lista[(k + j) % lista.length];
          if (!usados[id] && self.receta(id)) { usados[id] = true; return id; }
        }
        return null;
      }
      for (var b = 0; b < n; b++) {
        var id = coge(b < 2 ? primeros : (c.concentrados || []), s + b);
        if (id) out.push(id);
      }
      return out;
    },

    /* LAS PLANTILLAS DEL RÉGIMEN SE PONEN SOLAS (15-dic-2026). Carlos: «se
       empieza ya el 28 de diciembre, ¿se puede poner una plantilla completa en el
       planificador?». Cada arranque mira las próximas semanas desde el inicio:
       la que esté VACÍA del todo se rellena con A o B según toque (alternando
       desde el inicio). Una semana con algo puesto no se toca nunca, y cada
       semana se hace una sola vez (`regimenRelleno`). */
    rellenarRegimen: function () {
      var c = (this.estado.config || {}).regimen;
      if (!c || !c.plantillas || !c.plantillas.length) return 0;
      var hoy = Util.hoyISO();
      var desde = Util.lunesDe(hoy > c.inicio ? hoy : c.inicio);
      if (!this.estado.regimenRelleno) this.estado.regimenRelleno = {};
      var hecho = this.estado.regimenRelleno, plan = this.estado.plan || {}, n = 0;
      var vista = c.semanasVista || 4;
      for (var w = 0; w < vista + 1; w++) {
        var lunes = Util.sumarDias(desde, 7 * w);
        if (Util.diasEntre(hoy, lunes) > 7 * vista) break;
        if (hecho[lunes]) continue;
        var vacia = true;
        for (var i = 0; i < 7 && vacia; i++) {
          var dd = plan[Util.sumarDias(lunes, i)];
          if (dd && Util.TOMAS.some(function (t) { return (dd[t.k] || []).length; })) vacia = false;
        }
        if (!vacia) { hecho[lunes] = "ya tenía plan"; continue; }
        var sem = Math.round(Util.diasEntre(c.inicio, lunes) / 7);
        var pl = c.plantillas[((sem % c.plantillas.length) + c.plantillas.length) % c.plantillas.length];
        this.rellenarSemana(lunes, pl);
        hecho[lunes] = pl; n++;
      }
      if (n) escribirEstado(this.estado);
      return n;
    },

    componerMerienda: function (fecha, toma, busco, opc) {
      opc = opc || {};
      var self = this;
      var piezas = this.piezasDeMerienda(toma, busco, opc.pool);
      if (!piezas.length) return [];
      /* Si no se los dan, se los busca él: así el selector puede pedirle
         combinaciones con una sola línea y salen igual de bien que las de
         «Completar», mirando la despensa y lo que ya hay esta semana. */
      var libres = opc.libres || this.libresTodo();
      var yaSemana = opc.yaEnLaSemana || this.vecesEnLaSemana(fecha);
      var salYa = opc.salYa != null ? opc.salYa : this.salDia(fecha);
      var excluir = opc.excluir || [];
      var cuantas = opc.cuantas || 1;
      var ideas = [];

      /* LA DESPENSA, UNA VEZ POR PIEZA Y NO UNA VEZ POR COMBINACIÓN. Con 59
         piezas se prueban unas 36.000 combinaciones, y preguntar ahí dentro qué
         falta de cada receta son 50.000 vueltas a `faltaParaHacer`: 295 ms en el
         ordenador, que en su móvil es la ventana congelándose al abrirla. La
         despensa no cambia durante la cuenta, así que se pregunta antes. */
      piezas.forEach(function (p) { p.pena = self.penalizaDespensa(p.r, libres); });

      function anota(lista) {
        var pat = self.patronDe(lista);
        if (!pat) return;
        var k = 0, sal = 0, nota = 0, vistos = {}, despensa = 0, distintas = 0, repes = 0;
        lista.forEach(function (p) {
          k += p.k; sal += p.sal;
          if (!vistos[p.id]) {
            vistos[p.id] = true; distintas++;
            nota += (yaSemana[p.id] || 0) * 120;
            despensa += p.pena;
          } else repes++;
        });
        /* LA DESPENSA SE PROMEDIA, NO SE SUMA, y esto no es un detalle: sumándola,
           dos piezas distintas pagaban DOS veces el viaje a la tienda y una pieza
           repetida sólo una, así que el compositor acababa ofreciendo 60 g de
           cacahuete en vez de fruta con fruto seco. La merienda entera es UN
           plato a estos efectos, y tiene que puntuar en la misma escala que el
           plato único con el que compite. */
        if (distintas) nota += despensa / distintas;
        /* repetir la misma pieza vale para el gramaje, pero su merienda ideal son
           «lotes de DOS PRODUCTOS»: que cueste algo, poco. */
        nota += repes * 45;
        var dif = k - busco;
        nota += dif > 0 ? dif * 1.6 : -dif;            /* pasarse cuesta más */
        nota += self.penalizaSal(fecha, salYa, sal);
        /* NO SE PENALIZA LA PAREJA. Carlos: «lo ideal es proponer merienda de las
           calorías previstas con LOTES DE DOS PRODUCTOS». Una y dos cuestan lo
           mismo; la tercera pieza sí paga, que es el remate y no la estructura. */
        if (lista.length > 2) nota += (lista.length - 2) * 60;
        ideas.push({
          ids: lista.map(function (p) { return p.id; }),
          nombres: lista.map(function (p) { return p.n; }),
          k: Math.round(k), sal: sal, patron: pat.k,
          patronN: pat.sola ? "Una sola cosa" : pat.n,
          piezas: lista.length, nota: nota
        });
      }

      var utiles = piezas.filter(function (p) { return excluir.indexOf(p.id) < 0; });
      var i, j, l;
      for (i = 0; i < utiles.length; i++) {
        anota([utiles[i]]);
        for (j = i; j < utiles.length; j++) {
          anota([utiles[i], utiles[j]]);
          for (l = j; l < utiles.length; l++) anota([utiles[i], utiles[j], utiles[l]]);
        }
      }
      ideas.sort(function (a, b) { return a.nota - b.nota; });

      /* PARA OFRECER: la mejor de CADA patrón, en el orden en que Carlos los
         dijo. No es lo mismo que las cinco mejores: las cinco mejores pueden ser
         cinco maneras de comer frutos secos. Él quiere ver el batido, el
         recuperador, la fruta con fruto seco, los desecados y el yogur, y
         elegir. */
      if (opc.porPatron) {
        /* UNA IDEA FUERA DE SITIO ES PEOR QUE NINGUNA (2-oct-2026). Carlos:
           «mira, en combinaciones de 80 kcal salen desde 185 hasta 300». Y era
           verdad: esta lista daba la mejor idea DE CADA PATRÓN pasara lo que
           pasara, así que con una cuota pequeña devolvía el batido de 299 kcal
           porque es el batido más pequeño que existe. Ofrecer no es rellenar:
           si un patrón no tiene nada del tamaño que toca, ese patrón no sale.

           La banda es ±25 %, con 40 kcal de holgura mínima para que las cuotas
           pequeñas no se queden sin nada por un puñado de calorías. */
        var holgura = Math.max(40, busco * 0.25);
        ideas = ideas.filter(function (x) {
          return x.k >= busco - holgura && x.k <= busco + holgura;
        });
        var porK = {};
        ideas.forEach(function (x) { if (!porK[x.patron]) porK[x.patron] = x; });
        var fila = [];
        this.PATRONES_MERIENDA.forEach(function (pat) {
          if (porK[pat.k]) { fila.push(porK[pat.k]); delete porK[pat.k]; }
        });
        if (porK.sola) { fila.push(porK.sola); delete porK.sola; }
        Object.keys(porK).forEach(function (k) { fila.push(porK[k]); });
        return cuantas > 1 ? fila.slice(0, cuantas) : fila;
      }

      /* ideas DISTINTAS: no sirve devolver cinco variantes del mismo patrón con
         la misma base. Una por patrón, y luego las que sobren. */
      var elegidas = [], patronesVistos = {};
      ideas.forEach(function (x) {
        if (elegidas.length >= cuantas) return;
        if (patronesVistos[x.patron]) return;
        patronesVistos[x.patron] = true; elegidas.push(x);
      });
      ideas.forEach(function (x) {
        if (elegidas.length >= cuantas) return;
        if (elegidas.indexOf(x) < 0) elegidas.push(x);
      });
      return elegidas;
    },

    completarDia: function (fecha, plantillaId) {
      if (this.esPasado(fecha)) return { motivo: "pasado" };
      var self = this;
      var d = this.asegurarDia(fecha);
      var ficha = this.fichaTipoDia(fecha);
      var objetivo = this.objetivoDelDia(fecha);
      if (!objetivo) return { motivo: "sin-objetivo" };

      /* «Completar» rellena huecos: puede devolver los fijos a una toma que
         vaciaste entera, pero NO resucita un plato que has quitado a propósito
         hoy. Ésa es la diferencia con la plantilla. */
      this.olvidarVaciadas(fecha);
      var puestos = this.ponerFijos(fecha);

      /* lo que ya hay esta semana, para no repetir */
      var yaEnLaSemana = {};
      var lunes = Util.lunesDe(fecha);
      for (var i = 0; i < 7; i++) {
        var f = Util.sumarDias(lunes, i);
        var dd = this.estado.plan[f];
        if (!dd) continue;
        Util.TOMAS.forEach(function (t) {
          (dd[t.k] || []).forEach(function (id) { yaEnLaSemana[id] = (yaEnLaSemana[id] || 0) + 1; });
        });
      }

      var reparto = this.estado.config.repartoTomas || {};
      var pool = ficha.mochila.length ? this.llevables() : null;

      /* LA DESPENSA, VIVA DURANTE TODO EL RELLENO (1-oct-2026). No basta con
         mirarla una vez al empezar: si el lunes se lleva el salmón, el martes ya
         no lo tiene. Como `comprometidoTodo` se calcula sobre el plan y aquí
         estamos escribiendo EN el plan, basta con tirar la caché después de cada
         plato puesto y volver a preguntar. Sin esto, el completador plantaría el
         mismo salmón tres días seguidos creyendo que le queda. */
      var libres = this.libresTodo();
      var refrescarDespensa = function () { self._compCache = null; libres = self.libresTodo(); };

      /* Se recorren las tomas de mayor a menor peso: los platos grandes primero,
         porque son los que deciden si el día cuadra. */
      var cuotas = this.cuotaTomas(fecha);
      var orden = Util.TOMAS.slice().sort(function (a, b) {
        return (cuotas[b.k] || 0) - (cuotas[a.k] || 0);
      });
      /* Con la escalera, la merienda va la ÚLTIMA: sus bloques salen de lo que
         falta cuando todo lo demás ya está puesto (15-dic-2026). */
      if (this.estado.config.meriendaEscalera) {
        orden = orden.filter(function (t) { return t.k !== "merienda"; })
                     .concat(orden.filter(function (t) { return t.k === "merienda"; }));
      }

      /* Los fijos NO cuentan como «la toma ya está puesta»: una comida con el yogur y
         el pan sigue sin tener plato. Antes se daba por llena y el día se quedaba mil
         calorías corto. */
      var esFijo = {};
      (this.estado.config.fijos || []).forEach(function (f) { esFijo[f.r] = true; });

      orden.forEach(function (t) {
        if (self.esFuera(fecha, t.k)) return;
        if (!self.tomaActiva(fecha, t.k)) return;
        var puestosYa = (d[t.k] || []);
        var propios = puestosYa.filter(function (id) { return !esFijo[id]; });
        /* Almuerzo del régimen: si lo que hay es el batido o una fruta de la
           rotación y el entreno del día ha cambiado, se cambia (sin tocar lo
           ya marcado como comido). */
        var cAl = self.estado.config.almuerzoRegimen;
        if (t.k === "almuerzo" && cAl && !(pool && ficha.mochila.indexOf("almuerzo") >= 0)) {
          var quiero = self.almuerzoRegimen(fecha);
          var delReg = [cAl.entreno].concat(cAl.fruta || []);
          var comAl = ((self.estado.comido || {})[fecha] || {}).almuerzo || [];
          if (quiero && propios.length === 1 && delReg.indexOf(propios[0]) >= 0 &&
              propios[0] !== quiero && comAl.indexOf(propios[0]) < 0) {
            d[t.k] = puestosYa.map(function (id) { return id === propios[0] ? quiero : id; });
            puestos++; return;
          }
          if (!propios.length && quiero) { d[t.k] = [quiero].concat(puestosYa); puestos++; return; }
        }
        if (propios.length) return;                        // ya hay plato: no se toca
        if (t.k === "merienda" && self.estado.config.meriendaEscalera &&
            !(pool && ficha.mochila.indexOf("merienda") >= 0)) {
          var esc = self.escaleraMerienda(fecha);
          if (esc.length) { d[t.k] = esc.concat(puestosYa); puestos++; }
          return;
        }

        /* lo que los fijos ya ocupan de la cuota de esta toma */
        var yaEnLaToma = 0;
        puestosYa.forEach(function (id) { yaEnLaToma += self.nutrEn(fecha, id).k; });

        var restante = objetivo - self.nutrDia(fecha).k;
        /* LA CUOTA SALE DE `cuotaTomas` (1-oct-2026), no de un porcentaje fijo.
           Así «Completar» busca el plato del tamaño que de verdad le toca a esa
           toma ese día: un almuerzo de bici son 140 kcal, no el 10 % de todo. */
        var cuota = (cuotas[t.k] || 0) - yaEnLaToma;
        /* si ya se ha pasado del objetivo, esta toma se queda pequeña a propósito */
        var busco = Math.max(80, Math.min(cuota, restante));

        var candidatas = (pool && ficha.mochila.indexOf(t.k) >= 0 ? pool : self.estado.recetas)
          .filter(function (r) { return !r.oculta && !self.esDeOtro(r) && (r.tipo || []).indexOf(t.k) >= 0; });
        /* «NO ME VALE» NO SE PROPONE (10-oct-2026). Hasta hoy el completador sólo
           miraba las estrellas: un plato marcado «no me vale» en el recetario podía
           volver solo. Ahora se quita siempre, quede lo que quede: es un no suyo,
           no una preferencia. */
        candidatas = candidatas.filter(function (r) { return self.vistaReceta(r.id) !== "no"; });
        /* Lo que puntuó con 1 o 2 estrellas no se le vuelve a proponer (v370),
           salvo que no quede otra cosa. */
        var sinMalas = candidatas.filter(function (r) { var e = self.estrellasPlato(r.id); return !e || e >= 3; });
        if (sinMalas.length) candidatas = sinMalas;
        if (!candidatas.length && pool && ficha.mochila.indexOf(t.k) >= 0)
          candidatas = pool.filter(function (r) { return self.vistaReceta(r.id) !== "no"; });
        if (!candidatas.length) return;

        var salYa = self.salDia(fecha);

        /* LA MERIENDA Y EL ALMUERZO SE COMPONEN, NO SE ELIGEN (1-oct-2026).
           Carlos: «Las meriendas no tienen recetas como así». Aquí se deja de
           buscar EL plato que más se acerque a la cuota y se compone la toma con
           una o dos piezas que la cuadren. Si el compositor no encuentra nada
           —no hay piezas para esa toma, o la sal del día lo veta todo— se sigue
           por el camino de siempre, que es elegir una receta. */
        if (t.k === "merienda" || t.k === "almuerzo") {
          var idea = self.componerMerienda(fecha, t.k, busco, {
            libres: libres, yaEnLaSemana: yaEnLaSemana, salYa: salYa,
            pool: (pool && ficha.mochila.indexOf(t.k) >= 0) ? pool : null
          })[0];
          if (idea) {
            d[t.k] = idea.ids.concat(puestosYa);
            idea.ids.forEach(function (id) { yaEnLaSemana[id] = (yaEnLaSemana[id] || 0) + 1; });
            refrescarDespensa();
            puestos++;
            return;
          }
        }

        var mejor = null, mejorNota = Infinity;
        candidatas.forEach(function (r) {
          var k = self.nutrReceta(r).k;
          var sal = self.salReceta(r);
          /* EL EMPUJÓN DE LAS ESTRELLAS, con cuidado: la nota se mide en kcal de
             distancia a lo que toca, así que una de 5 «se acerca» 60 kcal y una de
             4, 30. Gana si está cerca; no pasa por encima del tamaño, la sal ni
             la repetición en la semana (300 por vez). */
          var est = self.estrellasPlato(r.id);
          var nota = Math.abs(k - busco) + (yaEnLaSemana[r.id] || 0) * 300 +
                     self.penalizaSal(fecha, salYa, sal) +
                     self.penalizaDespensa(r, libres) -
                     (est === 5 ? 60 : est === 4 ? 30 : 0);
          if (nota < mejorNota) { mejorNota = nota; mejor = r; }
        });
        if (!mejor) return;
        /* el plato va DELANTE de los fijos, que son el acompañamiento */
        d[t.k] = [mejor.id].concat(puestosYa);
        yaEnLaSemana[mejor.id] = (yaEnLaSemana[mejor.id] || 0) + 1;
        refrescarDespensa();
        puestos++;
      });

      /* SEGUNDA VUELTA: la guarnición.
         Una guarnición no es un plato suelto, es lo que acompaña al principal. Por eso
         `tipo:["guarnicion"]` no coincide con ninguna de las cinco tomas y, hasta la
         v25, el completador NO PODÍA ELEGIR NINGUNA: había ocho guarniciones en el
         recetario que el botón no usaba jamás. Se añaden aquí, a la comida y a la cena,
         cuando el día se queda corto — que es justo lo que hace una guarnición. */
      var falta = objetivo - this.nutrDia(fecha).k;
      if (falta > 120) {
        ["comida", "cena"].forEach(function (toma) {
          if (self.esFuera(fecha, toma)) return;
          if (ficha.mochila.indexOf(toma) >= 0) return;     // en la mochila no hay guarnición
          if (!(d[toma] || []).length) return;              // sin plato no hay a qué acompañar
          falta = objetivo - self.nutrDia(fecha).k;
          if (falta < 100) return;
          var guar = self.estado.recetas.filter(function (r) {
            var e = self.estrellas(r.id);
            return !r.oculta && !self.esDeOtro(r) && (r.tipo || []).indexOf("guarnicion") >= 0 &&
                   (d[toma] || []).indexOf(r.id) < 0 && (!e || e >= 3) &&
                   self.vistaReceta(r.id) !== "no";          // ni la guarnición «no me vale» (10-oct-2026)
          });
          if (!guar.length) return;
          var salHoy2 = self.salDia(fecha);
          var eleg = null, mejor = Infinity;
          guar.forEach(function (r) {
            var nota = Math.abs(self.nutrReceta(r).k - falta) + (yaEnLaSemana[r.id] || 0) * 300 +
                       self.penalizaSal(fecha, salHoy2, self.salReceta(r)) +
                       self.penalizaDespensa(r, libres);
            if (nota < mejor) { mejor = nota; eleg = r; }
          });
          if (!eleg) return;
          d[toma].push(eleg.id);
          yaEnLaSemana[eleg.id] = (yaEnLaSemana[eleg.id] || 0) + 1;
          refrescarDespensa();
          puestos++;
        });
      }

      /* Las guarniciones se han ido añadiendo al final de la lista, así que el
         orden se rehace: plato y guarnición arriba, yogur, panes y bebida abajo. */
      Util.TOMAS.forEach(function (t) { self.ordenarToma(fecha, t.k); });

      /* Y si todavía falta, se refuerzan el almuerzo y la merienda con un segundo
         bocado, que es donde cabe sin desmontar el día. */
      falta = objetivo - this.nutrDia(fecha).k;
      if (falta > 250) {
        ["merienda", "almuerzo"].forEach(function (toma) {
          if (self.esFuera(fecha, toma)) return;
          if (!self.tomaActiva(fecha, toma)) return;
          falta = objetivo - self.nutrDia(fecha).k;
          if (falta < 180) return;
          var base = (pool && ficha.mochila.indexOf(toma) >= 0) ? pool : self.estado.recetas;
          var aptas = base.filter(function (r) {
            return !r.oculta && !self.esDeOtro(r) && (r.tipo || []).indexOf(toma) >= 0 && (d[toma] || []).indexOf(r.id) < 0;
          });
          if (!aptas.length) return;
          var salHoy = self.salDia(fecha);
          var elegida = null, nota = Infinity;
          aptas.forEach(function (r) {
            var n = Math.abs(self.nutrReceta(r).k - falta) + (yaEnLaSemana[r.id] || 0) * 300 +
                    self.penalizaSal(fecha, salHoy, self.salReceta(r)) +
                    self.penalizaDespensa(r, libres);
            if (n < nota) { nota = n; elegida = r; }
          });
          if (!elegida) return;
          d[toma].push(elegida.id);
          yaEnLaSemana[elegida.id] = (yaEnLaSemana[elegida.id] || 0) + 1;
          refrescarDespensa();
          puestos++;
        });
      }

      var kcal = Math.round(this.nutrDia(fecha).k);
      if (puestos) this.guardar("completar");
      return { puestos: puestos, kcal: kcal, objetivo: objetivo, desvio: kcal - objetivo };
    },

    completarSemana: function (lunesISO, plantillaId) {
      var total = 0, dias = 0, self = this;
      for (var i = 0; i < 7; i++) {
        var f = Util.sumarDias(lunesISO, i);
        var r = this.completarDia(f, plantillaId);
        if (r && r.puestos) { total += r.puestos; dias++; }
      }
      return { puestos: total, dias: dias };
    },

    /* Planifica la salida de un día de ruta: deporte y horas. Marca el día como de
       ruta y registra la actividad, que es lo que sube el objetivo de calorías del
       día por la vía normal (`objetivoDelDia`). Sustituye la anterior si la había,
       para que cambiar las horas no acumule dos salidas. */
    planearRuta: function (fecha, idDeporte, horas) {
      var act = this.actividad(idDeporte);
      if (!act || !(horas > 0)) return null;
      var d = this.asegurarDia(fecha);
      d.tipo = "ruta";
      d.ruta = { a: idDeporte, h: horas };

      var lista = this.estado.actividad[fecha] || (this.estado.actividad[fecha] = []);
      for (var i = lista.length - 1; i >= 0; i--) {
        if (lista[i].ref === "ruta") lista.splice(i, 1);
      }
      var min = Math.round(horas * 60);
      lista.push({ a: idDeporte, min: min, ref: "ruta" });
      this.guardar("ruta");
      return { min: min, kcal: Math.round(this.kcalDeEntrada({ a: idDeporte, min: min })) };
    },

    /* QUITAR LA SALIDA. No existía (25-sep-2026). El desplegable tenía un
       «— elige —» que no hacía nada: `if (!idDep) return`. Así que una salida
       planificada por error no se podía deshacer de ninguna manera, y Carlos se
       encontró con que «la borro… y vuelve a salir la ruta». No volvía: es que
       nunca se había ido.
       Borra la salida y la actividad que puso el planificador. Lo que venga de
       Garmin o lo apuntado a mano lleva otra marca y no se toca. */
    quitarRuta: function (fecha) {
      var d = this.estado.plan[fecha];
      if (!d || !d.ruta) return null;
      var era = d.ruta;
      delete d.ruta;
      var lista = (this.estado.actividad || {})[fecha];
      if (lista) {
        for (var i = lista.length - 1; i >= 0; i--) if (lista[i].ref === "ruta") lista.splice(i, 1);
        if (!lista.length) delete this.estado.actividad[fecha];
      }
      this.guardar("ruta");
      return era;
    },

    /* Lo que hay planificado de salida ese día, o null. */
    fichaRuta: function (fecha) {
      var d = this.estado.plan[fecha];
      if (!d || !d.ruta) return null;
      var act = this.actividad(d.ruta.a);
      if (!act) return null;
      var min = Math.round(d.ruta.h * 60);
      return { a: d.ruta.a, n: act.n, h: d.ruta.h, min: min,
               kcal: Math.round(this.kcalDeEntrada({ a: d.ruta.a, min: min })) };
    },

    /* Rellena la semana entera respetando el tipo de cada día: comida Y entreno. */
    rellenarSemana: function (lunesISO, plantillaId) {
      /* EL DEPORTE NO SE PONE SOLO (23-sep-2026). Carlos: «los añadidos de deporte
         han de ser voluntarios por mí, salvo los del plan, que se ponen de forma
         automática». Rellenar la semana aplicaba además el «entreno estándar» de
         Ajustes a los SIETE días y lo guardaba como si lo hubiera apuntado él
         —bici indoor y musculación, con su ✕ y sus minutos editables—, y eso le
         subía las calorías del día sin haber hecho nada.
         Lo del plan no se toca: ésa sí es automática, y además ni se guarda, se
         calcula, y se retira sola cuando llega el dato del reloj o el día pasa.
         El botón «Estándar» de cada día sigue estando para cuando lo quiera. */
      var total = 0;
      for (var i = 0; i < 7; i++) {
        total += this.rellenarDia(Util.sumarDias(lunesISO, i), plantillaId);
      }
      if (total) this.guardar("rellenar");
      return { tomas: total, dias: 0 };
    },

    /* ==================== LAS PLANTILLAS, SUYAS (10-oct-2026) ====================
       Carlos: «no se podría poner 4 y las relleno yo desde una semana futura que
       relleno y guardo como plantilla y luego borro. Luego me permitirá elegir
       entre las plantillas disponibles?» y «poder cambiar el nombre sería útil».
       Hasta hoy «Copiar plantilla» usaba siempre la Semana A, y las guardadas no
       se podían usar ni tocar. Ahora: tantas como quiera, se eligen, se
       sustituyen, se renombran y se borran. Cada una lleva su hora (`t`) y lo
       borrado deja la suya en `plantillasBorradas`, para que la sincronización
       no la resucite desde el otro aparato. */
    diasDeSemana: function (lunesISO) {
      /* los fijos (pan, yogur, bebida de mesa) no se guardan: al copiar los pone
         la app sola, y guardados salían repetidos */
      var fijos = {};
      ((this.estado.config && this.estado.config.fijos) || []).forEach(function (f) { if (f && f.r) fijos[f.r] = 1; });
      var dias = [];
      for (var i = 0; i < 7; i++) {
        var d = this.estado.plan[Util.sumarDias(lunesISO, i)] || {};
        var x = { d: Util.DIAS[i] };
        Util.TOMAS.forEach(function (t) { x[t.k] = (d[t.k] || []).filter(function (id) { return !fijos[id]; }); });
        dias.push(x);
      }
      return dias;
    },
    guardarPlantilla: function (lunesISO, nombre, idExistente) {
      var ahora = new Date().toISOString(), dias = this.diasDeSemana(lunesISO), p = null;
      if (idExistente) this.estado.plantillas.forEach(function (x) { if (x.id === idExistente) p = x; });
      if (p) { p.dias = dias; if (nombre) p.nombre = nombre; p.editado = true; p.t = ahora; }
      else {
        p = { id: "p" + Date.now().toString(36), nombre: nombre || "Mi semana", dias: dias, editado: true, t: ahora };
        this.estado.plantillas.push(p);
      }
      this.guardar("plantilla");
      return p;
    },
    renombrarPlantilla: function (id, nombre) {
      var ok = false;
      this.estado.plantillas.forEach(function (x) {
        if (x.id === id && nombre) { x.nombre = nombre; x.editado = true; x.t = new Date().toISOString(); ok = true; }
      });
      if (ok) this.guardar("plantilla");
      return ok;
    },
    borrarPlantilla: function (id) {
      var n = this.estado.plantillas.length;
      this.estado.plantillas = this.estado.plantillas.filter(function (x) { return x.id !== id; });
      if (this.estado.plantillas.length === n) return false;
      if (!this.estado.plantillasBorradas) this.estado.plantillasBorradas = {};
      this.estado.plantillasBorradas[id] = new Date().toISOString();
      this.guardar("plantilla");
      return true;
    },
    /* cuántos platos tiene una plantilla, para la lista */
    platosDePlantilla: function (p) {
      var n = 0;
      (p.dias || []).forEach(function (d) { Util.TOMAS.forEach(function (t) { n += (d[t.k] || []).length; }); });
      return n;
    },

    aplicarPlantilla: function (plantillaId, lunesISO) {
      var p = null;
      this.estado.plantillas.forEach(function (x) { if (x.id === plantillaId) p = x; });
      if (!p) return false;
      var self = this, saltadas = [];
      p.dias.forEach(function (d, idx) {
        var fecha = Util.sumarDias(lunesISO, idx);
        if (self.esPasado(fecha)) return;              // el pasado no se replanifica
        /* El tipo de día lo puso él y manda sobre la plantilla: no se pisa, y
           las tomas que ese tipo no planifica se quedan vacías (así no acaban
           en la lista de la compra comidas que va a hacer fuera). */
        var tipo = self.tipoDia(fecha);
        var ficha = self.TIPOS_DIA[tipo];
        var viejo = self.estado.plan[fecha] || {};
        var nuevo = { tipo: tipo };
        /* Lo que decidió él sobre ese día no lo pisa una plantilla: la salida
           planificada, quién come y qué tomas son fuera de casa. */
        if (viejo.ruta) nuevo.ruta = viejo.ruta;
        if (viejo.fuera) nuevo.fuera = viejo.fuera.slice();
        if (viejo.comensales) nuevo.comensales = JSON.parse(JSON.stringify(viejo.comensales));
        Util.TOMAS.forEach(function (t) {
          /* Se dejan vacías las que rellenarDia trata aparte: las de mochila, las
             que se comen fuera y el desayuno de un día de ruta (que va a por el
             más fuerte del recetario en vez del de la plantilla). */
          var salta = self.esFuera(fecha, t.k) || ficha.mochila.indexOf(t.k) >= 0 ||
                      (ficha.ruta && t.k === "desayuno");
          /* M8 · 10-oct-2026: una receta retirada, oculta o borrada no se
             planifica ni acaba en la compra. Se apunta para decírselo. */
          nuevo[t.k] = salta ? [] : (d[t.k] || []).filter(function (rid) {
            var r = self.receta(rid);
            if (r && !r.borrada && !r.oculta && r.grupo !== "retirado") return true;
            saltadas.push({ f: fecha, toma: t.k, id: rid, n: r ? r.n : rid });
            return false;
          });
        });
        self.estado.plan[fecha] = nuevo;
        /* las tomas de mochila y el desayuno fuerte de ruta los pone rellenarDia */
        if (ficha.mochila.length || ficha.ruta) self.rellenarDia(fecha, plantillaId);
      });
      this.guardar("plantilla");
      return { saltadas: saltadas };
    },

    /* Vaciar la semana borra TODO LO PLANIFICADO: el menú, el tipo de cada día, la
       salida de los días de ruta, quién come, lo que se comía fuera y el entreno
       previsto. Antes solo borraba el menú y el entreno se quedaba ahí contando
       calorías en una semana por lo demás vacía.
       Lo que NO se toca es lo MEDIDO: las actividades que vienen del reloj son el
       registro de lo que hiciste de verdad, no un plan, y borrar eso sería perder
       datos. Tampoco se toca el peso. */
    vaciarSemana: function (lunesISO) {
      var borrados = { dias: 0, entrenos: 0, medidas: 0, pasados: 0 };
      var ahoraVS = new Date().toISOString();
      for (var i = 0; i < 7; i++) {
        var f = Util.sumarDias(lunesISO, i);
        /* Los días ya vividos no se vacían: ahí está lo que comiste y lo que hiciste,
           y eso es un registro, no un plan. Vaciar la semana en miércoles borra de
           miércoles en adelante. */
        if (this.esPasado(f)) { borrados.pasados++; continue; }
        if (this.estado.plan[f]) { delete this.estado.plan[f]; borrados.dias++; }
        delete this.estado.comido[f];              // sin plan no hay nada que marcar
        /* SELLO DEL BORRADO (30-oct-2026). Sin esto, el día vaciado no llevaba
           fecha de cuándo se tocó, así que `fusionarConRemoto` (github.js) no
           sabía que este aparato acababa de borrarlo a propósito: en cuanto
           sincronizaba, el menú viejo volvía solo. Carlos lo vio con «Tostas de
           aguacate» y «Bacalao al natural» resucitando después de vaciar sin
           tocar nada más. Con el sello puesto, la fusión ya sabe que es un
           borrado deliberado y no lo deshace. */
        if (!this.estado.selloDia) this.estado.selloDia = {};
        this.estado.selloDia[f] = ahoraVS;

        var lista = this.estado.actividad[f];
        if (lista) {
          var medidas = lista.filter(function (x) { return x.fuente === "garmin"; });
          borrados.entrenos += lista.length - medidas.length;
          borrados.medidas += medidas.length;
          if (medidas.length) this.estado.actividad[f] = medidas;
          else delete this.estado.actividad[f];
        }
      }
      this.guardar("vaciar");
      return borrados;
    },

    /* ---------- lista de la compra ---------- */
    /* Devuelve { secciones:[{nombre, lineas:[...]}], basicos:[...] } */
    /* Los rangos que puede cubrir la compra. La lista NO es «la semana que estás
       mirando»: eso era lo que había y no lo adivinaba nadie. Es un rango propio,
       elegido a mano, y que NUNCA incluye días pasados: no se compra la comida del
       lunes un jueves. */
    RANGOS_COMPRA: {
      resto:    { n: "Lo que queda de esta semana",     desde: "hoy",   hasta: "finSemana" },
      siguiente:{ n: "La semana que viene",             desde: "lunes+7", hasta: "domingo+7" },
      hasta14:  { n: "De hoy a fin de la semana que viene", desde: "hoy", hasta: "domingo+7" },
      /* DE HOY A TODO LO PLANIFICADO (30-oct-2026). Carlos: «si planifico comida
         para más de una semana, por ejemplo incluido el 9 de noviembre, ¿la lista
         de la compra sale bien?… debería ser de hoy hasta todo lo planificado,
         para asegurar que entra». No salía: la opción más larga acababa el
         domingo de la semana que viene. Ésta acaba en el último día que tenga
         algún plato puesto, y nunca antes que la de «fin de la semana que
         viene», para que no se quede corta en una semana a medio planificar. */
      todo:     { n: "De hoy a todo lo planificado", desde: "hoy", hasta: "ultimo" },
      /* ENTRE DOS FECHAS (15-dic-2026). Carlos: «compra lo necesario desde
         (fecha) a (fecha), contando el stock y lo planificado hasta la segunda
         fecha… que no pida cosas durante todo el tiempo que tenemos
         planificado». Con el régimen hay cuatro semanas puestas y «todo lo
         planificado» las pedía de golpe. Las fechas viven en
         `config.compraFechas`; lo de casa lo gastan primero los días anteriores
         al «desde» (ver `comprometidoTodo` en `generarCompra`). */
      fechas:   { n: "Entre dos fechas", desde: "elegido", hasta: "elegido" }
    },

    fechasCompra: function () {
      var hoy = Util.hoyISO();
      var cf = (this.estado.config || {}).compraFechas || {};
      var desde = cf.desde && cf.desde >= hoy ? cf.desde : hoy;
      var hasta = cf.hasta && cf.hasta >= desde ? cf.hasta : Util.sumarDias(desde, 7);
      return { desde: desde, hasta: hasta };
    },
    ponerFechasCompra: function (desde, hasta) {
      if (!this.estado.config) this.estado.config = {};
      var cf = this.estado.config.compraFechas || {};
      if (desde) cf.desde = desde;
      if (hasta) cf.hasta = hasta;
      if (cf.desde && cf.hasta && cf.hasta < cf.desde) cf.hasta = cf.desde;
      this.estado.config.compraFechas = cf;
      this.guardar("compraFechas");
    },

    /* El último día, de hoy en adelante, con algún plato PUESTO POR ÉL.
       Los fijos (cafés, yogur, pan, agua) no cuentan: Carlos, 30-oct-2026, «si
       añado un plato el lunes me rellena todos los desayunos y demás y va a
       pedir una cantidad ingente de leche y pan». Al poner un plato se
       rellenan los fijos de los 7 días de esa semana; si contaran, un solo
       plato el lunes estiraría la compra hasta el domingo con desayunos y pan
       de días que todavía no ha planificado. */
    ultimoPlanificado: function () {
      var hoy = Util.hoyISO(), ult = null, plan = this.estado.plan || {};
      var esFijo = {};
      (this.estado.config.fijos || []).forEach(function (f) { esFijo[f.r] = true; });
      Object.keys(plan).forEach(function (f) {
        if (f < hoy || (ult && f <= ult)) return;
        var d = plan[f];
        if (!d) return;
        var hay = Util.TOMAS.some(function (t) {
          return (d[t.k] || []).some(function (id) { return !esFijo[id]; });
        });
        if (hay) ult = f;
      });
      return ult;
    },

    /* Devuelve {desde, hasta, dias, n} del rango elegido, ya recortado al futuro. */
    rangoCompra: function (clave) {
      var hoy = Util.hoyISO();
      var lunes = Util.lunesDe(hoy);
      if (clave === "fechas") {
        var fc = this.fechasCompra();
        return { desde: fc.desde, hasta: fc.hasta, dias: Util.diasEntre(fc.desde, fc.hasta) + 1,
                 n: this.RANGOS_COMPRA.fechas.n };
      }
      var r = this.RANGOS_COMPRA[clave] || this.RANGOS_COMPRA.resto;
      var desde = r.desde === "hoy" ? hoy : Util.sumarDias(lunes, 7);
      var hasta = r.hasta === "finSemana" ? Util.sumarDias(lunes, 6) : Util.sumarDias(lunes, 13);
      if (r.hasta === "ultimo") {
        var ult = this.ultimoPlanificado();
        if (ult && ult > hasta) hasta = ult;
      }
      if (desde > hasta) desde = hasta;                    // domingo por la tarde
      return { desde: desde, hasta: hasta, dias: Util.diasEntre(desde, hasta) + 1, n: r.n };
    },

    /* `opciones.saltarComido`: no compra lo que ya está marcado como comido. Sirve
       para el día en curso, donde media jornada ya está hecha. */
    /* ---------- los PLATOS del rango, con su estado ----------
       La pestaña Compra enseña INGREDIENTES, que es lo que se mete en el carro. Pero
       lo que uno decide al volver del súper no es «tengo 180 g de lomo», es «la comida
       del viernes ya la tengo». Esto devuelve esa lista para que se pueda marcar por
       plato desde la propia pestaña de la compra, sin ir plato a plato por el menú.
       Mismos filtros que `generarCompra`: ni días pasados, ni tomas fuera de casa. */
    platosCompra: function (desdeISO, dias) {
      var self = this, out = [];
      for (var i = 0; i < (dias || 7); i++) {
        var fecha = Util.sumarDias(desdeISO, i);
        var dia = this.estado.plan[fecha];
        if (!dia) continue;
        if (this.esPasado(fecha)) continue;
        Util.TOMAS.forEach(function (t) {
          if (self.esFuera(fecha, t.k)) return;
          /* 30-oct-2026: ya no se salta por toma apagada. Lo contrario —un
             plato puesto a mano cuyos ingredientes no aparecen aquí para poder
             marcarlo— era justamente el problema que Carlos encontró: «si me
             lo tomo tiene que borrarlo de la despensa y pedirlo». */
          (dia[t.k] || []).forEach(function (rid) {
            var rec = self.receta(rid);
            if (!rec) return;
            out.push({
              fecha: fecha,
              toma: t.k,
              tomaNombre: t.n,
              id: rid,
              nombre: rec.n,
              comprado: self.estaComprado(fecha, t.k, rid),
              comido: self.estaComido(fecha, t.k, rid)
            });
          });
        });
      }
      return out;
    },

    generarCompra: function (lunesISO, dias, opciones) {
      dias = dias || 7;
      opciones = opciones || {};
      var self = this;
      var acumulado = {};   // ingId -> { cantidad, recetas:{} }
      var porciones = {};   // recetaId de tanda -> porciones que hacen falta en la semana

      for (var i = 0; i < dias; i++) {
        var fecha = Util.sumarDias(lunesISO, i);
        var dia = this.estado.plan[fecha];
        if (!dia) continue;
        /* Un día ya vivido no se compra: esa comida ya está hecha o ya no toca. Era el
           fallo de fondo — la lista salía para la semana que estuvieras mirando y, en
           la semana en curso, metía los platos del lunes un jueves. */
        if (this.esPasado(fecha)) continue;
        ["desayuno", "almuerzo", "comida", "merienda", "cena"].forEach(function (toma) {
          /* Lo que se come fuera no se compra. Lo de una toma apagada SÍ, si hay
             algo puesto (30-oct-2026): «si me lo tomo tiene que borrarlo de la
             despensa y pedirlo». Apagada solo quiere decir que la app no te lo
             sugiere sola, no que lo que pongas tú no cuente. */
          if (self.esFuera(fecha, toma)) return;
          /* Y se compra para los que comen ESA toma, no para los de la semana: un
             miércoles que cena solo son la mitad de raciones que un martes. */
          var personas = self.comensales(fecha, toma);
          var mediaVista = {};
          (dia[toma] || []).forEach(function (rid) {
            var rec = self.receta(rid);
            if (!rec) return;
            /* media ración: la primera vez que sale el plato pide la mitad */
            var parte = 1;
            if (!mediaVista[rid] && self.esMedia(fecha, toma, rid)) { parte = 0.5; mediaVista[rid] = 1; }
            /* Lo ya COMPRADO no se vuelve a pedir, aunque no se haya cocinado todavía.
               Y lo ya comido tampoco, obviamente. */
            if (opciones.saltarComprado !== false && self.estaComprado(fecha, toma, rid)) return;
            if (opciones.saltarComido && self.estaComido(fecha, toma, rid)) return;
            /* Las TANDAS se apuntan aparte y se resuelven al final: no se puede comprar
               un cuarto de bandeja de barritas. Ver `tandas` más abajo. */
            /* Un plato con dueño se compra para uno solo: ver `duenoDe`. */
            var pers = self.comensalesDePlato(rec, personas, fecha, toma) * parte;
            if (rec.tanda) {
              porciones[rid] = (porciones[rid] || 0) + pers;
              return;
            }
            var factor = pers / (rec.raciones || 1);
            /* 23-oct-2026: el lápiz («Otro peso») guarda el peso real por
               ración en la foto del plato de ESE día (`fotoPlato().pesos`),
               pero la compra seguía pidiendo los gramos de catálogo de
               siempre. Carlos bajó el solomillo a 170 g/ración y la lista
               le seguía pidiendo como si fueran 200: 2 piezas en vez de 1.
               Si ese ingrediente tiene peso ajustado ese día, manda él. */
            var fotoPlato = self.fotoPlato(fecha, rid);
            var pesosAjustados = fotoPlato && fotoPlato.pesos;
            (rec.ing || []).forEach(function (l) {
              /* NI SE PIDE EN LA COMPRA (11-nov-2026): un adorno que no tienes no
                 se compra por él solo. Si lo tienes, se gasta como todo lo demás;
                 eso lo lleva la despensa, no la lista. */
              if (l.op) return;
              if (!acumulado[l.i]) acumulado[l.i] = { cantidad: 0, recetas: {} };
              var cant = (pesosAjustados && pesosAjustados[l.i] != null)
                ? pesosAjustados[l.i] * pers : l.c * factor;
              acumulado[l.i].cantidad += cant;
              acumulado[l.i].recetas[rec.n] = true;
            });
          });
        });
      }

      /* ---------- las TANDAS ----------
         Las barritas, las bolas y la tortilla en porciones no son platos de una comida:
         se hacen de una vez y se comen a lo largo de varios días. Repartir sus
         ingredientes como los de un plato normal daba disparates: para dos porciones de
         barritas pedía «40 g de avena y medio plátano», que no se puede ni amasar.
         Se cuentan las porciones que pide la semana y se compran TANDAS ENTERAS. */
      Object.keys(porciones).forEach(function (rid) {
        var rec = self.receta(rid);
        if (!rec) return;
        var tandas = Math.ceil(porciones[rid] / (rec.raciones || 1));
        if (tandas < 1) tandas = 1;
        (rec.ing || []).forEach(function (l) {
          if (!acumulado[l.i]) acumulado[l.i] = { cantidad: 0, recetas: {} };
          acumulado[l.i].cantidad += l.c * tandas;
          acumulado[l.i].recetas[rec.n + (tandas > 1 ? " (×" + tandas + " tandas)" : "")] = true;
        });
      });

      /* Lo comprometido se pide UNA vez: recorre el plan entero y aquí se
         consulta una vez por ingrediente. */
      /* EL STOCK SE GASTA POR ORDEN DE DÍAS (v415, 4-oct-2026). Carlos: «si
         tengo pan, no debe estar descontando bien el stock». Tenía razón: se
         apartaba stock para TODO el plan, también para las semanas que no
         entran en esta compra. Con 1,5 panecillos y medio al día planificado
         dos semanas, la compra de hoy pedía uno: los días de después se
         quedaban el pan y hoy no tocaba nada. Lo que hay en casa lo gastan
         primero los días más cercanos; lo que queda DESPUÉS de esta compra ya
         saldrá en la suya. Así que sólo cuenta lo comprometido hasta el
         último día de este rango. El caso de la pizza del 24-sep sigue bien:
         la cena de esta semana va antes que la compra de la que viene. */
      var compTodo = this.comprometidoTodo(Util.sumarDias(lunesISO, dias - 1));

      var secciones = {}, basicos = [], sugeridos = [];
      /* LO PENDIENTE TIENE SU PROPIA LISTA (v414, 4-oct-2026). Lo que no llegó
         ya está en «Pendiente» con el día que lo pide el menú; si saliera
         también aquí, se compraría dos veces. Hasta la v413 salía doble. */
      var enPendiente = this.estado.recados || {};
      Object.keys(acumulado).forEach(function (id) {
        var ing = self.ingrediente(id);
        if (!ing) return;
        if (enPendiente[id] && !((self.estado.quiero || {})[id] || {}).ticket) return;   // el ticket entra siempre
        /* LO QUE HACE FALTA MENOS LO QUE HAY DISPONIBLE PARA ESTA SEMANA. Y
           luego, redondeado al envase: en la tienda no venden 340 g de arroz,
           venden bolsas de kilo.

           «DISPONIBLE PARA ESTA SEMANA» no es el stock entero, y aquí lo era
           hasta el 24-sep-2026. Lo que está en casa puede estar ya reservado
           por platos que NO entran en esta lista: los de otras semanas, y los
           de ésta que ya se compraron (esos no cuentan en `pide` pero sí se van
           a comer). Medido antes de arreglarlo:

             una pizza en el congelador, dos cenas planificadas —una esta semana
             y otra la que viene—, genero la compra de la semana que viene:
             NO PIDE NADA. Abres el congelador el martes y no hay pizza.

           La cuenta: de todo lo comprometido, lo que NO es esta lista está
           apartado y no se puede contar como disponible.

               hay = stock − (comprometido − lo que pide esta lista)

           Cuando la semana es lo único planificado y nada está comprado,
           `comprometido` y `pide` son el mismo número y queda `hay = stock`,
           que es lo de siempre. O sea que esto sólo cambia el resultado en los
           casos que hoy están mal. */
        var pide = acumulado[id].cantidad;
        var apartado = (compTodo[id] || 0) - pide;
        if (apartado < 0) apartado = 0;
        var hay = self.stockDe(id) - apartado;
        if (hay < 0) hay = 0;
        var falta = pide - hay;
        /* LO PEDIDO A MANO SE SUMA, AUNQUE EL MENÚ YA LO PIDA (v382, 4-oct-2026).
           Hasta hoy, si un plato ya pedía ese producto, lo que habías pedido
           «esta vez» se ignoraba («ya lo pide un plato»): renovar el puré casero
           pedía dos peras, la ensalada de alubias también lleva pera, y las dos
           peras del puré desaparecían de la lista. Ahora van encima de lo que
           falte para el menú. */
        var qx = (self.estado.quiero || {})[id];
        if (qx && qx.ticket) {
          /* A6: la línea del ticket pide lo que trae el ticket, ni más ni menos */
          falta = ing.envase > 0 ? (qx.env || 1) * ing.envase : qx.p * (self.tamanoPieza(ing) || 1);
        }
        else if (qx && qx.p > 0) falta = Math.max(0, falta) + qx.p * (self.tamanoPieza(ing) || 1);
        /* `todo: true` lo usa la PASADA PREVIA: necesita también lo que ya está
           cubierto, porque lo que repasas antes de comprar es todo lo que el
           menú va a gastar, no sólo lo que falta. */
        /* LO QUE NO FALTA NO SALE, AUNQUE ESTÉ TACHADO (11-nov-2026). Carlos,
           viendo media lista con «ya lo tienes»: «vale que salga… ya lo tienes…
           pero por qué ha de salir en la lista de la compra?». No hay motivo.
           La excepción de lo tachado estaba para que, comprando, una línea
           recién marcada no desapareciera bajo el dedo — pero tachar no toca el
           stock, así que `falta` no se mueve por marcarla y la línea no se iba a
           ir de todos modos. Lo único que conseguía era resucitar lo de compras
           viejas sin cerrar. Y cuando algo deja de hacer falta DE VERDAD estando
           ya pedido, el aviso es «QUITADO desde el pedido» (v532), que para eso
           se hizo. */
        if (!opciones.todo && falta <= 0.0001) return;
        if (falta < 0) falta = 0;
        var envases = ing.envase > 0 ? Math.ceil(falta / ing.envase) : 0;
        /* CUÁNTOS PIDES TÚ (30-oct-2026). Carlos: «me pide 17 panecillos, pero
           no me entran en el congelador… puedo pedir 12… podría poner en la
           compra 12 y que 5 pasen a pendiente». Si en la lista ha bajado la
           cifra, se pide eso; lo que falta hasta lo del menú va a Pendiente al
           confirmar que ha llegado el pedido (`confirmarCompra`). Sólo baja:
           para pedir más está «lo quiero esta vez». Una vez usado en un pedido
           deja de valer (`u` posterior a `t`), para no recortar la compra
           siguiente. */
        var topeC = (self.estado.topeCompra || {})[id], recorte = 0;
        if (topeC && !(topeC.u && topeC.u >= topeC.t) && envases > 0 && topeC.n < envases) {
          recorte = envases - topeC.n;
          envases = topeC.n;
        }
        var comprar = envases > 0 ? envases * ing.envase : (recorte > 0 ? 0 : falta);
        var linea = {
          id: id,
          nombre: ing.n,
          producto: ing.producto || "",
          suplente: ing.suplente || "",
          cantidad: comprar,
          pide: pide,
          hay: hay,
          envase: ing.envase || 0,
          envases: envases,
          recorte: recorte,                              // envases que no pides ahora y van a Pendiente
          apartado: Math.round(apartado * 100) / 100,   // lo que el stock ya debe a otros platos
          cajon: (qx && qx.ticket && qx.donde) ? (qx.donde === "Amazon" ? "amazon" : "super") : self.cajonDe(ing),
          tienda: (qx && qx.ticket && qx.donde) ? qx.donde : self.tiendaDe(ing),
          unidad: ing.u,
          /* LA CIFRA DEL PARÉNTESIS ES DE UN ENVASE, NO DE TODOS (25-sep-2026).
             «2 × 6 ud (330 g)» son dos hueveras de seis huevos, y 330 g es lo
             que pesa UNA. Doce huevos son 660. Se lee bien si separas el «2 ×»
             y se lee mal si lo lees de corrido, y Carlos lo leyó de corrido —
             con razón, porque en esta app los gramos son la moneda: la sal y
             las calorías salen de ahí.
             A partir de dos envases se dice también el total. Con uno solo no,
             que sería repetir el mismo número dos veces. */
          /* «YA LO TIENES» EN VEZ DE «0 g» (11-nov-2026). Una línea sólo llega
             aquí con `falta` a cero si está TACHADA: la regla de arriba esconde
             lo que no falta salvo que esté marcada. Y entonces ponía «0 g», que
             en la lista compacta de una tienda se lee como una cantidad que
             comprar. Carlos, al ver once líneas así después de contar la
             despensa: «no se porque sale todo esto». */
          texto: falta <= 0.0001
            ? "ya lo tienes"
            : (envases > 1
              ? (envases + " \u00d7 " + Util.cantidadReceta(ing.envase, ing.u, ing.pesoUd) +
                 " \u00b7 " + Util.cantidadReceta(envases * ing.envase, ing.u, ing.pesoUd) + " en total")
              : (envases > 0
                  ? (envases + " \u00d7 " + Util.cantidadReceta(ing.envase, ing.u, ing.pesoUd))
                  : Util.formatearCantidad(comprar, ing.u))),
          pesoUd: ing.pesoUd || 0,
          /* Lo que pide el menú se enseña SIN redondear: `formatearCantidad` redondea
             a decenas porque está pensado para lo que se compra, y con ella dos gramos
             de ajo en polvo salían como «0 g». */
          pidePlan: Util.cantidadReceta(pide, ing.u, ing.pesoUd),
          recetas: Object.keys(acumulado[id].recetas),
          enCasa: hay > 0,
          marcado: !!self.estado.compraMarcada[id],
          nota: ing.nota || ""
        };
        /* Lo de restaurante y bar no se compra en ningún sitio: cuenta en las
           calorías y en la sal del día, pero no tiene nada que hacer en una
           lista de la compra. */
        /* LA REGLA YA NO ESTÁ AQUÍ DENTRO. Antes eran dos condiciones sueltas
           —«si es Restaurante y bar, fuera» y «si el cajón es suscripción o
           aparte, fuera»— escritas en el código, donde ni se veían ni se podían
           cambiar. Ahora lo dice la ficha, con `pedir: "nunca"`, y `modoPedir`
           deduce exactamente esas mismas dos condiciones mientras él no diga
           otra cosa: el día que se estrenó, la lista salió idéntica. */
        /* lo que trae un ticket entra siempre: ya está comprado (10-oct-2026) */
        if (self.modoPedir(ing) === "nunca" && !(qx && qx.ticket)) return;
        /* NI LA SUSCRIPCIÓN NI LO QUE SE PIDE APARTE (23-sep-2026). La suscripción
           llega sola cada seis semanas; lo de «aparte» —la proteína y los geles de
           HSN, las barritas de Decathlon— lo pide Carlos por su cuenta cuando ve
           que se le acaba. Los dos cuentan en las calorías y en la sal del día,
           pero no pintan nada en una lista de la compra. Hasta hoy la regla era
           «si no es Amazon, es Súper», así que el café en grano y los sabores de
           SodaStream salían en la lista de Súper cada vez que el menú los usaba. */
        if (ing.basico) { basicos.push(linea); return; }
        if (!secciones[ing.cat]) secciones[ing.cat] = [];
        secciones[ing.cat].push(linea);
      });

      /* Lo que has pedido a propósito para esta compra. Va antes que el mínimo
         porque si has dicho que lo quieres, lo quieres aunque tengas de sobra. */
      Object.keys(this.estado.quiero || {}).forEach(function (id) {
        var ing = self.ingrediente(id);
        var deTicket = !!(self.estado.quiero[id] && self.estado.quiero[id].ticket);
        if (!ing) return;
        if (acumulado[id]) return;                  // ya lo pide un plato: esa línea lo lleva
        /* Lo que trae un ticket ya está comprado: entra aunque la ficha esté
           oculta, sea de suscripción o esté en Pendiente (10-oct-2026). */
        if (!deTicket) {
          if (ing.oculta && !ing.reserva) return;
          if (self.modoPedir(ing) === "nunca") return;
          if (enPendiente[id]) return;              // ya está en Pendiente
        }
        var tamq = self.tamanoPieza(ing);
        var pediste = self.estado.quiero[id].p || 1;
        var dondeQ = self.estado.quiero[id].donde || null;   /* tienda forzada por el suplente */
        var ffq = self.FORMATOS[self.formatoDe(ing)];
        /* CUÁNTAS UNIDADES DE COMPRA SON. No es decorativo: `confirmarCompra`
           sube al stock `envase × envases`, así que con `envases: 0` sólo entraba
           UN envase por muchos que pidieras —seis briks de leche entraban como
           uno—. Y va redondeado HACIA ARRIBA porque la tienda vende lo que
           vende: si pides dos Coca-Colas y el envase es un pack de doce, te
           vienes con doce. Por eso lo que se enseña son las piezas que traes de
           verdad, con `pediste` aparte para que la pantalla pueda decir que tú
           habías pedido dos. */
        var qt = self.estado.quiero[id];
        var envq = ing.envase > 0 ? (qt.ticket && qt.env > 0 ? qt.env      // A5: los envases del ticket
                                     : Math.max(1, Math.ceil(pediste * tamq / ing.envase))) : 0;
        var pz = envq > 0 ? Math.round(envq * ing.envase / tamq * 100) / 100 : pediste;
        var lq = {
          id: id, nombre: ing.n, producto: ing.producto || "", suplente: ing.suplente || "",
          cantidad: envq > 0 ? Math.round(envq * ing.envase * 100) / 100
                             : Math.round(pediste * tamq * 100) / 100,
          pide: 0, hay: self.stockDe(id), envase: ing.envase || 0,
          envases: envq, apartado: 0,
          cajon: dondeQ ? (dondeQ === "Amazon" ? "amazon" : "super") : self.cajonDe(ing),
          tienda: dondeQ || self.tiendaDe(ing), unidad: ing.u,
          texto: pz + " " + self.nombrePieza(ing, pz),
          pesoUd: ing.pesoUd || 0, pidePlan: "", recetas: [], enCasa: self.stockDe(id) > 0,
          marcado: !!self.estado.compraMarcada[id],
          porCapricho: true, piezas: pz, pediste: pediste,
          nota: ing.nota || ""
        };
        if (ing.basico) { basicos.push(lq); return; }
        if (!secciones[ing.cat]) secciones[ing.cat] = [];
        secciones[ing.cat].push(lq);
      });


      /* ---------- LO QUE NO PLANIFICA NADIE: EL MÍNIMO EN CASA ----------
         Carlos, 25-sep-2026: «las bebidas no se planifican, así que nunca las
         pedirá. Pero sí podemos hacer un stock deseado. Cervezas Mahou, 7 ud:
         el pack es de 12 o 24, y solo compro ese lote cuando queden menos de 7.
         La leche desnatada, 4 briks: si tengo 4 no pido, si tengo 3 pido 6, que
         es la unidad de pedido».

         Es el punto de pedido de toda la vida, y resuelve el agujero de la
         cerveza, el refresco, el zumo y la leche: cosas que ningún plato pide y
         que por tanto la lista no miraba jamás. Dos números por ficha:
           minimo  cuántas piezas quieres tener siempre  (7 latas, 4 briks)
           lote    cuántas vienen en la unidad de compra (24 latas, 6 briks)
         Si lo apuntado baja del mínimo, se piden los lotes que hagan falta para
         cubrirlo, nunca menos de uno. Y no se toca nada de lo anterior: si un
         plato ya lo pedía, esa línea manda y ésta no se añade. */
      (this.estado.ingredientes || []).forEach(function (ing) {
        if (ing.oculta || !(ing.minimo > 0)) return;
        if (self.modoPedir(ing) !== "minimo") return;     // el modo manda sobre el número
        if ((self.estado.quiero || {})[ing.id]) return;   // ya entra por capricho
        if (acumulado[ing.id]) return;              // el menú ya lo pide: esa línea manda
        if (enPendiente[ing.id]) return;            // ya está en Pendiente
        var tam = self.tamanoPieza(ing);
        if (!(tam > 0)) return;
        var hayP = Math.round(self.stockDe(ing.id) / tam * 100) / 100;
        if (hayP >= ing.minimo - 0.0001) return;    // el mínimo está cubierto
        var lote = ing.lote > 0 ? ing.lote : 1;
        var lotes = Math.ceil((ing.minimo - hayP) / lote);
        if (lotes < 1) lotes = 1;
        var piezas = lotes * lote;
        /* ¿QUIERES COMPRARLO ESTA VEZ? (11-nov-2026). Carlos: «el zumo y la
           cerveza podrían tener sentido, pero debe aparecer de otra forma. Al
           principio un ¿quieres comprar esta vez? y enumerar… Se calla hasta la
           siguiente compra».
           Así que lo del mínimo ya no entra solo en la lista: se propone, y él
           dice que sí (con la cantidad que quiera) o que no. El «no» dura hasta
           la siguiente compra, porque `confirmarCompra` vacía las respuestas. */
        var sug = (self.estado.sugerido || {})[ing.id];
        if (sug && sug.no) return;                  // dijo que no: callado hasta la próxima compra
        if (sug && sug.n > 0) piezas = sug.n;       // dijo que sí, con su cantidad
        var ff = self.FORMATOS[self.formatoDe(ing)];
        var linea2 = {
          id: ing.id, nombre: ing.n, producto: ing.producto || "", suplente: ing.suplente || "",
          cantidad: Math.round(piezas * tam * 100) / 100,
          pide: 0, hay: Math.round(hayP * tam * 100) / 100,
          envase: ing.envase || 0,
          envases: ing.envase > 0 ? Math.max(1, Math.ceil(piezas * tam / ing.envase)) : 0,
          apartado: 0,
          cajon: self.cajonDe(ing), tienda: self.tiendaDe(ing), unidad: ing.u,
          texto: piezas + " " + self.nombrePieza(ing, piezas),
          pesoUd: ing.pesoUd || 0, pidePlan: "",
          recetas: [], enCasa: hayP > 0,
          marcado: !!self.estado.compraMarcada[ing.id],
          /* para que la pantalla pueda decir POR QUÉ está aquí */
          porMinimo: true, minimo: ing.minimo, lote: lote, piezas: piezas,
          tienesPiezas: hayP, piezaNombre: self.nombrePieza(ing, hayP),
          nota: ing.nota || ""
        };
        if (!sug) { sugeridos.push(linea2); return; }   // sin contestar: va a la pregunta
        if (ing.basico) { basicos.push(linea2); return; }
        if (!secciones[ing.cat]) secciones[ing.cat] = [];
        secciones[ing.cat].push(linea2);
      });

      /* El orden en que se recorre el súper. Lo que no esté aquí sale al final,
         así que una sección nueva no se pierde: solo queda mal colocada. */
      var orden = ["Frutas y verduras", "Carnicería", "Pescadería", "Charcutería y quesos",
                   "Lácteos y huevos", "Panadería", "Congelados", "Despensa",
                   "Aperitivos y frutos secos", "Dulces", "Bebidas", "Especias y aromáticos"];
      var salida = [];
      orden.forEach(function (cat) {
        if (secciones[cat]) {
          secciones[cat].sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
          salida.push({ nombre: cat, lineas: secciones[cat] });
          delete secciones[cat];
        }
      });
      Object.keys(secciones).forEach(function (cat) { salida.push({ nombre: cat, lineas: secciones[cat] }); });
      basicos.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });

      sugeridos.sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
      return { secciones: salida, basicos: basicos, sugeridos: sugeridos };
    },

    /* ================= LA PASADA PREVIA (24-sep-2026) =================
       Carlos, que ha llevado stock en logística: «la gestión de stock siempre
       acaba con regularizaciones frecuentes y errores». Tiene razón, y aquí se
       desviará igual. Lo que cambia es el alcance.

       En logística el stock ES el producto: prometes disponibilidad, así que
       hay que regularizarlo entero. Aquí el número contesta UNA pregunta
       —«¿hay que comprarlo?»— y esa pregunta sólo se le hace a lo que el menú
       de esa semana va a gastar. Medido sobre sus ocho días reales de plan, con
       dos comensales: 48 ingredientes de los 235 del catálogo, repartidos en
       21 de armario, 14 de frutero, 12 de nevera y 1 de panera. Los otros 187
       pueden estar mal todo el año sin consecuencia, porque nadie les pregunta
       nada; y el día que una receta nueva tire de uno, aparece en la pasada de
       esa semana y se corrige ahí. La desviación nunca llega a hacer daño
       antes de que la cacen.

       Así que la pasada NO es una auditoría aparte: es el paso que ya hacía él
       —abrir la nevera antes de planificar— con la app poniendo delante lo que
       cree, para que sólo tenga que corregir lo que esté mal. Cinco o diez
       líneas de cuarenta y ocho.

       LA X MANDA SOBRE EL NÚMERO. El stock deja de ser una verdad que hay que
       mantener y pasa a ser una sugerencia que se confirma una vez por semana.

       Y TRES RESPUESTAS, NO DOS. «Hay» y «no hay» resuelven casi todo, pero no
       el caso que hizo falta medir: esa semana el menú pide 460 g de copos de
       avena y el envase trae 500. El lunes «hay avena» es verdad y el viernes
       no queda. Para eso está «queda esto», que es donde se escribe la cifra —
       y es lo único que una lista de marcar no puede hacer. */
    pasadaPrevia: function (lunesISO, dias) {
      var self = this, hoy = Util.hoyISO();
      /* Las mismas reglas que la lista, y no por comodidad: lo que se repasa
         tiene que ser exactamente lo que se va a comprar. Un plato ya comprado
         o ya comido no entra en la lista, así que tampoco hay nada que
         contestar sobre él. */
      var datos = this.generarCompra(lunesISO, dias, { saltarComido: true, todo: true });
      var todas = [];
      datos.secciones.forEach(function (s) {
        s.lineas.forEach(function (l) { todas.push(l); });
      });
      datos.basicos.forEach(function (l) { l.esBasico = true; todas.push(l); });

      var mapa = {}, sitios = [];
      this.SITIOS.forEach(function (s) {
        mapa[s.k] = { k: s.k, n: s.n, lineas: [], basicos: [],
                      contado: (self.estado.stockSitios || {})[s.k] || null };
        sitios.push(mapa[s.k]);
      });

      var total = 0;
      todas.forEach(function (l) {
        var g = self.ingrediente(l.id);
        if (!g) return;
        var k = self.sitioDe(g);
        if (!k || !mapa[k]) return;          // restaurante y bar no se guarda en casa
        var f = self.fichaStock(l.id);
        var necesita = l.pide + (l.apartado || 0);
        var linea = {
          id: l.id, n: l.nombre, u: l.unidad, pesoUd: l.pesoUd || 0, envase: l.envase || 0,
          pide: l.pide, hay: l.hay, apartado: l.apartado || 0, necesita: necesita,
          basico: !!l.esBasico, minimo: g.minimo || 0,
          confirmadoEl: (f && f.f) || null,
          pte: (f && f.pte) || false,
          recetas: l.recetas || [],
          /* lo que la app cree, y que sale ya marcado */
          estado: l.hay >= l.pide - 0.0001 ? "hay" : (l.hay <= 0.0001 ? "no" : "parte")
        };
        linea.dias = linea.confirmadoEl ? Util.diasEntre(linea.confirmadoEl, hoy) : null;
        /* Sin contar nunca, o contado hace más de una semana, no se da por
           bueno: se marca para que salte a la vista. */
        linea.dudoso = !!(linea.pte || linea.dias === null || linea.dias > 7);
        /* Un básico por debajo de su mínimo SALE del bloque plegado: es justo
           el que se acaba sin avisar, porque el menú gasta dos gramos y nadie
           lo mira. Los demás básicos casi siempre son que sí. */
        linea.avisa = !!(linea.minimo && self.stockDe(l.id) < linea.minimo);
        if (linea.basico && !linea.avisa && !linea.dudoso) mapa[k].basicos.push(linea);
        else mapa[k].lineas.push(linea);
        total++;
      });

      sitios.forEach(function (s) {
        var por = function (a, b) { return a.n.localeCompare(b.n); };
        s.lineas.sort(por); s.basicos.sort(por);
        s.total = s.lineas.length + s.basicos.length;
        s.dias = s.contado ? Util.diasEntre(s.contado, hoy) : null;
      });
      return { sitios: sitios.filter(function (s) { return s.total > 0; }), total: total };
    },

    /* La respuesta de una línea de la pasada. Escribe en el MISMO stock de
       siempre: la pasada no inventa un concepto nuevo, sólo es la manera
       cómoda de corregirlo. Y siempre deja la línea confirmada HOY, que es lo
       que apaga el aviso de «sin contar». */
    responderPasada: function (id, r, cant) {
      var c;
      if (r === "no") c = 0;
      else if (r === "parte") c = Math.max(0, Number(cant) || 0);
      else c = Math.max(this.stockDe(id), Number(cant) || 0);   // "hay": al menos lo que hace falta
      this.estado.stock[id] = { c: Math.round(c * 100) / 100, f: Util.hoyISO() };
      this._sellarStock();
      var k = this.sitioDe(id);
      if (k) {
        if (!this.estado.stockSitios) this.estado.stockSitios = {};
        this.estado.stockSitios[k] = Util.hoyISO();
      }
      this.guardar("stock");
    }
  };

  global.Almacen = Almacen;
})(window);
