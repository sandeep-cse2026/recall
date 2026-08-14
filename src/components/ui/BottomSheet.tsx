import React, { useEffect, useRef } from 'react';
import { Pin, Copy, Trash2, Edit3, Download, RotateCcw, AlertOctagon, FileCode, X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  note: {
    id: string;
    title?: string;
    pinned: boolean;
    deleted: boolean;
  };
  onRename?: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  onExportMd: () => void;
  onExportHtml?: () => void;
  onDelete: () => void;
  onRestore?: () => void;
  onDeletePermanent?: () => void;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  note,
  onRename,
  onPin,
  onDuplicate,
  onExportMd,
  onExportHtml,
  onDelete,
  onRestore,
  onDeletePermanent,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-xs animate-in fade-in duration-150 sm:hidden">
      {/* Backdrop tap to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Sheet Container */}
      <div
        ref={sheetRef}
        className="w-full bg-white dark:bg-[#1c1917] border-t border-[#e7e5e4] dark:border-[#262626] rounded-t-2xl shadow-2xl p-4 animate-in slide-in-from-bottom duration-200"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Drag handle bar */}
        <div className="flex flex-col items-center mb-3">
          <div className="w-10 h-1 bg-[#d6d3d1] dark:bg-[#3f3f46] rounded-full mb-2" />
          <div className="flex items-center justify-between w-full px-1">
            <h3 className="text-sm font-semibold text-[#1c1917] dark:text-[#fafaf9] truncate pr-2">
              {note.title || 'Note Actions'}
            </h3>
            <button
              onClick={onClose}
              className="p-1 text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Actions list with comfortable >=48px touch targets */}
        <div className="space-y-1 text-sm font-medium">
          {note.deleted ? (
            <>
              {onRestore && (
                <button
                  onClick={() => {
                    onRestore();
                    onClose();
                  }}
                  className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
                >
                  <RotateCcw className="w-5 h-5 text-blue-500" />
                  <span>Restore Note</span>
                </button>
              )}
              {onDeletePermanent && (
                <button
                  onClick={() => {
                    onDeletePermanent();
                    onClose();
                  }}
                  className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors"
                >
                  <AlertOctagon className="w-5 h-5" />
                  <span>Delete Permanently</span>
                </button>
              )}
            </>
          ) : (
            <>
              {onRename && (
                <button
                  onClick={() => {
                    onRename();
                    onClose();
                  }}
                  className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
                >
                  <Edit3 className="w-5 h-5 text-[#78716c] dark:text-[#a8a29e]" />
                  <span>Rename Note</span>
                </button>
              )}

              <button
                onClick={() => {
                  onPin();
                  onClose();
                }}
                className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
              >
                <Pin className="w-5 h-5 text-amber-500" />
                <span>{note.pinned ? 'Unpin Note' : 'Pin Note'}</span>
              </button>

              <button
                onClick={() => {
                  onDuplicate();
                  onClose();
                }}
                className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
              >
                <Copy className="w-5 h-5 text-blue-500" />
                <span>Duplicate Note</span>
              </button>

              <button
                onClick={() => {
                  onExportMd();
                  onClose();
                }}
                className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
              >
                <Download className="w-5 h-5 text-emerald-500" />
                <span>Export as Markdown (.md)</span>
              </button>

              {onExportHtml && (
                <button
                  onClick={() => {
                    onExportHtml();
                    onClose();
                  }}
                  className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-[#f5f5f4] dark:hover:bg-[#262626] text-[#1c1917] dark:text-[#fafaf9] transition-colors"
                >
                  <FileCode className="w-5 h-5 text-purple-500" />
                  <span>Export as HTML (.html)</span>
                </button>
              )}

              <div className="my-1 border-t border-[#e7e5e4] dark:border-[#262626]" />

              <button
                onClick={() => {
                  onDelete();
                  onClose();
                }}
                className="w-full h-12 flex items-center space-x-3 px-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
                <span>Move to Trash</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
