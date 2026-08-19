'use client';

import {
  useAiKnowledgeDocuments,
  useDeleteAiKnowledgeDocument,
  useUploadAiKnowledgeDocument,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Label,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { PageHeader } from '@saas/navigation';
import { Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

export default function AiKnowledgePage() {
  const { data: documents, isLoading } = useAiKnowledgeDocuments();
  const upload = useUploadAiKnowledgeDocument();
  const remove = useDeleteAiKnowledgeDocument();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    try {
      await upload.mutateAsync({
        file,
        title: title || undefined,
        category: category || undefined,
      });
      setTitle('');
      setCategory('');
      notifyTransactionSuccess('Knowledge document uploaded');
    } catch (error) {
      notifyTransactionError(
        'Could not upload document',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge base"
        description="Upload HR, finance, and approval policies. The assistant answers from these documents only and will not invent policy."
      />

      <Card>
        <CardHeader title="Upload document" />
        <CardBody className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Employee handbook"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="HR policy"
              />
            </div>
          </div>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept=".txt,.md,.csv,.json,.pdf,.doc,.docx"
            onChange={(event) => void handleUpload(event.target.files?.[0])}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            disabled={upload.isPending}
          >
            <Upload className="h-4 w-4" />
            {upload.isPending ? 'Uploading…' : 'Choose file'}
          </Button>
          <p className="text-xs text-slate-500">
            Text, Markdown, CSV, and JSON are searchable immediately. PDF/Word
            are stored for later extraction.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Documents" />
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading documents…</p>
          ) : !documents?.length ? (
            <p className="text-sm text-slate-500">No knowledge documents yet.</p>
          ) : (
            <ul className="space-y-3">
              {documents.map((document) => (
                <li
                  key={document.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {document.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {document.category ?? 'Uncategorized'} · {document.status} ·{' '}
                      {document.chunkCount} chunk{document.chunkCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => void remove.mutateAsync(document.id)}
                    disabled={remove.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
