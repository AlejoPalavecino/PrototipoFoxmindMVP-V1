import { useEffect, useRef, useState } from 'react';
import { shouldFollowChat } from './chat-follow';
import { lector } from './lectura/escuchar';
import { useResetOnChange } from './use-reset-on-change';

/** Aire entre el borde de arriba y el inicio del intercambio, como la maqueta. */
const AIRE = 16;

/** Lo que la animación de entrada corre al mensaje: se descuenta, porque termina en su lugar. */
const corrimiento = (el: Element) => typeof DOMMatrixReadOnly === 'undefined' ? 0 : new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;

/** Hasta dónde tiene que bajar la vista. Un chat sin mensajes se ve desde la bienvenida; en el inicio del intercambio nunca pasa del último mensaje propio. */
function destino(node: HTMLDivElement, desdeInicio: boolean) {
  if (node.querySelector('.fmr-chat-bienvenida')) return 0;
  const propio = desdeInicio ? Array.from(node.querySelectorAll('.fmr-chat-yo')).at(-1) : undefined;
  if (!propio) return node.scrollHeight;
  const arriba = node.scrollTop + propio.getBoundingClientRect().top - corrimiento(propio) - node.getBoundingClientRect().top - AIRE;
  return Math.max(0, Math.min(node.scrollHeight - node.clientHeight, arriba));
}

/** Mientras «Escuchar» lee, la vista acompaña a la voz: que aparezca el reproductor no la lleva al final. */
const leyendo = () => lector.leer().quien !== null;

/** Con la vista en el inicio del intercambio sólo se baja: seguir leyendo más abajo no devuelve arriba. */
function seguir(node: HTMLDivElement, desdeInicio: boolean) {
  const hasta = destino(node, desdeInicio);
  if (!desdeInicio || hasta > node.scrollTop) node.scrollTop = hasta;
}

/**
 * Dónde queda la vista del chat. Al abrir una conversación, en el final. Al enviar (`enviando`), en el inicio del
 * intercambio: baja hasta que el último mensaje propio llega arriba y ahí se queda, así la respuesta se lee sin que la
 * pantalla se mueva. Quien subió a leer la historia conserva su lugar y ve «Ver mensajes nuevos».
 */
export function useChatFollow(conversationId: string | undefined, contentStamp: string, enviando = false) {
  const ref = useRef<HTMLDivElement>(null), following = useRef(true), desdeInicio = useRef(false);
  const envio = useRef(enviando); envio.current = enviando;
  const [unread, setUnread] = useState(false);
  useResetOnChange([conversationId, enviando], () => setUnread(false));
  const jump = () => { if (ref.current) ref.current.scrollTop = destino(ref.current, desdeInicio.current); following.current = true; setUnread(false); };
  /** Lleva la vista al inicio de algo que ya está en el hilo y la deja ahí, aunque eso crezca. */
  const mostrar = (el: Element) => {
    const node = ref.current;
    if (!node) return;
    following.current = false;
    node.scrollTop += el.getBoundingClientRect().top - node.getBoundingClientRect().top - AIRE;
  };
  useEffect(() => { desdeInicio.current = envio.current; following.current = true; }, [conversationId]);
  useEffect(() => {
    if (enviando) { desdeInicio.current = true; following.current = true; }
  }, [enviando]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (following.current && !leyendo()) seguir(node, desdeInicio.current);
    else setUnread(true);
  }, [conversationId, contentStamp, enviando]);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => { if (following.current && !leyendo()) seguir(node, desdeInicio.current); });
    observer.observe(node);
    for (const child of Array.from(node.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [conversationId, contentStamp]);
  return { ref, unread, jump, mostrar, onScroll: () => {
    const node = ref.current;
    if (!node) return;
    following.current = desdeInicio.current ? node.scrollTop >= destino(node, desdeInicio.current) - 80 : shouldFollowChat(node);
    if (following.current) setUnread(false);
  } };
}
