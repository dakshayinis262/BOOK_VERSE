import React from 'react';
import { cn } from '@/utils/format';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'teal' | 'neutral' | 'amber' | 'rose';
  className?: string;
}

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  const styles = {
    emerald: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/25',
    teal: 'bg-[#14DCC0]/15 text-[#14DCC0] border-[#14DCC0]/25',
    neutral: 'bg-white/[0.05] text-[#94A39C] border-white/[0.08]',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
