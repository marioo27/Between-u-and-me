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
4. Viewports: **360px**, intermedios, **1440px**. ES y EN. Tema claro y oscuro (desde `/personalizacion` o el menú de ajustes).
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
- Buscar cagadas típicas de web hecha con IA (lista en E1 §1).
- Ningún efecto por decorar. Si perjudica velocidad, móvil o accesibilidad: fuera.
- La «conversión» de este producto: entender el juego, montar la mesa y completar la partida (local o sala).
- **Jerarquía en blanco y negro:** si sin color no se entiende qué es lo importante, el color no lo arregla. En E1 anotarlo; en E2 el arreglo tiene que funcionar primero sin color.
- Antes de una pantalla nueva o un rebrand: se elige dirección; no se programa a lo loco. En esta pasada solo se informa.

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

- ¿Tiene una dirección estética clara y elegida a propósito (glassmorfismo, neumorfismo, claymorfismo, brutalismo u otra que encaje), o parece la plantilla de IA de siempre?
- Cazar señales de web hecha con IA: degradados por defecto; fondo oscuro con neón sin motivo; crema + serif + terracota sin que encaje con la marca; una palabra en cursiva destacando lo secundario; cabecera gigante con dos botones que retrasa el contenido; pastilla sobre el título que repite el titular; rótulos técnicos decorativos; tipografía genérica sustituyendo a la de marca; tres tarjetas iguales; tarjetas anidadas donde cada dato tiene su caja y no se distinguen los grupos; gradiente morado de plantilla.
- ¿Parece de **este** producto (Between U & Me: juegos de grupo, mesa, móvil), con su tipografía, sus colores y su textura, o podría ser de cualquier cosa cambiando el logo?
- ¿Hay un sistema de diseño consistente: tipografía, colores, espaciados, componentes, **un** estilo de tarjeta, **un** set de iconos, **una** escala de radios y **una** fuente de luz para todas las sombras? Botones, formularios y estados repetidos igual en todas las pantallas. ¿O cada pantalla va por su lado?
- ¿La marca funciona como **sistema** y no como un solo logo y un solo color: versiones del logo, paleta completa, neutros, acento, tipografía y uso consistente? Revisar `frontend/public/brand/` (logo, mark, iconos de juego, `apple-touch-icon`) vs lo que se ve en UI. Icono de app real, no una letra en un cuadrado con degradado.
- Si se usa paleta por proporción áurea, comprobar la fórmula desde el color principal en HSB: acento = H − 137,5° con brillo al 95%; tono claro = misma H y S − 61,8%; tono oscuro = misma H y B × 0,382. Comprobar que los tonos y sombras salen del mismo tono. Si no hay esa paleta: **NO APLICA** a la fórmula, y evaluar igual si tonos y sombras son coherentes.
- Un mismo tono para todos los matices de cada color; grises con un punto de tinte, no gris muerto; sobre fondos de color, texto tintado, no negro puro. Sin grises sucios sobre color.
- Modo oscuro (esta app lo tiene): gris suave en vez de negro puro; colores de marca atenuados; tema aplicado **antes de pintar** para que no haya flash blanco al recargar; `theme-color` / barra de estado acorde con la pantalla y el tema.
- ¿Los colores comunican lo que tienen que comunicar y el contraste se lee bien también en móvil y con luz?
- Degradados solo si aportan y suavizados, sin corte duro en mitad del fundido. Si el degradado se acerca al color del texto y parte del mensaje deja de leerse: FALLA.

### 2. Composición, texto y jerarquía

- Nada de texto de cuerpo centrado por defecto: alineado a la izquierda, con un eje claro de alineación y pocas líneas de alineación distintas. Botones fantasma alineados con el texto, sin romper el borde izquierdo. Un borde suelto es lo que hace que algo se vea «raro». (Excepción a evaluar, no a asumir: pantallas de juego tipo carta/revelación donde el centro es el patrón del género; documentar si el centro ayuda o perjudica.)
- Elementos relacionados agrupados por proximidad: título, explicación y botón tienen que leerse como un bloque cuando son un bloque. Huecos más pequeños **dentro** del grupo que **entre** grupos; huecos iguales esconden qué pertenece a qué. Más espacio encima de los títulos que debajo. Al apilar textos, hueco igual a la altura del texto pequeño.
- Jerarquía clara: en cada pantalla se sabe en un segundo qué es lo importante, qué sigue y qué es secundario. Foco en una cosa cada vez. La acción clave visualmente distinta del resto, sin gritar todo a la vez.
- Máximo **tres** tamaños de fuente por pantalla; siete tamaños son ruido. Cuerpo en peso regular para que la negrita destaque. Titulares con interlineado apretado, sobre 1,1. Etiquetas en *sentence case*, no Title Case (comprobar ES y EN). Alineación por línea base, no por centro vertical, salvo centrado óptico de iconos.
- Titulares de una línea si puede ser, equilibrados, sin una palabra huérfana en la última línea; longitud de línea legible, sin líneas larguísimas. Comprobar **ES y EN**. Nada de texto fino y pequeño que desaparezca; tamaños y pesos legibles en móvil.
- Texto del botón ocupando sobre la mitad del botón; etiqueta de una o dos palabras cuando se pueda; botón en **una sola línea** también en móvil pequeño (ES y EN a 360px). En home/landing, el CTA principal más grande de lo que parece normal.
- Comillas colgando fuera del bloque de texto para que todas las líneas empiecen en el mismo borde. Si no hay citas: **NO APLICA**.
- Números tabulares en contadores, códigos de sala, puntuaciones y timers, para que los dígitos no bailen de ancho. Precios: en Draft el presupuesto y las pujas sí se muestran; si no hay tienda de compra real, no aplicar el criterio de «precio de tienda». En tablas o listas comparables, números alineados a la derecha para que las unidades cuadren; en móvil, tablas fáciles de leer; al comparar, marcar solo lo diferente.
- Ceros con barra en códigos y referencias para no confundir 0 y O. Evaluar el **código de sala** y cualquier referencia copiable.
- Centrado óptico donde toque (por ejemplo iconos de play): que se vea centrado, no solo que matemáticamente lo esté.
- Radios concéntricos: el radio interior = radio exterior − padding, no el mismo radio dentro y fuera.
- Bordes con transparencia que se integren con el fondo, no grises pintados encima.
- Sombras en capas, varias y suaves, como luz real; no una sombra grande y falsa.
- Fundidos de elementos solapados en grupo, para que no se vean los solapes al aparecer.
- Resaltados de filas o elementos activos que sobresalgan sin empujar el contenido ni hacer saltar la fila de lado. Incluir `player-setup-list`, chips de sala y opciones seleccionadas.
- Nombres largos que parten de línea, nunca se solapan (jugadores, salas, personajes, cantantes).
- Fechas como las dice la gente: «ahora mismo», «ayer». Si la UI no muestra fechas relativas: **NO APLICA**.
- Nombres y fotos reales en la versión publicada: nada de texto placeholder. Si un avatar o portrait falla: iniciales, no icono roto. Imágenes de una misma parrilla con la misma proporción de recorte (portraits de Who Am I / cantante).
- Si en esta pasada se **generaran** imágenes o carteles (no se generan: solo informe): pedirlas con estructura (formato, qué es, tema, estilo, texto exacto, tipografía y paleta, qué evitar). Evitar la cara de IA: textura desgastada, pinceladas secas, líneas de velocidad, rayos decorando todo y subrayados de pincel. Si no se generan assets: **NO APLICA**.

### 3. Navegación

- Siempre se sabe dónde estás: sección activa, título claro; migas si hay profundidad. Enlaces ancla, si existen, con `scroll-margin-top` para no esconder el título bajo la cabecera fija. Si no hay anclas: **NO APLICA** a anclas, y evaluar igual el título de cada pantalla.
- Navegación real de esta app: home, menú ☰ de ajustes, idioma, back in-app, hub de salas. Evaluar lo que existe.
- Sidebar: si no hay sidebar: **NO APLICA** al patrón de sidebar. Si aparece uno: perfil arriba a la izquierda y pequeño; buscador arriba a todo el ancho con atajo si lo hay; navegación principal priorizada; ajustes y soporte abajo agrupados; máximo unos cinco destinos principales; hover y activo claros; badge con contraste de alerta; espaciados regulares; sin paneles grises que no aportan jerarquía.
- Tab bar: si no hay tab bar: **NO APLICA** a ese patrón. Si hay: solo destinos, no acciones; cada tab lleva a un lugar; la acción principal fuera (botón o dentro de su pantalla); hasta seis tabs si todos tienen propósito; icono + etiqueta siempre; activo con forma y peso además de color; mínimo 44px de zona táctil; zona segura inferior respetada.
- Menú que se transforma al cambiar de apartado en vez de cerrarse y abrirse de nuevo. Menús y popovers que nacen desde el botón que los abre (`transform-origin` correcto).

### 4. UX, leyes y conversión

- Un solo botón principal por pantalla. Tres botones gritando = cero clics. El botón principal siempre en el mismo sitio, para crear memoria del pulgar. Acción principal fija al hacer scroll si en esa pantalla hay que buscarla para continuar.
- Camino completo hasta la acción: cambiar tipografía y colores no sirve si nadie llega al botón importante. Recorrer setup → partida → final.
- Etiquetas de botón claras y concretas: que digan qué va a pasar. Iconos siempre con etiqueta pequeña (o `aria-label` equivalente visible/accesible).
- Precio total real desde el principio: **NO APLICA** a tienda mientras no haya compra. En Draft sí evaluar si presupuesto, puja mínima y totales se entienden desde el setup.
- Etiquetas encima de los campos (detalle en §5).
- Estados seleccionados obvios con marca y borde, no solo cambio de color.
- Acciones destructivas (borrar, cancelar, salir, abandonar sala, quitar jugador) separadas de guardar/continuar. El **×** de quitar jugador usable y distinto de editar/reordenar. Deshacer en vez de confirmar cuando el riesgo es bajo (quitar un nombre, un jugador en setup): mostrar «Deshacer» y volver al sitio exacto. Lo irreversible (abandonar sala, borrar partida) lejos de continuar y con confirmación si toca. Anotar cómo está hoy; el arreglo va en E2.
- En flujos por pasos, progreso visible: «paso 2 de 3, casi está» (setup → lobby → partida → reveal, según el juego). Goal Gradient: se ve que falta poco para terminar.
- Al volver atrás, se conserva exactamente la posición de scroll. Comprobar también el back in-app (setup ↔ partida).
- Búsqueda que perdona erratas. Si no hay búsqueda: **NO APLICA**, salvo filtros de bancos/categorías si existen.
- Autocompletado de dirección: **NO APLICA** si no se pide dirección. Valores por defecto inteligentes (idioma, nº de jugadores, categorías) ya preseleccionados cuando tenga sentido. Ejemplos desde el principio en campos que se prestan a duda (código de sala, nombres).
- Vista previa en vivo en `/personalizacion` y cualquier picker de tema/marca: que se vea el resultado mientras se edita.
- Reconocer antes que recordar: opciones visibles en vez de obligar a acordarse. «Vistos recientemente» / búsquedas recientes: **NO APLICA** salvo catálogo o búsqueda donde volver importe.
- Divulgación progresiva: opciones poco usadas escondidas hasta que hacen falta; ajustes agrupados, no una lista infinita.
- Pocas opciones por pantalla (Hick). Home/menú de juegos: ¿se entiende qué jugar sin un muro de opciones iguales?
- Zonas de toque grandes (Fitts: 44×44px aunque el icono sea pequeño) y cercanas al dedo; lo importante, fácil de acertar en móvil.
- Leyes a comprobar en cada flujo, con evidencia:
  - **Jakob:** funciona como las webs/apps de juegos de grupo / party que la gente ya conoce.
  - **Hick:** pocas opciones, decisión rápida.
  - **Fitts:** lo importante grande y al alcance del pulgar.
  - **Von Restorff:** la acción clave se distingue del resto.
  - **Doherty:** respuesta en menos de 400 ms o feedback inmediato; el botón reacciona en ~0,1 s.
  - **Miller:** formularios y datos en bloques pequeños.
  - **Goal Gradient:** progreso visible.
  - **Estética-usabilidad:** lo bonito se percibe más fácil, y no tapa fallos reales.
  - **Peak-End:** el final del flujo (reveal, ganador, créditos de la partida) se siente como un logro, no como un trámite.
  - **Postel:** aceptar entrada «sucia» y devolver salida limpia (espacios, mayúsculas en códigos de sala, formatos, erratas). Autoformatear teléfonos: **NO APLICA** si no se piden teléfonos.

### 5. Formularios y estados

- Etiquetas persistentes encima de los campos, nunca solo placeholder que desaparece al escribir. Marcar qué es obligatorio y qué se puede saltar.
- Reglas de contraseña visibles y marcándose al cumplirlas; permitir pegar. Sin login: **NO APLICA**.
- Validación al salir de cada campo, no mientras se escribe ni una pared roja al enviar. Errores que expliquen la solución («introduce un código de 6 caracteres»), no «entrada no válida». En palabras, no solo en rojo.
- Enter envía el formulario. Botón de envío desactivado mientras la petición corre y con la etiqueta cambiando («Enviando…» / equivalente ES+EN), para que un doble clic no lo mande dos veces. Aplica a crear/unirse a sala y a cualquier envío de red.
- Botones desactivados que expliquen por qué todavía no se puede continuar (faltan jugadores, falta código, no eres host). Botones que dicen lo que hacen; si hay importe (Draft), incluirlo cuando ayude.
- Botones siempre por encima del teclado en móvil, sin quedar tapados (nombres, código de sala, cantante).
- Estados vacíos diseñados, nunca un hueco en blanco que parece un bug: qué es, qué hacer después y un CTA.
- Estado de error con botón de reintentar, nunca un spinner infinito.
- Toasts que se pausan al pasar el cursor (o al mantener el dedo) para poder leerlos, y que salen más rápido de lo que entran.

### 6. Carga y velocidad percibida

- LCP por debajo de 2,5 segundos en local. Anotar qué elemento es el LCP.
- Imágenes comprimidas y en WebP o AVIF, con el tamaño justo y `aspect-ratio` (o hueco) reservado para que la página no salte. Cruzar brand, portraits y fondos.
- El texto sale antes que las fotos: nombres visibles desde el principio con su hueco reservado.
- Nada de cajas en blanco ni flash blanco entre páginas o al recargar con tema oscuro: imágenes que entran difuminadas, transición suave entre pantallas, tema aplicado antes de pintar.
- Esqueletos de carga que se transforman en el contenido real, no un spinner genérico eterno. Si no hay esqueleto, anotar qué hay en su lugar.
- UI optimista donde el riesgo es bajo: la pantalla se actualiza al instante y el servidor confirma detrás; si falla, se revierte y se explica (rename/reorder/remove en sala, p. ej.).
- Prefetch / precarga del siguiente paso cuando ayude (siguiente ronda, siguiente portrait). Resultados que aparecen según se encuentran, sin esperar a tenerlos todos, si el flujo lo permite.
- Progreso honesto en esperas inciertas (API de Render despertando, crear sala): porcentaje, estimación o texto de qué se está haciendo. Si el proceso es largo, poder irse no aplica a una partida en el móvil; sí anotar si la espera es muda.
- Si se cae la conexión: reintento automático con cuenta atrás visible. Anotar reconnect de sala.
- Ilusión de trabajo cuando ayuda: «revisando…» o «conectando 2 de 4» en vez de una espera muda.
- Que ningún efecto, vídeo (`toast-blue.webm` u otros), embed o librería haga la página lenta, pesada o a tirones en móvil.
- Bajo el pliegue: lazy-load de imágenes. Si una pantalla tarda de forma absurda, anotar en evidencia si hay muchas llamadas seguidas (sin auditoría de backend completa: eso es el bloque funcional / seguridad). Caché de lo que casi no cambia (bancos, brand) si se observa recarga pesada.

### 7. Animación y microinteracciones

- Animaciones a 24 fps o más. Interfaz por debajo de 300 ms en movimientos y respuesta a cada acción en menos de 400 ms. Medir en móvil emulado.
- Filas en cascada separadas unos 50 ms si hay entrada de lista. Desplegables entre 150 y 250 ms. Salidas más cortas que entradas. Popovers desde escala ~0,95, nunca desde 0. Sin rebote en la UI de cada día. Animaciones interrumpibles: si la persona cambia de idea, se revierten al instante.
- Principios: squash & stretch con peso, anticipación, foco en una cosa, follow-through, slow in & slow out, arcos no rectas, acción secundaria, timing rápido, feedback un poco exagerado, profundidad donde aporte, y que lo más usado se anime menos.
- Botones táctiles: al pulsar se encogen un poco y se nota el clic, no solo cambia el color.
- Popovers y menús que nacen desde su origen, con `transform-origin` correcto.
- Bordes de scroll difuminados cuando hay más contenido deslizable (listas de jugadores, bancos, portraits).
- Transiciones con ease-out fuerte; nada lineal y robótico. Transiciones de sección y de página que fluyan; anotar cortes secos entre bloques.
- Inventariar **cada** efecto y microinteracción que exista hoy (splash, vídeo de marca, toast, transiciones, confetti, drag de `player-setup-list`, reduce-motion, etc.). Decir si aporta o estorba, con evidencia. El listón: ¿ayuda a jugar, a pasar el móvil o a entender de quién es el turno?
- Catálogo a **observar si ya existe**, no a exigir que esté todo: botón que se encoge y vuelve; indicador de selección que se desliza; números que cuentan; tarjetas que crecen; hover magnético o foco de luz; iconos que se transforman; etiqueta que se revela al hover; deslizamiento según avance o retroceso; ordenación animada; arrastrar con hueco que se abre; deshacer animado; interruptor elástico; mantener para confirmar; búsqueda que se expande; botón que se convierte en progreso; check de éxito; error con sacudida; toast apilado; avatares en pila; tooltip que viaja; slider magnético; modal rápido; confeti solo en logro. Si un efecto no está: **NO APLICA** a ese efecto concreto; no marcarlo FALLA solo por ausencia. En E2 se decide si añadirlo ayuda a jugar.

### 8. Detalles premium y efectos con propósito

- Home / menú de juegos: ¿cada entrada tiene título, descripción corta y un visual claro, o brillo y ruido en cada tarjeta? Cuanto más simple y consistente, más caro se ve. Bento grid: si no hay: **NO APLICA** al patrón, evaluar la home real.
- Secciones que se funden unas en otras, paneles a todo color al scroll, footer de marketing: si no existen, **NO APLICA**, y evaluar el cierre real de cada flujo (home, créditos, fin de partida).
- Fotos y vídeos: ¿entran con intención o aparecen en seco? Parallax sutil solo si no marea en el móvil de la mesa.
- Inventario factual de efectos «de autor» si existen: liquid glass, flashlight, partículas, ondas, etc. En E1: aporta o estorba. El catálogo de qué añadir va en E2, y solo si refuerza jugar.

### 9. Responsive y accesibilidad visual

- Probado de **360px a 1440px** e intermedios: nada se sale, nada hace scroll lateral en móvil, nada se solapa, ningún botón parte en dos líneas.
- Pantallas completas en `svh` / `dvh` para que al ocultarse la barra del navegador no se mueva todo.
- Navegación móvil clara. Estado seleccionado obvio y etiquetas legibles. Evaluar la navegación móvil real (home, back, idioma, sala, menú ☰).
- Tarjetas de producto con texto a la izquierda y precio junto al botón; fotos en carrusel: **NO APLICA** a tienda. En Draft / Who Am I / cantante: texto legible junto a la acción; portraits deslizables si hay parrilla larga.
- Contraste suficiente también en móvil; urgencia y errores en palabras, no solo en rojo.
- Texto alternativo en imágenes (portraits, logos, iconos de juego), formularios usables con teclado y anillo de foco visible.
- Etiquetas claras en botones e iconos para lector de pantalla. `player-setup-list`: drag, rename y × anunciables.
- A/B o prueba con gente: en esta pasada de informe, **NO APLICA** como experimento. Anotar que un cambio de diseño no se da por bueno solo porque se ve mejor en una captura; la comprobación es el recorrido real en varios tamaños.

### 10. Cómo se revisa (proceso, no implementación)

- Para cazar aspecto de IA, usar las señales de §1. No rediseñar en E1.
- Capturas en varios tamaños, en navegador de verdad, interactuando.
- Cierre de E1 como cliente que no ha visto el código: recorrer de nuevo home → un juego local → una sala, y anotar lo que aún chirríe.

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
2. Prioridad **alta / media / baja**, otra vez por daño a entender, confiar y completar la partida (confianza y «conversión» = terminar la partida).
3. Si E1 concluyó que el diseño es **genérico** o de plantilla: **2 o 3 direcciones estéticas concretas** que encajen con Between U & Me (grupo de amigos, móvil en la mesa, fiesta). Para cada una: tipografía, paleta, textura, componentes, qué se siente al abrir la home. Decir **cuál se elegiría y por qué**. Prohibido «mejorarlo un poco». La dirección se elige antes de programar; aquí solo se propone.
4. Si E1 concluyó que ya hay una dirección clara: no inventar un rebrand; proponer cómo **reforzar** esa dirección donde hoy se rompe.
5. Inventario de efectos: **conservar / quitar / sustituir**, con motivo. Nada nuevo por decorar. Para cada efecto candidato, cuándo sí y cuándo no:
   - Parallax: imaginar estar en un lugar; no si marea en el móvil.
   - Tipografía cinética: la ventaja principal; no en cada título.
   - Escena 3D / despiece / scrollytelling: explicar un objeto complejo; no en una partida rápida.
   - Acordeón o cinta de imágenes: comparar una colección pequeña; cuadrícula si hay que buscar.
   - Galería en espiral: magnitud, no buscar una foto entre cientos.
   - Revelado por rasgado: expectación; no si buscan respuesta rápida.
   - Retrato de partículas: intriga; no si la cara (portrait) genera confianza — Who Am I necesita la cara nítida.
   - Distorsión líquida: nunca en nombres, códigos o precios que deban leerse de un vistazo.
   - Confeti: solo en el momento de logro (reveal / fin).
   - Referencia extra, solo si refuerza la marca sin estorbar: liquid glass, glass shatter, silk page, flashlight, pour scroll, pond ripple, photo trail, sunset scroll, follow text, book flip, galería 3D, partículas, ondas. Si no aportan, recomendar quitarlos.
6. Si falta un componente o efecto, valorar CSS/Angular nativo antes que una librería. Si hace falta animación seria: **una** de Motion, GSAP o Anime.js, no las tres; decir coste en peso y rendimiento. Este front es **Angular**: no proponer React Bits / Magic UI / Aceternity / Motion Primitives / Kokonut UI como dependencia directa. Si se menciona una idea de esas librerías, traducirla a CSS/Angular y decir el coste. No añadirla en esta pasada.
7. Mejoras de sistema: tokens de color, radios concéntricos, sombras con una sola luz, foco, botón principal, `player-setup-list`, i18n de etiquetas que parten a 360px, tema oscuro sin flash, `theme-color`.
8. Microinteracciones: proponer solo las que ayuden a jugar, pasar el móvil o ver el turno. Detalle de timing (150–250 ms, ease-out, sin rebote de más) en la propuesta, sin implementar.
9. Si el cambio visual es grande: recomendar prototipar la pantalla antes de programarla, y volver a capturar en 360 / intermedio / 1440. Hallmark / Unslop / Anti UI Slop: como mucho **una** vía, y solo como referencia de criterio; esta pasada no rediseña.

### Cierre E2

- Lista priorizada de mejoras (propuestas), ordenadas por impacto en confianza y en completar la partida.
- Dirección visual recomendada (o «mantener y apretar la actual»).
- Qué **no** tocar porque E1 lo dio por bueno.
- Recordatorio: cero código hasta que Mario confirme qué se toca.

---

## Entregable

Según el modo pedido. Nada de «en general está bien».

Orden del informe de **estética completa**:

1. **Resumen** y los **5 fallos estéticos más graves**.
2. Detalle **PASA / FALLA / NO APLICA** (bloque E1), con evidencia.
3. Arreglos ordenados por impacto en confianza y conversión (bloque E2).
4. Si el look es genérico: **2 o 3 direcciones** propuestas y la recomendación.

- **Solo E1:** resumen, 5 fallos, estado actual. Sin propuestas de rediseño.
- **Solo E2:** propuestas (con E1 previa si hacía falta).
- **Estética completa:** E1 y después E2, en dos bloques separados del mismo informe, con el orden de arriba.

Cero código hasta que Mario confirme.
