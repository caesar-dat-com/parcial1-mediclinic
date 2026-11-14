import { test, expect } from '@playwright/test';
import { conJson, interceptar, respuesta } from './apoyo.js';

test('la búsqueda pinta los gifs que devuelve la API y dice el total', async ({ page }) => {
  const vistas = await interceptar(page, conJson(respuesta({ cantidad: 12 })));
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('smile');

  await expect(page.getByTestId('rejilla-gifs')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('conteo')).toContainText('12 de 500');
  await expect(page.getByTestId('gif-gif1').locator('img')).toBeVisible();
  expect(vistas.at(-1)).toContain('/search?');
  expect(vistas.at(-1)).toContain('q=smile');
  expect(vistas.at(-1)).toContain('rating=g');
});

test('el debounce evita una petición por cada letra', async ({ page }) => {
  const vistas = await interceptar(page, conJson(respuesta({ cantidad: 4 })));
  await page.goto('/buscar');
  const campo = page.getByTestId('campo-busqueda').locator('input');
  for (const letra of 'perro') {
    await campo.press(letra);
    await page.waitForTimeout(60);
  }
  await expect(page.getByTestId('rejilla-gifs')).toBeVisible({ timeout: 15000 });
  expect(vistas.length).toBeLessThanOrEqual(2);
  expect(vistas.at(-1)).toContain('q=perro');
});

test('«Cargar más» pide la siguiente página con offset', async ({ page }) => {
  const vistas = await interceptar(page, async (route, nro) => {
    const offset = nro === 1 ? 0 : 12;
    await conJson(respuesta({ cantidad: 12, offset }))(route);
  });
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('gatos');
  await expect(page.getByTestId('conteo')).toContainText('12 de 500', { timeout: 15000 });

  await page.getByTestId('cargar-mas').click();
  await expect(page.getByTestId('conteo')).toContainText('24 de 500');
  expect(vistas.at(-1)).toContain('offset=12');
});

test('un 403 muestra el error en pantalla y el reintento vuelve a pedir', async ({ page }) => {
  let fallar = true;
  const vistas = await interceptar(page, async (route) => {
    if (fallar) return conJson({ message: 'Invalid authentication credentials' }, 403)(route);
    return conJson(respuesta({ cantidad: 6 }))(route);
  });
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('error');

  await expect(page.getByTestId('error-busqueda')).toContainText('API key', { timeout: 15000 });
  fallar = false;
  await page.getByTestId('error-busqueda-accion').click();
  await expect(page.getByTestId('rejilla-gifs')).toBeVisible({ timeout: 15000 });
  expect(vistas.length).toBeGreaterThanOrEqual(2);
});

test('una caída de red no rompe la pantalla', async ({ page }) => {
  await interceptar(page, (route) => route.abort('failed'));
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('sin red');
  await expect(page.getByTestId('error-busqueda')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('pagina-buscar')).toBeVisible();
});

test('cuando Giphy no tiene resultados lo dice en vez de quedarse vacío', async ({ page }) => {
  await interceptar(page, conJson({ data: [], pagination: { total_count: 0, count: 0, offset: 0 } }));
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('zzzzqqq');
  await expect(page.getByTestId('sin-resultados')).toBeVisible({ timeout: 15000 });
});

test('el cliente axios usa la misma pantalla y los mismos parámetros', async ({ page }) => {
  const vistas = await interceptar(page, conJson(respuesta({ cantidad: 8 })));
  await page.goto('/buscar');
  await page.getByTestId('cliente-axios').click();
  await page.getByTestId('campo-busqueda').locator('input').fill('react');

  await expect(page.getByTestId('conteo')).toContainText('cliente axios', { timeout: 15000 });
  expect(vistas.at(-1)).toContain('q=react');
  expect(vistas.at(-1)).toContain('api_key=');
});

test('tendencias sigue mostrando lo que sí llegó cuando una petición falla', async ({ page }) => {
  await interceptar(page, async (route) => {
    const url = route.request().url();
    if (url.includes('/trending')) return conJson({ message: 'server error' }, 500)(route);
    return conJson(respuesta({ cantidad: 4, total: 4 }))(route);
  });
  await page.goto('/tendencias');
  await expect(page.getByTestId('error-tendencias')).toContainText('tendencias', { timeout: 15000 });
  await expect(page.getByTestId('rejilla-gifs').first()).toBeVisible();
});
