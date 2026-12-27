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
