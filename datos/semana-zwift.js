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
    "nombre": "Descarga · resfriado",
    "desde": "2026-12-07",
    "hasta": "2026-12-13",
    "generado": "2026-12-09",
    "total": 64,
    "sesiones": [
      {
        "id": "s12-1",
        "t": "Suave 1 de 2",
        "min": 45,
        "pts": 27,
        "fam": "bici",
        "largo": false,
        "hueco": 1,
        "ftp": 195,
        "perfil": [
          [
            480,
            40,
            64
          ],
          [
            540,
            64,
            64
          ],
          [
            60,
            64,
            64
          ],
          [
            540,
            64,
            64
          ],
          [
            60,
            64,
            64
          ],
          [
            540,
            64,
            64
          ],
          [
            60,
            64,
            64
          ],
          [
            120,
            64,
            64
          ],
          [
            300,
            64,
            40
          ]
        ],
        "w": 125,
        "pct": 64,
        "persigue": "Sumar tiempo en la bici recuperando, sin cansar.",
        "pulso": "por debajo de 120 ppm",
        "nota": "Resfriado: SOLO si amaneces con el reposo por debajo de 52, sin fiebre y no peor que ayer. Muy suave, sin apretar nada. Si te encuentras peor a mitad, se corta y ya.",
        "dia": "2026-12-10",
        "corto": "Bici"
      },
      {
        "id": "s12-2",
        "t": "Suave 2 de 2",
        "min": 60,
        "pts": 37,
        "fam": "bici",
        "largo": false,
        "hueco": 2,
        "ftp": 195,
        "perfil": [
          [
            600,
            45,
            62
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
            60,
            44,
            44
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
            60,
            44,
            44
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
            60,
            44,
            44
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
            60,
            44,
            44
          ],
          [
            60,
            66,
            66
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 129,
        "pct": 66,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "por debajo de 125 ppm",
        "nota": "Resfriado: las mismas condiciones que el jueves. Si el jueves te costo, hazla de 45' o no la hagas. Nada de series ni de apretar al final.",
        "dia": "2026-12-11",
        "corto": "Bici"
      }
    ]
  };
})(window);
