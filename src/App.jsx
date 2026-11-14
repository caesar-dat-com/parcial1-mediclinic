import { IonApp, IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';
import { flameOutline, searchOutline } from 'ionicons/icons';
import Buscar from './pages/Buscar';
import Tendencias from './pages/Tendencias';

export default function App() {
  return (
    <IonApp>
      <IonReactRouter>
        <IonTabs>
          <IonRouterOutlet>
            <Route path="/buscar" element={<Buscar />} />
            <Route path="/tendencias" element={<Tendencias />} />
            <Route path="/" element={<Navigate to="/buscar" replace />} />
            <Route path="*" element={<Navigate to="/buscar" replace />} />
          </IonRouterOutlet>
          <IonTabBar slot="bottom">
            <IonTabButton tab="buscar" href="/buscar" data-testid="tab-buscar">
              <IonIcon icon={searchOutline} />
              <IonLabel>Buscar</IonLabel>
            </IonTabButton>
            <IonTabButton tab="tendencias" href="/tendencias" data-testid="tab-tendencias">
              <IonIcon icon={flameOutline} />
              <IonLabel>Tendencias</IonLabel>
            </IonTabButton>
          </IonTabBar>
        </IonTabs>
      </IonReactRouter>
    </IonApp>
  );
}
