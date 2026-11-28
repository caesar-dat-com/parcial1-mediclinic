// PanelClima — muestra temperatura (°C), humedad (%) y elevación (m) del punto ubicado.
// Si falla la consulta muestro el error con botón Reintentar.
import { IonButton, IonSpinner } from '@ionic/react';

const PanelClima = ({ posicion, clima, cargando, error, onReintentar, compacto = false }) => {
  if (!posicion) return null;
  return (
    <div className={`panel-clima ${compacto ? 'compacto' : ''}`} data-test="panel-clima">
      <div className="coords">
        📍 {posicion.lat.toFixed(5)}, {posicion.lng.toFixed(5)}
      </div>
      {cargando && (
        <div className="clima-cargando">
          <IonSpinner name="dots" /> Consultando Open-Meteo…
        </div>
      )}
      {!cargando && error && (
        <div className="clima-error" data-test="clima-error">
          <span>{error}</span>
          <IonButton size="small" className="boton-secundario" onClick={onReintentar} data-test="btn-reintentar-clima">
            Reintentar
          </IonButton>
        </div>
      )}
      {!cargando && clima && (
        <div className="clima-datos">
          <div>
            <strong data-test="temperatura">{clima.temperatura.toFixed(1)} °C</strong>
            <small>Temperatura</small>
          </div>
          <div>
            <strong data-test="humedad">{Math.round(clima.humedad)} %</strong>
            <small>Humedad</small>
          </div>
          <div>
            <strong data-test="elevacion">{Math.round(clima.elevacion)} m</strong>
            <small>Elevación</small>
          </div>
        </div>
      )}
    </div>
  );
};

export default PanelClima;
