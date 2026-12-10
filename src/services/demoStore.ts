import { SEED_BOOKS } from '@/data/seedBooks';
import type {
  Book,
  BookCollection,
  BookReservation,
  BookResourceRequest,
  BookReview,
  BorrowRecord,
  LearningPath,
  NotificationItem,
  UserProfile,
  WishlistItem,
} from '@/types';

const KEYS = {
  BOOKS: 'bookverse_demo_books_v1',
  PROFILES: 'bookverse_demo_profiles_v1',
  BORROWS: 'bookverse_demo_borrows_v1',
  WISHLIST: 'bookverse_demo_wishlist_v1',
  REVIEWS: 'bookverse_demo_reviews_v1',
  RESERVATIONS: 'bookverse_demo_reservations_v1',
  NOTIFICATIONS: 'bookverse_demo_notifications_v1',
  LEARNING_PATHS: 'bookverse_demo_paths_v1',
  COLLECTIONS: 'bookverse_demo_collections_v1',
  SAVED_COLLECTIONS: 'bookverse_demo_saved_collections_v1',
  BOOK_REQUESTS: 'bookverse_demo_requests_v1',
  COMPARE: 'bookverse_demo_compare_v1',
  RECENT_SEARCHES: 'bookverse_demo_recent_searches_v1',
  BOOK_NOTES: 'bookverse_book_notes_v1',
  DASHBOARD_WIDGETS: 'bookverse_dashboard_widgets_v1',
  SESSION: 'bookverse_demo_session_v1',
  RECENTLY_VIEWED: 'bookverse_demo_recent_v1',
};

const INITIAL_PROFILES: UserProfile[] = [
  {
    id: 'demo-student-1',
    email: 'alex.chen@university.edu',
    full_name: 'Alex Chen',
    role: 'student',
    college: 'School of Engineering & Applied Science',
    department: 'Computer Science & AI',
    academic_year: 'Junior (3rd Year)',
    preferred_subjects: ['Machine Learning', 'Distributed Systems', 'Linear Algebra'],
    reading_interests: ['Artificial Intelligence', 'System Architecture', 'Productivity'],
    favorite_categories: ['Artificial Intelligence', 'Machine Learning', 'Computer Science'],
    reading_goals: 'Master foundational ML theory and distributed systems before summer internships.',
    created_at: '2026-01-05T10:00:00Z',
  },
  {
    id: 'demo-student-2',
    email: 'maya.patel@university.edu',
    full_name: 'Maya Patel',
    role: 'student',
    college: 'College of Science',
    department: 'Data Science',
    academic_year: 'Senior (4th Year)',
    preferred_subjects: ['Probability', 'Deep Learning', 'Python'],
    reading_interests: ['Statistics', 'Sci-Fi', 'Cognitive Science'],
    favorite_categories: ['Machine Learning', 'Mathematics', 'Fiction'],
    reading_goals: 'Read 12 technical and science books this semester.',
    created_at: '2026-01-08T11:30:00Z',
  },
  {
    id: 'demo-admin-1',
    email: 'librarian@bookverse.edu',
    full_name: 'Dr. Elena Vance',
    role: 'admin',
    college: 'Central University Library',
    department: 'Library Administration',
    academic_year: 'Faculty / Staff',
    preferred_subjects: ['Information Science', 'Cataloging'],
    reading_interests: ['AI Ethics', 'History of Science'],
    favorite_categories: ['Artificial Intelligence', 'Science'],
    created_at: '2025-09-01T08:00:00Z',
  },
];

const now = Date.now();
const day = 86400000;

const INITIAL_BORROWS: BorrowRecord[] = [
  {
    id: 'borrow-1',
    user_id: 'demo-student-1',
    book_id: 'book-03',
    status: 'active',
    borrow_date: new Date(now - 6 * day).toISOString(),
    due_date: new Date(now + 8 * day).toISOString(),
    renewed_count: 0,
    created_at: new Date(now - 6 * day).toISOString(),
  },
  {
    id: 'borrow-2',
    user_id: 'demo-student-1',
    book_id: 'book-05',
    status: 'active',
    borrow_date: new Date(now - 11 * day).toISOString(),
    due_date: new Date(now + 3 * day).toISOString(),
    renewed_count: 0,
    created_at: new Date(now - 11 * day).toISOString(),
  },
  {
    id: 'borrow-3',
    user_id: 'demo-student-1',
    book_id: 'book-22',
    status: 'returned',
    borrow_date: new Date(now - 35 * day).toISOString(),
    due_date: new Date(now - 21 * day).toISOString(),
    return_date: new Date(now - 22 * day).toISOString(),
    created_at: new Date(now - 35 * day).toISOString(),
  },
  {
    id: 'borrow-4',
    user_id: 'demo-student-1',
    book_id: 'book-12',
    status: 'pending',
    borrow_date: new Date(now - 1 * day).toISOString(),
    due_date: new Date(now + 13 * day).toISOString(),
    created_at: new Date(now - 1 * day).toISOString(),
  },
  {
    id: 'borrow-5',
    user_id: 'demo-student-2',
    book_id: 'book-01',
    status: 'overdue',
    borrow_date: new Date(now - 22 * day).toISOString(),
    due_date: new Date(now - 4 * day).toISOString(),
    created_at: new Date(now - 22 * day).toISOString(),
  },
];

const INITIAL_WISHLIST: WishlistItem[] = [
  {
    id: 'wish-1',
    user_id: 'demo-student-1',
    book_id: 'book-01',
    priority: 'High',
    custom_tag: 'AI Course',
    created_at: new Date(now - 4 * day).toISOString(),
  },
  {
    id: 'wish-2',
    user_id: 'demo-student-1',
    book_id: 'book-26',
    priority: 'Medium',
    custom_tag: 'Research',
    created_at: new Date(now - 2 * day).toISOString(),
  },
  {
    id: 'wish-3',
    user_id: 'demo-student-1',
    book_id: 'book-18',
    priority: 'Low',
    custom_tag: 'Weekend Read',
    created_at: new Date(now - 1 * day).toISOString(),
  },
];

const INITIAL_REVIEWS: BookReview[] = [
  {
    id: 'rev-1',
    book_id: 'book-03',
    user_id: 'demo-student-1',
    user_name: 'Alex Chen',
    rating: 5,
    comment: 'Best practical introduction to Scikit-Learn and TensorFlow. The end-to-end chapters made my ML lab project click.',
    helpful_votes: 12,
    created_at: new Date(now - 5 * day).toISOString(),
  },
  {
    id: 'rev-2',
    book_id: 'book-05',
    user_id: 'demo-student-2',
    user_name: 'Maya Patel',
    rating: 5,
    comment: 'Essential reading for anyone studying distributed systems. Clear trade-off explanations without hand-waving.',
    helpful_votes: 19,
    created_at: new Date(now - 9 * day).toISOString(),
  },
  {
    id: 'rev-3',
    book_id: 'book-01',
    user_id: 'demo-student-2',
    user_name: 'Maya Patel',
    rating: 5,
    comment: 'Comprehensive reference for search, adversarial games, and probabilistic reasoning.',
    helpful_votes: 8,
    created_at: new Date(now - 15 * day).toISOString(),
  },
];

const INITIAL_RESERVATIONS: BookReservation[] = [
  {
    id: 'res-1',
    user_id: 'demo-student-2',
    book_id: 'book-08',
    status: 'waiting',
    queue_position: 1,
    created_at: new Date(now - 2 * day).toISOString(),
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    user_id: 'demo-student-1',
    type: 'due_soon',
    title: 'Due Date Approaching',
    message: 'Designing Data-Intensive Applications is due in 3 days.',
    read: false,
    link: '/my-library',
    created_at: new Date(now - 1 * day).toISOString(),
  },
  {
    id: 'notif-2',
    user_id: 'demo-student-1',
    type: 'recommendation',
    title: 'New AI Pathway Available',
    message: 'Explore personalized Machine Learning milestones in Learning Paths.',
    read: false,
    link: '/learning-paths',
    created_at: new Date(now - 2 * day).toISOString(),
  },
];

const INITIAL_LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path-1',
    user_id: 'demo-student-1',
    goal: 'Learn Machine Learning',
    skill_level: 'Beginner',
    source: 'curated',
    created_at: new Date(now - 7 * day).toISOString(),
    milestones: [
      {
        id: 'm-1',
        book_id: 'book-12',
        title: 'Mathematics for Machine Learning',
        author: 'Marc Peter Deisenroth et al.',
        step_order: 1,
        focus_area: 'Linear Algebra & Calculus Foundations',
        completed: true,
      },
      {
        id: 'm-2',
        book_id: 'book-03',
        title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
        author: 'Aurélien Géron',
        step_order: 2,
        focus_area: 'Applied Supervised & Deep Learning',
        completed: false,
      },
      {
        id: 'm-3',
        book_id: 'book-04',
        title: 'Pattern Recognition and Machine Learning',
        author: 'Christopher M. Bishop',
        step_order: 3,
        focus_area: 'Bayesian & Statistical Theory',
        completed: false,
      },
    ],
  },
];

const INITIAL_COLLECTIONS: BookCollection[] = [
  {
    id: 'col-1',
    title: 'Best AI & ML Foundations',
    description: 'Core textbooks covering search, statistical learning, deep learning, and reinforcement learning.',
    tag: 'AI & ML',
    is_faculty_list: true,
    course_code: 'CS-401',
    book_ids: ['book-01', 'book-02', 'book-03', 'book-26'],
    is_public: true,
    created_by: 'Dr. Elena Vance',
    created_at: '2026-01-15T09:00:00Z',
  },
  {
    id: 'col-2',
    title: 'Beginner Programming & Craft',
    description: 'Practical guides to writing clean, maintainable, and idiomatic software.',
    tag: 'Programming',
    is_faculty_list: true,
    course_code: 'CS-202',
    book_ids: ['book-08', 'book-09', 'book-10', 'book-34'],
    is_public: true,
    created_by: 'Dr. Elena Vance',
    created_at: '2026-01-20T09:00:00Z',
  },
  {
    id: 'col-3',
    title: 'Essential Mathematics',
    description: 'Linear algebra, discrete math, probability, and calculus for STEM majors.',
    tag: 'Mathematics',
    is_faculty_list: true,
    course_code: 'MATH-240',
    book_ids: ['book-11', 'book-12', 'book-36', 'book-37'],
    is_public: true,
    created_by: 'Dr. Elena Vance',
    created_at: '2026-01-25T09:00:00Z',
  },
  {
    id: 'col-4',
    title: 'Personal Growth & Deep Focus',
    description: 'Evidence-based strategies for habit design, deep work, and effective studying.',
    tag: 'Self Improvement',
    is_faculty_list: false,
    book_ids: ['book-22', 'book-23', 'book-44', 'book-45'],
    is_public: true,
    created_by: 'Dr. Elena Vance',
    created_at: '2026-02-01T09:00:00Z',
  },
];

const INITIAL_REQUESTS: BookResourceRequest[] = [
  {
    id: 'req-1',
    user_id: 'demo-student-1',
    student_name: 'Alex Chen',
    title: 'Building LLM Powered Applications',
    author: 'Valentina Alto',
    reason: 'Needed for our final-year NLP capstone project on RAG pipelines.',
    status: 'approved',
    admin_note: 'Approved for Q2 library acquisition.',
    created_at: new Date(now - 5 * day).toISOString(),
  },
];

function readOrSeed<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const demoStore = {
  getBooks: (): Book[] => readOrSeed<Book[]>(KEYS.BOOKS, SEED_BOOKS),
  setBooks: (books: Book[]) => writeStore(KEYS.BOOKS, books),

  getProfiles: (): UserProfile[] => readOrSeed<UserProfile[]>(KEYS.PROFILES, INITIAL_PROFILES),
  setProfiles: (profiles: UserProfile[]) => writeStore(KEYS.PROFILES, profiles),

  getBorrows: (): BorrowRecord[] => readOrSeed<BorrowRecord[]>(KEYS.BORROWS, INITIAL_BORROWS),
  setBorrows: (borrows: BorrowRecord[]) => writeStore(KEYS.BORROWS, borrows),

  getWishlist: (): WishlistItem[] => readOrSeed<WishlistItem[]>(KEYS.WISHLIST, INITIAL_WISHLIST),
  setWishlist: (items: WishlistItem[]) => writeStore(KEYS.WISHLIST, items),

  getReviews: (): BookReview[] => readOrSeed<BookReview[]>(KEYS.REVIEWS, INITIAL_REVIEWS),
  setReviews: (reviews: BookReview[]) => writeStore(KEYS.REVIEWS, reviews),

  getReservations: (): BookReservation[] =>
    readOrSeed<BookReservation[]>(KEYS.RESERVATIONS, INITIAL_RESERVATIONS),
  setReservations: (items: BookReservation[]) => writeStore(KEYS.RESERVATIONS, items),

  getNotifications: (): NotificationItem[] =>
    readOrSeed<NotificationItem[]>(KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),
  setNotifications: (items: NotificationItem[]) => writeStore(KEYS.NOTIFICATIONS, items),

  getLearningPaths: (): LearningPath[] =>
    readOrSeed<LearningPath[]>(KEYS.LEARNING_PATHS, INITIAL_LEARNING_PATHS),
  setLearningPaths: (paths: LearningPath[]) => writeStore(KEYS.LEARNING_PATHS, paths),

  getCollections: (): BookCollection[] =>
    readOrSeed<BookCollection[]>(KEYS.COLLECTIONS, INITIAL_COLLECTIONS),
  setCollections: (cols: BookCollection[]) => writeStore(KEYS.COLLECTIONS, cols),

  getSavedCollections: (userId: string): string[] =>
    readOrSeed<Record<string, string[]>>(KEYS.SAVED_COLLECTIONS, { 'demo-student-1': ['col-1'] })[userId] ?? [],
  toggleSavedCollection: (userId: string, colId: string): string[] => {
    const map = readOrSeed<Record<string, string[]>>(KEYS.SAVED_COLLECTIONS, {});
    const current = map[userId] ?? [];
    const next = current.includes(colId) ? current.filter((c) => c !== colId) : [...current, colId];
    writeStore(KEYS.SAVED_COLLECTIONS, { ...map, [userId]: next });
    return next;
  },

  getBookRequests: (): BookResourceRequest[] =>
    readOrSeed<BookResourceRequest[]>(KEYS.BOOK_REQUESTS, INITIAL_REQUESTS),
  setBookRequests: (reqs: BookResourceRequest[]) => writeStore(KEYS.BOOK_REQUESTS, reqs),

  getCompareIds: (): string[] => readOrSeed<string[]>(KEYS.COMPARE, []),
  setCompareIds: (ids: string[]) => writeStore(KEYS.COMPARE, ids.slice(0, 3)),

  getRecentSearches: (): string[] => readOrSeed<string[]>(KEYS.RECENT_SEARCHES, ['Machine Learning', 'Distributed Systems']),
  addRecentSearch: (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const list = demoStore.getRecentSearches().filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
    writeStore(KEYS.RECENT_SEARCHES, [trimmed, ...list].slice(0, 6));
  },

  getSessionUserId: (): string | null => {
    try {
      return localStorage.getItem(KEYS.SESSION);
    } catch {
      return null;
    }
  },
  setSessionUserId: (id: string | null) => {
    try {
      if (id) localStorage.setItem(KEYS.SESSION, id);
      else localStorage.removeItem(KEYS.SESSION);
    } catch {
      // ignore
    }
  },

  getRecentlyViewed: (): string[] =>
    readOrSeed<string[]>(KEYS.RECENTLY_VIEWED, ['book-03', 'book-05', 'book-12']),
  addRecentlyViewed: (bookId: string) => {
    const list = demoStore.getRecentlyViewed().filter((id) => id !== bookId);
    writeStore(KEYS.RECENTLY_VIEWED, [bookId, ...list].slice(0, 10));
  },

  getBookNote: (userId: string, bookId: string): string => {
    const map = readOrSeed<Record<string, string>>(KEYS.BOOK_NOTES, {});
    return map[`${userId}:${bookId}`] ?? '';
  },
  setBookNote: (userId: string, bookId: string, note: string) => {
    const map = readOrSeed<Record<string, string>>(KEYS.BOOK_NOTES, {});
    writeStore(KEYS.BOOK_NOTES, { ...map, [`${userId}:${bookId}`]: note });
  },

  getDashboardWidgets: (userId: string): Record<string, boolean> => {
    const all = readOrSeed<Record<string, Record<string, boolean>>>(KEYS.DASHBOARD_WIDGETS, {});
    return (
      all[userId] ?? {
        dailySuggestion: true,
        continueReading: true,
        goalTracker: true,
        upcomingReturns: true,
        readingActivity: true,
        recentlyViewed: true,
      }
    );
  },
  setDashboardWidgets: (userId: string, prefs: Record<string, boolean>) => {
    const all = readOrSeed<Record<string, Record<string, boolean>>>(KEYS.DASHBOARD_WIDGETS, {});
    writeStore(KEYS.DASHBOARD_WIDGETS, { ...all, [userId]: prefs });
  },
};
