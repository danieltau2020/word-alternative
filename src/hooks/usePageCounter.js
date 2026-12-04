import { useEffect, useRef, useState, useCallback } from 'react';
import { measurePagination, pageAtOffset } from '../utils/pdfPrint';

const MM_TO_PX = 96 / 25.4;
const SCROLL_PAD = 32; // the p-8 (2rem) on the scroll container

/**
 * Returns { current, total } tracking the page under the viewport centre,
 * using the SAME greedy block-packing as the PDF export. Zoom-correct.
 */
export function usePageCounter(editor, scrollRef, margins, zoom) {
  const [info, setInfo] = useState({ current: 1, total: 1 });

  const pagRef     = useRef(null);
  const marginsRef = useRef(margins);
  const zoomRef    = useRef(zoom);
  marginsRef.current = margins;
  zoomRef.current    = zoom;

  const updateCurrent = useCallback(() => {
    const pag = pagRef.current;
    const el  = scrollRef.current;
    if (!pag || !el) { setInfo({ current: 1, total: pag ? pag.total : 1 }); return; }
    const zf = (zoomRef.current || 100) / 100;
    const contentTopVisual = SCROLL_PAD + (marginsRef.current.top * MM_TO_PX) * zf;
    const centerVisual = el.scrollTop + el.clientHeight / 2;
    let y = (centerVisual - contentTopVisual) / zf;
    if (y < 0) y = 0;
    const page = pageAtOffset(pag, y);
    setInfo({ current: page + 1, total: pag.total });
  }, [scrollRef]);

  const refreshPagination = useCallback(async () => {
    if (!editor) return;
    try {
      const html = editor.getHTML();
      const pag = await measurePagination(html, marginsRef.current);
      pagRef.current = pag;
      updateCurrent();
    } catch (e) {
      console.error('Pagination error:', e);
    }
  }, [editor, updateCurrent]);

  // Debounced re-measure when content changes
  useEffect(() => {
    if (!editor) return;
    let t;
    const debounced = () => { clearTimeout(t); t = setTimeout(refreshPagination, 300); };
    editor.on('update', debounced);
    editor.on('transaction', debounced);
    refreshPagination(); // initial
    return () => { clearTimeout(t); editor.off('update', debounced); editor.off('transaction', debounced); };
  }, [editor, refreshPagination]);

  // Re-measure when margins change (page height changes)
  useEffect(() => { refreshPagination(); }, [margins, refreshPagination]);

  // Re-map current page on scroll / zoom / resize (no re-measure needed)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let raf;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateCurrent); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [scrollRef, updateCurrent]);

  useEffect(() => { updateCurrent(); }, [zoom, updateCurrent]);

  return info;
}