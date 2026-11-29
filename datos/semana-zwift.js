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
    "semana": 11,
    "nombre": "Rampa a 302 · primera carrera",
    "desde": "2026-11-30",
    "hasta": "2026-12-06",
    "generado": "2026-11-29",
    "total": 296,
    "sesiones": [
      {
        "id": "s11-1",
        "t": "Rodillo 1 de 4",
        "min": 55,
        "pts": 42,
        "fam": "bici",
        "largo": false,
        "hueco": 1,
        "ftp": 182,
        "perfil": [
          [
            600,
            45,
            62
          ],
          [
            540,
            73,
            73
          ],
          [
            60,
            73,
            73
          ],
          [
            60,
            47,
            47
          ],
          [
            540,
            73,
            73
          ],
          [
            60,
            73,
            73
          ],
          [
            60,
            47,
            47
          ],
          [
            540,
            73,
            73
          ],
          [
            60,
            73,
            73
          ],
          [
            60,
            47,
            47
          ],
          [
            420,
            73,
            73
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 133,
        "pct": 73,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "el pulso manda hasta 135",
        "nota": "Arranque del bloque. Liso, centro de tu Z2. SI AMANECES CON EL REPOSO EN 52 O MAS: bajas con el boton - y me lo dices. Lo que buscamos esta semana es dormir mejor.",
        "dia": "2026-11-30",
        "corto": "Bici"
      },
      {
        "id": "s11-2",
        "t": "Rodillo 2 de 4",
        "min": 60,
        "pts": 49,
        "fam": "bici",
        "largo": false,
        "hueco": 2,
        "ftp": 182,
        "perfil": [
          [
            600,
            45,
            62
          ],
          [
            540,
            75,
            75
          ],
          [
            60,
            75,
            75
          ],
          [
            60,
            47,
            47
          ],
          [
            540,
            75,
            75
          ],
          [
            60,
            75,
            75
          ],
          [
            60,
            47,
            47
          ],
          [
            540,
            75,
            75
          ],
          [
            60,
            75,
            75
          ],
          [
            60,
            47,
            47
          ],
          [
            540,
            75,
            75
          ],
          [
            60,
            75,
            75
          ],
          [
            60,
            47,
            47
          ],
          [
            60,
            75,
            75
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 136,
        "pct": 75,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "el pulso manda hasta 137",
        "nota": "El bloque grande de Z2 antes de la carrera. Su deriva se compara con el 4,9 % del 26-nov. Mañana es la carrera: no aprietes de mas.",
        "dia": "2026-12-01",
        "corto": "Bici"
      },
      {
        "id": "s11-3",
        "t": "Carrera Amateur · Cerro de San Pedro",
        "min": 50,
        "pts": 75,
        "fam": "bici",
        "largo": false,
        "hueco": 3,
        "ftp": 182,
        "perfil": [],
        "w": null,
        "pct": null,
        "persigue": "La carrera de la semana: sustituye a la sesión de intensidad o a la larga, y si llegas a tope a tu umbral te recalibra el FTP.",
        "pulso": "a tope en la subida final: ahi el pulso tiene que llegar a tu umbral (158) o mas",
        "nota": "TU PRIMERA CARRERA y tu primera calibracion. En el simulador: catalogo, Cerro de San Pedro desde Guadalix de la Sierra (unos 46'), Carrera con bots, Categoria 5 · Amateur. Calienta 10' antes. Si en los ultimos 20' vas a tope y el pulso llega a 155 o mas, te recalibra el FTP solo. Si el lunes o el martes amaneces con el reposo en 52 o mas: carrera a ritmo, sin ir a tope, y me lo dices.",
        "dia": "2026-12-02",
        "corto": "🏁 Carrera"
      },
      {
        "id": "s11-4",
        "t": "Rodillo 3 de 4",
        "min": 50,
        "pts": 35,
        "fam": "bici",
        "largo": false,
        "hueco": 4,
        "ftp": 182,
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
            47,
            47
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
            47,
            47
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
            47,
            47
          ],
          [
            120,
            70,
            70
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 127,
        "pct": 70,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "el pulso manda hasta 130",
        "nota": "Suave, de recuperar la carrera. Sin apretar nada.",
        "dia": "2026-12-03",
        "corto": "Bici"
      },
      {
        "id": "s11-5",
        "t": "Rodillo largo",
        "min": 120,
        "pts": 95,
        "fam": "bici",
        "largo": true,
        "hueco": 5,
        "ftp": 182,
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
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
            47,
            47
          ],
          [
            360,
            72,
            72
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 131,
        "pct": 72,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "por debajo de 135 ppm",
        "nota": "El largo de la semana. La grupeta de 2 h derivo un 8 %: este es el que construye la base de las dos horas. Bebe cada 15'. Si la carrera salio muy cara, se puede acortar a 90'.",
        "dia": "2026-12-04",
        "corto": "Larga"
      }
    ]
  };
})(window);
