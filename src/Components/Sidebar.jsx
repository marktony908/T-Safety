import React from 'react';
import { X, Home, Info, LayoutDashboard, LogOut, User } from 'lucide-react';

const Sidebar = ({ 
  isOpen, 
  onClose, 
  onNavigate, 
  currentPage, 
  isLoggedIn, 
  user,
  onLogout 
}) => {
  const handleNavigate = (page) => {
    onNavigate(page);
    onClose();
  };

  const menuItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'about', label: 'About', icon: Info },
    ...(isLoggedIn ? [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] : [])
  ];

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-80 bg-slate-900/95 backdrop-blur-xl transform transition-transform duration-300 ease-in-out z-50 md:hidden border-r border-slate-700/50
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <span className="text-xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            Menu
          </span>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all duration-200"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        
        <nav className="mt-8">
          <div className="px-6 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                  currentPage === item.id
                    ? 'bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <item.icon className="h-5 w-5 mr-3" />
                {item.label}
              </button>
            ))}
          </div>
          
          {isLoggedIn && (
            <div className="mt-12 pt-6 border-t border-slate-700/50 px-6">
              <div className="flex items-center mb-6 p-4 bg-slate-800/30 rounded-xl border border-slate-700/30">
                <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full flex items-center justify-center mr-3">
                  <User className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-white font-medium">{user?.name || 'User'}</p>
                  <p className="text-slate-400 text-sm">
                    {user?.isPaid ? 'Premium Member' : 'Payment Pending'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full flex items-center px-4 py-3 rounded-xl font-medium text-slate-300 hover:text-white hover:bg-red-500/10 hover:border-red-500/20 border border-transparent transition-all duration-200"
              >
                <LogOut className="h-5 w-5 mr-3" />
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </>
  );
};

export default Sidebar;