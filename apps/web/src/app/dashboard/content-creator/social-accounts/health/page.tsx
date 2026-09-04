'use client';

import { Button } from '@saas/ui';
import { Link2 } from 'lucide-react';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { SocialAccountHealthPanel } from '../../../../../components/content-creator/social-account-health-panel';

export default function SocialAccountHealthPage() {
  return (
    <ContentCreatorAddonGate
      title="Account health"
      description="Monitor connection status and fix issues before publishing."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/social-accounts/connect">
            <Link2 className="mr-2 h-4 w-4" />
            Connect account
          </Link>
        </Button>
      }
    >
      <SocialAccountHealthPanel />
    </ContentCreatorAddonGate>
  );
}
