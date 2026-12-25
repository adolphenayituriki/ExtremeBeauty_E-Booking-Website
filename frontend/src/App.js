import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingButtons from './components/FloatingButtons';
import NewServiceNotice from './components/NewServiceNotice';
import Home from './pages/Home';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import About from './pages/About';
import Booking from './pages/Booking';
import NotFound from './pages/NotFound';
import Contact from './pages/Contact';
import Tracking from './pages/Tracking';
import Teaching from './pages/Teaching';
import { AuthProvider, useAuth } from './context/AdminAuthContext';
import { LoyaltyAuthProvider, useLoyaltyAuth } from './context/LoyaltyAuthContext';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import BookingsAdmin from './pages/admin/BookingsAdmin';
import ContactsAdmin from './pages/admin/ContactsAdmin';
import FeedbackAdmin from './pages/admin/FeedbackAdmin';
import ServicesAdmin from './pages/admin/ServicesAdmin';
import ContentAdmin from './pages/admin/ContentAdmin';
import AdminsAdmin from './pages/admin/AdminsAdmin';
import LoyaltyDashboard from './pages/admin/LoyaltyDashboard';
import LoyaltyMembers from './pages/admin/LoyaltyMembers';
import LoyaltyScanner from './pages/admin/LoyaltyScanner';
import MyRewards from './pages/MyRewards';
import JoinRewards from './pages/JoinRewards';
import LoginRewards from './pages/LoginRewards';
import Membership from './pages/Membership';
import MembershipStatus from './pages/MembershipStatus';
import MembershipAdmin from './pages/admin/MembershipAdmin';
import ProfileAdmin from './pages/admin/ProfileAdmin';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const ProtectedRoute = ({ children }) => {
  const { admin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-100"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  // Remember where the admin was going (e.g. a booking link from an email) to return there after login.
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  return children;
};

const OwnerRoute = ({ children }) => {
  const { admin, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-100"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  if (!admin) return <Navigate to="/admin/login" replace />;
  if (admin.role !== 'superadmin') return <Navigate to="/admin" replace />;
  return children;
};

const LoyaltyProtectedRoute = ({ children }) => {
  const { member, loading } = useLoyaltyAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  if (!member) return <Navigate to="/login-rewards" replace />;
  return children;
};

const PublicNavbar = () => { const { pathname } = useLocation(); if (pathname.startsWith('/admin')) return null; return <Navbar />; };
// Focused pages (membership flow and the member rewards page): no footer, floating buttons or pop-ups.
const isFocused = (pathname) => /^\/(membership|my-rewards)(\/|$)/.test(pathname);
const PublicFooter = () => { const { pathname } = useLocation(); if (pathname.startsWith('/admin') || isFocused(pathname)) return null; return <Footer />; };
const PublicFloating = () => { const { pathname } = useLocation(); if (pathname.startsWith('/admin') || isFocused(pathname)) return null; return <FloatingButtons />; };
const PublicNewServiceNotice = () => { const { pathname } = useLocation(); if (pathname.startsWith('/admin') || isFocused(pathname)) return null; return <NewServiceNotice />; };

// `router` is replaced by a static one when the pages are prerendered (scripts/postbuild.js).
function App({ router: RouterComponent = Router, routerProps }) {
  return (
    <AuthProvider>
      <LoyaltyAuthProvider>
        <RouterComponent {...routerProps}>
          <div className="App">
            <ScrollToTop />
            <PublicNavbar />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/services" element={<Services />} />
                <Route path="/service/:slug" element={<ServiceDetail />} />
                <Route path="/about" element={<About />} />
                <Route path="/booking" element={<Booking />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/tracking" element={<Tracking />} />
                <Route path="/teaching" element={<Teaching />} />
                <Route path="/membership" element={<Membership />} />
                <Route path="/membership/status" element={<MembershipStatus />} />
                <Route path="/membership/status/:token" element={<MembershipStatus />} />
                <Route path="/premium" element={<Navigate to="/membership" replace />} />

                <Route path="/join-rewards" element={<JoinRewards />} />
                <Route path="/login-rewards" element={<LoginRewards />} />
                <Route path="/rewards" element={<Navigate to="/join-rewards" replace />} />
                <Route path="/my-rewards" element={<LoyaltyProtectedRoute><MyRewards /></LoyaltyProtectedRoute>} />

                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                  <Route index element={<Dashboard />} />
                  <Route path="profile" element={<ProfileAdmin />} />
                  <Route path="bookings" element={<BookingsAdmin />} />
                  <Route path="contacts" element={<ContactsAdmin />} />
                  <Route path="feedback" element={<FeedbackAdmin />} />
                  <Route path="services" element={<ServicesAdmin />} />
                  <Route path="membership" element={<MembershipAdmin />} />
                  <Route path="content" element={<ContentAdmin />} />
                  <Route path="admins" element={<AdminsAdmin />} />
                  <Route path="loyalty" element={<LoyaltyDashboard />} />
                  <Route path="loyalty/members" element={<LoyaltyMembers />} />
                  <Route path="loyalty/scan" element={<LoyaltyScanner />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <PublicFooter />
            <PublicFloating />
            <PublicNewServiceNotice />
            <ToastContainer position="top-right" autoClose={4000} hideProgressBar={false} newestOnTop closeOnClick pauseOnFocusLoss draggable pauseOnHover theme="dark" />
          </div>
        </RouterComponent>
      </LoyaltyAuthProvider>
    </AuthProvider>
  );
}

export default App;
