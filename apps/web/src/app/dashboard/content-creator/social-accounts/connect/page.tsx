'use client';

import {
  useContentCreatorSocialProviders,
  useStartContentCreatorOAuth,
} from '@saas/hooks';
import {
  CREATOR_PLATFORM_CAPABILITIES,
  CreatorSocialPlatform,
} from '@saas/constants';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import { Check, Loader2, Lock } from 'lucide-react';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';

function capabilityList(platform: CreatorSocialPlatform) {
  const caps = CREATOR_PLATFORM_CAPABILITIES[platform];
  const items: string[] = [];
  if (caps.publishing) items.push('Publishing');
  if (caps.images) items.push('Images');
  if (caps.video) items.push('Video');
  if (caps.carousel) items.push('Carousel');
  if (caps.comments) items.push('Comments');
  if (caps.dms) items.push('DMs');
  if (caps.analytics) items.push('Analytics');
  if (caps.scheduling) items.push('Scheduling');
  return items;
}

export default function ConnectSocialAccountPage() {
  const { data: providers, isLoading } = useContentCreatorSocialProviders();
  const startOAuth = useStartContentCreatorOAuth();

  return (
    <ContentCreatorAddonGate
      title="Connect account"
      description="Choose a platform and authenticate securely."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/social-accounts">
            Back to accounts
          </Link>
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {providers?.map((provider) => {
            const caps = capabilityList(provider.platform);
            return (
              <Card key={provider.platform}>
                <CardBody>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {provider.label}
                    </h3>
                    {provider.configured ? (
                      <Badge tone="green">Ready</Badge>
                    ) : (
                      <Badge tone="gray">Not configured</Badge>
                    )}
                  </div>
                  <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    {caps.map((cap) => (
                      <li key={cap} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-emerald-500" />
                        {cap}
                      </li>
                    ))}
                  </ul>
                  {!provider.configured ? (
                    <p className="mt-4 text-xs text-slate-500">
                      Configure {provider.missingEnvVars.join(', ')} on the
                      server to enable OAuth for {provider.label}.
                    </p>
                  ) : null}
                  <Button
                    className="mt-6 w-full"
                    disabled={!provider.configured || startOAuth.isPending}
                    onClick={() =>
                      startOAuth.mutate(provider.platform, {
                        onSuccess: (result) => {
                          window.location.href = result.authorizationUrl;
                        },
                      })
                    }
                  >
                    {startOAuth.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : provider.configured ? (
                      <Lock className="mr-2 h-4 w-4" />
                    ) : null}
                    Connect {provider.label}
                  </Button>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </ContentCreatorAddonGate>
  );
}
