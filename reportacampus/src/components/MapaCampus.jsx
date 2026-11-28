// MapaCampus — mapa Leaflet (react-leaflet) con un marcador por reporte guardado
// y un marcador temporal en mi posición cuando toco Ubicarme.
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

// Centro por defecto: campus de la UAO (Valle del Lili, Cali)
export const CENTRO_UAO = [3.3536, -76.5226];

const COLORES = { Obstáculo: '#d9480f', Infraestructura: '#1864ab', Otro: '#7048e8' };

// Íconos propios con divIcon (además evito el problema de las imágenes de Leaflet con Vite)
const iconoReporte = (categoria) =>
  L.divIcon({
    className: 'pin-envoltura',
    html: `<div class="pin" data-test="marcador-reporte" style="--pin:${COLORES[categoria] || '#495057'}"><span></span></div>`,
    iconSize: [30, 40],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
  });

const iconoYo = L.divIcon({
  className: 'pin-envoltura',
  html: '<div class="yo" data-test="marcador-yo"><span></span></div>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

const formatoFecha = (iso) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

// Centra el mapa cada vez que cambia mi posición
const Centrador = ({ posicion }) => {
  const mapa = useMap();
  useEffect(() => {
    if (!posicion) return;
    // Recalculo el tamaño antes de mover: si el contenedor midió 0 px, flyTo daría NaN
    mapa.invalidateSize();
    const { x, y } = mapa.getSize();
    if (x > 0 && y > 0) mapa.flyTo([posicion.lat, posicion.lng], 18, { duration: 0.8 });
    else mapa.setView([posicion.lat, posicion.lng], 18, { animate: false });
  }, [posicion, mapa]);
  // Ionic monta la página con animación: recalculo el tamaño cuando ya está visible
  useEffect(() => {
    const t = setTimeout(() => mapa.invalidateSize(), 300);
    return () => clearTimeout(t);
  }, [mapa]);
  return null;
};

const MapaCampus = ({ reportes, posicion }) => (
  <div className="mapa-envoltura" slot="fixed">
  <MapContainer center={CENTRO_UAO} zoom={17} className="mapa" zoomControl={false} data-test="mapa">
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
    />
    {reportes.map((r) => (
      <Marker key={r.id} position={[r.latitud, r.longitud]} icon={iconoReporte(r.categoria)}>
        <Popup>
          <div className="detalle" data-test="detalle-reporte">
            <span className="chip" style={{ background: COLORES[r.categoria] }}>
              {r.categoria}
            </span>
            <p className="detalle-desc">{r.descripcion}</p>
            <ul>
              <li>📅 {formatoFecha(r.created_at)}</li>
              <li>🌡️ {Number(r.temperatura_c).toFixed(1)} °C · 💧 {Math.round(r.humedad_pct)} %</li>
              <li>⛰️ Elevación: {Math.round(r.elevation)} m s.n.m.</li>
              <li>
                📳 x {Number(r.accel_x).toFixed(2)} · y {Number(r.accel_y).toFixed(2)} · z {Number(r.accel_z).toFixed(2)}
              </li>
            </ul>
          </div>
        </Popup>
      </Marker>
    ))}
    {posicion && (
      <Marker position={[posicion.lat, posicion.lng]} icon={iconoYo}>
        <Popup>Estás aquí (±{Math.round(posicion.precision || 0)} m)</Popup>
      </Marker>
    )}
    <Centrador posicion={posicion} />
  </MapContainer>
  </div>
);

export default MapaCampus;
