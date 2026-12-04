import type { BeschwerdenLaermUndGeruch } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { usePermissions } from '@/lib/permissions';

export interface BeschwerdenLaermUndGeruchDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: BeschwerdenLaermUndGeruch;
}

export function BeschwerdenLaermUndGeruchDetails({
  record,
}: BeschwerdenLaermUndGeruchDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'art')} value={record.fields.art} format="pill" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'zeitpunkt')} value={record.fields.zeitpunkt} format="datetime" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'zeitpunkt_sekunden')} value={record.fields.zeitpunkt_sekunden} format="text" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'staerke')} value={record.fields.staerke} format="pill" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'laermquelle')} value={record.fields.laermquelle} format="text" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'geruchsart')} value={record.fields.geruchsart} format="text" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'ort')}>
          {record.fields.ort ? (
            <div className="space-y-1">
              <div>{record.fields.ort.info ?? `${record.fields.ort.lat}, ${record.fields.ort.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.ort.lat} long={record.fields.ort.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('beschwerden_laerm_und_geruch', 'newsletter_wunsch')} value={record.fields.newsletter_wunsch} format="bool" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BESCHWERDEN_LAERM_UND_GERUCH} recordId={record.record_id} readOnly={!perms.canWrite('beschwerden_laerm_und_geruch')} />
    </>
  );
}
