// Entrada de los componentes del rediseño. No se reexporta desde apps/shared-ui/index.ts:
// sólo las pantallas migradas, dentro de un elemento con la clase .fmr, importan de acá.
export { rediseñoFoxy, rediseñoEscenas, rediseñoScope, type RediseñoAsset, type RediseñoFoxyKey } from './assets';
export { moverIndice, buscarPorLetra } from './teclado';
export { Aviso, ProveedorAvisos, useAvisos, useAvisosSiHay, useConfirmacion, ConfirmacionComoAviso, conAviso, sinAviso, MAX_AVISOS, type AvisoDatos } from './Avisos';
export { Nota, type TonoNota } from './Nota';
export { HojaTipo, FilaArchivo, VistaArchivo, extensionDe, seVeEnPantalla } from './archivo';
export { Avatar, colorPersona, iniciales } from './avatar';
export { Segmentado, type OpcionSegmentada } from './segmentado';
export { CampoPlazo, OcurrenciaPlazo } from './campo-plazo';
export { FoxyTrabajando, MS_DEMORA, type PropsFoxyTrabajando } from './foxy-trabajando';
export { Marca, Pestanas, PanelPestana, EstadoVacio, EstadoCarga, EstadoError, EstadoVista, type Pestana, type EstadoVistaClave } from './controles';
export { Panel, Dialogo, Menu, Desplegable, teclaDesplegable, gruposMenu, type MenuItem, type Opcion, type EstadoDesplegable } from './capas';
export { ConsignaLegible } from './consigna';
export { useConfirmar, type PedidoConfirmacion } from './confirmar';
export { Boton, claseBoton, Campo, Interruptor, TarjetasOpcion, TildeOpcion, type TarjetaOpcion } from './formulario';
export { ZonaSubida, filtrarArchivos, type ReglasSubida, type ArchivoRechazado } from './Subida';
export { BotonBuscar, PaletaBusqueda, agruparResultados, resaltar, type DestinoBusqueda, type OpcionBusqueda, type GrupoBusqueda } from './busqueda';
export { Armazon, MenuPrincipal, leerPlegado, guardarPlegado, type ItemMenu, type AulaMenu, type PropsMenu } from './menu';
export {
  SaldoIA, PanelSaldo, DetalleSaldoIA, fechaRenovacion, porcentajeUsado, nivelSaldo, fraseSaldo, usoPorHerramienta, tomarAviso,
  type EstadoSaldo, type SaldoSnapshot, type UsoHerramienta,
} from './saldo';
export {
  ChatCascara, ContextoChat, BarraChat, MensajePropio, MensajeFoxy, EsperaChat, AnuncioRespuesta, RedactorChat, SaldoChat,
  decidirEnvio, enviaConTecla, marcaFoxy,
} from './chat';
export {
  VentanaHerramienta, faltaEnEtapa, alternarOpcion, ajustarNumero, camposVisibles,
  type CampoHerramienta, type EtapaHerramienta, type ValoresHerramienta, type ValorCampo, type OpcionCampo, type SaldoVentana,
} from './chat-herramienta';
export {
  TarjetaResultado, FuentesChat, AccionesMensaje, PanelHistorial, filtrarHistorial, nombreFuente, sinFiltros,
  type FuenteChat, type ConversacionHistorial, type CreacionHistorial, type FiltrosHistorial,
} from './chat-resultado';
export { AccionesRespuesta, siHaySaldo } from './chat-respuesta';
export { CuerpoApunte } from './cuerpo-apunte';
export { VistaPreviaPdf } from './vista-previa-pdf';
export { RielAsistente, TEXTOS_RIEL_AULA, type PasoAsistente, type TextosRiel } from './riel-asistente';
export { PaginaSuelta, PaginaSesion } from './pagina-suelta';
export { FuentePrograma } from './fuente-programa';
export { GraficoNotas, TiraEntregas, type PuntoNota } from './grafico-notas';
export { plural, palabra, diaRenovacion, tiempoEspera, rotuloUnidad, tituloDia } from './texto';
export { ListaTemas, gruposTemas, type TemaLista } from './lista-temas';
export { PanelAccesibilidad, BotonAccesibilidad, resumenAccesibilidad } from './accesibilidad';
export { FichaIcono, type TonoIcono } from './ficha-icono';
export { Escuchar, BarraEscuchar, ConEscuchar, ProveedorLectura, lector } from '../lectura/escuchar';
