'use client';

import { Button } from '@saas/ui';
import { Link2 } from 'lucide-react';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { SocialAccountGroupsPanel } from '../../../../../components/content-creator/social-account-groups-panel';

export default function SocialAccountGroupsPage() {
  return (
    <ContentCreatorAddonGate
      title="Account groups"
      description="Bundle profiles by brand or client, then select the whole group when publishing content."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/social-accounts/connect">
            <Link2 className="mr-2 h-4 w-4" />
            Connect account
          </Link>
        </Button>
      }
    >
      <SocialAccountGroupsPanel />
    </ContentCreatorAddonGate>
  );
}
