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
    "semana": 13,
    "nombre": "Crucero 1 de 3 · carrera que calibra",
    "desde": "2026-12-14",
    "hasta": "2026-12-20",
    "generado": "2026-12-14",
    "total": 332,
    "sesiones": [
      {
        "id": "s13-1",
        "t": "Rodaje de base",
        "min": 90,
        "pts": 70,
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
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            60,
            74,
            74
          ],
          [
            60,
            44,
            44
          ],
          [
            540,
            74,
            74
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 144,
        "pct": 74,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "el pulso manda hasta 132",
        "nota": "Arranque del crucero, el dia despues de los 90' del domingo. Liso, en tu Z2. Si amaneces con el reposo en 52 o mas, baja con el boton - y me lo dices.",
        "dia": "2026-12-14",
        "corto": "Bici"
      },
      {
        "id": "s13-2",
        "t": "Suave",
        "min": 45,
        "pts": 27,
        "fam": "bici",
        "largo": false,
        "hueco": 2,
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
        "nota": "El dia flojo de la semana: por la tarde tienes dermatologo y mañana es la carrera. Muy suave, sin apretar nada. Si no te apetece, se puede saltar.",
        "dia": "2026-12-15",
        "corto": "Bici"
      },
      {
        "id": "s13-3",
        "t": "Carrera Amateur · Quebrantaherraduras",
        "min": 50,
        "pts": 67,
        "fam": "bici",
        "largo": false,
        "hueco": 3,
        "ftp": 195,
        "perfil": [],
        "w": null,
        "pct": null,
        "persigue": "La carrera de la semana: sustituye a la sesión de intensidad o a la larga, y si llegas a tope a tu umbral te recalibra el FTP.",
        "pulso": "a tope en la subida: el pulso de tus 5 minutos mas duros tiene que llegar a 155",
        "nota": "LA CARRERA QUE CALIBRA, pendiente desde la semana 12. Collado de Quebrantaherraduras desde Manzanares el Real (unos 25' de subida), Carrera con bots, Categoria 5 · Amateur. Calienta 10'. Sal a 195-200 W y aguanta parejo; los ultimos 5' lo que quede. El 11-dic en Montejo te quedaste a 0,4 pulsaciones de calibrar (154,6). Si fuiste a tope (pulso 155 en los 5' mas duros) el FTP sale del 95 % de tus mejores 20'; si no, no baja nada. Si esa mañana amaneces con el reposo en 52 o mas: a ritmo, sin ir a tope.",
        "dia": "2026-12-16",
        "corto": "🏁 Carrera"
      },
      {
        "id": "s13-4",
        "t": "Largo variado",
        "min": 125,
        "pts": 100,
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
            780,
            68,
            68
          ],
          [
            120,
            78,
            78
          ],
          [
            480,
            68,
            68
          ],
          [
            120,
            78,
            78
          ],
          [
            480,
            68,
            68
          ],
          [
            120,
            78,
            78
          ],
          [
            900,
            73,
            73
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
            70,
            70
          ],
          [
            120,
            75,
            75
          ],
          [
            600,
            70,
            70
          ],
          [
            120,
            75,
            75
          ],
          [
            900,
            73,
            73
          ],
          [
            600,
            55,
            40
          ]
        ],
        "w": 142,
        "pct": 73,
        "persigue": "La base de las dos horas, variada: la deriva se mide entre los dos bloques de control.",
        "pulso": "por debajo de 135 ppm",
        "nota": "El primer largo con la forma nueva, tras el descanso del jueves: bloques distintos, minutos a 100 y a 70 rpm, cuatro minutos fuertes en el centro y dos bloques de control iguales de 15'. La deriva se mide entre esos dos. En los minutos fuertes manda el vatio, no el pulso. Bebe cada 15'. Si llegas muy cansado, cortalo tras el segundo control.",
        "dia": "2026-12-18",
        "corto": "Larga"
      },
      {
        "id": "s13-5",
        "t": "Rodaje del domingo",
        "min": 90,
        "pts": 68,
        "fam": "bici",
        "largo": false,
        "hueco": 5,
        "ftp": 195,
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
            44,
            44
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
            44,
            44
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
            44,
            44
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
            44,
            44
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
            44,
            44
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
            44,
            44
          ],
          [
            540,
            73,
            73
          ],
          [
            300,
            55,
            40
          ]
        ],
        "w": 142,
        "pct": 73,
        "persigue": "Base aeróbica: que el corazón haga menos esfuerzo por cada vatio.",
        "pulso": "el pulso manda hasta 130",
        "nota": "Por la tarde. Liso y comodo. Son 15' mas de lo previsto para recuperar la carga que falto el lunes (el simulador pidio menos vatios de la cuenta). Si el viernes salio caro, hazlo de 60'.",
        "dia": "2026-12-20",
        "corto": "Bici"
      }
    ]
  };
})(window);
