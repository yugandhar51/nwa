import React, { useState, useEffect } from 'react';
import { dataService } from '../services/dataService';
import { Member } from '../types';
import { Search, ChevronDown, Check, X, CalendarDays, AlertCircle, Upload, FileText, CheckCircle, Paperclip } from 'lucide-react';
import { ApprovalModal } from './ApprovalModal';

export const SubscriptionReport: React.FC = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeMenuMonth, setActiveMenuMonth] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>('2025');
  
  // Bulk Action State
  const [bulkAction, setBulkAction] = useState<{ month: string, status: 'Paid' | 'Due' } | null>(null);

  // Payment/Update Modal State
  const [selectedPayment, setSelectedPayment] = useState<{
      memberId: string, 
      month: string, 
      year: string, 
      name: string, 
      isUpdate: boolean,
      txnId?: string,
      existingProof?: string
  } | null>(null);
  
  const [proofFile, setProofFile] = useState<File | null>(null);

  const years = ['2023', '2024', '2025'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  useEffect(() => {
    refreshData();
  }, [selectedYear]);

  const refreshData = () => {
    setMembers([...dataService.getMembers()]);
  };
  
  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCellClick = (memberId: string, month: string, currentStatusObj: { status: 'Paid' | 'Due', txnId?: string, hasProof?: boolean } | undefined) => {
    const member = members.find(m => m.id === memberId);
    if(member) {
      const status = currentStatusObj?.status || 'Due';
      const isUpdate = status === 'Paid';
      
      // If updating, try to find the proof attachment name
      let existingProof = '';
      if (isUpdate && currentStatusObj?.txnId) {
          const txns = dataService.getTransactionsByMemberId(memberId);
          const txn = txns.find(t => t.id === currentStatusObj.txnId);
          if (txn?.attachment) existingProof = txn.attachment;
      }

      setSelectedPayment({ 
          memberId, 
          month, 
          year: selectedYear, 
          name: member.name,
          isUpdate,
          txnId: currentStatusObj?.txnId,
          existingProof
      });
      setProofFile(null);
    }
  };

  const confirmPaymentOrUpdate = () => {
    if (selectedPayment) {
      if (selectedPayment.isUpdate) {
         // Update existing payment proof
         if (proofFile) {
             dataService.updateSubscriptionProof(
                 selectedPayment.memberId, 
                 selectedPayment.month, 
                 selectedPayment.year, 
                 proofFile,
                 selectedPayment.txnId
             );
         }
      } else {
         // Logic for new payment
         dataService.recordSubscriptionPayment(selectedPayment.memberId, selectedPayment.month, selectedPayment.year, proofFile);
      }
      refreshData();
      setSelectedPayment(null);
      setProofFile(null);
    }
  };

  const initiateBulkUpdate = (month: string, status: 'Paid' | 'Due') => {
    setBulkAction({ month, status });
    setActiveMenuMonth(null);
  };

  const executeBulkUpdate = () => {
    if (!bulkAction) return;

    const { month, status } = bulkAction;
    
    members.forEach(m => {
        if (!m.monthlySubscriptionStatus[selectedYear]) m.monthlySubscriptionStatus[selectedYear] = {};
        
        if (status === 'Paid') {
             if (m.monthlySubscriptionStatus[selectedYear][month]?.status !== 'Paid') {
                 // Use dataService to ensure a Transaction ID is generated
                 dataService.recordSubscriptionPayment(m.id, month, selectedYear, null);
             }
        } else {
             // Reset to Due
             m.monthlySubscriptionStatus[selectedYear][month] = { status: 'Due' };
        }
    });
    setMembers([...members]);
    setBulkAction(null);
  };

  return (
    <div className="space-y-4 animate-fade-in" onClick={() => setActiveMenuMonth(null)}>
      
      {/* Header with Year Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-blue-600 p-4 rounded-t-lg shadow-sm gap-4 text-white">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <CalendarDays size={24} /> Subscription Tracker
          </h1>
          <p className="text-xs text-blue-100 mt-1">Manage monthly contributions & verification.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Year Selector */}
          <div className="relative">
             <select 
               className="appearance-none bg-blue-700 text-white pl-4 pr-10 py-1.5 rounded border border-blue-500 hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-white text-sm font-bold cursor-pointer"
               value={selectedYear}
               onChange={(e) => setSelectedYear(e.target.value)}
             >
                {years.map(y => <option key={y} value={y}>FY {y}</option>)}
             </select>
             <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-200" />
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-auto text-slate-800">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search ID or Name..." 
              className="w-full sm:w-64 pl-9 pr-3 py-1.5 rounded border-none shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-white border border-slate-200 shadow-md overflow-hidden min-h-[500px] rounded-b-lg">
        <div className="overflow-x-auto custom-scrollbar h-full">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700">
                <th className="border-b border-r border-slate-200 px-4 py-3 text-left min-w-[200px] sticky left-0 bg-slate-50 z-10 font-bold">
                    Member Details
                </th>
                
                {months.map((m, i) => (
                  <th key={i} className="border-b border-r border-slate-200 px-2 py-3 text-center w-[80px] font-semibold relative group">
                    <div className="flex items-center justify-center gap-1 cursor-pointer hover:text-blue-600" onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuMonth(activeMenuMonth === `${m}-${i}` ? null : `${m}-${i}`);
                    }}>
                      {m}
                      <ChevronDown size={12} className="text-slate-400 group-hover:text-blue-600" />
                    </div>

                    {activeMenuMonth === `${m}-${i}` && (
                      <div className="absolute top-full left-0 z-20 mt-1 w-32 bg-white rounded-md shadow-xl border border-slate-200 py-1 text-left animate-in fade-in zoom-in-95 duration-100">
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
                
                <th className="border-b border-slate-200 px-4 py-3 text-center min-w-[100px] font-bold text-slate-800">Year Due</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, idx) => {
                 const yearData = member.monthlySubscriptionStatus[selectedYear] || {};
                 
                 const dueMonths = months.filter(m => (yearData[m]?.status || 'Due') !== 'Paid').length;
                 const dueAmount = dueMonths * 1000;

                 return (
                    <tr key={member.id} className="hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0">
                      <td className="border-r border-slate-200 px-4 py-3 font-medium text-slate-700 sticky left-0 bg-white z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        {member.name}
                        <div className="text-[10px] text-slate-400 font-normal font-mono">{member.id}</div>
                      </td>

                      {months.map((m, i) => {
                         const statusObj = yearData[m];
                         const status = statusObj?.status || 'Due';
                         const isPaid = status === 'Paid';
                         const isDue = status === 'Due';
                         const hasProof = statusObj?.hasProof;
                         const txnId = statusObj?.txnId;
                         
                         return (
                          <td 
                            key={i} 
                            onClick={() => handleCellClick(member.id, m, statusObj)}
                            className={`border-r border-slate-200 px-1 py-1 text-center select-none cursor-pointer`}
                            title={isPaid ? `Txn: ${txnId || 'N/A'}` : `Click to record payment`}
                          >
                            <div className={`
                                mx-auto w-16 py-1 rounded text-[10px] font-bold uppercase transition-all relative flex flex-col items-center justify-center
                                ${isPaid ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : ''}
                                ${isDue ? 'bg-red-50 text-red-600 hover:bg-red-100 ring-1 ring-transparent hover:ring-red-200' : ''}
                            `}>
                                <span>{status}</span>
                                {isPaid && txnId && (
                                  <span className="text-[7px] font-mono leading-none opacity-75 mt-0.5">
                                    #{txnId.slice(-4)}
                                  </span>
                                )}
                                {hasProof && (
                                   <div className="absolute -top-1 -right-1 bg-blue-100 text-blue-600 rounded-full p-0.5 border border-white">
                                     <Paperclip size={8} />
                                   </div>
                                )}
                            </div>
                          </td>
                         );
                      })}
                      
                      <td className="px-4 py-3 text-center">
                         {dueAmount > 0 ? (
                            <span className="text-red-600 font-bold font-mono">₹ {dueAmount.toLocaleString()}</span>
                         ) : (
                            <span className="text-emerald-600 font-bold text-xs flex items-center justify-center gap-1">
                                <CheckCircle size={12} /> Clear
                            </span>
                         )}
                      </td>
                    </tr>
                 );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment / Verification Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6 animate-fade-in">
              <div className="flex justify-between items-start mb-2">
                 <h3 className="text-lg font-bold text-slate-900">
                    {selectedPayment.isUpdate ? 'Verify Payment' : 'Record Payment'}
                 </h3>
                 <button onClick={() => setSelectedPayment(null)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
              </div>
              
              <p className="text-sm text-slate-600 mb-4">
                {selectedPayment.name} • <span className="font-bold">{selectedPayment.month} {selectedPayment.year}</span>
              </p>

              {selectedPayment.isUpdate ? (
                  <div className="bg-green-50 p-3 rounded-lg mb-4 border border-green-100 text-xs text-green-800 space-y-2">
                      <div className="flex items-center gap-2 font-bold mb-1">
                        <CheckCircle size={16}/> Paid
                      </div>
                      {selectedPayment.txnId && (
                          <div className="font-mono text-[10px] text-green-600">
                             Txn ID: {selectedPayment.txnId}
                          </div>
                      )}
                      {selectedPayment.existingProof ? (
                         <div className="flex items-center gap-2 bg-white/50 p-2 rounded border border-green-200">
                            <Paperclip size={12} /> 
                            <span className="truncate">{selectedPayment.existingProof}</span>
                         </div>
                      ) : (
                         <div className="text-slate-400 italic text-[10px]">No proof attached</div>
                      )}
                  </div>
              ) : (
                  <div className="bg-blue-50 p-3 rounded-lg mb-4 border border-blue-100 text-xs text-blue-800 flex items-center gap-2">
                      <AlertCircle size={16}/> Recording ₹1,000 for {selectedPayment.month}.
                  </div>
              )}

              <div className="mb-4">
                 <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                     {selectedPayment.isUpdate ? 'Update Attachment / Proof' : 'Upload Proof (Optional)'}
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
                   onClick={confirmPaymentOrUpdate}
                   className="w-full px-4 py-2 text-sm text-white bg-slate-900 font-bold rounded hover:bg-slate-800 flex items-center justify-center gap-2"
                 >
                   {selectedPayment.isUpdate ? 'Update Record' : 'Confirm Payment'}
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
          description={`Are you sure you want to mark ALL outstanding subscriptions for ${bulkAction?.month} as '${bulkAction?.status}'? This will record transactions for all unpaid members.`}
       />
    </div>
  );
};