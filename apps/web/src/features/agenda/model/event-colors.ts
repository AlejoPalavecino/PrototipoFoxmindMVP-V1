import { EVENT_COLORS, type EventColor } from '../../../../../../src/core/domain/agenda/index.ts';

export type EventColorChoice = EventColor | 'AUTO';
export interface EventColorOption {
  value: EventColorChoice; label: string;
}
const labels: Record<EventColor, string> = {
  BLUE: 'Azul', GREEN: 'Verde', YELLOW: 'Dorado', ORANGE: 'Naranja', RED: 'Rojo', PINK: 'Rosa', PURPLE: 'Violeta', GRAPHITE: 'Pizarra',
};
export const eventColorOptions: readonly EventColorOption[] = [
  { value: 'AUTO', label: 'Automático' },
  ...EVENT_COLORS.map(value => ({ value, label: labels[value] })),
];
export function eventColorLabel(color: EventColor | undefined): string {
  return color === undefined ? 'Automático' : labels[color];
}
