import React, { useEffect, useState } from 'react';
import { User, Member, Transaction } from '../types';
import { dataService } from '../services/dataService';
import { Wallet, TrendingUp, AlertCircle, Calendar, CheckCircle, Clock, Shield, Info, CreditCard, FileText, Download, X, Upload, ChevronDown, HandCoins, LogOut, History, Paperclip, ArrowLeft, Smartphone, Banknote } from 'lucide-react';
import * as XLSX from 'xlsx';

interface MemberPortalProps {
  user: User;
}

export const MemberPortal: React.FC<MemberPortalProps> = ({ user }) => {
  const [member, setMember] = useState<Member | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [lastLogin, setLastLogin] = useState('');
  
  const [selectedYear, setSelectedYear] = useState('2025');

  // Modal States
  const [showPayModal, setShowPayModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showDividendModal, setShowDividendModal] = useState(false);

  // Form States
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payType, setPayType] = useState<'Subscription' | 'Repayment'>('Subscription');
  const [payMonth, setPayMonth] = useState<string>('');
  const [payYear, setPayYear] = useState<string>('2025');
  const [proofFile, setProofFile] = useState<File | null>(null);
  
  // Payment Mode
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Online'>('Online');
  const [paymentRef, setPaymentRef] = useState('');

  const [loanAmount, setLoanAmount] = useState<number | ''>('');
  const [loanReason, setLoanReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const years = ['2023', '2024', '2025'];

  useEffect(() => {
    refreshData();
    // Simulate a last login time
    setLastLogin(new Date().toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }));
  }, [user, selectedYear]);

  const refreshData = () => {
    if (user) {
      const data = dataService.getMemberById(user.id);
      if (data) {
        setMember({ ...data }); // Spread to ensure new ref
        setTransactions(dataService.getTransactionsByMemberId(user.id));
      }
    }
  };

  const handleDownloadStatement = () => {
    if (!member) return;
    
    // Convert transactions to sheet
    const data = transactions.map(t => ({
       Date: t.date,
       Type: t.type,
       Amount: t.amount,
       Mode: t.paymentMode || 'N/A',
       Ref: t.paymentReference || 'N/A',
       Notes: t.notes || '',
       ID: t.id
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Statement");
    XLSX.writeFile(wb, `${member.name}_Statement.xlsx`);
  };

  const handlePayment = () => {
     if (payAmount <= 0) return;
     if (paymentMode === 'Online' && !paymentRef) {
         alert("Please enter Transaction / UPI Reference ID");
         return;
     }

     setIsProcessing(true);
     if (member) {
        dataService.processPayment(
            member.id, 
            payAmount, 
            payType, 
            payMonth || undefined, 
            proofFile, 
            payYear,
            undefined,
            paymentMode,
            paymentRef
        );
        setTimeout(() => {
            setIsProcessing(false);
            setShowPayModal(false);
            setSuccessMessage(`Payment of ₹${payAmount} recorded successfully!`);
            refreshData();
            // Reset Form
            setPayAmount(0);
            setProofFile(null);
            setPaymentRef('');
            setTimeout(() => setSuccessMessage(''), 3000);
        }, 1500);
     }
  };

  const handleLoanRequest = () => {
     if (loanAmount && loanAmount > 0) {
        setIsProcessing(true);
        dataService.submitLoanRequest(user.id, Number(loanAmount), loanReason);
        setTimeout(() => {
            setIsProcessing(false);
            setShowLoanModal(false);
            setSuccessMessage('Loan request submitted for approval.');
            setTimeout(() => setSuccessMessage(''), 3000);
        }, 1000);
     }
  };

  if (!member) return <div>Loading Profile...</div>;

  // Derived Stats
  const yearSubStatus = member.monthlySubscriptionStatus[selectedYear] || {};
  const paidMonthsCount = Object.values(yearSubStatus).filter((s: any) => s.status === 'Paid').length;
  
  // Tenure Calc for Display
  const joinYear = new Date(member.joinDate).getFullYear();
  const currentYear = new Date().getFullYear();
  const tenureYears = Math.max(1, currentYear - joinYear + 1);

  // Filter dividend transactions
  const dividendTxns = transactions.filter(t => t.type === 'Dividend');

  return (
    <div className="space-y-6 pb-20 animate-fade-in">
       {/* Welcome Banner */}
       <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10">
             <div className="flex justify-between items-start">
                <div>
                   <h1 className="text-2xl font-bold mb-1">Hello, {member.name}</h1>
                   <p className="text-slate-300 text-sm flex items-center gap-2">
                     <Shield size={14} className="text-amber-400" /> Member ID: <span className="font-mono">{member.id}</span>
                   </p>
                </div>
                <div className="text-right hidden sm:block">
                   <p className="text-xs text-slate-400">Last Login</p>
                   <p className="text-xs font-mono">{lastLogin}</p>
                </div>
             </div>
             
             <div className="mt-8 flex gap-3">
                <button 
                  onClick={() => setShowPayModal(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
                >
                   <Wallet size={16} /> Make Payment
                </button>
                <button 
                  onClick={handleDownloadStatement}
                  className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors border border-slate-600"
                >
                   <Download size={16} /> Statement
                </button>
             </div>
          </div>
          {/* Background Decor */}
          <div className="absolute right-0 bottom-0 opacity-10">
             <CreditCard size={150} />
          </div>
       </div>

       {successMessage && (
          <div className="bg-green-100 border border-green-200 text-green-800 px-4 py-3 rounded-xl flex items-center gap-3 animate-fade-in shadow-sm">
             <CheckCircle size={20} />
             {successMessage}
          </div>
       )}

       {/* Stats Grid */}
       <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Card 1: Contribution */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
             <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Wallet size={20} /></div>
                <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Active</span>
             </div>
             <p className="text-slate-500 text-xs uppercase font-bold">Total Savings</p>
             <h3 className="text-2xl font-bold text-slate-900 mt-1">₹ {member.totalContribution.toLocaleString()}</h3>
             
             <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                 <span className="text-slate-500">FY {selectedYear} Paid</span>
                 <span className="font-bold text-blue-600">{paidMonthsCount} Months</span>
             </div>
          </div>

          {/* Card 2: Loan Status */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative">
             <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-red-50 rounded-lg text-red-600"><CreditCard size={20} /></div>
                {member.currentLoanOutstanding > 0 && (
                   <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full animate-pulse">Due</span>
                )}
             </div>
             <p className="text-slate-500 text-xs uppercase font-bold">Loan Outstanding</p>
             <h3 className="text-2xl font-bold text-slate-900 mt-1">₹ {member.currentLoanOutstanding.toLocaleString()}</h3>
             
             <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                 {member.currentLoanOutstanding > 0 ? (
                    <button 
                      onClick={() => { setPayType('Repayment'); setShowPayModal(true); }}
                      className="text-red-600 font-bold hover:underline"
                    >
                       Pay EMI Now
                    </button>
                 ) : (
                    <button 
                       onClick={() => setShowLoanModal(true)}
                       className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                    >
                       Apply for Loan
                    </button>
                 )}
                 <span className="text-slate-400">Limit: 5L</span>
             </div>
          </div>

          {/* Card 3: Dividend - UPDATED */}
          <div 
             className="bg-gradient-to-br from-amber-50 to-white p-5 rounded-xl border border-amber-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow group"
             onClick={() => setShowDividendModal(true)}
          >
             <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-amber-100 rounded-lg text-amber-600 group-hover:bg-amber-200 transition-colors">
                    <TrendingUp size={20} />
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">
                   <Clock size={10} /> History
                </div>
             </div>
             <p className="text-slate-500 text-xs uppercase font-bold">Total Dividend Earned</p>
             <h3 className="text-2xl font-bold text-slate-900 mt-1">₹ {member.totalDividendEarned.toLocaleString()}</h3>
             
             <div className="mt-3 pt-3 border-t border-amber-100 text-xs text-amber-700 flex items-center gap-1">
                 <CheckCircle size={12} />
                 <span>Profit Share Distributed</span>
             </div>
          </div>

       </div>

       {/* Transactions List */}
       <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
             <h3 className="font-bold text-slate-800">Recent Transactions</h3>
             <span className="text-xs text-slate-500">Last 10 records</span>
          </div>
          <div className="overflow-x-auto">
             <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                   <tr>
                     <th className="px-6 py-3 w-32">Date</th>
                     <th className="px-6 py-3">Description</th>
                     <th className="px-6 py-3 w-24 text-center">Type</th>
                     <th className="px-6 py-3 w-32 text-right">Amount</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                   {transactions.slice(0, 10).map((txn) => {
                      const isCredit = ['Subscription', 'Repayment', 'Interest', 'Penalty'].includes(txn.type);
                      return (
                         <tr key={txn.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-3 text-slate-500 font-mono text-xs whitespace-nowrap">{txn.date}</td>
                            <td className="px-6 py-3 font-medium text-slate-700">
                               {txn.notes || txn.type}
                               {txn.paymentMode === 'Online' && <span className="ml-1 text-[10px] text-slate-400 bg-slate-100 px-1 rounded">UPI</span>}
                               {txn.attachment && (
                                  <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 text-blue-600 text-[10px] rounded border border-blue-100">
                                     <Paperclip size={8} /> Proof
                                  </span>
                               )}
                            </td>
                            <td className="px-6 py-3 text-center">
                               <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold 
                                  ${txn.type === 'Dividend' ? 'bg-amber-100 text-amber-800' : 
                                    txn.type === 'Loan' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600'}
                               `}>
                                  {txn.type}
                               </span>
                            </td>
                            <td className={`px-6 py-3 text-right font-mono font-bold ${isCredit ? 'text-green-600' : 'text-slate-800'}`}>
                               {isCredit ? '+' : ''} ₹ {txn.amount.toLocaleString()}
                            </td>
                         </tr>
                      )
                   })}
                   {transactions.length === 0 && (
                      <tr>
                         <td colSpan={4} className="px-6 py-8 text-center text-slate-500">No transactions found.</td>
                      </tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>

       {/* === MODALS === */}

       {/* 1. Payment Modal */}
       {showPayModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
             <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-fade-in relative">
                <button 
                  onClick={() => setShowPayModal(false)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
                >
                   <X size={20} />
                </button>

                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                   <Wallet className="text-blue-600" /> Make a Payment
                </h3>

                <div className="space-y-4">
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Payment Type</label>
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                         <button 
                           onClick={() => setPayType('Subscription')}
                           className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${payType === 'Subscription' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}
                         >
                            Subscription
                         </button>
                         <button 
                           onClick={() => setPayType('Repayment')}
                           className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${payType === 'Repayment' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}
                         >
                            Loan Repayment
                         </button>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-3">
                      <div>
                         <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Year</label>
                         <select 
                           className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                           value={payYear}
                           onChange={(e) => setPayYear(e.target.value)}
                         >
                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                         </select>
                      </div>
                      <div>
                         <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Month (Optional)</label>
                         <select 
                           className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                           value={payMonth}
                           onChange={(e) => setPayMonth(e.target.value)}
                         >
                            <option value="">-- General --</option>
                            {months.map(m => <option key={m} value={m}>{m}</option>)}
                         </select>
                      </div>
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount (₹)</label>
                      <input 
                        type="number" 
                        className="w-full p-3 border border-slate-300 rounded-lg font-mono text-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={payAmount}
                        onChange={(e) => setPayAmount(Number(e.target.value))}
                        placeholder="0"
                      />
                   </div>

                   <div>
                       <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Payment Mode</label>
                       <div className="flex gap-2">
                           <button 
                             onClick={() => setPaymentMode('Online')}
                             className={`flex-1 py-2 text-xs font-bold border rounded flex items-center justify-center gap-1 ${paymentMode === 'Online' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-slate-200 text-slate-500'}`}
                           >
                             <Smartphone size={14}/> Online (UPI)
                           </button>
                           <button 
                             onClick={() => setPaymentMode('Cash')}
                             className={`flex-1 py-2 text-xs font-bold border rounded flex items-center justify-center gap-1 ${paymentMode === 'Cash' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'border-slate-200 text-slate-500'}`}
                           >
                             <Banknote size={14}/> Cash
                           </button>
                       </div>
                   </div>

                   {paymentMode === 'Online' && (
                       <div className="animate-in fade-in zoom-in-95">
                         <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Transaction Ref / UPI ID</label>
                         <input 
                            type="text" 
                            className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                            placeholder="e.g. 1234567890"
                            value={paymentRef}
                            onChange={(e) => setPaymentRef(e.target.value)}
                          />
                       </div>
                   )}

                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Proof (Screenshot/PDF)</label>
                      <input 
                        type="file" 
                        className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        onChange={(e) => setProofFile(e.target.files ? e.target.files[0] : null)}
                      />
                   </div>

                   <button 
                      onClick={handlePayment}
                      disabled={isProcessing}
                      className="w-full bg-slate-900 text-white font-bold py-3 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-all mt-2"
                   >
                      {isProcessing ? 'Processing...' : `Pay ₹${payAmount}`}
                   </button>
                </div>
             </div>
          </div>
       )}

       {/* 2. Loan Request Modal */}
       {showLoanModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
             <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-fade-in relative">
                <button 
                  onClick={() => setShowLoanModal(false)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
                >
                   <X size={20} />
                </button>
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                   <CreditCard className="text-red-600" /> Apply for Loan
                </h3>
                <div className="space-y-4">
                   <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-800">
                      Maximum loan eligibility is currently <strong>₹5,00,000</strong>. Approval subject to committee review.
                   </div>
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Requested Amount (₹)</label>
                      <input 
                        type="number" 
                        className="w-full p-3 border border-slate-300 rounded-lg font-mono text-xl font-bold text-slate-800 focus:ring-2 focus:ring-red-500 outline-none"
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(Number(e.target.value))}
                        placeholder="0"
                        max={500000}
                      />
                   </div>
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Reason</label>
                      <textarea 
                        className="w-full p-3 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 outline-none"
                        rows={3}
                        placeholder="e.g., Medical Emergency, Education..."
                        value={loanReason}
                        onChange={(e) => setLoanReason(e.target.value)}
                      ></textarea>
                   </div>
                   <button 
                      onClick={handleLoanRequest}
                      disabled={isProcessing}
                      className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-all"
                   >
                      {isProcessing ? 'Submitting...' : 'Submit Application'}
                   </button>
                </div>
             </div>
          </div>
       )}

       {/* 3. Dividend History Modal - UPDATED */}
       {showDividendModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
             <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-0 animate-fade-in relative overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-amber-100 p-4 border-b border-amber-200 flex justify-between items-center shrink-0">
                   <h3 className="text-lg font-bold text-amber-900 flex items-center gap-2">
                      <TrendingUp className="text-amber-600" /> Dividend History
                   </h3>
                   <button onClick={() => setShowDividendModal(false)} className="text-amber-800 hover:bg-amber-200 p-1 rounded-full">
                      <X size={20} />
                   </button>
                </div>
                
                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                   <div className="text-center mb-6">
                      <p className="text-xs font-bold text-slate-500 uppercase">Total Earned</p>
                      <h2 className="text-4xl font-bold text-slate-900 font-mono">₹ {member.totalDividendEarned.toLocaleString()}</h2>
                   </div>
                   
                   <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 mb-6 text-xs text-slate-600 space-y-1">
                      <div className="flex justify-between">
                         <span>Membership Tenure:</span>
                         <span className="font-bold text-slate-900">{tenureYears} Year{tenureYears > 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex justify-between">
                         <span>Total Contribution Base:</span>
                         <span className="font-bold text-slate-900">₹ {member.totalContribution.toLocaleString()}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 pt-2 border-t border-slate-200 mt-2">
                         *Dividends are typically calculated based on tenure and contribution share.
                      </div>
                   </div>

                   <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">History</h4>
                   <div className="space-y-3">
                      {dividendTxns.length > 0 ? (
                         dividendTxns.map(txn => (
                            <div key={txn.id} className="flex justify-between items-center p-3 bg-white shadow-sm rounded-lg border border-slate-100">
                               <div>
                                  <p className="font-bold text-slate-700 text-sm">{txn.notes}</p>
                                  <p className="text-xs text-slate-400">{txn.date}</p>
                               </div>
                               <span className="font-mono font-bold text-green-600">+ ₹{txn.amount}</span>
                            </div>
                         ))
                      ) : (
                         <div className="text-center py-8 text-slate-400 text-sm">
                            No dividend records found yet.
                         </div>
                      )}
                   </div>
                </div>
                
                <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0">
                   <button 
                     onClick={() => setShowDividendModal(false)}
                     className="w-full py-2.5 bg-slate-900 text-white rounded-lg font-bold text-sm hover:bg-slate-800 transition-colors"
                   >
                     Close Dividend Modal
                   </button>
                </div>
             </div>
          </div>
       )}

    </div>
  );
};