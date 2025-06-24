import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import Navbar from "./Navbar";
import Sidebar from './Sidebar';
import Hero from './Hero';
import Features from './Features';
import About from './About';
import Dashboard from './Dashboard';
import Auth from './Auth';
import PaymentModal from './PaymentModal';
import ApiService from '../utils/api';
import toast from 'react-hot-toast';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState('initial');
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on app load
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const token = localStorage.getItem('tsafety_token');
        if (token) {
          ApiService.setToken(token);
          const response = await ApiService.getUserProfile();
          setUser(response.user);
          setIsLoggedIn(true);
          setCurrentPage('dashboard');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        ApiService.removeToken();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const handleLogin = async (userData) => {
    try {
      let response;
      
      if (userData.isLogin) {
        response = await ApiService.login({
          email: userData.email,
          password: userData.password
        });
      } else {
        response = await ApiService.register({
          name: userData.name,
          email: userData.email,
          phone: userData.phone,
          country: userData.country,
          countryName: userData.countryName,
          phonePrefix: userData.phonePrefix,
          currency: userData.currency,
          password: userData.password
        });
      }

      setUser(response.user);
      setIsLoggedIn(true);
      
      // Check if user needs to pay
      if (!response.user.isPaid) {
        setPaymentPlan('initial');
        setShowPaymentModal(true);
      } else {
        setCurrentPage('dashboard');
      }

      toast.success(response.message);
      return { success: true };
    } catch (error) {
      toast.error(error.message);
      return { success: false, error: error.message };
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
    setCurrentPage('home');
    ApiService.removeToken();
    toast.success('Logged out successfully');
  };

  const handlePaymentSuccess = async (paymentData) => {
    try {
      // Refresh user data to get updated payment status
      const response = await ApiService.getUserProfile();
      setUser(response.user);
      setCurrentPage('dashboard');
      toast.success('Payment completed successfully!');
    } catch (error) {
      console.error('Error refreshing user data:', error);
      // Still proceed to dashboard even if refresh fails
      setCurrentPage('dashboard');
    }
  };

  const renderPage = () => {
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-400"></div>
        </div>
      );
    }

    if (!isLoggedIn && (currentPage === 'dashboard')) {
      return <Auth onLogin={handleLogin} />;
    }

    switch (currentPage) {
      case 'home':
        return (
          <>
            <Hero onGetStarted={() => setCurrentPage('auth')} />
            <Features />
          </>
        );
      case 'about':
        return <About />;
      case 'auth':
        return <Auth onLogin={handleLogin} />;
      case 'dashboard':
        if (!isLoggedIn) {
          return <Auth onLogin={handleLogin} />;
        }
        return (
          <Dashboard 
            user={user} 
            onUserUpdate={setUser}
            onShowPayment={(planType) => {
              setPaymentPlan(planType);
              setShowPaymentModal(true);
            }}
          />
        );
      default:
        return (
          <>
            <Hero onGetStarted={() => setCurrentPage('auth')} />
            <Features />
          </>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800">
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1e293b',
            color: '#ffffff',
            border: '1px solid #334155'
          }
        }}
      />
      
      <Navbar 
        onNavigate={setCurrentPage} 
        currentPage={currentPage}
        isLoggedIn={isLoggedIn}
        user={user}
        onLogout={handleLogout}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      
      <Sidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNavigate={setCurrentPage}
        currentPage={currentPage}
        isLoggedIn={isLoggedIn}
        user={user}
        onLogout={handleLogout}
      />
      
      <main className="relative">
        {renderPage()}
      </main>

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={handlePaymentSuccess}
        userCountry={user?.country || 'KE'}
        planType={paymentPlan}
      />
    </div>
  );
}

export default App;