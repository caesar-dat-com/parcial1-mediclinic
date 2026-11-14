import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { HAY_LLAVE } from '../api/config.js';
import { useBusquedaGifs } from '../hooks/useBusquedaGifs.js';
import RejillaGifs from '../components/RejillaGifs.jsx';
import Aviso from '../components/Aviso.jsx';

export default function Buscar() {
  const [cliente, setCliente] = useState('fetch');
  const { texto, setTexto, gifs, total, cargando, error, cargarMas, hayMas, reintentar } =
    useBusquedaGifs(cliente);

  const sinResultados = !cargando && !error && texto.trim() !== '' && gifs.length === 0;

  return (
    <IonPage data-testid="pagina-buscar">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Challenge 09 · Giphy</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="contenido">
          {!HAY_LLAVE ? (
            <Aviso
              tono="warning"
              prueba="aviso-sin-llave"
              texto="No hay VITE_GIPHY_API_KEY en el .env: copie .env.example y pegue su llave de developers.giphy.com."
            />
          ) : null}

          <IonSegment
            value={cliente}
            onIonChange={(e) => setCliente(e.detail.value)}
            data-testid="selector-cliente"
          >
            <IonSegmentButton value="fetch" data-testid="cliente-fetch">
              fetch
            </IonSegmentButton>
            <IonSegmentButton value="axios" data-testid="cliente-axios">
              axios
            </IonSegmentButton>
          </IonSegment>

          <IonSearchbar
            value={texto}
            placeholder="Escriba y busque gifs (smile, cali, react...)"
            onIonInput={(e) => setTexto(e.detail.value ?? '')}
            data-testid="campo-busqueda"
          />

          {cargando ? (
            <div className="centrado" data-testid="cargando">
              <IonSpinner name="dots" />
            </div>
          ) : null}

          {error ? (
            <Aviso
              tono="danger"
              prueba="error-busqueda"
              texto={error}
              accion={reintentar}
              textoAccion="Reintentar"
            />
          ) : null}

          {sinResultados ? (
            <Aviso tono="medium" prueba="sin-resultados" texto={`Giphy no tiene gifs para “${texto.trim()}”.`} />
          ) : null}

          {gifs.length > 0 ? (
            <>
              <p className="conteo" data-testid="conteo">
                {gifs.length} de {total} gifs · cliente {cliente}
              </p>
              <RejillaGifs gifs={gifs} />
              {hayMas ? (
                <IonButton expand="block" fill="outline" onClick={cargarMas} data-testid="cargar-mas">
                  Cargar más
                </IonButton>
              ) : null}
            </>
          ) : null}
        </div>
      </IonContent>
    </IonPage>
  );
}
