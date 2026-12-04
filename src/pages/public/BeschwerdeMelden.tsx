import { useEffect, useMemo, useState } from 'react';
import { IconMapPin } from '@tabler/icons-react';
import { PublicShell, PublicCard } from '@/components/PublicShell';
import {
  loadPublicPagesConfig, PageUnavailableError,
  type PublicPagesConfig, type PublicPageConfig,
} from '@/lib/publicClient';
import { createPublicPort } from '@/lib/journey/publicPort';
import {
  useStepForm, useJourneySubmit, useLiveList, submissionsOf, fieldLookup, fieldText,
  type PlanStep, type JourneyRecord,
} from '@/lib/journey';
import { IntentWizardShell, type WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { LoadProblem } from '@/components/blocks/LoadProblem';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';

const SLUG = 'beschwerde-melden';
const ENTITY = 'beschwerden_laerm_und_geruch';

export default function BeschwerdeMelden() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    loadPublicPagesConfig(SLUG)
      .then(c => { setCfg(c); setPage(c?.pages[SLUG] ?? null); })
      .catch(e => { if (e instanceof PageUnavailableError) setUnavailable(true); })
      .finally(() => setLoading(false));
  }, []);

  if (loading || unavailable || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading} />;
  }
  return <Inner cfg={cfg} page={page} />;
}

function Inner({ cfg, page }: { cfg: PublicPagesConfig; page: PublicPageConfig }) {
  const port = useMemo(() => createPublicPort(cfg, page), [cfg, page]);
  const [step, setStep] = useState(1);
  const [secondsError, setSecondsError] = useState<string | null>(null);

  const [artKey, setArtKey] = useState<string | null>(null);
  const beschwerde = useStepForm('beschwerden_laerm_und_geruch', {
    fields: ['art', 'zeitpunkt', 'zeitpunkt_sekunden', 'staerke', 'laermquelle', 'geruchsart', 'ort', 'beschreibung', 'vorname', 'nachname', 'email', 'newsletter_wunsch'],
    autoComplete: true,
    required: { laermquelle: artKey === 'laerm', geruchsart: artKey === 'geruch' },
    steps: {
      art: 1, zeitpunkt: 1, zeitpunkt_sekunden: 1, staerke: 1, laermquelle: 1, geruchsart: 1,
      ort: 2, beschreibung: 2,
      vorname: 3, nachname: 3, email: 3, newsletter_wunsch: 3,
    },
  });
  const newsletter = useStepForm('umwelt_newsletter', {
    fields: ['email', 'einwilligung'],
    autoComplete: true,
    steps: { email: 3, einwilligung: 3 },
  });

  const art = (beschwerde.get('art') as string | null) ?? null;
  const wunsch = beschwerde.get('newsletter_wunsch') === true;
  const mail = (beschwerde.get('email') as string | undefined) ?? '';
  useEffect(() => { setArtKey(art); }, [art]);
  useEffect(() => { if (wunsch && mail) newsletter.prefill('email', mail); }, [wunsch, mail]); // eslint-disable-line react-hooks/exhaustive-deps

  const plan: PlanStep[] = [
    { key: 'beschwerde', entity: 'beschwerden_laerm_und_geruch' as const, form: beschwerde, primary: true },
    ...(wunsch ? [{ key: 'newsletter', entity: 'umwelt_newsletter' as const, form: newsletter }] : []),
  ];
  const submit = useJourneySubmit(port, plan, { draftKey: SLUG });

  const live = useLiveList(port, 'beschwerden_laerm_und_geruch');
  const rows = useMemo(() => submissionsOf(live.records, { names: ['vorname', 'nachname'] }), [live.records]);
  const markers: MapMarker[] = useMemo(() => rows.flatMap(s => {
    const r: JourneyRecord = s.records[0];
    const geo = r.fields.ort as { lat?: number; long?: number; info?: string } | null | undefined;
    if (!geo || typeof geo.lat !== 'number' || typeof geo.long !== 'number') return [];
    const st = fieldLookup(r, 'staerke');
    const n = Number((st?.key ?? '').replace('staerke_', '')) || 0;
    const sek = fieldText(r, 'zeitpunkt_sekunden');
    const zeit = fieldText(r, 'zeitpunkt');
    const time = sek && /\d{2}:\d{2}$/.test(zeit) ? `${zeit}:${sek}` : zeit;
    return [{
      id: r.id,
      lat: geo.lat,
      long: geo.long,
      title: `${fieldLookup(r, 'art')?.label ?? ''} · ${st?.label ?? ''}`,
      subtitle: time,
      tone: n >= 4 ? 'destructive' : n === 3 ? 'warning' : 'success',
    } satisfies MapMarker];
  }), [rows]);

  const steps: WizardStep[] = [
    { label: tx('Was'), heading: tx('Was hast du wahrgenommen?'), description: tx('Art, Zeitpunkt und Stärke der Belästigung.') },
    { label: tx('Wo'), heading: tx('Wo war es?'), description: tx('Markiere den Ort auf der Karte und beschreibe kurz, was du bemerkt hast.') },
    { label: tx('Wer'), heading: tx('Wer meldet?'), description: tx('Alle Angaben hier sind freiwillig.') },
    { label: tx('Prüfen'), heading: tx('Alles richtig?') },
  ];

  const checkStep1 = (): boolean | string => {
    const ok = beschwerde.validate(['art', 'zeitpunkt', 'zeitpunkt_sekunden', 'staerke', 'laermquelle', 'geruchsart']);
    const sek = String(beschwerde.get('zeitpunkt_sekunden') ?? '');
    if (sek && !/^[0-5]\d$/.test(sek)) {
      const msg = tx('Bitte gib die Sekunden zweistellig von 00 bis 59 ein, zum Beispiel 07.');
      setSecondsError(msg);
      return msg;
    }
    setSecondsError(null);
    return ok;
  };
  const checkStep3 = (): boolean => {
    const a = beschwerde.validate(['vorname', 'nachname', 'email', 'newsletter_wunsch']);
    const b = wunsch ? newsletter.validate(['email', 'einwilligung']) : true;
    return a && b;
  };

  if (submit.result) {
    return (
      <PublicShell title={tx('Beschwerde melden')}>
        <div data-journey-success="">
          <SuccessCard
            heading={tx('Danke für deine Meldung')}
            hint={tx('Wir prüfen deine Meldung. Sie erscheint ohne deinen Namen auf der Karte.')}
            actions={
              <Button
                type="button"
                data-journey-again=""
                variant="outline"
                className="min-h-11"
                onClick={() => { submit.reset(); beschwerde.reset(); newsletter.reset(); setStep(1); }}
              >
                {tx('Weitere Meldung abgeben')}
              </Button>
            }
          />
        </div>
      </PublicShell>
    );
  }

  const mapCard = (
    <PublicCard>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-foreground">
        <IconMapPin size={20} className="shrink-0" aria-hidden="true" />
        {tx('Meldungen der letzten 30 Tage')}
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">
        {markers.length === 1 ? tx('1 Meldung ohne Namen') : tx`${markers.length} Meldungen ohne Namen`}
      </p>
      {!live.loaded && live.error ? (
        <LoadProblem onRetry={live.reload} />
      ) : (
        <div className="h-80 overflow-hidden rounded-lg border border-border">
          <MapWidget markers={markers} />
        </div>
      )}
    </PublicCard>
  );

  return (
    <PublicShell
      title={tx('Lärm oder Geruch melden')}
      description={tx('In drei Schritten: Was, wo und wer. Name und E-Mail sind freiwillig.')}
      below={mapCard}
    >
      <IntentWizardShell
        steps={steps}
        currentStep={step}
        onStepChange={setStep}
        back={false}
        forms={[beschwerde, newsletter]}
        draftKey={SLUG}
      >
        {step === 1 && (
          <div className="space-y-5">
            <Field form={beschwerde} name="art">
              <ChoiceGroup
                {...beschwerde.choice('art')}
                onChange={k => {
                  beschwerde.set('art', k as never);
                  beschwerde.set('laermquelle', '');
                  beschwerde.set('geruchsart', '');
                }}
              />
            </Field>
            <Bound form={beschwerde} name="zeitpunkt" />
            <Field
              form={beschwerde}
              name="zeitpunkt_sekunden"
              hint={tx('Zweistellig von 00 bis 59')}
            >
              <Input {...beschwerde.field('zeitpunkt_sekunden')} maxLength={2} inputMode="numeric" className="min-h-11 w-28" />
            </Field>
            {secondsError && <p role="alert" className="text-sm text-destructive">{secondsError}</p>}
            <Field form={beschwerde} name="staerke" hint={tx('1 = sehr schwach, 5 = unerträglich')}>
              <ChoiceGroup {...beschwerde.choice('staerke')} className="flex-nowrap" />
            </Field>
            {art === 'laerm' && <Bound form={beschwerde} name="laermquelle" />}
            {art === 'geruch' && <Bound form={beschwerde} name="geruchsart" />}
            <StepNav hideBack onNext={checkStep1} nextStepLabel={tx('Wo')} />
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <Bound form={beschwerde} name="ort" />
            <Bound form={beschwerde} name="beschreibung" />
            <StepNav
              onBack={() => setStep(1)}
              onNext={() => beschwerde.validate(['ort', 'beschreibung'])}
              nextStepLabel={tx('Wer')}
            />
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <Bound form={beschwerde} name="vorname" />
            <Bound form={beschwerde} name="nachname" />
            <Bound form={beschwerde} name="email" />
            <Bound form={beschwerde} name="newsletter_wunsch" />
            {wunsch && (
              <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
                <Bound form={newsletter} name="email" />
                <Bound form={newsletter} name="einwilligung" />
              </div>
            )}
            <StepNav
              onBack={() => setStep(2)}
              onNext={checkStep3}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        )}
        {step === 4 && (
          <SummaryStep
            forms={wunsch ? [beschwerde, newsletter] : [beschwerde]}
            submit={submit}
            whatHappensNext={tx('Deine Meldung erscheint ohne Namen auf der Karte.')}
          />
        )}
      </IntentWizardShell>
    </PublicShell>
  );
}
