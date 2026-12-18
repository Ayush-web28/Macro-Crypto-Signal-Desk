import type { Metadata } from 'next';
import { Newsreader, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const newsreader = Newsreader({
  variable: '--font-newsreader',
  subsets: ['latin'],
  display: 'swap',
});

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Macro & Crypto Signal Desk',
  description:
    'On-demand macro, crypto, and prediction-market research briefing desk with live public feeds and evidence-disciplined synthesis.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="desk-backdrop min-h-dvh flex flex-col selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
