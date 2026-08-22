import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import MainLayout from './layouts/MainLayout';

// User Pages
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from "./pages/RegisterPage";
import StoryListPage from './pages/StoryListPage';
// import FavoritePage from "./pages/FavoritePage";
import LibraryPage from "./pages/LibraryPage";
import { SearchPage } from './pages/SearchPage';
import StoryDetailPage from './pages/StoryDetailPage';
import UserProfilePage from "./pages/UserProfilePage";
// import { ReaderPage } from './pages/ReaderPage';

// Admin Pages
import AdminAnalyticsOverviewPage from './pages/admin/AnalyticsOverviewPage';
import AdminAuthorsPage from './pages/admin/AuthorsPage';
import AdminBannersPage from './pages/admin/BannersPage';
import AdminCategoriesPage from './pages/admin/CategoriesPage';
import AdminCommentListPage from './pages/admin/CommentListPage';
import AdminCreateStoryPage from './pages/admin/CreateStoryPage';
import AdminDashboardPage from './pages/admin/DashboardPage';
import AdminEditStoryPage from './pages/admin/EditStoryPage';
import AdminNotificationsPage from './pages/admin/NotificationsPage';
import AdminPricingPlanPage from './pages/admin/PricingPlanPage';
import AdminRatingListPage from './pages/admin/RatingListPage';
import AdminSchedulePage from './pages/admin/SchedulePage';
import AdminStoryListPage from './pages/admin/StoryListPage';
import AdminStoryReportPage from './pages/admin/StoryReportPage';
import AdminSystemSettingsPage from './pages/admin/SystemSettingsPage';
import AdminTransactionListPage from './pages/admin/TransactionListPage';
import AdminUserListPage from './pages/admin/UserListPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. Trang đọc truyện (Full màn hình, không có Header/Footer) */}
        {/* <Route path="/read/:slug/:chapter" element={<ReaderPage />} /> */}

        {/* 2. Luồng giao diện chính cho Độc giả (Dùng MainLayout) */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/story/:slug" element={<StoryDetailPage />} />
          <Route path="/lich-su" element={<SearchPage />} /> {/* Placeholder cho Lịch sử */}
          <Route path="/yeu-thich" element={<SearchPage />} />
          <Route path="story" element={<StoryListPage />} />
          {/* <Route path="yeu-thich" element={<FavoritePage />} /> */}
          <Route path="tu-sach" element={<LibraryPage />} />
          <Route path="user/:id" element={<UserProfilePage />} />
        </Route>

        {/* 3. Luồng giao diện Quản trị viên (Dùng AdminLayout) */}
        <Route path="/admin" element={<AdminLayout />}>
          {/* <Route index element={<AdminDashboardPage />} /> */}
          <Route path="/admin/stories" element={<AdminStoryListPage />} />
          <Route path="/admin/stories/create" element={<AdminCreateStoryPage />} />
          <Route path="/admin/stories/:id/edit" element={<AdminEditStoryPage />} />
          <Route path="/admin/users" element={<AdminUserListPage />} />
          <Route path="/admin/comments" element={<AdminCommentListPage />} />
          <Route path="/admin/ratings" element={<AdminRatingListPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/pricing-plans" element={<AdminPricingPlanPage />} />
          <Route path="/admin/transactions" element={<AdminTransactionListPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsOverviewPage />} />
          <Route path="/admin/reports/stories" element={<AdminStoryReportPage />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/authors" element={<AdminAuthorsPage />} />
          <Route path="/admin/schedules" element={<AdminSchedulePage />} />
          <Route path="/admin/banners" element={<AdminBannersPage />} />
          <Route path="/admin/notifications" element={<AdminNotificationsPage />} />
          <Route path="/admin/settings" element={<AdminSystemSettingsPage />} />
        </Route>

        {/* 4. Catch-all (Chuyển hướng trang không tồn tại về Trang chủ) */}
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;