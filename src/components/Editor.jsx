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
import { TextStyle, FontSize, FontFamily, Color } from '@tiptap/extension-text-style';

import { useEffect, useState, useRef, useCallback } from 'react';
import { saveAs } from 'file-saver';
import htmlToDocx from 'html-to-docx';
import mammoth from 'mammoth';
import { ZoomIn, ZoomOut, Maximize2, RotateCcw } from 'lucide-react';
import Toolbar from './Toolbar';
import SettingsModal from './SettingsModal';
import { paginateAndPrint } from '../utils/pdfPrint';
import { usePageCounter } from '../hooks/usePageCounter';

const PAPER_WIDTH_PX = 794;
const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const STEP = 10;
const MM_TO_PX = 3.78;

const clamp = (n) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, n));

const DEFAULT_MARGINS = { top: 25.4, bottom: 25.4, left: 25.4, right: 25.4 };
const DEFAULT_PAGE_NUMBERS = { enabled: false, position: 'bottom-center', startAt: 1 };

const Editor = () => {
  const [status, setStatus] = useState('Ready');
  const [zoom, setZoom] = useState(() => {
    const saved = parseInt(localStorage.getItem('word-alt-zoom'), 10);
    return Number.isFinite(saved) ? clamp(saved) : 100;
  });
  const [margins, setMargins] = useState(() => {
    const saved = localStorage.getItem('word-alt-margins');
    return saved ? JSON.parse(saved) : DEFAULT_MARGINS;
  });
  const [pageNumbers, setPageNumbers] = useState(() => {
    const saved = localStorage.getItem('word-alt-page-numbers');
    return saved ? JSON.parse(saved) : DEFAULT_PAGE_NUMBERS;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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
      Color,
    ],
    content: '<p>Start typing your document... Your work is automatically saved locally to prevent data loss during outages.</p>',
    onUpdate: ({ editor }) => {
      localStorage.setItem('word-alt-content', editor.getHTML());
      setStatus('Saved locally');
    },
  });

  const pageInfo = usePageCounter(editor, scrollRef, margins, zoom);

  useEffect(() => {
    if (editor) {
      const savedContent = localStorage.getItem('word-alt-content');
      if (savedContent) editor.commands.setContent(savedContent);
    }
  }, [editor]);

  useEffect(() => { localStorage.setItem('word-alt-zoom', String(zoom)); }, [zoom]);
  useEffect(() => { localStorage.setItem('word-alt-margins', JSON.stringify(margins)); }, [margins]);
  useEffect(() => { localStorage.setItem('word-alt-page-numbers', JSON.stringify(pageNumbers)); }, [pageNumbers]);

  const zoomIn = useCallback(() => setZoom((z) => clamp(z + STEP)), []);
  const zoomOut = useCallback(() => setZoom((z) => clamp(z - STEP)), []);
  const zoomReset = useCallback(() => setZoom(100), []);

  const fitToWidth = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const available = container.clientWidth - 64;
    const next = Math.round((available / PAPER_WIDTH_PX) * 100);
    setZoom(clamp(next));
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomIn(); }
      else if (e.key === '-') { e.preventDefault(); zoomOut(); }
      else if (e.key === '0') { e.preventDefault(); zoomReset(); }
      else if (e.key === '1') { e.preventDefault(); fitToWidth(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomIn, zoomOut, zoomReset, fitToWidth]);

  const handleNewDocument = () => {
    if (window.confirm('Are you sure you want to create a new document? Unsaved changes will be lost.')) {
      localStorage.removeItem('word-alt-content');
      if (editor) {
        editor.commands.setContent('<p>Start typing your document... Your work is automatically saved locally to prevent data loss during outages.</p>');
      }
      setStatus('New document created');
    }
  };

  const handleOpenDocx = async (file) => {
    setStatus('Opening document...');
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const html = result.value;
      if (editor) {
        editor.commands.setContent(html);
        localStorage.setItem('word-alt-content', html);
      }
      setStatus(`Opened: ${file.name}`);
    } catch (error) {
      console.error(error);
      setStatus('Failed to open document');
    }
  };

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

 const handleExportPdf = async () => {
  if (!editor) return;
  setStatus('Preparing PDF...');
  try {
    console.log('PDF export started');
    
    // Remove Netlify badge before printing
    const removeNetlifyBadge = () => {
      const selectors = [
        'div[style*="position: fixed"][style*="bottom"]',
        'div[style*="position:fixed"][style*="bottom"]',
        'div[style*="position: absolute"][style*="bottom"]',
        'div[style*="position:absolute"][style*="bottom"]',
        'a[href*="netlify.com"]',
        'img[alt*="Netlify"]',
        '[class*="netlify"]',
        '[id*="netlify"]'
      ];
      
      selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => {
          if (el.textContent?.includes('Netlify') || 
              el.href?.includes('netlify.com') ||
              el.alt?.includes('Netlify')) {
            el.style.display = 'none';
            console.log('Removed Netlify badge:', el);
          }
        });
      });
    };
    
    removeNetlifyBadge();
    
    await paginateAndPrint({ 
      html: editor.getHTML(), 
      margins, 
      pageNumbers 
    });
    setStatus('PDF ready');
  } catch (error) {
    console.error('PDF export failed:', error);
    setStatus('PDF export failed');
  }
};

  const handleSaveMargins = (newMargins) => { 
    setMargins(newMargins); 
    setStatus('Margins updated'); 
  };
  
  const handleSavePageNumbers = (newPageNumbers) => {
    setPageNumbers(newPageNumbers);
    setStatus(newPageNumbers.enabled ? 'Page numbers enabled' : 'Page numbers disabled');
  };

  const ZoomBtn = ({ onClick, children, title, disabled }) => (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className="p-1.5 rounded hover:bg-gray-200 transition disabled:opacity-30 disabled:pointer-events-none text-gray-600"
    >
      {children}
    </button>
  );

  const paddingStyle = {
    paddingTop: `${margins.top * MM_TO_PX}px`,
    paddingBottom: `${margins.bottom * MM_TO_PX}px`,
    paddingLeft: `${margins.left * MM_TO_PX}px`,
    paddingRight: `${margins.right * MM_TO_PX}px`,
  };

  return (
    <div className="app-root flex flex-col h-screen">
      <div className="app-toolbar">
        <Toolbar
          editor={editor}
          onExport={handleExport}
          onSave={handleManualSave}
          onNew={handleNewDocument}
          onOpenDocx={handleOpenDocx}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onExportPdf={handleExportPdf}
        />
      </div>

      <div
        ref={scrollRef}
        className="app-scroll-area flex-1 overflow-auto p-8 bg-gray-50 flex justify-center"
      >
        <div className="app-zoom-wrapper" style={{ zoom: zoom / 100, display: 'inline-block' }}>
          <div className="app-paper bg-white shadow-lg rounded-lg" style={paddingStyle}>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      <div className="app-footer bg-white border-t border-gray-200 px-4 py-2 text-xs text-gray-500 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="whitespace-nowrap">Status: {status}</span>
          <span className="whitespace-nowrap font-medium text-gray-700">
            Page {pageInfo.current} of {pageInfo.total}
          </span>
        </div>

        <div className="app-zoom-bar flex items-center gap-1 border-x border-gray-200 px-3">
          <ZoomBtn onClick={zoomOut} title="Zoom out (Ctrl -)" disabled={zoom <= MIN_ZOOM}><ZoomOut size={16} /></ZoomBtn>
          <button onClick={zoomReset} title="Reset to 100% (Ctrl 0)" className="w-14 text-center font-mono text-gray-700 hover:bg-gray-100 rounded py-1">{zoom}%</button>
          <ZoomBtn onClick={zoomIn} title="Zoom in (Ctrl +)" disabled={zoom >= MAX_ZOOM}><ZoomIn size={16} /></ZoomBtn>
          <ZoomBtn onClick={fitToWidth} title="Fit to width (Ctrl 1)"><Maximize2 size={16} /></ZoomBtn>
          <ZoomBtn onClick={zoomReset} title="Reset zoom"><RotateCcw size={16} /></ZoomBtn>
        </div>

        <span className="whitespace-nowrap">Word Alternative v1.9 | Offline‑Ready</span>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        margins={margins}
        onSaveMargins={handleSaveMargins}
        pageNumbers={pageNumbers}
        onSavePageNumbers={handleSavePageNumbers}
      />
    </div>
  );
};

export default Editor;