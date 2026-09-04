'use client';

import { Button } from '@saas/ui';
import Link from 'next/link';
import { ContentCreatorAddonGate } from '../../../../../components/content-creator/content-creator-addon-gate';
import { ConnectSocialAccountsPanel } from '../../../../../components/content-creator/connect-social-accounts-panel';

export default function ConnectSocialAccountPage() {
  return (
    <ContentCreatorAddonGate
      title="Connect account"
      description="Choose a platform and sign in securely — no passwords stored here."
      action={
        <Button asChild variant="outline">
          <Link href="/dashboard/content-creator/social-accounts">
            Back to accounts
          </Link>
        </Button>
      }
    >
      <ConnectSocialAccountsPanel />
    </ContentCreatorAddonGate>
  );
}
