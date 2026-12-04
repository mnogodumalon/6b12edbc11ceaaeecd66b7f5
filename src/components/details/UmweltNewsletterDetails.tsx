import type { UmweltNewsletter } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';

export interface UmweltNewsletterDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: UmweltNewsletter;
}

export function UmweltNewsletterDetails({
  record,
}: UmweltNewsletterDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('umwelt_newsletter', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('umwelt_newsletter', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('umwelt_newsletter', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('umwelt_newsletter', 'einwilligung')} value={record.fields.einwilligung} format="bool" />
        <RecordField label={fieldLabel('umwelt_newsletter', 'angemeldet_am')} value={record.fields.angemeldet_am} format="datetime" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.UMWELT_NEWSLETTER} recordId={record.record_id} readOnly={!perms.canWrite('umwelt_newsletter')} />
    </>
  );
}
