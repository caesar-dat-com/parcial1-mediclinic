import { useCallback, useRef, useState } from 'react';
import { Motion } from '@capacitor/motion';

export interface Muestra { x: number; y: number; z: number; }

const DURACION_MS = 3000;

/** Escucha el acelerometro 3 s, muestra los valores en vivo y guarda la ultima muestra valida. */
export function useAcelerometro() {
  const [enVivo, setEnVivo] = useState<Muestra | null>(null);
  const [muestra, setMuestra] = useState<Muestra | null>(null);
  const [midiendo, setMidiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ultima = useRef<Muestra | null>(null);

  const capturar = useCallback(async () => {
    setError(null);
    setMidiendo(true);
    ultima.current = null;
    let handler: { remove: () => void } | null = null;
    try {
      handler = await Motion.addListener('accel', (ev) => {
        const a = ev.accelerationIncludingGravity ?? ev.acceleration;
        if (!a || a.x === null || a.x === undefined) return;
        const m = { x: Number(a.x), y: Number(a.y), z: Number(a.z) };
        ultima.current = m;
        setEnVivo(m);
      });
      await new Promise((r) => setTimeout(r, DURACION_MS));
    } catch (e) {
      setError('El acelerometro no respondio: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      if (handler) handler.remove();
      await Motion.removeAllListeners();
      setMidiendo(false);
      if (ultima.current) {
        setMuestra(ultima.current);
      } else {
        setError('Este dispositivo o navegador no expone el acelerometro (en escritorio no existe el sensor). En el telefono los valores cambian al moverlo.');
      }
    }
  }, []);

  return { enVivo, muestra, midiendo, error, capturar };
}
