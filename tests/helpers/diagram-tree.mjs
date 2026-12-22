import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

/** Expande los componentes sin estado del lector de esquemas, como lo haría React, para leer y tocar sus controles. */
const stateless = new Set(['DiagramCanvas', 'Mapa', 'Arbol', 'Rama', 'Proceso', 'Tiempo', 'Cuadro', 'Causas', 'Nodo', 'Hueco', 'Practice', 'Recorrido',
 'DiagramDetail', 'Etiquetas', 'Relaciones', 'Boton', 'Segmentado']);
export function expand(node) {
 if (Array.isArray(node)) return node.flatMap(expand);
 if (!React.isValidElement(node)) return [];
 if (stateless.has(node.type?.name)) return expand(node.type(node.props));
 return [node, ...expand(node.props.children)];
}
export const find = (tree, predicate) => expand(tree).filter(predicate);
export const text = node => renderToStaticMarkup(node);
export const button = (tree, label) => find(tree, n => n.type === 'button' && text(n).replace(/<[^>]*>/gu, '').includes(label))[0];
export const withData = (tree, name, value) => find(tree, n => n.type === 'button' && n.props[`data-${name}`] === value)[0];
