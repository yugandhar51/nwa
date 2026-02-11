import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, PlusCircle, CalendarDays, Landmark, Settings } from 'lucide-react';

export const Sidebar: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const links = [
    { to: '/', icon: <Landmark size={20} />, label: 'Treasury & Portfolio' },
    { to: '/subscriptions', icon: <CalendarDays size={20} />, label: 'Monthly Subscriptions' },
    { to: '/loans', icon: <CreditCard size={20} />, label: 'Loan Report' },
    { to: '/members', icon: <Users size={20} />, label: 'Members List' },
    { to: '/entry', icon: <PlusCircle size={20} />, label: 'New Entry' },
    { to: '/settings', icon: <Settings size={20} />, label: 'Settings' },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-30
        w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col shadow-xl
      `}>
        <div className="h-16 flex items-center px-6 bg-slate-950 border-b border-slate-800">
          <div className="font-bold text-xl tracking-wider text-amber-400">NWA BANKING</div>
        </div>

        <div className="flex-1 py-6 space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => window.innerWidth < 1024 && onClose()}
              className={({ isActive }) => `
                flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors border-l-4
                ${isActive 
                  ? 'bg-slate-800 text-amber-400 border-amber-400' 
                  : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-white'}
              `}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-slate-900 text-xs font-bold">
              AD
            </div>
            <div>
              <p className="text-sm font-medium text-white">Admin User</p>
              <p className="text-xs text-slate-500">Access Level: Full</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};