import axios from 'axios';
import { API_KEY, BASE_URL, ErrorHttp, PARAMS_BASE, TIMEOUT_MS, mensajeHttp } from './config.js';

// Una instancia por backend (nunca el axios global con la URL repetida).
export const giphy = axios.create({ baseURL: BASE_URL, timeout: TIMEOUT_MS });

// Interceptor de peticion: mete la llave y los parametros comunes.
giphy.interceptors.request.use((config) => {
  config.params = { api_key: API_KEY, ...PARAMS_BASE, ...(config.params ?? {}) };
  return config;
});

// Interceptor de respuesta: desempaqueta data y normaliza el error.
giphy.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(new ErrorHttp('Petición cancelada', { cliente: 'axios', cancelado: true }));
    }
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ErrorHttp(`Giphy tardó más de ${TIMEOUT_MS / 1000} s en responder.`, { cliente: 'axios' }),
      );
    }
    const status = error.response?.status ?? 0;
    return Promise.reject(new ErrorHttp(mensajeHttp(status), { status, cliente: 'axios' }));
  },
);

export function pedirAxios(ruta, params = {}, { signal } = {}) {
  return giphy.get(ruta, { params, signal });
}
