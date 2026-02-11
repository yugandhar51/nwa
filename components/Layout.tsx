import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Menu, Bell, LogOut, User as UserIcon } from 'lucide-react';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // If no user is logged in, show full screen (Login page)
  if (!user) {
    return <div className="min-h-screen bg-slate-100">{children}</div>;
  }

  // If Member, show simplified layout without sidebar (or a member specific sidebar if needed)
  if (user.role === 'Member') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
         {/* Member Header */}
         <header className="bg-white border-b border-slate-200 h-16 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm no-print">
           <div className="font-bold text-xl tracking-wider text-amber-500 flex items-center gap-2">
             <span className="bg-slate-900 text-white p-1 rounded">NWA</span> BANKING
           </div>
           
           <div className="flex items-center gap-4">
             <button onClick={onLogout} className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-red-600 transition-colors">
               <LogOut size={18} />
               <span className="hidden sm:inline">Sign Out</span>
             </button>
             <div className="h-9 w-9 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-500">
                <UserIcon size={20} />
             </div>
           </div>
         </header>

         {/* Member Content */}
         <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full print-container">
           {children}
         </main>
      </div>
    );
  }

  // Admin Layout
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <div className="no-print h-full">
         <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 no-print">
          <button 
            className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-md"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>

          <div className="flex items-center gap-4 ml-auto">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-800">{user.name}</p>
              <p className="text-xs text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-full inline-block">Administrator</p>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-red-600 transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Main Content Scrollable */}
        <main className="flex-1 overflow-auto p-4 lg:p-8 custom-scrollbar print-container">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};