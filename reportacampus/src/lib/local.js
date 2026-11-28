// Respaldo local (solo cuando no hay llaves de Supabase): guardo "tablas" en localStorage.
// Lo uso para demostrar la app sin conexión y para tomar las capturas automáticas.
const PREFIJO = 'reportacampus-local:';

export const leer = (tabla) => {
  try {
    return JSON.parse(localStorage.getItem(PREFIJO + tabla)) || [];
  } catch {
    return [];
  }
};

export const escribir = (tabla, filas) => localStorage.setItem(PREFIJO + tabla, JSON.stringify(filas));

export const leerValor = (clave) => localStorage.getItem(PREFIJO + clave);
export const guardarValor = (clave, valor) =>
  valor == null ? localStorage.removeItem(PREFIJO + clave) : localStorage.setItem(PREFIJO + clave, valor);

export const nuevoId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Hash SHA-256 para no guardar la contraseña en texto plano ni siquiera en local
export const hashTexto = async (texto) => {
  const datos = new TextEncoder().encode(texto);
  const buffer = await crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
};
