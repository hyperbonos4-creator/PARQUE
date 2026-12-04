# Pendientes

## Resuelto en `fase1-completa`

- **Overlay 06 y muros.** La geometría combina `A-MUROS`, `MUROS`, `PS-ARQ-MUROS`, los paños de `PS-ARQ-PUERTAS` y lo que solo está en la lámina AR_02 (40 columnas, muros de escalera, paños rayados). 72 muros, 31 vitrinas, 40 columnas. El overlay se registra con escala de rótulos y los dos cuadrados de 0,70 m (ductos de basura), residual 0,0 cm. Aristas de local sin muro: 0 de 83 (antes 39). Rayos que escapan de los locales: 0 de 432 (antes 269). Ver `npm run verify`.
- **Fachada al parque.** Vestida según los renders y el fotomontaje. Sin pisos 2–7.
- **3D en espejo.** El visor dibujaba y del plano como +z, lo que reflejaba el edificio respecto a la lámina. Ahora la planta y el 3D coinciden con AR_02.
- **Recorrido y accesibilidad.** Esc sale del recorrido, `aria-pressed` en los botones de modo y vista, etiqueta en el canvas, un solo `keydown`, joystick y diseño para celular.
- **three.js** en su propio chunk; `DoubleSide` solo en vidrio, tela y textos.

- **Materiales.** Texturas PBR generadas de los renders, el fotomontaje y la foto del parque; el tablero se genera con `scripts/material-board.py` (no se versiona: lleva recortes de las referencias). Columnas comprobadas contra el bloque estructural del DWG (≤ 2 mm).

- **Acabados comerciales (Andrea, 3-dic-2026).** Piso de porcelanato pulido con reflejo, mobiliario bistró de ratán y nogal, bancas-jardinera de concreto y roble, jardineras con plantas finas, sombrillas. Ver `docs/auditoria-planos.md` §10 y `docs/materiales.json`.
- **Ajustes del cliente (3-dic-2026, segunda ronda).** Pasaje vacío; muros solo del DWG (sin zócalos ni muretes); las 25 puertas con un solo sistema (cerradas, E abre/cierra); puertas y cabinas de baño finas; plantas delicadas en las jardineras. Ver `docs/auditoria-planos.md` §11.
- **Terreno real del frente (arquitecta, 3-dic-2026).** Andén en pendiente P-0 N+0.00 → P-1 N−1.00 (16,22 m), 2 escalones, zócalo en revoque, rampa de ingreso toda dentro del arco, 1,75 m hasta la puerta del DWG, pendientes reales 32,6 % / 25,1 %, porcelanato del piso y recorrido a pie sin saltos. Ver `docs/auditoria-planos.md` §12.
- **Sótanos S1–S3 (pt41u, 3-dic-2026).** Losas, muros y columnas del DWG (≤ 0,1 cm), 24 parqueaderos numerados por nivel (72) y 2 zonas de motos, escaleras, ascensores, puertas de acero, rampas de 4,50 m desde la calle posterior (S1 y S2 suben, S3 baja), cortinas abiertas, iluminación LED; menú «Sótanos» y recorrido a pie desde la calle con colisiones. Ver `docs/auditoria-planos.md` §14.
- **Escaleras, ascensores y entradas (pt43u/t44u, 3-dic-2026).** Escalera común y de emergencia continuas N1 ↔ S1 ↔ S2 ↔ S3 (16 × 0,1875 m), puertas de acero con E, muros de la escalera común tomados de AR_01/02; ascensores A/B con botonera (1, S1–S3; 2–7 deshabilitados), llamada, puertas animadas e indicadores; vados continuos en las tres entradas vehiculares. Ver §15.
- **Revisión t45 (3-dic-2026).** Pozos de escalera abiertos (ojo con baranda, piso N1 perforado), ascensor sin vacío al abrir, letreros fuera de las puertas, frente de cuartos técnicos S2, sin muro colgante en S3, puerta posterior sin parral, terraza sin caída, escalera posterior libre. Ver §16.
- **Revisión t46–t48 (3-dic-2026).** Vanos vehiculares limpios (sin caja ni dintel), columna de S2 apoyada en la rampa, cámara sin temblor contra muros y barandas (30/60/144 fps), portones enrollables con E (abiertos al cargar, cerrados bloquean), escalera común sin rendijas, parpadeo general eliminado (plano cercano 0,10, capas de profundidad, `npm run zscan` = 0). Ver §17. t49: portón visible abierto (caja, rieles, barra) y puertas dobles sin rendija (tapajuntas), §18.

## Abierto
- **Rampas de los sótanos:** pendientes de 22–26 % en la jamba baja y hasta 38,9 % en S3 (calle alabeada a lo ancho de cada puerta); altura libre de 1,63 m (S2) y 1,78 m (cajones 23–24 de S3) bajo la rampa del nivel de arriba; AR_07 acota 1,02 m bajo S2 contra 1,00 de Andrea. Confirmar con PLANEX (§14).
- Escaleras/ascensores: contrahuella sin cota, vano de 0,45 m en el muro norte de la escalera de emergencia, uso de la escalera común como evacuación, tramo N1 → N2 cerrado con cadena (pisos 2–7).
- Sótanos: puerta del cuarto técnico de S2 (no hay bloque), acabados y demarcación reales, luminarias; escalera lateral: el DWG la proyecta 14 cm más al poniente que el video t40 (descanso al pie 1,22 vs 1,08 m).
- **Cota 16,25 % del tooltip** vs pendiente real 32,6 % / 25,1 % en 1,75 m (puerta del DWG). Confirmar con la arquitecta qué midió.
- **Rampa del ingreso vs NTC 4143:** la rampa construida (32,6 % en 1,75 m) no cumple (máx. 10 % adecuado / 12 % básico para 1,5–3 m); decidir con PLANEX alargar, partir con descanso o cambiar el perfil del andén. Sin pasamanos en el modelo de la arquitecta. Ver §12.
- Posición exacta de P-0/P-1 (16,22 m del SKP vs 16,02 m de la fachada del DWG) y terreno a la izquierda de P-1 (aquí plano en N−1.00).
- Acabados de la plazuela (Andrea): confirmar referencia comercial del porcelanato (formato, tono, marca), ratán y mesas; las 3 sombrillas y las plantas de las jardineras son propuesta (no están en el plano).

- Materiales: la arquitecta no tiene más especificación; las decisiones (tolete prensado, zócalo rústico, rosa palo, bronce/negro, adoquín, placas de número) se tomaron de las fotos y están en `docs/materiales.json`. Si llega una especificación, cambia `scripts/make-textures.py`.
- La fachada posterior del plano tiene cuatro arcos y una puerta recta; los renders, cuatro arcos. Se sigue el plano.
- El video menciona en el SketchUp un ingreso nuevo a otro parqueadero que el DWG no tiene.

- El SketchUp más reciente que mostró PLANEX no se ha entregado; el modelo sigue los planos del 26-06-26.
- Sin pilastras de ladrillo: los renders dejan las esquinas en estuco.
- Muros de la plazoleta sin vestir (estuco liso); el plano no da materiales interiores.
- El material fuente (PDF, DWG, JSON, fotos) sigue en el repositorio público y en su historial (commit `e7e6f7a`). Sacarlo requiere reescribir la historia: decisión del propietario.

## Auditoría de planos (2026-12-03) — preguntas abiertas a PLANEX

Ver `docs/auditoria-planos.md`.
- ~~Nivel del andén y de la "rampa de bajada" del ingreso (sin cota).~~ Cerrado 3-dic-2026 con las capturas de la arquitecta (§12); falta confirmar P-0/P-1 y la rampa con el SKP actualizado.
- Contrahuellas N1→N2: la planta dibuja 16 (3.00 m) y la altura es 4.20 m.
- ~~Vitrinas a piso o con antepecho y escalones.~~ Cerrado 3-dic-2026: el cliente decidió vidrio hasta el piso, sin zócalo, en todo el N1.
- Alturas de puertas interiores y acabados de baños.
- Anchos de fachada: AR_02 vs AR_06 difieren hasta 8.4 cm (se usa la planta).
- Archivo SketchUp (.skp) original.

## Del SketchUp (parque.skp, 2-dic-2026) para fases siguientes

- Torre en el SKP: N1 0.00–4.20; luego pisos a 4.20, 7.50, 10.80, 14.10, 17.40 y 20.70 (3.30 piso
  a piso, losa 0.20). Grupos «piso 2» (N2–N4), «piso 2#1» (N5) y «piso 2#2» (N6–N7): variantes de
  la planta tipo. Hay copias en planta de los pisos 1, 2, 3, 5 y 6 a un lado del modelo.
- Sin sótanos ni parqueaderos en 3D: el acceso nuevo a parqueaderos del video **no** está en el
  archivo. Hay que pedir a PLANEX el archivo que lo tenga. (Los sótanos del visor salen del DWG, §14.)
- Sin materiales en las caras (todo blanco); las 4 texturas que trae son de la biblioteca estándar
  de SketchUp, no de la arquitecta (extraídas en /workspace/parque-skp/texturas, fuera del repo).
- Componentes 2D/3D de ambientación: camas, sillas (CHAIR7, stoel15), carros (NEW BEETLE),
  figura humana, bloques de parqueaderos y medidores del DWG importado.
- Puertas de los locales 101–118: no dibujadas en el DWG ni en el SKP. Se modeló una puerta
  provisional de 0,90 m por local (propuesta, no está en el plano; ver auditoría §7). PLANEX
  debe confirmar posición, ancho y giro.
