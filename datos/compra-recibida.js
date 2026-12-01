/* Compra recibida, lista para cargar de un golpe en la lista de la compra.
   La genero yo con el ticket delante; el la carga con un boton y pulsa «Ha llegado».
   `p` son ENVASES, que es lo que cuenta `confirmarCompra`: multiplica por `envase`.
   Desde el 10-oct-2026 cada línea lleva además `e`: los EUROS de esa línea tal
   como vienen en el ticket (todos los envases juntos). Con eso la app archiva el
   ticket y guarda el precio de cada producto. Opcionales arriba: `tienda`
   (si no, Mercadona) y `extra` (envío, bolsas: lo que no es producto). */
window.COMPRA_RECIBIDA = {
  ref: "mercadona-448510",
  fecha: "2026-12-01",
  n: "Pedido Mercadona del 1-dic-2026",
  tienda: "Mercadona",
  extra: 8.20,          /* coste de preparación. Productos 108,19 € · total 116,39 € */
  lineas: [
    { i:"cacahuetes_sinsal", p:1, e:1.05 },             /* Cacahuete tostado 0% sal pelado */
    { i:"mango_deshidratado", p:7, e:10.15 },           /* Mango deshidratado Hacendado, 7 */
    { i:"pastillas_de_lavavajillas", p:1, e:3.65 },     /* Lavavajillas Bosque Verde en gel (casa) */
    { i:"bolsas_de_basura_pequenas", p:1, e:2.30 },     /* Bolsas de basura extra 30 L perfumadas (casa) */
    { i:"queso_el_caserio_rallado_espec", p:1, e:1.60 },/* Queso rallado mozzarella pizza-Roma */
    { i:"flan_proteinas", p:2, e:4.00 },                /* Flan de huevo +Proteínas, 2 packs */
    { i:"hamburguesa_finca", p:2, e:10.80 },            /* Burger de vacuno gruesas, 2 */
    { i:"parmigiano_reggiano_en_cuna_ra", p:2, e:4.80 },/* Grana Padano en escamas, 2 */
    { i:"burrata", p:1, e:2.20 },                       /* Burrata fresca Hacendado */
    { i:"mozzarella_fresca", p:2, e:3.70 },             /* Mozzarella di bufala campana, 2 */
    { i:"queso_cottage", p:2, e:2.70 },                 /* Queso fresco cottage semidesnatado, 2 */
    { i:"queso_crema", p:1, e:1.50 },                   /* Queso fresco crema estilo Cottage */
    { i:"requeson", p:1, e:1.00 },                      /* Requesón mezcla Hacendado */
    { i:"brotes_verdes", p:1, e:1.45 },                 /* Dúo de canónigos y rúcula lavada */
    { i:"platano", p:1, e:0.60 },                       /* Plátano de Canarias, 1 pieza, 0,188 kg */
    { i:"mandarina", p:6, e:1.44 },                     /* Mandarina, 6 piezas, 0,670 kg */
    { i:"pan_panecillo_sinsal", p:12, e:5.04 },         /* Panecillo sin sal añadida, 12 */
    { i:"queso_batido_0", p:1, e:1.10 },                /* Queso fresco batido desnatado 0% MG */
    { i:"zumo_granini", p:2, e:5.40 },                  /* Zumo pura naranja Hacendado, 2 */
    { i:"yogur_activia", p:1, e:3.30 },                 /* Activia bífidus 0%, 1 pack de 8 */
    { i:"leche_proteinas", p:2, e:2.70 },               /* Leche desnatada +Proteínas & calcio, 2 */
    { i:"leche_desnatada", p:1, e:6.12 },               /* Leche desnatada calcio, pack de 6 */
    { i:"alubia_blanca_cocida", p:1, e:0.70 },          /* Alubia cocida blanca Hacendado */
    { i:"atun_lata_natural", p:1, e:4.20 },             /* Atún claro al natural, pack de 6 */
    { i:"calamares_tinta", p:1, e:3.10 },               /* Calamar en tinta, pack de 3 */
    { i:"almendras", p:1, e:2.90 },                     /* Almendra tostada 0% sal pelada */
    { i:"tortitas_arroz_yogur", p:2, e:3.80 },          /* Tortitas de arroz con chocolate blanco, 2 */
    { i:"edulcorante_comprimidos", p:1, e:1.15 },       /* Edulcorante en pastillas de sacarina */
    { i:"tortitas_maiz", p:2, e:2.20 },                 /* Tortitas de maíz Hacendado, 2 */
    { i:"vino_blanco", p:1, e:1.75 },                   /* Vino blanco Don Simón chardonnay airén */
    { i:"parmesano_rallado", p:1, e:1.65 },             /* Queso en polvo Grana Padano */
    { i:"pollo_pechuga", p:1, e:7.96 },                 /* Filetes de pechuga de pollo certificado */
    { i:"setas", p:1, e:2.18 }                          /* Setas */
  ]
};
