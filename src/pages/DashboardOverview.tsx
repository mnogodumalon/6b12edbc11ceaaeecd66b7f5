import { useMemo, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { IconAlertTriangle, IconArrowsMaximize, IconPlus, IconVolume, IconWind } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { BeschwerdenLaermUndGeruch } from '@/types/app';
import { lookupKey } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { appLabel, dateFnsLocale, tx } from '@/i18n';
import { countOf } from '@/config/plan';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type Filter = 'laerm' | 'geruch' | 'stark';

function staerkeOf(r: BeschwerdenLaermUndGeruch): number {
  return Number((lookupKey(r.fields.staerke) ?? '').replace('staerke_', '')) || 0;
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { umweltNewsletter, beschwerdenLaermUndGeruch } = data;
  const crud = useEntityCrud(data);
  const clock = useClock();
  const [filter, setFilter] = useState<Filter | null>(null);

  // Meldungen der letzten 30 Tage, neueste zuerst
  const recent = useMemo(() => {
    const from = format(subDays(clock, 30), "yyyy-MM-dd'T'HH:mm");
    return crud.enriched.beschwerdenLaermUndGeruch
      .filter(r => (r.fields.zeitpunkt ?? '') >= from)
      .sort((a, b) => (b.fields.zeitpunkt ?? '').localeCompare(a.fields.zeitpunkt ?? ''));
  }, [crud.enriched.beschwerdenLaermUndGeruch, clock]);

  const laerm = recent.filter(r => lookupKey(r.fields.art) === 'laerm');
  const geruch = recent.filter(r => lookupKey(r.fields.art) === 'geruch');
  const stark = recent.filter(r => staerkeOf(r) >= 4);

  const shown = useMemo(() => recent.filter(r => {
    if (filter === 'laerm') return lookupKey(r.fields.art) === 'laerm';
    if (filter === 'geruch') return lookupKey(r.fields.art) === 'geruch';
    if (filter === 'stark') return staerkeOf(r) >= 4;
    return true;
  }), [recent, filter]);

  const whenOf = (r: BeschwerdenLaermUndGeruch) => {
    const z = r.fields.zeitpunkt;
    if (!z) return '';
    try {
      return format(parseISO(z), 'dd.MM.yyyy HH:mm', { locale: dateFnsLocale() }) + ':' + (r.fields.zeitpunkt_sekunden ?? '00').padStart(2, '0');
    } catch { return z; }
  };

  const markers = useMemo<MapMarker[]>(() => shown.flatMap(r => {
    const geo = r.fields.ort;
    if (!geo) return [];
    const n = staerkeOf(r);
    const isNoise = lookupKey(r.fields.art) === 'laerm';
    const art = r.fields.art?.label ?? '';
    const z = r.fields.zeitpunkt;
    let when = '';
    if (z) {
      try { when = format(parseISO(z), 'dd.MM.yyyy HH:mm', { locale: dateFnsLocale() }) + ':' + (r.fields.zeitpunkt_sekunden ?? '00').padStart(2, '0'); } catch { when = z; }
    }
    return [{
      id: `beschwerde:${r.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: tx`${art} · Stärke ${n}`,
      subtitle: when,
      tone: n >= 4 ? 'destructive' : isNoise ? 'primary' : 'warning',
      icon: isNoise ? 'flag' : 'star',
    } as MapMarker];
  }), [shown]);

  const chartRows = useMemo<ChartRow<BeschwerdenLaermUndGeruch>[]>(
    () => recent.map(r => ({ id: `beschwerde:${r.record_id}`, data: r })),
    [recent],
  );

  const newsletter = useMemo(
    () => [...crud.enriched.umweltNewsletter].sort((a, b) => (b.fields.angemeldet_am ?? '').localeCompare(a.fields.angemeldet_am ?? '')),
    [crud.enriched.umweltNewsletter],
  );

  // Kontextzeile: nennt immer Dinge (Quellen), nie nur eine Zahl
  const sources = recent.slice(0, 6).map(r => (lookupKey(r.fields.art) === 'laerm' ? r.fields.laermquelle : r.fields.geruchsart) ?? '').filter(Boolean);
  const context = recent.length === 0
    ? tx`In den letzten 30 Tagen gab es keine Meldungen aus dem Industriegebiet.`
    : stark.length > 0
      ? tx`Zuletzt gemeldet: ${namen(sources, 3)} — ${countOf('beschwerden_laerm_und_geruch', stark.length, appLabel('beschwerden_laerm_und_geruch'))} mit Stärke 4 oder 5.`
      : tx`Zuletzt gemeldet: ${namen(sources, 3)} — keine Meldung mit Stärke 4 oder 5.`;

  const openRecord = (id: string) => {
    const r = crud.enriched.beschwerdenLaermUndGeruch.find(x => x.record_id === id);
    if (r) crud.beschwerdenLaermUndGeruch.openDetail(r);
  };

  const toggle = (f: Filter) => setFilter(cur => (cur === f ? null : f));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="#/ansicht/karte-grossbildschirm" target="_blank" rel="noreferrer">
              <IconArrowsMaximize size={16} className="shrink-0" />
              <span>{tx('Karte im Vollbild')}</span>
            </a>
          </Button>
          {crud.beschwerdenLaermUndGeruch.canWrite && (
            <Button onClick={() => crud.beschwerdenLaermUndGeruch.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              <span>{tx('Meldung erfassen')}</span>
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Lärm')}
              value={laerm.length}
              icon={<IconVolume size={18} className="text-muted-foreground" />}
              onClick={() => toggle('laerm')}
              active={filter === 'laerm'}
            />
            <StatStripItem
              title={tx('Geruch')}
              value={geruch.length}
              icon={<IconWind size={18} className="text-muted-foreground" />}
              onClick={() => toggle('geruch')}
              active={filter === 'geruch'}
            />
            <StatStripItem
              title={tx('Stärke 4–5')}
              value={stark.length}
              icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
              tone={stark.length > 0 ? 'destructive' : 'default'}
              onClick={() => toggle('stark')}
              active={filter === 'stark'}
            />
          </StatStrip>
        }
        primary={
          <MapWidget
            markers={markers}
            onMarkerClick={m => openRecord(m.id.split(':')[1])}
            legend={[
              { label: tx('Lärm'), tone: 'primary', icon: 'flag' },
              { label: tx('Geruch'), tone: 'warning', icon: 'star' },
              { label: tx('Stärke 4–5'), tone: 'destructive' },
            ]}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Neueste Beschwerden')}
              icon={<IconAlertTriangle size={14} className="shrink-0" />}
              items={recent.slice(0, 20).map(r => {
                const n = staerkeOf(r);
                const art = r.fields.art?.label ?? '';
                const source = (lookupKey(r.fields.art) === 'laerm' ? r.fields.laermquelle : r.fields.geruchsart) ?? '';
                return {
                  id: r.record_id,
                  title: source ? `${art} · ${source}` : art, // i18n-exempt
                  secondLine: (
                    <>
                      <span className={n >= 4 ? 'font-semibold text-destructive' : 'font-medium'}>{tx`Stärke ${n}`}</span>
                      <span className="text-muted-foreground"> · {whenOf(r)}</span>
                    </>
                  ),
                };
              })}
              onItemClick={openRecord}
              empty={{ text: tx('Keine Meldungen in den letzten 30 Tagen.') }}
            />
            <ChartWidget<BeschwerdenLaermUndGeruch>
              title={tx('Meldungen nach Stärke')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.staerke, label: tx('Stärke') }}
              tone={seg => (seg.key === 'staerke_4' || seg.key === 'staerke_5' ? 'destructive' : 'default')}
            />
            <WorkList
              title={tx('Neueste Newsletter-Anmeldungen')}
              items={newsletter.slice(0, 20).map(n => ({
                id: n.record_id,
                title: [n.fields.vorname, n.fields.nachname].filter(Boolean).join(' ') || (n.fields.email ?? ''), // i18n-exempt
                secondLine: (
                  <span className="text-muted-foreground">
                    {n.fields.email}
                    {n.fields.angemeldet_am ? ` · ${format(parseISO(n.fields.angemeldet_am), 'dd.MM.yyyy', { locale: dateFnsLocale() })}` : ''}
                  </span>
                ),
              }))}
              onItemClick={id => {
                const r = crud.enriched.umweltNewsletter.find(x => x.record_id === id);
                if (r) crud.umweltNewsletter.openDetail(r);
              }}
              empty={{ text: tx('Noch keine Anmeldungen zum Newsletter.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
