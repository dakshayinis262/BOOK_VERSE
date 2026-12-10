export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  college?: string;
  department?: string;
  academic_year?: string;
  preferred_subjects: string[];
  reading_interests: string[];
  favorite_categories: string[];
  reading_goals?: string;
  created_at: string;
  updated_at?: string;
}

export type BookCategory =
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Computer Science'
  | 'Programming'
  | 'Mathematics'
  | 'Science'
  | 'Fiction'
  | 'Business'
  | 'Self Improvement'
  | 'Engineering'
  | 'Psychology';

export interface Book {
  id: string;
  title: string;
  author: string;
  category: BookCategory;
  subjects: string[];
  description: string;
  isbn?: string;
  published_year: number;
  cover_url: string;
  total_copies: number;
  available_copies: number;
  average_rating: number;
  total_reviews: number;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  created_at: string;
}

export type BorrowStatus = 'pending' | 'active' | 'return_requested' | 'returned' | 'overdue' | 'rejected';

export interface BorrowRecord {
  id: string;
  user_id: string;
  book_id: string;
  status: BorrowStatus;
  borrow_date: string;
  due_date: string;
  return_date?: string;
  renewed_count?: number;
  created_at: string;
  book?: Book;
  student?: Pick<UserProfile, 'id' | 'full_name' | 'email' | 'department' | 'academic_year'>;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  book_id: string;
  priority?: 'High' | 'Medium' | 'Low';
  custom_tag?: string;
  shelf?: 'To Read' | 'Coursework' | 'Reference' | 'Favorites';
  is_favorite?: boolean;
  note?: string;
  created_at: string;
  book?: Book;
}

export interface BookReview {
  id: string;
  book_id: string;
  user_id: string;
  rating: number;
  comment: string;
  helpful_votes?: number;
  created_at: string;
  updated_at?: string;
  user_name?: string;
  book?: Pick<Book, 'id' | 'title' | 'author' | 'cover_url'>;
}

export type ReservationStatus = 'waiting' | 'available' | 'fulfilled' | 'cancelled' | 'expired';

export interface BookReservation {
  id: string;
  user_id: string;
  book_id: string;
  status: ReservationStatus;
  queue_position: number;
  expires_at?: string;
  created_at: string;
  book?: Book;
  student?: Pick<UserProfile, 'id' | 'full_name' | 'email'>;
}

export type NotificationType =
  | 'borrow_approved'
  | 'borrow_rejected'
  | 'due_soon'
  | 'overdue'
  | 'reservation_available'
  | 'recommendation'
  | 'wishlist'
  | 'return_processed';

export interface NotificationItem {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  created_at: string;
}

export interface LearningMilestone {
  id: string;
  book_id?: string;
  title: string;
  author: string;
  step_order: number;
  focus_area: string;
  completed: boolean;
}

export interface LearningPath {
  id: string;
  user_id: string;
  goal: string;
  skill_level: 'Beginner' | 'Intermediate' | 'Advanced';
  milestones: LearningMilestone[];
  source: 'gemini' | 'curated';
  created_at: string;
}

export interface BookCollection {
  id: string;
  title: string;
  description: string;
  tag: string;
  is_faculty_list?: boolean;
  course_code?: string;
  book_ids: string[];
  is_public: boolean;
  created_by: string;
  created_at: string;
}

export type BookRequestStatus = 'pending' | 'approved' | 'ordered' | 'acquired' | 'rejected';

export interface BookResourceRequest {
  id: string;
  user_id: string;
  title: string;
  author: string;
  isbn?: string;
  reason: string;
  status: BookRequestStatus;
  admin_note?: string;
  created_at: string;
  student_name?: string;
}

export type RecommendationMode =
  | 'Personalized'
  | 'Academic'
  | 'Career Growth'
  | 'Beginner Learning'
  | 'Advanced Learning'
  | 'Self Improvement'
  | 'Explore Something New';

export interface RecommendationQuery {
  subjects: string[];
  interests: string[];
  skills: string;
  goals: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Any';
  categories: string[];
  objectives: string;
  mode: RecommendationMode;
}

export interface AIRecommendation {
  id: string;
  book_id?: string;
  title: string;
  author: string;
  cover_url?: string;
  reason: string;
  difficulty_level: 'Beginner' | 'Intermediate' | 'Advanced';
  relevant_subjects: string[];
  learning_benefits: string[];
  similar_titles: string[];
  in_catalog: boolean;
  available_copies?: number;
  source: 'gemini' | 'fallback';
  saved?: boolean;
  feedback?: 'up' | 'down' | null;
}

export interface AnalyticsOverview {
  totalBooks: number;
  availableBooks: number;
  borrowedBooks: number;
  registeredStudents: number;
  pendingRequests: number;
  overdueBooks: number;
  returnRate: number;
  utilizationRate: number;
  borrowingTrends: { month: string; borrows: number; returns: number }[];
  categoryDistribution: { category: string; count: number }[];
  popularBooks: { title: string; borrows: number; rating: number }[];
  popularSubjects: { subject: string; demand: number }[];
}

export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
  isDemo: boolean;
}
