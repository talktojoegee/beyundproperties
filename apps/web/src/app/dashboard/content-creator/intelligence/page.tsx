'use client';

import { useCreatorIntelligence } from '@saas/hooks';
import { Badge, Card, CardBody } from '@saas/ui';
import { Lightbulb, Loader2 } from 'lucide-react';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';

function priorityTone(priority: string): 'red' | 'amber' | 'gray' {
  if (priority === 'high') return 'red';
  if (priority === 'medium') return 'amber';
  return 'gray';
}

export default function IntelligencePage() {
  const { data, isLoading } = useCreatorIntelligence();

  return (
    <ContentCreatorAddonGate
      title="Content Intelligence"
      description="AI-driven recommendations for content gaps, timing, and engagement."
    >
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardBody>
              <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">
                Recommendations
              </h3>
              {(data?.recommendations.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  No recommendations yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {data?.recommendations.map((item) => (
                    <li
                      key={`${item.type}-${item.title}`}
                      className="flex gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{item.title}</p>
                          <Badge tone={priorityTone(item.priority)}>
                            {item.priority}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h3 className="mb-3 font-semibold">Content gaps</h3>
              {(data?.contentGaps.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  All connected platforms have recent posts.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data?.contentGaps.map((gap) => (
                    <li
                      key={gap.platform}
                      className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900"
                    >
                      <p className="font-medium">{gap.label}</p>
                      <p className="text-slate-500">{gap.description}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h3 className="mb-3 font-semibold">Posting windows</h3>
              {(data?.postingWindows.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">
                  Add schedule slots in Settings to define posting windows.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {data?.postingWindows.map((slot) => (
                    <li key={slot.id}>
                      {slot.label ?? 'Slot'} — day {slot.dayOfWeek} at{' '}
                      {slot.timeLocal}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </ContentCreatorAddonGate>
  );
}
