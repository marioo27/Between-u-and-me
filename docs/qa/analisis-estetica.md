---
name: Análisis de estética
overview: "Sub-análisis de estética de Between U & Me, solo informe. Dos pasadas independientes: (E1) revisar lo actual y (E2) sugerir mejoras. Se puede correr solo estética (E1, E2 o ambas) o dentro del plan completo."
todos:
  - id: e1-current
    content: "E1 Revisar lo actual: pantalla por pantalla, PASA/FALLA/NO APLICA, evidencia; sin rediseño"
    status: pending
  - id: e2-improvements
    content: "E2 Sugerir mejoras: arreglos exactos, 2–3 direcciones si el look es genérico, inventario de efectos; sin implementar"
    status: pending
  - id: e-report
    content: Informe de estética solo-lectura; cero código
    status: pending
isProject: true
---

# Análisis de estética — Between U & Me (solo informe)

Copia canónica para re-ejecutar. Padre: [`exhaustive-qa-suite.md`](exhaustive-qa-suite.md).

Hay **dos sub-análisis**. No mezclarlos en el informe.

| Código | Qué es | Qué entrega |
|--------|--------|-------------|
| **E1** | Revisar lo actual | Qué hay hoy: PASA / FALLA / NO APLICA, con evidencia |
| **E2** | Sugerir mejoras | Qué cambiar y cómo, a partir de E1 (o de una E1 mínima si no hay informe reciente) |

## Cómo pedirlo

- «Corre el análisis de estética» → **E1 + E2**
- «Corre solo la revisión de estética actual» / «E1» → **solo E1**
- «Sugiere mejoras de estética» / «E2» → **E2** (si no hay E1 reciente, hacer E1 primero y luego E2)
- «Corre el plan de QA exhaustivo» → entra en el modo **TODO** del padre

Siempre: **navegador del IDE**. **Sí abre la URL pública** `https://between-u-and-me.netlify.app`. También abre local `http://localhost:4200` (+ API `:3000` si la pantalla depende de salas). **Cero código / cero commits / cero docs**.

## Arranque mínimo de esta pasada

1. Abrir en el navegador del IDE la URL pública `https://between-u-and-me.netlify.app`.
2. Arrancar también el frontend local en `:4200`. Si hace falta sala: backend `:3000` y `GET /api/health`.
3. Recorrer **todas** las rutas de `frontend/src/app/app.routes.ts` en **pública y en local**: `/`, `/nhie`, `/impostor`, `/whoami`, `/cantante`, `/draft`, `/aleatorio`, `/nombres`, `/personalizacion`, `/creditos`, `/room`, `/room/:code`, `**` (404). Si aparece una ruta nueva, incluirla.
4. Viewports: **360px**, intermedios, **1440px**. ES y EN.
5. Interactuar: rellenar, navegar, volver atrás, setup de jugadores, partida local y (si aplica) sala. Capturas de los FALLA. Si pública y local se ven distinto, anotarlo.

Salas de varios usuarios: en local. En la URL pública, recorrer como visitante (abrir, navegar, jugar si hace falta ver una pantalla); no usar el sitio publicado para pruebas de carga.

No hace falta la escalera de salas N=1→5 ni la suite de tests: eso es el bloque funcional del padre. Sí hace falta ver la UI de sala si se está juzgando layout lleno, códigos o lobby.

## Reglas comunes (E1 y E2)

Mirar como un **cliente que entra por primera vez** y como un **diseñador exigente**. Nada de «en general está bien».

- Pantalla por pantalla, flujo por flujo, ruta por ruta.
- Si un criterio no aplica: **NO APLICA** y seguir. No saltárselo en silencio.
- Cada punto: **PASA**, **FALLA** o **NO APLICA**; **dónde**; **gravedad**; **evidencia**; en E1 el arreglo puede ser una línea de «qué está mal»; en E2 el **arreglo exacto**.
- Informe: fallos más graves primero. Dentro de estética, primero lo que más daña **entender, confiar y completar la partida**.
- No arreglar nada. No tocar lo que ya está bien.
- Buscar cagadas típicas de web hecha con IA.
- Ningún efecto por decorar. Si perjudica velocidad, móvil o accesibilidad: fuera.
- La «conversión» de este producto: entender el juego, montar la mesa y completar la partida (local o sala).

### Formato de cada hallazgo

```
- Criterio: …
- Resultado: PASA | FALLA | NO APLICA
- Dónde: pantalla / archivo / ruta
- Gravedad: crítica | alta | media | baja | n/a
- Evidencia: captura, URL, viewport, snippet o comportamiento observado
- Nota E1: qué falla hoy (sin rediseñar)
- Arreglo E2: qué cambiar exactamente (solo en pasada E2; no implementar)
```

En una pasada **solo E1**, omitir «Arreglo E2». En **solo E2**, cada propuesta debe apuntar al hallazgo E1 que la justifica.

---

## E1 — Revisar lo actual

Objetivo: fotografiar el estado real. **No** proponer direcciones nuevas ni rediseño. Si el look es genérico, E1 lo marca como FALLA y describe por qué; las 2–3 direcciones van en **E2**.

### 1. Dirección visual e identidad

- ¿Tiene una dirección estética clara y elegida a propósito (glassmorfismo, neumorfismo, claymorfismo, brutalismo u otra que encaje), o parece la plantilla de IA de siempre: gradiente morado, tres tarjetas redondeadas y todo igual que cualquier otra web?
- ¿Parece de **este** producto (Between U & Me: juegos de grupo, mesa, móvil), con su tipografía, sus colores y su textura, o podría ser de cualquier cosa cambiando el logo?
- ¿Hay un sistema de diseño consistente: tipografía, colores, espaciados, componentes, botones, tarjetas, formularios y estados repetidos igual en todas las pantallas? ¿O cada pantalla va por su lado?
- ¿La marca funciona como **sistema** y no como un solo logo y un solo color: versiones del logo, paleta completa, neutros, acento, tipografía y uso consistente? Revisar `frontend/public/brand/` (logo, mark, iconos de juego) vs lo que se ve en UI.
- Si se usa paleta por proporción áurea, comprobar la fórmula desde el color principal en HSB: acento = H − 137,5° con brillo al 95%; tono claro = misma H y S − 61,8%; tono oscuro = misma H y B × 0,382. Comprobar que los tonos y sombras salen del mismo tono, sin grises sucios sobre color. Si no hay esa paleta: **NO APLICA** a la fórmula, y evaluar igual si tonos y sombras son coherentes.
- ¿Los colores comunican lo que tienen que comunicar y el contraste se lee bien también en móvil y con luz?

### 2. Composición, texto y jerarquía

- Nada de texto de cuerpo centrado por defecto: alineado a la izquierda, con un eje claro de alineación y pocas líneas de alineación distintas. Un borde suelto es lo que hace que algo se vea «raro». (Excepción a evaluar, no a asumir: pantallas de juego tipo carta/revelación donde el centro es el patrón del género; documentar si el centro ayuda o perjudica.)
- Elementos relacionados agrupados por proximidad: título, explicación y botón tienen que leerse como un bloque cuando son un bloque.
- Jerarquía clara: en cada pantalla se sabe en un segundo qué es lo importante, qué sigue y qué es secundario. Foco en una cosa cada vez.
- Titulares equilibrados, sin una palabra huérfana en la última línea; longitud de línea legible, sin líneas larguísimas. Comprobar **ES y EN**.
- Nada de texto fino y pequeño que desaparezca; tamaños y pesos legibles en móvil.
- Comillas colgando fuera del bloque de texto para que todas las líneas empiecen en el mismo borde. Si no hay citas: **NO APLICA**.
- Números tabulares en precios, tablas y contadores para que los dígitos no bailen de ancho. Evaluar contadores, códigos de sala, puntuaciones y timers; precios: **NO APLICA** si no hay tienda.
- Ceros con barra en códigos y referencias para no confundir 0 y O. Evaluar el **código de sala** y cualquier referencia copiable.
- Botones con etiqueta en una sola línea, también en móvil pequeño; si la etiqueta parte, está mal. Comprobar ES y EN a 360px.
- Centrado óptico donde toque (por ejemplo iconos de play): que se vea centrado, no solo que matemáticamente lo esté.
- Radios concéntricos: el radio interior = radio exterior − padding, no el mismo radio dentro y fuera.
- Bordes con transparencia que se integren con el fondo, no grises pintados encima.
- Sombras en capas, varias y suaves, como luz real; no una sombra grande y falsa.
- Degradados suavizados, sin corte duro en mitad del fundido.
- Fundidos de elementos solapados en grupo, para que no se vean los solapes al aparecer.
- Resaltados de filas o elementos activos que sobresalgan sin empujar el contenido ni hacer saltar la fila de lado. Incluir `player-setup-list`, chips de sala y opciones seleccionadas.

### 3. UX y conversión

- Un solo botón principal por pantalla. Tres botones gritando = cero clics. El botón principal siempre en el mismo sitio, para crear memoria del pulgar. Acción principal fija al hacer scroll si en esa pantalla hay que buscarla para continuar.
- Etiquetas de botón claras y concretas: que digan qué va a pasar. Iconos siempre con etiqueta pequeña (o `aria-label` equivalente visible/accesible).
- Precio total real desde el principio, con envío, impuestos y extras: **NO APLICA** mientras no haya compra o reserva. Si aparece cualquier coste, reevaluar.
- Etiquetas encima de los campos del formulario, no solo placeholder que desaparece al escribir.
- Validación en línea al salir de cada campo, no una pared roja al enviar. Errores que expliquen la solución («introduce un código de 6 caracteres»), no «entrada no válida».
- Botones desactivados que expliquen por qué todavía no se puede continuar (faltan jugadores, falta código, no eres host).
- Estados vacíos que enseñen qué hacer después, no solo «sin resultados».
- Estados seleccionados obvios con marca y borde, no solo cambio de color.
- Acciones destructivas (borrar, cancelar, salir, abandonar sala, quitar jugador) separadas de guardar/continuar. El **×** de quitar jugador usable y distinto de editar/reordenar.
- En flujos por pasos, progreso visible: «paso 2 de 3, casi está» (setup → lobby → partida → reveal, según el juego).
- Al volver atrás, se conserva exactamente la posición de scroll. Comprobar también el back in-app (setup ↔ partida).
- Búsqueda que perdona erratas. Si no hay búsqueda: **NO APLICA**, salvo filtros de bancos/categorías si existen.
- Autocompletado de dirección: **NO APLICA** si no se pide dirección. Valores por defecto inteligentes (idioma, nº de jugadores, categorías) ya preseleccionados cuando tenga sentido.
- Vista previa en vivo en `/personalizacion` y cualquier picker de tema/marca: que se vea el resultado mientras se edita.
- «Vistos recientemente» si es tienda o catálogo: **NO APLICA** salvo catálogo navegable donde volver atrás importe.
- Pocas opciones por pantalla. Home/menú de juegos: ¿se entiende qué jugar sin un muro de opciones iguales?
- Zonas de toque grandes y cercanas al dedo; lo importante, fácil de acertar en móvil.
- Que funcione como la gente espera en una app de juegos de grupo / party: navegación, gestos y patrones conocidos.
- Aceptar entrada «sucia» y devolver salida limpia: espacios, mayúsculas en códigos de sala, formatos y pequeñas erratas no deben romper el flujo.

### 4. Animación y efectos

- Animaciones a 24 fps o más. Interfaz por debajo de 300 ms en movimientos y respuesta a cada acción en menos de 400 ms. Medir en móvil emulado.
- Principios: squash & stretch con peso, anticipación, foco en una cosa, follow-through, slow in & slow out, arcos no rectas, acción secundaria, timing rápido, feedback un poco exagerado, profundidad donde aporte, y que lo más usado se anime menos.
- Botones táctiles: al pulsar se encogen un poco y se nota el clic, no solo cambia el color.
- Popovers y menús que nacen desde su origen, con `transform-origin` correcto.
- Bordes de scroll difuminados cuando hay más contenido deslizable (listas de jugadores, bancos, portraits).
- Transiciones con ease-out fuerte; nada lineal y robótico.
- Inventariar **cada** efecto que exista hoy (splash, vídeo de marca, toast, transiciones, confetti, etc.). En E1: decir si aporta o estorba, con evidencia. El listón: ¿ayuda a jugar, a pasar el móvil o a entender de quién es el turno?

### 5. Responsive y accesibilidad visual

- Probado de **360px a 1440px** e intermedios: nada se sale, nada hace scroll lateral en móvil, nada se solapa, ningún botón parte en dos líneas.
- Pantallas completas en `svh` / `dvh` para que al ocultarse la barra del navegador no se mueva todo.
- Navegación móvil clara. Si hay menú inferior tipo liquid glass: estado seleccionado obvio y etiquetas legibles. Si no hay: **NO APLICA** a ese patrón, y evaluar la navegación móvil real (home, back, idioma, sala).
- Contraste suficiente; urgencia y errores en palabras, no solo en rojo.
- Texto alternativo en imágenes (portraits, logos, iconos de juego), formularios usables con teclado y anillo de foco visible.
- Etiquetas claras en botones e iconos para lector de pantalla. `player-setup-list`: drag, rename y × anunciables.

### 6. Rendimiento que se nota en la estética

- LCP por debajo de 2,5 segundos en local. Anotar qué elemento es el LCP.
- Imágenes comprimidas y en WebP o AVIF, con el tamaño justo. Cruzar brand, portraits y fondos.
- Que ningún efecto, vídeo (`toast-blue.webm` u otros), embed o librería haga la página lenta, pesada o a tirones en móvil.

### Cierre E1

- Tabla de criterios con PASA / FALLA / NO APLICA.
- FALLOS ordenados por daño a entender / confiar / completar la partida.
- Inventario factual de efectos actuales (qué hay, dónde, si se nota lag).
- **Sin** 2–3 direcciones nuevas y **sin** plan de rediseño.

---

## E2 — Sugerir mejoras

Objetivo: propuestas concretas. **No implementar.** Cada mejora cita el hallazgo E1 que la motiva. No proponer cambios a lo que E1 marcó PASA, salvo que una mejora de sistema (paleta, tipo, componente compartido) lo arrastre y se explique por qué.

Si no hay informe E1 de esta misma pasada ni uno reciente aportado por Mario, ejecutar E1 primero (solo lectura) y después E2.

### Qué debe incluir E2

1. **Arreglo exacto** de cada FALLA de E1: pantalla/archivo, qué cambiar, y si es CSS, copy i18n (ES+EN), componente o asset.
2. Prioridad **alta / media / baja**, otra vez por daño a entender, confiar y completar la partida.
3. Si E1 concluyó que el diseño es **genérico** o de plantilla: **2 o 3 direcciones estéticas concretas** que encajen con Between U & Me (grupo de amigos, móvil en la mesa, fiesta). Para cada una: tipografía, paleta, textura, componentes, qué se siente al abrir la home. Decir **cuál se elegiría y por qué**. Prohibido «mejorarlo un poco».
4. Si E1 concluyó que ya hay una dirección clara: no inventar un rebrand; proponer cómo **reforzar** esa dirección donde hoy se rompe.
5. Inventario de efectos: **conservar / quitar / sustituir**, con motivo. Nada nuevo por decorar. Catálogo de referencia solo si refuerza el objetivo: parallax; tipografía cinética; escena 3D; despiece; scrollytelling; acordeón de imágenes; galería curva 3D; partículas; ondas; liquid glass, glass shatter, silk page, flashlight, pour scroll, pond ripple, photo trail, sunset scroll, follow text, book flip. Si no aportan, recomendar quitarlos.
6. Si falta un componente, valorar CSS/Angular nativo antes que una librería. Este front es **Angular**: no proponer React Bits / Magic UI / Aceternity / Motion Primitives / Kokonut UI como dependencia directa. Si se menciona una librería, decir coste en peso y rendimiento. No añadirla en esta pasada.
7. Mejoras de sistema: tokens de color, radios concéntricos, sombras, foco, botón principal, `player-setup-list`, i18n de etiquetas que parten a 360px.

### Cierre E2

- Lista priorizada de mejoras (propuestas).
- Dirección visual recomendada (o «mantener y apretar la actual»).
- Qué **no** tocar porque E1 lo dio por bueno.
- Recordatorio: cero código hasta que Mario confirme qué se toca.

---

## Entregable

Según el modo pedido:

- **Solo E1:** informe de estado actual. Sin propuestas de rediseño.
- **Solo E2:** propuestas (con E1 previa si hacía falta).
- **Estética completa:** E1 y después E2, en dos bloques separados del mismo informe.

Nada de «en general está bien».
