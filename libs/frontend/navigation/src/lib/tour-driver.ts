import { driver, type Driver, type PopoverDOM } from 'driver.js';
import 'driver.js/dist/driver.css';

export function styleTourPopover(popover: PopoverDOM): void {
  popover.wrapper.classList.add('saas-tour-popover');

  Object.assign(popover.title.style, {
    background: '#c00000',
    color: '#ffffff',
    margin: '0',
    padding: '14px 16px',
    fontSize: '15px',
    fontWeight: '600',
    lineHeight: '1.4',
  });

  Object.assign(popover.description.style, {
    color: '#687d92',
    margin: '0',
    padding: '16px 16px 8px',
    fontSize: '14px',
    lineHeight: '1.55',
  });

  Object.assign(popover.footer.style, {
    margin: '0',
    padding: '12px 16px 16px',
    background: '#ffffff',
  });

  Object.assign(popover.progress.style, {
    color: '#8486a7',
    fontSize: '12px',
  });

  Object.assign(popover.closeButton.style, {
    color: 'rgba(255, 255, 255, 0.8)',
  });

  for (const btn of [popover.previousButton, popover.nextButton]) {
    btn.style.borderRadius = '8px';
    btn.style.fontSize = '13px';
    btn.style.fontWeight = '500';
    btn.style.padding = '8px 14px';
    btn.style.border = 'none';
    btn.style.textShadow = 'none';
  }

  Object.assign(popover.previousButton.style, {
    background: '#eef2f7',
    color: '#323a46',
  });

  Object.assign(popover.nextButton.style, {
    background: '#c00000',
    color: '#ffffff',
  });
}

export function createSaasTourDriver(options?: {
  onDestroyed?: () => void;
}): Driver {
  return driver({
    showProgress: true,
    animate: true,
    smoothScroll: true,
    overlayOpacity: 0.5,
    stagePadding: 8,
    stageRadius: 10,
    popoverClass: 'saas-tour-popover',
    onPopoverRender: styleTourPopover,
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    doneBtnText: 'Done',
    progressText: '{{current}} of {{total}}',
    onDestroyed: options?.onDestroyed,
  });
}
