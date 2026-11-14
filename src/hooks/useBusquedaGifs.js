import { useCallback, useEffect, useRef, useState } from 'react';
import { buscarGifs } from '../api/gifs.js';

const LIMITE = 12;
const ESPERA_MS = 400;

// Un hook con todo el estado de la busqueda: espera a que el usuario deje de
// escribir, cancela la peticion anterior y pagina con offset.
export function useBusquedaGifs(cliente) {
  const [texto, setTexto] = useState('');
  const [gifs, setGifs] = useState([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);
  const abortador = useRef(null);

  const consultar = useCallback(
    async (q, offset) => {
      abortador.current?.abort();
      const ctrl = new AbortController();
      abortador.current = ctrl;
      setCargando(true);
      setError(null);
      try {
        const res = await buscarGifs({ q, limit: LIMITE, offset, cliente, signal: ctrl.signal });
        setGifs((previos) => (offset === 0 ? res.gifs : [...previos, ...res.gifs]));
        setTotal(res.total);
      } catch (e) {
        if (!e?.cancelado) {
          setError(e?.message ?? 'Error inesperado');
          if (offset === 0) setGifs([]);
        }
      } finally {
        if (abortador.current === ctrl) setCargando(false);
      }
    },
    [cliente],
  );

  // Debounce: solo se consulta cuando pasan 400 ms sin teclear.
  useEffect(() => {
    const q = texto.trim();
    if (!q) {
      abortador.current?.abort();
      setGifs([]);
      setTotal(0);
      setError(null);
      setCargando(false);
      return undefined;
    }
    const temporizador = setTimeout(() => consultar(q, 0), ESPERA_MS);
    return () => clearTimeout(temporizador);
  }, [texto, consultar, intento]);

  // Al salir de la pantalla se cancela lo que esté en vuelo.
  useEffect(() => () => abortador.current?.abort(), []);

  const cargarMas = useCallback(() => {
    const q = texto.trim();
    if (q) consultar(q, gifs.length);
  }, [texto, gifs.length, consultar]);

  return {
    texto,
    setTexto,
    gifs,
    total,
    cargando,
    error,
    cargarMas,
    hayMas: gifs.length > 0 && gifs.length < total,
    reintentar: () => setIntento((n) => n + 1),
  };
}
