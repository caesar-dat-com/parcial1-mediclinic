# Parcial 3 — ReportaCampus

Curso: Desarrollo de Software para Plataformas Móviles (NRC 14780) · Profesor Jonathan López Londoño
Estudiante: César Armando Reyes · rama `parcial-3-cesar-reyes`

App móvil (Ionic React + Vite) para reportar puntos del campus que necesitan atención: un sendero bloqueado, una zona inundada, una luminaria dañada. Cada reporte guarda la ubicación del dispositivo, una lectura del acelerómetro, el clima estimado del punto (Open-Meteo) y la elevación del terreno, y queda persistido en Supabase para consultarlo después desde el mapa.

## Dónde está todo

- [`reportacampus/`](reportacampus/) — la aplicación completa (código, `supabase/schema.sql`, capturas y README con el detalle).
- [`reportacampus/capturas/`](reportacampus/capturas/) — 20 capturas: 01-11 del flujo completo en modo local, 12 del login contra Supabase y **13-20 del flujo real autenticado contra Supabase** (login, Ubicarme con clima y elevación reales, los tres pasos, guardado, recarga con marcadores y detalle del marcador).
- [`supabase/schema.sql`](supabase/schema.sql) — el mismo script aplicado en el proyecto: tabla `reportes`, índice, RLS activo y las dos políticas.

## Cómo correrla

```bash
cd reportacampus
npm install
cp .env.example .env     # VITE_SUPABASE_URL y VITE_SUPABASE_KEY
npm run dev
```

Sin `.env` la app arranca en modo local de demostración (localStorage) y lo advierte en pantalla; con las llaves usa Supabase Auth y la tabla `reportes`.

## Requisitos y dónde se cumplen

| Requisito | Dónde |
|---|---|
| Login y registro con Supabase | `src/hooks/useAuth.js`, `src/pages/Login.jsx` |
| Mapa Leaflet + OSM con atribución tras iniciar sesión | `src/components/MapaCampus.jsx` |
| Carga de reportes guardados, un marcador por reporte | `src/hooks/useReportes.js` |
| Popup con categoría, descripción, fecha y temperatura | `src/components/MapaCampus.jsx` |
| Ubicarme: centra el mapa y pone marcador temporal | `src/hooks/useGeolocation.js`, `src/pages/Mapa.jsx` |
| Tres pasos: ubicación, movimiento, descripción | `src/components/NuevoReporte.jsx` |
| Acelerómetro 3 s en vivo, última muestra válida y escucha detenida | `src/hooks/useMotion.js` |
| Open-Meteo `current=temperature_2m,relative_humidity_2m` + `/v1/elevation`, en cada Ubicarme | `src/hooks/useClima.js` |
| Campos `id, created_at, user_id, categoria, descripcion, latitud, longitud, accel_x/y/z, elevation, temperatura_c, humedad_pct` | `supabase/schema.sql` |
| Guarda sólo con datos completos, confirma y agrega el marcador | `src/components/NuevoReporte.jsx`, `src/pages/Mapa.jsx` |
| Reportes recargados desde Supabase al reabrir la app | `src/hooks/useReportes.js` (captura 19) |
| Mensaje y reintento ante permiso negado o fallo de clima/guardado | `src/pages/Mapa.jsx`, `src/components/PanelClima.jsx` (capturas 10 y 11) |
| Interfaz propia, distinta de la de Ionic por defecto | `src/theme/tema.css` |

## Verificación hecha

- `npm run build` pasa.
- Esquema aplicado en el proyecto Supabase real y guardado probado de extremo a extremo: login real, reporte creado desde la app (`insert` HTTP 201) y leído de vuelta con `select` autenticado; RLS activo, cada usuario sólo inserta con su propio `user_id`.
- Las llaves viven únicamente en `.env` (ignorado por git); en el repo sólo va `.env.example` vacío.

Detalle completo, limitaciones y cómo se generaron las capturas: [`reportacampus/README.md`](reportacampus/README.md).
