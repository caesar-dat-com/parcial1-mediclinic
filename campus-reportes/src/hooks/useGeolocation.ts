import { useCallback, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';

export interface Posicion { lat: number; lng: number; precision: number | null; }

/** Ubicacion del dispositivo. Capacitor en el telefono, navigator.geolocation en el navegador. */
export function useGeolocation() {
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ubicar = useCallback(async (): Promise<Posicion | null> => {
    setCargando(true);
    setError(null);
    try {
      const r = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      const p = { lat: r.coords.latitude, lng: r.coords.longitude, precision: r.coords.accuracy ?? null };
      setPosicion(p);
      return p;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError('No se pudo obtener la ubicacion: ' + msg + '. Revise el permiso e intente de nuevo.');
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  return { posicion, cargando, error, ubicar };
}
