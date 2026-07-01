'use client';

import { LeaveRequestForm } from './leave-request-form';
import { Button, Dialog } from '@saas/ui';
import { Plus } from 'lucide-react';

export function LeaveApplyDialog({
  open,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => onOpenChange(false)}
      title="Apply for leave"
      description="Submit a new leave request for approval"
    >
      <LeaveRequestForm
        onSuccess={() => {
          onSuccess?.();
          onOpenChange(false);
        }}
      />
      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          Close
        </Button>
      </div>
    </Dialog>
  );
}

export function LeaveApplyButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" onClick={onClick}>
      <Plus className="mr-2 h-4 w-4" />
      Apply leave
    </Button>
  );
}
