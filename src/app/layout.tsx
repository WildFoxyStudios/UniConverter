import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { I18nProvider } from '@/lib/i18n/context';
import { ThemeProvider } from '@/lib/theme/context';
import { PwaProvider } from '@/components/pwa/PwaManager';
import { JsonLd } from '@/components/seo/JsonLd';
import { Toaster } from '@/components/feedback/Toaster';
import { VercelAnalytics } from '@/components/analytics/VercelAnalytics';
import { SITE_CONFIG, generateRootJsonLd } from '@/lib/seo';

const fontSans = localFont({
  src: './fonts/instrument-sans-latin-wght-normal.woff2',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-instrument-sans',
  adjustFontFallback: 'Arial',
});

const fontSerif = localFont({
  src: [
    { path: './fonts/instrument-serif-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-instrument-serif',
  adjustFontFallback: 'Times New Roman',
});

const fontMono = localFont({
  src: './fonts/jetbrains-mono-latin-wght-normal.woff2',
  weight: '100 800',
  style: 'normal',
  display: 'swap',
  preload: false,
  variable: '--font-jetbrains-mono',
  adjustFontFallback: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0f0f0e',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: 'UniConverter • Complete Private Multimedia Workstation',
    template: SITE_CONFIG.titleTemplate,
  },
  description: SITE_CONFIG.description,
  keywords: SITE_CONFIG.keywords,
  authors: [{ name: SITE_CONFIG.creator }],
  creator: SITE_CONFIG.creator,
  publisher: SITE_CONFIG.company,
  applicationName: SITE_CONFIG.name,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'UniConverter • Private Video, Audio & PDF Web Workstation',
    description: SITE_CONFIG.description,
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    locale: SITE_CONFIG.locale,
    type: 'website',
    images: [
      {
        url: `${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`,
        width: 1200,
        height: 630,
        alt: 'UniConverter Preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UniConverter • Private Video, Audio & PDF Web Workstation',
    description: SITE_CONFIG.description,
    images: [`${SITE_CONFIG.url}${SITE_CONFIG.ogImage}`],
    creator: '@UniConverter',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { organizationSchema, websiteSchema, faqSchema } = generateRootJsonLd();

  return (
    <html lang="en" className={`dark h-full antialiased ${fontSans.variable} ${fontSerif.variable} ${fontMono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon.png" />
        <JsonLd schema={organizationSchema} />
        <JsonLd schema={websiteSchema} />
        <JsonLd schema={faqSchema} />
      </head>
      <body
        className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 transition-colors duration-200"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <I18nProvider>
            <PwaProvider>
              <Header />
              <main className="flex-1 w-full">{children}</main>
              <Footer />
              <Toaster />
            </PwaProvider>
          </I18nProvider>
        </ThemeProvider>
        <VercelAnalytics />
      </body>
    </html>
  );
}
