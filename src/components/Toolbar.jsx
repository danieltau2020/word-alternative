import { 
  Bold, Italic, Underline, Strikethrough, Highlighter, 
  List, ListOrdered, AlignLeft, AlignCenter, AlignRight, 
  Heading1, Heading2, Quote, Undo, Redo, FileDown, Save 
} from 'lucide-react';

const Toolbar = ({ editor, onExport, onSave }) => {
  if (!editor) return null;

  const Btn = ({ onClick, isActive, children, title }) => (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded hover:bg-gray-200 transition ${isActive ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
    >
      {children}
    </button>
  );

  return (
    <div className="bg-white border-b border-gray-200 p-2 flex flex-wrap gap-1 sticky top-0 z-10 shadow-sm">
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().undo().run()} title="Undo"><Undo size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().redo().run()} title="Redo"><Redo size={18} /></Btn>
      </div>

      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })}><Heading1 size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })}><Heading2 size={18} /></Btn>
      </div>

      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} title="Bold"><Bold size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic"><Italic size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} title="Underline"><Underline size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} title="Strikethrough"><Strikethrough size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleHighlight().run()} isActive={editor.isActive('highlight')} title="Highlight"><Highlighter size={18} /></Btn>
      </div>

      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')}><List size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')}><ListOrdered size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')}><Quote size={18} /></Btn>
      </div>

      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })}><AlignLeft size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })}><AlignCenter size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })}><AlignRight size={18} /></Btn>
      </div>

      <div className="flex gap-1 ml-auto">
        <button onClick={onSave} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm font-medium">
          <Save size={16} /> Local Save
        </button>
        <button onClick={onExport} className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium">
          <FileDown size={16} /> Export .docx
        </button>
      </div>
    </div>
  );
};

export default Toolbar;