import React, { useEffect, useState } from 'react';
import { dataService } from '../services/dataService';
import { BalanceSheetItem, DashboardStats } from '../types';
import { ArrowUpRight, ArrowDownLeft, Building2, Wallet, Landmark, PieChart, TrendingUp, AlertCircle } from 'lucide-react';

export const BalanceSheet: React.FC = () => {
  const [items, setItems] = useState<BalanceSheetItem[]>([]);
  const [totals, setTotals] = useState<DashboardStats | null>(null);

  useEffect(() => {
    setItems(dataService.getBalanceSheet());
    setTotals(dataService.getDashboardStats());
  }, []);

  if (!totals) return <div>Loading...</div>;

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Treasury & Portfolio</h1>
        <p className="text-slate-500 text-sm">Real-time financial position and asset allocation.</p>
      </div>

      {/* Hero Cards - Modern Fintech Style */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Total Liquidity / Cash */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden">
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-slate-800 rounded-lg"><Wallet className="text-emerald-400" size={24}/></div>
                <span className="text-sm font-medium text-slate-300">Net Liquidity (Cash)</span>
             </div>
             <h2 className="text-3xl font-bold font-mono tracking-tight">₹ {totals.currentBalance.toLocaleString()}</h2>
             <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400">
               <ArrowUpRight size={14} /> +12.5% vs last month
             </div>
           </div>
           {/* Decor */}
           <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-4 translate-y-4">
              <Landmark size={120} />
           </div>
        </div>

        {/* Loan Book */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
           <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-50 rounded-lg"><PieChart className="text-blue-600" size={24}/></div>
              <span className="text-sm font-bold text-slate-500 uppercase">Loan Book Value</span>
           </div>
           <h2 className="text-3xl font-bold font-mono text-slate-900">₹ {totals.totalLoans.toLocaleString()}</h2>
           <div className="mt-4">
             <div className="w-full bg-slate-100 rounded-full h-2 mb-2">
               <div className="bg-blue-600 h-2 rounded-full" style={{ width: '85%' }}></div>
             </div>
             <p className="text-xs text-slate-500 flex justify-between">
               <span>Disbursed</span>
               <span className="font-semibold text-slate-700">85% Utilization</span>
             </p>
           </div>
        </div>

        {/* Total Assets / Corpus */}
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white p-6 rounded-2xl shadow-lg relative">
           <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-white/20 rounded-lg"><Building2 className="text-white" size={24}/></div>
              <span className="text-sm font-bold text-white/90 uppercase">Total Corpus Fund</span>
           </div>
           <h2 className="text-3xl font-bold font-mono">₹ {totals.totalDeposits.toLocaleString()}</h2>
           <p className="text-xs text-white/80 mt-4">
             Accumulated Value since 2017
           </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Funds Flow Analysis */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <TrendingUp size={18} className="text-slate-500" /> Funds Flow Analysis
            </h3>
            <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded">FY 2024-2025</span>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
             {/* Inflows */}
             <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Sources of Funds (Inflow)</h4>
                <div className="space-y-4">
                   {items.filter(i => i.deposit).map((item, idx) => (
                     <div key={idx} className="flex justify-between items-center group">
                        <div className="flex items-center gap-3">
                           <div className="w-1 h-8 bg-emerald-500 rounded-full group-hover:h-10 transition-all"></div>
                           <span className="text-sm font-medium text-slate-700">{item.particulars}</span>
                        </div>
                        <span className="font-mono text-sm font-bold text-slate-900">₹ {item.deposit?.toLocaleString()}</span>
                     </div>
                   ))}
                </div>
             </div>

             {/* Outflows */}
             <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Deployment of Funds (Outflow)</h4>
                <div className="space-y-4">
                   {items.filter(i => i.withdrawal).map((item, idx) => (
                     <div key={idx} className="flex justify-between items-center group">
                        <div className="flex items-center gap-3">
                           <div className="w-1 h-8 bg-blue-500 rounded-full group-hover:h-10 transition-all"></div>
                           <span className="text-sm font-medium text-slate-700">{item.particulars}</span>
                        </div>
                        <span className="font-mono text-sm font-bold text-slate-900">₹ {item.withdrawal?.toLocaleString()}</span>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        </div>

        {/* Bank Account Snapshot */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
           <div>
              <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Landmark size={18} /> Primary Bank Account
              </h3>
              
              <div className="bg-white p-4 rounded-xl border border-slate-200 mb-4 shadow-sm">
                 <p className="text-xs text-slate-400 uppercase font-bold mb-1">Account Holder</p>
                 <p className="font-semibold text-slate-800">Nayak Welfare Association</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 mb-4 shadow-sm">
                 <p className="text-xs text-slate-400 uppercase font-bold mb-1">Account Number</p>
                 <p className="font-mono text-lg text-slate-800 tracking-wider">1178101055014</p>
              </div>

              <div className="flex gap-4">
                <div className="flex-1 bg-white p-3 rounded-xl border border-slate-200 text-center">
                   <p className="text-xs text-slate-400 mb-1">IFSC</p>
                   <p className="font-mono font-bold text-slate-700">CNRB0001178</p>
                </div>
                <div className="flex-1 bg-white p-3 rounded-xl border border-slate-200 text-center">
                   <p className="text-xs text-slate-400 mb-1">PAN</p>
                   <p className="font-mono font-bold text-slate-700">AAKAN1263F</p>
                </div>
              </div>
           </div>

           <div className="mt-6 pt-6 border-t border-slate-200">
              <div className="flex justify-between items-center text-sm">
                 <span className="text-slate-500">Reconciled Balance</span>
                 <span className="font-bold text-emerald-600 flex items-center gap-1">
                   <AlertCircle size={14} /> Verified
                 </span>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};