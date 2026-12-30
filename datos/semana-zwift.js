/* datos/semana-zwift.js - LO QUE HAY EN ZWIFT ESTA SEMANA.
   Lo escribe zwift/generar_zwift.py cada vez que se montan los KHB.
   Si `desde` es el de la semana en curso, El Plan usa ESTAS sesiones
   en vez de calcularlas con la formula del bolsillo: asi los bloques
   que ves y los ficheros que pedaleas son los mismos.
   Cada sesion lleva su PERFIL: una lista de tramos [segundos, % de
   FTP al empezar, % al acabar], para dibujarla como la dibuja Zwift.
   Desde el 16-nov-2026 la carga va con el FTP del test (182), no con
   el 155 declarado: el metro del dia es el FTP del dia. */
(function (global) {
  "use strict";
  var SEMANAS = [
    {
      "semana": 14,
      "nombre": "Crucero 2 de 3 · Navidad",
      "desde": "2026-12-21",
      "hasta": "2026-12-27",
      "generado": "2026-12-22",
      "total": 348,
      "sesiones": [
        {
          "id": "s14-1",
          "t": "Rodaje de base",
          "min": 100,
          "pts": 74,
          "fam": "bici",
          "largo": false,
          "hueco": 1,
          "ftp": 195,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              44,
              44
            ],
            [
              480,
              70,
              70
            ],
            [
              300,
              55,
              40
            ]
          ],
          "w": 136,
          "pct": 70,
          "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
          "pulso": "el pulso manda hasta 130",
          "nota": "Hoy, con la VFC recuperada (57). Liso, en la parte baja de tu Z2 (unos 130-136 W). En los primeros 20', si el pulso va mas de 5 por encima de lo normal a estos vatios (mas de 125), bajalo a suave y cortalo en 45'.",
          "dia": "2026-12-21",
          "corto": "Bici"
        },
        {
          "id": "s14-2",
          "t": "Carrera Amateur · Los Sanleonardos",
          "min": 60,
          "pts": 75,
          "fam": "bici",
          "largo": false,
          "hueco": 2,
          "ftp": 195,
          "perfil": [],
          "w": null,
          "pct": null,
          "persigue": "La carrera de la semana: sustituye a la sesión de intensidad o a la larga, y si llegas a tope a tu umbral te recalibra el FTP.",
          "pulso": "a tope en la subida: si el pulso de tus 5 minutos mas duros llega a 155, calibra",
          "nota": "La carrera de la semana. Los Sanleonardos desde Valsain (10 km, 330 m, rampas del 11 %): unos 30' de subida, mas que los 17 de Quebrantaherraduras, asi que tus 20' saldran enteros de subida. Calienta 10'. Sal a 195-200 W y aguanta parejo. Si fuiste a tope, el FTP sale del 95 % de tus mejores 20'; si no, no baja. Reposo en 52 o mas: a ritmo.",
          "dia": "2026-12-22",
          "corto": "🏁 Carrera"
        },
        {
          "id": "s14-3",
          "t": "Suave",
          "min": 55,
          "pts": 34,
          "fam": "bici",
          "largo": false,
          "hueco": 3,
          "ftp": 207,
          "perfil": [
            [
              480,
              40,
              63
            ],
            [
              540,
              63,
              63
            ],
            [
              60,
              63,
              63
            ],
            [
              540,
              63,
              63
            ],
            [
              60,
              63,
              63
            ],
            [
              540,
              63,
              63
            ],
            [
              60,
              63,
              63
            ],
            [
              540,
              63,
              63
            ],
            [
              60,
              63,
              63
            ],
            [
              120,
              63,
              63
            ],
            [
              300,
              63,
              40
            ]
          ],
          "w": 130,
          "pct": 63,
          "persigue": "Sumar tiempo en la bici recuperando, sin cansar.",
          "pulso": "por debajo de 120 ppm",
          "nota": "El dia despues de la carrera: muy suave, sin apretar nada. Solo soltar piernas.",
          "dia": "2026-12-23",
          "corto": "Bici"
        },
        {
          "id": "s14-4",
          "t": "Rodaje de Nochebuena",
          "min": 80,
          "pts": 56,
          "fam": "bici",
          "largo": false,
          "hueco": 4,
          "ftp": 207,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              60,
              44,
              44
            ],
            [
              540,
              68,
              68
            ],
            [
              60,
              68,
              68
            ],
            [
              300,
              55,
              40
            ]
          ],
          "w": 141,
          "pct": 68,
          "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
          "pulso": "el pulso manda hasta 128",
          "nota": "Por la mañana, antes de Nochebuena. Comodo, de soltar la carrera de ayer. Lleva 20' mas porque el 25 y el 26 son libres.",
          "dia": "2026-12-24",
          "corto": "Bici"
        },
        {
          "id": "s14-5",
          "t": "Largo variado",
          "min": 150,
          "pts": 109,
          "fam": "bici",
          "largo": true,
          "hueco": 5,
          "ftp": 207,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              480,
              61,
              61
            ],
            [
              120,
              71,
              71
            ],
            [
              900,
              66,
              66
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              600,
              63,
              63
            ],
            [
              120,
              68,
              68
            ],
            [
              600,
              63,
              63
            ],
            [
              120,
              68,
              68
            ],
            [
              900,
              66,
              66
            ],
            [
              600,
              55,
              40
            ]
          ],
          "w": 137,
          "pct": 66,
          "persigue": "La base de las dos horas, variada: la deriva se mide entre los dos bloques de control.",
          "pulso": "por debajo de 135 ppm",
          "nota": "Tras dos dias libres (25 y 26). El largo variado que esta pendiente desde la semana 13: bloques distintos, minutos a 100 y a 70 rpm, unos minutos fuertes en el centro y dos bloques de control iguales; la deriva se mide entre los dos controles. No pases de 150'. Bebe cada 15'. Si llegas muy cansado, cortalo tras el segundo control.",
          "dia": "2026-12-27",
          "corto": "Larga"
        }
      ]
    },
    {
      "semana": 15,
      "nombre": "Crucero 3 de 3 · Fin de año",
      "desde": "2026-12-28",
      "hasta": "2027-01-03",
      "generado": "2026-12-29",
      "total": 342,
      "sesiones": [
        {
          "id": "s15-1",
          "t": "Rodaje de Año Nuevo",
          "min": 130,
          "pts": 98,
          "fam": "bici",
          "largo": false,
          "hueco": 1,
          "ftp": 207,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              540,
              70,
              70
            ],
            [
              60,
              70,
              70
            ],
            [
              60,
              41,
              41
            ],
            [
              300,
              70,
              70
            ],
            [
              300,
              55,
              40
            ]
          ],
          "w": 145,
          "pct": 70,
          "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
          "pulso": "el pulso manda hasta 132",
          "nota": "Hecho el lunes 28 (era el del sabado): 138', 141 W, deriva 6,5 %. A 145 W el pulso toca el techo a la hora: tu base esta entre 137 y 145 W.",
          "dia": "2026-12-28",
          "corto": "Bici"
        },
        {
          "id": "s15-2",
          "t": "Carrera · Cotos desde Rascafría",
          "min": 95,
          "pts": 91,
          "fam": "bici",
          "largo": false,
          "hueco": 2,
          "ftp": 221,
          "perfil": [],
          "w": null,
          "pct": null,
          "persigue": "La carrera de la semana: sustituye a la sesión de intensidad o a la larga, y si llegas a tope a tu umbral te recalibra el FTP.",
          "pulso": "a tope: si el pulso de tu mejor tramo llega a 155, calibra",
          "nota": "Subida sostenida: Cotos desde Rascafria (6,7 km, +237 m, 3,5 % de media, rampa maxima 6,9 %), unos 27' a tu ritmo. Calienta 10' y corre a tu manera: calibra tu mejor tramo de 10 a 20 minutos, este donde este. Al cruzar la meta sigue rodando suave unos 55': hoy cuentan (carga del dia 80). Si fuiste a tope y sale mas alto, el FTP sube; si no, no baja. Reposo en 52 o mas: a ritmo.",
          "dia": "2026-12-29",
          "corto": "🏁 Carrera"
        },
        {
          "id": "s15-3",
          "t": "Largo variado",
          "min": 150,
          "pts": 100,
          "fam": "bici",
          "largo": true,
          "hueco": 3,
          "ftp": 221,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              480,
              57,
              57
            ],
            [
              120,
              67,
              67
            ],
            [
              900,
              62,
              62
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              180,
              59,
              59
            ],
            [
              60,
              115,
              115
            ],
            [
              780,
              59,
              59
            ],
            [
              120,
              64,
              64
            ],
            [
              600,
              59,
              59
            ],
            [
              120,
              64,
              64
            ],
            [
              900,
              62,
              62
            ],
            [
              600,
              55,
              40
            ]
          ],
          "w": 137,
          "pct": 62,
          "persigue": "La base de las dos horas, variada: la deriva se mide entre los dos bloques de control.",
          "pulso": "por debajo de 135 ppm",
          "nota": "El mismo largo del miercoles 23 y a los mismos vatios: controles a 137 W. El FTP subio ayer a 221, pero tu base no ha cambiado de un dia para otro, asi que va al 62 % y no al 66 %. Solo los cuatro minutos fuertes suben (254 W). Vienes de dos dias duros y de una noche de 4 horas: el primer control (minuto 70) te dice como vas; si vas forzado, baja un punto y completa el tiempo. Bebe cada 15' y come desde la primera hora.",
          "dia": "2026-12-30",
          "corto": "Larga"
        },
        {
          "id": "s15-4",
          "t": "Rodaje extra",
          "min": 90,
          "pts": 53,
          "fam": "bici",
          "largo": false,
          "hueco": 4,
          "ftp": 221,
          "perfil": [
            [
              600,
              45,
              62
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              60,
              62,
              62
            ],
            [
              60,
              38,
              38
            ],
            [
              540,
              62,
              62
            ],
            [
              300,
              55,
              40
            ]
          ],
          "w": 137,
          "pct": 62,
          "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
          "pulso": "el pulso manda hasta 132",
          "nota": "OPCIONAL, para hacer a continuacion del largo si te ves bien: 90' mas a 137 W. Con el largo y este llegas al 91 % de la semana, que basta para que la descarga se quede en su fecha. Para el 100 % harian falta cinco horas en total. Si el pulso pasa de 132, baja con el boton - o cortalo: lo hecho cuenta igual.",
          "dia": "2026-12-30",
          "corto": "Bici"
        }
      ]
    }
  ];
  var d = new Date();
  var hoy = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  var cual = SEMANAS[SEMANAS.length - 1];
  for (var i = 0; i < SEMANAS.length; i++) {
    if (SEMANAS[i].desde <= hoy && hoy <= (SEMANAS[i].hasta || "9999-12-31")) cual = SEMANAS[i];
  }
  global.SEMANAS_ZWIFT = SEMANAS;
  global.SEMANA_ZWIFT = cual;
})(window);
