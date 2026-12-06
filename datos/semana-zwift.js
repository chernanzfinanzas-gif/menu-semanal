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
    "semana": 12,
    "nombre": "Descarga · carrera corta que calibra",
    "desde": "2026-12-07",
    "hasta": "2026-12-13",
    "generado": "2026-12-06",
    "total": 208,
    "sesiones": [
      {
        "id": "s12-1",
        "t": "Rodillo 1 de 4",
        "min": 45,
        "pts": 29,
        "fam": "bici",
        "largo": false,
        "hueco": 1,
        "ftp": 195,
        "perfil": [
          [
            480,
            40,
            66
          ],
          [
            540,
            66,
            66
          ],
          [
            60,
            66,
            66
          ],
          [
            540,
            66,
            66
          ],
          [
            60,
            66,
            66
          ],
          [
            540,
            66,
            66
          ],
          [
            60,
            66,
            66
          ],
          [
            120,
            66,
            66
          ],
          [
            300,
            66,
            40
          ]
        ],
        "w": 129,
        "pct": 66,
        "persigue": "Sumar tiempo en la bici recuperando, sin cansar.",
        "pulso": "el pulso manda hasta 125",
        "nota": "Ligero, de descarga. Primera sesion con FTP 195: los vatios suben un poco aunque el esfuerzo es el mismo. Si el pulso pasa de 125, baja con el boton -.",
        "dia": "2026-12-07",
        "corto": "Bici"
      },
      {
        "id": "s12-2",
        "t": "Carrera Amateur · Quebrantaherraduras",
        "min": 50,
        "pts": 52,
        "fam": "bici",
        "largo": false,
        "hueco": 2,
        "ftp": 195,
        "perfil": [],
        "w": null,
        "pct": null,
        "persigue": "La carrera de la semana: sustituye a la sesión de intensidad o a la larga, y si llegas a tope a tu umbral te recalibra el FTP.",
        "pulso": "a tope en la subida: el pulso de tus 5 minutos mas duros tiene que llegar a 155",
        "nota": "LA CARRERA QUE HACE DE TEST. Simulador: catalogo, Collado de Quebrantaherraduras desde Manzanares el Real (unos 25' de subida), Carrera con bots, Categoria 5 · Amateur. Calienta 10'. Sal a 195-200 W y aguanta parejo; los ultimos 5' lo que quede. El 2-dic saliste a 220 y te apagaste. Regla nueva: si fuiste a tope (pulso 155 en los 5' mas duros) el FTP sale del 95 % de tus mejores 20'; si va relajado, no baja nada. Si esa mañana amaneces con el reposo en 52 o mas: a ritmo, sin ir a tope.",
        "dia": "2026-12-09",
        "corto": "🏁 Carrera"
      },
      {
        "id": "s12-3",
        "t": "Rodillo 3 de 4",
        "min": 60,
        "pts": 40,
        "fam": "bici",
        "largo": false,
        "hueco": 3,
        "ftp": 195,
        "perfil": [
          [
            480,
            40,
            67
          ],
          [
            540,
            67,
            67
          ],
          [
            60,
            67,
            67
          ],
          [
            540,
            67,
            67
          ],
          [
            60,
            67,
            67
          ],
          [
            540,
            67,
            67
          ],
          [
            60,
            67,
            67
          ],
          [
            540,
            67,
            67
          ],
          [
            60,
            67,
            67
          ],
          [
            420,
            67,
            67
          ],
          [
            300,
            67,
            40
          ]
        ],
        "w": 131,
        "pct": 67,
        "persigue": "Sumar tiempo en la bici recuperando, sin cansar.",
        "pulso": "el pulso manda hasta 128",
        "nota": "Suave, de recuperar la carrera. Sin apretar nada.",
        "dia": "2026-12-10",
        "corto": "Bici"
      },
      {
        "id": "s12-4",
        "t": "Rodillo 4 de 4",
        "min": 115,
        "pts": 87,
        "fam": "bici",
        "largo": true,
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
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            72,
            72
          ],
          [
            60,
            72,
            72
          ],
          [
            60,
            44,
            44
          ],
          [
            60,
            72,
            72
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 140,
        "pct": 72,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "por debajo de 135 ppm",
        "nota": "El mas largo de la descarga, liso. Primera vez a estos vatios con FTP 195 (140 W, el 72 %): su deriva dira si la base aguanta la subida de 130 a 135 W. Si pasa de 135 ppm, baja.",
        "dia": "2026-12-11",
        "corto": "Larga"
      }
    ]
  };
})(window);
