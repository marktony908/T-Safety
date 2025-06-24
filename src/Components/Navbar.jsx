import React from 'react';
import { Shield, Menu, User, LogOut } from 'lucide-react';

const Navbar = ({ 
  onNavigate, 
  currentPage, 
  isLoggedIn, 
  user,
  onLogout, 
  onToggleSidebar 
}) => {
  return (
    <nav className="bg-slate-900/95 backdrop-blur-lg border-b border-slate-700/50 sticky top-0 z-50 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <button
              onClick={onToggleSidebar}
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all duration-200"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex items-center ml-2 md:ml-0 group cursor-pointer" onClick={() => onNavigate('home')}>
              <div className="relative">
                <Shield className="h-10 w-10 text-emerald-400 mr-3 group-hover:text-emerald-300 transition-colors duration-200" />
                <div className="absolute inset-0 bg-emerald-400/20 rounded-full blur-lg group-hover:bg-emerald-300/30 transition-all duration-200"></div>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                T Safety
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <button
              onClick={() => onNavigate('home')}
              className={`relative px-4 py-2 text-sm font-medium transition-all duration-200 rounded-lg ${
                currentPage === 'home' 
                  ? 'text-emerald-400 bg-emerald-400/10' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              Home
              {currentPage === 'home' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full"></div>
              )}
            </button>
            <button
              onClick={() => onNavigate('about')}
              className={`relative px-4 py-2 text-sm font-medium transition-all duration-200 rounded-lg ${
                currentPage === 'about' 
                  ? 'text-emerald-400 bg-emerald-400/10' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              About
              {currentPage === 'about' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full"></div>
              )}
            </button>
            {isLoggedIn && (
              <button
                onClick={() => onNavigate('dashboard')}
                className={`relative px-4 py-2 text-sm font-medium transition-all duration-200 rounded-lg ${
                  currentPage === 'dashboard' 
                    ? 'text-emerald-400 bg-emerald-400/10' 
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                Dashboard
                {currentPage === 'dashboard' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full"></div>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center text-slate-300 bg-slate-800/50 px-3 py-2 rounded-lg">
                  <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full flex items-center justify-center mr-2">
                    <User className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{user?.name || 'User'}</span>
                    {user?.isPaid ? (
                      <span className="text-xs text-emerald-400">Premium</span>
                    ) : (
                      <span className="text-xs text-orange-400">Pending</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="flex items-center px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-red-500/10 hover:border-red-500/20 border border-transparent rounded-lg transition-all duration-200"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('auth')}
                className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-6 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-lg hover:shadow-emerald-500/25 transform hover:scale-105"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;