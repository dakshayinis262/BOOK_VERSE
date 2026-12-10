import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export function Modal({ open, onClose, title, description, children, maxWidth = 'max-w-md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxWidth} glass-panel rounded-xl border border-white/[0.1] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h3 className="text-base font-semibold text-[#F5F7F6]">{title}</h3>
            {description && <p className="text-xs text-[#94A39C] mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="text-[#94A39C] hover:text-[#F5F7F6] p-1 rounded-md hover:bg-white/[0.05] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
