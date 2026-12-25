import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { ForgotPassword } from './pages/ForgotPassword.jsx';
import { Help } from './pages/Help.jsx';
import { IncidentDetail } from './pages/IncidentDetail.jsx';
import { IncidentList } from './pages/IncidentList.jsx';
import { IncidentNew } from './pages/IncidentNew.jsx';
import { Login } from './pages/Login.jsx';
import { NotFound } from './pages/NotFound.jsx';
import { Notifications } from './pages/Notifications.jsx';
import { OnCall } from './pages/OnCall.jsx';
import { Profile } from './pages/Profile.jsx';
import { Register } from './pages/Register.jsx';
import { ResetPassword } from './pages/ResetPassword.jsx';
import { Services } from './pages/Services.jsx';
import { Team } from './pages/Team.jsx';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/help" element={<Help />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="/incidents" element={<IncidentList />} />
            <Route path="/incidents/new" element={<IncidentNew />} />
            <Route path="/incidents/:id" element={<IncidentDetail />} />
            <Route path="/services" element={<Services />} />
            <Route path="/on-call" element={<OnCall />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/team" element={<Team />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
