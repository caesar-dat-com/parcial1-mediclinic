// useMotion — lectura del acelerómetro con @capacitor/motion.
// capturar() escucha Motion.addListener('accel') durante TRES segundos, muestra x, y, z en vivo,
// guarda la última muestra válida y al terminar quita el listener (detiene la escucha).
//
// Limitación honesta: en un PC de escritorio el navegador nunca emite `devicemotion`,
// así que si en 800 ms no llega ni una lectura real activo un MODO SIMULACIÓN evidente
// (la muestra queda marcada `simulado: true` y la pantalla lo dice en grande).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Motion } from '@capacitor/motion';

export const DURACION_MS = 3000;
const ESPERA_SENSOR_MS = 800;

const redondear = (n) => Math.round(n * 100) / 100;
const esNumero = (n) => typeof n === 'number' && Number.isFinite(n);

export const useMotion = () => {
  const [lectura, setLectura] = useState(null); // muestra en vivo { x, y, z, simulado }
  const [muestra, setMuestra] = useState(null); // última muestra válida guardada al terminar
  const [capturando, setCapturando] = useState(false);
  const [restante, setRestante] = useState(0);
  const [error, setError] = useState(null);

  const oyente = useRef(null);
  const ultimaValida = useRef(null);
  const timers = useRef([]);

  const limpiar = useCallback(async () => {
    timers.current.forEach((t) => clearInterval(t));
    timers.current = [];
    await oyente.current?.remove();
    oyente.current = null;
  }, []);

  const registrar = useCallback((x, y, z, simulado) => {
    if (![x, y, z].every(esNumero)) return; // descarto muestras nulas o NaN
    const m = { x: redondear(x), y: redondear(y), z: redondear(z), simulado };
    ultimaValida.current = m;
    setLectura(m);
  }, []);

  const capturar = useCallback(async () => {
    await limpiar();
    setError(null);
    setMuestra(null);
    setLectura(null);
    ultimaValida.current = null;
    setCapturando(true);
    setRestante(DURACION_MS / 1000);

    let llegoReal = false;
    try {
      // iOS 13+ en web exige pedir permiso para leer el movimiento
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const permiso = await DeviceMotionEvent.requestPermission();
        if (permiso !== 'granted') throw new Error('El navegador negó el permiso de movimiento: uso el modo simulación.');
      }
      // Código real del sensor: aceleración incluyendo gravedad (m/s²)
      oyente.current = await Motion.addListener('accel', (evento) => {
        const a = evento.accelerationIncludingGravity || evento.acceleration || {};
        if ([a.x, a.y, a.z].every(esNumero)) {
          llegoReal = true;
          registrar(a.x, a.y, a.z, false);
        }
      });
    } catch (e) {
      setError(e.message || 'No pude leer el acelerómetro.');
    }

    // Respaldo: si el sensor no habla, simulo un teléfono que se mueve (caminata aleatoria)
    const respaldo = setTimeout(() => {
      if (llegoReal) return;
      let x = 0.3;
      let y = 4.9;
      let z = 8.4;
      const sim = setInterval(() => {
        x += (Math.random() - 0.5) * 1.6;
        y += (Math.random() - 0.5) * 1.6;
        z += (Math.random() - 0.5) * 1.6;
        registrar(x, y, z, true);
      }, 120);
      timers.current.push(sim);
    }, ESPERA_SENSOR_MS);
    timers.current.push(respaldo);

    const inicio = Date.now();
    const reloj = setInterval(() => {
      const quedan = Math.max(0, DURACION_MS - (Date.now() - inicio));
      setRestante(Math.ceil(quedan / 100) / 10);
    }, 100);
    timers.current.push(reloj);

    await new Promise((r) => setTimeout(r, DURACION_MS));
    clearTimeout(respaldo);
    await limpiar(); // detengo la escucha al terminar los 3 s
    setCapturando(false);
    setRestante(0);
    if (ultimaValida.current) {
      setMuestra(ultimaValida.current);
    } else {
      setError('No llegó ninguna lectura válida. Toca Capturar movimiento otra vez.');
    }
    return ultimaValida.current;
  }, [limpiar, registrar]);

  const reiniciar = useCallback(() => {
    setLectura(null);
    setMuestra(null);
    setError(null);
  }, []);

  useEffect(() => () => {
    limpiar();
  }, [limpiar]);

  return { lectura, muestra, capturando, restante, error, capturar, reiniciar };
};

export default useMotion;
