import { useCallback, useEffect, useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { buscarGifs, tendencias } from '../api/gifs.js';
import RejillaGifs from '../components/RejillaGifs.jsx';
import Aviso from '../components/Aviso.jsx';

// Dos peticiones independientes lanzadas juntas con allSettled: si una falla,
// la pantalla muestra lo que sí llegó en vez de quedarse vacía.
export default function Tendencias() {
  const [gifs, setGifs] = useState([]);
  const [destacado, setDestacado] = useState([]);
  const [fallos, setFallos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    setFallos([]);
    const ctrl = new AbortController();
    const [tend, cali] = await Promise.allSettled([
      tendencias({ limit: 12, cliente: 'axios', signal: ctrl.signal }),
      buscarGifs({ q: 'cali colombia', limit: 4, cliente: 'axios', signal: ctrl.signal }),
    ]);
    const problemas = [];
    if (tend.status === 'fulfilled') setGifs(tend.value.gifs);
    else problemas.push(`tendencias: ${tend.reason?.message ?? 'error'}`);
    if (cali.status === 'fulfilled') setDestacado(cali.value.gifs);
    else problemas.push(`destacados: ${cali.reason?.message ?? 'error'}`);
    setFallos(problemas);
    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <IonPage data-testid="pagina-tendencias">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Tendencias</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="contenido">
          {cargando ? (
            <div className="centrado" data-testid="cargando-tendencias">
              <IonSpinner name="dots" />
            </div>
          ) : null}

          {fallos.length > 0 ? (
            <Aviso
              tono="danger"
              prueba="error-tendencias"
              texto={fallos.join(' · ')}
              accion={cargar}
              textoAccion="Reintentar"
            />
          ) : null}

          {destacado.length > 0 ? (
            <>
              <h2 className="subtitulo">Cali</h2>
              <RejillaGifs gifs={destacado} />
            </>
          ) : null}

          {gifs.length > 0 ? (
            <>
              <h2 className="subtitulo" data-testid="titulo-trending">
                Lo que suena hoy
              </h2>
              <RejillaGifs gifs={gifs} />
            </>
          ) : null}

          {!cargando && gifs.length === 0 && destacado.length === 0 ? (
            <IonButton expand="block" onClick={cargar} data-testid="recargar-tendencias">
              Volver a intentar
            </IonButton>
          ) : null}
        </div>
      </IonContent>
    </IonPage>
  );
}
