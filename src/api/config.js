// Un solo lugar para la URL base y la llave. La llave NO va en el codigo:
// se lee de .env (ver .env.example) y Vite la inyecta en build.
export const BASE_URL = 'https://api.giphy.com/v1/gifs';
export const API_KEY = import.meta.env.VITE_GIPHY_API_KEY ?? '';
export const HAY_LLAVE = API_KEY.trim().length > 0;
export const TIMEOUT_MS = 8000;

// Parametros comunes de la API de Giphy (rating g, ingles).
export const PARAMS_BASE = { rating: 'g', lang: 'en' };

export class ErrorHttp extends Error {
  constructor(mensaje, { status = 0, cliente = 'fetch', cancelado = false } = {}) {
    super(mensaje);
    this.name = 'ErrorHttp';
    this.status = status;
    this.cliente = cliente;
    this.cancelado = cancelado;
  }
}

// Mensajes en español para la pantalla, a partir del código HTTP.
export function mensajeHttp(status) {
  if (status === 401 || status === 403) return 'La API key no es válida o falta en el .env.';
  if (status === 404) return 'El recurso no existe en Giphy.';
  if (status === 429) return 'Giphy pidió bajar el ritmo (429). Intente de nuevo en un momento.';
  if (status >= 500) return 'Giphy respondió con un error de servidor.';
  if (status === 0) return 'No hubo respuesta: revise la conexión.';
  return `Giphy respondió con el código ${status}.`;
}
