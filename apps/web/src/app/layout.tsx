import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import { cookies } from 'next/headers';
import { getDictionary } from '@/i18n';
import { I18nProvider } from '@/i18n/client';
import { THEME_COOKIE } from '@/lib/cookies';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-inter', display: 'swap' });
const manrope = Manrope({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'English Academy', template: '%s · English Academy' },
  description: 'From A1 to C1. One Platform. One Journey. AI-powered English learning with IELTS, CEFR and Cambridge preparation.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f6fb' },
    { media: '(prefers-color-scheme: dark)', color: '#070a14' },
  ],
};

// Runs before paint: resolves "system" theme to avoid a light/dark flash.
const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|; )ea_theme=([^;]+)/);var t=m?m[1]:'system';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getDictionary();
  const theme = (await cookies()).get(THEME_COOKIE)?.value;

  return (
    <html lang={locale} className={`${inter.variable} ${manrope.variable} ${theme === 'dark' ? 'dark' : ''}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <I18nProvider locale={locale} t={t}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
