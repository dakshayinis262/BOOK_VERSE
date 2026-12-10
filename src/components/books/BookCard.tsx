import React from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Heart, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { BookCover } from '@/components/books/BookCover';
import type { Book } from '@/types';
import { cn } from '@/utils/format';

interface BookCardProps {
  book: Book;
  inWishlist?: boolean;
  onToggleWishlist?: (bookId: string) => void;
  inCompare?: boolean;
  onToggleCompare?: (bookId: string) => void;
  basePath?: string;
}

export function BookCard({
  book,
  inWishlist = false,
  onToggleWishlist,
  inCompare = false,
  onToggleCompare,
  basePath = '/books',
}: BookCardProps) {
  const available = book.available_copies > 0;

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist?.(book.id);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleCompare?.(book.id);
  };

  return (
    <Link
      to={`${basePath}/${book.id}`}
      className="group glass-panel-hover rounded-xl overflow-hidden flex flex-col h-full"
    >
      <div className="relative h-52 w-full">
        <BookCover
          src={book.cover_url}
          title={book.title}
          author={book.author}
          category={book.category}
          className="w-full h-full"
        />
        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
          {onToggleCompare && (
            <button
              type="button"
              onClick={handleCompare}
              aria-label={inCompare ? 'Remove from comparison' : 'Compare book'}
              className={cn(
                'p-2 rounded-lg backdrop-blur-md border transition-colors cursor-pointer',
                inCompare
                  ? 'bg-[#14DCC0]/20 border-[#14DCC0]/50 text-[#14DCC0]'
                  : 'bg-[#050807]/70 border-white/[0.1] text-[#94A39C] hover:text-[#F5F7F6]'
              )}
            >
              <GitCompareArrows className="w-4 h-4" />
            </button>
          )}
          {onToggleWishlist && (
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              className={cn(
                'p-2 rounded-lg backdrop-blur-md border transition-colors cursor-pointer',
                inWishlist
                  ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#14DCC0]'
                  : 'bg-[#050807]/70 border-white/[0.1] text-[#94A39C] hover:text-[#F5F7F6]'
              )}
            >
              <Heart className={cn('w-4 h-4', inWishlist && 'fill-current')} />
            </button>
          )}
        </div>
        <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5">
          <Badge variant={available ? 'emerald' : 'rose'}>
            {available ? `${book.available_copies} Available` : 'Checked Out'}
          </Badge>
          {book.difficulty && <Badge variant="neutral">{book.difficulty}</Badge>}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#14DCC0] mb-1">
          {book.category}
        </span>
        <h3 className="text-sm font-semibold text-[#F5F7F6] group-hover:text-[#14DCC0] transition-colors line-clamp-2 leading-snug">
          {book.title}
        </h3>
        <p className="text-xs text-[#94A39C] mt-1 truncate">{book.author}</p>

        <div className="mt-auto pt-3 flex items-center justify-between border-t border-white/[0.06] text-xs">
          <div className="flex items-center gap-1 text-[#F5F7F6]">
            <Star className="w-3.5 h-3.5 text-[#10B981] fill-[#10B981]" />
            {book.total_reviews > 0 || book.average_rating > 0 ? (
              <>
                <span className="font-medium">{book.average_rating.toFixed(1)}</span>
                <span className="text-[#94A39C]">({book.total_reviews})</span>
              </>
            ) : (
              <span className="text-[#94A39C] text-[11px]">No ratings yet</span>
            )}
          </div>
          <span className="text-[#94A39C] font-mono-tech text-[11px]">{book.published_year}</span>
        </div>
      </div>
    </Link>
  );
}
