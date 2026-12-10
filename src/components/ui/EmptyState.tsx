import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass-panel rounded-xl p-10 text-center flex flex-col items-center justify-center border border-dashed border-white/[0.1]">
      <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-[#10B981]" />
      </div>
      <h3 className="text-base font-semibold text-[#F5F7F6]">{title}</h3>
      <p className="text-sm text-[#94A39C] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
