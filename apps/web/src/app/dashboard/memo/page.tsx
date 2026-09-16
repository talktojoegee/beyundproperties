'use client';

import { Suspense } from 'react';
import { MemoAddonGate } from '../../../components/memo/memo-addon-gate';
import { MemoApp } from '../../../components/memo/memo-app';

export default function MemoPage() {
  return (
    <MemoAddonGate
      title="Memo"
      description="Formal internal memos, circulars, notices, and directives with acknowledgement tracking."
    >
      <Suspense
        fallback={
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        }
      >
        <MemoApp />
      </Suspense>
    </MemoAddonGate>
  );
}
