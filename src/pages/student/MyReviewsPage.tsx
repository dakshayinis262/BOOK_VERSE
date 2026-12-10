import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { reviewService } from '@/services/reviews/reviewService';
import { formatDate } from '@/utils/format';
import type { BookReview } from '@/types';

export function MyReviewsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    reviewService.getMyReviews(user.id).then((res) => {
      setReviews(res.data ?? []);
      setLoading(false);
    });
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!user) return;
    const res = await reviewService.deleteReview(id, user.id);
    if (res.error) {
      toast({ type: 'error', title: 'Could not delete review', description: res.error });
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== id));
    toast({ type: 'info', title: 'Review deleted' });
  };

  return (
    <DashboardLayout title="My Reviews" subtitle="Manage the book ratings and reviews you have shared.">
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews written yet"
          description="Open any book in the catalog to rate it and share your takeaways."
          action={
            <Link to="/discover">
              <Button size="sm">Explore Books</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="glass-panel rounded-xl p-5 flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <Link
                    to={`/books/${rev.book_id}`}
                    className="text-sm font-semibold text-[#F5F7F6] hover:text-[#14DCC0]"
                  >
                    {rev.book?.title || 'Book Review'}
                  </Link>
                  <Badge variant="emerald">{rev.rating} ★</Badge>
                </div>
                <p className="text-xs text-[#94A39C]">{formatDate(rev.created_at)}</p>
                <p className="text-sm text-[#F5F7F6]/90 pt-1">{rev.comment}</p>
              </div>
              <button
                onClick={() => handleDelete(rev.id)}
                className="text-[#94A39C] hover:text-rose-400 p-1.5 cursor-pointer"
                aria-label="Delete review"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
