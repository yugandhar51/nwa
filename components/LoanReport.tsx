import React, { useState, useEffect } from 'react';
import { dataService } from '../services/dataService';
import { Member } from '../types';
import { Search, ChevronDown, Check, X, Wallet, Upload, Info, Paperclip, CheckCircle } from 'lucide-react';
import { ApprovalModal } from './ApprovalModal';

export const LoanReport: React.FC = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeMenuMonth, setActiveMenuMonth] = useState<string | null>(null);

  // Bulk Update State
  const [bulkAction, setBulkAction] = useState<{ month: string, status: 'Paid' | 'Due' } | null>(null);

  // Payment/Update Modal
  const [paymentModal, setPaymentModal] = useState<{
      memberId: string, 
      month: string, 
      name: string,
      isUpdate: boolean,
      txnId?: string,
      existingProof?: string
  } | null>(null);

  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [proofFile, setProofFile] = useState<File | null>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setMembers([...dataService.getMembers().filter(m => m.totalLoanTaken > 0)]);
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const filteredMembers = members.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const handleCellClick = (memberId: string, month: string, statusObj: { status: 'Paid' | 'Due' | 'N/A'; txnId?: string; hasProof?: boolean } | undefined) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    const status = statusObj?.status || 'Due';
    const isUpdate = status === 'Paid';
    
    // Determine existing proof name if update
    let existingProof = '';
    if (isUpdate && statusObj?.txnId) {
        const txns = dataService.getTransactionsByMemberId(memberId);
        const txn = txns.find(t => t.id === statusObj.txnId);
        if (txn?.attachment) existingProof = txn.attachment;
    }

    setPaymentModal({ 
        memberId, 
        month, 
        name: member.name, 
        isUpdate,
        txnId: statusObj?.txnId,
        existingProof
    });

    if (isUpdate) {
        setPaymentAmount(0); // Not relevant for update only
    } else {
        // Default amount logic for new payment
        const principalPart = Math.min(5000, member.currentLoanOutstanding);
        const interestPart = 500;
        setPaymentAmount(principalPart + interestPart); 
    }
    setProofFile(null);
  };

  const confirmAction = () => {
    if (paymentModal) {
      if (paymentModal.isUpdate) {
          if (proofFile) {
             dataService.updateLoanProof(paymentModal.memberId, paymentModal.month, proofFile, paymentModal.txnId);
          }
      } else {
          if (paymentAmount > 0) {
             dataService.recordLoanPayment(paymentModal.memberId, paymentModal.month, paymentAmount, proofFile);
          }
      }
      refreshData();
      setPaymentModal(null);
      setPaymentAmount(0);
      setProofFile(null);
    }
  };

  // Triggered by UI Button
  const initiateBulkUpdate = (month: string, status: 'Paid' | 'Due') => {
    setBulkAction({ month, status });
    setActiveMenuMonth(null);
  };

  // Triggered by Approval Modal
  const executeBulkUpdate = () => {
    if (bulkAction) {
        dataService.bulkUpdateMonthlyEmiStatus(bulkAction.month, bulkAction.status);
        refreshData();
        setBulkAction(null);
    }
  };

  const getPendingLoanAmount = () => {
      if (!paymentModal) return 0;
      const m = members.find(x => x.id === paymentModal.memberId);
      return m ? m.currentLoanOutstanding : 0;
  }

  const currentOutstanding = getPendingLoanAmount();

  // Calculate Breakdown for Display
  const interestComponent = paymentAmount >= 500 ? 500 : paymentAmount;
  const principalComponent = Math.max(0, paymentAmount - 500);

  return (
    <div className="space-y-4 animate-fade-in" onClick={() => setActiveMenuMonth(null)}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-yellow-400 p-4 rounded-t-lg shadow-sm gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Loan Report - 2025</h1>
          <p className="text-xs text-yellow-900 mt-1">
             Repayment Rule: 20 Months x ₹5,000 Principal + ₹500 Interest.
          </p>
        </div>
        <div className="relative w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-600" size={16} />
          <input 
            type="text" 
            placeholder="Search Member..." 
            className="w-full sm:w-64 pl-9 pr-3 py-1.5 rounded border border-yellow-600 bg-yellow-50 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white border-2 border-slate-800 shadow-md overflow-hidden min-h-[500px]">
        <div className="overflow-x-auto custom-scrollbar h-full">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-yellow-100 text-slate-900">
                <th className="border border-slate-400 px-2 py-3 text-left min-w-[150px] sticky left-0 bg-yellow-200 z-10">Member Name</th>
                <th className="border border-slate-400 px-2 py-3 text-left">Phone no.</th>
                <th className="border border-slate-400 px-2 py-3 text-center">Sanctioned</th>
                <th className="border border-slate-400 px-2 py-3 text-right bg-blue-50">Loan Amount</th>
                <th className="border border-slate-400 px-2 py-3 text-right bg-red-50">Pending Loan</th>
                
                {months.map((m, i) => (
                  <th key={i} className="border border-slate-400 px-1 py-3 text-center w-[80px] font-semibold relative group">
                    <div className="flex items-center justify-center gap-1 cursor-pointer" onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuMonth(activeMenuMonth === `${m}-${i}` ? null : `${m}-${i}`);
                    }}>
                      {m}
                      <ChevronDown size={12} className="text-slate-500 hover:text-slate-900" />
                    </div>

                    {activeMenuMonth === `${m}-${i}` && (
                      <div className="absolute top-full left-0 z-20 mt-1 w-32 bg-white rounded-md shadow-lg border border-slate-200 py-1 text-left animate-in fade-in zoom-in-95 duration-100">
                        <button 
                          onClick={() => initiateBulkUpdate(m, 'Paid')}
                          className="w-full px-4 py-2 text-xs text-green-700 hover:bg-green-50 flex items-center gap-2"
                        >
                          <Check size={12} /> Mark All Paid
                        </button>
                        <button 
                          onClick={() => initiateBulkUpdate(m, 'Due')}
                          className="w-full px-4 py-2 text-xs text-red-700 hover:bg-red-50 flex items-center gap-2"
                        >
                          <X size={12} /> Mark All Due
                        </button>
                      </div>
                    )}
                  </th>
                ))}

                <th className="border border-slate-400 px-2 py-3 text-right bg-green-100 font-bold">Total Paid</th>
                <th className="border border-slate-400 px-2 py-3 text-center bg-slate-100">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, idx) => (
                <tr key={member.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50 hover:bg-yellow-50'}>
                  <td className="border border-slate-400 px-2 py-1.5 font-bold text-slate-800 sticky left-0 bg-inherit z-10">
                    {member.name}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-slate-600 text-xs">{member.phone}</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center text-xs">{member.loanSanctionedDate || 'Jun\'24'}</td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right font-mono bg-blue-50">
                    {member.totalLoanTaken.toLocaleString()}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-right font-mono font-bold text-red-700 bg-red-50">
                    {member.currentLoanOutstanding.toLocaleString()}
                  </td>

                  {/* Monthly Data Cells */}
                  {months.map((m, i) => {
                     const statusObj = member.monthlyEmiStatus[m];
                     const status = statusObj?.status || 'N/A';
                     const isPaid = status === 'Paid';
                     const isDue = status === 'Due';
                     const hasProof = statusObj?.hasProof;
                     
                     return (
                      <td 
                        key={i} 
                        onClick={() => handleCellClick(member.id, m, statusObj)}
                        className={`border border-slate-400 px-1 py-1 text-center font-mono text-xs select-none relative
                          ${isDue ? 'bg-red-100 text-red-600 hover:bg-red-200 cursor-pointer' : ''}
                          ${isPaid ? 'bg-green-50 text-green-700 hover:bg-green-100 cursor-pointer' : ''}
                        `}
                      >
                        {isPaid ? 'Paid' : isDue ? 'Due' : '-'}
                        {hasProof && (
                           <div className="absolute top-0 right-0 p-0.5">
                             <div className="bg-blue-600 text-white rounded-full p-[1px]">
                               <Paperclip size={6} />
                             </div>
                           </div>
                        )}
                      </td>
                     );
                  })}

                  <td className="border border-slate-400 px-2 py-1.5 text-right font-mono bg-green-50 font-semibold text-green-800">
                    {(member.totalLoanTaken - member.currentLoanOutstanding).toLocaleString()}
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase
                      ${member.currentLoanOutstanding === 0 ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}
                    `}>
                      {member.currentLoanOutstanding === 0 ? 'Cleared' : 'Due'}
                    </span>
                  </td>
                </tr>
              ))}
              
              <tr className="bg-yellow-200 font-bold border-t-2 border-slate-800">
                <td className="border border-slate-400 px-2 py-2 sticky left-0 bg-yellow-200">GRAND TOTAL</td>
                <td className="border border-slate-400" colSpan={2}></td>
                <td className="border border-slate-400 px-2 py-2 text-right">
                   ₹ {filteredMembers.reduce((acc, m) => acc + m.totalLoanTaken, 0).toLocaleString()}
                </td>
                <td className="border border-slate-400 px-2 py-2 text-right text-red-800">
                   ₹ {filteredMembers.reduce((acc, m) => acc + m.currentLoanOutstanding, 0).toLocaleString()}
                </td>
                <td className="border border-slate-400" colSpan={months.length + 2}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment / Update Modal */}
      {paymentModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6 animate-fade-in">
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-yellow-100 rounded-lg text-yellow-700"><Wallet size={20}/></div>
                <h3 className="text-lg font-bold text-slate-900">
                    {paymentModal.isUpdate ? 'Verify Loan Payment' : 'Loan Repayment'}
                </h3>
              </div>
              
              {paymentModal.isUpdate ? (
                  <div className="bg-green-50 p-3 rounded-lg mb-4 border border-green-100 text-xs text-green-800 space-y-2">
                      <div className="flex items-center gap-2 font-bold mb-1">
                        <CheckCircle size={16}/> Status: Paid
                      </div>
                      {paymentModal.txnId && (
                          <div className="font-mono text-[10px] text-green-600">
                             Txn ID: {paymentModal.txnId}
                          </div>
                      )}
                      {paymentModal.existingProof ? (
                         <div className="flex items-center gap-2 bg-white/50 p-2 rounded border border-green-200">
                            <Paperclip size={12} /> 
                            <span className="truncate">{paymentModal.existingProof}</span>
                         </div>
                      ) : (
                         <div className="text-slate-400 italic text-[10px]">No proof attached</div>
                      )}
                  </div>
              ) : (
                  <div className="bg-red-50 p-3 rounded-lg mb-4 border border-red-100">
                      <p className="text-xs text-red-600 uppercase font-bold mb-1">Outstanding Balance</p>
                      <p className="text-xl font-bold font-mono text-red-700">₹ {currentOutstanding.toLocaleString()}</p>
                  </div>
              )}

              {!paymentModal.isUpdate && (
                  <>
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Month of Payment</label>
                        <div className="p-2 border border-slate-300 rounded font-medium text-slate-800 bg-slate-50">
                            {paymentModal.month} 2025
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount Recieved (₹)</label>
                        <input 
                        type="number" 
                        className="w-full p-2 border border-slate-300 rounded font-mono text-lg font-bold"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(Number(e.target.value))}
                        autoFocus
                        />
                        
                        <div className="mt-2 text-xs bg-slate-50 p-2 rounded border border-slate-200 text-slate-600 flex items-start gap-2">
                            <Info size={14} className="mt-0.5 shrink-0 text-blue-500" />
                            <div>
                                <p className="font-semibold">Allocation Breakdown:</p>
                                <ul className="list-disc ml-4 mt-1">
                                    <li>Interest: <strong>₹{interestComponent}</strong></li>
                                    <li>Principal Repayment: <strong>₹{principalComponent}</strong></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                  </>
              )}

              <div className="mb-4">
                 <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                     {paymentModal.isUpdate ? 'Update Attachment / Proof' : 'Upload Proof (Optional)'}
                 </label>
                 <div className="flex items-center gap-2">
                    <label className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 w-full p-2 border border-dashed border-slate-300 rounded hover:bg-slate-50 text-sm text-slate-600">
                             <Upload size={16} />
                             <span className="truncate">{proofFile ? proofFile.name : 'Choose file...'}</span>
                        </div>
                        <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*,application/pdf"
                            onChange={(e) => setProofFile(e.target.files ? e.target.files[0] : null)}
                        />
                    </label>
                    {proofFile && (
                        <button onClick={() => setProofFile(null)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                            <X size={16} />
                        </button>
                    )}
                 </div>
              </div>

              <div className="flex justify-end gap-2">
                 <button 
                   onClick={() => setPaymentModal(null)}
                   className="px-4 py-2 text-sm text-slate-600 font-medium hover:bg-slate-100 rounded"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={confirmAction}
                   className="px-4 py-2 text-sm text-white bg-slate-900 font-bold rounded hover:bg-slate-800"
                 >
                   {paymentModal.isUpdate ? 'Update Record' : 'Confirm Record'}
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Approval Modal for Bulk Actions */}
      <ApprovalModal 
          isOpen={!!bulkAction}
          onClose={() => setBulkAction(null)}
          onConfirm={executeBulkUpdate}
          title="Confirm Bulk Update"
          description={`Are you sure you want to mark ALL outstanding loans for ${bulkAction?.month} as '${bulkAction?.status}'? This is a sensitive action.`}
       />
    </div>
  );
};