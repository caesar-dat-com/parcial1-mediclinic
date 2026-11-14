import { IonCol, IonGrid, IonRow } from '@ionic/react';

export default function RejillaGifs({ gifs }) {
  return (
    <IonGrid className="rejilla" data-testid="rejilla-gifs">
      <IonRow>
        {gifs.map((gif) => (
          <IonCol size="6" key={gif.id}>
            <a
              className="tarjeta-gif"
              href={gif.url}
              target="_blank"
              rel="noreferrer"
              data-testid={`gif-${gif.id}`}
            >
              <img src={gif.preview} alt={gif.titulo} loading="lazy" />
              <span className="titulo-gif">{gif.titulo}</span>
            </a>
          </IonCol>
        ))}
      </IonRow>
    </IonGrid>
  );
}
