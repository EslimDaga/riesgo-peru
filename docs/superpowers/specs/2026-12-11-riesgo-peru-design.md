# Riesgo Perú: diseño

Fecha: 2026-12-11. Estado: aprobado el 2026-12-11.

## Para qué

Un visor web rápido de peligros y riesgo de desastres del Perú, que reemplace en la práctica al visor oficial SIGRID. SIGRID pide al servidor una imagen nueva con cada movimiento del mapa y hace unas 900 solicitudes en la primera carga. Aquí los mapas se generan antes y se sirven como archivos estáticos.

**Pregunta principal que debe responder:** ¿qué peligros afectan a este lugar?

### Metas

- Cargar en menos de 1.5 s (LCP, 4G) y con menos de 30 solicitudes.
- Funcionar primero en el celular, en español, con modo claro y oscuro.
- Mostrar siempre la fuente y la fecha de cada dato.

### Fuera de alcance en la primera versión

- Elementos expuestos (colegios, hospitales, vías).
- Avisos meteorológicos de corto plazo, que vencen en tres días.
- Cuentas de usuario, edición de datos y descargas masivas.

### Lo que sería un fracaso

- Que una zona parezca segura porque falta el dato o porque la simplificación borró un polígono.
- Publicar infraestructura crítica detallada.
- Depender de la sesión o el token de alguien en SIGRID.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Productores originales, más archivos manuales de SIGRID (elegido)** | Se puede empezar ya; la mayor parte se actualiza sola | Algunas capas no serán idénticas al visor oficial |
| B. Esperar una exportación de CENEPRED | La más fiel al original | Plazo incierto |
| C. Solo productores originales | La más simple de automatizar | Sin escenarios de riesgo de CENEPRED |

**Acceso a SIGRID.** Sus cinco servicios de mapas responden "Token Required" y las demás carpetas públicas aparecen vacías sin token (comprobado el 2026-12-11). El pipeline no los consulta. Por decisión del usuario, `robots.txt` ya no limita la descarga. Siguen siendo límites los controles de acceso: tokens, captchas y funciones ocultas.

## Datos

Verificado el 2026-12-11. "Auto" significa que lo descarga el pipeline; "manual", que está en `data/raw/sigrid/`.

| Grupo | Capas | Origen | Modo |
|---|---|---|---|
| flood | Susceptibilidad fluvial (2,293,120 polígonos) | INGEMMET | Auto |
| | Puntos críticos (10,720) | ANA | Auto |
| | Susceptibilidad y riesgo por distrito, Plan Multisectorial 2025-2027 | CENEPRED | Manual |
| movimientos_en_masa | Susceptibilidad (4,685,479 polígonos), peligros inventariados (28,927), zonas críticas (2,186) | INGEMMET | Auto |
| | Susceptibilidad (1,814,165 polígonos) y riesgo por distrito | CENEPRED | Manual |
| sismo_tsunami | Sismos 1950-2023 (24,639) | INGEMMET | Auto |
| | Riesgo por distrito ante sismo y tsunami | CENEPRED | Manual |
| neotectonica | Fallas (7,268) | INGEMMET | Auto |
| vulcanismo | Zonas de peligro de Ubinas, Sabancaya, Misti y otros | INGEMMET | Auto |
| bajas_temperaturas | Susceptibilidad a heladas (34,764) y friajes (25,203), riesgo por distrito | CENEPRED | Manual |
| | Frecuencia de heladas | SENAMHI | Auto |
| lluvias_intensas | Precipitación y umbrales | SENAMHI | Auto, por probar |
| otros_geologicos | Otros peligros geológicos (8,913) | INGEMMET | Auto |
| inducidos_humanos | Ninguna | | Grupo oculto hasta tener datos |

### Huecos conocidos

- **Zonas inundables por tsunami.** SIGRID tiene 281 polígonos, pero oculta su exportación. La DHN publica 148 cartas en PDF detrás de un captcha. La primera versión usa el nivel de riesgo por distrito (128 distritos con nivel asignado) y dice claramente que no muestra la zona inundable.
- **Límites distritales.** INGEMMET tiene 1,898 distritos y los archivos de CENEPRED 1,891. Se unen por ubigeo; los que no coincidan se muestran como "Sin datos".

- **Puntos críticos de ANA repetidos.** La misma ubicación aparece una vez por cada año reportado. Cerca de la Plaza de Armas de Ica, cuatro registros (2017 a 2020) son un solo lugar. Hay que agruparlos por ubicación y mostrar los años, no contar registros.
- **Nivel del punto y nivel del distrito.** Solo algunas capas dan el nivel del punto exacto. Los riesgos de CENEPRED son por distrito. La pantalla siempre dice cuál de los dos muestra.

- **Inundación sin zonas en 77 distritos**, casi todos en Huánuco, Amazonas y San Martín. La cobertura se mide con una cuadrícula de 37 m dentro de cada distrito, con un mínimo de 0.5 % del área, porque `CD_DIST` trae códigos antiguos o vacíos y una zona vecina puede tocar el borde. Esos distritos se muestran rayados como "Sin datos". En el centro de Lima la cobertura pasa del 90%.

### Reglas de publicación

- `4_shape.zip` (redes de agua, luz, gas y telecomunicaciones de Lima y Callao) nunca entra al pipeline.
- Cada capa lleva productor, fecha y enlace a la fuente, en la ficha y en la página `/sources`.
- INGEMMET no indica licencia y SIGRID pide dar crédito a los autores. La licencia se registra como "no confirmada", sin inventar una. `/sources` incluye un contacto para pedir correcciones o el retiro de una capa.
- Un aviso visible aclara que el sitio no es oficial y no reemplaza una evaluación de riesgo.

## Pipeline

Scripts en Node y TypeScript que se ejecutan fuera de la app. Todos comparten un cliente HTTP que limita a 1 solicitud por segundo, guarda en caché, reintenta con espera creciente y **se detiene si una capa pide token o captcha**.

1. **discover**: lee los metadatos de las fuentes aprobadas y escribe `data/catalog.json`.
2. **extract**: pagina por rangos de `OBJECTID`, porque la capa de inundaciones rechaza `resultOffset`. Los ID no empiezan en 1 y tienen huecos, así que primero se consultan el mínimo y el máximo. Al final, el total descargado debe coincidir con el conteo del servidor; si no, el paso falla. SENAMHI se descarga por WFS.
3. **normalize**: corrige codificación, pasa todo a EPSG:4326 (hay archivos en UTM 18S), reduce atributos y agrega fuente. `LEYENDA` viene vacía en inundaciones, así que el nivel se obtiene de `GRIDCODE` (2 Bajo, 3 Medio, 4 Alto).
4. **build**: de lejos (zoom 4 a 10), imágenes PNG de 16 colores generadas desde una cuadrícula de 37 m, una versión clara y otra oscura. De cerca (zoom 11 a 14), polígonos vectoriales en los que no se descarta ninguno. Las teselas vectoriales de zoom bajo se probaron y se descartaron: pesaban mucho y perdían zonas.
5. **upload**: sube a R2 con el hash en el nombre y genera `data/manifest.json`.

**Ejecución semanal (GitHub Actions).** Las capas revisadas de INGEMMET no informan fecha de edición. Se comparan conteo y rango de ID, y solo se vuelve a descargar lo que cambió. Esto no detecta ediciones que conserven ambos valores, por eso hay una descarga completa cada tres meses. Los archivos manuales se controlan por checksum.

## Aplicación

Next.js 16 (el soporte de la 15 termina el 2027-01-31), TypeScript estricto, Tailwind v4, shadcn/ui, MapLibre con react-map-gl, PMTiles, Zustand, TanStack Query y Zod. Alojada en Vercel, con los mapas en Cloudflare R2.

```
app/            layout, page (servidor), sources/
components/     header/ map/ panel/ layers/ share/ ui/
hooks/          búsqueda, URL, consulta, imagen, tema
lib/            manifest, url-state, point-query, map-style, share-image
scripts/        sources.ts, discover, extract, fetch-basemap, build, verify-tiles, lib/
data/           catalog.json, manifest.json (en git)
                raw/ cache/ ndjson/ tiles/ (fuera de git)
tests/          pipeline/ (Vitest), e2e/ (Playwright)
.github/workflows/pipeline.yml
```

### Pantalla

- **Escritorio:** mapa completo con panel lateral. **Celular:** mapa completo con hoja inferior arrastrable.
- **Capas:** árbol por grupo, con interruptor, opacidad y leyenda. Solo inundaciones está activa al inicio.
- **Ficha:** al tocar un elemento, sus atributos, fuente y fecha.
- **Enlace compartible:** posición, zoom, punto o territorio, capas y opacidad en la URL (`map`, `point`, `place`, `layers`, `opacity`).
- **Imagen compartible:** PNG de 1080 × 1350 de un punto, distrito, provincia o departamento, con mapa, porcentajes por nivel, leyenda, fuente y aviso. Se genera en el navegador.

### "¿Qué peligros afectan este punto?"

Lee directamente la tesela de zoom 14 de cada capa activa, sin importar el zoom actual, y calcula si el punto cae dentro de cada polígono. Para capas de puntos, busca en un radio de 500 m. Tiene tres respuestas posibles:

- **Nivel encontrado**, con su fuente.
- **Sin peligro identificado** en una zona que la capa sí cubre.
- **Sin datos**, si la capa no cubre esa zona o la consulta falló.

### Búsqueda

Índice estático de departamentos, provincias y distritos con ubigeo. Para nombres de lugares, GeoNames Perú, cargado solo al escribir. Sin servicios de búsqueda externos.

### Dirección visual

**Elegida por el usuario el 2026-12-11: B (mapa primero) con el menú superior de la A.** Propuestas con datos reales de Ica: https://claude.ai/artifact/LQ7bkimwBGC3XFv3mxMaBu

- **A. Lista y mapa:** tarjetas de peligros a la izquierda y mapa a la derecha.
- **B. Mapa primero:** mapa a pantalla completa con paneles flotantes.

Ambas toman de Airbnb la organización (buscador en píldora, categorías, tarjetas, etiquetas sobre el mapa, hoja inferior), sin su logo, colores, tipografía ni textos.

### Colores

Se conservan las clases y etiquetas originales. Se reemplaza la escala verde, amarillo y rojo por una segura para daltonismo, separada de los colores de la interfaz. El nivel siempre aparece también como texto.

## Rendimiento

MapLibre 6 pesa 304 KB comprimido, más 151 KB de su worker, así que no entra en el límite de 150 KB de JS inicial. La página muestra primero una imagen estática del Perú y carga el mapa después.

| Medida | Límite |
|---|---|
| LCP en 4G | 1.5 s |
| Mapa interactivo | 2 s (difícil en 4G lento; se reportará el valor real) |
| JS inicial, sin MapLibre | 150 KB gzip |
| Solicitudes en la primera carga | 30 |

El mapa base es un extracto de Protomaps: Sudamérica hasta zoom 7 y el Perú hasta zoom 14, también en R2. Las etiquetas usan la tipografía de la página, sin descargar otras fuentes.

## Pruebas

- **Vitest:** paginación, normalización, clases, detección de token o captcha y consulta por punto.
- **Playwright:** el mapa carga, se activa una capa, se abre una ficha y la URL restaura el estado.
- **Datos:** conteos contra la fuente y una muestra de puntos comparada antes y después de generar las teselas.
- **Lighthouse:** números reales en cada entrega.

## Etapas

1. **Catálogo:** `catalog.json` con salida real de INGEMMET, ANA y SENAMHI.
2. **Dos direcciones visuales:** después de estudiar patrones en Mobbin. El usuario elige una.
3. **Inundación de punta a punta:** de la descarga al mapa. Requiere instalar `tippecanoe`, `pmtiles` y `gdal`, y una cuenta de R2 para publicar; en local funciona sin ella.
4. **Demás grupos.**
5. **Búsqueda, compartir, celular y acabado.**
6. **README:** fuentes, licencias, atribución y cómo repetir el pipeline.

## Decisiones

**Del usuario:** stack, presupuesto de rendimiento, orden de entregas, no usar el token de SIGRID, no limitarse por `robots.txt`, no esperar la respuesta de CENEPRED.

**Propuestas mías, aprobadas con el diseño:** Next.js 16; radio de 500 m; GeoNames para lugares; mapa base Protomaps en R2; descarga completa trimestral; publicar con atribución y licencia "no confirmada"; excluir `4_shape.zip`.

**Pendiente:** dominio propio para R2. La dirección gratuita `r2.dev` tiene límites y no es apta para producción.
