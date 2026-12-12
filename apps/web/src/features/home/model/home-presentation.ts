import type { AgendaItem } from '../../../../../../src/core/domain/home/home.ts';

export function homeGreetingDate(generatedAt: string, timeZone: string): string {
  const value=new Intl.DateTimeFormat('es-AR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(generatedAt));
  return (value.charAt(0).toUpperCase()+value.slice(1)).replace(',','');
}

export function homeCalendarWeek(generatedAt: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(generatedAt));
  const value = (type: string) => Number(parts.find(part => part.type === type)!.value);
  const today = new Date(Date.UTC(value('year'), value('month') - 1, value('day')));
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - (today.getUTCDay() + 6) % 7);
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    return { date: date.toISOString().slice(0, 10), day: date.getUTCDate(), today: date.getTime() === today.getTime() };
  });
}

export function homeAgendaTime(item: AgendaItem, timeZone: string): string {
  if (item.allDay) return 'Todo el día';
  return new Intl.DateTimeFormat('es-AR', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(item.startAt!));
}

export function homeEventDuration(startAt: string, endAt: string): string {
 const minutes=Math.round((Date.parse(endAt)-Date.parse(startAt))/60000);
 if(!Number.isFinite(minutes)||minutes<=0)return '';
 const hours=Math.floor(minutes/60),rest=minutes%60;
 return hours?`${hours} h${rest?' '+rest+' min':''}`:`${rest} min`;
}
