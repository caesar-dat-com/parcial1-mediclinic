// useClima — consumo de la API pública de Open-Meteo (sin llave).
// 1) /v1/forecast  -> current.temperature_2m (°C) y current.relative_humidity_2m (%)
// 2) /v1/elevation -> elevation[0] (metros sobre el nivel del mar)
// Cada vez que toco Ubicarme vuelvo a llamar a consultar() con las coordenadas nuevas.
import { useCallback, useRef, useState } from 'react';

const BASE = 'https://api.open-meteo.com/v1';

const pedirJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo respondió ${res.status}`);
  return res.json();
};

export const useClima = () => {
  const [clima, setClima] = useState(null); // { temperatura, humedad, elevacion, lat, lng }
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const ultimaConsulta = useRef(0);

  const consultar = useCallback(async (lat, lng) => {
    if (lat == null || lng == null) return null;
    const consulta = ++ultimaConsulta.current;
    setCargando(true);
    setError(null);
    try {
      const coords = `latitude=${lat.toFixed(5)}&longitude=${lng.toFixed(5)}`;
      const [pronostico, elevacion] = await Promise.all([
        pedirJson(`${BASE}/forecast?${coords}&current=temperature_2m,relative_humidity_2m`),
        pedirJson(`${BASE}/elevation?${coords}`),
      ]);
      const temperatura = pronostico?.current?.temperature_2m;
      const humedad = pronostico?.current?.relative_humidity_2m;
      const elev = Array.isArray(elevacion?.elevation) ? elevacion.elevation[0] : null;
      if (typeof temperatura !== 'number' || typeof humedad !== 'number' || typeof elev !== 'number') {
        throw new Error('La respuesta de Open-Meteo vino incompleta.');
      }
      const datos = { temperatura, humedad, elevacion: elev, lat, lng };
      // Si mientras tanto toqué Ubicarme otra vez, descarto la respuesta vieja
      if (consulta === ultimaConsulta.current) setClima(datos);
      return datos;
    } catch (e) {
      if (consulta === ultimaConsulta.current) {
        setClima(null);
        setError(`No pude consultar el clima (${e.message}). Toca Reintentar.`);
      }
      return null;
    } finally {
      if (consulta === ultimaConsulta.current) setCargando(false);
    }
  }, []);

  return { clima, error, cargando, consultar };
};

export default useClima;
