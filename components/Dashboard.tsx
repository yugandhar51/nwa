import React, { useEffect, useState } from 'react';
import { dataService } from '../services/dataService';
import { Member, DashboardStats } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    setStats(dataService.getDashboardStats());
    setMembers(dataService.getMembers());
  }, []);

  if (!stats) return <div>Loading...</div>;

  // Prepare data for "NWA Chart" (Summary)
  const summaryData = [
    { name: 'Total Deposits', amount: stats.totalDeposits, fill: '#3b82f6' }, // Blue
    { name: 'Loans', amount: stats.totalLoans, fill: '#60a5fa' }, // Light Blue
    { name: 'Settled Amount', amount: stats.settledAmount, fill: '#94a3b8' }, // Grey
    { name: 'Current Balance', amount: stats.currentBalance, fill: '#1e40af' }, // Dark Blue
  ];

  // Prepare data for "Pending Loan Amount" (Members)
  const pendingLoansData = members
    .filter(m => m.currentLoanOutstanding > 0)
    .sort((a, b) => a.currentLoanOutstanding - b.currentLoanOutstanding) // Sort ascending like image
    .map(m => ({
      name: m.name.split(' ')[0], // Shorten name for x-axis
      fullName: m.name,
      amount: m.currentLoanOutstanding
    }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-slate-200 shadow-lg rounded text-sm">
          <p className="font-bold text-slate-800">{payload[0].payload.fullName || label}</p>
          <p className="text-blue-600 font-mono">₹ {payload[0].value.toLocaleString()}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Visual Analysis</h1>
        <div className="text-sm text-slate-500">Last updated: Today</div>
      </div>

      {/* Chart 1: NWA Chart (3D Style Sim) */}
      <div className="bg-gradient-to-b from-gray-100 to-gray-200 p-6 rounded-lg shadow-inner border border-gray-300">
        <h3 className="text-xl font-bold text-center text-slate-800 mb-6 drop-shadow-sm">NWA Chart</h3>
        <div className="h-[400px] w-full bg-white/50 rounded-lg p-4 backdrop-blur-sm border border-white">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summaryData} barSize={60}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{fill: '#475569', fontSize: 12, fontWeight: 'bold'}} />
              <YAxis tickFormatter={(val) => `₹${val/100000}L`} />
              <Tooltip cursor={{fill: 'transparent'}} formatter={(value: number) => `₹ ${value.toLocaleString()}`} />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                {summaryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Pending Loan Amount */}
      <div className="bg-[#e2e8f0] p-6 rounded-lg shadow-inner border border-gray-300">
        <h3 className="text-xl font-bold text-center text-slate-700 mb-2">Pending Loan Amount</h3>
        <div className="h-[500px] w-full bg-white rounded-lg p-4 border border-slate-300">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pendingLoansData} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={true} />
              <XAxis type="number" tickFormatter={(val) => `₹${val/1000}k`} />
              <YAxis 
                dataKey="fullName" 
                type="category" 
                tick={{fontSize: 11, fill: '#334155', fontWeight: 500}} 
                width={120}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="amount" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={15}>
                {pendingLoansData.map((entry, index) => (
                   <Cell key={`cell-${index}`} fill="#2563eb" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};