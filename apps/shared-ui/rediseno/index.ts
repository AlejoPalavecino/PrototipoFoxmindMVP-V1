// Entrada de los componentes del rediseño. No se reexporta desde apps/shared-ui/index.ts:
// sólo las pantallas migradas, dentro de un elemento con la clase .fmr, importan de acá.
export { rediseñoFoxy, rediseñoEscenas, rediseñoScope, type RediseñoAsset, type RediseñoFoxyKey } from './assets';
export { moverIndice, buscarPorLetra } from './teclado';
export { Aviso, ProveedorAvisos, useAvisos, conAviso, sinAviso, MAX_AVISOS, type AvisoDatos } from './Avisos';
export { Marca, Pestanas, PanelPestana, EstadoVacio, EstadoCarga, EstadoError, type Pestana } from './controles';
export { Panel, Dialogo, Menu, Desplegable, teclaDesplegable, type MenuItem, type Opcion, type EstadoDesplegable } from './capas';
export { Boton, claseBoton, Campo, TarjetasOpcion, type TarjetaOpcion } from './formulario';
export { ZonaSubida, filtrarArchivos, type ReglasSubida, type ArchivoRechazado } from './Subida';
export { BotonBuscar, PaletaBusqueda, agruparResultados, resaltar, type DestinoBusqueda, type OpcionBusqueda, type GrupoBusqueda } from './busqueda';
export { Armazon, MenuPrincipal, leerPlegado, guardarPlegado, type ItemMenu, type AulaMenu, type PropsMenu } from './menu';
export { SaldoIA, DetalleSaldoIA, fechaRenovacion, porcentajeUsado, nivelSaldo, fraseSaldo, usoPorHerramienta, tomarAviso, type EstadoSaldo, type SaldoSnapshot, type UsoHerramienta } from './saldo';
