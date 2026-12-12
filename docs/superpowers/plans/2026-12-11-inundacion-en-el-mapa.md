# Inundación en el mapa: plan de implementación

**Objetivo:** abrir la app, buscar un distrito o tocar el mapa, ver el nivel de inundación y compartirlo como enlace o como imagen.

**Arquitectura:** el pipeline lee las capas descargadas y genera archivos PMTiles. La app los lee por partes, sin servidor de mapas. De lejos (zoom 4 a 10) las zonas son imágenes de 16 colores; de cerca (zoom 11 a 14) son vectores exactos. La consulta de un punto lee la tesela de zoom 14.

**Diseño:** `docs/superpowers/specs/2026-12-11-riesgo-peru-design.md`. Dirección visual: **B (mapa primero) con el menú superior de la A**.

## Reglas

- Todo identificador en inglés: variables, ids, archivos, rutas y parámetros de la URL. En español solo el texto visible.
- Sin comentarios en el código (lo exige ESLint) y sin `any`.
- Componentes de servidor por defecto; `'use client'` solo en mapa y controles.
- MapLibre se carga después del primer dibujo.
- El nivel siempre aparece como texto, no solo como color.
- Una zona sin polígono nunca se describe como segura.

## Tareas

### 1. Teselas
- [x] `scripts/normalize/`: niveles, puntos críticos agrupados por lugar, nombres legibles, porcentajes por distrito.
- [x] `scripts/lib/raster.ts` y `png.ts`: imágenes ligeras para la vista de lejos.
- [x] `scripts/build.ts`: genera todo y escribe `data/manifest.json`.
- [x] `scripts/verify-tiles.ts`: puntos al azar dan el mismo nivel en la fuente y en la tesela.

### 2. Estado y consulta
- [x] `lib/url-state.ts`: `map`, `point`, `place`, `layers`, `opacity`. Un valor inválido se ignora.
- [x] `lib/point-query.ts`: nivel, sin zona marcada, sin datos y error son respuestas distintas.
- [x] `lib/places.ts`: búsqueda sin tildes ni mayúsculas.

### 3. Pantalla
- [x] Menú de la A, mapa y paneles de la B, hoja inferior en celular, modo claro y oscuro.
- [x] Ficha por punto y por distrito, provincia o departamento.
- [x] Imagen para compartir de un punto o un territorio.

### 4. Verificación
- [x] Vitest, tipos, lint y compilación de producción.
- [x] Playwright en escritorio y celular.
- [x] Lighthouse con números reales, aunque no cumplan el límite.

## Medidas del 2026-12-11

En local, con la compilación de producción y Chrome.

| Medida | Límite | Resultado |
|---|---|---|
| LCP en inicio, Lighthouse celular | 1.5 s | 0.75 s |
| LCP de un enlace a un distrito, Lighthouse celular | 1.5 s | 3.2 s |
| Mapa pintado, 4G normal (9 Mbps) | 2 s | 1.7 a 2.0 s |
| Mapa pintado, 4G lento (1.6 Mbps, CPU 4x) | 2 s | 5.7 a 6.7 s |
| JS inicial, gzip | 150 KB | 147 KB |
| Solicitudes en inicio | 30 | 30 en celular, 33 en escritorio |
| Lighthouse, inicio | | 98 en celular, 100 en escritorio |

Pendiente: los enlaces a un distrito descargan la lista completa de lugares antes de mostrar la ficha. Una página propia por distrito lo evita y permite la vista previa en WhatsApp.
