'use client';

import {
  CRM_CONTACT_KYC_DOCUMENT_ACCEPT,
  CRM_CONTACT_KYC_DOCUMENT_OPTIONS,
  CRM_MEANS_OF_IDENTIFICATION,
} from '@saas/constants';
import {
  downloadCrmContactDocument,
  useCrmContactDocuments,
  useUpdateCrmContact,
  useUploadCrmContactDocuments,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import type { CrmContactDocumentDto, CrmContactDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Label,
  SearchableSelect,
} from '@saas/ui';
import { Download, FileText, ShieldCheck, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { resolveContactImageUrl } from '../../lib/crm-utils';
import {
  AllocationDocumentRow,
  PropertyAllocationDocumentsFields,
} from '../properties/property-allocation-documents-fields';

const MEANS_OPTIONS = CRM_MEANS_OF_IDENTIFICATION.map((item) => ({
  value: item.value,
  label: item.label,
}));

const SUPPORTING_DOCUMENT_OPTIONS = CRM_CONTACT_KYC_DOCUMENT_OPTIONS.filter(
  (item) => item.value !== 'proof_of_id',
);

function isImageDocument(document: CrmContactDocumentDto) {
  return Boolean(document.mimeType?.startsWith('image/'));
}

function DocumentPreview({
  document,
  onDownload,
}: {
  document: CrmContactDocumentDto;
  onDownload: () => void;
}) {
  const previewUrl = isImageDocument(document)
    ? resolveContactImageUrl(document.url)
    : null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40">
      <div className="flex min-w-0 items-center gap-3">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={document.fileName}
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900">
            <FileText className="h-5 w-5 text-slate-400" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            {document.documentLabel}
          </p>
          <p className="truncate text-xs text-slate-500">{document.fileName}</p>
        </div>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onDownload}>
        <Download className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function CrmContactKycPanel({ contact }: { contact: CrmContactDto }) {
  const [meansOfIdentification, setMeansOfIdentification] = useState(
    contact.meansOfIdentification ?? '',
  );
  const [idNumber, setIdNumber] = useState(contact.idNumber ?? '');
  const [documentRows, setDocumentRows] = useState<AllocationDocumentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data: documents, isLoading } = useCrmContactDocuments(contact.id);
  const updateContact = useUpdateCrmContact();
  const uploadDocuments = useUploadCrmContactDocuments();

  const busy = updateContact.isPending || uploadDocuments.isPending;

  useEffect(() => {
    setMeansOfIdentification(contact.meansOfIdentification ?? '');
    setIdNumber(contact.idNumber ?? '');
  }, [contact.meansOfIdentification, contact.idNumber]);

  const proofOfIdDocuments = useMemo(
    () => documents?.filter((doc) => doc.documentType === 'proof_of_id') ?? [],
    [documents],
  );
  const supportingDocuments = useMemo(
    () => documents?.filter((doc) => doc.documentType !== 'proof_of_id') ?? [],
    [documents],
  );

  const kycComplete = useMemo(
    () =>
      Boolean(contact.meansOfIdentification) ||
      Boolean(contact.idNumber) ||
      Boolean(proofOfIdDocuments.length) ||
      Boolean(supportingDocuments.length),
    [contact, proofOfIdDocuments.length, supportingDocuments.length],
  );

  async function handleSaveKycFields() {
    setError(null);
    setSuccess(null);
    try {
      await updateContact.mutateAsync({
        id: contact.id,
        input: {
          meansOfIdentification: meansOfIdentification || undefined,
          idNumber: idNumber || undefined,
        },
      });
      setSuccess('KYC details saved.');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to save KYC details',
      );
    }
  }

  async function handleProofOfIdUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await uploadDocuments.mutateAsync({
        contactId: contact.id,
        files: [file],
        documentTypes: ['proof_of_id'],
      });
      setSuccess('Identification document uploaded.');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to upload identification document',
      );
    }
  }

  async function handleUploadSupportingDocuments() {
    const readyRows = documentRows.filter((row) => row.documentType && row.file);
    if (!readyRows.length) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await uploadDocuments.mutateAsync({
        contactId: contact.id,
        files: readyRows.map((row) => row.file!),
        documentTypes: readyRows.map((row) => row.documentType),
      });
      setDocumentRows([]);
      setSuccess('Supporting documents uploaded.');
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to upload supporting documents',
      );
    }
  }

  return (
    <Card>
      <CardHeader
        title="KYC & verification"
        description="Identity details and verification documents. This is separate from the contact profile photo."
        action={
          kycComplete ? (
            <Badge tone="green">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              On file
            </Badge>
          ) : (
            <Badge tone="gray">Optional</Badge>
          )
        }
      />
      <CardBody className="space-y-6">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {success ? <p className="text-sm text-emerald-600">{success}</p> : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Means of identification</Label>
            <SearchableSelect
              value={meansOfIdentification}
              onChange={setMeansOfIdentification}
              options={[{ value: '', label: 'Not specified' }, ...MEANS_OPTIONS]}
              disabled={busy}
            />
          </div>
          <div>
            <Label htmlFor="kyc-id-number">ID number</Label>
            <Input
              id="kyc-id-number"
              value={idNumber}
              onChange={(event) => setIdNumber(event.target.value)}
              disabled={busy}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={updateContact.isPending}
            onClick={handleSaveKycFields}
          >
            Save KYC details
          </Button>
        </div>

        <div className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-700">
          <div>
            <Label>Proof of identification</Label>
            <p className="mt-1 text-xs text-slate-500">
              Upload a scan or photo of the ID document (PDF, PNG, JPG, or JPEG).
              This is not the contact profile photo.
            </p>
          </div>

          {isLoading ? (
            <p className="text-sm text-slate-500">Loading documents…</p>
          ) : proofOfIdDocuments.length ? (
            <div className="space-y-2">
              {proofOfIdDocuments.map((document) => (
                <DocumentPreview
                  key={document.id}
                  document={document}
                  onDownload={() => downloadCrmContactDocument(document.id)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No identification document uploaded yet.
            </p>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Upload className="h-4 w-4" />
            {proofOfIdDocuments.length
              ? 'Upload another ID document'
              : 'Upload ID document'}
            <input
              type="file"
              className="hidden"
              disabled={busy}
              accept={CRM_CONTACT_KYC_DOCUMENT_ACCEPT}
              onChange={handleProofOfIdUpload}
            />
          </label>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Label>Additional supporting documents</Label>
              <p className="mt-1 text-xs text-slate-500">
                Optional extra verification files, including property allocation
                document types. PDF, PNG, JPG, or JPEG.
              </p>
            </div>
            {supportingDocuments.length ? (
              <Badge tone="green">{supportingDocuments.length} on file</Badge>
            ) : null}
          </div>

          {supportingDocuments.length ? (
            <div className="space-y-2">
              {supportingDocuments.map((document) => (
                <DocumentPreview
                  key={document.id}
                  document={document}
                  onDownload={() => downloadCrmContactDocument(document.id)}
                />
              ))}
            </div>
          ) : null}

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/30">
            <PropertyAllocationDocumentsFields
              rows={documentRows}
              onChange={setDocumentRows}
              disabled={busy}
              documentOptions={SUPPORTING_DOCUMENT_OPTIONS.map((item) => ({
                value: item.value,
                label: item.group ? `${item.group} — ${item.label}` : item.label,
              }))}
              hideHeader
              hideEmptyPlaceholder
              accept={CRM_CONTACT_KYC_DOCUMENT_ACCEPT}
            />

            <Button
              type="button"
              size="sm"
              loading={uploadDocuments.isPending}
              disabled={
                busy ||
                !documentRows.some((row) => row.documentType && row.file)
              }
              onClick={handleUploadSupportingDocuments}
            >
              Upload supporting documents
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
