'use client';

import { CRM_PRODUCT_TYPES } from '@saas/constants';
import { CrmProductForm } from '../../../../../components/crm/crm-product-form';
import {
  useCreateCrmInvoice,
  useCrmContacts,
  useCrmLeads,
  useCrmLocations,
  useCrmProducts,
  useNextCrmInvoiceNumber,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { CrmProductDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  DatePicker,
  Dialog,
  EmptyRow,
  Input,
  Label,
  SearchableSelect,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { CreateCrmInvoiceLineItemInput } from '@saas/validation';
import { Check, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

interface DraftLineItem extends CreateCrmInvoiceLineItemInput {
  key: string;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function lineSubtotal(item: DraftLineItem) {
  return item.quantity * item.unitPrice;
}

function lineTotal(item: DraftLineItem) {
  return (
    lineSubtotal(item) - (item.discountAmount ?? 0) + (item.taxAmount ?? 0)
  );
}

const TYPE_LABELS = Object.fromEntries(
  CRM_PRODUCT_TYPES.map((item) => [item.value, item.label]),
);

function NewCrmInvoicePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedContactId = searchParams.get('contactId') ?? '';
  const preselectedLeadId = searchParams.get('leadId') ?? '';
  const [error, setError] = useState<string | null>(null);
  const [invoiceDate, setInvoiceDate] = useState(todayIsoDate());
  const [dueDate, setDueDate] = useState('');
  const [locationId, setLocationId] = useState('');
  const [contactId, setContactId] = useState(preselectedContactId);
  const [leadId, setLeadId] = useState(preselectedLeadId);
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [invoiceTax, setInvoiceTax] = useState(0);
  const [lineItems, setLineItems] = useState<DraftLineItem[]>([]);
  const [productPickerValue, setProductPickerValue] = useState('');
  const [showProductModal, setShowProductModal] = useState(false);

  const createInvoice = useCreateCrmInvoice();
  const { data: nextNumber } = useNextCrmInvoiceNumber();
  const { data: locations } = useCrmLocations({ page: 1, limit: 100 });
  const {
    data: contacts,
    isLoading: contactsLoading,
    isError: contactsError,
  } = useCrmContacts({
    page: 1,
    limit: 100,
  });
  const {
    data: leads,
    isLoading: leadsLoading,
    isError: leadsError,
  } = useCrmLeads({
    page: 1,
    limit: 100,
  });
  const { data: products, isLoading: productsLoading } = useCrmProducts({
    page: 1,
    limit: 100,
  });

  useEffect(() => {
    if (preselectedContactId) {
      setContactId(preselectedContactId);
      setLeadId('');
      return;
    }

    if (preselectedLeadId) {
      setLeadId(preselectedLeadId);
      setContactId('');
    }
  }, [preselectedContactId, preselectedLeadId]);

  const locationOptions = useMemo(
    () => [
      { value: '', label: 'Select location' },
      ...(locations?.data ?? []).map((location) => ({
        value: location.id,
        label: location.isDefault
          ? `${location.name} (default)`
          : location.name,
      })),
    ],
    [locations?.data],
  );

  const contactOptions = useMemo(
    () => [
      { value: '', label: 'No contact linked' },
      ...(contacts?.data ?? []).map((contact) => ({
        value: contact.id,
        label: `${contact.firstName} ${contact.lastName}`.trim(),
        description: [contact.company, contact.email, contact.phone]
          .filter(Boolean)
          .join(' · '),
      })),
    ],
    [contacts?.data],
  );

  const leadOptions = useMemo(
    () => [
      { value: '', label: 'No lead linked' },
      ...(leads?.data ?? []).map((lead) => ({
        value: lead.id,
        label: lead.title,
        description: [
          lead.contactName,
          lead.company,
          lead.email,
          lead.pipelineStageLabel,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    ],
    [leads?.data],
  );

  const productOptions = useMemo(
    () =>
      (products?.data ?? [])
        .filter((product) => product.isActive)
        .map((product) => ({
          value: product.id,
          label: product.name,
          description: `${TYPE_LABELS[product.type] ?? product.type} · ${product.sku} · ₦${Number(product.price).toLocaleString()}`,
        })),
    [products?.data],
  );

  const subtotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + lineSubtotal(item), 0),
    [lineItems],
  );

  const lineDiscountTotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + (item.discountAmount ?? 0), 0),
    [lineItems],
  );

  const lineTaxTotal = useMemo(
    () => lineItems.reduce((sum, item) => sum + (item.taxAmount ?? 0), 0),
    [lineItems],
  );

  const grandTotal = useMemo(
    () =>
      subtotal -
      lineDiscountTotal -
      invoiceDiscount +
      lineTaxTotal +
      invoiceTax,
    [subtotal, lineDiscountTotal, invoiceDiscount, lineTaxTotal, invoiceTax],
  );

  function addProductLine(product: CrmProductDto) {
    setLineItems((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productId: product.id,
        description: product.name,
        quantity: 1,
        unitPrice: Number(product.price),
        discountAmount: 0,
        taxAmount: 0,
      },
    ]);
    setProductPickerValue('');
  }

  function handleProductPick(productId: string) {
    const product = products?.data.find((entry) => entry.id === productId);
    if (product) {
      addProductLine(product);
    }
    setProductPickerValue('');
  }

  function updateLineItem(
    key: string,
    patch: Partial<CreateCrmInvoiceLineItemInput>,
  ) {
    setLineItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function removeLineItem(key: string) {
    setLineItems((current) => current.filter((item) => item.key !== key));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (lineItems.length === 0) {
      setError('Add at least one line item');
      return;
    }

    if (grandTotal < 0) {
      setError('Invoice total cannot be negative');
      return;
    }

    if (contactId && leadId) {
      setError('Link either a contact or a lead, not both');
      return;
    }

    const title =
      lineItems.length === 1
        ? lineItems[0].description
        : `Invoice — ${lineItems
            .slice(0, 2)
            .map((item) => item.description)
            .join(', ')}${lineItems.length > 2 ? '…' : ''}`;

    try {
      const invoice = await createInvoice.mutateAsync({
        title,
        invoiceDate,
        dueDate: dueDate || undefined,
        locationId: locationId || undefined,
        contactId: contactId || undefined,
        leadId: leadId || undefined,
        amount: subtotal,
        discountAmount: invoiceDiscount,
        taxAmount: invoiceTax,
        lineItems: lineItems.map(({ key: _key, ...item }) => item),
        status: 'draft',
      });
      router.push(`/dashboard/crm/invoices/${invoice.id}`);
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'Failed to create invoice',
      );
    }
  }

  const busy = createInvoice.isPending;

  return (
    <>
      <PageHeader
        title="Create invoice"
        description="Bill your client and get paid faster"
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardBody className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Invoice number</Label>
              <Input
                readOnly
                disabled
                value={nextNumber?.invoiceNumber ?? 'Auto-generated'}
              />
            </div>
            <div>
              <Label htmlFor="invoiceDate">Invoice date</Label>
              <DatePicker
                id="invoiceDate"
                value={invoiceDate}
                disabled={busy}
                placeholder="Select invoice date"
                onChange={setInvoiceDate}
              />
            </div>
            <div>
              <Label htmlFor="dueDate">Due date</Label>
              <DatePicker
                id="dueDate"
                value={dueDate}
                disabled={busy}
                min={invoiceDate || undefined}
                placeholder="Select due date"
                onChange={setDueDate}
              />
            </div>
            <div>
              <Label>Location</Label>
              <SearchableSelect
                value={locationId}
                onChange={setLocationId}
                options={locationOptions}
                placeholder="Select a location"
                disabled={busy}
              />
            </div>
            <div>
              <Label>Contact</Label>
              <SearchableSelect
                value={contactId}
                onChange={(value) => {
                  setContactId(value);
                  if (value) {
                    setLeadId('');
                  }
                }}
                options={contactOptions}
                placeholder={
                  contactsLoading ? 'Loading contacts…' : 'Search contacts…'
                }
                emptyMessage={
                  contactsError
                    ? 'Failed to load contacts'
                    : contactsLoading
                      ? 'Loading contacts…'
                      : 'No contacts found'
                }
                disabled={busy || contactsLoading}
              />
              {!contactsLoading &&
              !contactsError &&
              contactOptions.length <= 1 ? (
                <p className="mt-1 text-xs text-slate-500">
                  No contacts yet.{' '}
                  <Link
                    href="/dashboard/crm/contacts/new"
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    Add a contact
                  </Link>
                </p>
              ) : null}
            </div>
            <div>
              <Label>Lead</Label>
              <SearchableSelect
                value={leadId}
                onChange={(value) => {
                  setLeadId(value);
                  if (value) {
                    setContactId('');
                  }
                }}
                options={leadOptions}
                placeholder={leadsLoading ? 'Loading leads…' : 'Search leads…'}
                emptyMessage={
                  leadsError
                    ? 'Failed to load leads'
                    : leadsLoading
                      ? 'Loading leads…'
                      : 'No leads found'
                }
                disabled={busy || leadsLoading}
              />
              {!leadsLoading && !leadsError && leadOptions.length <= 1 ? (
                <p className="mt-1 text-xs text-slate-500">
                  No leads yet.{' '}
                  <Link
                    href="/dashboard/crm/leads/new"
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    Add a lead
                  </Link>
                </p>
              ) : null}
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-slate-500">
                Link a contact or lead for billing, invoice emails, and payment
                tracking. Selecting one clears the other.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <div>
              <Label>Add product</Label>
              <p className="mt-1 text-sm text-slate-500">
                Search for a physical product, service, or virtual item below,
                then select it to add a line to this invoice. You can also
                create a new product without leaving this page.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <SearchableSelect
                  value={productPickerValue}
                  onChange={(value) => {
                    setProductPickerValue(value);
                    if (value) {
                      handleProductPick(value);
                    }
                  }}
                  options={productOptions}
                  placeholder={
                    productsLoading
                      ? 'Loading products…'
                      : 'Search products, services, or virtual items…'
                  }
                  emptyMessage={
                    productsLoading ? 'Loading products…' : 'No products found'
                  }
                  disabled={busy || productsLoading}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setShowProductModal(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add new product
              </Button>
            </div>

            <Table>
              <thead>
                <tr>
                  <Th>Description</Th>
                  <Th>Qty</Th>
                  <Th>Unit price (₦)</Th>
                  <Th>Discount (₦)</Th>
                  <Th>Tax (₦)</Th>
                  <Th>Line total</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {lineItems.length === 0 ? (
                  <EmptyRow colSpan={7} message="No line items yet" />
                ) : (
                  lineItems.map((item) => (
                    <tr key={item.key}>
                      <Td>
                        <Input
                          value={item.description}
                          disabled={busy}
                          onChange={(event) =>
                            updateLineItem(item.key, {
                              description: event.target.value,
                            })
                          }
                        />
                      </Td>
                      <Td className="w-24">
                        <Input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={item.quantity}
                          disabled={busy}
                          onChange={(event) =>
                            updateLineItem(item.key, {
                              quantity: Number(event.target.value) || 0,
                            })
                          }
                        />
                      </Td>
                      <Td className="w-32">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          disabled={busy}
                          onChange={(event) =>
                            updateLineItem(item.key, {
                              unitPrice: Number(event.target.value) || 0,
                            })
                          }
                        />
                      </Td>
                      <Td className="w-28">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.discountAmount ?? 0}
                          disabled={busy}
                          onChange={(event) =>
                            updateLineItem(item.key, {
                              discountAmount: Number(event.target.value) || 0,
                            })
                          }
                        />
                      </Td>
                      <Td className="w-28">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.taxAmount ?? 0}
                          disabled={busy}
                          onChange={(event) =>
                            updateLineItem(item.key, {
                              taxAmount: Number(event.target.value) || 0,
                            })
                          }
                        />
                      </Td>
                      <Td>
                        <CurrencyDisplay value={lineTotal(item)} />
                      </Td>
                      <Td>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => removeLineItem(item.key)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>

            <div className="flex justify-end">
              <dl className="w-full max-w-sm space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd>
                    <CurrencyDisplay value={subtotal} />
                  </dd>
                </div>
                {lineDiscountTotal > 0 ? (
                  <div className="flex justify-between text-rose-600">
                    <dt>Line discounts</dt>
                    <dd>
                      -<CurrencyDisplay value={lineDiscountTotal} />
                    </dd>
                  </div>
                ) : null}
                {lineTaxTotal > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Line tax</dt>
                    <dd>
                      <CurrencyDisplay value={lineTaxTotal} />
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Invoice discount (₦)</dt>
                  <dd className="w-28">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={invoiceDiscount}
                      disabled={busy}
                      onChange={(event) =>
                        setInvoiceDiscount(Number(event.target.value) || 0)
                      }
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Invoice tax (₦)</dt>
                  <dd className="w-28">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={invoiceTax}
                      disabled={busy}
                      onChange={(event) =>
                        setInvoiceTax(Number(event.target.value) || 0)
                      }
                    />
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>
                    <CurrencyDisplay value={grandTotal} />
                  </dd>
                </div>
              </dl>
            </div>
          </CardBody>
        </Card>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex gap-2">
          <Button type="submit" disabled={busy || lineItems.length === 0}>
            <Check className="mr-2 h-4 w-4" />
            {busy ? 'Creating…' : 'Create invoice'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => router.push('/dashboard/crm/invoices')}
          >
            Cancel
          </Button>
        </div>
      </form>

      <Dialog
        open={showProductModal}
        onClose={() => setShowProductModal(false)}
        title="Add new product"
        description="Create a product and add it to this invoice"
        size="xl"
      >
        <CrmProductForm
          variant="modal"
          onSuccess={(product) => {
            addProductLine(product);
            setShowProductModal(false);
          }}
          onCancel={() => setShowProductModal(false)}
        />
      </Dialog>
    </>
  );
}

export default function NewCrmInvoiceRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      }
    >
      <NewCrmInvoicePage />
    </Suspense>
  );
}
