'use client';

import {
  useContentCreatorSettings,
  useCreateCreatorScheduleSlot,
  useCreatorScheduleSlots,
  useDeleteCreatorScheduleSlot,
  useUpdateContentCreatorSettings,
} from '@saas/hooks';
import {
  CREATOR_AI_PERMISSION_LABELS,
  CREATOR_AI_PERMISSION_LEVELS,
  CREATOR_DEFAULT_AI_PERMISSION_LEVEL,
  CREATOR_FEATURE_FLAGS,
} from '@saas/constants';
import { Button, Card, CardBody, Input, Label } from '@saas/ui';
import { Loader2, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const FLAG_LABELS: Record<string, string> = {
  [CREATOR_FEATURE_FLAGS.SOCIAL_PUBLISHING]:
    'Social publishing for all platforms (disable to pause outbound posts)',
  [CREATOR_FEATURE_FLAGS.MEDIA_STUDIO]: 'Media Studio generation',
  [CREATOR_FEATURE_FLAGS.REQUIRE_APPROVAL]:
    'Require approval before publishing',
  [CREATOR_FEATURE_FLAGS.CONTENT_AUTOMATIONS]: 'Content automations',
  [CREATOR_FEATURE_FLAGS.DM_AUTOMATIONS]: 'DM automations',
  [CREATOR_FEATURE_FLAGS.SOCIAL_ANALYTICS]: 'Social provider analytics sync',
  [CREATOR_FEATURE_FLAGS.ADVANCED_ANALYTICS]: 'Advanced analytics',
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ContentCreatorWorkspaceSettingsPanel() {
  const { data: settings, isLoading } = useContentCreatorSettings();
  const update = useUpdateContentCreatorSettings();
  const { data: slots } = useCreatorScheduleSlots();
  const createSlot = useCreateCreatorScheduleSlot();
  const deleteSlot = useDeleteCreatorScheduleSlot();

  const [timezone, setTimezone] = useState('Africa/Lagos');
  const [aiPermissionLevel, setAiPermissionLevel] = useState(
    CREATOR_DEFAULT_AI_PERMISSION_LEVEL,
  );
  const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({});
  const [slotDay, setSlotDay] = useState(1);
  const [slotTime, setSlotTime] = useState('09:00');
  const [slotLabel, setSlotLabel] = useState('Morning post');

  useEffect(() => {
    if (!settings) return;
    setTimezone(settings.timezone);
    setAiPermissionLevel(settings.aiPermissionLevel);
    setFeatureFlags(settings.featureFlags ?? {});
  }, [settings]);

  const toggleFlag = (key: string) => {
    setFeatureFlags((current) => ({ ...current, [key]: !current[key] }));
  };

  const handleSave = () => {
    update.mutate({ timezone, aiPermissionLevel, featureFlags });
  };

  const handleAddSlot = async () => {
    await createSlot.mutateAsync({
      dayOfWeek: slotDay,
      timeLocal: slotTime,
      label: slotLabel,
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={update.isPending}>
          {update.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save settings
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              General
            </h3>
            <Input
              label="Timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            />
            <div>
              <Label>AI permission level</Label>
              <select
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={aiPermissionLevel}
                onChange={(e) => setAiPermissionLevel(e.target.value)}
              >
                {CREATOR_AI_PERMISSION_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {CREATOR_AI_PERMISSION_LABELS[level]}
                  </option>
                ))}
              </select>
            </div>
            <Link
              href="/dashboard/content-creator/approvals"
              className="inline-flex text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Manage approval workflows →
            </Link>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Feature flags
            </h3>
            {Object.entries(FLAG_LABELS).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
              >
                <span className="text-sm">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(featureFlags[key])}
                  onChange={() => toggleFlag(key)}
                />
              </label>
            ))}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardBody className="space-y-4">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Posting schedule slots
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                value={slotDay}
                onChange={(e) => setSlotDay(Number(e.target.value))}
              >
                {DAYS.map((day, index) => (
                  <option key={day} value={index}>
                    {day}
                  </option>
                ))}
              </select>
              <Input
                type="time"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
              />
              <Input
                placeholder="Label"
                value={slotLabel}
                onChange={(e) => setSlotLabel(e.target.value)}
              />
              <Button
                variant="outline"
                disabled={createSlot.isPending}
                onClick={handleAddSlot}
              >
                Add slot
              </Button>
            </div>
            <ul className="space-y-2">
              {(slots ?? []).map((slot) => (
                <li
                  key={slot.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                >
                  <span className="text-sm">
                    {DAYS[slot.dayOfWeek]} {slot.timeLocal}
                    {slot.label ? ` — ${slot.label}` : ''}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteSlot.mutate(slot.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
