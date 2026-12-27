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
    "semana": 15,
    "nombre": "Crucero 3 de 3 · Fin de año",
    "desde": "2026-12-28",
    "hasta": "2027-01-03",
    "generado": "2026-12-27",
    "total": 369,
    "sesiones": [
      {
        "id": "s15-1",
        "t": "Rodaje de base",
        "min": 110,
        "pts": 82,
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
            420,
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
        "pulso": "el pulso manda hasta 130",
        "nota": "Al 70 % como el lunes pasado, y diez minutos mas. Con el FTP nuevo (207) son 145 W en vez de 136: es la primera vez a 145. A 137 W la deriva fue de -1,8 %. Liso. Si el pulso pasa de 130, baja con el boton -: manda el pulso, no la carga. Manana es la carrera.",
        "dia": "2026-12-28",
        "corto": "Bici"
      },
      {
        "id": "s15-2",
        "t": "Carrera · Cotos desde Rascafría",
        "min": 95,
        "pts": 80,
        "fam": "bici",
        "largo": false,
        "hueco": 2,
        "ftp": 207,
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
        "pts": 109,
        "fam": "bici",
        "largo": true,
        "hueco": 3,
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
        "nota": "El mismo largo variado del miercoles 23, que salio con 7 objetivos de 7 y 1,0 % de deriva entre controles. Tercer dia seguido: el primer control (minuto 70) te dice como vas; si vas forzado, baja un punto y completa el tiempo. No pases de 150': al acabar, para. Bebe cada 15' y come desde la primera hora.",
        "dia": "2026-12-30",
        "corto": "Larga"
      },
      {
        "id": "s15-4",
        "t": "Rodaje de Año Nuevo",
        "min": 130,
        "pts": 98,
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
        "nota": "Tras dos dias libres (31 y 1). Para llegar a los 388 en cuatro dias este rodaje va al 70 %: 145 W durante 130'. Es mas que la base del largo (130-137 W) y mas tiempo que el lunes. Si el pulso pasa de 132, baja con el boton -: manda el pulso, no la carga.",
        "dia": "2027-01-02",
        "corto": "Bici"
      }
    ]
  };
})(window);
