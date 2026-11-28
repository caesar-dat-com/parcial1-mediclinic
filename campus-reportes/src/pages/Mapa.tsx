import { useEffect, useRef } from 'react';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonNote,
  IonPage, IonSpinner, IonTitle, IonToolbar,
} from '@ionic/react';
import { locateOutline, refreshOutline } from 'ionicons/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Reporte } from '../lib/tipos';
import type { Posicion } from '../hooks/useGeolocation';
import type { Clima } from '../hooks/useClima';

const CALI: [number, number] = [3.4516, -76.532];

const icono = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

interface Props {
  reportes: Reporte[];
  posicion: Posicion | null;
  clima: Clima | null;
  cargandoUbicacion: boolean;
  errorUbicacion: string | null;
  errorClima: string | null;
  errorReportes: string | null;
  enLinea: boolean;
  onUbicarme: () => void;
  onRecargar: () => void;
}

export default function Mapa(p: Props) {
  const div = useRef<HTMLDivElement | null>(null);
  const mapa = useRef<L.Map | null>(null);
  const capaReportes = useRef<L.LayerGroup | null>(null);
  const marcadorYo = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!div.current || mapa.current) return;
    const m = L.map(div.current).setView(CALI, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | mapa con <a href="https://leafletjs.com">Leaflet</a>',
    }).addTo(m);
    capaReportes.current = L.layerGroup().addTo(m);
    mapa.current = m;
    setTimeout(() => m.invalidateSize(), 150);
  }, []);

  useEffect(() => {
    const capa = capaReportes.current;
    if (!capa) return;
    capa.clearLayers();
    for (const r of p.reportes) {
      const fecha = new Date(r.created_at).toLocaleString('es-CO');
      const temp = r.temperatura_c === null ? 'sin dato' : r.temperatura_c + ' C';
      const elev = r.elevacion_m === null || r.elevacion_m === undefined ? 'sin dato' : r.elevacion_m + ' m';
      L.marker([r.latitud, r.longitud], { icon: icono })
        .bindPopup(
          '<b>' + r.categoria + '</b><br/>' + r.descripcion +
          '<br/><small>' + fecha + '</small><br/>Temperatura: ' + temp +
          '<br/>Elevacion: ' + elev,
        )
        .addTo(capa);
    }
  }, [p.reportes]);

  useEffect(() => {
    const m = mapa.current;
    if (!m || !p.posicion) return;
    m.setView([p.posicion.lat, p.posicion.lng], 16);
    if (marcadorYo.current) marcadorYo.current.remove();
    marcadorYo.current = L.circleMarker([p.posicion.lat, p.posicion.lng], {
      radius: 9, color: '#3880ff', fillColor: '#3880ff', fillOpacity: 0.6,
    }).addTo(m).bindPopup('Esta es su posicion actual');
  }, [p.posicion]);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Reportes del campus</IonTitle>
          <IonButtons slot="end">
            <IonButton data-test="recargar" onClick={p.onRecargar}>
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div ref={div} data-test="mapa" style={{ height: '58vh', width: '100%' }} />
        <div className="ion-padding">
          <IonButton expand="block" data-test="ubicarme" onClick={p.onUbicarme} disabled={p.cargandoUbicacion}>
            {p.cargandoUbicacion ? <IonSpinner name="dots" /> : <IonIcon slot="start" icon={locateOutline} />}
            Ubicarme
          </IonButton>

          {p.posicion && (
            <p data-test="coordenadas">
              Posicion: {p.posicion.lat.toFixed(5)}, {p.posicion.lng.toFixed(5)}
            </p>
          )}

          {p.clima && (
            <p data-test="clima">
              Clima del punto: <b>{p.clima.temperatura_c} C</b>, <b>{p.clima.humedad_pct} %</b> de humedad y elevacion <b>{p.clima.elevacion_m === null ? 'sin dato' : p.clima.elevacion_m + ' m'}</b>
              <br /><IonNote>Datos meteorologicos de <a href="https://open-meteo.com">Open-Meteo</a></IonNote>
            </p>
          )}

          {p.errorUbicacion && <p style={{ color: 'var(--ion-color-danger)' }}>{p.errorUbicacion} <IonButton size="small" fill="outline" onClick={p.onUbicarme}>Reintentar</IonButton></p>}
          {p.errorClima && <p style={{ color: 'var(--ion-color-danger)' }}>{p.errorClima} <IonButton size="small" fill="outline" onClick={p.onUbicarme}>Reintentar</IonButton></p>}
          {p.errorReportes && <p style={{ color: 'var(--ion-color-danger)' }}>{p.errorReportes} <IonButton size="small" fill="outline" onClick={p.onRecargar}>Reintentar</IonButton></p>}

          <IonNote data-test="origen">
            {p.reportes.length} reporte(s) cargado(s) desde {p.enLinea ? 'Supabase' : 'almacenamiento local del dispositivo (sin llaves de Supabase)'}.
          </IonNote>
        </div>
      </IonContent>
    </IonPage>
  );
}
