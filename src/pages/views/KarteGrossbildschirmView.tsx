/**
 * src/pages/views/KarteGrossbildschirmView.tsx — the view „Karte im Amt“ (bare route, beamer / kiosk).
 * Live: 30 s poll via useLiveRecords; filter stays vSQL; no names of reporters are ever shown.
 */
import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useLiveRecords } from '@/hooks/useLiveRecords';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { countOf } from '@/config/plan';
import { appLabel, dateFnsLocale, tx } from '@/i18n';
import { lookupKey } from '@/lib/formatters';

export default function KarteGrossbildschirmView() {
  const live = useLiveRecords('beschwerden_laerm_und_geruch', { intervalMs: 30000, query: { filter: "r.v_zeitpunkt >= now() - days(30)" } });

  const markers = useMemo<MapMarker[]>(() => live.records.flatMap(r => {
    const geo = r.fields.ort;
    if (!geo) return [];
    const n = Number((lookupKey(r.fields.staerke) ?? '').replace('staerke_', '')) || 0;
    const isNoise = lookupKey(r.fields.art) === 'laerm';
    let when = '';
    if (r.fields.zeitpunkt) {
      try { when = format(parseISO(r.fields.zeitpunkt), 'dd.MM.yyyy HH:mm', { locale: dateFnsLocale() }) + ':' + (r.fields.zeitpunkt_sekunden ?? '00').padStart(2, '0'); } catch { when = r.fields.zeitpunkt; }
    }
    const art = r.fields.art?.label ?? '';
    return [{
      id: `beschwerde:${r.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: tx`${art} · Stärke ${n}`,
      subtitle: when,
      tone: n >= 4 ? 'destructive' : isNoise ? 'primary' : 'warning',
      icon: isNoise ? 'flag' : 'star',
    } as MapMarker];
  }), [live.records]);

  const big = { fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' } as const;
  const counter = { fontSize: 'clamp(1.25rem, 2.2vh, 2.25rem)' } as const;

  return (
    <main className="flex min-h-dvh flex-col gap-4 bg-background p-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 4.5vh, 4.5rem)' }}>{tx('Karte im Amt')}</h1>
        <div className="flex flex-wrap items-center gap-6">
          {!live.stale && (
            <span className="inline-flex items-center gap-2 font-medium text-emerald-700" style={counter}>
              <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" aria-hidden="true" />
              {tx('Live')}
            </span>
          )}
          <span className="font-medium" style={counter}>{countOf('beschwerden_laerm_und_geruch', live.records.length, appLabel('beschwerden_laerm_und_geruch'))}</span>
        </div>
      </header>
      {live.error && live.records.length === 0 ? (
        <p role="alert" data-live-error className="text-destructive" style={big}>
          {live.unauthorized ? tx('Bitte melde dich an, um diese Ansicht zu sehen.') : tx('Die Daten konnten nicht geladen werden.')}
        </p>
      ) : live.records.length === 0 && !live.loading ? (
        <p className="text-muted-foreground" style={big}>{tx('Keine Meldungen in den letzten 30 Tagen')}</p>
      ) : null}
      <div className="min-h-[60vh] flex-1">
        <MapWidget
          markers={markers}
          legend={[
            { label: tx('Lärm'), tone: 'primary', icon: 'flag' },
            { label: tx('Geruch'), tone: 'warning', icon: 'star' },
            { label: tx('Stärke 4–5'), tone: 'destructive' },
          ]}
        />
      </div>
    </main>
  );
}
