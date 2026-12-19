import type { Metadata } from 'next';
import { Newsreader, DM_Sans, JetBrains_Mono, Caveat } from 'next/font/google';
import './globals.css';

const newsreader = Newsreader({
  variable: '--font-newsreader',
  subsets: ['latin'],
  style: ['normal', 'italic'],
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

const caveat = Caveat({
  variable: '--font-caveat',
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
      className={`${newsreader.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="desk-backdrop min-h-dvh flex flex-col selection:bg-[#3a2bff]/35 selection:text-[#f4f0e8]">
        <div className="grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
