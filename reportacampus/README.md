# ReportaCampus — Parcial 3

**Curso:** Desarrollo de Software para Plataformas Móviles (NRC 14780) — UAO
**Profesor:** Jonathan López
**Estudiante:** César Reyes — Ingeniería de Datos e IA

ReportaCampus es mi app móvil para reportar puntos del campus que necesitan atención (un sendero bloqueado, una zona inundada, una luminaria dañada). Cada reporte guarda la ubicación del dispositivo, una lectura del acelerómetro, el clima estimado del punto (temperatura y humedad) y la elevación del terreno, y queda guardado en Supabase para verlo después en el mapa.

Stack: **Vite + React 19 + @ionic/react 9 + react-leaflet/leaflet + @supabase/supabase-js + @capacitor/geolocation + @capacitor/motion**.

---

## Cómo correrla

```bash
npm install
cp .env.example .env      # y pongo mis llaves de Supabase
npm run dev               # http://localhost:5173
npm run build             # compila a dist/
```

El esquema ya está aplicado en mi proyecto Supabase: corrí completo [`supabase/schema.sql`](supabase/schema.sql) en **Supabase → SQL Editor** (tabla `reportes`, índice, RLS activo y las 2 políticas). Si alguien monta la app sobre otro proyecto Supabase, tiene que hacer lo mismo una vez antes de usarla.

### Variables de entorno

| Variable | Para qué |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto Supabase (Project Settings → API) |
| `VITE_SUPABASE_KEY` | Llave pública (publishable / anon) del proyecto |

El `.env` está en `.gitignore`; en el repo solo va `.env.example` con los nombres vacíos.
Si arranco la app **sin** esas variables, entra en un *modo local de demostración* (localStorage) con la misma interfaz; la pantalla lo dice claramente ("Modo local de demostración" / "modo local" en la barra). Ese modo lo usé para las capturas automáticas (ver Limitaciones).

### Capturas automáticas

```bash
bash scripts/correr-capturas.sh local      # flujo completo en modo local (11 capturas)
bash scripts/correr-capturas.sh supabase   # prueba el login real contra Supabase (captura 12)
# flujo completo autenticado contra el Supabase real (capturas 13-20):
TEST_EMAIL=... TEST_PASS=... bash scripts/correr-capturas.sh real
```

En modo `real` el guion usa el `.env` con las llaves reales y un usuario de prueba ya confirmado (correo y contraseña se pasan por variables de entorno, no quedan en el repo). Inicia sesión, toca Ubicarme, crea un reporte pasando por los 3 pasos, lo guarda (verifica que el `insert` responda HTTP 201), recarga la app para que los marcadores salgan del `select` real y abre el detalle del reporte recién guardado. En la captura del login difumino el campo del correo por privacidad.

El guion levanta `npm run dev -- --host 127.0.0.1 --port 5199`, espera con un bucle de `curl`, recorre la app con puppeteer-core + Chrome en viewport de iPhone (390×844 @2x) y al final apaga el servidor. La ubicación se la doy al navegador con `page.setGeolocation` (coordenadas del campus UAO).

---

## Estructura

```
src/
  hooks/                 ← un custom hook por capacidad
    useAuth.js           login, registro, sesión (Supabase Auth)
    useGeolocation.js    Ubicarme (@capacitor/geolocation) + mensajes de permiso
    useMotion.js         acelerómetro 3 s (@capacitor/motion) + modo simulación evidente
    useClima.js          Open-Meteo: /v1/forecast y /v1/elevation
    useReportes.js       leer / guardar en la tabla `reportes` + validación de completitud
  context/AuthContext.jsx  comparte la única instancia de useAuth
  lib/supabase.js        cliente único (patrón `haySupabase` de mi proyecto final)
  lib/local.js           respaldo local cuando no hay llaves
  pages/Login.jsx        IonPage + IonSegment (Ingresar / Registrarme) + IonList + IonToast
  pages/Mapa.jsx         IonPage + IonHeader + mapa + Ubicarme + IonToast con Reintentar
  components/MapaCampus.jsx   react-leaflet: marcadores por reporte + marcador temporal "yo"
  components/NuevoReporte.jsx IonModal con los 3 pasos + IonSegment de categorías
  components/PanelClima.jsx   temperatura °C, humedad %, elevación m + Reintentar
  theme/tema.css         tema propio (verde bosque + ámbar sobre fondo papel)
supabase/schema.sql      tabla `reportes` + RLS
scripts/                 capturas automáticas
capturas/                pantallazos PNG
```

---

## Tabla `reportes`

| Grupo | Columna | Tipo |
|---|---|---|
| Identificación | `id` | uuid (PK, `gen_random_uuid()`) |
| | `created_at` | timestamptz (`now()`) |
| | `user_id` | uuid → `auth.users` (default `auth.uid()`) |
| Reporte | `categoria` | text (`Obstáculo` \| `Infraestructura` \| `Otro`) |
| | `descripcion` | text (5 a 280 caracteres) |
| Ubicación | `latitud`, `longitud` | double precision |
| Acelerómetro | `accel_x`, `accel_y`, `accel_z` | double precision (m/s²) |
| Elevación | `elevation` | double precision (m s.n.m.) |
| Clima | `temperatura_c` | double precision (°C) |
| | `humedad_pct` | double precision (0–100 %) |

RLS habilitado:
- **select** para `authenticated` con `using (true)` → cualquier usuario logueado ve todos los reportes en el mapa.
- **insert** para `authenticated` con `with check (auth.uid() = user_id)` → cada uno solo inserta a su nombre.
- Sin políticas de update/delete (quedan prohibidos).

---

## Cómo cumplo cada requisito del enunciado

### 1. Pantalla principal — Login con Supabase y Mapa
- **Login y Registro con Supabase:** `pages/Login.jsx` con un `IonSegment` (Ingresar / Registrarme). `useAuth` usa `supabase.auth.signInWithPassword` y `supabase.auth.signUp`; si el proyecto exige confirmar el correo, aviso con un `IonToast`. La sesión persiste (`getSession` + `onAuthStateChange`). Captura `12` muestra el rechazo real de credenciales inventadas y la `13` el login real con un usuario confirmado.
- **Mapa con Leaflet tras ingresar:** `App.jsx` muestra `Mapa` cuando hay usuario; `MapaCampus.jsx` usa `MapContainer` + `TileLayer` de OpenStreetMap centrado en la UAO.
- **Carga los reportes desde Supabase y pone un marcador por cada uno:** `useReportes` hace `select('*')` al montar y `MapaCampus` pinta un `Marker` por fila (color según categoría).
- **Al tocar un marcador:** un `Popup` muestra categoría, descripción, fecha, temperatura guardada (y además humedad, elevación y la lectura x/y/z). Captura `09`.
- **Ubicarme:** `useGeolocation.ubicar()` → `Geolocation.getCurrentPosition`; el componente `Centrador` hace `flyTo` a la posición y aparece un marcador temporal ámbar que late. Captura `03`.

### 2. Crear un reporte — tres pasos (`components/NuevoReporte.jsx`, un `IonModal`)
1. **Capturar la ubicación:** usa las coordenadas de Ubicarme (y muestra su clima y elevación). Si aún no hay, el paso trae su propio botón Ubicarme. Captura `04`.
2. **Medir el movimiento:** "Capturar movimiento" llama a `useMotion.capturar()`, que hace `Motion.addListener('accel', …)` durante **3 s** exactos, muestra x, y, z en vivo con cuenta regresiva, guarda la **última muestra válida** (descarto valores nulos/NaN) y al terminar hace `listener.remove()` (escucha detenida). Captura `05` (en vivo) y `06` (guardada).
3. **Describir el hallazgo:** `IonSegment` con las categorías predefinidas **Obstáculo, Infraestructura, Otro** + `IonTextarea` para la descripción breve (contador de 280). Captura `06`.

### 3. Consumo de API externa (Open-Meteo) — `hooks/useClima.js`
- Al obtener la ubicación llamo en paralelo a
  `GET https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}&current=temperature_2m,relative_humidity_2m`
  y leo `current.temperature_2m` (°C) y `current.relative_humidity_2m` (%).
- También llamo a `GET https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lng}` y leo `elevation[0]`; la elevación se ve en el panel de clima, en el paso 1 y en el detalle del marcador.
- Uso las coordenadas del dispositivo, no las del ejemplo. Cada vez que toco Ubicarme vuelvo a consultar para el punto nuevo (y descarto respuestas viejas si llegan tarde). En las capturas se ve cómo cambian coordenadas y elevación (984 m → 979 m → 986 m) al moverme.

### 4. Persistencia en Supabase — `hooks/useReportes.js` + `supabase/schema.sql`
- Cada fila guarda exactamente: `id, created_at, user_id, categoria, descripcion, latitud, longitud, accel_x, accel_y, accel_z, elevation, temperatura_c, humedad_pct`.
- **Solo guardo si está completo:** `faltantes()` revisa ubicación, movimiento, clima, elevación, categoría y descripción; el botón Guardar está deshabilitado y dice qué falta. `guardar()` vuelve a validar antes del `insert` y la BD tiene `not null` + `check`.
- **Tras guardar:** cierro el modal, muestro un `IonToast` de confirmación y agrego la fila nueva al estado → el marcador aparece de una. Captura `07`.
- **Al cerrar y reabrir** la app, `useReportes` vuelve a hacer el `select` desde Supabase. Captura `08` (modo local, tomada después de recargar la página) y `19` (contra Supabase real, después de recargar).
- **Mensajes con REINTENTAR:**
  - Permiso de ubicación negado → tarjeta roja con el motivo y botón Reintentar. Captura `10`.
  - Falla del clima → mensaje en el panel + `IonToast` con botón Reintentar. Captura `11` (bloqueé a propósito las peticiones a Open-Meteo).
  - Falla del guardado → `IonToast` rojo con el error de Supabase y botón Reintentar dentro del modal (no pierdo lo que llené).
  - Falla al cargar reportes → tarjeta con Reintentar.

### 5. Diseño UI
Tema propio en `theme/tema.css`: paleta verde bosque `#0f5b52` + ámbar `#f2a93b` sobre fondo "papel" `#f6f1e7`, tipografía Trebuchet, barra con degradado, tarjetas redondeadas con sombra suave, segmentos en forma de píldora, botones redondos sin mayúsculas, marcadores propios por categoría (`L.divIcon`) y pasos numerados que se ponen en verde con ✓ al completarse. No uso la paleta azul ni los estilos por defecto de Ionic.

---

## Capturas (`capturas/`)

- **01–11:** modo local de demostración (sin llaves de Supabase, datos en localStorage).
- **12:** login contra el Supabase real con credenciales inventadas (el servidor rechaza).
- **13–20:** flujo real autenticado contra Supabase: login con un usuario confirmado, Ubicarme con clima y elevación reales de Open-Meteo, los 3 pasos, guardado en la tabla `reportes` (insert HTTP 201), mapa recargado desde Supabase y detalle del marcador. Después confirmé por la API REST (`GET /rest/v1/reportes`) con la sesión del usuario que la fila quedó guardada.

| # | Archivo | Qué muestra |
|---|---|---|
| 01 | `01-login.png` | Login |
| 02 | `02-registro.png` | Registro |
| 03 | `03-mapa-ubicarme-clima-elevacion.png` | Ubicarme: mapa centrado, marcador temporal, °C, %, m |
| 04 | `04-paso1-ubicacion-y-clima.png` | Paso 1 |
| 05 | `05-paso2-acelerometro-en-vivo.png` | Paso 2 durante los 3 s (aviso SIMULADO) |
| 06 | `06-paso3-hallazgo-listo-para-guardar.png` | Paso 3 completo, botón Guardar activo |
| 07 | `07-reporte-guardado-confirmacion.png` | Confirmación y marcador nuevo |
| 08 | `08-mapa-reabierto-con-marcadores.png` | App recargada: 3 marcadores |
| 09 | `09-detalle-marcador-clima-elevacion.png` | Detalle del marcador |
| 10 | `10-error-permiso-ubicacion-reintentar.png` | Permiso negado + Reintentar |
| 11 | `11-error-clima-reintentar.png` | Falla del clima + Reintentar |
| 12 | `12-login-supabase-real-responde.png` | Login contra el Supabase real (credenciales inventadas → rechazo) |
| 13 | `13-login-real-supabase.png` | Login real ("Conectado a Supabase"), correo difuminado |
| 14 | `14-mapa-real-ubicarme.png` | Mapa tras ingresar (barra "· Supabase") + Ubicarme con °C, %, m reales |
| 15 | `15-paso1-real.png` | Paso 1 con ubicación, clima y elevación |
| 16 | `16-paso2-acelerometro-real.png` | Paso 2 durante los 3 s (aviso SIMULADO: PC de escritorio) |
| 17 | `17-paso3-real.png` | Paso 3 completo, botón Guardar activo |
| 18 | `18-reporte-guardado-real.png` | Toast de guardado en Supabase y marcador nuevo |
| 19 | `19-mapa-marcador-real.png` | App recargada: marcadores leídos de Supabase ("2 reportes · Supabase") |
| 20 | `20-detalle-marcador-real.png` | Detalle del reporte recién guardado |

---

## Qué quedó limitado y por qué (sin inventar)

- **Acelerómetro real:** el código real de `@capacitor/motion` está en `useMotion.js`, pero lo probé en un PC de escritorio, donde el navegador nunca emite `devicemotion`. Por eso, si en 800 ms no llega ninguna lectura real, el hook activa un **modo simulación** (valores que varían cada 120 ms) y la pantalla muestra un aviso amarillo grande **"SIMULADO"**. En un teléfono (Capacitor Android/iOS o navegador móvil por HTTPS) se usan las lecturas reales y el aviso no aparece. Ojo: el valor simulado sí se guarda en la fila; el popup del marcador no distingue si la lectura fue simulada.
- **Capturas en modo local y en modo real:** las capturas 01–11 las tomé primero en el modo local de demostración (la interfaz lo dice: "modo local"), porque en ese momento no tenía una cuenta confirmada ni la tabla creada. Después apliqué el esquema en Supabase y, con un usuario de prueba confirmado, repetí el flujo completo contra el Supabase real: capturas 13–20.
- **Reportes de prueba en Supabase:** la tabla tiene, por ahora, dos filas de prueba hechas por mí: una insertada directo por la API REST (para comprobar RLS) y otra creada desde la app en el recorrido de las capturas 13–20 (su descripción empieza por "Prueba real desde la app").
- **Geolocalización en las capturas:** la ubicación la inyecta puppeteer (`setGeolocation`) con coordenadas del campus; el clima y la elevación sí son respuestas reales de Open-Meteo.
- **Build:** `npm run build` compila sin errores; Vite solo avisa que el bundle pasa de 500 kB (Ionic + Leaflet + Supabase en un solo chunk). No lo dividí por tiempo.
- **Empaquetado nativo:** no generé el proyecto Android/iOS con `npx cap add`; la app corre en web y el código usa los plugins de Capacitor listos para empaquetar.
