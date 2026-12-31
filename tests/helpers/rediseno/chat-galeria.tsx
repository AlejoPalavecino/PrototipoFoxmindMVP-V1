// Página de prueba del desplazamiento del chat común. tests/helpers/rediseno/harness.mjs la copia como /chat.
// Sin red ni IA: «crecer» suma párrafos a la respuesta, como el texto que llega de a poco.
import { useState } from 'react';
import { AnuncioRespuesta, ChatCascara, EsperaChat, MensajeFoxy, MensajePropio } from '../../../apps/shared-ui/rediseno/index.ts';
import { useChatFollow } from '../../../apps/shared-ui/use-chat-follow.ts';

const parrafo = 'Una ecuación es una igualdad que se cumple sólo para algunos valores de la incógnita. Resolverla es encontrar esos valores, y para eso se hace lo mismo de los dos lados.';

export default function ChatGaleria() {
  const [turnos, setTurnos] = useState([3, 3]);
  const [enviando, setEnviando] = useState(false);
  const [vuelta, setVuelta] = useState(0); // al llegar la respuesta entera, el turno se vuelve a montar
  const chat = useChatFollow('c1', JSON.stringify(turnos), enviando);
  const crecer = () => setTurnos(antes => [...antes.slice(0, -1), antes.at(-1)! + 1]);
  return <div className="fmr"><div style={{ height: '100vh' }}>
    <ChatCascara titulo="Chat de prueba" desplazamiento={{ ref: chat.ref, onScroll: chat.onScroll }} barra={<>
      <button type="button" onClick={() => { setTurnos(antes => [...antes, 0]); setEnviando(true); }}>Enviar</button>
      <button type="button" onClick={crecer}>Crecer</button>
      <button type="button" onClick={() => { setTurnos(antes => [...antes.slice(0, -1), 14]); setVuelta(antes => antes + 1); }}>Responder</button>
      <button type="button" onClick={() => setEnviando(false)}>Terminar</button>
    </>} redactor={<div className="fmr-chat-redactor">Redactor</div>}>
      <AnuncioRespuesta conversacion="c1" trabajando={enviando} escribiendo={enviando && turnos.at(-1)! > 0} lista={turnos.at(-1)! > 0} />
      {turnos.map((largo, i) => <div key={i === turnos.length - 1 ? `${i}:${vuelta}` : i} style={{ display: 'contents' }}>
        <MensajePropio texto={`Pregunta ${i + 1}`} />
        {largo ? <MensajeFoxy>{Array.from({ length: largo }, (_, n) => <p key={n}>{parrafo}</p>)}</MensajeFoxy> : <EsperaChat titulo="Conectando las ideas" />}
      </div>)}
      {chat.unread && <button type="button" onClick={chat.jump}>Ver mensajes nuevos</button>}
    </ChatCascara>
  </div></div>;
}
