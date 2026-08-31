import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  title: string;
  itemName?: string;
  itemType?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  title,
  itemName,
  itemType = 'item',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-sm overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-red-700">
            <div className="w-8 h-8 rounded-xl bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <h3 className="font-bold text-sm text-[#2D2424]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#8C8279] hover:text-[#2D2424] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs text-[#8C8279] leading-relaxed">
            Are you sure you want to delete this {itemType}?
            {itemName && (
              <span className="block mt-1 font-semibold text-[#2D2424] p-2 bg-white rounded-xl border border-[#E5E1DA] truncate">
                "{itemName}"
              </span>
            )}
          </p>
          <p className="text-[11px] text-[#8C8279]">
            This action will safely remove the record from your local Arleigh OS database.
          </p>
        </div>

        <div className="p-4 border-t border-[#E5E1DA] bg-white flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#8C8279] hover:bg-[#FAF9F6] border border-[#E5E1DA] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 active:scale-95 transition-all shadow-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Permanently</span>
          </button>
        </div>
      </div>
    </div>
  );
};
