'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import BackgroundArtwork from '@/components/BackgroundArtwork';
import LoadingOverlay from '@/components/LoadingOverlay';

type DocumentKind = 'certificate' | 'schedule' | 'statement';
type Props = { policyId: string; kind: DocumentKind; title: string; onBack: () => void };

const filename: Record<DocumentKind, string> = {
  certificate: 'Certificate.pdf',
  schedule: 'Schedule.pdf',
  statement: 'Proposal.pdf',
};
GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';

export default function PolicyPdfViewer({ policyId, kind, title, onBack }: Props) {
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pagesReady, setPagesReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [documentPdf, setDocumentPdf] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const screenRef = useRef<HTMLElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const pdfPromise = useRef<Promise<PDFDocumentProxy> | null>(null);
  const destroyTimer = useRef<number | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const zoomRef = useRef(1);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  const url = useMemo(() => `/api/customer/policies/${encodeURIComponent(policyId)}/documents/${kind}`, [policyId, kind]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => { document.body.style.overflow = previous; window.cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!pdfPromise.current) {
      pdfPromise.current = fetch(url, { credentials: 'same-origin', cache: 'no-store' })
        .then(async response => {
          if (!response.ok) {
            let message = response.status === 401 ? 'Please sign in again to open this document.' : 'This document could not be loaded.';
            try { const body = await response.json(); if (typeof body?.message === 'string') message = body.message; } catch { /* keep the safe fallback */ }
            throw new Error(message);
          }
          if (!response.headers.get('content-type')?.includes('application/pdf')) throw new Error('The server did not return a PDF.');
          return response.arrayBuffer();
        })
        .then(buffer => getDocument({ data: new Uint8Array(buffer.slice(0)) }).promise);
    }
    pdfPromise.current
      .then(pdf => {
        if (cancelled) return;
        setDocumentPdf(pdf);
        setPageCount(pdf.numPages);
        setLoading(false);
      })
      .catch(cause => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'This document could not be loaded.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    if (destroyTimer.current !== null) window.clearTimeout(destroyTimer.current);
    return () => {
      destroyTimer.current = window.setTimeout(() => {
        pdfPromise.current?.then(pdf => pdf.destroy()).catch(() => {});
      }, 500);
    };
  }, []);

  useEffect(() => {
    const node = screenRef.current;
    if (!node) return;
    const measure = () => {
      const available = node.clientWidth || window.visualViewport?.width || window.innerWidth;
      setPageWidth(Math.max(1, Math.floor(available - 56)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted]);

  useEffect(() => {
    const node = viewerRef.current;
    if (!node) return;
    const distance = (touches: TouchList) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const start = (event: TouchEvent) => {
      if (event.touches.length === 2) pinch.current = { distance: distance(event.touches), zoom: zoomRef.current };
    };
    const move = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !pinch.current) return;
      event.preventDefault();
      const factor = distance(event.touches) / Math.max(1, pinch.current.distance);
      setZoom(Math.max(1, Math.min(3, pinch.current.zoom * factor)));
    };
    const end = (event: TouchEvent) => { if (event.touches.length < 2) pinch.current = null; };
    node.addEventListener('touchstart', start, { passive: true });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', end, { passive: true });
    node.addEventListener('touchcancel', end, { passive: true });
    return () => {
      node.removeEventListener('touchstart', start);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', end);
      node.removeEventListener('touchcancel', end);
    };
  }, [mounted, loading]);

  useEffect(() => {
    if (!documentPdf || !pageCount || !pageWidth) return;
    let cancelled = false;
    const tasks: RenderTask[] = [];
    async function drawPages() {
      for (let index = 0; index < pageCount; index += 1) {
        const canvas = pageRefs.current[index];
        if (!canvas) throw new Error(`PDF page ${index + 1} could not be prepared.`);
        const page = await documentPdf!.getPage(index + 1);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        const scale = (pageWidth * zoom) / base.width;
        const viewport = page.getViewport({ scale });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.ceil(viewport.width * ratio);
        canvas.height = Math.ceil(viewport.height * ratio);
        canvas.style.width = `${Math.ceil(viewport.width)}px`;
        canvas.style.height = `${Math.ceil(viewport.height)}px`;
        const context = canvas.getContext('2d');
        if (!context) throw new Error(`PDF page ${index + 1} could not be drawn on this device.`);
        const task = page.render({ canvasContext: context, viewport: page.getViewport({ scale: scale * ratio }) });
        tasks.push(task);
        await task.promise;
        if (cancelled) return;
      }
      if (!cancelled) setPagesReady(true);
    }
    void drawPages().catch(cause => {
      if (cancelled) return;
      console.error('[policy-pdf-viewer] PDF page render failed', cause);
      setError(cause instanceof Error ? cause.message : 'This document could not be displayed.');
      setLoading(false);
    });
    return () => { cancelled = true; tasks.forEach(task => task.cancel()); };
  }, [documentPdf, pageCount, pageWidth, zoom]);

  async function sharePdf() {
    setSharing(true);
    try {
      const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Please sign in again to open this document.' : 'This document could not be loaded.');
      const file = new File([await response.blob()], filename[kind], { type: 'application/pdf' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title, files: [file] });
      } else {
        const objectUrl = URL.createObjectURL(file);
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
    } finally { setSharing(false); }
  }

  if (!mounted) return null;
  return createPortal(
    <section ref={screenRef} className="policy-pdf-screen" role="dialog" aria-modal="true" aria-label={title}>
      <BackgroundArtwork className="policy-pdf-background" />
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
      {error && !loading && <p className="policy-pdf-error" role="alert">{error}</p>}
      {documentPdf && !error && <div ref={viewerRef} className={`policy-pdf-frame-wrap${pagesReady ? '' : ' is-rendering'}`} aria-label={`${title} pages; pinch to zoom`}>
        {Array.from({ length: pageCount }, (_, index) => (
          <div className="policy-pdf-page" key={`${policyId}-${kind}-${index + 1}`} style={{ width: pageWidth ? `${Math.ceil(pageWidth * zoom)}px` : '100%' }}>
            <canvas ref={element => { pageRefs.current[index] = element; }} aria-label={`Page ${index + 1} of ${pageCount}`} />
          </div>
        ))}
      </div>}
      {!error && (loading || (documentPdf && !pagesReady)) && <><div className="policy-pdf-loader-shade"/><LoadingOverlay centered/></>}
    </section>,
    document.body,
  );
}
