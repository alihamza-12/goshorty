import type { Viewport } from 'next';
import QuoteFlow from '@/components/quote/QuoteFlow';
import './quote.css';

export const instant = false;

// This quote screen is intentionally kept at app scale, at the user's request.
// Some browsers/accessibility settings may override viewport scaling restrictions.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1C1E2B' },
    { media: '(prefers-color-scheme: dark)', color: '#1C1E2B' },
  ],
};

export default function QuotePage(){return <QuoteFlow/>}
