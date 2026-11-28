// useGeolocation — ubicación del dispositivo con @capacitor/geolocation.
// En web Capacitor usa navigator.geolocation por debajo; en Android/iOS usa el GPS nativo.
import { useCallback, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';

const OPCIONES = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };

// Convierto los errores técnicos en mensajes que entiende cualquier persona
const mensajeDeError = (e) => {
  const texto = String(e?.message || '').toLowerCase();
  if (e?.code === 1 || texto.includes('denied') || texto.includes('permission'))
    return 'Negaste el permiso de ubicación. Actívalo en el navegador o en Ajustes y toca Reintentar.';
  if (e?.code === 3 || texto.includes('timeout')) return 'La ubicación tardó demasiado. Toca Reintentar.';
  return 'No pude obtener tu ubicación. Toca Reintentar.';
};

export const useGeolocation = () => {
  const [posicion, setPosicion] = useState(null); // { lat, lng, precision, fecha }
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  const ubicar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      // En nativo pido el permiso explícitamente; en web lo pide el navegador solo
      try {
        const permisos = await Geolocation.checkPermissions();
        if (permisos.location === 'prompt' || permisos.location === 'prompt-with-rationale') {
          await Geolocation.requestPermissions();
        }
      } catch {
        /* en web requestPermissions no está implementado: sigo con getCurrentPosition */
      }
      const pos = await Geolocation.getCurrentPosition(OPCIONES);
      const p = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        precision: pos.coords.accuracy,
        fecha: pos.timestamp,
      };
      setPosicion(p);
      return p;
    } catch (e) {
      setError(mensajeDeError(e));
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  return { posicion, error, cargando, ubicar };
};

export default useGeolocation;
