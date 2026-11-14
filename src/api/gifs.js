import { pedir } from './clienteFetch.js';
import { pedirAxios } from './clienteAxios.js';

export const CLIENTES = {
  fetch: pedir,
  axios: pedirAxios,
};

// La respuesta de Giphy trae decenas de tamaños por gif: aquí se queda
// solo lo que la pantalla necesita.
export function normalizar(gif) {
  const imagen = gif.images?.fixed_width ?? gif.images?.downsized ?? gif.images?.original ?? {};
  return {
    id: gif.id,
    titulo: (gif.title || '').trim() || 'Sin título',
    url: gif.url,
    preview: imagen.url,
    ancho: Number(imagen.width) || 200,
    alto: Number(imagen.height) || 200,
  };
}

export async function buscarGifs({ q, limit = 12, offset = 0, cliente = 'fetch', signal } = {}) {
  const pedirCon = CLIENTES[cliente] ?? pedir;
  const datos = await pedirCon('/search', { q, limit, offset }, { signal });
  return {
    gifs: (datos.data ?? []).map(normalizar),
    total: datos.pagination?.total_count ?? 0,
    offset: datos.pagination?.offset ?? offset,
  };
}

export async function tendencias({ limit = 12, cliente = 'fetch', signal } = {}) {
  const pedirCon = CLIENTES[cliente] ?? pedir;
  const datos = await pedirCon('/trending', { limit }, { signal });
  return { gifs: (datos.data ?? []).map(normalizar), total: datos.pagination?.total_count ?? 0 };
}
