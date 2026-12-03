import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { useEffect, useState } from 'react';
import { saveAs } from 'file-saver';
import htmlToDocx from 'html-to-docx';
import Toolbar from './Toolbar';

const Editor = () => {
  const [status, setStatus] = useState('Ready');

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ 
        types: ['heading', 'paragraph'] 
      }),
      Highlight,
      Image.configure({
        inline: false,
        allowBase64: true, // Crucial for offline/local saving
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: '<p>Start typing your document... Your work is automatically saved locally to prevent data loss during outages.</p>',
    onUpdate: ({ editor }) => {
      // Auto-save to LocalStorage on every keystroke
      localStorage.setItem('word-alt-content', editor.getHTML());
      setStatus('Saved locally');
    },
  });

  // Load content from LocalStorage on mount
  useEffect(() => {
    if (editor) {
      const savedContent = localStorage.getItem('word-alt-content');
      if (savedContent) {
        editor.commands.setContent(savedContent);
      }
    }
  }, [editor]);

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
      // Wrap in basic HTML structure for better Word compatibility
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

  return (
    <div className="flex flex-col h-screen">
      <Toolbar editor={editor} onExport={handleExport} onSave={handleManualSave} />
      
      {/* Editor Area with A4 Paper Simulation */}
      <div className="flex-1 overflow-auto p-8 bg-gray-50 flex justify-center">
        <EditorContent editor={editor} />
      </div>
      
      {/* Footer Status Bar */}
      <div className="bg-white border-t border-gray-200 px-4 py-2 text-xs text-gray-500 flex justify-between">
        <span>Status: {status}</span>
        <span>Word Alternative v1.1 | Offline-Ready</span>
      </div>
    </div>
  );
};

export default Editor;