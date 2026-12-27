# Segunda guarnición en los platos montados · 27-dic-2026 (v738)

## Lo que pediste

> «Podríamos poner... lubina - guarnición 1 tomate, berenjena y calabacín - guarnición 2
> (si es preciso) - cachelos.. y si tengo que gastar unas setas y no tengo cachelos,
> puedo hacer el cambio»

Antes un plato montado era **base + guarnición + salsa**. Las verduras y los cachelos
tenían que ir fundidos en una sola ficha, y no se podía cambiar uno sin reescribir el otro.

## Lo que apareció de camino

1. **`menu_lubina_cachelos`** (la del plan de régimen del 15-dic) es una receta PLANA:
   pescado, verduras y cachelos en un bloque. Además tiene cinco pasos guardados
   literalmente como `[object Object]`: al generarla se hizo `texto + paso` sobre los
   pasos de reloj, que son objetos. Lo mismo en `menu_dorada_gajos`.
   En un plato montado esto no pasa: el motor conserva los objetos de reloj.
2. El plato montado **«Lubina con tomate, berenjena y calabacín» + «Berenjena asada al
   tomillo»** lleva **berenjena dos veces**, porque la pieza que hace de base no es una
   base: ya trae sus verduras. Es el mismo error que el «arroz con calamar ya relleno»
   del 11-nov; ese conjunto es anterior a la regla que lo impide.
3. **Fallo real de sincronización**: el esqueleto con el que un plato montado viaja al
   repositorio copiaba solo `p` y `g`, así que un plato con aderezo **perdía la salsa**
   al pasar del PC al móvil. Ninguno de tus 31 platos montados lleva salsa, así que nunca
   llegó a morder; con la segunda guarnición habría pasado igual. Corregido.

## Lo hecho (v738)

**Motor (`js/almacen.js`)**
- `conj: {p, g, g2?, s?}`. La segunda guarnición es **opcional** y se comporta como la
  primera: pieza caliente que acaba a la vez que las demás (mismo reparto de aparatos,
  mismo aviso de choque, mismos tiempos en paralelo). La salsa sigue siendo la pieza fría.
- `idConjunto(p, g, g2, s)` → `conj_p__g[__g2-X][__s-Y]`. **El identificador de los platos
  que ya existen no cambia** (`conj_p__g`), porque están puestos en el plan.
- `crearConjunto` reaprovecha el identificador viejo `conj_p__g__s` si existe, para no
  crear un gemelo escondido.
- La clave de los cuadres a mano (`DATOS_CUADRES`) se deja igual cuando no hay `g2`.
- Firma de rearmado de 3 a 4, para que los platos se rehagan una vez tras la subida.
- El esqueleto de sincronización lleva ya las cuatro piezas.

**Montador (`js/app.js`)**
- En el paso del aderezo aparece **«Añadir otra guarnición»**; lleva a una pantalla
  «Guarnición 2» con las guarniciones que le pegan a esa base, quitando la ya elegida.
  Quien monta con una sola guarnición no ve ningún paso nuevo.
- El resumen de arriba y la ficha del plato nombran las piezas que haya (dos, tres o cuatro).

## Comprobado en el banco, sobre tu estado real

- Los **31 platos montados existentes salen idénticos**: mismos identificadores, mismos
  ingredientes, mismas kcal, mismos pasos. Cero diferencias.
- `g2` viaja en el esqueleto y sobrevive al guardado del navegador.
- Tu caso: **lubina + parrillada de verduras + cachelos = 566 kcal**, 30,6 g de proteína,
  0,31 g de sal, 18 min. Cambiando solo la segunda guarnición a setas: **499 kcal**,
  32,3 g de proteína. Base y primera guarnición intactas.

## Lo que queda

Recortar los platos de pescado del plan de régimen en piezas de verdad: la lubina sola
como base (`lubina_espalda` ya lo es), las verduras como guarnición (`parrillada_airfryer`),
los cachelos como la otra (`guar_cachelos_vapor`) — las tres fichas ya existen. Al hacerlo
desaparecen de paso los `[object Object]`. Toca tu plan, así que lo decides tú.

---

# Añadido en la v739 · raciones a medida y pasos rotos

## Por qué hizo falta un factor

Montar la cena de lubina con las tres piezas enteras da **516 kcal** y el tope de la
cena del régimen es 425-450. La comida de dorada montada con sus piezas da **391**, y
el tope es 650-670. Las piezas del catálogo están escritas a ración normal; los platos
del plan de régimen, no. Sin resolver esto, componer un plato del régimen obliga a
escribirlo plano —que es lo que impide cambiar una guarnición— o a duplicar cada
guarnición en versión grande y pequeña.

**`conj.x`**: el PLATO dice cuánto lleva de cada pieza. `{g2: 0.6}` son seis décimos de
esa guarnición. La pieza no se toca y sigue valiendo igual en los demás platos.
- El identificador recoge el factor (`__r-g260`), porque el mismo trío al 60% y al 100%
  son dos platos distintos; sin eso el segundo heredaría las raciones del primero.
- Viaja en el esqueleto de sincronización junto a las piezas.
- La ficha lo dice: «Raciones a medida: Cachelos al 60%».
- En el montador, cada guarnición elegida trae debajo los botones 50 · 60 · 75 · 100 · 150 %.

Medido: lubina + parrillada + **cachelos al 60% = 439 kcal**, 27,3 g de proteína, 0,28 g
de sal, dentro del tope de cena. Cambiando los cachelos por setas enteras: **448 kcal** y
30,5 g de proteína, también dentro. Los 31 platos montados existentes siguen idénticos
(comprobado dos veces, cero diferencias).

## Los pasos «[object Object]»

El lote del 15-dic aplanó los platos haciendo `texto + paso` sobre los pasos de reloj,
que son objetos: **19 recetas con 117 pasos ilegibles**. Se reconstruyen desde las piezas
de origen, que se identifican por el prefijo que quedó en los pasos de texto.

Arregladas 11 (quedan 10 con 60 pasos): lubina del régimen, dorada, entrecot con
panaderas, lomo con tomates, solomillo con gajos, pechuga con piña, salmón con tomates,
parrillada con cottage, bacalao con setas, albóndigas con panaderas y risotto.

**Las 10 que quedan no dejaron prefijo**, así que no se puede saber de qué piezas
salieron sin mirarlas una a una. Por orden de urgencia según el plan:
28-dic Caprese (cena) y Arroz con langostinos y calamares (comida), 30-dic Lacón con
cachelos (cena), 2-ene Macarrones con gorgonzola, 3-ene Tortilla de 3 huevos,
4-ene Ensalada de cherry, 5-ene Cous cous con setas y langostinos, 23-ene Pasta con
carne picada, y sin planificar la Ensalada de mango y el Secreto glaseado.

## Segunda tanda de pasos rotos (misma v739)

Las 10 que no dejaron prefijo resultaron ser **copias «a ración del plan» de fichas que
siguen intactas**, con el mismo número de pasos. Emparejadas por el conjunto de
ingredientes, no por el nombre:

| receta del plan | original del que se copian los pasos |
|---|---|
| Caprese (ración y media) | `ensalada_caprese` |
| Arroz con langostinos y calamares en su tinta | `arroz_langostinos_tinta` |
| Ensalada de mango con cottage | `ensalada_mango_cottage` |
| Tortilla francesa de 3 huevos | `tortilla_calabacin` |
| Macarrones con gorgonzola y pollo | `macarrones_gorgonzola_pera_pollo` |
| Pasta con carne picada | `pasta_bolonesa` |
| Ensalada de cherry con pera | `ensalada_cherry_mozzarella` |
| Cous cous con setas y langostinos | `cous_langostinos_cherry_ajo` |
| Lacón con cachelos y pimentón | `guar_cachelos_vapor` + un paso de emplatado nuevo |

En cuatro de ellas el texto de los pasos nombra cantidades de la ficha estándar, que son
menores que las del plato del plan. NO se han tocado esos números: el primer paso avisa
de que las cantidades buenas son las de la lista de ingredientes.

**Balance: de 19 recetas y 117 pasos rotos quedan 1 y 15** — «Secreto glaseado con
berenjena glaseada y cherrys asados», que sale de tres piezas (14 + 7 + 2 = 23 pasos) y
tiene 22, así que no cuadra exacta y no se toca a ciegas. No está planificada.

## De paso, dos cosas vistas

- `guar_zanahoria_miel` se llama «Berenjena glaseada con miel y comino». El identificador
  dice zanahoria y la ficha, berenjena. No se ha tocado.
- El arroz con langostinos y calamares del 28-dic lleva **1,36 g de sal por ración**: 0,58
  de los langostinos cocidos y 0,52 del calamar en tinta de lata. Es el plato más salado
  de la semana; conviene dejar el resto del día flojo de sal.
