// App — decide qué mostrar según la sesión: Login/Registro o el Mapa.
// useAuth se crea UNA vez aquí y lo comparto con toda la app vía AuthContext.
import { IonApp, IonSpinner } from '@ionic/react';
import { AuthProvider } from './context/AuthContext';
import useAuth from './hooks/useAuth';
import Login from './pages/Login';
import Mapa from './pages/Mapa';

const App = () => {
  const auth = useAuth();

  return (
    <IonApp>
      <AuthProvider value={auth}>
        {auth.cargando ? (
          <div className="pantalla-carga">
            <IonSpinner name="crescent" />
          </div>
        ) : auth.usuario ? (
          <Mapa />
        ) : (
          <Login />
        )}
      </AuthProvider>
    </IonApp>
  );
};

export default App;
