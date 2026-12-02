import { lazy, type ComponentType, type ReactNode } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { RequireAuth, RequirePerm, RequireStaff } from '@/auth/guards'
import ReaderLayout from '@/layouts/ReaderLayout'
import AdminLayout from '@/layouts/AdminLayout'

// route-level code splitting: every page is its own chunk
const lz = <T extends Record<string, unknown>>(load: () => Promise<T>, key: keyof T = 'default' as keyof T) =>
  lazy(async () => ({ default: (await load())[key] as ComponentType }))

const Home = lz(() => import('@/pages/reader/HomePage'))
const Search = lz(() => import('@/pages/reader/SearchPage'))
const Book = lz(() => import('@/pages/reader/BookPage'))
const Author = lz(() => import('@/pages/reader/AuthorPage'))
const Reader = lz(() => import('@/pages/reader/ReaderPage'))
const Library = lz(() => import('@/pages/reader/LibraryPage'))
const Membership = lz(() => import('@/pages/reader/MembershipPage'))
const Wallet = lz(() => import('@/pages/reader/WalletPage'))
const PaymentResult = lz(() => import('@/pages/reader/PaymentResultPage'))
const Notifications = lz(() => import('@/pages/reader/NotificationsPage'))
const Profile = lz(() => import('@/pages/reader/ProfilePage'))
const Cms = lz(() => import('@/pages/reader/CmsPage'))
const NotFound = lz(() => import('@/pages/reader/NotFoundPage'))
const Login = lz(() => import('@/pages/auth/AuthPages'), 'LoginPage')
const Register = lz(() => import('@/pages/auth/AuthPages'), 'RegisterPage')
const Forgot = lz(() => import('@/pages/auth/AuthPages'), 'ForgotPasswordPage')
const Reset = lz(() => import('@/pages/auth/AuthPages'), 'ResetPasswordPage')
const Verify = lz(() => import('@/pages/auth/AuthPages'), 'VerifyEmailPage')

const Dashboard = lz(() => import('@/pages/admin/DashboardPage'))
const Reports = lz(() => import('@/pages/admin/ReportsPage'))
const Books = lz(() => import('@/pages/admin/BooksPage'))
const BookForm = lz(() => import('@/pages/admin/BookFormPage'))
const Chapters = lz(() => import('@/pages/admin/ChaptersPage'))
const ChapterEditor = lz(() => import('@/pages/admin/ChapterEditorPage'))
const Authors = lz(() => import('@/pages/admin/CatalogPages'), 'AuthorsPage')
const Categories = lz(() => import('@/pages/admin/CatalogPages'), 'CategoriesPage')
const Tags = lz(() => import('@/pages/admin/CatalogPages'), 'TagsPage')
const Users = lz(() => import('@/pages/admin/UsersPage'))
const UserDetail = lz(() => import('@/pages/admin/UserDetailPage'))
const Staff = lz(() => import('@/pages/admin/StaffRolesPages'), 'StaffPage')
const Roles = lz(() => import('@/pages/admin/StaffRolesPages'), 'RolesPage')
const MembershipAdmin = lz(() => import('@/pages/admin/MembershipAdminPage'))
const PaymentsAdmin = lz(() => import('@/pages/admin/PaymentsAdminPage'))
const Coupons = lz(() => import('@/pages/admin/MarketingPages'), 'CouponsPage')
const Marketing = lz(() => import('@/pages/admin/MarketingPages'), 'MarketingPage')
const Moderation = lz(() => import('@/pages/admin/ModerationPage'))
const NotificationsAdmin = lz(() => import('@/pages/admin/NotificationsAdminPage'))
const CmsAdmin = lz(() => import('@/pages/admin/CmsAdminPage'))
const System = lz(() => import('@/pages/admin/SystemPage'))

const guard = (perm: string | string[], node: ReactNode) => <RequirePerm perm={perm}>{node}</RequirePerm>

export const router = createBrowserRouter([
  { path: '/books/:slug/chapters/:number', element: <Reader /> }, // immersive reader: no site chrome
  {
    element: <ReaderLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'search', element: <Search /> },
      { path: 'books/:slug', element: <Book /> },
      { path: 'authors/:slug', element: <Author /> },
      { path: 'membership', element: <Membership /> },
      { path: 'pages/:slug', element: <Cms /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'forgot-password', element: <Forgot /> },
      { path: 'reset-password', element: <Reset /> },
      { path: 'verify-email', element: <Verify /> },
      {
        element: <RequireAuth />,
        children: [
          { path: 'library', element: <Library /> },
          { path: 'wallet', element: <Wallet /> },
          { path: 'payment/result', element: <PaymentResult /> },
          { path: 'notifications', element: <Notifications /> },
          { path: 'profile', element: <Profile /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/admin',
    element: <RequireStaff />,
    children: [{
      element: <AdminLayout />,
      children: [
        { index: true, element: guard('dashboard.view', <Dashboard />) },
        { path: 'reports', element: guard('report.view', <Reports />) },
        { path: 'books', element: guard('book.view', <Books />) },
        { path: 'books/new', element: guard('book.create', <BookForm />) },
        { path: 'books/:id', element: guard('book.view', <BookForm />) },
        { path: 'books/:id/chapters', element: guard('chapter.view', <Chapters />) },
        { path: 'books/:bookId/chapters/new', element: guard('chapter.create', <ChapterEditor />) },
        { path: 'chapters/:id', element: guard('chapter.view', <ChapterEditor />) },
        { path: 'authors', element: guard('author.view', <Authors />) },
        { path: 'categories', element: guard('category.view', <Categories />) },
        { path: 'tags', element: guard('tag.view', <Tags />) },
        { path: 'users', element: guard('user.view', <Users />) },
        { path: 'users/:id', element: guard('user.view', <UserDetail />) },
        { path: 'staff', element: guard('staff.view', <Staff />) },
        { path: 'roles', element: guard('role.view', <Roles />) },
        { path: 'membership', element: guard('membership.view', <MembershipAdmin />) },
        { path: 'payments', element: guard('payment.view', <PaymentsAdmin />) },
        { path: 'coupons', element: guard('coupon.view', <Coupons />) },
        { path: 'marketing', element: guard('promotion.view', <Marketing />) },
        { path: 'moderation', element: guard('moderation.view', <Moderation />) },
        { path: 'notifications', element: guard('notification.view', <NotificationsAdmin />) },
        { path: 'cms', element: guard('cms.view', <CmsAdmin />) },
        { path: 'system', element: guard('system.view', <System />) },
        { path: '*', element: <NotFound /> },
      ],
    }],
  },
])
