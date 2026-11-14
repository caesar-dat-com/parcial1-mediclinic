import { IonButton, IonText } from '@ionic/react';

export default function Aviso({ tono = 'medium', texto, prueba, accion, textoAccion }) {
  return (
    <div className={`aviso aviso-${tono}`} data-testid={prueba}>
      <IonText color={tono}>{texto}</IonText>
      {accion ? (
        <IonButton size="small" fill="outline" onClick={accion} data-testid={`${prueba}-accion`}>
          {textoAccion}
        </IonButton>
      ) : null}
    </div>
  );
}
