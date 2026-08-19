'use client';

import { ReactNode, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from './utils';

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function Tooltip({
  content,
  children,
  className,
  contentClassName,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({
    x: 0,
    y: 0,
    placement: 'top' as 'top' | 'bottom',
  });
  const id = useId();

  function showAtTarget(target: HTMLElement) {
    const rect = target.getBoundingClientRect();
    const placement = rect.top < 160 ? 'bottom' : 'top';
    const pad = 160;
    setCoords({
      x: Math.min(Math.max(rect.left + rect.width / 2, pad), window.innerWidth - pad),
      y: placement === 'top' ? rect.top : rect.bottom,
      placement,
    });
    setVisible(true);
  }

  function show(event: React.MouseEvent<HTMLElement>) {
    showAtTarget(event.currentTarget);
  }

  function showOnFocus(event: React.FocusEvent<HTMLElement>) {
    showAtTarget(event.currentTarget);
  }

  function hide() {
    setVisible(false);
  }

  return (
    <>
      <span
        className={cn('inline-flex w-full', className)}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={showOnFocus}
        onBlur={hide}
        aria-describedby={visible ? id : undefined}
      >
        {children}
      </span>
      {visible && typeof document !== 'undefined'
        ? createPortal(
            <div
              id={id}
              role="tooltip"
              className={cn(
                'pointer-events-none fixed z-[9999] max-w-xs -translate-x-1/2 rounded-xl border border-white/10 bg-slate-900/95 px-3 py-2.5 text-xs leading-relaxed text-white shadow-2xl backdrop-blur-md',
                typeof content === 'string' && 'whitespace-pre-line',
                coords.placement === 'top'
                  ? '-translate-y-full'
                  : 'translate-y-0',
                contentClassName,
              )}
              style={{
                left: coords.x,
                top:
                  coords.placement === 'top' ? coords.y - 10 : coords.y + 10,
              }}
            >
              {content}
              <span
                className={cn(
                  'absolute left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-white/10 bg-slate-900/95',
                  coords.placement === 'top'
                    ? 'top-full -mt-1 border-b border-r'
                    : 'bottom-full -mb-1 border-l border-t',
                )}
              />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
