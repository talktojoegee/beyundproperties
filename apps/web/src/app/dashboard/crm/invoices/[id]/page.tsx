'use client';

import {
  downloadCrmInvoicePdf,
  downloadCrmPaymentReceipt,
  useCrmInvoice,
  useCrmPayments,
  useArchiveCrmInvoice,
  useSendCrmInvoiceEmail,
  useUpdateCrmInvoice,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CurrencyDisplay,
  Dialog,
  EmptyRow,
  formatDisplayDate,
  formatDisplayDateTime,
  Input,
  Label,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Download, Mail } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const STATUS_TONES: Record<
  string,
  'gray' | 'blue' | 'green' | 'amber' | 'red'
> = {
  draft: 'gray',
  sent: 'blue',
  partly_paid: 'amber',
  paid: 'green',
  overdue: 'amber',
  cancelled: 'red',
};

function formatStatus(status: string) {
  return status.replace(/_/g, ' ');
}

function formatPaymentMethod(method: string) {
  return method.replace(/_/g, ' ');
}

export default function CrmInvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: invoice, isLoading } = useCrmInvoice(params.id);
  const { data: paymentsData, isLoading: paymentsLoading } = useCrmPayments(
    { invoiceId: params.id, limit: 100 },
    Boolean(params.id),
  );
  const updateInvoice = useUpdateCrmInvoice();
  const archiveInvoice = useArchiveCrmInvoice();
  const sendEmail = useSendCrmInvoiceEmail();

  const [sendOpen, setSendOpen] = useState(false);
  const [sendEmailInput, setSendEmailInput] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const balanceDue = useMemo(() => {
    if (!invoice) return '0';
    const total = Number(invoice.totalAmount);
    const paid = Number(invoice.paidAmount ?? 0);
    return Math.max(total - paid, 0).toFixed(2);
  }, [invoice]);

  const defaultRecipientEmail =
    invoice?.contactEmail ?? invoice?.leadEmail ?? '';

  async function markSent() {
    if (!invoice) return;
    await updateInvoice.mutateAsync({
      id: invoice.id,
      input: { status: 'sent' },
    });
  }

  async function handleArchive() {
    if (!invoice || !window.confirm('Archive this invoice?')) return;
    await archiveInvoice.mutateAsync(invoice.id);
    router.push('/dashboard/crm/invoices');
  }

  async function handleSendEmail() {
    if (!invoice) return;
    try {
      await sendEmail.mutateAsync({
        id: invoice.id,
        input: sendEmailInput.trim()
          ? { email: sendEmailInput.trim() }
          : undefined,
      });
      setSendOpen(false);
      setSendEmailInput('');
    } catch {
      // Alert notification is shown by useSendCrmInvoiceEmail.
    }
  }

  async function handleDownloadReceipt(paymentId: string) {
    setDownloadingId(paymentId);
    try {
      await downloadCrmPaymentReceipt(paymentId);
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDownloadPdf() {
    if (!invoice) return;
    setDownloadingPdf(true);
    try {
      await downloadCrmInvoicePdf(invoice.id);
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading invoice…</p>;
  }

  if (!invoice) {
    return <p className="text-sm text-red-600">Invoice not found</p>;
  }

  const canPay =
    invoice.status !== 'paid' &&
    invoice.status !== 'cancelled' &&
    invoice.status !== 'draft';
  const canArchive = invoice.status !== 'paid';
  const payments = paymentsData?.data ?? [];

  return (
    <>
      <PageHeader
        title={invoice.invoiceNumber}
        description={invoice.title}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
            >
              <Download className="mr-2 h-4 w-4" />
              {downloadingPdf ? 'Preparing PDF…' : 'Download PDF'}
            </Button>
            {invoice.status === 'draft' ? (
              <Button onClick={markSent} disabled={updateInvoice.isPending}>
                Mark as sent
              </Button>
            ) : null}
            {canPay ? (
              <Link
                href={`/dashboard/crm/payments/new?invoiceId=${invoice.id}`}
              >
                <Button variant="outline">Record payment</Button>
              </Link>
            ) : null}
            {invoice.status !== 'cancelled' && invoice.status !== 'paid' ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSendEmailInput(defaultRecipientEmail);
                  setSendOpen(true);
                }}
              >
                <Mail className="mr-2 h-4 w-4" />
                Send by email
              </Button>
            ) : null}
            {canArchive ? (
              <Button
                variant="outline"
                onClick={handleArchive}
                disabled={archiveInvoice.isPending}
              >
                Archive invoice
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Card>
            <CardHeader title="Summary" />
            <CardBody>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge
                    tone={STATUS_TONES[invoice.status] ?? 'gray'}
                    className="mt-1 capitalize"
                  >
                    {formatStatus(invoice.status)}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Invoice date</p>
                  <p className="mt-0.5 text-sm font-medium">
                    {formatDisplayDate(invoice.invoiceDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Due date</p>
                  <p className="mt-0.5 text-sm font-medium">
                    {formatDisplayDate(invoice.dueDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Subtotal</p>
                  <p className="mt-0.5 text-sm font-medium">
                    <CurrencyDisplay value={invoice.amount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Discount</p>
                  <p className="mt-0.5 text-sm font-medium text-rose-600">
                    {Number(invoice.discountAmount ?? 0) > 0 ? (
                      <>
                        -
                        <CurrencyDisplay
                          value={invoice.discountAmount ?? '0'}
                        />
                      </>
                    ) : (
                      <CurrencyDisplay value="0" />
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tax</p>
                  <p className="mt-0.5 text-sm font-medium">
                    <CurrencyDisplay value={invoice.taxAmount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total</p>
                  <p className="mt-0.5 text-lg font-semibold">
                    <CurrencyDisplay value={invoice.totalAmount} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Paid</p>
                  <p className="mt-0.5 text-sm font-medium text-emerald-600">
                    <CurrencyDisplay value={invoice.paidAmount ?? '0'} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Balance due</p>
                  <p className="mt-0.5 text-sm font-semibold text-amber-600">
                    <CurrencyDisplay value={balanceDue} />
                  </p>
                </div>
              </div>
              {invoice.notes ? (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-500">Notes</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {invoice.notes}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Line items" />
            <CardBody className="p-0">
              <Table>
                <thead>
                  <tr>
                    <Th>Item</Th>
                    <Th className="hidden sm:table-cell">Description</Th>
                    <Th>Qty</Th>
                    <Th>Unit</Th>
                    <Th className="hidden md:table-cell">Disc.</Th>
                    <Th className="hidden md:table-cell">Tax</Th>
                    <Th>Total</Th>
                  </tr>
                </thead>
                <tbody>
                  {(invoice.lineItems?.length ?? 0) === 0 ? (
                    <EmptyRow colSpan={7} message="No line items" />
                  ) : (
                    invoice.lineItems?.map((item) => (
                      <tr key={item.id}>
                        <Td>
                          {item.productId ? (
                            <Link
                              href={`/dashboard/crm/inventory/products/${item.productId}`}
                              className="font-medium text-brand-600 hover:text-brand-700"
                            >
                              {item.productName ?? item.description}
                            </Link>
                          ) : (
                            <span className="font-medium">
                              {item.description}
                            </span>
                          )}
                          {item.productSku ? (
                            <p className="text-xs text-slate-500">
                              {item.productSku}
                            </p>
                          ) : null}
                        </Td>
                        <Td className="hidden sm:table-cell">
                          {item.description}
                        </Td>
                        <Td>{item.quantity}</Td>
                        <Td>
                          <CurrencyDisplay value={item.unitPrice} />
                        </Td>
                        <Td className="hidden md:table-cell">
                          <CurrencyDisplay value={item.discountAmount ?? '0'} />
                        </Td>
                        <Td className="hidden md:table-cell">
                          <CurrencyDisplay value={item.taxAmount} />
                        </Td>
                        <Td>
                          <CurrencyDisplay value={item.lineTotal} />
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Payment history" />
            <CardBody className="p-0">
              {paymentsLoading ? (
                <p className="p-4 text-sm text-slate-500">Loading payments…</p>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Amount</Th>
                      <Th className="hidden sm:table-cell">Method</Th>
                      <Th className="hidden md:table-cell">Reference</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <EmptyRow
                        colSpan={5}
                        message="No payments recorded yet"
                      />
                    ) : (
                      payments.map((payment) => (
                        <tr key={payment.id}>
                          <Td>
                            {formatDisplayDateTime(
                              payment.paidAt ?? payment.createdAt,
                            )}
                          </Td>
                          <Td>
                            <CurrencyDisplay value={payment.amount} />
                          </Td>
                          <Td className="hidden capitalize sm:table-cell">
                            {formatPaymentMethod(payment.method)}
                          </Td>
                          <Td className="hidden md:table-cell">
                            {payment.reference ?? '—'}
                          </Td>
                          <Td className="text-right">
                            <Button
                              variant="outline"
                              className="h-8 px-2 text-xs"
                              disabled={downloadingId === payment.id}
                              onClick={() => handleDownloadReceipt(payment.id)}
                            >
                              Receipt
                            </Button>
                          </Td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader title="Invoice info" />
            <CardBody className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Raised by</p>
                <p className="font-medium">{invoice.createdByName ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="font-medium">{invoice.locationName ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Created</p>
                <p className="font-medium">
                  {formatDisplayDateTime(invoice.createdAt)}
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Contact & lead" />
            <CardBody className="space-y-3 text-sm">
              {invoice.contactId ? (
                <div>
                  <p className="text-xs text-slate-500">Contact</p>
                  <Link
                    href={`/dashboard/crm/contacts/${invoice.contactId}`}
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    {invoice.contactName}
                  </Link>
                  {invoice.contactCompany ? (
                    <p className="text-slate-600">{invoice.contactCompany}</p>
                  ) : null}
                  {invoice.contactEmail ? (
                    <p className="text-slate-600">{invoice.contactEmail}</p>
                  ) : null}
                  {invoice.contactPhone ? (
                    <p className="text-slate-600">{invoice.contactPhone}</p>
                  ) : null}
                </div>
              ) : null}
              {invoice.leadId ? (
                <div>
                  <p className="text-xs text-slate-500">Lead</p>
                  <Link
                    href={`/dashboard/crm/leads/${invoice.leadId}`}
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    {invoice.leadTitle}
                  </Link>
                  {invoice.leadEmail ? (
                    <p className="text-slate-600">{invoice.leadEmail}</p>
                  ) : null}
                  {invoice.leadPhone ? (
                    <p className="text-slate-600">{invoice.leadPhone}</p>
                  ) : null}
                </div>
              ) : null}
              {!invoice.contactId && !invoice.leadId ? (
                <p className="text-slate-500">No contact or lead linked</p>
              ) : null}
            </CardBody>
          </Card>
        </div>
      </div>

      <Dialog
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title="Send invoice by email"
        description="We'll email a link so the customer can view the invoice and pay online."
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="send-email">Recipient email</Label>
            <Input
              id="send-email"
              type="email"
              value={sendEmailInput}
              onChange={(event) => setSendEmailInput(event.target.value)}
              placeholder="customer@example.com"
              className="mt-1"
            />
            <p className="mt-1 text-xs text-slate-500">
              Leave blank to use the linked contact or lead email.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSendOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendEmail} disabled={sendEmail.isPending}>
              {sendEmail.isPending ? 'Sending…' : 'Send invoice'}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
