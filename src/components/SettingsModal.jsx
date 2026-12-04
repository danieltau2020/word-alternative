import { X } from 'lucide-react';
import { useState } from 'react';

const SettingsModal = ({ isOpen, onClose, margins, onSaveMargins }) => {
  const [tempMargins, setTempMargins] = useState(margins);

  if (!isOpen) return null;

  const handleChange = (key, value) => {
    setTempMargins({ ...tempMargins, [key]: parseFloat(value) || 0 });
  };

  const handleSave = () => {
    onSaveMargins(tempMargins);
    onClose();
  };

  const handleReset = () => {
    const defaults = { top: 25.4, bottom: 25.4, left: 25.4, right: 25.4 };
    setTempMargins(defaults);
    onSaveMargins(defaults);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-96">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-800">Page Margins</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Top Margin (mm)
            </label>
            <input
              type="number"
              value={tempMargins.top}
              onChange={(e) => handleChange('top', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              min="0"
              max="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bottom Margin (mm)
            </label>
            <input
              type="number"
              value={tempMargins.bottom}
              onChange={(e) => handleChange('bottom', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              min="0"
              max="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Left Margin (mm)
            </label>
            <input
              type="number"
              value={tempMargins.left}
              onChange={(e) => handleChange('left', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              min="0"
              max="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Right Margin (mm)
            </label>
            <input
              type="number"
              value={tempMargins.right}
              onChange={(e) => handleChange('right', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              min="0"
              max="100"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={handleReset}
            className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded font-medium"
          >
            Reset to Default
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;