/* datos/plan.js — El Plan: rampa, plantilla de semana y tareas con check.

   ESTE FICHERO MANDA. Hasta el 24-sep-2026 aquí ponía lo contrario: que era el
   espejo de `informes-salud/plan-entrenamiento.json` y que se regeneraba desde
   él. La dirección se dio la vuelta sola durante la reconstrucción del 23 y el
   24 —la rampa, el crucero, el bolsillo y los ritmos por terreno se decidieron
   y se escribieron AQUÍ— y el puente se quedó seis días atrás diciendo que la
   semana 1 pedía 90 puntos cuando pide 196. No lo lee ningún código, así que no
   rompió nada; pero lo lee quien busca contexto, y eso es peor.

   Así que: la rampa, el crucero, las tallas, el bolsillo, la salida larga y los
   ritmos medidos se deciden en este fichero y SE COPIAN al puente. Lo que el
   puente tiene y aquí no —medición del peso, nutrición, verificación, día
   grande, lo que el plan no hace— sigue siendo suyo y no se toca desde aquí.
   Si se cambia algo de la primera lista, se actualiza el puente en la misma
   tanda. Lo dice también su `meta.manda`. */
(function (global) {
  "use strict";

  global.DATOS_PLAN = {

    version: 4,
    generado: "2026-09-19",
    titulo: "Vuelta a la forma",

    /* Pulsaciones máximas: 171 MEDIDAS en la crit de Zwift del 21-feb-2025
       (media 155, 96 % de la reserva anaeróbica gastada). Las fórmulas de edad
       dan 168-170 y se quedan cortas, como casi siempre. Se trabaja con 175
       hasta que aparezca una mayor en un esfuerzo real. */
    fc: {
      maxima: 175,
      medida: { valor: 171, fecha: "2025-02-21", donde: "Zwift Crit Racing Club" },
      reposo: 47,
      z2_ppm: [120, 135],
      nota: "Z2 calculado por reserva (Karvonen) con 175 de máxima y 47 de reposo: 55-70 % es 118-137 ppm. Mientras dure el corticoide el pulso va alto por el fármaco: manda el poder hablar."
    },

    /* ---------- la rampa: cada semana, su carga y su talla ----------
       LA CARGA DE AQUÍ ES LA SEMANA ENTERA, SALIDA LARGA INCLUIDA.
       El 23-sep-2026 se escribió aquí lo contrario —que el día grande quedaba
       fuera del presupuesto— y al día siguiente Carlos lo corrigió: «si un
       sábado me machaco con la bici es carga, quiera o no». El código se cambió
       ese mismo día (el bloque largo entra en el bolsillo) pero esta nota se
       quedó sin tocar, y el 24 de septiembre me hizo contarle a Carlos una cosa
       falsa. AVISO PARA QUIEN LEA: esta cabecera es documentación, no código. Si
       alguna vez discrepa del código, manda el código — y se corrige la nota.

       La salida larga se lleva `bolsillo.largo.cuota` del presupuesto de bici,
       y los rodillos se dimensionan con lo que quede. Los umbrales de
       `salidaLarga` se escribieron para el mundo anterior y están RETIRADOS. */
    /* LOS RITMOS, MEDIDOS Y NO SUPUESTOS  ·  23-sep-2026
       Puntos de carga por hora, sacados de sus propios días de UNA sola
       actividad, derivando la carga del día de la serie `atl`:
           carga = atl[d-1] + 7 x (atl[d] - atl[d-1])
       Esa derivación está comprobada: los días 19 y 20 de septiembre clavan lo
       que el plan pedía con un 7 % de diferencia.

       Están aquí como DATO para que ningún cálculo vuelva a inventárselos, y
       con su muestra al lado para saber de cuánto nos fiamos. */
    ritmos: {
      caminar: { v: 25, n: 6, ventana: "la semana del 18 al 23 de septiembre de 2026",
                 revisarEl: "2026-10-05",
                 nota: "MEDIDO CON LA SEMANA ENTERA, no estimado: seis días, 369 minutos " +
                       "caminando (6,15 h) y 156 puntos de carga. 156 / 6,15 = 25,3 p/h. " +
                       "Estable dentro de la semana: el día 18 sale a 25,9 y el 23 a 26,3. " +
                       "AVISO DE CARLOS, y tiene razón: este 25,3 está inflado por la " +
                       "prednisona, que le sube el pulso, y la carga se calcula con el pulso. " +
                       "Cuando acabe el corticoide es de esperar que baje hacia 19-20. HAY QUE " +
                       "VOLVER A MEDIRLO a partir del 5 de octubre. No rompe la rampa: el " +
                       "objetivo está en puntos, así que si el ritmo baja, las sesiones se " +
                       "alargan para llegar a la misma carga. Pasó por 14,2 (media de todo el " +
                       "historial) y por 20 (últimos 3 meses); los dos se quedaban cortos." },
      bici:    { v: 45, n: 39, ventana: "todo el historial",
                 nota: "Mediana 46,3. Muestra grande y estable; las últimas salidas de junio " +
                       "van a 39-45. Sin datos desde el 5 de junio: revisar cuando vuelva a rodar." },
      correr:  { v: 15, n: 8,  ventana: "todo el historial",
                 nota: "Muy disperso (5 a 24) y no entra en el plan. Referencia, no para calcular." },
      revisar: "Volver a medirlos cada pocas semanas: el de caminar se movió de 14,2 a 20 en un mes."
    },

    /* LA RAMPA  ·  reescrita entera la noche del 23-sep-2026 con datos medidos
       y con Carlos discutiendo cada número. Sube un 12 % semanal.

       POR QUÉ SE REHÍZO. Hizo la semana 1 exactamente como la app se la mandó y
       la gráfica le decía que iba al 120 %. No iba: el listón estaba mal puesto.
       El objetivo se calculó suponiendo que caminar le cuesta 14,2 puntos/hora
       —la mediana de todo su historial, con montaña larga y lenta dentro—.
       Caminando por Madrid va a 25,3, medido sobre la semana entera. El mismo
       plan, con el ritmo bueno, cuesta 196 y no 130.

       POR QUÉ 12 % Y NO 8 %. Porque la rampa anterior era la mitad de su vida
       normal y él lo dijo desde el principio. Sus propios números:
         · abril-mayo 2026, rodando: 480-576 puntos/semana;
         · máximo histórico de forma: CTL 79, unos 550/semana;
         · 2023: 945 horas en el año, 18 a la semana, 22.687 km;
         · 12 salidas de rodillo de 3 h o más en el último año, todas en Zwift;
         · 35 días de 4 h o más, 13 de 5 h o más.
       Se llegó a argumentar que 3 h de rodillo entre semana no se sostienen.
       Es falso y él lo desmontó: son una tarde de marzo para él.

       Esto acaba en 400 puntos y 10,5 h/semana, que es el 58 % de su 2023 y el
       techo del 8-10 h que el propio plan pone como objetivo.

       LO QUE SÍ LIMITA, y no es su capacidad. Cada bloque fuerte suyo va seguido
       de un hueco de 20 a 37 días: octubre 2025, 106 horas; noviembre, 19. Seis
       veces en catorce meses. Por eso las semanas 4, 8 y 12 bajan DE VERDAD y no
       se negocian: es lo único que no tenía en 2025.

       LAS TRES REGLAS:
         1. Se parte de lo que CUESTA de verdad la semana 1, medido: 196.
         2. Construcción +12 %. Cada cuarta semana, descarga al 70 % de la
            anterior de construcción —no del acumulado, que desinflaba la rampa.
         3. Las sesiones SE ESCALAN desde el objetivo: la talla dice la forma y
            los minutos salen de la carga de esa semana. Sin eso, la talla A
            cuesta siempre lo mismo y la rampa no sube aunque los números suban.
            HECHO el 24-sep-2026. Lo hace el bolsillo: `bolsilloDe(sem)` reparte
            la carga de la semana en 85 % bici y 15 % caminar, el bloque largo se
            lleva el 30 % de lo de bici, y `trocear` convierte lo que queda en
            bloques de rodillo con los minutos que hagan falta. `sesionesDe` pide
            ese reparto y sólo cae en la plantilla fija cuando no hay ninguno.
            La talla ya no dice los minutos: dice la forma de la semana.
            (Esta línea decía «SIN IMPLEMENTAR» hasta el 24-sep. Un comentario
            caducado aquí no es un detalle: el del crucero me hizo afirmarle algo
            falso el día anterior.) */
    /* EL CRUCERO: qué pasa después de la semana 13  ·  decidido el 23-sep-2026
       Hasta hoy el código repetía la carga de la semana 13 para siempre, con una
       descarga cada cuarta. O sea que la rampa se paraba en 400 y ahí se quedaba.

       Ahora sigue subiendo 28 puntos por semana de construcción hasta un techo de
       700, que son CTL 90 y unas 15 h semanales.

       POR QUÉ 28 Y NO MÁS. Se simularon los 290 días, día a día, con CTL a 42 y
       ATL a 7, y se miró cuántos caen en la zona roja de forma (por debajo de −30):

           paso  CTL 30-jun  CTL/sem  forma mín  días en rojo
           +21        80       1,71      −23          0
           +28        90       1,97      −28          0     <- este
           +32        97       2,14      −30          1
           +35       102       2,26      −33          3
           +40       108       2,42      −37          7

       La última fila es su propia subida de 2022 clavada: de CTL 25,7 el 1 de
       enero a 110,4 el 1 de septiembre, 2,42 puntos por semana. Le llevaría a 108
       en junio, pero con siete días en rojo — y aquella subida tampoco fue limpia:
       en julio de 2022 se cayó de 91 a 75. Carlos lo dijo él mismo: «de ahí
       llegaron mis problemas, no descansar, no planificar descargas».

       Eligió 90 sin rojo. La frase fue suya: «90 sin rojo».

       SI VA SOBRADO EN MARZO se sube el techo entonces, con dos meses de semáforo
       verde y la forma sin bajar de −15. Decidirlo ahora para dentro de nueve
       meses es adivinar. */
    /* QUÉ CAMINATA CUENTA COMO ENTRENO · 4-oct-2026, decidido con Carlos.
       Desde `desde`, una caminata suma en lo hecho SOLO si cumple una de estas:
         · pulso medio ≥ `pulsoMin` (la mitad de su reserva: 47 + 0,5 × 128 ≈ 111);
         · desnivel ≥ `desnivelHora` metros por hora (montaña);
         · es la salida larga declarada del fin de semana.
       Lo demás —el paseo de relax— es extra: se ve, quema calorías, no puntúa y
       no rompe el descanso. Medido sobre sus paseos: en la reactivación habrían
       contado 3 de 10 (102 de 208 puntos); en la semana 2, ninguno.
       El 110 es razonado, NO medido contra su recuperación: revisar el 2-nov,
       ya sin cortisona por medio. */
    /* 8-nov-2026 (Carlos, revisión de la semana 7): el desnivel por hora baja de
       200 a 175. La caminata de Riofrío de Riaza del 4-nov salió a 192 m/h con
       pulso 101 y quedó fuera por ocho metros, y no se pudo declarar como la
       salida larga porque la ruta la descubrieron al llegar. Sus paseos del
       barrio van entre 24 y 57 m/h, así que a 175 no entra ninguno de más.
       POR FECHA, como el rodillo y la fuerza: las semanas ya cerradas no se
       rehacen, así que Riaza se queda como extra en la semana 7. */
    caminataCuenta: { desde: "2026-10-05", pulsoMin: 110, desnivelHora: 200,
                      desnivelHoraDesde: { "2026-11-09": 175 },
                      revisar: "2026-12-14" },

    crucero: {
      paso: 24,          // 4-oct-2026: era 28; ×0,85 al sacar los paseos de la carga
               // puntos que sube cada semana de construcción
      techo: 595,        // 4-oct-2026: era 700; ×0,85, misma razón
             // CTL 90 el 30-jun; en régimen, con la descarga cada cuarta,
                         // la media es 651 y la CTL se asienta en ~93.
                         // HORAS: 17 de cardio y 19 con la fuerza, no las 15 que
                         // decía esta línea. El 15 salía de pasar TODA la carga a
                         // ritmo de bici; las caminatas van a 25 p/h y tardan casi
                         // el doble por punto. Medido el 24-sep-2026.
      descarga: 0.72,    // la cuarta semana, sobre la última de construcción
      tallaDescarga: "A",// a este nivel la talla B se queda corta: A escalada a la baja
      revisar: "2027-03-01"
    },

    /* NOTAS DE CADA SEMANA, DE DOS TIPOS (Carlos, 29-sep-2026: «monta la de
       separar las notas en dos tipos»).
         · `nota` VIAJA con la semana: si el pase hace repetir y la cola se
           corre, se sigue enseñando allí donde caiga (descarga, test, entra
           intensidad…). El test de 20 minutos no es un bloque: si esta nota se
           pierde, el test se pierde.
         · `notaFecha` va ATADA A SU FECHA: sólo se enseña si la semana cae
           en su hueco del calendario original (la revisión del 28, el corticoide…). */
    /* 4-oct-2026 · LOS PASEOS DE RELAX SALEN DE LA CARGA (decisión de Carlos en la
       revisión de la semana 2: «lo dejamos así a partir de la semana que viene»).
       Desde la semana 3 la rampa mide SOLO entreno: se le quita el 15 % que estaba
       reservado a caminar (180 → 153, ×0,85, redondeo a la unidad) y ese 15 % NO
       pasa a la bici. `cargaAntes` guarda el número viejo. Las semanas 1 y 2 no se
       tocan: en la reactivación caminar SÍ era el entreno.
       Qué paseo cuenta: ver `caminataCuenta`, más abajo. */
    rampa: [
      { n: 1, desde: "2026-09-18", hasta: "2026-09-27", carga: 196, talla: "R", criterio: "asistencia", notaFecha: "Con prednisona. Fuerza a media carga. Diez días, no siete" },
      { n: 2, desde: "2026-09-28", hasta: "2026-10-04", carga: 160, talla: "R", notaFecha: "Revisión el 28. El corticoide sigue hasta el domingo 4. Entra la bici. Volver a medir el ritmo de caminar" },
      { n: 3, desde: "2026-10-05", hasta: "2026-10-11", carga: 162, cargaAntes: 180, talla: "A", nota: "Primera semana de verdad", notaFecha: "162 de bici: el tope del 12 % sobre los 145 de la semana 2 (decisión suya del 4-oct, «a ver qué dice la fatiga»)" },
      { n: 4, desde: "2026-10-12", hasta: "2026-10-18", carga: 70, cargaAntes: 125, talla: "B", criterio: "asistencia", nota: "DESCARGA, no se negocia", notaFecha: "Se juzga por sesiones hechas, no por carga (18-oct, revisión de la semana 4): los rodillos se pusieron a 29 a propósito, por debajo de los 35 de la app, y la semana quedó en 66 de 70 (94 %); por carga el pase habría repetido la descarga. 70 y no 106 (Carlos, 11-oct, revisión de la semana 3): reposo en 56 y VFC en 43-44 al cerrar la semana. Solo de lunes a jueves: viernes a domingo no puede. El test de 20 minutos pasa al lunes 19 (9-oct)" },
      { n: 5, desde: "2026-10-19", hasta: "2026-10-25", carga: 170, cargaAntes: 200, talla: "A", nota: "Vuelta a la rampa, sin test", notaFecha: "18-oct (Carlos, revisión de la semana 4, opción 2): la rampa a 170 SIN el test del lunes 19 (3 h de sueño la noche antes). Manda el pulso: techo 120, y si la carga se queda corta, se queda corta. El test, cuando haya dos noches de 6 h y reposo en 50 o menos; fecha a decidir en el pase del 25" },
      { n: 6, desde: "2026-10-26", hasta: "2026-11-01", carga: 191, cargaAntes: 225, talla: "A" },
      { n: 7, desde: "2026-11-02", hasta: "2026-11-08", carga: 213, cargaAntes: 250, talla: "A" },
      { n: 8, desde: "2026-11-09", hasta: "2026-11-15", carga: 149, cargaAntes: 175, talla: "B", nota: "DESCARGA, no se negocia. Noviembre es su mes de parón histórico" },
      { n: 9, desde: "2026-11-16", hasta: "2026-11-22", carga: 238, cargaAntes: 280, talla: "A" },
      { n: 10, desde: "2026-11-23", hasta: "2026-11-29", carga: 268, cargaAntes: 315, talla: "A", nota: "Analíticas: martes y miércoles sin intensidad", notaFecha: "22-nov (Carlos, pase del domingo): el test se va a la semana 12, la de descarga, para llegar fresco. Lunes 23 descanso —la 9 cerró al 109 % con la VFC en 58 y el reposo en 50—, así que los 268 obligan a usar el sábado. Martes y miércoles lisos por las analíticas; el Techo sube a 210 W y va el jueves, DESPUÉS de la analítica" },
      { n: 11, desde: "2026-11-30", hasta: "2026-12-06", carga: 302, cargaAntes: 355, talla: "A", nota: "Primera carrera (miércoles, en el simulador) en lugar del día de intensidad", notaFecha: "29-nov (Carlos, revisión de la semana 10, opción B): bloque 1 de 3 meses con una carrera por semana; finde libre" },
      { n: 12, desde: "2026-12-07", hasta: "2026-12-13", carga: 213, cargaAntes: 250, talla: "A", nota: "DESCARGA + SEGUNDO TEST DE FTP. No se negocia la descarga. Talla A escalada a la baja, no B: a este nivel la B se queda corta", notaFecha: "22-nov: el test se trae aquí desde la semana 10. Se hace al principio de la semana y con dos noches de 6 h o más detrás; si no, se mueve dentro de la propia semana" },
      { n: 13, desde: "2026-12-14", hasta: "2026-12-20", carga: 340, cargaAntes: 400, talla: "A", nota: "Crucero: tres semanas y la cuarta de descarga" },
    ],

    /* ---------- EL BOLSILLO DE LA SEMANA  ·  24-sep-2026 ----------
       El plan deja de decir qué día toca cada cosa. Dice qué BLOQUES tiene la
       semana y cuánto pesa cada uno; los días los pone Carlos.

       Motivo suyo: «tú propones los bloques —fuerza, caminar, bici indoor y la
       salida outdoor larga— y yo la distribuyo según mi agenda. Esto me cubre
       si me llaman para hacer una ruta entre diario, un día tengo médico y no
       puedo entrenar, pasando ese día a descanso».

       LA IDEA QUE LO ORDENA: el objetivo no es un techo, es una lista de la
       compra. Los bloques de bici son los que son; lo que haga ADEMÁS —pasear
       con su pareja, una tarde larga por Madrid— no descuenta de ellos. Así
       pasear no puede quitarle bici, que era todo el miedo.

       Y esto es además la regla 3 de la rampa, la que estaba escrita arriba con
       un «OJO: esto último está sin implementar»: las sesiones se escalan desde
       el objetivo de la semana. */
    bolsillo: {
      /* 85 % bici, 15 % caminar. Antes era 78/22. Decisión suya: caminar va a
         salir de sobra como paseo de ocio, no hace falta mandarlo. */
      cuota: { bici: 0.85, caminar: 0.15 },
      /* 4-oct-2026: desde la semana 3 no se programa caminar; todo el presupuesto
         es bici. Las semanas anteriores siguen con su 85/15 (no se reescriben). */
      cuotaDesde: { "2026-10-05": { bici: 1, caminar: 0 } },
      /* ---------- EL BLOQUE LARGO  ·  medido el 24-sep-2026 ----------
         Carlos: «el bloque outdoor largo ha de ser de x carga y eso supone x
         minutos de ruta con desnivel, x minutos de ruta media y x minutos en
         bici, y me adapto a eso». Y luego: «estoy de acuerdo con que salida de 6
         horas igual vale más, hay que determinar bien ese número». Las dos veces
         tenía razón.

         LO QUE SE MIDIÓ. Sus propias salidas de 2,5 h o más del histórico
         (2021-10 a 2025-09) con el `esfuerzo` del reloj: 74 a pie y 139 en bici.
         Se parten por DESNIVEL POR HORA, que es lo que de verdad manda, y de cada
         tramo se toma la MEDIANA de sus puntos/hora. No hay modelo ni ajuste: son
         sus propios días. Se descartó un registro roto (21-sep-2024: 7,3 h y 30
         puntos, pulso mal grabado).

         POR QUÉ EL 14,2 ESTABA MAL. Era la mediana de TODAS sus caminatas, y esa
         la mandan 219 paseos de menos de una hora a 14,1 p/h. Las salidas largas
         van a 18,2 y las de montaña a 26,1. El 25,3 medido la semana del 18 de
         septiembre se pasaba por lo contrario: paseos cortos con corticoide. Los
         dos eran un número plano para algo que no es plano.

         LO QUE MANDA ES EL DESNIVEL, NO LAS HORAS. A pie, seis horas de llano
         pagan 64 puntos y tres de montaña pagan 78. Andar más por lo plano casi
         no suma; subir sí.

         PRIMERO SE PROBARON LAS DOS VARIABLES por separado —esfuerzo = 9,5 x horas
         + 8,0 por cada 100 m— pero eso daba salidas de media hora con 1.000 m de
         desnivel en las semanas bajas, que no existen. Con el desnivel POR HORA
         cada modo es un ritmo plano y el disparate desaparece.

         LO FLOJO, Y HAY QUE DECIRLO: «A pie, montaña» sale de 12 salidas y su
         cuartil alto está en 38, o sea que la horquilla es ancha. VOLVER A MEDIRLO
         en cuanto registre tres o cuatro salidas nuevas. */
      largo: {
        cuota: 0.30,       // trozo del presupuesto de bici que se le propone
        min: 60, max: 240,
        topeHoras: 6,      // suyo: «las rutas más duras serán de 6 horas, 7 como mucho»
        /* `ph` son puntos por hora MEDIDOS; `muestra` el número de salidas; `mh` el
           desnivel por hora que define el tramo, que es lo que separa un modo de otro. */
        modos: [
          { id: "pie-llano",   fam: "pie",  n: "A pie, llano",              ph: 10.7, mh: "menos de 60 m/h",  muestra: 14 },
          { id: "pie-medio",   fam: "pie",  n: "A pie, media montaña",      ph: 18.2, mh: "60 a 200 m/h",     muestra: 48 },
          { id: "pie-monte",   fam: "pie",  n: "A pie, montaña",            ph: 26.1, mh: "más de 200 m/h",   muestra: 12 },
          { id: "bici-llano",  fam: "bici", n: "En bici, llano u ondulado", ph: 35.1, mh: "menos de 200 m/h", muestra: 60 },
          { id: "bici-desn",   fam: "bici", n: "En bici, con desnivel",     ph: 45.2, mh: "200 a 300 m/h",    muestra: 57 },
          { id: "bici-puerto", fam: "bici", n: "En bici, con puerto",       ph: 55.1, mh: "más de 300 m/h",   muestra: 22 },
          /* SIN SALIDA. Carlos: «un viaje, una boda… hay que repartir la carga en
             los cinco días de diario, aunque salgan 3 horas al día de rodillo, lo
             haré». El bloque largo no desaparece: se vuelve rodillo largo —«1
             largo outdoor o indoor», palabras suyas— y la semana conserva sus
             seis bloques de bici en vez de engordar cinco. */
          { id: "rodillo", fam: "rodillo", n: "Sin salida: rodillo largo",  ph: 45,   mh: "en casa",          muestra: 39, topeHoras: 3 },
          /* NI SALIDA NI RODILLO LARGO · añadido el 24-sep-2026 a petición suya:
             «hay la opción sin salida: rodillo largo, pero no hay sin salida: sin
             entreno, que pasa esa carga a la semana». Tenía razón, faltaba. Aquí
             no hay bloque largo de ninguna clase: todo el presupuesto de bici se
             reparte entre los rodillos de diario. Es el caso del viaje o la boda
             en el que tampoco quiere meterse tres horas de rodillo el sábado. */
          { id: "nada",    fam: null,      n: "Sin salida: reparto en la semana", ph: 0, mh: "todo a los rodillos", muestra: 0 }
        ],
        pordefecto: "bici-llano"
      },
      /* `suelo`: si lo que sobra no llega al bloque mínimo pero pasa de esto, se
         hace UN bloque corto en vez de perderlo. Carlos lo vio probando la semana
         del 28: con dos horas de puerto sobraban 35 minutos y desaparecían.
         `max` sube a 180 porque sin salida los cinco rodillos se van a las tres
         horas en las semanas altas, y él lo aceptó expresamente. */
      rodillo: { n: 5, min: 45, max: 180, suelo: 30,
        /* 4-oct-2026: desde la semana 3 el mínimo es 40'. Carlos quiere 5 sesiones de
           bici (4 rodillos + salida); con 162 y la salida de 1 h, a 45' solo cabían 3.
           POR FECHA: bajarlo para todas rehízo la semana 2 ya hecha (2×65' → 3×45'). */
        minDesde: { "2026-10-05": 40 } },
      caminata: { n: 3, min: 30, max: 75 },
      /* La fuerza no lleva precio: el cumplimiento se cuenta por BLOQUES
         hechos, no por puntos, así que saltársela cuenta igual que saltarse una
         salida de bici sin necesidad de ponerle un número. Sus 23 puntos reales
         medidos viven en la carga activa, que es donde está el cansancio. */
      /* 25-sep-2026: 30 y no 45. Norma de Carlos (24-sep): «las sesiones de
         fuerza las prefiero de 25-30 minutos máximo siempre». */
      fuerza: { n: 3, min: 30, nombres: ["Fuerza A", "Fuerza B", "Fuerza C"] },
      /* 27-oct-2026, decidido por Carlos: la fuerza va pegada a la bici, de lunes
         a viernes, 15 minutos, y las tres rutinas se TURNAN sin reiniciar cada
         semana (… A, B y la siguiente sigue por C). La semana del 2-nov abre
         con C; las demás siguen la cuenta por semanas de calendario.
         POR FECHA, como el rodillo: las semanas ya pasadas no se rehacen. */
      /* 27-oct-2026 (Carlos): en la semana 6 la A del miércoles y la B del viernes
         ya son las rutinas nuevas de 15'. Como la última es la B, la semana del
         2-nov abre con la C para que el turno siga sin saltos. */
      fuerzaDesde: { "2026-10-26": { min: 15 },
                     "2026-11-02": { n: 5, min: 15, diaria: true,
        turno: ["Fuerza C", "Fuerza A", "Fuerza B"] },
                     /* 19-nov-2026, Carlos: un grupo por día con 6 series y 2-3 de
                        pierna o core, SIN DÍAS FIJOS (el orden es sólo sugerencia;
                        cualquier bloque da por hecha la fuerza del día). Tríceps
                        el último, para no llegar con el brazo cansado a pecho u hombro. */
                     "2026-11-23": { n: 5, min: 20, diaria: true,
        turno: ["Fuerza Pecho", "Fuerza Dorsal", "Fuerza Hombro", "Fuerza Bíceps", "Fuerza Tríceps"] } },
      textos: {
        largo: "Salida larga",
        rodillo: "Bici Z2 en rodillo",
        caminata: "Caminar a buen paso"
      }
    },

    /* ---------- las tallas de semana ----------
       Los días van con el número de getDay(): 1 lunes … 6 sábado, 0 domingo. */
    plantillas: {
      R: {
        nombre: "Reactivación",
        pie: "Movimiento diario con el corticoide encima. Ritmo de poder hablar, siempre.",
        dias: {
          1: [{ t: "Fuerza A, media carga", min: 30 }, { t: "Caminar", min: 30 }],
          2: [{ t: "Bici muy suave, por debajo de 120 ppm", min: 40 }],
          3: [{ t: "Caminar", min: 55 }],
          4: [{ t: "Fuerza B, media carga", min: 30 }, { t: "Caminar", min: 30 }],
          5: [{ t: "Bici suave", min: 45 }],
          6: [{ t: "Caminar", min: 65 }],
          0: [{ t: "Descanso, o paseo corto", min: 30 }]
        }
      },
      A: {
        nombre: "Semana A",
        pie: "La normal. De lunes a viernes en casa y en el barrio; un solo día grande el fin de semana.",
        dias: {
          1: [{ t: "Fuerza A", min: 45 }, { t: "Caminar", min: 45 }],
          2: [{ t: "Bici Z2, 120-135 ppm", min: 75 }],
          3: [{ t: "Caminar a buen paso", min: 60 }, { t: "Movilidad de cuello y mandíbula", min: 15 }],
          4: [{ t: "Fuerza B", min: 45 }, { t: "Bici suave", min: 40 }],
          5: [{ t: "Bici Z2 larga", min: 90 }],
          6: [{ t: "DIA_GRANDE", min: 0 }],
          0: [{ t: "DIA_GRANDE", min: 0 }]
        }
      },
      B: {
        nombre: "Semana B, descarga",
        pie: "Un 35 % menos y sin intensidad. La descarga no es opcional: es lo que faltaba en 2025.",
        dias: {
          1: [{ t: "Fuerza A, sin subir peso", min: 35 }, { t: "Caminar", min: 30 }],
          2: [{ t: "Bici Z2 corta", min: 50 }],
          3: [{ t: "Caminar", min: 45 }],
          4: [{ t: "Fuerza B, sin subir peso", min: 35 }],
          5: [{ t: "Bici suave", min: 45 }],
          6: [{ t: "Salida suave", min: 90 }],
          0: [{ t: "Descanso", min: 0 }]
        }
      },
      S: {
        nombre: "Semana S, supervivencia",
        pie: "El suelo: tres sesiones de 40 minutos. No se negocia hacia abajo y no se compensa después.",
        dias: {
          1: [{ t: "Fuerza", min: 40 }],
          2: [],
          3: [{ t: "Bici Z2", min: 40 }],
          4: [],
          5: [{ t: "Caminar", min: 40 }],
          6: [],
          0: []
        }
      }
    },

    /* Semana 1 entera a pie: da tiempo a montar la habitación del rodillo.
       La fuerza se queda —es en casa y es lo que frena la pérdida de músculo
       con el corticoide—. La bici entra en la semana 2, el martes 29.
       Estas líneas mandan sobre la plantilla de la semana. */
    excepciones: {
      "2026-09-18": [{ t: "Caminar llano, a ritmo de poder hablar", min: 45 }],
      "2026-09-19": [{ t: "Caminar", min: 50 }, { t: "Movilidad de cuello y mandíbula", min: 10 }],
      "2026-09-20": [{ t: "Caminar suave", min: 60 }],
      "2026-09-21": [{ t: "Fuerza A, media carga", min: 30 }, { t: "Caminar", min: 30 }],
      "2026-09-22": [{ t: "Caminar a buen paso", min: 50 }],
      "2026-09-23": [{ t: "Caminar", min: 55 }, { t: "Movilidad de cuello y mandíbula", min: 10 }],
      "2026-09-24": [{ t: "Fuerza B, media carga", min: 30 }, { t: "Caminar", min: 30 }],
      "2026-09-25": [{ t: "Caminar a buen paso", min: 55 }],
      "2026-09-26": [{ t: "Caminar", min: 65 }],
      "2026-09-27": [{ t: "Descanso, o paseo corto", min: 30 }]
    },

    /* LA SALIDA LARGA DEL FIN DE SEMANA NO SE PROGRAMA.
       Carlos, 23-sep-2026: «la actividad larga tampoco va a seguir un plan fijo…
       pueden ser 4 seguidas de montaña, alternancia, solo bici. Depende de los
       planes que aparezcan. Igual un día sale un fin de semana en montaña y se
       hacen dos rutas. Lo único es controlar si superamos los umbrales
       permisibles y adaptar el domingo el plan a lo que se ha hecho».
       Aquí NO hay calendario: hay una orientación de lo que es razonable en cada
       fase, y unos umbrales que deciden qué pasa la semana siguiente. */
    salidaLarga: {
      texto: "Salida larga, la que surja",
      /* RETIRADO el 24-sep-2026: `programada: false` y `fueraDeCarga: true`.
         Nadie los leía y decían lo contrario de lo que hace el código. La salida
         ahora es un bloque del bolsillo, se declara (modo y horas) y se paga con
         los ritmos medidos de `bolsillo.largo.formula`. */
      /* Orientación, NO instrucción: lo que el cuerpo aguanta bien en cada tramo
         de la rampa. Si un fin de semana sale otra cosa, sale otra cosa. */
      orientacion: [
        { hasta: 4,  texto: "ahora mismo: monte de 8-10 km, o bici llana de 30-40" },
        { hasta: 8,  texto: "monte de 12-14 km, o bici de 45-55" },
        { hasta: 16, texto: "monte de 15-18 km, o bici de 60-70" },
        { hasta: 24, texto: "monte de 18-22 km, o bici de 70-85" },
        { hasta: 99, texto: "monte de 20-25 km, o bici de 80-100" }
      ],
      /* LOS UMBRALES SE MIRAN SOBRE EL FIN DE SEMANA ENTERO, no sobre un día:
         un finde de monte con dos rutas cuenta como una sola cosa. */
      sobre: "fin de semana completo",
      /* UMBRALES RETIRADOS · 24-sep-2026. Nunca llegaron a implementarse —solo
         estaban escritos— y menos mal: se pensaron cuando la salida quedaba
         FUERA del presupuesto. Ahora el propio plan pide 101 puntos de salida en
         la semana 13 y 158 en la 23, así que estos cortes disparían «se fue de
         madre» por hacer justo lo que la app manda. Se quedan como DATO
         histórico de la medición de VFC, que sigue siendo válida. */
      umbralesRetirados: [
        { hasta: 100,  fue: "tranquilo",
          reaccion: "nada", texto: "Fin de semana tranquilo. La semana que viene sigue la rampa." },
        { hasta: 150,  fue: "se notó",
          reaccion: "no_sube", texto: "Se notó. La semana que viene repite el objetivo de esta, no sube." },
        { hasta: 99999, fue: "se fue de madre",
          reaccion: "baja_25", texto: "Eso se fue de madre. La semana que viene baja un 25 % y sin intensidad." }
      ],
      /* DE DÓNDE SALEN ESOS CORTES, Y HASTA DÓNDE VALEN.
         De 117 salidas largas suyas (2 h o más), midiendo la VFC de las dos
         noches siguientes contra la media de los siete días anteriores:
             menos de 100 puntos .... +2,6 %   (65 salidas)
             100 a 150 .............. -0,4 %   (37 salidas)
             más de 150 ............. -2,0 %   (15 salidas)
         La media se mueve limpiamente. La PROBABILIDAD de un bajón NO: una caída
         de más del 5 % sale en el 26-27 % de las salidas en las tres franjas por
         igual. Por eso dispara la carga, que se mide sin ruido, y no la VFC.
         El pulso en reposo no sirve para esto: no se mueve (±0,3 ppm).

         PROVISIONALES, y conviene saber por qué: esos cortes están medidos POR
         DÍA, y aquí se aplican al FIN DE SEMANA ENTERO. No se pudo medir sobre
         findes porque en los 400 días de registro casi no hay: la mediana de sus
         fines de semana es 23 puntos y el máximo 127, o sea que el tramo rojo no
         se habría disparado ni una vez. Su entrenamiento de 2025-2026 fue rodillo
         entre semana, no salidas. En cuanto haya diez fines de semana con salida
         de verdad, estos números se vuelven a sacar de sus propios datos. */
      recalibrar: { cuando: "10 fines de semana con salida registrada", desde: "2026-09-28" },
      /* La VFC CONFIRMA, no dispara: media de 4 noches contra la de 14. Si la
         carga dice verde pero el cuerpo lleva cuatro días diciendo que no, se
         aplica el tramo siguiente. Dos señales independientes y manda la fiable. */
      confirmacionVfc: { noches: 4, contra: 14, caida: 0.06 },
      referencias: [
        "Montaña 9 km / 300 m ....... unos 43 puntos",
        "Bici 35 km tranquila ....... unos 82",
        "Bici 65 km a ritmo ......... unos 153",
        "30 km y 1.137 m (jun-2025) . tramo rojo"
      ]
    },

    /* Lo que queda de `diaGrande` es solo lo que la app pinta: la imagen del fin
       de semana, el aviso de seguridad y los minutos que se le suponen cuando no
       hay nada registrado. Las listas de montaña y bici se quedan como referencia
       histórica, pero YA NO PRESCRIBEN NADA: ver `salidaLarga`. */
    diaGrande: {
      montana: [
        { hasta: 4,  texto: "Montaña: 8-10 km y 250-350 m" },
        { hasta: 8,  texto: "Montaña: 12-14 km y 450-600 m" },
        { hasta: 16, texto: "Montaña: 15-18 km y 700-800 m" },
        { hasta: 24, texto: "Montaña: 18-22 km y 900-1.100 m" },
        { hasta: 99, texto: "Montaña: 20-25 km y 1.000-1.200 m" }
      ],
      bici: [
        { hasta: 4,  texto: "Bici: 30-40 km llanos, acompañado" },
        { hasta: 8,  texto: "Bici: 45-55 km con algún repecho" },
        { hasta: 16, texto: "Bici: 60-70 km rodadores" },
        { hasta: 24, texto: "Bici: 70-85 km con puerto suave" },
        { hasta: 99, texto: "Bici: 80-100 km con desnivel" }
      ],
      /* Cuánto pesa el día grande dentro de la semana, en minutos. Hace falta
         para repartir el objetivo de carga por días: el día grande es él solo
         casi un tercio de la semana, y sin esto el sábado por la mañana
         parecería que vas cortísimo cuando vas perfecto. */
      minutos: 180,
      aviso: "Se sale con Balance positivo. En montaña, bastones y acompañado; en bici, nunca solo.",
      imagenes: { montana: "iconos/khb/11-montana.webp", bici: "iconos/khb/10-bici.webp" }
    },

    /* ---------- lo que se teclea ---------- */
    medidas: [
      /* 29-oct-2026 (Carlos): de sábado a viernes, con un significado por día —
         lunes lo que ha subido el fin de semana, miércoles la recuperación y
         viernes el «peso limpio», sin agua retenida, que es el nuevo punto de
         partida de la semana (salvo que haya «Comí distinto» el miércoles o el
         jueves, en cuyo caso sigue siendo el punto limpio pero con ese
         comentario de contexto). */
      { id: "peso",    nombre: "Peso",       unidad: "kg",   paso: 0.1, min: 35, max: 250,
        /* 6-nov-2026 (Carlos): «voy a medir el peso cada mañana al levantarme,
           pero solo peso e IMC». De lunes-miércoles-viernes a todos los días;
           el viernes sigue siendo el peso limpio de referencia. */
        dias: [0, 1, 2, 3, 4, 5, 6], diasFijos: [0, 1, 2, 3, 4, 5, 6], ultimo: true,
        ayuda: "Cada mañana al despertar, tras orinar, antes de beber o comer, desnudo. Nunca después de entrenar. " +
               "Se lee con la media de 7 días, no día a día: el lunes suele salir lo que ha subido el fin de semana, " +
               "y el viernes es el peso limpio, el nuevo punto de partida de la semana. " +
               "Lo que escribas aquí es para verlo mientras llega: cuando el dato baje de intervals, manda el suyo." },
      { id: "cintura", nombre: "Cintura",    unidad: "cm",   paso: 0.5, min: 50, max: 180,
        dias: [5], ayuda: "De pie, en ayunas, al final de una espiración normal, a la altura del ombligo. La cinta apoyada, sin apretar. Mide dos veces y quédate con la que se repita. Viernes, con el peso limpio." },
      { id: "cuello",  nombre: "Cuello",     unidad: "cm",   paso: 0.5, min: 25, max: 60,
        dias: [5], ayuda: "Justo debajo de la nuez, con la cinta un poco inclinada hacia abajo por delante. Con cuello y cintura sale el porcentaje de grasa por cinta, que no se mueve con la hidratación." },
      /* Las de arriba salen el día que tocan; cualquier otra se anota con
         «Anotar otra medida», porque la fecha manda sobre el día de la semana. */
      /* 29-oct-2026 (Carlos): de diaria a martes y jueves. */
      { id: "sistolica",  nombre: "T. alta", unidad: "mmHg", paso: 1, min: 60, max: 260,
        dias: [2, 4], guia: "tension",   // martes y jueves desde el 29-oct-2026; llega sola del tensiómetro
        ayuda: "La alta es la SISTÓLICA, el número grande del tensiómetro. Los corticoides la suben." },
      { id: "diastolica", nombre: "T. baja", unidad: "mmHg", paso: 1, min: 30, max: 160,
        dias: [2, 4], guia: "tension",   // martes y jueves desde el 29-oct-2026; llega sola del tensiómetro
        ayuda: "La baja es la DIASTÓLICA, el segundo número." },
      { id: "pulso",   nombre: "Pulso",      unidad: "ppm",  paso: 1, min: 30, max: 200,
        dias: [2, 4], guia: "tension",   // martes y jueves desde el 29-oct-2026; llega sola del tensiómetro
        ayuda: "El que marca el tensiómetro en esa misma medida. Sirve de contraste con el pulso en reposo del reloj." },
      /* LO QUE EL RELOJ MIDE DE NOCHE Y NO LLEGA SOLO  ·  9-oct-2026.
         Carlos: «lo puedo meter a mano, sin problema… se hace mientras se anotan
         medidas de cuerpo». El oxígeno y la respiración sólo bajan con la
         exportación de Garmin, cada mucho; para un aviso de que algo se incuba
         hacen falta cada mañana. Los tres de la pantalla de Garmin Connect. */
      { id: "spo2_noche", nombre: "SpO2 noche", unidad: "%", paso: 1, min: 70, max: 100,
        dias: [0, 1, 2, 3, 4, 5, 6], desde: "2026-10-09",
        ayuda: "La media de la noche de «Pulsioximetría» en Garmin Connect. El de muñeca es aproximado: lo que cuenta es la tendencia, no un número suelto." },
      { id: "resp_sueno", nombre: "Respiración durmiendo", unidad: "rpm", paso: 1, min: 5, max: 40,
        dias: [0, 1, 2, 3, 4, 5, 6], desde: "2026-10-09",
        ayuda: "Respiraciones por minuto, la media mientras dormías (Garmin Connect → Respiración). Sube unos días antes de ponerte malo." },
      /* 19-oct-2026 (Carlos): «hay que anotar la media despierto del día
         anterior, no del poco rato que llevamos despiertos cuando despertamos».
         Se teclea por la mañana, pero el número es el de AYER. La historia lo
         pinta en el día de ayer (desde lo tecleado el 20-oct). */
      { id: "resp_despierto", nombre: "Respiración despierto (día anterior)", unidad: "rpm", paso: 1, min: 5, max: 40,
        dias: [0, 1, 2, 3, 4, 5, 6], desde: "2026-10-09",
        ayuda: "La media despierto de AYER, día completo: en Garmin Connect → Respiración, vuelve al día anterior. La de hoy, recién levantado, es solo de un rato y no vale." },
      /* ESTRÉS DURMIENDO Y PULSO MÍNIMO  ·  10-oct-2026. Medido con su histórico:
         en la gripe A (2-mar-2023) y en el covid (17-jun-2024) fueron las dos
         señales que saltaron la primera noche, y la respiración y el oxígeno no se
         movieron. Se pensó apuntarlos a mano, pero Carlos no los encuentra en
         Garmin Connect, así que NO hay casilla: el aviso M12 los lee de lo que
         trae la exportación de Garmin (`sueno_estres`, `pulso_min`) y, si algún
         día llegan solos cada noche, entrarán por ahí sin tocar nada más. */
      /* EL ECG DE LA MAÑANA  ·  28-sep-2026. Con la Polar H10 y la app ECG
         Analysis; el primer mes a diario para tener línea base, después lunes,
         miércoles y viernes. No se teclea: el programa del portátil
         (recoger-ecg.py) lo saca del correo y lo sube a datos/ecg.json, y la
         casilla se marca sola cuando llega. */
      /* 29-oct-2026 (Carlos): el miércoles ya no pide un ECG aparte — la prueba
         ortostática de ese día acaba con 3 minutos sentado que cuentan como el
         ECG del día (ver recoger-ecg.py, menu-semanal-datos). Por eso el
         miércoles sale de esta lista: solo lunes y viernes. */
      { id: "ecg", nombre: "ECG", unidad: "lpm", auto: "ecg", guia: "ecg",
        desde: "2026-09-28", diariaHasta: "2026-10-28", diasDespues: [1, 5],
        ayuda: "Al levantarte, sentado. Se marca solo cuando llega. Desde el 26-nov, con el simulador: lunes, miércoles y viernes, y cuando quieras si algo te ha podido afectar." },
      { id: "tobillo", nombre: "Tobillo",    unidad: "cm",   paso: 0.5, min: 15, max: 45,
        diariaHasta: "2026-09-28", diasDespues: [5],
        ayuda: "Mide retención de líquidos, no grasa. Justo por encima de los huesos del tobillo, siempre la MISMA pierna y por la mañana. Viernes, con el resto de medidas." },
      /* 29-oct-2026 (Carlos): «lo mido cuando mido lo demás, el viernes siempre;
         no tardo nada en medir dos cosas más ese día». De mensual (día 1) a
         semanal, el viernes, con cintura/cuello/tobillo — sigue siendo solo
         informativo, simplemente con más puntos en la serie. */
      { id: "brazo",   nombre: "Brazo",      unidad: "cm",   paso: 0.5, min: 15, max: 70,
        dias: [5], informativo: true, ayuda: "Solo informativo: se mueve 2-3 mm en semanas y la cinta tiene ±5 mm de error. Viernes, con el resto de medidas." },
      { id: "muslo",   nombre: "Muslo",      unidad: "cm",   paso: 0.5, min: 30, max: 90,
        dias: [5], informativo: true,
        ayuda: "Viernes, con el resto de medidas. Es donde vive el músculo del ciclista: si el peso baja y el muslo aguanta, vas bien; si bajan los dos, estás perdiendo músculo." },
      /* EL GEMELO  ·  añadido el 24-sep-2026. Idea suya: «cosas de ciclista».
         Mensual, como muslo y brazo. Pero con un matiz que los otros dos no
         tienen y que está escrito en la ayuda: el gemelo TAMBIÉN se hincha por
         retención de líquidos, que es justo lo que mide el tobillo. Un gemelo
         que sube no es músculo por sí solo: hay que leerlo contra el tobillo. */
      { id: "gemelo",  nombre: "Gemelo",     unidad: "cm",   paso: 0.5, min: 25, max: 55,
        dias: [5], informativo: true,
        ayuda: "Viernes, con el resto de medidas. De pie, peso en las dos piernas y músculo relajado —no de puntillas—, " +
               "por la parte más ancha, siempre la MISMA pierna (la del tobillo) y por la mañana. " +
               "Marca con boli dónde mides la primera vez: 2 cm arriba o abajo cambian más el número " +
               "que un mes de bici. OJO: el gemelo también se hincha por líquido. Se lee con el tobillo " +
               "al lado — sube el gemelo y el tobillo quieto: entrenamiento; suben los dos: líquido." },
      /* La báscula mide músculo, agua y masa ósea, pero intervals no los baja:
         de los 19 campos que devuelve no está ninguno de los tres. Así que el
         músculo se teclea a mano, mirando la app de Garmin el día que te pesas.
         Desde el 29-sep-2026 tocan los LUNES, con la cinta (lo decidió Carlos:
         «músculo, agua y masa ósea se miden los lunes, junto a las medidas de
         la cinta»). */
      /* 29-oct-2026 (Carlos): con la frecuencia de las pesadas, que ahora son
         lunes, miércoles y viernes (antes solo lunes). */
      /* 6-nov-2026 (Carlos): «no voy a actualizar masa muscular, ósea ni agua».
         Músculo, agua y masa ósea pierden su día: ya no salen en «Hoy toca
         medir» ni cuentan como pendientes. Siguen en «Las demás» por si algún
         día quiere anotarlos, y la historia que hay se conserva. */
      { id: "musculo", nombre: "Músculo", unidad: "kg", paso: 0.1, min: 15, max: 80,
        aMano: true, informativo: true,
        ayuda: "Lo mide tu báscula pero no llega a intervals, así que este es el único sitio donde puede entrar. " +
               "Sin día fijo: si algún día quieres anotarlo, míralo en la app de Garmin después de pesarte. " +
               "Con dos o tres por semana basta para ver si lo que pierdes es grasa o músculo." },
      { id: "agua", nombre: "Agua", unidad: "%", paso: 0.1, min: 25, max: 75,
        aMano: true, informativo: true,
        ayuda: "De la misma pantalla de Garmin que el músculo. Ojo con leerlo como un objetivo: sube cuando pierdes grasa, " +
               "pero también cuando retienes líquido, y con el corticoide te pueden estar pasando las dos cosas a la vez. " +
               "Por eso aquí no se pinta de color: es contexto para explicar el peso, no una meta." },
      /* LA GRASA, TAMBIÉN A MANO (23-sep-2026, Carlos: «tengo la opción de
         poner todas a mano menos grasa corporal, añádela»). Comprobado: se
         podían teclear doce medidas y ésta no estaba.
         Sigue bajando sola de intervals; esto es para el día que la báscula dé
         un número que no llegue, o para corregir el que llegó. Lo que escriba
         él manda sobre lo de intervals, como ya pasa con músculo, agua y ósea. */
      { id: "grasa", nombre: "Grasa corporal", unidad: "%", paso: 0.1, min: 5, max: 60,
        aMano: true, informativo: true,
        ayuda: "De la misma pantalla de Garmin que el músculo, el día que te peses. " +
               "Normalmente baja sola de intervals y no hace falta tocarla: esto es para el día " +
               "que no llegue o para corregirla. Y ojo el día que la masa ósea baile, porque " +
               "entonces el porcentaje de grasa de esa pesada tampoco vale." },
      { id: "hueso", nombre: "Masa ósea", unidad: "kg", paso: 0.1, min: 1, max: 8,
        aMano: true, informativo: true,
        ayuda: "Apenas se mueve en un adulto, así que vale de control de la propia báscula: si cambia mucho de un mes a otro, " +
               "lo que falla es la medición —pies mal colocados, humedad, hora distinta—, no tu esqueleto. " +
               "Y si ese día la ósea baila, el porcentaje de grasa de ese día tampoco vale." }
    ],

    /* ---------- el pase de la semana ----------
       La decisión del domingo, con sus umbrales a la vista. Se decide sobre la
       CARGA, no sobre las ganas; y las semanas con «criterio: asistencia» se
       juzgan por días movidos, porque su objetivo de carga no es exigible. */
    pase: {
      titulo: "El pase de la semana",
      umbrales: { subir: 0.95, repetir: 0.70, asistencia: 0.85 },
      veredictos: {
        pronto:  { n: "Todavía no", t: "No hay días suficientes para juzgar nada. Lo que se ve debajo es cómo va la semana, no una decisión." },
        subir:   { n: "Subir", t: "Semana cumplida. La que viene va según la rampa, sin adornos." },
        repetir: { n: "Repetir", t: "Por debajo del objetivo: se repite la misma carga en vez de subir. Subir sobre una semana incompleta es exactamente como se rompió 2025." },
        bajar:   { n: "Bajar", t: "Dos semanas seguidas por debajo del 70 %, o la salud manda: se baja un peldaño y se vuelve a construir desde ahí." },
        parar:   { n: "Semana en blanco", t: "Con lesión o enfermedad no se negocia la carga: se recupera y se retoma donde se dejó, sin intentar compensar." }
      },
      /* Cuánto avanza la rampa con cada veredicto, en peldaños. El lunes se
         aplica solo: si el pase dice repetir, se repite. 0 = sigue la rampa;
         -1 = se queda donde estaba; -2 = retrocede un peldaño. */
      desfases: { subir: 0, repetir: -1, bajar: -2, parar: -1, pronto: 0 },
      /* LO QUE SE DECIDIÓ EN LA REVISIÓN DEL DOMINGO, cuando no coincide con la
         cuenta. Clave: el lunes en que EMPIEZA la semana juzgada. La app aplica
         este veredicto en vez del calculado y añade el porqué al aviso.
         · 2026-12-07 (semana 12, descarga con resfriado): cerró en 201 de 213,
           el 94 %, un punto bajo el umbral. Revisión del 13-dic: se sube a la 13
           (340) repartida en lunes, martes, miércoles, viernes y domingo. */
      decididos: {
        "2026-12-07": { v: "subir", porque: "En la revisión del domingo 13 se decidió subir igualmente: era la descarga, con un resfriado en medio, y se quedó a un punto del 95 %." }
      },
      avisoAplicado: {
        subir:   "Semana cumplida. Esta sube según la rampa.",
        repetir: "La semana anterior se quedó corta, así que ésta repite la misma carga en vez de subir.",
        bajar:   "Dos semanas seguidas por debajo del 70 %: se ha bajado un peldaño y se vuelve a construir desde ahí.",
        parar:   "La semana anterior fue en blanco por salud. Se retoma donde estaba, sin compensar lo perdido."
      },
      /* El color de la fila «Carga de la semana». No es una dirección: es
         acercarse al objetivo. Pasarse mucho tampoco es bueno —así se rompió
         2025—, por eso el exceso tiene color propio y no verde. Se compara
         contra el objetivo PRORRATEADO por los días transcurridos: el martes
         llevas dos séptimos, y eso no es ir mal. */
      colorCarga: { exceso: 1.15, bien: 0.95, flojo: 0.70 },
      pesoObjetivo: [-0.5, -0.3],
      nota: "El pase mira cinco cosas y ninguna más: carga, cumplimiento, peso, recuperación y lo que dijeron tus observaciones."
    },

    /* ---------- lo que el reloj no puede medir ----------
       Familias de sesión que no generan actividad registrada: por mucho que
       esperes, nunca se van a marcar solas. Para éstas la casilla es la única
       fuente, así que no se ofrece «que decida el reloj» —sería dejarlas sin
       decidir para siempre— y la ayuda lo dice. */
    familiasSinReloj: ["movilidad"],
    textoSinReloj: "El reloj no mide esto: la marcas tú cuando la hagas.",

    /* ---------- guías de sesión ----------
       Sesiones que no se explican solas y piden pauta. Se enganchan por texto:
       si el nombre de la sesión contiene «patron», sale el botón de la guía. */
    guiasSesion: [
      {
        id: "cuello",
        patron: "movilidad",
        titulo: "Movilidad de cuello y mandíbula",
        minutos: 15,
        entrada: "Quince minutos, sentado y sin prisa. Todo despacio: aquí el rango no se gana forzando, " +
                 "se gana repitiendo. Validada por tu fisio el 18 de septiembre.",
        reglas: [
          "Hasta notar <b>tensión, nunca dolor</b>. El dolor no abre rango, lo cierra.",
          "Nada de círculos completos de cabeza ni de dejarla caer hacia atrás.",
          "Respirando por la nariz, sin apneas.",
          "<b>Si aparece mareo o inestabilidad, se para</b>, te sientas y lo marcas en las observaciones del día."
        ],
        bloques: [
          { n: "1. Respirar y colocarse", min: 2, pasos: [
            "Sentado, espalda apoyada, pies en el suelo.",
            "Seis respiraciones lentas por la nariz, soltando el aire el doble de largo.",
            "Barbilla ligeramente metida y coronilla larga, como si tiraran de ti hacia arriba." ] },
          { n: "2. Retracción cervical", min: 2, pasos: [
            "Sin mover la cabeza arriba o abajo, lleva la barbilla atrás —doble papada a propósito—.",
            "Mantén 3 segundos y suelta. <b>10 repeticiones.</b>",
            "Es el ejercicio que más corrige la cabeza adelantada de estar sentado." ] },
          { n: "3. Rotaciones", min: 3, pasos: [
            "Gira despacio hacia un lado hasta notar tensión. Mantén 3-5 segundos y vuelve.",
            "<b>8 a cada lado</b>, alternando.",
            "La mirada acompaña al giro; no adelantes la barbilla." ] },
          { n: "4. Inclinación lateral", min: 3, pasos: [
            "Oreja hacia el hombro, sin subir el hombro.",
            "La mano del mismo lado, apoyada en la cabeza, solo pesa: no tira.",
            "<b>20-30 segundos por lado, dos veces cada uno.</b>" ] },
          { n: "5. Elevador de la escápula", min: 2, pasos: [
            "Gira la cabeza 45° y mira hacia la axila contraria.",
            "Mano en la nuca, peso suave. <b>20-30 segundos por lado.</b>",
            "Es el músculo que se carga con el ordenador y con el manillar." ] },
          { n: "6. Mandíbula", min: 3, pasos: [
            "Punta de la lengua en el paladar, justo detrás de los dientes de arriba: abre y cierra " +
            "despacio sin despegarla. <b>10 repeticiones.</b>",
            "Masajea con dos dedos, en círculos, los maseteros —el músculo que se marca al apretar— " +
            "y las sienes. <b>60-90 segundos.</b>",
            "Termina con la boca entreabierta y la lengua suelta, 20 segundos. Ésa es la posición de " +
            "descanso: los dientes no se tocan." ] }
        ],
        calor: "Opcional, al terminar: calor húmedo (toalla templada o bolsa de semillas) 10 minutos en " +
               "mandíbula y sien. Templado, nunca quemando, y sin tapar el oído. Pendiente de confirmar " +
               "con la fisio el 7-oct. Frío solo si hay dolor agudo o inflamación.",
        fallos: "Ir deprisa y forzar el final del rango. Esto no es estirar a tope una vez por semana: " +
                "es poco y a menudo. Si un día solo te da para el bloque 2 y el 6, hazlos y marca la sesión."
      }
    ],

    /* ---------- observaciones del día ----------
       Van pegadas a las medidas, y se rellenan en un toque. No son un diario:
       son las RAZONES que explican por qué un día se sale de la raya, que es lo
       que falta cuando dentro de tres meses miras un bache y no sabes qué pasó.
       «efecto» dice qué hace cada una en el resto del sistema. */
    observaciones: {
      titulo: "¿Algo que haya afectado hoy?",
      pie: "Toca lo que aplique. Sin nada marcado se entiende que fue un día normal.",
      motivos: [
        { v: "lesion",    n: "Lesión: no entreno", efecto: "parar",
          ayuda: "Invalidante: hoy no hay sesión, ni rebajada." },
        { v: "lesionlim", n: "Lesión: limita",      efecto: "limitar",
          ayuda: "Limitante: se entrena, pero sin apretar y sin día grande." },
        { v: "enfermo",   n: "Enfermedad",    efecto: "parar" },
        { v: "dolor",     n: "Molestia",      efecto: "vigilar" },
        { v: "fatiga",    n: "Fatiga",        efecto: "vigilar" },
        { v: "malanoche", n: "Mala noche",    efecto: "vigilar" },
        { v: "animo",     n: "Ánimo bajo",    efecto: "vigilar" },
        { v: "trabajo",   n: "Trabajo",       efecto: "agenda" },
        { v: "compromiso",n: "Compromiso",    efecto: "agenda" },
        { v: "viaje",     n: "Viaje",         efecto: "agenda" },
        { v: "calor",     n: "Calor o frío",  efecto: "contexto" },
        { v: "seco",      n: "Deshidratado",  efecto: "medida",
          ayuda: "Marca la grasa de la báscula de hoy como poco fiable: con poca agua sale alta." },
        { v: "comida",    n: "Comí distinto", efecto: "contexto" }
      ],
      nota: { n: "Detalle, si hace falta", ph: "qué rodilla, qué viaje, qué pasó…" },
      textos: {
        parar: "Esto manda sobre el plan: hoy no se entrena, o se camina y ya está. Si sigue dos días, es dato para la consulta, no para la rampa.",
        limitar: "Se entrena, pero sin apretar: hoy nada de intensidad ni día grande. La sesión sale al 60 % del tiempo, o se cambia por caminar.",
        vigilar: "Anotado. Un día suelto no dice nada; dos seguidos bajan la intensidad de la semana.",
        agenda: "No es fisiología, es vida: sirve para el pase del domingo, para no confundir «no pude» con «no pude más»."
      }
    },

    /* ---------- tratamiento y tareas sueltas ---------- */
    tratamientos: [
      { id: "prednisona", nombre: "Prednisona de la mañana", desde: "2026-09-14", hasta: "2026-10-04",   // fin real el domingo 4-oct (Carlos, 1-oct); antes ponía el 28-sep
        ayuda: "Por la mañana; la segunda dosis a mediodía, nunca de noche. No interrumpir de golpe." }
    ],

    tareas: [
      { id: "ftp155", nombre: "Poner la FTP en 155 W en Zwift, Strava e intervals", limite: "2026-09-21",
        ayuda: "Con 200 W declarados, toda la carga del plan sale un 35-40 % baja." },
      { id: "cinta", nombre: "Tener a mano una cinta métrica de sastre", limite: "2026-09-21", ayuda: "" }
      /* «desde» es cuándo EMPIEZA a avisar, no cuándo se hace. Una tarea que
         asoma tres semanas antes deja de leerse mucho antes de vencer. */
      /* «test1» QUITADA el 2-oct-2026 (Carlos): «retira el aviso. En el pase del
         domingo 11 ya hablaremos de ello con una semana anticipada, no necesito
         tener un aviso más cada día». Además su límite (12-oct) estaba mal: el
         test iba el lunes 19-oct (movido del domingo 18 el 9-oct) y el 18-oct salió de la semana 5 sin fecha nueva (se decide en el pase del 25), y
         antes hay que hablar del visto bueno de cardiología para un esfuerzo
         máximo. */
    ],

    /* ---------- grasa estimada con la cinta ----------
       Fórmula de la Marina de EE. UU. en centímetros, para hombre:
         %grasa = 495 / (1,0324 − 0,19077·log10(cintura − cuello) + 0,15456·log10(altura)) − 450
       Error de un 3-4 % frente a un DEXA, pero ESTABLE: no depende de la hidratación,
       que es justo lo que estropea la impedancia de la báscula. */
    grasaCinta: { metodo: "navy", altura_cm: 182, sexo: "h",
      aviso: "Estimación por cinta, con 3-4 % de error. Vale para la tendencia, no como cifra exacta." },

    /* ---------- el semáforo ----------
       Autoriza o modifica la sesión, y cuando la rebaja ofrece la alternativa.
       Se calibra a mediados de octubre, con tres semanas limpias sin corticoide. */
    semaforo: {
      activo: true,
      desde: "2026-11-05",
      pendiente: "Relativo desde el 5-nov-2026: compara el balance de hoy con tu normal de 28 días, y las dos últimas noches. No usa la VFC.",
      estados: {
        verde:  { nombre: "Normal",   dice: "Adelante con lo de hoy" },
        ambar:  { nombre: "Suave",    dice: "Hoy no toca apretar",
                  ofrece: [
                    { t: "La misma sesión al 60 %", detalle: "sin intensidad", factor: 0.6 },
                    { t: "Cambiar la bici por una caminata", cambia: "Caminar a buen paso", factor: 0.7, soloSi: "bici" }
                  ] },
        rojo:   { nombre: "Descansa", dice: "Hoy no",
                  ofrece: [
                    { t: "Paseo de 20-30 minutos", cambia: "Paseo suave", min: 25 },
                    { t: "Descanso completo", descanso: true }
                  ],
                  nota: "Lo que no se hace no se recupera." },
        azul:   { nombre: "Sube",     dice: "Llevas días por debajo de tu forma",
                  ofrece: [
                    { t: "Un 10-15 % más de tiempo", factor: 1.12 }
                  ] }
      },

      /* EL PORQUÉ, EN DOS CIFRAS. Un semáforo que dice «Descansa» sin decir por
         qué se desobedece a la tercera vez. Son las dos que el propio plan nombra
         —«fatiga frente a forma, las dos últimas noches»— y NO la VFC: el 23-sep
         se midió en 117 salidas suyas que la VFC de después no distingue un paseo
         de una paliza (una caída de más del 5 % sale en el 26-27 % de las salidas
         en las tres franjas por igual). Sirve para confirmar con ventana larga,
         no para decidir un día. */
      razones: [
        { id: "balance", et: "Balance", ayuda: "Forma menos fatiga, igual que en Mi Estado. Debajo va TU NORMAL: la mediana de los últimos 28 días. El color lo decide la distancia entre los dos, no el número suelto." },
        { id: "noches",  et: "Dos noches",      ayuda: "Media de sueño de las dos últimas noches. Solo puede empeorar el color, nunca mejorarlo.", unidad: "h" }
      ],

      /* RELATIVO, NO ABSOLUTO  ·  5-nov-2026, v593.
         Primero se calibró con cortes fijos sacados de 32 días limpios. Duró una
         hora: el propio fichero ya avisaba de que caducaban, porque un balance de
         −15 con la forma en 20 es una paliza y con la forma en 60 no es nada. Si
         los cortes son fijos, hay que volver a tocarlos cada pocas semanas, y
         eso es justo lo que se muere.

         AHORA EL SEMÁFORO NO MIRA EL BALANCE: mira LA DISTANCIA entre el balance
         de hoy y TU NORMAL, que es la mediana de los últimos 28 días. Se mueve
         solo. Cuando la forma suba, la mediana sube con ella y los cortes siguen
         valiendo sin tocar nada.

         POR QUÉ 28 DÍAS Y NO 42. Medido con los dos: a 42 la referencia todavía
         arrastraba el septiembre sin entrenar y daba desvíos de −20 en días
         normales. A 28 la referencia se había puesto al día a mediados de
         octubre. Más corta aún se pegaría demasiado a la semana en curso y una
         semana dura se volvería «lo normal» en cuatro días.

         LOS CORTES, sobre el desvío. Salen del reparto de su propio último año
         (340 días con dato): rojo 14 %, ámbar 14 %, verde 51 %, azul 21 % — el
         azul sale alto porque incluye los meses parados, y ahí decir «estás por
         debajo de tu forma» es exactamente lo que pasaba.

         LA PRUEBA, sobre el mes limpio (5-oct → 5-nov): los cinco rojos caen el
         6, 7, 8, 9 y 10 de octubre, las cinco bicis seguidas que la revisión de
         la semana 3 señaló como pasada de rosca; el 5 y el 11 salen ámbar, a los
         lados; el resto verde, y dos azules el 19 y el 20, justo al salir de la
         descarga. Reparto del mes: 5 rojos, 2 ámbar, 23 verdes, 2 azules.

         LO QUE ESTO NO VE, y hay que saberlo: si el cansancio se instala despacio
         durante meses, la mediana baja con él y el semáforo lo da por normal.
         Eso no es trabajo del semáforo —que contesta «¿hoy puedo apretar?»— sino
         del pase del domingo y de los avisos M9 y M10, que miran la carga contra
         el objetivo y no contra la costumbre.

         De peor a mejor, y se para en el primero que cabe. */
      modo: "relativo",
      base: { ventana: 28, minimo: 21 },
      umbrales: [
        { hasta: -13,  estado: "rojo"  },
        { hasta: -7,   estado: "ambar" },
        { hasta: 6,    estado: "verde" },
        { hasta: null, estado: "azul"  }
      ],

      /* LAS DOS NOCHES SOLO PUEDEN EMPEORARLO, nunca mejorarlo: si la media de
         las dos últimas baja de aquí, el semáforo cae un escalón. 5,0 h es noche
         corta de verdad para él — en el mes limpio la mediana fue 6,0 h y solo
         dos noches bajaron de 5. Si se queda corto, este es el número que mover. */
      sueno_corto: 5.0,

      /* EL AZUL SE CALLA EN LAS SEMANAS DE DESCARGA. El azul es el único estado
         que AÑADE, y el apartado 8.1 del plan dice que el semáforo nunca añade.
         Medido: el 18-oct, en plena descarga, el desvío era +7 y habría pedido un
         12 % más de tiempo en la semana que el propio plan marca como «DESCARGA,
         no se negocia». Descansar no es una señal de que sobre margen: es el
         efecto buscado. En descarga, el azul se queda en verde. */
      azul_no_en_descarga: true,
      regla_consulta: "Un aviso de nivel Consulta baja el semáforo a ámbar y lo dice con esas palabras. Es la única conexión entre avisos y entrenamiento."
    },

    /* ---------- catálogo cerrado de avisos ----------
       Niveles: nota | atencion | consulta. Máximo dos a la vez, ordenados
       consulta → atencion → nota. Los umbrales viven AQUÍ, no en el código. */
    avisos: [
      { id: "M1", nivel: "atencion", titulo: "Cintura por encima de 102 cm", umbral: 102,
        texto: "Umbral de riesgo cardiometabólico muy aumentado para hombre (94 cm es el de riesgo aumentado). Es de lo que más mejora con el plan." },
      { id: "M2", nivel: "nota", titulo: "Cintura ÷ altura por encima de 0,50", umbral: 0.5,
        texto: "Por encima del umbral de riesgo bajo." },
      { id: "M3", nivel: "atencion", titulo: "Estás bajando demasiado rápido", umbral: 0.6,
        texto: "Más de 0,6 kg por semana dos semanas seguidas. En 2025, a 0,9 kg/semana, el 43 % de lo perdido no era grasa. Sube la proteína y no recortes la fuerza." },
      { id: "M4", nivel: "atencion", titulo: "El peso está volviendo", umbral: 2, semanas: 3,
        texto: "Dos kilos sobre tu mínimo de las últimas ocho semanas, sostenidos tres semanas. Es la forma que tuvo el desplome de 2025-2026." },
      { id: "M5", nivel: "nota", titulo: "Retención de líquidos", umbral: 0.7, dias: 3,
        texto: "El tobillo lleva tres días por encima de tu media. Con el corticoide es lo esperable; si no baja al terminar la pauta, es dato para la revisión." },
      { id: "M6", nivel: "consulta", titulo: "Tensión media alta", umbral_sis: 140, umbral_dia: 90, tomas: 5,
        texto: "No es un diagnóstico y los corticoides la suben por sí solos, pero es el dato que conviene llevar a la consulta." },
      { id: "M7", nivel: "consulta", titulo: "Una toma de tensión muy alta", umbral_sis: 180, umbral_dia: 110,
        texto: "Repite la toma tras cinco minutos sentado y en reposo. Si se confirma, se consulta sin esperar a la cita." },
      { id: "M8", nivel: "atencion", titulo: "El muslo está perdiendo", umbral: -1,
        texto: "Un centímetro o más con el peso bajando: parte de lo que pierdes es músculo. Revisa proteína y las dos sesiones de fuerza." },
      { id: "M9", nivel: "atencion", titulo: "Carga por debajo del objetivo", umbral: 0.7, semanas: 2,
        texto: "Vas camino de la segunda semana seguida por debajo del 70 %, y todavía quedan días para evitarlo. " +
               "Si se cierra así, el pase del domingo repetirá la semana en vez de subir.", requiere: "salud.json" },
      { id: "M10", nivel: "atencion", titulo: "Hueco de cuatro días", umbral: 4,
        texto: "Volver con la sesión que tocaba es lo que rompió 2025. Se retoma por la semana S —la de " +
               "supervivencia: tres sesiones de 40 minutos, sin salida— y desde ahí se sube.", requiere: "salud.json" },
      /* M11 «Pulso en reposo alto» QUITADO el 12-oct-2026 (Carlos: «lo quitamos»).
         Comparaba con la base de cuando estaba en forma (46,7 lpm) y saltaba con
         tres días algo altos sin estar malo; el pulso ya lo vigila el M12 contra
         sus 14 noches anteriores, junto con VFC, respiración y SpO2. */
      /* 9-oct-2026. Con la inmunosupresión y la neumonía de 2010 que tardó en
         verse, la señal que más vale: varias medidas de la noche torciéndose
         a la vez. Una sola no dice nada; dos durante dos noches, sí. */
      { id: "M12", nivel: "atencion", titulo: "Algo se puede estar incubando", noches: 2, senales: 2,
        fcr: 5, vfc: 0.85, resp: 1, spo2: 2, estres: 15, pmin: 4,
        texto: "Dos o más medidas de la noche se han torcido a la vez dos noches seguidas. No es un diagnóstico. " +
               "Si además notas fiebre, tos o un cansancio que no es el de entrenar, con tu medicación no se espera: se consulta.",
        requiere: "salud.json" }
    ],

    /* ---------- reglas que la pantalla enseña ---------- */
    suelo: "El día cuenta como cumplido si se hizo la sesión que tocaba.",
    textos: {
      sinSesion: "Hoy no toca nada. El descanso es parte del plan.",
      auto: "Se marca sola cuando la sesión llega del reloj.",
      fueraDePlan: "Fuera del plan: empieza el 18 de septiembre de 2026."
    }
  };

})(window);
