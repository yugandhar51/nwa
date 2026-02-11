import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../services/dataService';
import { Member } from '../types';
import { Search, Download, Filter, Eye, MapPin, Phone, Trash2 } from 'lucide-react';
import { ApprovalModal } from './ApprovalModal';

export const MembersList: React.FC = () => {
  const navigate = useNavigate();
  const [members, setMembers] = useState<Member[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'All' | 'Defaulters'>('All');
  
  // Deletion State
  const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null);

  useEffect(() => {
    setMembers(dataService.getMembers());
  }, []);

  const refreshList = () => {
    setMembers([...dataService.getMembers()]);
  };

  const handleDeleteMember = () => {
    if (deleteMemberId) {
      dataService.deleteMember(deleteMemberId);
      refreshList();
      setDeleteMemberId(null);
    }
  };

  // Helper to calculate pending dues dynamically for 2025
  const getPendingDues = (member: Member) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const yearData = member.monthlySubscriptionStatus['2025'] || {};
    const pendingMonths = months.filter(m => (yearData[m]?.status || 'Due') !== 'Paid').length;
    return pendingMonths * 1000;
  };

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const matchesSearch = 
        member.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        member.id.toLowerCase().includes(searchTerm.toLowerCase());
      
      const pendingDues = getPendingDues(member);
      const matchesFilter = filter === 'All' ? true : pendingDues > 0;
      
      return matchesSearch && matchesFilter;
    });
  }, [members, searchTerm, filter]);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Member Register</h1>
          <p className="text-slate-500 text-sm">Total payments and up-to-date balances for all members.</p>
        </div>
        <button className="flex items-center gap-2 bg-white border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 text-slate-700">
          <Download size={16} />
          Export Excel
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100 sticky top-0 z-20">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by Name or Member ID..." 
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
           <button 
            onClick={() => setFilter('All')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'All' ? 'bg-blue-100 text-blue-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
           >
             All
           </button>
           <button 
            onClick={() => setFilter('Defaulters')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'Defaulters' ? 'bg-red-100 text-red-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
           >
             <Filter size={14} /> Dues
           </button>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-700">Member ID</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Name & Location</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-right">Total Subscription Amount</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-right">Dividend Earned</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-right">Total Loan Taken</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-right">Pending Loan Amount</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-center">Subscription Status</th>
                <th className="px-6 py-4 font-semibold text-slate-700 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((member) => {
                const pendingDues = getPendingDues(member);
                return (
                <tr key={member.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 font-medium text-slate-600">{member.id}</td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-800">{member.name}</div>
                    <div className="text-xs text-slate-500">{member.location}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-emerald-600">
                    ₹ {member.totalContribution.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right text-slate-600">
                    ₹ {member.totalDividendEarned.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right text-slate-600">
                    ₹ {member.totalLoanTaken.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {member.currentLoanOutstanding > 0 ? (
                      <span className="font-bold text-orange-600">₹ {member.currentLoanOutstanding.toLocaleString()}</span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {pendingDues > 0 ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Due: ₹{pendingDues.toLocaleString()}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Up to Date
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => navigate(`/members/${member.id}`)}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded transition-colors"
                        title="View Account Ledger"
                      >
                        <Eye size={18} />
                      </button>
                      <button 
                        onClick={() => setDeleteMemberId(member.id)}
                        className="text-slate-300 hover:text-red-600 hover:bg-red-50 p-2 rounded transition-colors group-hover:text-slate-400"
                        title="Delete Member (Requires Auth)"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 text-xs text-slate-500">
          Showing {filteredMembers.length} of {members.length} members
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {filteredMembers.map(member => {
            const pendingDues = getPendingDues(member);
            return (
            <div key={member.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-2" onClick={() => navigate(`/members/${member.id}`)}>
                    <div>
                        <h3 className="font-bold text-slate-800">{member.name}</h3>
                        <p className="text-xs text-slate-400 font-mono">{member.id}</p>
                    </div>
                    {pendingDues > 0 ? (
                        <span className="text-[10px] font-bold bg-red-100 text-red-700 px-2 py-1 rounded-full">Sub Due: ₹{pendingDues}</span>
                    ) : (
                        <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded-full">Sub Active</span>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm mt-3 border-t border-slate-50 pt-3" onClick={() => navigate(`/members/${member.id}`)}>
                    <div>
                        <p className="text-xs text-slate-400 mb-0.5">Total Subscription</p>
                        <p className="font-bold text-emerald-600">₹{member.totalContribution.toLocaleString()}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400 mb-0.5">Pending Loan</p>
                        <p className={`font-bold ${member.currentLoanOutstanding > 0 ? 'text-red-600' : 'text-slate-600'}`}>
                            ₹{member.currentLoanOutstanding.toLocaleString()}
                        </p>
                    </div>
                </div>

                <div className="flex items-center justify-between mt-3 text-xs text-slate-500">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1"><MapPin size={12}/> {member.location}</div>
                      <div className="flex items-center gap-1"><Phone size={12}/> {member.phone}</div>
                    </div>
                    <button 
                      onClick={() => setDeleteMemberId(member.id)}
                      className="text-red-400 hover:text-red-600 p-1"
                    >
                      <Trash2 size={16} />
                    </button>
                </div>
            </div>
        )})}
      </div>

      <ApprovalModal 
          isOpen={!!deleteMemberId}
          onClose={() => setDeleteMemberId(null)}
          onConfirm={handleDeleteMember}
          title="Delete Member?"
          description={`Are you sure you want to remove member ${deleteMemberId}? This will delete all associated transaction history.`}
       />
    </div>
  );
};