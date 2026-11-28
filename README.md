# Parcial 3 — Reportes del campus

Curso: Desarrollo de software para plataformas moviles (14780) · Profesor Jonathan Lopez Londono
Estudiante: Cesar Armando Reyes · rama `parcial-3-cesar-reyes`

App movil (Ionic React + Vite) para reportar puntos del campus que necesitan atencion.
Cada reporte guarda la ubicacion del dispositivo, una lectura del acelerometro, el clima y la elevacion del terreno
estimado de ese punto.

## Como correrla

```bash
cd campus-reportes
npm install
cp .env.example .env     # opcional: llaves de Supabase
npm run dev
```

Sin `.env` la app funciona igual: guarda los reportes en el almacenamiento local del
dispositivo con la misma interfaz del hook, y lo dice en pantalla. Con
`VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY` usa la tabla `reportes` (script en
`supabase/schema.sql`).

## Estructura

- `campus-reportes/src/pages/Mapa.tsx` — mapa Leaflet + OpenStreetMap con atribucion visible,
  boton Ubicarme, marcador de posicion y un marcador por reporte guardado. El popup muestra
  categoria, descripcion, fecha y temperatura.
- `campus-reportes/src/pages/NuevoReporte.tsx` — los tres pasos: ubicacion, movimiento
  (3 s de acelerometro en vivo) y descripcion con categoria.
- `campus-reportes/src/hooks/` — un hook por capacidad: `useGeolocation`, `useAcelerometro`,
  `useClima`, `useReportes`.
- `campus-reportes/src/lib/supabase.ts` — cliente unico.
- `supabase/schema.sql` — tabla `reportes` con RLS.
- `capturas/` — pantallazos de la app corriendo (viewport de iPhone 390x844 @2x).

## Requisitos y donde se cumplen

| Requisito | Donde |
|---|---|
| Mapa Leaflet + OSM con atribucion | `Mapa.tsx`, capa de teselas |
| Ubicarme: centrar y marcador temporal | `useGeolocation` + `Mapa.tsx` |
| Marcador por reporte guardado | `Mapa.tsx`, capa `capaReportes` |
| Popup con categoria, descripcion, fecha y temperatura | `Mapa.tsx`, `bindPopup` |
| Acelerometro 3 s con valores en vivo y ultima muestra | `useAcelerometro` |
| Open-Meteo con las coordenadas del dispositivo + credito | `useClima`, `Mapa.tsx`, `NuevoReporte.tsx` |
| Elevacion del terreno (`/v1/elevation` de Open-Meteo) | `useClima` (`elevacion_m`), columna `elevacion_m` en `reportes`, popup del marcador |
| Guardar en Supabase y recargar al reabrir | `useReportes` + `supabase/schema.sql` |
| Boton habilitado solo con datos completos | `NuevoReporte.tsx`, `listo` |
| Mensaje y reintento ante permiso negado o fallo de red | `Mapa.tsx` y `NuevoReporte.tsx` |

## Verificacion hecha

- `npm run build` pasa (tsc + vite).
- Con geolocalizacion simulada en Cali (3.37730, -76.53900) la app consulto Open-Meteo en
  vivo y mostro **25.4 C y 67 % de humedad** con el credito a Open-Meteo.
- La atribucion del mapa se renderiza: "Leaflet | (c) colaboradores de OpenStreetMap".
- Un reporte guardado sobrevive al cierre: tras recargar la app aparece 1 marcador y su
  popup muestra "Infraestructura | Luminaria danada | 28/11/2026 | Temperatura: 25.4 C".

## Nota honesta sobre el acelerometro

El navegador de escritorio no expone el sensor: ahi la app muestra el aviso
"este dispositivo o navegador no expone el acelerometro". En el telefono los valores x, y, z
cambian al moverlo. Para las capturas de este repo se inyectaron eventos `devicemotion`
sinteticos en el navegador de pruebas, igual que la ubicacion simulada; no es un dato
inventado dentro de la app, es el sensor emulado en el entorno de captura.


## Elevacion del terreno (requisito agregado al enunciado el 28-nov 09:57)

`useClima` consulta, ademas del clima actual, el endpoint
`https://api.open-meteo.com/v1/elevation?latitude=..&longitude=..` con las mismas
coordenadas del dispositivo. El valor viaja en `Clima.elevacion_m`, se guarda en la
columna `elevacion_m` de la tabla `reportes` y se muestra en tres sitios: la tarjeta de
ubicacion del mapa, el resumen del formulario de nuevo reporte y el popup de cada
marcador. Si el endpoint falla, la elevacion queda en `null` y se pinta "sin dato": la
consulta de clima no se cae por eso.

Si la tabla ya existia, aplicar:

```sql
alter table public.reportes add column if not exists elevacion_m double precision;
```
