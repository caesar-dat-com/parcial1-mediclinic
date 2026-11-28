// useReportes — lee y guarda filas de la tabla `reportes` en Supabase.
// Al montar (o al reabrir la app) vuelve a cargar todo desde Supabase.
import { useCallback, useEffect, useState } from 'react';
import { haySupabase, supabase } from '../lib/supabase';
import { escribir, leer, nuevoId } from '../lib/local';

export const CATEGORIAS = ['Obstáculo', 'Infraestructura', 'Otro'];

// Solo dejo guardar cuando TODOS los datos están completos
export const faltantes = (r) => {
  const falta = [];
  if (!Number.isFinite(r?.latitud) || !Number.isFinite(r?.longitud)) falta.push('ubicación');
  if (![r?.accel_x, r?.accel_y, r?.accel_z].every(Number.isFinite)) falta.push('movimiento');
  if (!Number.isFinite(r?.temperatura_c) || !Number.isFinite(r?.humedad_pct)) falta.push('clima');
  if (!Number.isFinite(r?.elevation)) falta.push('elevación');
  if (!CATEGORIAS.includes(r?.categoria)) falta.push('categoría');
  if (!r?.descripcion || r.descripcion.trim().length < 5) falta.push('descripción (mín. 5 letras)');
  return falta;
};

export const useReportes = (usuario) => {
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      if (haySupabase) {
        const { data, error: e } = await supabase
          .from('reportes')
          .select('*')
          .order('created_at', { ascending: false });
        if (e) throw e;
        setReportes(data || []);
      } else {
        setReportes(leer('reportes').sort((a, b) => b.created_at.localeCompare(a.created_at)));
      }
    } catch (e) {
      setError(`No pude cargar los reportes (${e.message}).`);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (usuario) cargar();
    else setReportes([]);
  }, [usuario, cargar]);

  const guardar = useCallback(
    async (datos) => {
      if (!usuario) throw new Error('Debes iniciar sesión.');
      const falta = faltantes(datos);
      if (falta.length) throw new Error(`Faltan datos: ${falta.join(', ')}.`);
      const fila = {
        user_id: usuario.id,
        categoria: datos.categoria,
        descripcion: datos.descripcion.trim(),
        latitud: datos.latitud,
        longitud: datos.longitud,
        accel_x: datos.accel_x,
        accel_y: datos.accel_y,
        accel_z: datos.accel_z,
        elevation: datos.elevation,
        temperatura_c: datos.temperatura_c,
        humedad_pct: datos.humedad_pct,
      };
      let guardado;
      if (haySupabase) {
        const { data, error: e } = await supabase.from('reportes').insert(fila).select().single();
        if (e) throw new Error(`No pude guardar en Supabase (${e.message}).`);
        guardado = data;
      } else {
        guardado = { id: nuevoId(), created_at: new Date().toISOString(), ...fila };
        escribir('reportes', [...leer('reportes'), guardado]);
      }
      // Agrego el marcador al mapa sin recargar todo
      setReportes((prev) => [guardado, ...prev]);
      return guardado;
    },
    [usuario],
  );

  return { reportes, cargando, error, cargar, guardar };
};

export default useReportes;
