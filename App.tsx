import React, { useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { MembersList } from './components/MembersList';
import { MemberDetails } from './components/MemberDetails';
import { NewEntry } from './components/NewEntry';
import { BalanceSheet } from './components/BalanceSheet';
import { LoanReport } from './components/LoanReport';
import { SubscriptionReport } from './components/SubscriptionReport';
import { Settings } from './components/Settings';
import { Login } from './components/Login';
import { MemberPortal } from './components/MemberPortal';
import { User } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          {/* Public / Login Route */}
          <Route 
            path="/login" 
            element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" replace />} 
          />

          {/* Protected Routes */}
          {user ? (
            user.role === 'Admin' ? (
              // Admin Routes
              <>
                <Route path="/" element={<BalanceSheet />} />
                <Route path="/subscriptions" element={<SubscriptionReport />} />
                <Route path="/loans" element={<LoanReport />} />
                <Route path="/members" element={<MembersList />} />
                <Route path="/members/:id" element={<MemberDetails />} />
                <Route path="/entry" element={<NewEntry />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            ) : (
              // Member Routes
              <>
                <Route path="/" element={<MemberPortal user={user} />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            )
          ) : (
            // Redirect to Login if not authenticated
            <Route path="*" element={<Navigate to="/login" replace />} />
          )}
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;