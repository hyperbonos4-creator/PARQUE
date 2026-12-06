# Recorrido: escaleras y piso 1 de vivienda

Recorrido en primera persona (modo Recorrer, ojo a 1,65 m) de las dos escaleras, de S3 al piso 7, y de los apartamentos del piso 1 de vivienda (P2, N+4,20). Las plantas de los pisos 2–7 comparten la misma construcción, así que el amoblado y las puertas corregidos valen en todos los pisos.

Capturas: `docs/verificacion/recorrido-escaleras-piso1/despues/`. Se regeneran con el visor construido:

```bash
npm run build && npx vite preview --port 4178
node --experimental-strip-types scripts/poses-recorrido.ts
node scripts/shots-recorrido.mjs http://127.0.0.1:4178/ docs/verificacion/recorrido-escaleras-piso1/despues
```

## Errores encontrados y corregidos

1. **La hoja abierta se metía en el muro.** El bloque del DWG trae un arco de unos 78°, no de 90°. El visor giraba siempre 90° desde el extremo que apunta al cuarto, y ese exceso enterraba la hoja en el muro. Ahora la hoja en reposo queda en el vano (el extremo del arco que no atraviesa muros) y abre hacia el lado libre, hasta 90° si cabe y menos si un muro o un mueble está en el barrido. `npm run verify` comprueba que ninguna hoja abierta atraviese un muro y que la hoja cerrada no quede dentro del muro.

2. **El vano no estaba calado en el muro.** En muchas puertas el muro seguía macizo detrás de la hoja: cerrada, la hoja desaparecía dentro del revoque; abierta, no se podía cruzar. El vano se recorta del muro (salvo el cerramiento de la escalera de emergencia, que sigue cerrado y solo se ve por su puerta). El dintel queda sobre ese vano y no como una aleta dentro del cuarto.

3. **En la salida al balcón no se leía el vidrio.** Las puertas-ventana del parque y de la torre usaban el vidrio de vitrina (opacidad 0,24) y unas cortinas de lino que tapaban el paño de lado a lado. Hay un vidrio propio (`glazing`): más cuerpo, marco de madera y reflejo del cielo. Las cortinas quedan recogidas en las jambas. La pintura interior ya no pone una placa opaca de antepecho sobre el vidrio que llega al piso.

4. **Muebles mordiendo el muro.** Los bloques del DWG entran unos centímetros en el muro. El bbox se recorta hasta la cara del muro antes de construir el mueble, y el amoblado nuevo no sale del vano.

5. **Amoblado al nivel de Almendra** (referencia: visor de Edificio Almendra, `fur7.js`). En todos los pisos, porque la planta tipo se repite:
   - Cama a escuadra contra el muro corto: cabecero tapizado, base, patas, colchón, edredón, pie de cama y almohadas, con aristas rectas.
   - Mesitas de noche a los lados del cabecero, solo si el sitio está libre (muro, puerta, ventana y barrido).
   - Closet con zócalo, cuerpo laqueado y puertas con tirador, sin caja que atraviese el muro.
   - Ducha con plato, desagüe, rociador y mampara de vidrio con perfilería cromada en el lado abierto.
   - Cocina con mesón de cuarzo a ras del mueble (sin volado hacia el muro), alacenas, campana y estufa.

## Capturas clave

| Qué | Archivo |
| --- | --- |
| Escalera común en S3, ojo a 1,65 m | `docs/verificacion/recorrido-escaleras-piso1/despues/escalera-comun-S3.png` |
| Escalera común al llegar al piso 2 | `docs/verificacion/recorrido-escaleras-piso1/despues/escalera-comun-P2.png` |
| Escalera común en el piso 7 | `docs/verificacion/recorrido-escaleras-piso1/despues/escalera-comun-P7.png` |
| Escalera de emergencia en el piso 2 | `docs/verificacion/recorrido-escaleras-piso1/despues/escalera-emergencia-P2.png` |
| Puerta-ventana del piso 1, marco y vidrio | `docs/verificacion/recorrido-escaleras-piso1/despues/208-vidrio.png` |
| Puerta de apartamento abierta hacia el cuarto | `docs/verificacion/recorrido-escaleras-piso1/despues/puerta-abierta.png` |
| Cocina del piso 1: mesón, estufa y campana | `docs/verificacion/recorrido-escaleras-piso1/despues/cocina-estufa.png` |
| Escalera de emergencia en S3 | `docs/verificacion/recorrido-escaleras-piso1/despues/escalera-emergencia-S3.png` |

En la misma carpeta hay tramos intermedios (S2, S1, N1, P4, P5) y vistas de baño, habitación y vidrio de los diez apartamentos del piso 1.

## Revisión de acabados (después del PR #5)

El paño negro de la cocina no era un muro: era el salpicadero en `tvGlass` (`#0c0d0f`), a todo el ancho del mesón, y la campana llevaba un filtro negro. Las capturas `202-hab` y `204-hab` del recorrido a pie caían dentro del mesón porque el caminante, al chocar, se empuja solo. El encuadre nuevo es una cámara libre (no el caminante) parada en el cuarto.

1. **Salpicadero.** Franja de enchape claro de 60 cm (`bathTile`, junta oscura, un poco de brillo) sobre el muro más cercano a la estufa, con un remate de roble. La campana es acero. Se ve en `cuartos/202-cocina.png` y `cuartos/203-cocina.png`.
2. **Lavamanos.** El mueble flotante tenía los ejes cruzados y salía como astillas. Ahora es un mueble de nogal de 0,38 a 0,82 m, mesón de cuarzo, poceta, grifería y espejo en el muro. El baño `203-bano-1` muestra sanitario, mueble, espejo y enchape.
3. **Mampara.** El vidrio del lado largo de la ducha usaba los ejes al revés y leía como un plano. Quedó una hoja de 8 mm con perfil cromado.
4. **Camas de 206 y 207.** Esos cuartos no traen bloque de cama en el DWG. Se apoya una cama contra el muro, dentro del cuarto, sin pisar el barrido de la puerta.
5. **Baranda roja.** Los balaustres de la escalera de emergencia usan el mismo rojo que el pasamanos y nacen en la huella.
6. **Franjas amarillas.** Las bandas de riesgo de las columnas del sótano ya no llegan al borde de la losa de la escalera (margen 1,4 m).

Encuadres de los 10 apartamentos (31 alcobas, 12 baños, 2 cocinas, balcón, puerta y baranda): `docs/verificacion/recorrido-escaleras-piso1/cuartos/`. Se regeneran con:

```bash
node --experimental-strip-types scripts/poses-cuartos.ts
node scripts/shots-cuartos.mjs http://127.0.0.1:4178/ docs/verificacion/recorrido-escaleras-piso1/cuartos /tmp/poses-cuartos.json
```

La comparación lado a lado con el visor de Almendra está en `docs/verificacion/recorrido-escaleras-piso1/comparacion-almendra/`.

## Capturas de esta revisión

| Qué | Archivo |
| --- | --- |
| Alcoba 201, cama en esquina | `docs/verificacion/recorrido-escaleras-piso1/cuartos/201-alcoba-1.png` |
| Alcoba 206, cama, almohada y closet | `docs/verificacion/recorrido-escaleras-piso1/cuartos/206-alcoba-1.png` |
| Alcoba 208, cama desde el cuarto | `docs/verificacion/recorrido-escaleras-piso1/cuartos/208-alcoba-1.png` |
| Baño 202, sanitario y mueble | `docs/verificacion/recorrido-escaleras-piso1/cuartos/202-bano-1.png` |
| Baño 203, sanitario, mueble y espejo | `docs/verificacion/recorrido-escaleras-piso1/cuartos/203-bano-1.png` |
| Baño 204 | `docs/verificacion/recorrido-escaleras-piso1/cuartos/204-bano-1.png` |
| Cocina 202, salpicadero de 60 cm | `docs/verificacion/recorrido-escaleras-piso1/cuartos/202-cocina.png` |
| Cocina 203 | `docs/verificacion/recorrido-escaleras-piso1/cuartos/203-cocina.png` |
| Balcón, vidrio y puerta | `docs/verificacion/recorrido-escaleras-piso1/cuartos/balcon-vidrio.png` |
| Puerta abierta hacia el cuarto | `docs/verificacion/recorrido-escaleras-piso1/cuartos/puerta-abierta.png` |
| Baranda roja de emergencia | `docs/verificacion/recorrido-escaleras-piso1/cuartos/escalera-emergencia-baranda.png` |

## Pendiente

- En varias alcobas el cabecero queda grande en primer plano: el cuarto del plano no deja 2 m libres al pie de la cama (la cocina o un muro están ahí) y la cámara se para en la esquina que sí está libre. La cama, la almohada y el closet se leen; no es todavía el encuadre frontal holgado de Almendra.
- El recinto de la escalera de emergencia no se perfora para una puerta de apartamento que el DWG dibuja sobre ese muro: la hoja abre hacia el cuarto y el cerramiento sigue macizo.
- Contrahuella, huella corta del tramo N1→P2 y pendientes de las rampas de sótano siguen como preguntas a la arquitecta (`docs/PENDIENTES.md`). No se movieron cotas del plano.
