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

## Pendiente

- La cámara del recorrido, al chocar con un mueble, a veces queda pegada al mesón o al muro y el encuadre no muestra la cama o el sanitario de frente. El modelo está; el encuadre automático no siempre. Conviene recorrer a pie el baño y la alcoba de cada apartamento en el visor.
- El recinto de la escalera de emergencia no se perfora para una puerta de apartamento que el DWG dibuja sobre ese muro: la hoja abre hacia el cuarto y el cerramiento sigue macizo, como pidió la revisión anterior.
- Contrahuella, huella corta del tramo N1→P2 y pendientes de las rampas de sótano siguen como preguntas a la arquitecta (`docs/PENDIENTES.md`). No se movieron cotas del plano.
