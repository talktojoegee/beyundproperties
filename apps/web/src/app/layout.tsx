import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from '../components/providers';
import { fetchPlatformPublicSettings } from '../lib/platform-public-settings';
import './global.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchPlatformPublicSettings();
  return {
    title: settings.metaTitle?.trim() || settings.name || 'Workspace',
    description:
      settings.metaDescription?.trim() || 'Property management platform',
    ...(settings.faviconUrl
      ? {
          icons: {
            icon: [{ url: settings.faviconUrl }],
            shortcut: [settings.faviconUrl],
            apple: [{ url: settings.faviconUrl }],
          },
        }
      : {}),
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body
        suppressHydrationWarning
        className="bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100"
      >
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('chms-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d)){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`,
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
