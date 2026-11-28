import { useCallback, useEffect, useState } from 'react';
import { haySupabase, supabase, TABLA } from '../lib/supabase';
import type { NuevoReporte, Reporte } from '../lib/tipos';

const LLAVE = 'campus-reportes:reportes';

function leerLocal(): Reporte[] {
  try {
    return JSON.parse(localStorage.getItem(LLAVE) || '[]') as Reporte[];
  } catch {
    return [];
  }
}

function guardarLocal(lista: Reporte[]) {
  localStorage.setItem(LLAVE, JSON.stringify(lista));
}

/**
 * Misma interfaz con y sin llaves de Supabase.
 * Con VITE_SUPABASE_URL/KEY usa la tabla `reportes`; sin ellas persiste en localStorage
 * para que la app siga siendo revisable (se avisa en pantalla y en el README).
 */
export function useReportes() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      if (haySupabase && supabase) {
        const { data, error: e } = await supabase
          .from(TABLA)
          .select('*')
          .order('created_at', { ascending: false });
        if (e) throw e;
        setReportes((data || []) as Reporte[]);
      } else {
        setReportes(leerLocal());
      }
    } catch (e) {
      setError('No se pudieron cargar los reportes: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  const crear = useCallback(async (nuevo: NuevoReporte): Promise<Reporte | null> => {
    setError(null);
    try {
      if (haySupabase && supabase) {
        const { data, error: e } = await supabase.from(TABLA).insert(nuevo).select().single();
        if (e) throw e;
        const r = data as Reporte;
        setReportes((prev) => [r, ...prev]);
        return r;
      }
      const r: Reporte = { ...nuevo, id: crypto.randomUUID(), created_at: new Date().toISOString() };
      const lista = [r, ...leerLocal()];
      guardarLocal(lista);
      setReportes(lista);
      return r;
    } catch (e) {
      setError('No se pudo guardar el reporte: ' + (e instanceof Error ? e.message : String(e)));
      return null;
    }
  }, []);

  return { reportes, cargando, error, cargar, crear, enLinea: haySupabase };
}
