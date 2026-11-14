// Respuestas de Giphy fabricadas para las pruebas: la API real necesita llave
// y en CI no hay ninguna, asi que se interceptan las peticiones.
export const RUTA_API = 'https://api.giphy.com/v1/gifs/**';

export function gifFalso(n) {
  return {
    id: `gif${n}`,
    title: `Gif de prueba ${n}`,
    url: `https://giphy.com/gifs/gif${n}`,
    images: { fixed_width: { url: `https://media.giphy.com/media/gif${n}/200w.gif`, width: '200', height: '200' } },
  };
}

export function respuesta({ cantidad = 12, offset = 0, total = 500 }) {
  return {
    data: Array.from({ length: cantidad }, (_, i) => gifFalso(offset + i + 1)),
    pagination: { total_count: total, count: cantidad, offset },
    meta: { status: 200, msg: 'OK' },
  };
}

// Devuelve las URL pedidas para poder comprobar los parametros enviados.
export async function interceptar(page, manejador) {
  const vistas = [];
  await page.route(RUTA_API, async (route) => {
    vistas.push(route.request().url());
    await manejador(route, vistas.length);
  });
  // Las imagenes de los gifs son externas: se responden con un pixel.
  await page.route('https://media.giphy.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAAAAACw=', 'base64') }),
  );
  return vistas;
}

export function conJson(cuerpo, status = 200) {
  return (route) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(cuerpo) });
}
