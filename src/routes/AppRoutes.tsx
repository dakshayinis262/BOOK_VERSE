import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

const LandingPage = lazy(() => import('@/pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('@/pages/auth/SignupPage').then((m) => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const MyLibraryPage = lazy(() =>
  import('@/pages/student/MyLibraryPage').then((m) => ({ default: m.MyLibraryPage }))
);
const ReadingActivityPage = lazy(() =>
  import('@/pages/student/ReadingActivityPage').then((m) => ({ default: m.ReadingActivityPage }))
);
const AccountPage = lazy(() =>
  import('@/pages/student/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const LearningPathsPage = lazy(() =>
  import('@/pages/student/LearningPathsPage').then((m) => ({ default: m.LearningPathsPage }))
);
const BookRequestsPage = lazy(() =>
  import('@/pages/student/BookRequestsPage').then((m) => ({ default: m.BookRequestsPage }))
);
const NotificationsPage = lazy(() =>
  import('@/pages/student/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/student/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const DiscoverBooksPage = lazy(() =>
  import('@/pages/books/DiscoverBooksPage').then((m) => ({ default: m.DiscoverBooksPage }))
);
const BookDetailsPage = lazy(() =>
  import('@/pages/books/BookDetailsPage').then((m) => ({ default: m.BookDetailsPage }))
);
const CategoriesPage = lazy(() =>
  import('@/pages/books/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const CollectionsPage = lazy(() =>
  import('@/pages/books/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);
const CompareBooksPage = lazy(() =>
  import('@/pages/books/CompareBooksPage').then((m) => ({ default: m.CompareBooksPage }))
);
const RecommendationsPage = lazy(() =>
  import('@/pages/recommendations/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminBooksPage = lazy(() =>
  import('@/pages/admin/AdminBooksPage').then((m) => ({ default: m.AdminBooksPage }))
);
const AdminBorrowingsPage = lazy(() =>
  import('@/pages/admin/AdminBorrowingsPage').then((m) => ({ default: m.AdminBorrowingsPage }))
);
const AdminReservationsPage = lazy(() =>
  import('@/pages/admin/AdminReservationsPage').then((m) => ({ default: m.AdminReservationsPage }))
);
const AdminRequestsPage = lazy(() =>
  import('@/pages/admin/AdminRequestsPage').then((m) => ({ default: m.AdminRequestsPage }))
);
const AdminCollectionsPage = lazy(() =>
  import('@/pages/admin/AdminCollectionsPage').then((m) => ({ default: m.AdminCollectionsPage }))
);
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage }))
);
const AdminReviewsPage = lazy(() =>
  import('@/pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);

function RouteLoader() {
  return (
    <div className="min-h-screen bg-[#050807] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/discover" element={<DiscoverBooksPage />} />
        <Route path="/books/:id" element={<BookDetailsPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/compare" element={<CompareBooksPage />} />

        {/* Consolidated Student Portal */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <ProtectedRoute>
              <CategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learning-paths"
          element={
            <ProtectedRoute>
              <LearningPathsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/collections"
          element={
            <ProtectedRoute>
              <CollectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-library"
          element={
            <ProtectedRoute>
              <MyLibraryPage initialTab="borrowed" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <ProtectedRoute>
              <MyLibraryPage initialTab="saved" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/borrowings"
          element={
            <ProtectedRoute>
              <MyLibraryPage initialTab="borrowed" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reading-activity"
          element={
            <ProtectedRoute>
              <ReadingActivityPage initialTab="history" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <ReadingActivityPage initialTab="history" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reviews"
          element={
            <ProtectedRoute>
              <ReadingActivityPage initialTab="reviews" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <BookRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AccountPage initialTab="profile" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AccountPage initialTab="profile" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AccountPage initialTab="settings" />
            </ProtectedRoute>
          }
        />

        {/* Admin Console */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/books"
          element={
            <ProtectedRoute requireAdmin>
              <AdminBooksPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/books/new"
          element={
            <ProtectedRoute requireAdmin>
              <AdminBooksPage openCreateOnMount />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute requireAdmin>
              <CategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/requests"
          element={
            <ProtectedRoute requireAdmin>
              <AdminBorrowingsPage initialFilter="pending" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/returns"
          element={
            <ProtectedRoute requireAdmin>
              <AdminBorrowingsPage initialFilter="returns" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reservations"
          element={
            <ProtectedRoute requireAdmin>
              <AdminReservationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/book-requests"
          element={
            <ProtectedRoute requireAdmin>
              <AdminRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/collections"
          element={
            <ProtectedRoute requireAdmin>
              <AdminCollectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute requireAdmin>
              <AdminStudentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reviews"
          element={
            <ProtectedRoute requireAdmin>
              <AdminReviewsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute requireAdmin>
              <AdminAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute requireAdmin>
              <SettingsPage mode="admin" />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
