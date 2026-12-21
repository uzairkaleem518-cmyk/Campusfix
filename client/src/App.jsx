// Route table. Student pages need the 'student' role and admin pages the 'admin' role;
// the server enforces the same rules on every API call.
import { Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute, { GuestRoute, HomeRedirect } from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import SubmitComplaint from './pages/student/SubmitComplaint.jsx';
import MyComplaints from './pages/student/MyComplaints.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminComplaints from './pages/admin/AdminComplaints.jsx';
import AdminSummary from './pages/admin/AdminSummary.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      {/* Public */}
      <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />

      {/* Student */}
      <Route element={<ProtectedRoute role="student"><AppLayout /></ProtectedRoute>}>
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/student/new" element={<SubmitComplaint />} />
        <Route path="/student/complaints" element={<MyComplaints />} />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute role="admin"><AppLayout /></ProtectedRoute>}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/complaints" element={<AdminComplaints />} />
        <Route path="/admin/summary" element={<AdminSummary />} />
      </Route>

      {/* Anything else */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
