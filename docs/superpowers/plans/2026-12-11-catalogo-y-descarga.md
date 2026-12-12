# Catálogo y descarga: plan de implementación

> **Para agentes:** SUB-SKILL REQUERIDA: usar superpowers:executing-plans (ejecución nativa) tarea por tarea. Los pasos usan casillas (`- [ ]`).

**Meta:** generar `data/catalog.json` con metadatos reales y descargar completas las capas abiertas de INGEMMET, ANA y SENAMHI a NDJSON comprimido.

**Arquitectura:** un registro tipado de capas alimenta dos comandos, `discover` y `extract`. Ambos usan un cliente HTTP con límite por servidor, reintentos y detección de acceso restringido. `extract` guarda una parte por ventana de ID, así que puede reanudarse, y solo publica el archivo final si el total coincide con el servidor.

**Stack:** Node 26, TypeScript estricto (ejecutado por Node), Zod, Vitest, ESLint, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-11-riesgo-peru-design.md`

## Restricciones globales

- Código en inglés, sin comentarios, funciones puras y pequeñas, sin `any`.
- Máximo 1 solicitud por segundo por servidor.
- Detenerse ante token o captcha (códigos 498, 499, 401, 403 o HTML en vez de JSON). No reintentar ni rodear.
- No consultar SIGRID. No leer `4_shape.zip`.
- User-Agent: `Mozilla/5.0 (compatible; riesgo-peru-pipeline/0.1)`, sin datos personales.
- `data/cache`, `data/ndjson`, `data/tiles` y `data/raw` fuera de git.

## Casos que más pueden fallar

1. La descarga se corta a la mitad: al repetir, continúa sin duplicar ni perder elementos (tarea 3).
2. El servidor responde 200 con `{"error": ...}` o HTML: es un error, nunca una página vacía (tarea 1).
3. Los ID tienen huecos grandes o la capa usa `FID`: las ventanas cubren todo igual (tarea 2).
4. Una ventana falla por respuesta muy pesada: se divide en dos (tarea 3).
5. El servidor recorta la página (`exceededTransferLimit`): la ventana se divide, no se acepta incompleta (tarea 3).

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `scripts/sources.ts` | Registro de capas: id, grupo, productor, URL, campos |
| `scripts/lib/http.ts` | Límite por servidor, reintentos, clasificación de errores |
| `scripts/lib/arcgis.ts` | Esquemas Zod y URL de ArcGIS |
| `scripts/lib/wfs.ts` | URL y esquemas de WFS |
| `scripts/extract/windows.ts` | Cálculo y división de ventanas |
| `scripts/extract/run.ts` | Descarga reanudable de una capa |
| `scripts/discover.ts`, `scripts/extract.ts` | Comandos |
| `tests/pipeline/*.test.ts` | Pruebas |

### Tarea 1: proyecto y cliente HTTP

**Produce:** `createHttp(options: HttpOptions): Http`, con `Http.json<T>(url: string, schema: z.ZodType<T>): Promise<T>`; clases `AccessRestrictedError` y `RemoteError`.

- [x] Crear `package.json`, `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.gitignore`, `vitest.config.ts`.
- [x] Pruebas: espera 1000 ms entre solicitudes al mismo servidor y 0 entre servidores distintos; reintenta 503 hasta 4 veces con esperas de 2, 4 y 8 s; `{"error":{"code":499}}` lanza `AccessRestrictedError` tras 1 sola solicitud; HTML lanza `AccessRestrictedError`; `{"error":{"code":400}}` lanza `RemoteError` sin reintento.
- [x] Verlas fallar, implementar, verlas pasar con `pnpm test`.

### Tarea 2: registro, esquemas y ventanas

**Consume:** `Http`. **Produce:** `LAYERS: readonly LayerSource[]`; `rangeWindows(min, max, size): IdWindow[]`; `idWindows(ids, size): IdWindow[]`; `splitWindow(window): [IdWindow, IdWindow] | null`; `type IdWindow = { start: number; end: number }`.

- [x] Pruebas: `rangeWindows(3853692, 3857691, 2000)` da dos ventanas contiguas; `idWindows([1, 2, 900, 5000], 2)` da `{1,2}` y `{900,5000}`; `idWindows` ordena la entrada; `splitWindow({start: 5, end: 5})` da `null`; los id de `LAYERS` no se repiten y ninguna URL contiene `cenepred`.
- [x] Verlas fallar, implementar, verlas pasar.

Con 50,000 elementos o menos se pide la lista exacta de ID; con más, se usan rangos.

### Tarea 3: descarga reanudable

**Consume:** tareas 1 y 2. **Produce:** `extractLayer(layer, deps): Promise<ExtractResult>`, con `ExtractResult = { id, count, expected, skipped }`.

- [x] Pruebas con servidor simulado: descarga todo; tras un corte, la segunda ejecución pide solo las ventanas que faltan; una ventana con `exceededTransferLimit` o error 500 persistente se divide; si el total no coincide, lanza error y no crea el archivo final.
- [x] Verlas fallar, implementar, verlas pasar.

Las partes se escriben con nombre temporal y se renombran al terminar. El archivo final concatena las partes gzip.

### Tarea 4: catálogo real

- [x] `pnpm discover` escribe `data/catalog.json` con id, nombre, grupo, geometría, campos, simbología, productor, licencia, conteo y rango de ID de cada capa.
- [x] Comprobar contra los conteos del diseño: inundación 2,293,120; movimientos en masa 4,685,479; fallas 7,268; sismos 24,639; puntos críticos 10,720.

### Tarea 5: descarga real

- [x] `pnpm extract --small` descarga las capas de 50,000 elementos o menos.
- [ ] `pnpm extract ingemmet-flood-susceptibility` y luego la de movimientos en masa.
- [ ] Comprobar que cada archivo tenga tantas líneas como el conteo del servidor.

Después siguen, en planes propios: direcciones visuales, e inundación en el mapa.
