import { X } from 'lucide-react';
import { useState, useEffect } from 'react';

const SettingsModal = ({ isOpen, onClose, margins, onSaveMargins, pageNumbers, onSavePageNumbers }) => {
  const [tempMargins, setTempMargins] = useState(margins);
  const [tempPageNumbers, setTempPageNumbers] = useState(pageNumbers);

  // Sync state when modal opens with new props
  useEffect(() => {
    if (isOpen) {
      setTempMargins(margins);
      setTempPageNumbers(pageNumbers);
    }
  }, [isOpen, margins, pageNumbers]);

  if (!isOpen) return null;

  const handleChange = (key, value) => {
    setTempMargins({ ...tempMargins, [key]: parseFloat(value) || 0 });
  };

  const handleSave = () => {
    onSaveMargins(tempMargins);
    onSavePageNumbers(tempPageNumbers);
    onClose();
  };

  const handleReset = () => {
    const defaults = { top: 25.4, bottom: 25.4, left: 25.4, right: 25.4 };
    setTempMargins(defaults);
    setTempPageNumbers({ enabled: false, position: 'bottom-center', startAt: 1 });
    onSaveMargins(defaults);
    onSavePageNumbers({ enabled: false, position: 'bottom-center', startAt: 1 });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-96 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-800">Page Settings</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        {/* Margins Section */}
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Margins (mm)</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Top</label>
              <input
                type="number"
                value={tempMargins.top}
                onChange={(e) => handleChange('top', e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min="0"
                max="100"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Bottom</label>
              <input
                type="number"
                value={tempMargins.bottom}
                onChange={(e) => handleChange('bottom', e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min="0"
                max="100"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Left</label>
              <input
                type="number"
                value={tempMargins.left}
                onChange={(e) => handleChange('left', e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min="0"
                max="100"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Right</label>
              <input
                type="number"
                value={tempMargins.right}
                onChange={(e) => handleChange('right', e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min="0"
                max="100"
              />
            </div>
          </div>
        </div>

        {/* Page Numbers Section */}
        <div className="mb-6 border-t border-gray-200 pt-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Page Numbers</h3>
          
          <label className="flex items-center gap-2 mb-3 cursor-pointer">
            <input
              type="checkbox"
              checked={tempPageNumbers.enabled}
              onChange={(e) => setTempPageNumbers({ ...tempPageNumbers, enabled: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-400"
            />
            <span className="text-sm text-gray-700">Show page numbers in PDF</span>
          </label>

          {tempPageNumbers.enabled && (
            <div className="space-y-3 pl-6">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Position</label>
                <select
                  value={tempPageNumbers.position}
                  onChange={(e) => setTempPageNumbers({ ...tempPageNumbers, position: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                >
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-left">Top Left</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">Start at page</label>
                <input
                  type="number"
                  value={tempPageNumbers.startAt}
                  onChange={(e) => setTempPageNumbers({ ...tempPageNumbers, startAt: parseInt(e.target.value) || 1 })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  min="1"
                  max="999"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded font-medium text-sm"
          >
            Reset to Default
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium text-sm"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;