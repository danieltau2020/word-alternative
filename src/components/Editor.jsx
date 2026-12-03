import { useEditor, EditorContent } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Underline } from '@tiptap/extension-underline';
import { TextAlign } from '@tiptap/extension-text-align';
import { Highlight } from '@tiptap/extension-highlight';
import { Image } from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { TextStyle, FontSize, FontFamily } from '@tiptap/extension-text-style';

import { useEffect, useRef, useState, useCallback } from 'react';
import { saveAs } from 'file-saver';
import htmlToDocx from 'html-to-docx';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import Toolbar from './Toolbar';

// A4 width in CSS pixels (21cm @ 96dpi) used for "fit to width" math
const PAPER_WIDTH_PX = (21 / 2.54) * 96;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const clamp = (v) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(v * 100) / 100));

const Editor = () => {
  const [status, setStatus] = useState('Ready');
  const [zoom, setZoom] = useState(1);
  const scrollRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight,
      Image.configure({ inline: false, allowBase64: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TextStyle,
      FontSize,
      FontFamily,
    ],
    content: '<p>Start typing your document... Your work is automatically saved locally to prevent data loss during outages.</p>',
    onUpdate: ({ editor }) => {
      localStorage.setItem('word-alt-content', editor.getHTML());
      setStatus('Saved locally');
    },
  });

  useEffect(() => {
    if (editor) {
      const savedContent = localStorage.getItem('word-alt-content');
      if (savedContent) editor.commands.setContent(savedContent);
    }
  }, [editor]);

  const zoomIn = useCallback(() => setZoom((z) => clamp(z + 0.1)), []);
  const zoomOut = useCallback(() => setZoom((z) => clamp(z - 0.1)), []);
  const resetZoom = useCallback(() => setZoom(1), []);

  const fitToWidth = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const available = el.clientWidth - 64; // subtract p-8 (32px each side)
    setZoom(clamp(available / PAPER_WIDTH_PX));
  }, []);

  // On first load, auto-shrink to fit small screens (never auto-zoom past 100%)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const available = el.clientWidth - 64;
    if (available < PAPER_WIDTH_PX) {
      setZoom(clamp(Math.min(1, available / PAPER_WIDTH_PX)));
    }
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd + (=/-/0)  ->  zoom in / out / reset
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomIn(); }
      else if (e.key === '-') { e.preventDefault(); zoomOut(); }
      else if (e.key === '0') { e.preventDefault(); resetZoom(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomIn, zoomOut, resetZoom]);

  const handleManualSave = () => {
    if (editor) {
      localStorage.setItem('word-alt-content', editor.getHTML());
      setStatus('Saved locally');
    }
  };

  const handleExport = async () => {
    if (!editor) return;
    setStatus('Generating Word Document...');
    try {
      const html = editor.getHTML();
      const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`;
      const docxBuffer = await htmlToDocx(fullHtml);
      const blob = new Blob([docxBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      });
      saveAs(blob, `document-${new Date().toISOString().slice(0, 10)}.docx`);
      setStatus('Exported successfully');
    } catch (error) {
      console.error(error);
      setStatus('Export failed');
    }
  };

  const pct = Math.round(zoom * 100);

  const ZoomBtn = ({ onClick, title, children }) => (
    <button
      onClick={onClick}
      title={title}
      className="p-1 rounded hover:bg-gray-200 text-gray-600 transition"
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col h-screen">
      <Toolbar editor={editor} onExport={handleExport} onSave={handleManualSave} />

      {/* Editor area — the w-fit wrapper is what gets zoomed */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto p-8 bg-gray-50 flex justify-center"
      >
        <div className="w-fit" style={{ zoom }}>
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Footer / status bar with zoom controls */}
      <div className="bg-white border-t border-gray-200 px-4 py-2 text-xs text-gray-500 flex items-center justify-between gap-3 flex-wrap">
        <span>Status: {status}</span>

        <div className="flex items-center gap-1">
          <ZoomBtn onClick={zoomOut} title="Zoom out (Ctrl -)"><ZoomOut size={14} /></ZoomBtn>
          <button
            onClick={resetZoom}
            title="Reset to 100% (Ctrl 0)"
            className="px-2 py-0.5 rounded hover:bg-gray-200 text-gray-700 font-medium tabular-nums min-w-[3rem] text-center"
          >
            {pct}%
          </button>
          <ZoomBtn onClick={zoomIn} title="Zoom in (Ctrl +)"><ZoomIn size={14} /></ZoomBtn>
          <ZoomBtn onClick={fitToWidth} title="Fit page to window"><Maximize2 size={14} /></ZoomBtn>
        </div>

        <span>Word Alternative v1.3 | Offline-Ready</span>
      </div>
    </div>
  );
};

export default Editor;