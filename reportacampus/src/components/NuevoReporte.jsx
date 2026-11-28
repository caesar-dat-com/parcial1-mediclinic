// NuevoReporte — IonModal con los tres pasos del parcial:
//   1. Ubicación (la de Ubicarme) + clima y elevación de ese punto
//   2. Movimiento: 3 s de acelerómetro en vivo, guardo la última muestra válida
//   3. Hallazgo: categoría (IonSegment) + descripción breve
// Solo habilito Guardar cuando todo está completo.
import { useEffect, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonModal,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import useMotion from '../hooks/useMotion';
import { CATEGORIAS, faltantes } from '../hooks/useReportes';
import PanelClima from './PanelClima';

const Paso = ({ numero, titulo, listo, children, test }) => (
  <section className={`paso ${listo ? 'listo' : ''}`} data-test={test}>
    <header>
      <span className="paso-num">{listo ? '✓' : numero}</span>
      <h2>{titulo}</h2>
    </header>
    {children}
  </section>
);

const Eje = ({ nombre, valor }) => (
  <div className="eje">
    <small>{nombre}</small>
    <strong>{valor == null ? '—' : valor.toFixed(2)}</strong>
  </div>
);

const NuevoReporte = ({ isOpen, onClose, posicion, clima, climaCargando, climaError, ubicando, onUbicar, onReintentarClima, guardar, onGuardado }) => {
  const motion = useMotion();
  const [categoria, setCategoria] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState(null);

  // Cada vez que abro el modal empiezo un reporte limpio
  useEffect(() => {
    if (isOpen) {
      setCategoria('');
      setDescripcion('');
      motion.reiniciar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const borrador = {
    latitud: posicion?.lat,
    longitud: posicion?.lng,
    accel_x: motion.muestra?.x,
    accel_y: motion.muestra?.y,
    accel_z: motion.muestra?.z,
    temperatura_c: clima?.temperatura,
    humedad_pct: clima?.humedad,
    elevation: clima?.elevacion,
    categoria,
    descripcion,
  };
  const falta = faltantes(borrador);
  const vivo = motion.capturando ? motion.lectura : motion.muestra;

  const enviar = async () => {
    setGuardando(true);
    try {
      const guardado = await guardar(borrador);
      onGuardado(guardado);
    } catch (e) {
      setToast(e.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose} data-test="modal-reporte">
      <IonHeader>
        <IonToolbar className="barra">
          <IonTitle>Nuevo reporte</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={onClose} data-test="btn-cerrar-modal">
              Cerrar
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="contenido-modal">
        <Paso numero={1} titulo="Capturar la ubicación" listo={Boolean(posicion && clima)} test="paso-1">
          {posicion ? (
            <PanelClima
              posicion={posicion}
              clima={clima}
              cargando={climaCargando}
              error={climaError}
              onReintentar={onReintentarClima}
              compacto
            />
          ) : (
            <p className="ayuda">Aún no tengo tu ubicación.</p>
          )}
          <IonButton size="small" className="boton-secundario" onClick={onUbicar} disabled={ubicando} data-test="btn-ubicar-modal">
            {ubicando ? <IonSpinner name="dots" /> : posicion ? 'Actualizar ubicación' : 'Ubicarme'}
          </IonButton>
        </Paso>

        <Paso numero={2} titulo="Medir el movimiento" listo={Boolean(motion.muestra)} test="paso-2">
          <div className={`ejes ${motion.capturando ? 'activos' : ''}`} data-test="lectura-accel">
            <Eje nombre="x" valor={vivo?.x} />
            <Eje nombre="y" valor={vivo?.y} />
            <Eje nombre="z" valor={vivo?.z} />
          </div>
          {vivo?.simulado && (
            <p className="aviso-simulado" data-test="aviso-simulado">
              ⚠️ SIMULADO: este dispositivo no entregó lecturas reales del acelerómetro (PC de escritorio).
            </p>
          )}
          {motion.capturando && <p className="ayuda">Mueve el teléfono… quedan {motion.restante.toFixed(1)} s</p>}
          {!motion.capturando && motion.muestra && (
            <p className="ayuda ok">Guardé la última muestra válida (m/s²). Escucha detenida.</p>
          )}
          {motion.error && !motion.muestra && <p className="ayuda error">{motion.error}</p>}
          <IonButton
            className="boton-secundario"
            onClick={motion.capturar}
            disabled={motion.capturando}
            data-test="btn-capturar"
          >
            {motion.capturando ? 'Capturando…' : motion.muestra ? 'Capturar de nuevo' : 'Capturar movimiento'}
          </IonButton>
        </Paso>

        <Paso numero={3} titulo="Describir el hallazgo" listo={Boolean(categoria && descripcion.trim().length >= 5)} test="paso-3">
          <IonSegment
            value={categoria}
            onIonChange={(e) => setCategoria(e.detail.value)}
            className="segmento-propio"
            data-test="segmento-categoria"
          >
            {CATEGORIAS.map((c) => (
              <IonSegmentButton key={c} value={c}>
                <IonLabel>{c}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>
          <IonItem className="campo" lines="none">
            <IonTextarea
              label="Descripción breve"
              labelPlacement="stacked"
              placeholder="Ej: árbol caído bloquea el sendero hacia el lago"
              autoGrow
              maxlength={280}
              counter
              value={descripcion}
              onIonInput={(e) => setDescripcion(e.detail.value ?? '')}
              data-test="input-descripcion"
            />
          </IonItem>
        </Paso>

        <div className="pie-modal">
          {falta.length > 0 && (
            <p className="ayuda" data-test="faltantes">
              Falta: {falta.join(', ')}
            </p>
          )}
          <IonButton
            expand="block"
            className="boton-principal"
            disabled={falta.length > 0 || guardando}
            onClick={enviar}
            data-test="btn-guardar"
          >
            {guardando ? <IonSpinner name="dots" /> : 'Guardar reporte'}
          </IonButton>
        </div>

        <IonToast
          isOpen={Boolean(toast)}
          message={toast}
          color="danger"
          position="top"
          duration={8000}
          onDidDismiss={() => setToast(null)}
          buttons={[{ text: 'Reintentar', handler: () => { enviar(); } }]}
          data-test="toast-error-guardar"
        />
      </IonContent>
    </IonModal>
  );
};

export default NuevoReporte;
