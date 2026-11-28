// Mapa — pantalla principal después del login.
// Une los hooks: useGeolocation (Ubicarme), useClima (Open-Meteo), useReportes (Supabase).
import { useCallback, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import { addOutline, locateOutline, logOutOutline, refreshOutline } from 'ionicons/icons';
import { useAuthContext } from '../context/AuthContext';
import useGeolocation from '../hooks/useGeolocation';
import useClima from '../hooks/useClima';
import useReportes from '../hooks/useReportes';
import MapaCampus from '../components/MapaCampus';
import PanelClima from '../components/PanelClima';
import NuevoReporte from '../components/NuevoReporte';

const Mapa = () => {
  const { usuario, logout, modo } = useAuthContext();
  const geo = useGeolocation();
  const clima = useClima();
  const reportes = useReportes(usuario);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [toast, setToast] = useState(null); // { texto, color, reintentar }

  // Ubicarme: GPS -> centrar mapa + marcador temporal -> consultar clima y elevación del punto
  const ubicarme = useCallback(async () => {
    const p = await geo.ubicar();
    if (!p) return;
    const datos = await clima.consultar(p.lat, p.lng);
    if (!datos) setToast({ texto: 'Falló la consulta del clima.', color: 'warning', reintentar: () => clima.consultar(p.lat, p.lng) });
  }, [geo, clima]);

  const reintentarClima = useCallback(() => {
    if (geo.posicion) clima.consultar(geo.posicion.lat, geo.posicion.lng);
  }, [geo.posicion, clima]);

  const alGuardar = (reporte) => {
    setModalAbierto(false);
    setToast({ texto: `✅ Reporte "${reporte.categoria}" guardado. Ya está en el mapa.`, color: 'success' });
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar className="barra">
          <IonTitle>
            ReportaCampus
            <span className="subtitulo">{reportes.reportes.length} reportes · {modo === 'supabase' ? 'Supabase' : 'modo local'}</span>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={reportes.cargar} aria-label="Recargar" data-test="btn-recargar">
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
            <IonButton onClick={logout} aria-label="Salir" data-test="btn-salir">
              <IonIcon slot="icon-only" icon={logOutOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen scrollY={false} className="contenido-mapa">
        <MapaCampus reportes={reportes.reportes} posicion={geo.posicion} />

        <div className="capa-inferior" slot="fixed">
          {geo.error && (
            <div className="tarjeta alerta" data-test="error-ubicacion">
              <span>{geo.error}</span>
              <IonButton size="small" className="boton-secundario" onClick={ubicarme} data-test="btn-reintentar-ubicacion">
                Reintentar
              </IonButton>
            </div>
          )}
          {reportes.error && (
            <div className="tarjeta alerta" data-test="error-reportes">
              <span>{reportes.error}</span>
              <IonButton size="small" className="boton-secundario" onClick={reportes.cargar}>
                Reintentar
              </IonButton>
            </div>
          )}
          {geo.posicion && (
            <div className="tarjeta">
              <PanelClima
                posicion={geo.posicion}
                clima={clima.clima}
                cargando={clima.cargando}
                error={clima.error}
                onReintentar={reintentarClima}
              />
            </div>
          )}
          <div className="acciones">
            <IonButton className="boton-secundario grande" onClick={ubicarme} disabled={geo.cargando} data-test="btn-ubicarme">
              {geo.cargando ? <IonSpinner name="dots" /> : <IonIcon slot="start" icon={locateOutline} />}
              Ubicarme
            </IonButton>
            <IonButton className="boton-principal grande" onClick={() => setModalAbierto(true)} data-test="btn-nuevo">
              <IonIcon slot="start" icon={addOutline} />
              Nuevo reporte
            </IonButton>
          </div>
        </div>

        <NuevoReporte
          isOpen={modalAbierto}
          onClose={() => setModalAbierto(false)}
          posicion={geo.posicion}
          clima={clima.clima}
          climaCargando={clima.cargando}
          climaError={clima.error}
          ubicando={geo.cargando}
          onUbicar={ubicarme}
          onReintentarClima={reintentarClima}
          guardar={reportes.guardar}
          onGuardado={alGuardar}
        />

        <IonToast
          isOpen={Boolean(toast)}
          message={toast?.texto}
          color={toast?.color}
          position="top"
          duration={toast?.reintentar ? 8000 : 3000}
          buttons={toast?.reintentar ? [{ text: 'Reintentar', handler: () => { toast.reintentar(); } }] : undefined}
          onDidDismiss={() => setToast(null)}
          data-test="toast-mapa"
        />
      </IonContent>
    </IonPage>
  );
};

export default Mapa;
