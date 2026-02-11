import React, { useState } from 'react';
import { Trash2, AlertTriangle, Database, Save, RotateCcw } from 'lucide-react';
import { ApprovalModal } from './ApprovalModal';
import { dataService } from '../services/dataService';

export const Settings: React.FC = () => {
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [msg, setMsg] = useState('');

  const handleResetSystem = () => {
     dataService.deleteAllData();
     setMsg('System has been completely reset. All data is deleted.');
     setShowDeleteAllModal(false);
     // Force refresh logic or just let the user see the empty state next time they navigate
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
       <div>
         <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
         <p className="text-slate-500 text-sm">Manage global application configurations and data policies.</p>
       </div>

       {msg && (
         <div className="bg-green-100 border border-green-200 text-green-800 p-4 rounded-lg flex items-center gap-2">
            <Database size={18} /> {msg}
         </div>
       )}

       <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
             <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="text-red-500" /> Danger Zone
             </h3>
             <p className="text-sm text-slate-500 mt-1">
               Irreversible actions that affect the entire database.
             </p>
          </div>
          
          <div className="p-6 bg-red-50/50">
             <div className="flex items-start justify-between gap-4">
                <div>
                   <h4 className="font-bold text-slate-800">Factory Reset / Delete All Data</h4>
                   <p className="text-sm text-slate-600 mt-1">
                     This will permanently delete <strong>all members, transactions, loan records, and history</strong>. 
                     This action cannot be undone.
                   </p>
                   <div className="mt-3 flex gap-2">
                      <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded">Requires President Approval</span>
                      <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded">Requires VP Approval</span>
                      <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded">Requires Treasurer Approval</span>
                   </div>
                </div>
                <button 
                  onClick={() => setShowDeleteAllModal(true)}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-red-700 shadow-md shadow-red-200 flex items-center gap-2 whitespace-nowrap"
                >
                   <Trash2 size={16} /> Delete All Data
                </button>
             </div>
          </div>
       </div>

       {/* System Info */}
       <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="font-bold text-slate-800 mb-4">Application Information</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
             <div className="flex justify-between border-b border-slate-100 py-2">
                <span className="text-slate-500">Version</span>
                <span className="font-mono">v1.2.0 (Stable)</span>
             </div>
             <div className="flex justify-between border-b border-slate-100 py-2">
                <span className="text-slate-500">Storage Engine</span>
                <span className="font-mono">Local / In-Memory</span>
             </div>
             <div className="flex justify-between border-b border-slate-100 py-2">
                <span className="text-slate-500">Admin Privileges</span>
                <span className="text-green-600 font-bold">Active</span>
             </div>
             <div className="flex justify-between border-b border-slate-100 py-2">
                <span className="text-slate-500">Approval Workflow</span>
                <span className="text-blue-600 font-bold">Enabled (3-Tier)</span>
             </div>
          </div>
       </div>

       <ApprovalModal 
          isOpen={showDeleteAllModal}
          onClose={() => setShowDeleteAllModal(false)}
          onConfirm={handleResetSystem}
          title="Confirm System Reset"
          description="You are about to delete ALL data in the system. Please obtain authorization from the executive committee."
       />
    </div>
  );
};