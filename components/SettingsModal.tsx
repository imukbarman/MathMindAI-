import React from 'react';
import { X, Hash } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  precision: number;
  setPrecision: (val: number) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, precision, setPrecision }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl animate-fade-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            Settings
          </h2>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div>
            <label className="flex items-center gap-2 text-slate-200 font-medium mb-2">
              <Hash className="w-4 h-4 text-indigo-400" /> Decimal Precision
            </label>
            <p className="text-xs text-slate-400 mb-4">
              Control the number of decimal places for numerical answers (0-12).
            </p>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="0" 
                max="12" 
                value={precision} 
                onChange={(e) => setPrecision(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <span className="w-10 text-center font-mono text-lg text-white bg-slate-800 rounded py-1 border border-slate-700">
                {precision}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
      <div className="fixed inset-0 -z-10" onClick={onClose}></div>
    </div>
  );
};

export default SettingsModal;