import React from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: '⌘ + N', label: 'Create New Note' },
    { key: '⌘ + K', label: 'Focus Quick Search' },
    { key: '⌘ + P', label: 'Open Command Palette' },
    { key: '⌘ + Shift + P', label: 'Toggle Preview Mode' },
    { key: '⌘ + Shift + D', label: 'Duplicate Active Note' },
    { key: '⌘ + Shift + F', label: 'Toggle Sidebar' },
    { key: '⌘ + /', label: 'Show Keyboard Shortcuts' },
    { key: '⌘ + B', label: 'Bold Selection (**bold**)' },
    { key: '⌘ + I', label: 'Italic Selection (*italic*)' },
    { key: '⌘ + E', label: 'Inline Code (`code`)' },
    { key: 'Tab', label: 'Indent 2 spaces' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100">
      <div
        className="w-full max-w-md bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden text-[#1c1917] dark:text-[#fafaf9] max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0">
          <h2 className="text-base font-semibold">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto flex-1 text-xs">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between py-1.5 border-b border-[#f5f5f4] dark:border-[#262626] last:border-0"
            >
              <span className="text-[#78716c] dark:text-[#a8a29e] font-medium">{s.label}</span>
              <kbd className="px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1c1917] dark:text-[#fafaf9] bg-[#f5f5f4] dark:bg-[#262626] rounded-md border border-[#e7e5e4] dark:border-[#3f3f46] shadow-2xs">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="p-3.5 bg-[#f5f5f4] dark:bg-[#262626]/50 border-t border-[#e7e5e4] dark:border-[#262626] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 bg-[#1c1917] hover:bg-[#333] dark:bg-[#fafaf9] dark:hover:bg-[#e7e5e4] text-white dark:text-[#1c1917] rounded-xl font-semibold text-xs transition-colors shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
