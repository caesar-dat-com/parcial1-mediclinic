import { API_KEY, BASE_URL, ErrorHttp, PARAMS_BASE, TIMEOUT_MS, mensajeHttp } from './config.js';

// Cliente reutilizable sobre fetch: centraliza la URL base, la llave, el
// timeout, la cancelacion y el manejo de errores en un solo sitio.
// fetch solo rechaza por fallo de red: res.ok hay que revisarlo siempre.
export async function pedir(ruta, params = {}, { signal } = {}) {
  const query = new URLSearchParams({ api_key: API_KEY, ...PARAMS_BASE, ...params });
  const controlador = new AbortController();
  const corte = setTimeout(() => controlador.abort(new Error('timeout')), TIMEOUT_MS);
  // Si la pantalla cancela (el usuario siguió escribiendo), también cortamos.
  const alCancelar = () => controlador.abort(new Error('cancelado'));
  signal?.addEventListener('abort', alCancelar);

  try {
    const res = await fetch(`${BASE_URL}${ruta}?${query}`, { signal: controlador.signal });
    if (!res.ok) throw new ErrorHttp(mensajeHttp(res.status), { status: res.status });
    return await res.json();
  } catch (error) {
    if (error instanceof ErrorHttp) throw error;
    if (signal?.aborted) throw new ErrorHttp('Petición cancelada', { cancelado: true });
    if (error?.name === 'AbortError') {
      throw new ErrorHttp(`Giphy tardó más de ${TIMEOUT_MS / 1000} s en responder.`, { status: 0 });
    }
    throw new ErrorHttp('No hubo respuesta: revise la conexión.', { status: 0 });
  } finally {
    clearTimeout(corte);
    signal?.removeEventListener('abort', alCancelar);
  }
}
