import { useCallback, useState } from 'react';

export interface Clima { temperatura_c: number; humedad_pct: number; elevacion_m: number | null; }

const BASE = 'https://api.open-meteo.com/v1/forecast';
const BASE_ELEV = 'https://api.open-meteo.com/v1/elevation';

/** Open-Meteo: acceso gratuito para uso no comercial, sin registro ni clave. */
export function useClima() {
  const [clima, setClima] = useState<Clima | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const consultar = useCallback(async (lat: number, lng: number): Promise<Clima | null> => {
    setCargando(true);
    setError(null);
    try {
      const url = BASE + '?latitude=' + lat + '&longitude=' + lng + '&current=temperature_2m,relative_humidity_2m';
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();

      // Elevacion del terreno (endpoint /v1/elevation de Open-Meteo, mismo origen, sin clave).
      let elevacion_m: number | null = null;
      try {
        const re = await fetch(BASE_ELEV + '?latitude=' + lat + '&longitude=' + lng);
        if (re.ok) {
          const je = await re.json();
          const v = Array.isArray(je.elevation) ? je.elevation[0] : je.elevation;
          elevacion_m = v === undefined || v === null ? null : Number(v);
        }
      } catch {
        elevacion_m = null; // la elevacion es complementaria: no tumba la consulta de clima
      }

      const c = {
        temperatura_c: Number(j.current.temperature_2m),
        humedad_pct: Number(j.current.relative_humidity_2m),
        elevacion_m,
      };
      setClima(c);
      return c;
    } catch (e) {
      setError('No se pudo consultar el clima: ' + (e instanceof Error ? e.message : String(e)));
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  return { clima, cargando, error, consultar, limpiar: () => setClima(null) };
}
