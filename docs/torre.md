# Torre: pisos 2–7 y cubierta

Fase 4 (dic-2026). La torre se apoya en la plazuela/N1 aprobados; parqueaderos y plazuela no
cambian. Estado: **hito 1** (estructura, losas, núcleo, muros, vanos y cascarón de fachada).

## Fuentes

| Dato | Fuente |
| --- | --- |
| Muros, ventanas, puertas, áreas y nombres de los apartamentos | DWG del proyecto (capas `A-MUROS`, `MUROS`, `PS-ARQ-MUROS`, `PS-ARQ-PUERTAS`, `PS-ARQ-ÁREAS NO IMPRIME`, `X-AREAS`), convertido con libredwg `dwg2dxf` |
| Cotas de piso | `FC_COTAS` de los cortes: N+4.20, 7.50, 10.80, 14.10, 17.40, 20.70; cubierta N+24.00 |
| Alzados, materiales | Layout 1–7 (PDF), `referencias/png`, renders `referencias/entregar/*.jpeg` |

Extracción: `python3 scripts/extract-torre.py <parque.dxf>` → `src/data/torre.geometry.json`
(regenerable; el DWG no se modifica).

## Registro

- Marco local: esquina mínima de `A-MUROS` del N1, (30260.778, 50008.594) en el DWG.
- Cada planta N2–N7 está dibujada en otro sitio del DWG; se registra por los bloques de
  ascensor `A$C67B314FF` (x local 18.197, el mismo que en N1). Orígenes x: N2 30321.232,
  N3 30366.677, N4 30429.002, N5 30473.025, N6 30530.545, N7 30574.038.
- Cubierta: registrada por el lindero (30630.868); sus bloques de ascensor están 0.15 m
  corridos en y (dibujo), por eso no se usaron.

## Alturas (cortes)

- Entrepiso N1 → P2 4.20 m; pisos tipo 3.30 m. Losa 0.32 m (igual que la del N1).
- Escaleras: 16 contrahuellas por piso → 0.2625 m (N1 → P2) y 0.20625 m (pisos tipo); huella
  0.30 m del DWG. La escalera llega al P7 (cadena arriba); los dos núcleos suben.
- Ascensores A y B con paradas S3 … 7 (botones 2–7 habilitados).
- Puertas 2.10 m, ventanas: dintel 2.40, antepecho 1.00 (0 en balcones), barandas 1.00 m,
  baranda del vacío 1.05 m.

## Qué se modeló (hito 1)

Por piso P2–P7: losa (con el vacío sobre la plazuela, pozos de escalera y ascensores), canto de
ladrillo, acabado de piso en los apartamentos, todos los muros del DWG a altura de piso a cielo,
dinteles de puertas (71 por piso, vanos abiertos) y de pasos, ventanas de los bloques `MUROS`
(marco madera + vidrio), barandas negras de balcones, baranda del vacío, escaleras y núcleo de
ascensores. 10 apartamentos por piso, numerados 201–210 … 701–710 (áreas de la lámina).
Cubierta: losa, pretil 0.90 m, baranda del vacío y casetas de escaleras / sobrerrecorrido.

Integración: grupos `P2…P7, CUB` (una malla por material y piso), navegador «Piso 2…7», vistas
`Ir a… Piso n` con corte de los pisos de encima, recorrido a pie por escaleras y ascensor,
«¿dónde estoy?» con apartamento y espacio, minimapa por piso, `npm run verify` con chequeos de la
torre (cotas, 10 apartamentos/piso, áreas vs lámina, vanos de losa, vestíbulo libre, baranda del
vacío, subida N1 → P7 y bajada a pie, paradas del ascensor).

## Supuestos

1. La losa de cada piso = unión de muros y apartamentos + el patio central cerrado (corredores).
2. El P2 usa la losa N+4.20 ya construida con el N1; solo se agregan los bordes de balcón que
   sobresalen.
3. Muros exteriores sin bloque de ventana quedan ciegos (como el DWG). Huecos en el borde de losa
   sin bloque se tratan como ventana supuesta (`window?`).
4. Puertas de apartamento y de escalera en los pisos: vano abierto (sin hoja) en el hito 1.
5. El vacío de la cubierta queda abierto (en la planta de cubierta aparece relleno).

## Dudas para la arquitecta

1. Contrahuella N1 → P2: 4.20 / 16 = 0.2625 m (excede lo usual); ¿hay 20+ escalones o un
   descanso adicional?
2. Balcones al parque de N3/N4: la planta dibuja 1.00 m de fondo; el alzado muestra baranda
   francesa al ras. Se siguió la planta.
3. Fachadas laterales (oeste del bloque sur, muro inclinado este, extremo oeste) sin ventanas en
   el DWG: ¿son medianeras ciegas?
4. ¿El vacío central se cubre en la cubierta (planta en cian) o queda abierto?
5. Las láminas N3/N4 rotulan los apartamentos 201–210 y la N7 601–610; se renumeró por piso.

## Pendiente (hitos 2–3)

Hojas y marcos de puertas, muebles de cocina/baño de los bloques, mesones (`H-251`), rótulos en el
inspector; cornisa con teja a N+14.10, bandas y pilastras de ladrillo, arcos del N3, faroles,
pretil de la terraza del N5, ajuste fino contra los renders y tiers de calidad.

## Fachada hacia el parque (Luisa, 4-dic-2026)

- **Franja blanca sobre el Nivel 1**: entre la cabeza de las vitrinas / arcos y el piso 2 el muro es
  revoque blanco liso, no una banda de ladrillo. Alturas de la FACHADA FRONTAL (AR_06): cabeza de
  vitrinas N+3.503, franja blanca 3.503 → 4.001 (0.498 m), cornisa delgada terracota en el borde de
  losa 4.001 → 4.20 con un filete debajo; ahí arrancan los balcones (`fachadas/parque.ts`).
- **Un balcón por ventana** en los pisos 2, 3 y 4 (`fachadas/balcones.ts`): ventana-puerta alta
  con marco de madera oscura y retícula 3 × 4; balcón en voladizo con losa delgada y borde moldurado
  terracota, baranda de MADERA café (balaustres torneados, pasamanos, laterales que se abren hacia el
  frente), una matera pequeña en cada extremo; muro blanco entre balcones y un aplique de pared con
  luz arriba/abajo entre ventanas.
- Posición y fondo de los balcones: los contornos de baranda del plano N3/N4 (1.00 m de fondo,
  confirmado por la arquitecta): 10.83–15.15, 16.36–20.56, 21.56–25.11. **Duda**: el plano N2 (y el
  AR_06) dibujan en el piso 2 un solo balcón corrido de 10.63 a 25.05; los renders y Luisa piden uno
  por ventana, así que el piso 2 toma los mismos tres balcones del N3 (el caminante no puede salir
  entre ellos). **Duda**: en AR_06 la ventana central del piso 4 no tiene baranda, pero el plano N4
  sí dibuja su balcón; se sigue el plano (tres balcones).
- Los balcones de los pisos 6–7 (retroceso) siguen con baranda metálica negra corrida, como en el
  render.

## Hito 3: fachada alta y calidad (4-dic-2026)

- **Cornisa de teja N+14.10** (`fachadas/torreFachada.ts`): sobre el piso 4, todo el frente del
  cuerpo principal y 0.18 m más a cada lado (AR_06); filete de ladrillo, faja blanca de revoque y
  un curso inclinado de teja de barro (canal) con 0.45 m de vuelo, que sube hasta la cara del
  antepecho (sección AA': la pieza inclinada en N5). Vuelo y pendiente se leyeron a escala de la
  fachada y la sección (no hay cota); ajustables en `CORNICE`.
- **Antepecho de la terraza del piso 5**: el N5 retrocede la fachada a y = 3.30 y la franja 0–3.30
  es terraza. Antepecho macizo de 0.15 m sobre el borde de losa (frente y los dos lados hasta el
  retroceso), remate en concreto, tope en N+15.18 (AR_06, 1.08 m sobre el piso). Detiene al
  caminante.
- **Ventanas del piso 3 en arco rebajado** (flecha 0.45 m, clave a 2.40), con anillo de ladrillo,
  marco de madera siguiendo la curva y retícula recortada bajo el arco (render).
- **Pilastras de ladrillo** en el frente retrocedido (pisos 5–7) sobre los dos muros entre las
  tres crujías (x 15.79 y 21.64), de N+14.10 al remate del antepecho de cubierta (render, AR_06).
- Bandas de ladrillo en cada borde de losa (ya estaban); apliques arriba/abajo entre ventanas en
  los pisos 2–4 (los faroles de N1 se conservan).
- **Calidad**: el detalle fino de la fachada de la torre (balaustres, tejas, materas y plantas,
  junquillos de la retícula, halos de los apliques) va en un grupo por piso (`P3d`…) que se apaga
  desde el nivel "baja" (`DETAIL_MAX_TIER` en main.ts); pasamanos, losas, marcos y la teja como
  plano quedan. Vista general (1440×900, swiftshader): alta 897 llamadas / 564 k triángulos;
  baja 445 / 215 k.
- Dudas: en el render aparecen ventanitas angostas entre las ventanas de los pisos 3–4 que no
  están en planta ni en AR_06; no se modelaron (manda el plano).

## Ajustes de Luisa (4-dic-2026, rama `torre/ajustes-luisa`)

1. **Balcón compartido en el piso 2**: los tres apartamentos son para tres hermanos; un solo
   balcón corrido con la medida del plano N2 / AR_06 (10.63–25.05, 1.00 m), la misma baranda de
   madera, materas en los extremos y frente a los machones entre ventanas. Pisos 3–4 siguen con un
   balcón por ventana.
2. **Terraza del piso 5 con muritos**: dos muros bajos de 1.10 m (revoque blanco, remate de
   concreto) en las líneas de las pilastras / muros medianeros (x 15.71–15.86 y 21.56–21.71), del
   antepecho a la fachada retrocedida: cada apartamento con su terraza. Bloquean al caminante.
3. **Cubierta de teja hacia el vacío** (`scene/torre/cubierta.ts`, datos en `torre.ts`
   `roofFacets`): cuatro faldones de teja de barro que caen hacia el vacío central (pendiente
   15 %, `ROOF_PITCH`), con limahoyas en las diagonales; el vacío queda abierto con canal (zinc)
   alrededor, remate de tejas y cuatro bajantes en sus esquinas. Los muros del perímetro suben con
   la cubierta y terminan 0.25 m sobre la teja con remate de ladrillo; casetas de escaleras y
   ascensor se conservan. **Ojo**: con luces de hasta 17.6 m desde el vacío, la cumbrera del
   perímetro queda ~2.4 m (frente) a 2.6 m (fondo) sobre la losa; con menor pendiente baja ese
   muro (p. ej. 12 % → ~1.9–2.1 m). Pendiente a confirmar con la arquitecta.
4. **Ventiladeros**: los dos "vacío" de las plantas junto a las zonas de ropas (x 10.25–11.59 y
   15.86–17.26, y 16.23–17.8), N2–N7. Quedan abiertos al aire (vano en cada losa y en la cubierta,
   con brocal). *(2.ª ronda, ver abajo: sin reja interior, muro hacia el corredor.)*
5–6. **Lámina eliminada**: el revestimiento de medianera del piso 5 se dibujaba también a lo largo
   de la terraza (0–3.30) y sobresalía como un plano beige de piso a techo sobre el extremo de la
   cornisa. Ahora la medianera del piso 5 empieza en el retroceso (y = 3.30); la terraza termina con
   su antepecho.
7. **Terraza posterior N1**: la placa del DWG llegaba hasta 1.1 m afuera del muro (y 45.51 en el
   extremo oeste), una franja enchapada que sobresalía de las jardineras. La placa ahora termina en
   la cara del muro hacia la calle (D + 0.22); afuera solo las jardineras colgadas y sus ménsulas de
   ladrillo, que llegan hasta el extremo oeste del muro (x = 0) y rematan con jardinera + ménsula.
- La cornisa de teja termina en dos cabezales de revoque con el remate inclinado: ninguna teja
  asoma por los extremos.

## Ajustes Luisa, 2.ª ronda (4-dic-2026): escalera N1 → piso 2, rejas, huecos

**Escalera N1 → piso 2 (ambos núcleos).** La sección BB' dibuja 4 tramos apilados (6+6+7+4) en
un pozo de 2.40 × 4.15 m: debajo de cada tramo quedaba ~1.85 m libre y bajo la losa del piso 2
1.69 m (la cabeza "salía" al piso de arriba). Con 4 tramos en ese pozo **no es posible** dar 2.10 m.
Se rehízo como **una sola U** dentro de los mismos muros del núcleo, con las mismas 23
contrahuellas de 0.1826 de la arquitecta:

- tramo 1 por el carril de la puerta (A): 10 huellas de **0.25** desde x = n7 − 2.50 (descanso de
  0.40 m + el del carril B junto a la puerta de N1, que abre hacia afuera como en el DWG);
- descanso en el muro del fondo a N+2.01;
- tramo 2 de regreso (carril B): 11 huellas de 0.25 hasta la losa del piso 2, que cubre el carril B
  hasta la última contrahuella y el carril A hasta la primera nariz (descanso del tramo al piso 3);
- altura libre mínima medida sobre cada nariz y descanso: 2.98 m al caminar, 2.68 m en todo el
  edificio (sótanos); `scripts/verify.ts` lo comprueba con 2.10 como mínimo, la cámara no
  atraviesa losas (y en `main.ts` el ojo se limita 0.15 m bajo el techo del pozo).
- **Llegada de la escalera común (P2–P7)**: Luisa (3.ª ronda): no hay puerta después de subir
  ("sales al pasillo directamente"). Se quitaron la hoja, el marco y el muro del vano en la
  escalera común. La llegada queda abierta de piso a techo hacia el corredor.
- **Escalera de emergencia**: conserva su recinto y la puerta cortafuego en todos los pisos
  (4.ª ronda). El muro del vano se alargó hasta el marco (había una rendija de 5 cm a toda
  altura por la que se veían los tramos).
- **Barandas y vacío**: el antepecho norte del vacío llega hasta la cara sur de la escalera
  común (se cerró la rendija de la losa bajo los tramos). En todo borde abierto de tramos y
  descansos (lado del vacío, ojo de escalera) hay baranda continua de 1,05 m con balaustres
  cada 0,10 m, unida al antepecho y a las barandas del ojo.
- **Ascensores (P2–P7, también N1)**: el frente del foso (muro a ambos lados y entre las
  dos puertas, y sobre el dintel de 2,10) estaba sin dibujar en la torre: se veían dos
  paños de revoque al fondo del hueco, la botonera flotaba y una imposta cruzaba el vestíbulo.
  Ahora cada rellano tiene muro, marco y dintel de acero, umbral, dos hojas correderas
  (0,92 × 2,10), indicador sobre la puerta y botonera en caja sobre el muro, de N1 a P7.
- **Poste negro**: era una bajante del canal de la cubierta en la esquina del vacío junto a la
  escalera, suelta a 3 cm del borde. Ahora hay dos bajantes, en las esquinas sur del vacío (lejos de
  las escaleras), pegadas al canto de las losas con abrazadera en cada piso.
- Sin el descanso intermedio del lado de la puerta ni su baranda; la losa del piso 2 llega al borde
  del tramo (y = yd + 0.05) y la última contrahuella empata con su canto: sin rendijas.
- **Dudas para la arquitecta**: huella 0.25 < 0.28 de la NSR-10 K.3.8.3 (el pozo no da para más con
  23 contrahuellas y 2.10 libre); descansos de 0.40 m en los extremos (se completan con el carril
  vecino). La alternativa conforme sería alargar el núcleo o mover la puerta del piso 2.

**Rejas.** Ninguna reja adentro: el lado de cada ventiladero hacia el corredor se cerró con muro de
revoque (piso a techo, empata con los muros del plano, bloquea al caminante). La **única** reja del
edificio está por fuera, en la ranura del ventiladero oeste abierta a la fachada lateral (canto de la
losa x ≈ 10.15, y 16.21–17.81, entre el bloque del frente y el ala oeste), de piso 2 a la
cubierta, al ras de la fachada, un solo diseño (pletinas negras cada 0.11 m, marco y 3 travesaños,
como las barandas). Si el "volado" que señaló Luisa es otro (p. ej. la ranura de la fachada este,
x 25.45–26.96, y 9.79–11.35), basta cambiar `exteriorGrilles` en `src/torre.ts`.


- **Tramos y barandas (Luisa 4-dic-2026, 6.ª)**: cada tramo tiene losa inclinada de revoque
  en el intradós (sin losas escalonadas a la vista); los descansos son una sola placa de
  canto limpio. Los balaustres van del zócalo / cuerda inferior (fija al tramo) al pasamanos
  (1,05 m, cada 0,10 m). En el lado del vacío la escalera común queda a ras del núcleo, con
  fascia en el borde norte del vacío. En la llegada del P2, el borde en L del vano de bajada
  tiene baranda completa (ya no un pasamanos suelto en escuadras).
- **Puertas de la escalera de emergencia (P2–P7)**: cerradas al cargar, se abren y cierran
  con E como las demás; marco y dintel hasta el cielo de la losa, vano ajustado a la hoja.
  Cerrada, no se ve la escalera desde el corredor.


- **Interiores y puertas de apartamento (Luisa 4-dic-2026, PAR-6)**: todas las puertas de
  los apartamentos (acceso e interiores, baños incluidos) de P2–P7 nacen cerradas, se abren
  y cierran con E como las del N1, con marco, jambas, hoja de paneles y manija (detalle
  tomado de Edificio Almendra). Los recintos tienen suelo de roble o cerámica, zócalos,
  mesones con salpicadero, sanitarios y luces de detalle (apagadas en calidad «baja»).
  No se mueven los muros del plano.

- **Ajustes Luisa 6 (PAR-6.1)**: pintura interior blanco cálido (el revoque rosa
  queda en fachada y zonas comunes), cielo neutro, luces más frías; cocinas con
  alacenas, campana, grifo curvo y quemadores redondos; salas con sofá de
  cojines, alfombra, mesa de centro y TV; alcobas con ropa de cama y mesas de
  noche; baños con azulejo de gran formato, espejo y toallero. El detalle fino
  se apaga en calidad «baja». El plano no se mueve.


## Ajustes Luisa 7 (PAR-6.2, 4-dic-2026): interiores, puertas a escuadra y escalera de emergencia rehecha

**Escalera de emergencia: lo que dibujan los planos** (DWG `ARQ_EDIFICIO PARQUE TORRE PLANEX.dwg`, núcleo extraído por `scripts/extract-torre.py`; las láminas PDF Layout1–7 solo rotulan "escalera / sube / baja", sin cotas de peldaño):
- Núcleo este (a la entrada de los baños): x 21,156–25,256, y 21,459–23,859 (4,10 × 2,40 m), escalera en U.
- Por piso: **2 tramos de 8 contrahuellas** (7 huellas de 0,30 m entre n0 = 22,158 y n7 = 24,258) más un **descanso intermedio** de 1,00 m (x 24,258–25,256) contra el muro del fondo. El **descanso de piso** (x ≤ 22,158) queda del lado de la puerta.
- Tramo A: sube hacia el este desde el piso (carril y < 22,609). Tramo B: sube hacia el oeste hasta el piso de arriba (carril y > 22,709). **Ojo de 0,10 m** en y = 22,659, sin muro.
- Contrahuella: 0,1875 m en los sótanos (3,00 / 16) y 0,2062 m en la torre (3,30 / 16). N1→P2: 23 × 0,1826 en una U de 10 + 11 huellas de 0,25, con descanso a N+2,01 (sin cambios).
- Ancho de tramo: unos 1,10 m (de muro a ojo).

**Rehecho:** cada piso tiene un solo modelo de pasamanos (`stairRailPlan` en `circulacion/stairDraw.ts`), que usan tanto el render como verify:
- En el ojo, una baranda de 1,05 m por tramo que sigue la pendiente de ese tramo. Cada una termina en pilarotes: al pie del tramo A, en el descanso intermedio (común a los dos tramos) y al llegar el tramo B al piso de arriba. Los balaustres se apoyan en las huellas.
- En los muros, un pasamanos de 0,90 m con ménsulas a lo largo del tramo A, que da la vuelta al descanso por los muros y sube por el tramo B. Hace un cuello de cisne en n7.
- En la escalera común, el lado del vacío lleva una baranda completa de 1,05 m.
- Ningún pasamanos cruza otro, tampoco los del tramo de arriba o de abajo. No hay piezas sueltas.

**Cerramiento (P2–P7):** se cerraron tres huecos del DWG que dejaban ver los tramos rojos desde el corredor:
- La ranura de 0,45 m a la izquierda de la puerta (esquina norte).
- La franja de 0,29 m del ducto al este del núcleo, que se veía desde la hab. ppl del 210.
- La franja muerta de 0,35 m al norte del tramo B, donde el pasamanos de muro no tenía muro.

Ahora la única abertura es la puerta. verify lanza ~33 000 visuales por piso desde el corredor.

**Puertas de N1 y sótanos:**
- El cabezal es de acero (o laca en los baños), del mismo material que las jambas, va a ras de la hoja y ocupa todo el fondo del vano. Encima, muro macizo hasta la losa. Así no queda ranura sobre la hoja ni dintel beige de 10 cm.
- verify comprueba que las 452 puertas tengan cabeza horizontal, hojas a escuadra del muro (las del apartamento, a escuadra de su propio muro, que en la torre va unos grados fuera de eje), hojas de igual altura y del ancho del vano.

**Interiores:**
- Cocinas con alacenas, zócalo retranqueado y frentes con manija. El fondo se detecta con sondas de 5/10/15 cm (antes fallaba en el 301). Vidrio negro de salpicadero en los tramos con estufa.
- Sofás y cama con piezas redondeadas (RoundedBoxGeometry). Paleta arena/salvia.
- Placa con el número del apartamento en cada puerta de acceso (dígitos de 7 segmentos en acero).
- La pintura blanca cubre también remates de muro, jambas, revelos y caras junto a baños.

## Ajustes Luisa 8 (4-dic-2026): barrido de pintura, cerramientos N1/sótanos, escalera común vs DWG

**Pintura de los apartamentos.** La franja rosa junto a la ventana de la alcoba del 210 era la cara interior de un vano `window?` del DWG (antepecho y dintel en el muro x 25,26–25,55, y 21,31). La pintura solo recorría los muros. Ahora `src/scene/torre/aptPaint.ts`, que es lógica pura del plano y comparten el render y verify, pinta todas las caras sólidas que dan a un recinto del apartamento:
- muros, dinteles de vanos abiertos y de puertas, antepechos y dinteles de `window?`;
- revelos, jambas, antepechos y cabezas de ventanas, por **los dos** lados cuando ambos son interiores (antes solo por uno);
- remates de muro cortos.

Lo hace en tramos de 0,10 m que se fusionan. Las ventanas solo recortan muros de su mismo eje y que de verdad tengan hueco: una ventana dibujada dentro de un muro macizo ya no deja la banda de 1,5–2,4 m en rosa (baño del 301).

verify toma muestras de todas las caras de muros, dinteles, antepechos y vanos visibles desde los recintos de cada apartamento (P2–P7), a 3 alturas por banda, unas 88 500 muestras en total, y falla si alguna queda en el revoque del corredor.

**Cerramientos de escalera en N1 y S1–S3.** Es el mismo barrido de visuales que en P2–P7, para las dos escaleras (común y de emergencia). Parte de los puntos caminables alrededor del núcleo hacia los tramos, con los muros, columnas y jambas de puerta de cada nivel, y solo se admite la visual que cruza la puerta cortafuego. Se lanzan unas 74 000 visuales y no hay fugas. La única que apareció, la rendija de 5 cm entre la hoja de fire-1 y el muro en N1, está tapada por la jamba de acero que ya se dibujaba. En P2–P7 la escalera común llega abierta al corredor, sin puerta (Luisa, 3.ª ronda), así que allí no se le pide cerramiento.

**Escalera común: lo que dibuja el plano** (bloque `E_piso1a2` del DWG, igual en sótanos y torre):
- Núcleo x 11,651–15,801, y 27,729–30,129 (4,15 × 2,40 m), escalera en U.
- 8 líneas de nariz cada 0,30 (x 12,701 → 14,801): 7 huellas por tramo, **2 tramos de 8 contrahuellas**. Contrahuellas numeradas 1–8 por el carril sur subiendo al este y 9–16 por el carril norte de regreso al oeste; la 16 llega al descanso de piso en x 12,50.
- Descanso intermedio de 1,00 m (x 14,801–15,801) contra el muro del fondo. Descanso de piso de 1,05 m del lado de la puerta.
- Ojo: una sola línea en y = 28,929. Tramos de 1,20 m de ancho.

El modelo coincide: narices, descanso a +8 contrahuellas, 16 contrahuellas por piso (0,1875 en sótanos y 0,2062 en la torre), losas inclinadas bajo cada tramo y pasamanos del mismo modelo de la emergencia. No hizo falta rehacerla. verify compara ahora, para las dos escaleras, las narices, el ojo, el sentido de subida, los tramos y el descanso del modelo contra el bloque DWG, en un piso de sótano y uno de la torre. La comparación gráfica la hace `scripts/stair-dump.ts` + `scripts/stair-plan-vs-model.py`.

## Apto 201 / columna x01: distribución contra el DWG (Luisa, 11-dic-2026)

Datos en `src/apto201.ts` (caras interiores de muro A-MUROS de la planta N2; idéntica en N3–N7).
Espacios: Estudio 1,63 × 2,19 (3,56 m²) · Habitación 1 2,18 × 3,21 (7,00) · Hall de acceso
1,63 × 3,76 (6,11) · Pasillo 1,10 × 6,04 (6,65) · Baño social 2,25 × 1,30 (2,92) · Baño principal
2,28 × 1,20 (2,74, desde la habitación principal) · Habitación 2 · principal 2,87 × 3,10 (8,90) ·
Habitación 3 2,95 × 2,70 (7,97) · Cocina 4,22 × 1,80 (7,27, hasta la barra) · Sala · comedor
3,12 × 2,70 (8,43) · Zona de ropas 1,02 × 1,90 (1,94) · Balcón 2,91 × 0,75 (2,19). Neto 65,67 m²;
área de lámina 74,67 m².

- Puertas interiores: las bisagras del DWG caen dentro del muro perpendicular al vano, y
  `doorOpenings.orient` abría el vano en ese muro (baño social ↔ hab 1, entre los dos baños,
  estudio ↔ hab 1, hab principal ↔ hab 3 con dos hojas en el mismo punto, sala ↔ ropas) y dejaba
  los siete vanos reales abiertos y sin hoja. Ahora `interiorX01` pone cada hoja en su vano libre
  del DWG (0,90 alcobas/estudio, 0,80 baños/ropas), sin cortar muros.
- Baño social: el tramo A-MUROS de 0,50 m donde el DWG dibuja la ventana alta *U186 quedaba como
  muro suelto de piso a techo junto al vano; es la ventana alta (antepecho 1,50, como en el baño
  principal).
- `roomAt` del x01 por polígonos (HUD «Apartamento 201 · Hall de acceso», etc.); cerámica de piso
  exacta por espacio; ventanas interiores pintadas con su antepecho real (antes el antepecho en
  estuco se veía rosado).
- Rótulos (solo Piso 2): rótulo de piso con nombre, medidas y área + placa de pared a 1,60 m
  (`scene/torre/x01Signs.ts`).
