'use client';

import { useAiAuditLog } from '@saas/hooks';
import { Badge, Card, CardBody, CardHeader, formatDisplayDateTime } from '@saas/ui';
import { PageHeader } from '@saas/navigation';

export default function AiAssistantAuditPage() {
  const { data: logs, isLoading } = useAiAuditLog();

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI audit log"
        description="Inspect AI chat, tool executions, and authorization outcomes."
      />

      <Card>
        <CardHeader title="Recent activity" />
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading audit log…</p>
          ) : !logs?.length ? (
            <p className="text-sm text-slate-500">No AI activity recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={log.success ? 'green' : 'red'}>{log.eventType}</Badge>
                    {log.toolName ? <span className="font-medium">{log.toolName}</span> : null}
                    <span className="text-xs text-slate-500">
                      {log.actorName ?? 'Unknown'} · {formatDisplayDateTime(log.createdAt)}
                    </span>
                  </div>
                  {log.errorMessage ? (
                    <p className="mt-2 text-slate-600 dark:text-slate-400">
                      {log.errorMessage}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
