'use client';

import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import {
  useCreateSupportTicket,
  useReplySupportTicket,
  useSupportTicket,
  useSupportTickets,
  type SupportTicketCategory,
  type SupportTicketPriority,
  type SupportTicketStatus,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyRow,
  Input,
  Label,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Textarea,
  Th,
} from '@saas/ui';
import { LifeBuoy, MessageSquarePlus, Send } from 'lucide-react';
import { useMemo, useState } from 'react';

const CATEGORIES: Array<{ value: SupportTicketCategory; label: string }> = [
  { value: 'billing', label: 'Billing & payments' },
  { value: 'technical', label: 'Technical issue' },
  { value: 'account', label: 'Account & access' },
  { value: 'creative_studio', label: 'Creative Studio' },
  { value: 'addon', label: 'Addon / marketplace' },
  { value: 'other', label: 'Other' },
];

const PRIORITIES: Array<{ value: SupportTicketPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

const STATUSES: Array<{ value: SupportTicketStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'awaiting_support', label: 'Awaiting support' },
  { value: 'awaiting_customer', label: 'Awaiting you' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusTone(status: string) {
  if (status === 'resolved' || status === 'closed') return 'green' as const;
  if (status === 'awaiting_customer') return 'amber' as const;
  if (status === 'awaiting_support' || status === 'open')
    return 'blue' as const;
  return 'gray' as const;
}

export default function SupportPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<SupportTicketStatus | ''>('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<SupportTicketCategory>('other');
  const [priority, setPriority] = useState<SupportTicketPriority>('normal');
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string | null>(null);

  const list = useSupportTickets({
    page,
    limit: 20,
    search: search.trim() || undefined,
    status,
  });
  const detail = useSupportTicket(selectedId);
  const createTicket = useCreateSupportTicket();
  const replyTicket = useReplySupportTicket();

  const tickets = list.data?.data ?? [];
  const meta = list.data?.meta;

  const categoryOptions = useMemo(
    () => CATEGORIES.map((item) => ({ value: item.value, label: item.label })),
    [],
  );

  async function onCreate() {
    setError(null);
    try {
      const ticket = await createTicket.mutateAsync({
        subject,
        body,
        category,
        priority,
      });
      setSubject('');
      setBody('');
      setCategory('other');
      setPriority('normal');
      setComposing(false);
      setSelectedId(ticket.id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not create ticket',
      );
    }
  }

  async function onReply() {
    if (!selectedId || !reply.trim()) return;
    setError(null);
    try {
      await replyTicket.mutateAsync({
        ticketId: selectedId,
        body: reply.trim(),
      });
      setReply('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send reply');
    }
  }

  return (
    <>
      <PageHeader
        title="Support"
        description="Raise a ticket with platform support — billing, Creative Studio, addons, or account help. We reply in-thread."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search reference or subject"
            className="min-w-[220px]"
          />
          <SearchableSelect
            value={status}
            onChange={(value) => {
              setStatus((value as SupportTicketStatus | '') || '');
              setPage(1);
            }}
            options={STATUSES}
            placeholder="Status"
          />
        </div>
        <Button type="button" onClick={() => setComposing(true)}>
          <MessageSquarePlus className="mr-2 h-4 w-4" />
          New ticket
        </Button>
      </div>

      {error ? (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {composing ? (
        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4" />
              <h3 className="font-semibold">New support request</h3>
            </div>
          </CardHeader>
          <CardBody className="grid gap-3">
            <div>
              <Label>Subject</Label>
              <Input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Short summary of the issue"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label>Category</Label>
                <SearchableSelect
                  value={category}
                  onChange={(value) =>
                    setCategory((value as SupportTicketCategory) || 'other')
                  }
                  options={categoryOptions}
                />
              </div>
              <div>
                <Label>Priority</Label>
                <SearchableSelect
                  value={priority}
                  onChange={(value) =>
                    setPriority((value as SupportTicketPriority) || 'normal')
                  }
                  options={PRIORITIES}
                />
              </div>
            </div>
            <div>
              <Label>Details</Label>
              <Textarea
                rows={5}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="What happened, what you expected, and any relevant tenant/user context."
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={
                  createTicket.isPending ||
                  subject.trim().length < 3 ||
                  body.trim().length < 10
                }
                onClick={() => void onCreate()}
              >
                Submit ticket
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setComposing(false)}
              >
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <h3 className="font-semibold">Your tickets</h3>
          </CardHeader>
          <CardBody className="overflow-x-auto p-0">
            <Table>
              <thead>
                <tr>
                  <SerialTh />
                  <Th>Reference</Th>
                  <Th>Subject</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <EmptyRow colSpan={5} message="No support tickets yet." />
                ) : (
                  tickets.map((ticket, index) => (
                    <tr
                      key={ticket.id}
                      className={`cursor-pointer ${selectedId === ticket.id ? 'bg-muted/40' : ''}`}
                      onClick={() => setSelectedId(ticket.id)}
                    >
                      <SerialTd page={page} pageSize={20} index={index} />
                      <Td className="font-mono text-xs">{ticket.reference}</Td>
                      <Td>
                        <div className="font-medium">{ticket.subject}</div>
                        <div className="text-xs text-muted-foreground">
                          {CATEGORIES.find(
                            (item) => item.value === ticket.category,
                          )?.label ?? ticket.category}
                        </div>
                      </Td>
                      <Td>
                        <Badge tone={statusTone(ticket.status)}>
                          {ticket.status.replaceAll('_', ' ')}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatWhen(ticket.lastMessageAt)}
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
            {meta && meta.totalPages > 1 ? (
              <div className="border-t p-3">
                <Pagination
                  page={page}
                  totalPages={meta.totalPages}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="font-semibold">Conversation</h3>
          </CardHeader>
          <CardBody className="space-y-4">
            {!selectedId ? (
              <p className="text-sm text-muted-foreground">
                Select a ticket to read the thread and reply.
              </p>
            ) : detail.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : !detail.data ? (
              <p className="text-sm text-muted-foreground">Ticket not found.</p>
            ) : (
              <>
                <div>
                  <div className="mb-1 font-mono text-xs text-muted-foreground">
                    {detail.data.reference}
                  </div>
                  <h4 className="text-base font-semibold">
                    {detail.data.subject}
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge tone={statusTone(detail.data.status)}>
                      {detail.data.status.replaceAll('_', ' ')}
                    </Badge>
                    <Badge tone="gray">{detail.data.priority}</Badge>
                    <Badge tone="gray">
                      {
                        CATEGORIES.find(
                          (item) => item.value === detail.data.category,
                        )?.label
                      }
                    </Badge>
                  </div>
                </div>

                <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-lg border p-3">
                  {detail.data.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-lg px-3 py-2 text-sm ${
                        message.authorType === 'admin'
                          ? 'bg-emerald-50 dark:bg-emerald-950/30'
                          : 'bg-muted/50'
                      }`}
                    >
                      <div className="mb-1 flex justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {message.authorName}
                          {message.authorType === 'admin' ? ' · Support' : ''}
                        </span>
                        <span>{formatWhen(message.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{message.body}</p>
                    </div>
                  ))}
                </div>

                {detail.data.status !== 'closed' ? (
                  <div className="space-y-2">
                    <Label>Reply</Label>
                    <Textarea
                      rows={4}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder="Add more detail or answer the support team…"
                    />
                    <Button
                      type="button"
                      disabled={
                        replyTicket.isPending || reply.trim().length < 1
                      }
                      onClick={() => void onReply()}
                    >
                      <Send className="mr-2 h-4 w-4" />
                      Send reply
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    This ticket is closed. Open a new one if you still need
                    help.
                  </p>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
