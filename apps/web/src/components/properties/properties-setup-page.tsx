'use client';

import { Card, CardBody } from '@saas/ui';
import { PropertiesAddonGate } from './properties-addon-gate';

export function PropertiesSetupPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <PropertiesAddonGate title={title} description={description}>
      {children}
    </PropertiesAddonGate>
  );
}

export function PropertiesComingSoon({
  title,
  description,
  hint,
}: {
  title: string;
  description: string;
  hint?: string;
}) {
  return (
    <PropertiesSetupPage title={title} description={description}>
      <Card>
        <CardBody>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {hint ??
              'This section is part of your Properties portfolio. Full workflows are coming soon.'}
          </p>
        </CardBody>
      </Card>
    </PropertiesSetupPage>
  );
}
