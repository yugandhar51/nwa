import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { dataService } from '../services/dataService';
import { Member, Transaction } from '../types';
import { 
  ArrowLeft, User, Phone, MapPin, Calendar, 
  Wallet, TrendingUp, AlertCircle, FileText, 
  Download, Printer, CreditCard, ArrowUpRight, ArrowDownLeft,
  CalendarDays, PieChart, Paperclip, ChevronDown, Trash2
} from 'lucide-react';
import { ApprovalModal } from './ApprovalModal';

export const MemberDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<Member | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedYear, setSelectedYear] = useState('2025');

  // Deletion state
  const [deleteTxnId, setDeleteTxnId] = useState<string | null>(null);

  const loadData = () => {
    if (id) {
      const mem = dataService.getMemberById(id);
      if (mem) {
        setMember({...mem}); // Clone to trigger re-render on mutation
        setTransactions([...dataService.getTransactionsByMemberId(id)]);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleDeleteTransaction = () => {
    if (deleteTxnId) {
       dataService.deleteTransaction(deleteTxnId);
       loadData(); // Reload data to reflect balance changes
       setDeleteTxnId(null);
    }
  };

  if (!member) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-500">
        <p>Member not found</p>
        <button 
          onClick={() => navigate('/members')}
          className="mt-4 text-blue-600 hover:underline flex items-center gap-2"
        >
          <ArrowLeft size={16} /> Back to List
        </button>
      </div>
    );
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const years = ['2023', '2024', '2025'];
  
  // Calculate pending for CURRENT year for dashboard summary
  const currentYearData = member.monthlySubscriptionStatus['2025'] || {};
  const pendingMonths = months.filter(m => (currentYearData[m]?.status || 'Due') !== 'Paid').length;
  const pendingSubscriptionAmount = pendingMonths * 1000;

  return (
    <div className="space-y-8 animate-fade-in pb-10 print-container">
      {/* Navigation Header */}
      <div className="flex items-center gap-4 no-print">
        <button 
          onClick={() => navigate('/members')}
          className="p-2 rounded-full hover:bg-slate-200 text-slate-600 transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
           <h1 className="text-xl font-bold text-slate-800">Member Profile</h1>
           <p className="text-xs text-slate-500">Viewing details for {member.name}</p>
        </div>
        <div className="ml-auto flex gap-2">
           <button 
             onClick={() => window.print()}
             className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm text-slate-600 hover:bg-slate-50"
           >
             <Printer size={16} /> Print
           </button>
        </div>
      </div>

      {/* Identity Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="h-20 w-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 border-2 border-slate-200 no-print">
          <User size={40} />
        </div>
        
        <div className="flex-1">
           <div className="flex flex-wrap items-center gap-3 mb-1">
             <h2 className="text-2xl font-bold text-slate-900">{member.name}</h2>
             <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-mono rounded">ID: {member.id}</span>
             <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${member.status === 'Active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
               {member.status}
             </span>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                 <Phone size={16} className="text-slate-400" /> {member.phone}
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                 <MapPin size={16} className="text-slate-400" /> {member.location}
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                 <Calendar size={16} className="text-slate-400" /> Joined: {member.joinDate}
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                 <User size={16} className="text-slate-400" /> {member.fatherName || 'N/A'}
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* SECTION 1: MONTHLY SUBSCRIPTION */}
        <div className="space-y-4">
           <div className="flex items-center justify-between text-blue-700 font-bold border-b border-blue-100 pb-2">
             <div className="flex items-center gap-2">
                <CalendarDays size={20} /> 
                <h2>Subscription Details</h2>
             </div>
             
             {/* Year Toggle */}
             <select 
                className="bg-blue-50 text-blue-700 text-sm border-none rounded focus:ring-0 cursor-pointer"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
             >
                {years.map(y => <option key={y} value={y}>{y}</option>)}
             </select>
           </div>
           
           <div className="bg-blue-50 rounded-xl p-5 border border-blue-100 flex justify-between items-center">
              <div>
                <p className="text-xs text-blue-600 uppercase font-bold mb-1">Total Savings</p>
                <p className="text-3xl font-mono font-bold text-slate-900">₹ {member.totalContribution.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">Includes all years</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-blue-600 uppercase font-bold mb-1">Dues ({selectedYear})</p>
                <p className={`text-xl font-mono font-bold ${pendingSubscriptionAmount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  ₹ {((months.filter(m => (member.monthlySubscriptionStatus[selectedYear] || {})[m]?.status !== 'Paid').length) * 1000).toLocaleString()}
                </p>
              </div>
           </div>

           {/* Monthly Grid */}
           <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
             <h3 className="text-xs font-bold text-slate-500 uppercase mb-4">Subscription History ({selectedYear})</h3>
             <div className="grid grid-cols-4 gap-2">
               {months.map(m => {
                 const yearData = member.monthlySubscriptionStatus[selectedYear] || {};
                 const status = yearData[m]?.status;
                 return (
                   <div key={m} className={`
                     flex flex-col items-center justify-center p-2 rounded border text-center
                     ${status === 'Paid' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : ''}
                     ${status === 'Due' || !status ? 'bg-red-50 border-red-100 text-red-700' : ''}
                   `}>
                     <span className="text-[10px] font-bold uppercase">{m}</span>
                     <span className="text-xs font-semibold">{status || 'Due'}</span>
                   </div>
                 )
               })}
             </div>
           </div>
        </div>

        {/* SECTION 2: LOAN DETAILS */}
        <div className="space-y-4">
           <div className="flex items-center gap-2 text-amber-700 font-bold border-b border-amber-100 pb-2">
             <PieChart size={20} /> 
             <h2>Loan Account Details</h2>
           </div>

           <div className="bg-amber-50 rounded-xl p-5 border border-amber-100 flex justify-between items-center">
              <div>
                <p className="text-xs text-amber-600 uppercase font-bold mb-1">Outstanding Loan</p>
                <p className={`text-3xl font-mono font-bold ${member.currentLoanOutstanding > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                   ₹ {member.currentLoanOutstanding.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                   Sanctioned: {member.loanSanctionedDate || 'N/A'} • ₹{member.totalLoanTaken.toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                 {member.currentLoanOutstanding > 0 ? (
                    <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold border border-red-200">Active</span>
                 ) : (
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold border border-emerald-200">Closed</span>
                 )}
              </div>
           </div>

            {/* Loan Monthly Grid (EMI) */}
           <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
             <h3 className="text-xs font-bold text-slate-500 uppercase mb-4">Loan Repayment Schedule (2025)</h3>
             <div className="grid grid-cols-4 gap-2">
               {months.map(m => {
                 const statusObj = member.monthlyEmiStatus[m];
                 const status = statusObj?.status;
                 return (
                   <div key={m} className={`
                     flex flex-col items-center justify-center p-2 rounded border text-center
                     ${status === 'Paid' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : ''}
                     ${status === 'Due' ? 'bg-amber-50 border-amber-100 text-amber-700' : ''}
                     ${!status || status === 'N/A' ? 'bg-slate-50 border-slate-100 text-slate-300' : ''}
                   `}>
                     <span className="text-[10px] font-bold uppercase">{m}</span>
                     <span className="text-xs font-semibold">{status === 'N/A' ? '-' : status || '-'}</span>
                   </div>
                 )
               })}
             </div>
           </div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="mt-8 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
         <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <FileText size={18} className="text-slate-500" /> Consolidated Transaction History
          </h3>
          <span className="text-xs text-slate-400 bg-white px-2 py-1 rounded border border-slate-100">
             {transactions.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
             <thead className="bg-white text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 w-32 whitespace-nowrap">Date</th>
                  <th className="px-6 py-3 w-32 whitespace-nowrap">Txn ID</th>
                  <th className="px-6 py-3 w-32 whitespace-nowrap">Member ID</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3 w-32 text-center">Category</th>
                  <th className="px-6 py-3 w-32 text-right">Amount</th>
                  <th className="px-6 py-3 w-16 text-center">Action</th>
                </tr>
             </thead>
             <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                      No transactions found for this member.
                    </td>
                  </tr>
                ) : (
                  transactions.map((txn) => {
                    const isBankIn = ['Subscription', 'Repayment', 'Interest', 'Penalty'].includes(txn.type);
                    
                    return (
                      <tr key={txn.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-3 font-mono text-slate-600 whitespace-nowrap">{txn.date}</td>
                        <td className="px-6 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">{txn.id}</td>
                        <td className="px-6 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{txn.memberId}</td>
                        <td className="px-6 py-3">
                          <p className="text-slate-800 font-medium line-clamp-1" title={txn.notes || txn.type}>{txn.notes || txn.type}</p>
                          <div className="flex gap-2 mt-1">
                             {txn.paymentMode === 'Online' && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100">
                                   UPI/Net
                                </span>
                             )}
                             {txn.attachment && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                                  <Paperclip size={10} /> Proof Attached
                                </span>
                             )}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border inline-block min-w-[80px]
                            ${txn.type === 'Loan' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                            ${txn.type === 'Subscription' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                            ${txn.type === 'Dividend' ? 'bg-green-50 text-green-700 border-green-200' : ''}
                            ${txn.type === 'Repayment' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                            ${txn.type === 'Interest' ? 'bg-purple-50 text-purple-700 border-purple-200' : ''}
                            ${txn.type === 'Penalty' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                            ${txn.type === 'Expense' ? 'bg-gray-100 text-gray-700 border-gray-200' : ''}
                          `}>
                            {txn.type}
                          </span>
                        </td>
                        <td className={`px-6 py-3 text-right font-mono font-bold whitespace-nowrap ${isBankIn ? 'text-green-600' : 'text-red-600'}`}>
                           {isBankIn ? '+' : '-'} ₹ {txn.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-3 text-center">
                             <button 
                               onClick={() => setDeleteTxnId(txn.id)}
                               className="text-slate-300 hover:text-red-500 transition-colors p-1"
                               title="Delete Transaction"
                             >
                                <Trash2 size={16} />
                             </button>
                        </td>
                      </tr>
                    );
                  })
                )}
             </tbody>
          </table>
        </div>
      </div>

      <ApprovalModal 
          isOpen={!!deleteTxnId}
          onClose={() => setDeleteTxnId(null)}
          onConfirm={handleDeleteTransaction}
          title="Delete Transaction?"
          description="Are you sure you want to delete this transaction record? This may affect the member's current balance."
       />
    </div>
  );
};