# Challenge 09 — Consumo de API con Ionic + React (Giphy)

App móvil hecha con **Ionic React + Vite** que consume la API pública de
[Giphy](https://developers.giphy.com/). Es la entrega del Challenge 09 de
*Desarrollo de Software para Plataformas Móviles* (curso 14780).

- **Rama:** `challenge-09`
- **API:** `GET https://api.giphy.com/v1/gifs/search` y `/v1/gifs/trending`
- **Dos clientes HTTP sobre la misma pantalla:** `fetch` y `axios` (se cambia
  con el selector de arriba), para comparar cómo se maneja cada uno.

## Qué resuelve

| Tema de clase | Dónde está |
|---|---|
| Petición HTTP con `fetch` y manejo de `res.ok` | `src/api/clienteFetch.js` |
| Instancia de `axios` con interceptores | `src/api/clienteAxios.js` |
| Llave y URL base fuera del código (variables de entorno) | `src/api/config.js`, `.env.example` |
| Estado de carga, error y vacío | `src/pages/Buscar.jsx`, `src/components/Aviso.jsx` |
| `async/await` + `Promise.allSettled` para peticiones en paralelo | `src/pages/Tendencias.jsx` |
| Cancelación con `AbortController` y *debounce* | `src/hooks/useBusquedaGifs.js` |
| Paginación con `offset` | `useBusquedaGifs` + botón «Cargar más» |
| Pruebas automáticas de la integración | `tests/giphy.spec.js` |

## Cómo correrlo

```bash
cp .env.example .env        # pegue su API key de developers.giphy.com
npm install
npm run dev                 # http://localhost:5173
```

Sin `VITE_GIPHY_API_KEY` la app no se rompe: muestra un aviso explicando que
falta la llave. La llave **no está en el repositorio**.

## Pruebas

Las pruebas interceptan la red (`page.route`), así que corren sin API key y no
dependen de que Giphy esté arriba.

```bash
npx playwright install chromium   # solo la primera vez
npm run build
npm test            # 8 pruebas de funcionalidad
npm run capturas    # regenera capturas/
```

Resultado de la última corrida local: **11 pruebas, 11 en verde** (8 de
funcionalidad + 3 de capturas).

Casos cubiertos: pintado de resultados y total, *debounce* (una sola petición
por búsqueda, no una por letra), paginación con `offset=12`, error 403 por
llave inválida con reintento, caída de red, búsqueda sin resultados, el cliente
`axios` enviando los mismos parámetros, y tendencias mostrando lo que sí llegó
cuando una de las dos peticiones falla.

## Capturas

| Búsqueda | Error manejado | Tendencias |
|---|---|---|
| ![Búsqueda](capturas/buscar.png) | ![Error](capturas/error.png) | ![Tendencias](capturas/tendencias.png) |

## Estructura

```
src/
  api/        config.js (URL base, llave, errores) · clienteFetch.js · clienteAxios.js · gifs.js
  hooks/      useBusquedaGifs.js (debounce, cancelación, paginación)
  components/ RejillaGifs.jsx · Aviso.jsx
  pages/      Buscar.jsx · Tendencias.jsx
tests/        giphy.spec.js · capturas.spec.js · apoyo.js (respuestas simuladas)
```
