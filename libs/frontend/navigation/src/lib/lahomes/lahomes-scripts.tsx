'use client';

import Script from 'next/script';

export function LahomesScripts() {
  return (
    <>
      <Script src="/lahomes/assets/js/vendor.js" strategy="afterInteractive" />
      <Script src="/lahomes/assets/js/app.js" strategy="afterInteractive" />
    </>
  );
}
