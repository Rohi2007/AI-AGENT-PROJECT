import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Rudra Studios — AI Deal Concierge',
  description:
    'Negotiate custom wedding, pre-wedding, and event photography deals directly through conversation with Rudra Studios in Rajahmundry.',
  openGraph: {
    title: 'Rudra Studios — AI Deal Concierge',
    description:
      'Negotiate custom wedding, pre-wedding, and event photography deals directly through conversation with Rudra Studios in Rajahmundry.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rudra Studios — AI Deal Concierge',
    description:
      'Negotiate custom wedding, pre-wedding, and event photography deals directly through conversation with Rudra Studios in Rajahmundry.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} ${jetbrains.variable}`}>
      <body
        suppressHydrationWarning
        className="bg-[#FAF9F7] text-[#141414] font-sans antialiased selection:bg-[#C81E1E] selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
