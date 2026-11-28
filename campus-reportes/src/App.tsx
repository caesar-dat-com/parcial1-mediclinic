import { useState } from 'react';
import { IonApp, IonFooter, IonLabel, IonSegment, IonSegmentButton, IonToolbar, setupIonicReact } from '@ionic/react';

import Mapa from './pages/Mapa';
import NuevoReportePage from './pages/NuevoReporte';
import { useGeolocation } from './hooks/useGeolocation';
import { useClima } from './hooks/useClima';
import { useReportes } from './hooks/useReportes';
import type { NuevoReporte } from './lib/tipos';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/variables.css';

setupIonicReact();

type Vista = 'mapa' | 'nuevo';

export default function App() {
  const geo = useGeolocation();
  const clima = useClima();
  const rep = useReportes();
  const [vista, setVista] = useState<Vista>('mapa');

  // Ubicarme vive una sola vez aqui: centra el mapa y refresca el clima de ese punto.
  async function ubicarme() {
    const p = await geo.ubicar();
    if (p) await clima.consultar(p.lat, p.lng);
  }

  async function guardar(n: NuevoReporte) {
    const r = await rep.crear(n);
    if (r) setVista('mapa');
    return Boolean(r);
  }

  return (
    <IonApp>
      {vista === 'mapa' ? (
        <Mapa
          reportes={rep.reportes}
          posicion={geo.posicion}
          clima={clima.clima}
          cargandoUbicacion={geo.cargando || clima.cargando}
          errorUbicacion={geo.error}
          errorClima={clima.error}
          errorReportes={rep.error}
          enLinea={rep.enLinea}
          onUbicarme={ubicarme}
          onRecargar={rep.cargar}
        />
      ) : (
        <NuevoReportePage
          posicion={geo.posicion}
          clima={clima.clima}
          errorUbicacion={geo.error}
          cargandoUbicacion={geo.cargando || clima.cargando}
          onUbicarme={ubicarme}
          onGuardar={guardar}
        />
      )}
      <IonFooter>
        <IonToolbar>
          <IonSegment value={vista} onIonChange={(e) => setVista(e.detail.value as Vista)}>
            <IonSegmentButton value="mapa" data-test="tab-mapa"><IonLabel>Mapa</IonLabel></IonSegmentButton>
            <IonSegmentButton value="nuevo" data-test="tab-nuevo"><IonLabel>Nuevo reporte</IonLabel></IonSegmentButton>
          </IonSegment>
        </IonToolbar>
      </IonFooter>
    </IonApp>
  );
}
