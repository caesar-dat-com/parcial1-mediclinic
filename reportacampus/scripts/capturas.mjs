// Capturas automáticas con puppeteer-core + Chrome del sistema (viewport iPhone 390x844 @2x).
// Uso: node scripts/capturas.mjs <url> <carpeta> [local|supabase]
//  - local: recorre todo el flujo (registro, Ubicarme, 3 pasos, guardar, recargar, detalle, errores).
//  - supabase: solo verifica que el login real habla con Supabase (credenciales falsas -> error).
//  - real: flujo completo autenticado contra el Supabase real (capturas 13-20). Necesita TEST_EMAIL y
//    TEST_PASS en el entorno (usuario de prueba confirmado); el correo sale difuminado en la captura.
// Ionic: ion-input/ion-textarea se llenan disparando `ionInput`; los botones se buscan por data-test o texto.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const [, , base = 'http://127.0.0.1:5199/', dir = 'capturas', modo = 'local'] = process.argv;
fs.mkdirSync(dir, { recursive: true });

const ejecutable = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'].find((r) => fs.existsSync(r));
const navegador = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || ejecutable,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const errores = [];
let pagina;

// Ionic deja páginas ocultas en el DOM: siempre busco el elemento VISIBLE
const visible = async (selector, timeout = 10000) => {
  const limite = Date.now() + timeout;
  while (Date.now() < limite) {
    for (const el of await pagina.$$(selector)) if (await el.isVisible()) return el;
    await esperar(150);
  }
  throw new Error(`No apareció visible: ${selector}`);
};

const clic = async (selector) => (await visible(selector)).click();

// Clic por texto (útil para ion-segment-button, que no refleja `value` como atributo)
const clicTexto = async (selector, texto) => {
  const limite = Date.now() + 8000;
  while (Date.now() < limite) {
    for (const el of await pagina.$$(selector)) {
      const t = await el.evaluate((nodo) => nodo.textContent.trim());
      if (t === texto && (await el.isVisible())) return el.click();
    }
    await esperar(150);
  }
  throw new Error(`No encontré "${texto}" en ${selector}`);
};

const escribir = async (selector, valor) => {
  const el = await visible(selector);
  await el.evaluate((nodo, v) => {
    nodo.value = v;
    nodo.dispatchEvent(new CustomEvent('ionInput', { detail: { value: v }, bubbles: true }));
  }, valor);
};

const esperarTexto = async (texto, timeout = 15000) =>
  pagina.waitForFunction((t) => document.body.innerText.includes(t), { timeout }, texto);

let n = modo === 'supabase' ? 11 : modo === 'real' ? 12 : 0;
const foto = async (nombre) => {
  await esperar(900); // dejo terminar animaciones y teselas del mapa
  const ruta = `${dir}/${String(++n).padStart(2, '0')}-${nombre}.png`;
  await pagina.screenshot({ path: ruta });
  console.log('captura', ruta);
};

const ubicarEn = async (lat, lng) => {
  await pagina.setGeolocation({ latitude: lat, longitude: lng, accuracy: 12 });
  await clic('[data-test="btn-ubicarme"]');
  await pagina.waitForFunction(
    (la) => document.querySelector('[data-test="panel-clima"]')?.innerText.includes(la.toFixed(5)) &&
      document.querySelector('[data-test="temperatura"]'),
    { timeout: 20000 },
    lat,
  );
};

const crearReporte = async ({ categoria, descripcion, fotos = false }) => {
  await clic('[data-test="btn-nuevo"]');
  await visible('[data-test="paso-1"] [data-test="temperatura"]');
  if (fotos) await foto('paso1-ubicacion-y-clima');
  await clic('[data-test="btn-capturar"]');
  await esperar(1600);
  if (fotos) await foto('paso2-acelerometro-en-vivo');
  await esperarTexto('Guardé la última muestra válida', 8000);
  await clicTexto('[data-test="segmento-categoria"] ion-segment-button', categoria);
  await escribir('[data-test="input-descripcion"]', descripcion);
  await esperar(300);
  const contenido = await visible('ion-modal .contenido-modal');
  await contenido.evaluate((c) => c.scrollToBottom(0));
  if (fotos) await foto('paso3-hallazgo-listo-para-guardar');
  await pagina.waitForFunction(() => {
    const b = [...document.querySelectorAll('[data-test="btn-guardar"]')].pop();
    return b && !b.disabled;
  });
  await clic('[data-test="btn-guardar"]');
  // El texto del IonToast vive en su Shadow DOM: leo la propiedad `message`
  await pagina.waitForFunction(
    () => [...document.querySelectorAll('ion-toast')].some((t) => String(t.message || '').includes('guardado')),
    { timeout: 15000 },
  );
  // Espero a que el modal termine de cerrarse antes de seguir
  await pagina.waitForFunction(() => ![...document.querySelectorAll('ion-modal')].some((m) => m.classList.contains('show-modal') || m.getAttribute('aria-hidden') === null && m.offsetParent), { timeout: 10000 }).catch(() => {});
  await esperar(800);
};

try {
  const contexto = await navegador.createBrowserContext();
  pagina = await contexto.newPage();
  await pagina.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  pagina.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
  const origen = new URL(base).origin;
  await contexto.overridePermissions(origen, ['geolocation']);
  await pagina.goto(base, { waitUntil: 'networkidle2' });
  await visible('[data-test="form-login"]');

  if (modo === 'real') {
    const { TEST_EMAIL, TEST_PASS } = process.env;
    if (!TEST_EMAIL || !TEST_PASS) throw new Error('Faltan TEST_EMAIL / TEST_PASS en el entorno');
    await esperarTexto('Conectado a Supabase');
    await escribir('[data-test="input-email"]', TEST_EMAIL);
    await escribir('[data-test="input-password"]', TEST_PASS);
    // Privacidad: difumino solo el campo del correo para la captura (la contraseña ya va enmascarada)
    await pagina.addStyleTag({ content: '[data-test="input-email"] input{filter:blur(5px)}' });
    await foto('login-real-supabase');
    await clic('[data-test="btn-enviar"]');
    await visible('[data-test="btn-ubicarme"]', 20000);
    await esperar(2500); // carga inicial de reportes desde Supabase
    const antes = await pagina.$$eval('[data-test="marcador-reporte"]', (m) => m.length);
    console.log('Marcadores cargados desde Supabase antes de guardar:', antes);

    await ubicarEn(3.35355, -76.52255);
    await foto('mapa-real-ubicarme');

    const descripcion = `Prueba real desde la app: baldosa suelta frente a la biblioteca (${new Date().toISOString().slice(0, 16)}Z)`;
    await clic('[data-test="btn-nuevo"]');
    await visible('[data-test="paso-1"] [data-test="temperatura"]');
    await foto('paso1-real');
    await clic('[data-test="btn-capturar"]');
    await esperar(1600);
    await foto('paso2-acelerometro-real');
    await esperarTexto('Guardé la última muestra válida', 8000);
    await clicTexto('[data-test="segmento-categoria"] ion-segment-button', 'Infraestructura');
    await escribir('[data-test="input-descripcion"]', descripcion);
    await esperar(300);
    const contenido = await visible('ion-modal .contenido-modal');
    await contenido.evaluate((c) => c.scrollToBottom(0));
    await pagina.waitForFunction(() => {
      const b = [...document.querySelectorAll('[data-test="btn-guardar"]')].pop();
      return b && !b.disabled;
    });
    await foto('paso3-real');

    // Guardo y leo la respuesta HTTP real del insert en Supabase
    const respInsert = pagina.waitForResponse((r) => r.url().includes('/rest/v1/reportes') && r.request().method() === 'POST', { timeout: 20000 });
    await clic('[data-test="btn-guardar"]');
    const r = await respInsert;
    const cuerpo = await r.json().catch(() => null);
    const fila = Array.isArray(cuerpo) ? cuerpo[0] : cuerpo;
    console.log('INSERT Supabase HTTP', r.status(), 'id:', fila?.id);
    if (r.status() !== 201) throw new Error(`Insert falló: HTTP ${r.status()} ${JSON.stringify(cuerpo)}`);
    await pagina.waitForFunction(
      () => [...document.querySelectorAll('ion-toast')].some((t) => String(t.message || '').includes('guardado')),
      { timeout: 15000 },
    );
    await esperar(600);
    await foto('reporte-guardado-real');

    // Vuelvo al mapa recargando la app: los marcadores salen del select real a Supabase
    await pagina.reload({ waitUntil: 'networkidle2' });
    await visible('[data-test="btn-ubicarme"]', 20000);
    await pagina.waitForFunction((k) => document.querySelectorAll('[data-test="marcador-reporte"]').length > k, { timeout: 15000 }, antes);
    console.log('Marcadores tras recargar:', await pagina.$$eval('[data-test="marcador-reporte"]', (m) => m.length));
    await esperar(1200);
    await foto('mapa-marcador-real');

    // Abro el marcador cuyo detalle tiene MI descripción (puede haber reportes previos)
    let abierto = false;
    for (const m of await pagina.$$('[data-test="marcador-reporte"]')) {
      await m.click();
      await esperar(500);
      const txt = await pagina.$$eval('[data-test="detalle-reporte"]', (d) => d.map((x) => x.innerText).join('|')).catch(() => '');
      if (txt.includes(descripcion)) { abierto = true; break; }
    }
    if (!abierto) throw new Error('No encontré el marcador del reporte recién guardado');
    await foto('detalle-marcador-real');
    console.log('REPORTE_ID', fila?.id);
  } else if (modo === 'supabase') {
    await esperarTexto('Conectado a Supabase');
    await escribir('[data-test="input-email"]', 'no-existe@ejemplo.com');
    await escribir('[data-test="input-password"]', 'clave-equivocada');
    await clic('[data-test="btn-enviar"]');
    // El mensaje sale en un IonToast (Shadow DOM): leo su propiedad `message`
    const h = await pagina.waitForFunction(
      () => [...document.querySelectorAll('ion-toast')].map((t) => t.message).find(Boolean),
      { timeout: 15000 },
    );
    console.log('Respuesta real de Supabase Auth:', await h.jsonValue());
    await foto('login-supabase-real-responde');
  } else {
    await foto('login');
    await clicTexto('[data-test="segmento-login"] ion-segment-button', 'Registrarme');
    await escribir('[data-test="input-email"]', 'cesar.reyes@uao.edu.co');
    await escribir('[data-test="input-password"]', 'parcial3-moviles');
    await foto('registro');
    await clic('[data-test="btn-enviar"]');
    await visible('[data-test="btn-ubicarme"]');

    // Ubicarme en el campus UAO (coordenadas simuladas por el navegador de prueba)
    await ubicarEn(3.35355, -76.52255);
    await foto('mapa-ubicarme-clima-elevacion');

    await crearReporte({ categoria: 'Obstáculo', descripcion: 'Rama caída bloquea el sendero peatonal junto al lago.', fotos: true });
    await foto('reporte-guardado-confirmacion');

    // Muevo el "dispositivo" a otros puntos: Ubicarme vuelve a consultar el clima
    await ubicarEn(3.3542, -76.5219);
    await crearReporte({ categoria: 'Infraestructura', descripcion: 'Luminaria dañada en el parqueadero, queda muy oscuro.' });
    await ubicarEn(3.353, -76.5232);
    await crearReporte({ categoria: 'Otro', descripcion: 'Zona inundada después del aguacero frente a la cafetería.' });

    // "Cierro y reabro" la app: los reportes se cargan otra vez desde el almacenamiento
    await pagina.reload({ waitUntil: 'networkidle2' });
    await visible('[data-test="btn-ubicarme"]');
    await pagina.waitForFunction(() => document.querySelectorAll('[data-test="marcador-reporte"]').length >= 3, { timeout: 10000 });
    await foto('mapa-reabierto-con-marcadores');

    const marcadores = await pagina.$$('[data-test="marcador-reporte"]');
    await marcadores[0].click();
    await visible('[data-test="detalle-reporte"]');
    await foto('detalle-marcador-clima-elevacion');

    // Permiso de ubicación negado -> mensaje + Reintentar
    await contexto.overridePermissions(origen, []);
    await pagina.reload({ waitUntil: 'networkidle2' });
    await clic('[data-test="btn-ubicarme"]');
    await visible('[data-test="error-ubicacion"]', 20000);
    await foto('error-permiso-ubicacion-reintentar');

    // Falla del clima (bloqueo Open-Meteo) -> mensaje + Reintentar
    await contexto.overridePermissions(origen, ['geolocation']);
    await pagina.setRequestInterception(true);
    pagina.on('request', (r) => (r.url().includes('api.open-meteo.com') ? r.abort() : r.continue()));
    await clic('[data-test="btn-reintentar-ubicacion"]');
    await visible('[data-test="clima-error"]', 20000);
    await foto('error-clima-reintentar');
  }
} catch (e) {
  console.error('FALLO:', e.message);
  if (pagina) console.error(await pagina.evaluate(() => JSON.stringify({ rep: (JSON.parse(localStorage.getItem('reportacampus-local:reportes')) || []).map((r) => [r.categoria, r.latitud, r.longitud]), panel: document.querySelector('[data-test="panel-clima"]')?.innerText, modales: document.querySelectorAll('ion-modal').length })).catch(() => ''));
  if (pagina) await pagina.screenshot({ path: `${dir}/zz-error.png` }).catch(() => {});
  process.exitCode = 1;
} finally {
  if (errores.length) console.log('Errores de consola:\n' + errores.join('\n'));
  await navegador.close();
}
