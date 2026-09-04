'use client';

import { Button } from '@saas/ui';
import { Activity, Link2, Users } from 'lucide-react';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import { ConnectedSocialAccountsPanel } from '../../../../components/content-creator/connected-social-accounts-panel';

export default function ContentCreatorSocialAccountsPage() {
  return (
    <ContentCreatorAddonGate
      title="Connected accounts"
      description="Manage OAuth-linked profiles and pages used for publishing across your workspace."
      action={
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/content-creator/social-accounts/health">
              <Activity className="mr-2 h-4 w-4" />
              Account health
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/content-creator/social-accounts/groups">
              <Users className="mr-2 h-4 w-4" />
              Account groups
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/dashboard/content-creator/social-accounts/connect">
              <Link2 className="mr-2 h-4 w-4" />
              Connect account
            </Link>
          </Button>
        </div>
      }
    >
      <ConnectedSocialAccountsPanel />
    </ContentCreatorAddonGate>
  );
}
