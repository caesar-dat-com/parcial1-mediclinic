// Login y Registro con Supabase Auth. Cambio entre los dos con un IonSegment.
import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonInput,
  IonItem,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonText,
  IonToast,
} from '@ionic/react';
import { useAuthContext } from '../context/AuthContext';

const Login = () => {
  const { login, registrar, modo } = useAuthContext();
  const [pestana, setPestana] = useState('ingresar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [toast, setToast] = useState(null);

  const enviar = async (e) => {
    e?.preventDefault();
    setEnviando(true);
    try {
      if (pestana === 'ingresar') {
        await login({ email, password });
      } else {
        const { requiereConfirmacion } = await registrar({ email, password });
        if (requiereConfirmacion) {
          setToast({ color: 'success', texto: 'Cuenta creada. Confirma tu correo y luego ingresa.' });
          setPestana('ingresar');
        }
      }
    } catch (err) {
      setToast({ color: 'danger', texto: err.message });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <IonPage>
      <IonContent className="fondo-login" fullscreen>
        <div className="login-marca">
          <div className="login-logo" aria-hidden>
            📍
          </div>
          <h1>ReportaCampus</h1>
          <p>Reporta lo que necesita atención en el campus de la UAO.</p>
        </div>

        <form className="tarjeta login-tarjeta" onSubmit={enviar} data-test="form-login">
          <IonSegment
            value={pestana}
            onIonChange={(e) => setPestana(e.detail.value)}
            className="segmento-propio"
            data-test="segmento-login"
          >
            <IonSegmentButton value="ingresar" data-test="tab-ingresar">
              <IonLabel>Ingresar</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="registro" data-test="tab-registro">
              <IonLabel>Registrarme</IonLabel>
            </IonSegmentButton>
          </IonSegment>

          <IonList lines="none" className="lista-form">
            <IonItem className="campo">
              <IonInput
                label="Correo institucional"
                labelPlacement="stacked"
                type="email"
                placeholder="tu.nombre@uao.edu.co"
                value={email}
                onIonInput={(e) => setEmail(e.detail.value ?? '')}
                data-test="input-email"
              />
            </IonItem>
            <IonItem className="campo">
              <IonInput
                label="Contraseña"
                labelPlacement="stacked"
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onIonInput={(e) => setPassword(e.detail.value ?? '')}
                data-test="input-password"
              />
            </IonItem>
          </IonList>

          <IonButton expand="block" type="submit" className="boton-principal" disabled={enviando} data-test="btn-enviar">
            {enviando ? <IonSpinner name="dots" /> : pestana === 'ingresar' ? 'Entrar' : 'Crear cuenta'}
          </IonButton>

          <IonText color="medium">
            <p className="nota-modo" data-test="modo-auth">
              {modo === 'supabase' ? 'Conectado a Supabase' : 'Modo local de demostración (sin llaves de Supabase)'}
            </p>
          </IonText>
        </form>

        <IonToast
          isOpen={Boolean(toast)}
          message={toast?.texto}
          color={toast?.color}
          duration={3500}
          position="top"
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Login;
