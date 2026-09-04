'use client';

import {
  useCreateLogisticsShipment,
  useGeocodeLogistics,
  useGeoLgas,
  useGeoStates,
  useLogisticsContacts,
  useQuoteLogisticsPricing,
} from '@saas/hooks';
import { Button, Card, CardBody, Input, Select, Textarea } from '@saas/ui';
import { LogisticsContactDto } from '@saas/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useId, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

type PartyForm = {
  name: string;
  phone: string;
  email: string;
  addressLine1: string;
  landmark: string;
  city: string;
  state: string;
  stateId: string;
  lga: string;
  lgaId: string;
  lat: string;
  lng: string;
};

type PackageItemForm = {
  key: string;
  description: string;
  quantity: string;
  weightKg: string;
  amount: string;
};

const emptyParty = (): PartyForm => ({
  name: '',
  phone: '',
  email: '',
  addressLine1: '',
  landmark: '',
  city: '',
  state: '',
  stateId: '',
  lga: '',
  lgaId: '',
  lat: '',
  lng: '',
});

let packageItemSeq = 0;
const emptyPackageItem = (): PackageItemForm => ({
  key: `item-${++packageItemSeq}`,
  description: '',
  quantity: '1',
  weightKg: '',
  amount: '',
});

function PartyFields({
  title,
  value,
  states,
  contactRole,
  geocodePending,
  onChange,
  onStateChange,
  onLgaChange,
  onLocate,
  onGeocode,
  onApplyContact,
}: {
  title: string;
  value: PartyForm;
  states: { id: string; name: string }[];
  contactRole: 'sender' | 'recipient';
  geocodePending: boolean;
  onChange: (key: keyof PartyForm, next: string) => void;
  onStateChange: (stateId: string, stateName: string) => void;
  onLgaChange: (lgaId: string, lgaName: string) => void;
  onLocate: () => void;
  onGeocode: () => void;
  onApplyContact: (contact: LogisticsContactDto) => void;
}) {
  const idPrefix = useId();
  const { data: lgas = [] } = useGeoLgas(value.stateId || undefined);
  const [contactSearch, setContactSearch] = useState('');
  const { data: contacts } = useLogisticsContacts({
    page: 1,
    limit: 20,
    search: contactSearch || undefined,
    role: contactRole,
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onLocate}>
            Use my location
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={geocodePending}
            onClick={onGeocode}
          >
            Geocode address
          </Button>
        </div>
      </div>
      <div className="rounded-2xl border border-dashed border-slate-200 p-3 dark:border-slate-700">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <Input
            label="Search address book"
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
            className="min-w-[12rem] flex-1"
          />
          <Link
            href="/dashboard/logistics/address-book"
            className="mb-1 text-xs font-medium text-brand-600 hover:underline"
          >
            Manage address book
          </Link>
        </div>
        {(contacts?.data ?? []).length > 0 ? (
          <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto text-sm">
            {(contacts?.data ?? []).map((contact) => (
              <li key={contact.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                  onClick={() => onApplyContact(contact)}
                >
                  <span>
                    <span className="font-medium">{contact.name}</span>
                    <span className="text-slate-500"> · {contact.phone}</span>
                  </span>
                  <span className="text-xs text-brand-600">Use</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            No saved contacts yet — add them in Address Book, or save when
            creating a shipment.
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          id={`${idPrefix}-name`}
          required
          label="Full name"
          value={value.name}
          onChange={(e) => onChange('name', e.target.value)}
        />
        <Input
          id={`${idPrefix}-phone`}
          required
          label="Phone"
          value={value.phone}
          onChange={(e) => onChange('phone', e.target.value)}
        />
        <Input
          id={`${idPrefix}-email`}
          label="Email"
          type="email"
          value={value.email}
          onChange={(e) => onChange('email', e.target.value)}
          className="sm:col-span-2"
        />
        <Input
          id={`${idPrefix}-address`}
          required
          label="Address / area"
          value={value.addressLine1}
          onChange={(e) => onChange('addressLine1', e.target.value)}
          className="sm:col-span-2"
        />
        <Input
          id={`${idPrefix}-landmark`}
          label="Landmark"
          value={value.landmark}
          onChange={(e) => onChange('landmark', e.target.value)}
          className="sm:col-span-2"
        />
        <Input
          id={`${idPrefix}-city`}
          label="City / town"
          value={value.city}
          onChange={(e) => onChange('city', e.target.value)}
        />
        <Select
          id={`${idPrefix}-state`}
          label="State"
          value={value.stateId}
          onChange={(e) => {
            const next = e.target.value;
            const state = states.find((item) => item.id === next);
            onStateChange(next, state?.name ?? '');
          }}
        >
          <option value="">Select state</option>
          {states.map((state) => (
            <option key={state.id} value={state.id}>
              {state.name}
            </option>
          ))}
        </Select>
        <Select
          id={`${idPrefix}-lga`}
          label="LGA"
          value={value.lgaId}
          disabled={!value.stateId}
          onChange={(e) => {
            const next = e.target.value;
            const lga = lgas.find((item) => item.id === next);
            onLgaChange(next, lga?.name ?? '');
          }}
        >
          <option value="">
            {value.stateId ? 'Select LGA' : 'Select state first'}
          </option>
          {lgas.map((lga) => (
            <option key={lga.id} value={lga.id}>
              {lga.name}
            </option>
          ))}
        </Select>
        <Input
          id={`${idPrefix}-lat`}
          type="number"
          step="any"
          label="Latitude"
          value={value.lat}
          onChange={(e) => onChange('lat', e.target.value)}
        />
        <Input
          id={`${idPrefix}-lng`}
          type="number"
          step="any"
          label="Longitude"
          value={value.lng}
          onChange={(e) => onChange('lng', e.target.value)}
        />
      </div>
    </div>
  );
}

export function LogisticsCreateShipmentForm() {
  const router = useRouter();
  const createShipment = useCreateLogisticsShipment();
  const geocode = useGeocodeLogistics();
  const quote = useQuoteLogisticsPricing();
  const { data: states = [] } = useGeoStates();
  const [sender, setSender] = useState<PartyForm>(emptyParty);
  const [recipient, setRecipient] = useState<PartyForm>(emptyParty);
  const [items, setItems] = useState<PackageItemForm[]>([emptyPackageItem()]);
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [codAmount, setCodAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [saveSenderContact, setSaveSenderContact] = useState(true);
  const [saveRecipientContact, setSaveRecipientContact] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quoteHint, setQuoteHint] = useState<string | null>(null);

  const totalWeightKg = items.reduce(
    (sum, item) =>
      sum + (Number(item.weightKg) || 0) * (Number(item.quantity) || 1),
    0,
  );
  const totalDeclaredValue = items.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0,
  );
  const totalQuantity = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0,
  );

  function updateParty(
    setter: typeof setSender,
    key: keyof PartyForm,
    value: string,
  ) {
    setter((current) => ({ ...current, [key]: value }));
  }

  function setPartyState(
    setter: typeof setSender,
    stateId: string,
    stateName: string,
  ) {
    setter((current) => ({
      ...current,
      stateId,
      state: stateName,
      lgaId: '',
      lga: '',
    }));
  }

  function setPartyLga(
    setter: typeof setSender,
    lgaId: string,
    lgaName: string,
  ) {
    setter((current) => ({
      ...current,
      lgaId,
      lga: lgaName,
    }));
  }

  function applyContact(
    setter: typeof setSender,
    contact: LogisticsContactDto,
  ) {
    const matchedState = contact.state
      ? states.find(
          (s) => s.name.toLowerCase() === contact.state!.toLowerCase(),
        )
      : undefined;
    setter({
      name: contact.name,
      phone: contact.phone,
      email: contact.email ?? '',
      addressLine1: contact.addressLine1,
      landmark: contact.landmark ?? '',
      city: contact.city ?? '',
      state: contact.state ?? '',
      stateId: matchedState?.id ?? '',
      lga: contact.lga ?? '',
      lgaId: '',
      lat: contact.lat != null ? String(contact.lat) : '',
      lng: contact.lng != null ? String(contact.lng) : '',
    });
  }

  function updateItem(
    key: string,
    field: keyof Omit<PackageItemForm, 'key'>,
    value: string,
  ) {
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  }

  function addItem() {
    setItems((current) => [...current, emptyPackageItem()]);
  }

  function removeItem(key: string) {
    setItems((current) =>
      current.length <= 1
        ? current
        : current.filter((item) => item.key !== key),
    );
  }

  async function locateParty(setter: typeof setSender) {
    setError(null);
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setter((current) => ({
          ...current,
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
        }));
      },
      () => setError('Could not read device location'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function geocodeParty(party: PartyForm, setter: typeof setSender) {
    setError(null);
    const query = [
      party.addressLine1,
      party.landmark,
      party.city,
      party.state,
      'Nigeria',
    ]
      .filter(Boolean)
      .join(', ');
    if (query.length < 5) {
      setError('Enter an address before geocoding');
      return;
    }
    try {
      const results = await geocode.mutateAsync({ query, countryCode: 'ng' });
      const first = results[0];
      if (!first) {
        setError('No geocoding results found');
        return;
      }
      const matchedState = first.state
        ? states.find(
            (s) => s.name.toLowerCase() === first.state!.toLowerCase(),
          )
        : undefined;
      setter((current) => {
        const stateChanged =
          Boolean(matchedState) && matchedState!.id !== current.stateId;
        return {
          ...current,
          lat: String(first.lat),
          lng: String(first.lng),
          city: current.city || first.city || '',
          state: matchedState?.name ?? (current.state || first.state || ''),
          stateId: matchedState?.id ?? current.stateId,
          ...(stateChanged ? { lgaId: '', lga: '' } : {}),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Geocode failed');
    }
  }

  async function previewQuote() {
    setError(null);
    try {
      const result = await quote.mutateAsync({
        weightKg: totalWeightKg || undefined,
        priority: 'standard',
        packageType: 'parcel',
        originLat: sender.lat ? Number(sender.lat) : undefined,
        originLng: sender.lng ? Number(sender.lng) : undefined,
        destinationLat: recipient.lat ? Number(recipient.lat) : undefined,
        destinationLng: recipient.lng ? Number(recipient.lng) : undefined,
      });
      setDeliveryFee(String(result.deliveryFee));
      setQuoteHint(
        `Quoted ₦${result.totalFee.toLocaleString()}` +
          (result.breakdown.distance
            ? ` · ~distance fee ₦${result.breakdown.distance.toLocaleString()}`
            : ''),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quote failed');
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const validItems = items
      .map((item) => ({
        description: item.description.trim(),
        quantity: Math.max(1, Number(item.quantity) || 1),
        weightKg: item.weightKg ? Number(item.weightKg) : undefined,
        declaredValue: item.amount ? Number(item.amount) : undefined,
      }))
      .filter((item) => item.description.length > 0);

    if (validItems.length === 0) {
      setError('Add at least one package item with a description');
      return;
    }

    try {
      const shipment = await createShipment.mutateAsync({
        packageDescription: validItems
          .map((item) => item.description)
          .join('; '),
        quantity: totalQuantity || validItems.length,
        weightKg: totalWeightKg || undefined,
        declaredValue: totalDeclaredValue || undefined,
        deliveryFee: Number(deliveryFee) || 0,
        codAmount: Number(codAmount) || 0,
        notes: notes || undefined,
        publish: true,
        saveSenderContact,
        saveRecipientContact,
        items: validItems,
        sender: {
          name: sender.name,
          phone: sender.phone,
          email: sender.email || undefined,
          addressLine1: sender.addressLine1,
          landmark: sender.landmark || undefined,
          city: sender.city || undefined,
          state: sender.state || undefined,
          lga: sender.lga || undefined,
          country: 'NG',
          lat: sender.lat ? Number(sender.lat) : undefined,
          lng: sender.lng ? Number(sender.lng) : undefined,
        },
        recipient: {
          name: recipient.name,
          phone: recipient.phone,
          email: recipient.email || undefined,
          addressLine1: recipient.addressLine1,
          landmark: recipient.landmark || undefined,
          city: recipient.city || undefined,
          state: recipient.state || undefined,
          lga: recipient.lga || undefined,
          country: 'NG',
          lat: recipient.lat ? Number(recipient.lat) : undefined,
          lng: recipient.lng ? Number(recipient.lng) : undefined,
        },
      });
      router.push(`/dashboard/logistics/shipments/${shipment.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create shipment',
      );
    }
  }

  return (
    <LogisticsShell
      title="Create shipment"
      description="Capture sender, recipient, package line items, and optional map pins."
    >
      <form onSubmit={(event) => void onSubmit(event)}>
        <Card>
          <CardBody className="space-y-8">
            <PartyFields
              title="Sender"
              value={sender}
              states={states}
              contactRole="sender"
              geocodePending={geocode.isPending}
              onChange={(key, next) => updateParty(setSender, key, next)}
              onStateChange={(stateId, stateName) =>
                setPartyState(setSender, stateId, stateName)
              }
              onLgaChange={(lgaId, lgaName) =>
                setPartyLga(setSender, lgaId, lgaName)
              }
              onLocate={() => void locateParty(setSender)}
              onGeocode={() => void geocodeParty(sender, setSender)}
              onApplyContact={(contact) => applyContact(setSender, contact)}
            />
            <label className="-mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={saveSenderContact}
                onChange={(e) => setSaveSenderContact(e.target.checked)}
              />
              Save sender to address book
            </label>
            <PartyFields
              title="Recipient"
              value={recipient}
              states={states}
              contactRole="recipient"
              geocodePending={geocode.isPending}
              onChange={(key, next) => updateParty(setRecipient, key, next)}
              onStateChange={(stateId, stateName) =>
                setPartyState(setRecipient, stateId, stateName)
              }
              onLgaChange={(lgaId, lgaName) =>
                setPartyLga(setRecipient, lgaId, lgaName)
              }
              onLocate={() => void locateParty(setRecipient)}
              onGeocode={() => void geocodeParty(recipient, setRecipient)}
              onApplyContact={(contact) => applyContact(setRecipient, contact)}
            />
            <label className="-mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={saveRecipientContact}
                onChange={(e) => setSaveRecipientContact(e.target.checked)}
              />
              Save recipient to address book
            </label>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Package items
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Add each package with its weight and declared amount.
                  </p>
                </div>
                <Button type="button" variant="outline" onClick={addItem}>
                  Add item
                </Button>
              </div>

              <div className="space-y-3">
                {items.map((item, index) => (
                  <div
                    key={item.key}
                    className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Item {index + 1}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={items.length <= 1}
                        onClick={() => removeItem(item.key)}
                      >
                        Remove
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Input
                        required
                        label="Description"
                        value={item.description}
                        onChange={(e) =>
                          updateItem(item.key, 'description', e.target.value)
                        }
                        className="sm:col-span-2 lg:col-span-4"
                      />
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        required
                        label="Quantity"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.key, 'quantity', e.target.value)
                        }
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        label="Weight (kg)"
                        value={item.weightKg}
                        onChange={(e) =>
                          updateItem(item.key, 'weightKg', e.target.value)
                        }
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        label="Amount (₦)"
                        value={item.amount}
                        onChange={(e) =>
                          updateItem(item.key, 'amount', e.target.value)
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 rounded-2xl border border-dashed border-slate-200 p-4 text-sm dark:border-slate-700 sm:grid-cols-3">
                <p>
                  <span className="text-slate-500">Total qty:</span>{' '}
                  <span className="font-medium">{totalQuantity || 0}</span>
                </p>
                <p>
                  <span className="text-slate-500">Total weight:</span>{' '}
                  <span className="font-medium">
                    {totalWeightKg ? `${totalWeightKg} kg` : '—'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Total amount:</span>{' '}
                  <span className="font-medium">
                    {totalDeclaredValue
                      ? `₦${totalDeclaredValue.toLocaleString()}`
                      : '—'}
                  </span>
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  label="Delivery fee (₦)"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  label="COD amount (₦)"
                  value={codAmount}
                  onChange={(e) => setCodAmount(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={quote.isPending}
                  onClick={() => void previewQuote()}
                >
                  {quote.isPending ? 'Quoting…' : 'Quote from map distance'}
                </Button>
                {quoteHint ? (
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {quoteHint}
                  </p>
                ) : null}
              </div>

              <Textarea
                label="Notes / special instructions"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            {error ? (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard/logistics/shipments')}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createShipment.isPending}>
                {createShipment.isPending ? 'Creating…' : 'Create shipment'}
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </LogisticsShell>
  );
}
