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
  global.SEMANA_ZWIFT = {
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
        "ftp": 195,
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
        "w": 123,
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
        "ftp": 195,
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
        "w": 133,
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
        "ftp": 195,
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
        "w": 129,
        "pct": 66,
        "persigue": "La base de las dos horas, variada: la deriva se mide entre los dos bloques de control.",
        "pulso": "por debajo de 135 ppm",
        "nota": "Tras dos dias libres (25 y 26). El largo variado que esta pendiente desde la semana 13: bloques distintos, minutos a 100 y a 70 rpm, unos minutos fuertes en el centro y dos bloques de control iguales; la deriva se mide entre los dos controles. No pases de 150'. Bebe cada 15'. Si llegas muy cansado, cortalo tras el segundo control.",
        "dia": "2026-12-27",
        "corto": "Larga"
      }
    ]
  };
})(window);
