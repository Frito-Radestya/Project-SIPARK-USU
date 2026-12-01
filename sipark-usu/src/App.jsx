import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import {
  AdminShell,
  AuthLayout,
  OfficerShell,
  PublicLayout,
  ScrollToTop,
  UserShell,
} from './components/layout/Layouts'

// Public Pages
import Home from './pages/public/Home'
import PublicParkingList from './pages/public/ParkingList'
import ParkingDetail from './pages/public/ParkingDetail'
import MapPage from './pages/public/MapPage'
import Events from './pages/public/Events'
import EventDetail from './pages/public/EventDetail'
import Education from './pages/public/Education'
import ArticleDetail from './pages/public/ArticleDetail'
import ReportCenter from './pages/public/ReportCenter'
import AnnouncementDetail from './pages/public/AnnouncementDetail'

// Auth Pages
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

// User Pages
import UserDashboard from './pages/user/Dashboard'
import CreateReport from './pages/user/CreateReport'
import MyReports from './pages/user/MyReports'
import UserReportDetail from './pages/user/ReportDetail'
import UserNotifications from './pages/user/Notifications'
import UserProfile from './pages/user/Profile'

// Officer Pages
import OfficerDashboard from './pages/officer/OfficerDashboard'
import MyParking from './pages/officer/MyParking'
import OfficerParkingDetail from './pages/officer/OfficerParkingDetail'
import UpdateCapacity from './pages/officer/UpdateCapacity'
import OfficerTasks from './pages/officer/Tasks'
import TaskDetail from './pages/officer/TaskDetail'
import TaskUpdate from './pages/officer/TaskUpdate'
import OfficerHistory from './pages/officer/History'
import OfficerProfile from './pages/officer/OfficerProfile'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminParkingList from './pages/admin/ParkingList'
import ParkingForm from './pages/admin/ParkingForm'
import MapManager from './pages/admin/MapManager'
import Facilities from './pages/admin/Facilities'
import Gates from './pages/admin/Gates'
import EventsList from './pages/admin/EventsList'
import EventForm from './pages/admin/EventForm'
import Simulator from './pages/admin/Simulator'
import TemporaryParkingList from './pages/admin/TemporaryParkingList'
import TemporaryParkingForm from './pages/admin/TemporaryParkingForm'
import ReportsList from './pages/admin/ReportsList'
import AdminReportDetail from './pages/admin/AdminReportDetail'
import UsersList from './pages/admin/UsersList'
import OfficersList from './pages/admin/OfficersList'
import EducationList from './pages/admin/EducationList'
import EducationForm from './pages/admin/EducationForm'
import AnnouncementsList from './pages/admin/AnnouncementsList'
import AnnouncementForm from './pages/admin/AnnouncementForm'
import Analytics from './pages/admin/Analytics'
import ActivityLogs from './pages/admin/ActivityLogs'
import Settings from './pages/admin/Settings'

// System Pages
import Forbidden from './pages/system/Forbidden'
import NotFound from './pages/system/NotFound'
import ServerError from './pages/system/ServerError'
import Maintenance from './pages/system/Maintenance'
import Unauthorized from './pages/system/Unauthorized'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            {/* Public Layout */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/parking" element={<PublicParkingList />} />
              <Route path="/parking/:id" element={<ParkingDetail />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/events" element={<Events />} />
              <Route path="/events/:id" element={<EventDetail />} />
              <Route path="/education" element={<Education />} />
              <Route path="/education/:slug" element={<ArticleDetail />} />
              <Route path="/report" element={<ReportCenter />} />
              <Route path="/announcements/:id" element={<AnnouncementDetail />} />
            </Route>

            {/* Auth Layout */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            {/* User Dashboard */}
            <Route element={<UserShell />}>
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/dashboard/reports/create" element={<CreateReport />} />
              <Route path="/dashboard/reports" element={<MyReports />} />
              <Route path="/dashboard/reports/:id" element={<UserReportDetail />} />
              <Route path="/dashboard/notifications" element={<UserNotifications />} />
              <Route path="/dashboard/profile" element={<UserProfile />} />
            </Route>

            {/* Officer Dashboard */}
            <Route element={<OfficerShell />}>
              <Route path="/officer/dashboard" element={<OfficerDashboard />} />
              <Route path="/officer/parking" element={<MyParking />} />
              <Route path="/officer/parking/:id" element={<OfficerParkingDetail />} />
              <Route path="/officer/parking/:id/update" element={<UpdateCapacity />} />
              <Route path="/officer/tasks" element={<OfficerTasks />} />
              <Route path="/officer/tasks/:id" element={<TaskDetail />} />
              <Route path="/officer/tasks/:id/update" element={<TaskUpdate />} />
              <Route path="/officer/history" element={<OfficerHistory />} />
              <Route path="/officer/profile" element={<OfficerProfile />} />
            </Route>

            {/* Admin Dashboard */}
            <Route element={<AdminShell />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/parking" element={<AdminParkingList />} />
              <Route path="/admin/parking/create" element={<ParkingForm />} />
              <Route path="/admin/parking/:id/edit" element={<ParkingForm />} />
              <Route path="/admin/map" element={<MapManager />} />
              <Route path="/admin/facilities" element={<Facilities />} />
              <Route path="/admin/gates" element={<Gates />} />

              <Route path="/admin/events" element={<EventsList />} />
              <Route path="/admin/events/create" element={<EventForm />} />
              <Route path="/admin/events/simulator" element={<Simulator />} />
              <Route path="/admin/events/:id/edit" element={<EventForm />} />

              <Route path="/admin/temporary-parking" element={<TemporaryParkingList />} />
              <Route path="/admin/temporary-parking/create" element={<TemporaryParkingForm />} />
              <Route path="/admin/temporary-parking/:id/edit" element={<TemporaryParkingForm />} />

              <Route path="/admin/reports" element={<ReportsList />} />
              <Route path="/admin/reports/:id" element={<AdminReportDetail />} />

              <Route path="/admin/users" element={<UsersList />} />
              <Route path="/admin/officers" element={<OfficersList />} />

              <Route path="/admin/education" element={<EducationList />} />
              <Route path="/admin/education/create" element={<EducationForm />} />
              <Route path="/admin/education/:id/edit" element={<EducationForm />} />

              <Route path="/admin/announcements" element={<AnnouncementsList />} />
              <Route path="/admin/announcements/create" element={<AnnouncementForm />} />
              <Route path="/admin/announcements/:id/edit" element={<AnnouncementForm />} />

              <Route path="/admin/analytics" element={<Analytics />} />
              <Route path="/admin/activity-logs" element={<ActivityLogs />} />
              <Route path="/admin/settings" element={<Settings />} />
            </Route>

            {/* System Pages */}
            <Route path="/403" element={<Forbidden />} />
            <Route path="/404" element={<NotFound />} />
            <Route path="/500" element={<ServerError />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Fallback */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
