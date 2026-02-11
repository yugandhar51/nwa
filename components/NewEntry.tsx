import React, { useState, useEffect } from 'react';
import { Member } from '../types';
import { dataService } from '../services/dataService';
import { CheckCircle, AlertTriangle, UserPlus, FileText, Upload, X, FileSpreadsheet, Download, TrendingUp, PieChart, CreditCard, Banknote, Smartphone, Receipt, Users } from 'lucide-react';
import * as XLSX from 'xlsx';

export const NewEntry: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transaction' | 'new-member' | 'bulk-import' | 'dividend'>('transaction');
  const [members, setMembers] = useState<Member[]>([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Transaction State
  const [entryType, setEntryType] = useState<'Subscription' | 'Loan' | 'Repayment'>('Subscription');
  const [selectedMember, setSelectedMember] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [proofFile, setProofFile] = useState<File | null>(null);
  
  // Payment Mode State
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Online' | 'Cheque'>('Online');
  const [paymentReference, setPaymentReference] = useState('');

  // New Member State
  const [memberMode, setMemberMode] = useState<'single' | 'bulk'>('single');
  const [newMember, setNewMember] = useState({
    name: '',
    fatherName: '',
    phone: '',
    location: '',
    password: '',
    joinDate: new Date().toISOString().split('T')[0]
  });

  // Bulk Import State (Shared for both Transaction and Member Import)
  const [importedData, setImportedData] = useState<any[]>([]);
  const [importStats, setImportStats] = useState<{success: number, failed: number, errors: string[]} | null>(null);

  // Dividend State
  const [dividendScope, setDividendScope] = useState<'All' | 'Single' | 'Pool'>('Pool');
  const [dividendAmount, setDividendAmount] = useState<number | ''>('');
  const [dividendDate, setDividendDate] = useState(new Date().toISOString().split('T')[0]);
  const [dividendNotes, setDividendNotes] = useState('');

  useEffect(() => {
    setMembers(dataService.getMembers());
  }, []);

  const handleTransactionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !amount) return;

    if (paymentMode !== 'Cash' && !paymentReference) {
        setErrorMsg(`Please enter a reference number for ${paymentMode} payment.`);
        setTimeout(() => setErrorMsg(''), 3000);
        return;
    }

    const member = members.find(m => m.id === selectedMember);
    if (!member) return;

    // Extract Month/Year
    const dateObj = new Date(date);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthStr = months[dateObj.getMonth()];
    const yearStr = dateObj.getFullYear().toString();

    if (entryType === 'Subscription' || entryType === 'Repayment') {
        dataService.processPayment(
            member.id, 
            Number(amount), 
            entryType, 
            monthStr, 
            proofFile, 
            yearStr,
            date,
            paymentMode,
            paymentReference
        );
    } else if (entryType === 'Loan') {
         // Loan Disbursal Logic
         member.totalLoanTaken += Number(amount);
         member.currentLoanOutstanding += Number(amount);
         member.loanSanctionedDate = `${monthStr}'${yearStr.slice(2)}`;
         
         dataService.addTransaction({
            memberId: member.id,
            memberName: member.name,
            type: 'Loan',
            amount: Number(amount),
            date: date,
            notes: `Loan Disbursed`,
            attachment: proofFile ? proofFile.name : undefined,
            paymentMode,
            paymentReference
         });
    }

    setSuccessMsg(`Successfully recorded ₹${amount} ${entryType} for ${member.name}`);
    setAmount('');
    setProofFile(null);
    setPaymentReference('');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name || !newMember.phone) return;

    const addedMember = dataService.addMember(newMember);
    setMembers(dataService.getMembers()); // Refresh list

    setSuccessMsg(`Successfully registered new member: ${addedMember.name} (ID: ${addedMember.id})`);
    setNewMember({
      name: '',
      fatherName: '',
      phone: '',
      location: '',
      password: '',
      joinDate: new Date().toISOString().split('T')[0]
    });
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleDividendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!dividendAmount) return;

    if (dividendScope === 'Pool') {
        const count = dataService.distributeWeightedDividend(Number(dividendAmount), dividendDate, dividendNotes);
        setSuccessMsg(`Successfully distributed pool of ₹${dividendAmount} across ${count} members based on tenure & contribution.`);
    } else if (dividendScope === 'All') {
        const count = dataService.distributeGlobalDividend(Number(dividendAmount), dividendDate, dividendNotes);
        setSuccessMsg(`Successfully distributed fixed dividend of ₹${dividendAmount} to ${count} active members.`);
    } else {
        if (!selectedMember) {
            setErrorMsg('Please select a member.');
            return;
        }
        const member = members.find(m => m.id === selectedMember);
        if (member) {
            dataService.distributeDividend(member.id, Number(dividendAmount), dividendDate, dividendNotes);
            setSuccessMsg(`Successfully distributed dividend of ₹${dividendAmount} to ${member.name}.`);
        }
    }
    
    setDividendAmount('');
    setDividendNotes('');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  // --- Bulk Import Logic ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
        const bstr = evt.target?.result;
        try {
            const wb = XLSX.read(bstr, { type: 'binary' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const data = XLSX.utils.sheet_to_json(ws);
            setImportedData(data);
            setImportStats(null);
            setErrorMsg('');
        } catch (err) {
            setErrorMsg('Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.');
            console.error(err);
        }
    };
    reader.readAsBinaryString(file);
  };

  const processImport = () => {
    if (importedData.length === 0) return;
    
    let stats;
    if (activeTab === 'new-member' && memberMode === 'bulk') {
         stats = dataService.processBulkMemberImport(importedData);
         if (stats.success > 0) setMembers(dataService.getMembers()); // Refresh list
    } else {
         stats = dataService.processBulkImport(importedData);
    }
    
    setImportStats(stats);
    setImportedData([]);
    
    if (stats.success > 0) {
        setSuccessMsg(`Successfully imported ${stats.success} records.`);
    }
    if (stats.failed > 0) {
        setErrorMsg(`Failed to import ${stats.failed} records. Check errors below.`);
    }
  };

  const downloadTransactionTemplate = () => {
    const headers = ['Date', 'Member ID', 'Name', 'Type', 'Amount', 'Notes', 'Mode', 'Ref'];
    const sample = ['2023-05-15', 'MEM001', 'Mohan P', 'Subscription', 1000, 'May Contribution', 'Online', 'UPI123456'];
    const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, "NWA_Transaction_Template.xlsx");
  };

  const downloadMemberTemplate = () => {
    const headers = ['Name', 'Father Name', 'Phone', 'Location', 'Join Date', 'Password'];
    const sample = ['Suresh Kumar', 'Ramesh Kumar', '9876543210', 'Kukatpally', '2025-01-15', '123456'];
    const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Members");
    XLSX.writeFile(wb, "NWA_Member_Template.xlsx");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">New Entry</h1>
        <p className="text-slate-500 text-sm">Manage financial transactions or register new members.</p>
      </div>

      {successMsg && (
        <div className="bg-green-50 text-green-700 p-4 rounded-lg flex items-center gap-3 border border-green-200 animate-fade-in">
          <CheckCircle size={20} />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center gap-3 border border-red-200 animate-fade-in">
          <AlertTriangle size={20} />
          {errorMsg}
        </div>
      )}

      {/* Main Mode Toggle */}
      <div className="flex p-1 bg-slate-200 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('transaction')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'transaction'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <FileText size={18} />
          Transaction
        </button>
        <button
          onClick={() => setActiveTab('new-member')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'new-member'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <UserPlus size={18} />
          New Member
        </button>
        <button
          onClick={() => setActiveTab('bulk-import')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'bulk-import'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet size={18} />
          Import History (Old)
        </button>
        <button
          onClick={() => setActiveTab('dividend')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
            activeTab === 'dividend'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <TrendingUp size={18} />
          Distribute Dividend
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
        
        {/* === TRANSACTION FORM === */}
        {activeTab === 'transaction' && (
          <>
            {/* Sub Tabs */}
            <div className="flex gap-2 mb-6 border-b border-slate-100 pb-4">
              {(['Subscription', 'Repayment', 'Loan'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setEntryType(type)}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                    entryType === type 
                      ? 'bg-slate-800 text-white shadow-md' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {type === 'Loan' ? 'Loan Disbursal' : type}
                </button>
              ))}
            </div>

            <form onSubmit={handleTransactionSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Member</label>
                <select 
                  className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  required
                >
                  <option value="">-- Choose Member --</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} (ID: {m.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹)</label>
                  <input 
                    type="number" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Payment Mode Selection */}
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2">Payment Mode</label>
                 <div className="flex gap-2">
                    <button
                       type="button"
                       onClick={() => setPaymentMode('Online')}
                       className={`flex-1 flex items-center justify-center gap-2 py-2.5 border rounded-lg text-sm font-medium transition-colors
                         ${paymentMode === 'Online' ? 'bg-blue-50 border-blue-200 text-blue-700 ring-1 ring-blue-200' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    >
                       <Smartphone size={16} /> Online
                    </button>
                    <button
                       type="button"
                       onClick={() => setPaymentMode('Cash')}
                       className={`flex-1 flex items-center justify-center gap-2 py-2.5 border rounded-lg text-sm font-medium transition-colors
                         ${paymentMode === 'Cash' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 ring-1 ring-emerald-200' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    >
                       <Banknote size={16} /> Cash
                    </button>
                    <button
                       type="button"
                       onClick={() => setPaymentMode('Cheque')}
                       className={`flex-1 flex items-center justify-center gap-2 py-2.5 border rounded-lg text-sm font-medium transition-colors
                         ${paymentMode === 'Cheque' ? 'bg-purple-50 border-purple-200 text-purple-700 ring-1 ring-purple-200' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    >
                       <CreditCard size={16} /> Cheque
                    </button>
                 </div>
              </div>

              {(paymentMode === 'Online' || paymentMode === 'Cheque') && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                     <label className="block text-sm font-medium text-slate-700 mb-1">
                        {paymentMode === 'Online' ? 'UPI / Bank Reference ID' : 'Cheque Number'}
                     </label>
                     <input 
                        type="text" 
                        className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                        placeholder={paymentMode === 'Online' ? 'e.g., UPI123456789' : 'e.g., 000123'}
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        required
                      />
                  </div>
              )}
              
              <div className="mb-4">
                 <label className="block text-sm font-medium text-slate-700 mb-1">Upload Proof (Optional)</label>
                 <div className="flex items-center gap-2">
                    <label className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 w-full p-2.5 border border-dashed border-slate-300 rounded-lg hover:bg-slate-50 text-sm text-slate-600">
                             <Upload size={18} />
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
                        <button type="button" onClick={() => setProofFile(null)} className="text-red-500 hover:bg-red-50 p-2 rounded">
                            <X size={20} />
                        </button>
                    )}
                 </div>
              </div>

              {entryType === 'Subscription' && (
                <div className="bg-blue-50 text-blue-800 text-xs p-3 rounded-lg flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5" />
                  <p>Standard monthly subscription is ₹1,000. Ensure the date corresponds to the correct billing month.</p>
                </div>
              )}

              {entryType === 'Loan' && (
                <div className="bg-orange-50 text-orange-800 text-xs p-3 rounded-lg flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5" />
                  <p>Ensure member has cleared previous dues before disbursing new loans. Current limit is ₹5,00,000.</p>
                </div>
              )}

              <div className="pt-4">
                <button 
                  type="submit" 
                  className="w-full bg-slate-900 text-white font-semibold py-3 rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
                >
                  Confirm Transaction
                </button>
              </div>
            </form>
          </>
        )}

        {/* === NEW MEMBER FORM === */}
        {activeTab === 'new-member' && (
          <div className="animate-fade-in">
             <div className="flex gap-2 mb-6 border-b border-slate-100 pb-4">
                <button
                  onClick={() => setMemberMode('single')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                    memberMode === 'single' 
                      ? 'bg-slate-800 text-white shadow-md' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <UserPlus size={16} className="inline mr-2"/> Single Entry
                </button>
                <button
                  onClick={() => setMemberMode('bulk')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                    memberMode === 'bulk' 
                      ? 'bg-slate-800 text-white shadow-md' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Users size={16} className="inline mr-2"/> Bulk Upload
                </button>
            </div>

            {memberMode === 'single' ? (
              <form onSubmit={handleMemberSubmit} className="space-y-4">
                {/* ... existing Member Form code ... */}
                <h3 className="text-lg font-semibold text-slate-800 pb-2 mb-2">Registration Details</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                    <input 
                      type="text" 
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="e.g., Rajesh Kumar"
                      value={newMember.name}
                      onChange={(e) => setNewMember({...newMember, name: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Father's Name</label>
                    <input 
                      type="text" 
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="e.g., S/o Ramesh Kumar"
                      value={newMember.fatherName}
                      onChange={(e) => setNewMember({...newMember, fatherName: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                    <input 
                      type="tel" 
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="e.g., 9876543210"
                      value={newMember.phone}
                      onChange={(e) => setNewMember({...newMember, phone: e.target.value})}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location / Colony</label>
                    <input 
                      type="text" 
                      className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      placeholder="e.g., Kukatpally"
                      value={newMember.location}
                      onChange={(e) => setNewMember({...newMember, location: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Set Password</label>
                  <input 
                    type="text" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                    placeholder="Assign a login password..."
                    value={newMember.password}
                    onChange={(e) => setNewMember({...newMember, password: e.target.value})}
                    required
                  />
                  <p className="text-xs text-slate-400 mt-1">Default is 123456 if left blank (but field is required).</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date of Joining</label>
                  <input 
                    type="date" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={newMember.joinDate}
                    onChange={(e) => setNewMember({...newMember, joinDate: e.target.value})}
                    required
                  />
                </div>

                <div className="bg-slate-50 text-slate-600 text-xs p-3 rounded-lg">
                  <p>Note: New members start with zero balance. Please go to the 'Financial Transaction' tab to record their initial joining fee or first subscription.</p>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit" 
                    className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                  >
                    Register Member
                  </button>
                </div>
              </form>
            ) : (
              // BULK MEMBER IMPORT UI
              <div className="space-y-6">
                   <div className="flex justify-between items-center bg-slate-50 p-4 rounded-lg border border-slate-200">
                     <div>
                        <h4 className="text-sm font-bold text-slate-800">Download Template</h4>
                        <p className="text-xs text-slate-500">Use this Excel format for bulk registration.</p>
                     </div>
                     <button 
                       onClick={downloadMemberTemplate}
                       className="flex items-center gap-2 text-xs font-bold text-blue-700 bg-white hover:bg-blue-50 px-3 py-2 rounded border border-blue-200"
                     >
                       <Download size={14} /> Get Member Template
                     </button>
                   </div>

                   <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors relative">
                      <input 
                        type="file" 
                        accept=".xlsx, .xls"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="flex flex-col items-center justify-center gap-2 text-slate-500 pointer-events-none">
                         <div className="bg-blue-100 p-3 rounded-full text-blue-600 mb-2">
                            <Users size={32} />
                         </div>
                         <p className="font-medium text-slate-700">Upload Member List (.xlsx)</p>
                         <p className="text-xs">Required Columns: Name, Phone</p>
                      </div>
                   </div>

                   {importedData.length > 0 && (
                      <div className="space-y-4">
                         <div className="flex justify-between items-center">
                            <h4 className="font-bold text-slate-700">Preview ({importedData.length} members)</h4>
                            <button 
                              onClick={processImport}
                              className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-800"
                            >
                              Create Members
                            </button>
                         </div>
                         
                         <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg">
                            <table className="w-full text-xs text-left">
                               <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                     {Object.keys(importedData[0] || {}).map(key => (
                                       <th key={key} className="px-4 py-2 border-b border-slate-200 font-semibold text-slate-600">{key}</th>
                                     ))}
                                  </tr>
                               </thead>
                               <tbody className="divide-y divide-slate-100">
                                  {importedData.slice(0, 5).map((row, idx) => (
                                     <tr key={idx}>
                                        {Object.values(row).map((val: any, i) => (
                                           <td key={i} className="px-4 py-2 text-slate-600">{val}</td>
                                        ))}
                                     </tr>
                                  ))}
                               </tbody>
                            </table>
                         </div>
                      </div>
                   )}
                   
                   {importStats && (
                     <div className="space-y-2">
                        {importStats.success > 0 && (
                           <div className="bg-green-50 text-green-700 p-3 rounded text-xs flex items-center gap-2">
                              <CheckCircle size={14}/> Successfully created {importStats.success} members.
                           </div>
                        )}
                        {importStats.errors.length > 0 && (
                           <div className="bg-red-50 p-3 rounded text-xs border border-red-100">
                              <p className="font-bold text-red-800 mb-1">Errors ({importStats.failed}):</p>
                              <ul className="list-disc ml-4 text-red-700 space-y-0.5 max-h-24 overflow-y-auto">
                                 {importStats.errors.map((err, i) => <li key={i}>{err}</li>)}
                              </ul>
                           </div>
                        )}
                     </div>
                   )}
              </div>
            )}
          </div>
        )}

        {/* ... existing Bulk Import (Transactions) code ... */}
        {activeTab === 'bulk-import' && (
          <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between items-center border-b border-slate-100 pb-4">
               <div>
                  <h3 className="text-lg font-semibold text-slate-800">Import Historical Transactions</h3>
                  <p className="text-sm text-slate-500">Upload past Subscriptions, Loans, etc. for existing members.</p>
               </div>
               <button 
                 onClick={downloadTransactionTemplate}
                 className="flex items-center gap-2 text-sm text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors border border-blue-200"
               >
                 <Download size={16} /> Transaction Template
               </button>
             </div>

             <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors relative">
                <input 
                  type="file" 
                  accept=".xlsx, .xls"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="flex flex-col items-center justify-center gap-2 text-slate-500 pointer-events-none">
                   <div className="bg-green-100 p-3 rounded-full text-green-600 mb-2">
                      <FileSpreadsheet size={32} />
                   </div>
                   <p className="font-medium text-slate-700">Click or Drag Excel file here</p>
                   <p className="text-xs">Supports .xlsx and .xls</p>
                </div>
             </div>
             
             {importedData.length > 0 && (
               <div className="space-y-4">
                 <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-700">Preview ({importedData.length} records)</h4>
                    <button 
                      onClick={processImport}
                      className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-800"
                    >
                      Process Import
                    </button>
                 </div>
                 
                 <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs text-left">
                       <thead className="bg-slate-50 sticky top-0">
                          <tr>
                             {Object.keys(importedData[0] || {}).map(key => (
                               <th key={key} className="px-4 py-2 border-b border-slate-200 font-semibold text-slate-600">{key}</th>
                             ))}
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                          {importedData.slice(0, 10).map((row, idx) => (
                             <tr key={idx}>
                                {Object.values(row).map((val: any, i) => (
                                   <td key={i} className="px-4 py-2 text-slate-600">{val}</td>
                                ))}
                             </tr>
                          ))}
                       </tbody>
                    </table>
                    {importedData.length > 10 && (
                        <div className="p-2 text-center text-xs text-slate-400 bg-slate-50 border-t border-slate-100">
                           ... and {importedData.length - 10} more rows
                        </div>
                    )}
                 </div>
               </div>
             )}

             {importStats && importStats.errors.length > 0 && (
                <div className="bg-red-50 p-4 rounded-lg border border-red-100 text-xs">
                   <h5 className="font-bold text-red-800 mb-2">Import Errors:</h5>
                   <ul className="list-disc ml-4 space-y-1 text-red-700 max-h-32 overflow-y-auto">
                      {importStats.errors.map((err, i) => (
                         <li key={i}>{err}</li>
                      ))}
                   </ul>
                </div>
             )}
          </div>
        )}

        {/* === DIVIDEND DISTRIBUTION FORM === */}
        {activeTab === 'dividend' && (
          <form onSubmit={handleDividendSubmit} className="space-y-4 animate-fade-in">
             {/* ... existing Dividend form ... */}
             <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">Distribute Dividends</h3>
                  <p className="text-sm text-slate-500">Credit dividend amounts to members.</p>
                </div>
                <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
                   <TrendingUp size={14} /> Admin Action
                </div>
             </div>

             {/* Scope Selection */}
             <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <label className="flex items-center gap-2 cursor-pointer p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex-1">
                    <input 
                      type="radio" 
                      name="scope" 
                      className="w-4 h-4 text-blue-600"
                      checked={dividendScope === 'Pool'} 
                      onChange={() => setDividendScope('Pool')} 
                    />
                    <div>
                        <span className="block text-sm font-bold text-slate-800 flex items-center gap-2"><PieChart size={14}/> Weighted Pool (Recommended)</span>
                        <span className="block text-[10px] text-slate-500">Total amount distributed based on tenure & contribution.</span>
                    </div>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex-1">
                    <input 
                      type="radio" 
                      name="scope" 
                      className="w-4 h-4 text-blue-600"
                      checked={dividendScope === 'All'} 
                      onChange={() => setDividendScope('All')} 
                    />
                    <div>
                         <span className="block text-sm font-bold text-slate-800">Fixed Amount (All)</span>
                         <span className="block text-[10px] text-slate-500">Same amount credited to every active member.</span>
                    </div>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex-1">
                    <input 
                      type="radio" 
                      name="scope" 
                      className="w-4 h-4 text-blue-600"
                      checked={dividendScope === 'Single'} 
                      onChange={() => setDividendScope('Single')} 
                    />
                    <div>
                         <span className="block text-sm font-bold text-slate-800">Single Member</span>
                         <span className="block text-[10px] text-slate-500">Manual adjustment for one person.</span>
                    </div>
                </label>
             </div>

             {/* Member Select (Conditional) */}
             {dividendScope === 'Single' && (
               <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Select Member</label>
                  <select 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                    value={selectedMember}
                    onChange={(e) => setSelectedMember(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Member --</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} (ID: {m.id})
                      </option>
                    ))}
                  </select>
               </div>
             )}

             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {dividendScope === 'Pool' ? 'Total Pool Amount (₹)' : 'Amount Per Member (₹)'}
                  </label>
                  <input 
                    type="number" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-900"
                    placeholder="e.g. 50000"
                    value={dividendAmount}
                    onChange={(e) => setDividendAmount(Number(e.target.value))}
                    min="1"
                    required
                  />
                  <p className="text-xs text-slate-400 mt-1">
                    {dividendScope === 'Pool' ? 'This total will be split.' : 'This amount credited to each.'}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Distribution Date</label>
                  <input 
                    type="date" 
                    className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={dividendDate}
                    onChange={(e) => setDividendDate(e.target.value)}
                    required
                  />
                </div>
             </div>

             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes (Optional)</label>
                <input 
                  type="text" 
                  className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="e.g., Annual Dividend 2025"
                  value={dividendNotes}
                  onChange={(e) => setDividendNotes(e.target.value)}
                />
             </div>

             <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-800 flex items-start gap-3">
                <CheckCircle className="shrink-0 mt-0.5" size={18} />
                <p>
                  This action will create a "Dividend" transaction for the selected members and update their total dividend earnings. 
                  {dividendScope !== 'Single' && <strong> This will affect approximately {members.filter(m=>m.status === 'Active').length} active members.</strong>}
                </p>
             </div>

             <div className="pt-4">
                <button 
                  type="submit" 
                  className="w-full bg-slate-900 text-white font-semibold py-3 rounded-lg hover:bg-slate-800 transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  <TrendingUp size={20} /> Distribute Dividend
                </button>
             </div>
          </form>
        )}
      </div>
    </div>
  );
};