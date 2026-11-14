import { test, expect } from '@playwright/test';
import { conJson, interceptar, respuesta } from './apoyo.js';

// Genera las capturas que se enlazan en el README (datos interceptados).
const DESTINO = 'capturas';

test('captura la búsqueda con resultados', async ({ page }) => {
  await interceptar(page, conJson(respuesta({ cantidad: 12 })));
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('smile');
  await expect(page.getByTestId('rejilla-gifs')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${DESTINO}/buscar.png` });
});

test('captura el estado de error', async ({ page }) => {
  await interceptar(page, conJson({ message: 'Invalid authentication credentials' }, 403));
  await page.goto('/buscar');
  await page.getByTestId('campo-busqueda').locator('input').fill('error');
  await expect(page.getByTestId('error-busqueda')).toBeVisible({ timeout: 15000 });
  await page.screenshot({ path: `${DESTINO}/error.png` });
});

test('captura tendencias', async ({ page }) => {
  await interceptar(page, conJson(respuesta({ cantidad: 12 })));
  await page.goto('/tendencias');
  await expect(page.getByTestId('titulo-trending')).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${DESTINO}/tendencias.png` });
});
