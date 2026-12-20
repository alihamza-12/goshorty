'use client';

import { useEffect, useMemo, useState } from 'react';

type DocumentKind = 'certificate' | 'schedule' | 'statement';
type Props = { policyId: string; kind: DocumentKind; title: string; onBack: () => void };

const filename: Record<DocumentKind, string> = {
  certificate: 'Certificate.pdf',
  schedule: 'Schedule.pdf',
  statement: 'Proposal.pdf',
};

export default function PolicyPdfViewer({ policyId, kind, title, onBack }: Props) {
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const url = useMemo(() => `/api/customer/policies/${encodeURIComponent(policyId)}/documents/${kind}`, [policyId, kind]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    fetch(url, { credentials: 'same-origin', cache: 'no-store' })
      .then(async response => {
        if (!response.ok) {
          let message = response.status === 401 ? 'Please sign in again to open this document.' : 'This document could not be loaded.';
          try { const body = await response.json(); if (typeof body?.message === 'string') message = body.message; } catch { /* keep safe fallback */ }
          throw new Error(message);
        }
        if (!response.headers.get('content-type')?.includes('application/pdf')) throw new Error('The server did not return a PDF.');
        return response.blob();
      })
      .then(blob => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch(cause => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'This document could not be loaded.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url]);

  async function sharePdf() {
    setSharing(true);
    setError('');
    try {
      const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Please sign in again to open this document.' : 'This document could not be loaded.');
      const blob = await response.blob();
      const file = new File([blob], filename[kind], { type: 'application/pdf' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title, files: [file] });
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename[kind];
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return;
      setError(cause instanceof Error ? cause.message : 'This document could not be shared.');
    } finally {
      setSharing(false);
    }
  }

  return (
    <section className="policy-pdf-screen" role="dialog" aria-modal="true" aria-label={title}>
      <header className="policy-pdf-header">
        <button type="button" className="policy-pdf-back" onClick={onBack} aria-label="Back to supporting material">←</button>
        <div className="policy-pdf-title-row">
          <h1>{title}</h1>
          <button type="button" className="policy-pdf-share" onClick={() => void sharePdf()} disabled={sharing} aria-label={`Share ${title}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4l7 7-7 7v-4c-5 0-8 2-11 6 0-7 3-11 11-11z"/></svg>
          </button>
        </div>
        <div className="policy-pdf-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
      </header>
      {error && <p className="policy-pdf-error" role="alert">{error}</p>}
      <div className="policy-pdf-frame-wrap" aria-busy={loading}>
        {loading && <p className="policy-pdf-loading" role="status">Preparing your document…</p>}
        {pdfUrl && !error && <iframe className="policy-pdf-frame" src={pdfUrl} title={title} allow="fullscreen" />}
      </div>
    </section>
  );
}
