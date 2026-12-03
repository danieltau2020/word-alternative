import { 
  Bold, Italic, Underline, Strikethrough, Highlighter, 
  List, ListOrdered, AlignLeft, AlignCenter, AlignRight, 
  Heading1, Heading2, Quote, Undo, Redo, FileDown, Save,
  Image as ImageIcon, Table, Plus, Minus, Trash2
} from 'lucide-react';
import { useRef } from 'react';

// Word-style font stacks
const FONTS = [
  { label: 'Calibri', value: 'Calibri' },
  { label: 'Arial', value: 'Arial' },
  { label: 'Times New Roman', value: '"Times New Roman"' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Cambria', value: 'Cambria' },
  { label: 'Verdana', value: 'Verdana' },
  { label: 'Courier New', value: '"Courier New"' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS"' },
  { label: 'Impact', value: 'Impact' },
  { label: 'Comic Sans MS', value: '"Comic Sans MS"' },
];

const SIZES = ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '36', '48', '72'];

const Toolbar = ({ editor, onExport, onSave }) => {
  const fileInputRef = useRef(null);

  if (!editor) return null;

  // Read current textStyle attributes to keep the dropdowns in sync
  const currentFontFamily = editor.getAttributes('textStyle').fontFamily || 'Calibri';
  const rawFontSize = editor.getAttributes('textStyle').fontSize; // e.g. "24px" or null
  const currentFontSize = rawFontSize ? rawFontSize.replace('px', '') : '11';

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        editor.chain().focus().setImage({ src: readerEvent.target.result }).run();
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleFontFamilyChange = (e) => {
    const value = e.target.value;
    if (!value) editor.chain().focus().unsetFontFamily().run();
    else editor.chain().focus().setFontFamily(value).run();
  };

  const handleFontSizeChange = (e) => {
    const value = e.target.value;
    if (!value) editor.chain().focus().unsetFontSize().run();
    else editor.chain().focus().setFontSize(`${value}px`).run();
  };

  const Btn = ({ onClick, isActive, children, title }) => (
    <button
      onClick={onClick}
      title={title}
      className={`p-2 rounded hover:bg-gray-200 transition ${isActive ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
    >
      {children}
    </button>
  );

  const Select = ({ value, onChange, children, className = '' }) => (
    <select
      value={value}
      onChange={onChange}
      className={`border border-gray-300 rounded px-2 py-1 text-sm bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400 ${className}`}
    >
      {children}
    </select>
  );

  return (
    <div className="bg-white border-b border-gray-200 p-2 flex flex-wrap gap-1 items-center sticky top-0 z-10 shadow-sm">
      {/* Font Family + Size (Word style) */}
      <div className="flex gap-2 border-r border-gray-200 pr-2 mr-2">
        <Select value={currentFontFamily} onChange={handleFontFamilyChange} className="w-36">
          <option value="">— Reset —</option>
          {FONTS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
        </Select>
        <Select value={currentFontSize} onChange={handleFontSizeChange} className="w-20">
          <option value="">— Reset —</option>
          {SIZES.map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>

      {/* Undo/Redo */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().undo().run()} title="Undo"><Undo size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().redo().run()} title="Redo"><Redo size={18} /></Btn>
      </div>

      {/* Headings */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })}><Heading1 size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })}><Heading2 size={18} /></Btn>
      </div>

      {/* Text Formatting */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} title="Bold"><Bold size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic"><Italic size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} title="Underline"><Underline size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} title="Strikethrough"><Strikethrough size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleHighlight().run()} isActive={editor.isActive('highlight')} title="Highlight"><Highlighter size={18} /></Btn>
      </div>

      {/* Lists & Quote */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')}><List size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')}><ListOrdered size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')}><Quote size={18} /></Btn>
      </div>

      {/* Alignment */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2">
        <Btn onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })}><AlignLeft size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })}><AlignCenter size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })}><AlignRight size={18} /></Btn>
      </div>

      {/* Image & Table Tools */}
      <div className="flex gap-1 border-r border-gray-200 pr-2 mr-2 items-center">
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
        <Btn onClick={() => fileInputRef.current.click()} title="Insert Image"><ImageIcon size={18} /></Btn>
        <Btn onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert Table"><Table size={18} /></Btn>
        {editor.isActive('table') && (
          <>
            <Btn onClick={() => editor.chain().focus().addRowBefore().run()} title="Add Row Above"><Plus size={18} /></Btn>
            <Btn onClick={() => editor.chain().focus().addColumnBefore().run()} title="Add Col Left"><Plus size={18} className="rotate-90" /></Btn>
            <Btn onClick={() => editor.chain().focus().deleteRow().run()} title="Delete Row"><Minus size={18} /></Btn>
            <Btn onClick={() => editor.chain().focus().deleteColumn().run()} title="Delete Col"><Minus size={18} className="rotate-90" /></Btn>
            <Btn onClick={() => editor.chain().focus().deleteTable().run()} title="Delete Table"><Trash2 size={18} /></Btn>
          </>
        )}
      </div>

      {/* Save & Export */}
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