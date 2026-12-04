import { useEffect, useRef, useState, useCallback } from 'react';
import { measurePagination, pageAtOffset } from '../utils/pdfPrint';

const MM_TO_PX = 96 / 25.4;
const SCROLL_PAD = 32;

export function usePageCounter(editor, scrollRef, margins, zoom) {
  const [info, setInfo] = useState({ current: 1, total: 1 });

  const pagRef = useRef(null);
  const marginsRef = useRef(margins);
  const zoomRef = useRef(zoom);
  marginsRef.current = margins;
  zoomRef.current = zoom;

  const updateCurrent = useCallback(() => {
    const pag = pagRef.current;
    const el = scrollRef.current;
    
    if (!el) return;
    if (!pag) {
      setInfo({ current: 1, total: 1 });
      return;
    }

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
      console.log('Measuring pagination...');
      const pag = await measurePagination(html, marginsRef.current);
      pagRef.current = pag;
      console.log(`Pagination: ${pag.total} pages`);
      updateCurrent();
    } catch (e) {
      console.error('Pagination error:', e);
    }
  }, [editor, updateCurrent]);

  // Re-measure when content changes
  useEffect(() => {
    if (!editor) return;
    let t;
    const debounced = () => {
      clearTimeout(t);
      t = setTimeout(refreshPagination, 500);
    };
    editor.on('update', debounced);
    editor.on('transaction', debounced);
    refreshPagination();
    return () => {
      clearTimeout(t);
      editor.off('update', debounced);
      editor.off('transaction', debounced);
    };
  }, [editor, refreshPagination]);

  // Re-measure when margins change
  useEffect(() => {
    refreshPagination();
  }, [margins, refreshPagination]);

  // Update current page on scroll/resize/zoom
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    
    let raf;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateCurrent);
    };
    
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [scrollRef, updateCurrent]);

  useEffect(() => {
    updateCurrent();
  }, [zoom, updateCurrent]);

  return info;
}