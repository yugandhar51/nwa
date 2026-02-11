import React, { useState } from 'react';
import { dataService } from '../services/dataService';
import { User } from '../types';
import { ShieldCheck, User as UserIcon, Lock, ArrowRight } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier || !password) {
      setError("Please enter both ID/Phone and password");
      return;
    }

    const result = dataService.authenticate(identifier, password);
    
    if (result.success && result.user) {
      onLogin(result.user);
    } else {
      setError(result.message || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col md:flex-row h-[500px]">
        
        {/* Left Side - Branding */}
        <div className="bg-amber-500 md:w-1/2 p-10 flex flex-col justify-between text-slate-900 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-slate-900 p-2 rounded-lg text-white">
                 <ShieldCheck size={32} />
              </div>
              <h1 className="text-2xl font-bold tracking-wider">NWA BANKING</h1>
            </div>
            <h2 className="text-4xl font-extrabold mb-4 leading-tight">Secure <br/>Financial <br/>Portal</h2>
            <p className="font-medium text-slate-800 opacity-80">
              Manage your contributions, track loans, and view dividends in real-time.
            </p>
          </div>
          
          <div className="text-xs font-semibold relative z-10">
            &copy; 2025 Nayak Welfare Association
          </div>

          {/* Abstract pattern */}
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-amber-400 rounded-full opacity-50"></div>
          <div className="absolute top-12 -right-12 w-32 h-32 bg-amber-300 rounded-full opacity-50"></div>
        </div>

        {/* Right Side - Login Form */}
        <div className="md:w-1/2 p-10 flex flex-col justify-center bg-slate-50">
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-slate-800">
              {isAdmin ? 'Admin Login' : 'Member Login'}
            </h3>
            <p className="text-slate-500 text-sm">
              {isAdmin ? 'Enter your administrative credentials.' : 'Enter your Member ID or Phone Number.'}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1">
                {isAdmin ? 'Username' : 'Member ID / Phone'}
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-3 text-slate-400" size={18} />
                <input 
                  type="text"
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-800"
                  placeholder={isAdmin ? 'admin' : 'e.g., MEM001'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                <input 
                  type="password"
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-800"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-2 rounded border border-red-200">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              className="w-full bg-slate-900 text-white font-bold py-3 rounded-lg hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
            >
              Sign In <ArrowRight size={18} />
            </button>
          </form>

          <div className="mt-6 text-center">
            <button 
              onClick={() => { setIsAdmin(!isAdmin); setError(''); setIdentifier(''); setPassword(''); }}
              className="text-sm text-amber-600 font-semibold hover:underline"
            >
              {isAdmin ? 'Login as Member' : 'Login as Admin'}
            </button>
          </div>
          
          {!isAdmin && (
            <div className="mt-4 text-center">
              <p className="text-xs text-slate-400">Default password for members: 123456</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};