import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from '@/utils/format';

interface BookCoverProps {
  src?: string;
  title: string;
  author: string;
  category?: string;
  className?: string;
}

export function BookCover({ src, title, author, category, className }: BookCoverProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex flex-col justify-between p-4 bg-gradient-to-br from-[#0E1714] via-[#09120F] to-[#050807] border border-white/[0.08] overflow-hidden select-none',
          className
        )}
      >
        <div className="absolute inset-0 tech-grid-dense opacity-60" />
        <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-[#10B981]/15 blur-2xl" />
        <div className="relative z-10 flex items-center justify-between">
          <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#14DCC0] truncate max-w-[80%]">
            {category || 'BookVerse'}
          </span>
          <BookOpen className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
        </div>
        <div className="relative z-10 my-auto py-2">
          <p className="text-sm font-semibold text-[#F5F7F6] leading-snug line-clamp-3">{title}</p>
        </div>
        <div className="relative z-10 pt-2 border-t border-white/[0.08]">
          <p className="text-[11px] text-[#94A39C] truncate">{author}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[#0A100E]', className)}>
      <img
        src={src}
        alt={title}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050807]/70 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
