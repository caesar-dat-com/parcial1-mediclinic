import { useState } from 'react';
import {
  IonButton, IonContent, IonHeader, IonInput, IonItem, IonLabel, IonList,
  IonNote, IonPage, IonSegment, IonSegmentButton, IonSpinner, IonTextarea,
  IonTitle, IonToast, IonToolbar,
} from '@ionic/react';
import { useAcelerometro } from '../hooks/useAcelerometro';
import type { Posicion } from '../hooks/useGeolocation';
import type { Clima } from '../hooks/useClima';
import type { Categoria, NuevoReporte } from '../lib/tipos';

interface Props {
  posicion: Posicion | null;
  clima: Clima | null;
  errorUbicacion: string | null;
  cargandoUbicacion: boolean;
  onUbicarme: () => void;
  onGuardar: (r: NuevoReporte) => Promise<boolean>;
}

export default function NuevoReportePage(p: Props) {
  const accel = useAcelerometro();
  const [categoria, setCategoria] = useState<Categoria>('Obstaculo');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const listo = Boolean(p.posicion) && Boolean(accel.muestra) && descripcion.trim().length >= 5;

  async function guardar() {
    if (!p.posicion || !accel.muestra) return;
    setGuardando(true);
    const ok = await p.onGuardar({
      user_id: null,
      categoria,
      descripcion: descripcion.trim(),
      latitud: p.posicion.lat,
      longitud: p.posicion.lng,
      accel_x: accel.muestra.x,
      accel_y: accel.muestra.y,
      accel_z: accel.muestra.z,
      temperatura_c: p.clima ? p.clima.temperatura_c : null,
      humedad_pct: p.clima ? p.clima.humedad_pct : null,
      elevacion_m: p.clima ? p.clima.elevacion_m : null,
    });
    setGuardando(false);
    setToast(ok ? 'Reporte guardado y agregado al mapa' : 'No se pudo guardar. Intente de nuevo.');
    if (ok) setDescripcion('');
  }

  const vivo = accel.enVivo;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar><IonTitle>Nuevo reporte</IonTitle></IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <h2>1. Capturar la ubicacion</h2>
        <IonButton expand="block" fill="outline" data-test="paso1-ubicar" onClick={p.onUbicarme} disabled={p.cargandoUbicacion}>
          {p.cargandoUbicacion ? <IonSpinner name="dots" /> : 'Ubicarme'}
        </IonButton>
        {p.posicion
          ? <p data-test="paso1-ok">Listo: {p.posicion.lat.toFixed(5)}, {p.posicion.lng.toFixed(5)}
              {p.clima && <> — {p.clima.temperatura_c} C, {p.clima.humedad_pct} %, elevacion {p.clima.elevacion_m === null ? 'sin dato' : p.clima.elevacion_m + ' m'} (<a href="https://open-meteo.com">Open-Meteo</a>)</>}
            </p>
          : <IonNote>Aun sin ubicacion.</IonNote>}
        {p.errorUbicacion && <p style={{ color: 'var(--ion-color-danger)' }}>{p.errorUbicacion}</p>}

        <h2>2. Medir el movimiento</h2>
        <IonButton expand="block" fill="outline" data-test="paso2-accel" onClick={accel.capturar} disabled={accel.midiendo}>
          {accel.midiendo ? <IonSpinner name="dots" /> : 'Capturar movimiento'}
        </IonButton>
        {accel.midiendo && (
          <p data-test="accel-vivo">
            Midiendo 3 segundos... x: {vivo ? vivo.x.toFixed(2) : '-'} | y: {vivo ? vivo.y.toFixed(2) : '-'} | z: {vivo ? vivo.z.toFixed(2) : '-'}
          </p>
        )}
        {accel.muestra && !accel.midiendo && (
          <p data-test="paso2-ok">
            Ultima muestra: x {accel.muestra.x.toFixed(2)} | y {accel.muestra.y.toFixed(2)} | z {accel.muestra.z.toFixed(2)}
          </p>
        )}
        {accel.error && <p style={{ color: 'var(--ion-color-danger)' }} data-test="accel-error">{accel.error}</p>}

        <h2>3. Describir el hallazgo</h2>
        <IonSegment value={categoria} onIonChange={(e) => setCategoria(e.detail.value as Categoria)}>
          <IonSegmentButton value="Obstaculo"><IonLabel>Obstaculo</IonLabel></IonSegmentButton>
          <IonSegmentButton value="Infraestructura"><IonLabel>Infraestructura</IonLabel></IonSegmentButton>
          <IonSegmentButton value="Otro"><IonLabel>Otro</IonLabel></IonSegmentButton>
        </IonSegment>
        <IonList>
          <IonItem>
            <IonTextarea
              data-test="descripcion"
              label="Descripcion"
              labelPlacement="stacked"
              placeholder="Que encontro y donde"
              autoGrow
              value={descripcion}
              onIonInput={(e) => setDescripcion(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>

        <IonButton expand="block" data-test="guardar" disabled={!listo || guardando} onClick={guardar}>
          {guardando ? <IonSpinner name="dots" /> : 'Guardar reporte'}
        </IonButton>
        {!listo && <IonNote>Se habilita con ubicacion, muestra del acelerometro y una descripcion de al menos 5 caracteres.</IonNote>}
        <IonToast isOpen={Boolean(toast)} message={toast ?? ''} duration={2500} onDidDismiss={() => setToast(null)} />
      </IonContent>
    </IonPage>
  );
}
