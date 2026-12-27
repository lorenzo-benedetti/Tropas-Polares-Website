import Link from 'next/link';
import { Calendar, MapPin, Repeat, Users } from 'lucide-react';
import { Badge } from '@/components/ui';
import { displayTimeZone, formatDate } from '@/lib/utils';

interface EventCardProps {
  event: {
    id: string;
    title: string;
    slug: string;
    description: string;
    date: Date;
    time: string;
    location: string;
    coverImage: string | null;
    maxParticipants: number | null;
    googleFormUrl?: string | null;
    _count: { registrations: number };
  };
  isPast?: boolean;
  /** Evento recorrente: "Toda quinta" */
  recurrenceLabel?: string | null;
  /** Outras datas da mesma série que não aparecem na lista */
  moreDates?: number;
}

export function EventCard({ event, isPast = false, recurrenceLabel, moreDates = 0 }: EventCardProps) {
  const spotsLeft = event.maxParticipants
    ? event.maxParticipants - event._count.registrations
    : null;

  const eventDate = new Date(event.date);
  const timeZone = displayTimeZone(eventDate);
  const day = eventDate.toLocaleDateString('pt-BR', { day: '2-digit', timeZone });
  const month = eventDate.toLocaleDateString('pt-BR', { month: 'short', timeZone }).replace('.', '');

  return (
    <Link href={`/eventos/${event.slug}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-navy-800 bg-navy-900 transition-all duration-300 group-hover:border-cyan-500/30 group-hover:shadow-polar group-hover:-translate-y-1">
        {/* Cover image or gradient */}
        <div className="relative h-44 overflow-hidden">
          {event.coverImage ? (
            <div
              className="h-full w-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
              style={{ backgroundImage: `url(${event.coverImage})` }}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-cyan-500/20 via-navy-800 to-blue-600/20" />
          )}

          {/* Date badge overlay */}
          <div className="absolute top-3 left-3 flex flex-col items-center rounded-lg bg-navy-950/90 px-3 py-2 backdrop-blur-sm">
            <span className="text-lg font-bold text-white">{day}</span>
            <span className="text-xs uppercase text-cyan-400">{month}</span>
          </div>

          {/* Status badges */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
            {isPast ? (
              <Badge variant="default">Encerrado</Badge>
            ) : spotsLeft !== null && spotsLeft <= 5 && spotsLeft > 0 ? (
              <Badge variant="warning">Últimas vagas</Badge>
            ) : spotsLeft === 0 ? (
              <Badge variant="error">Lotado</Badge>
            ) : event.googleFormUrl ? (
              <Badge variant="info">Inscrição Google</Badge>
            ) : null}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-2">
            {event.title}
          </h3>

          <div className="mt-3 space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-polar-400">
              <Calendar size={14} className="text-cyan-500" />
              <span>{isPast || !recurrenceLabel ? '' : 'Próxima: '}{formatDate(event.date)} às {event.time}</span>
            </div>
            {recurrenceLabel && (
              <div className="flex items-center gap-2 text-sm text-cyan-300">
                <Repeat size={14} className="text-cyan-500" />
                <span>
                  {recurrenceLabel}
                  {!isPast && moreDates > 0 && <span className="text-polar-500"> · +{moreDates} data{moreDates > 1 ? 's' : ''}</span>}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-polar-400">
              <MapPin size={14} className="text-cyan-500" />
              <span className="line-clamp-1">{event.location}</span>
            </div>
            {event.maxParticipants && (
              <div className="flex items-center gap-2 text-sm text-polar-400">
                <Users size={14} className="text-cyan-500" />
                <span>
                  {event._count.registrations}/{event.maxParticipants} inscritos
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
