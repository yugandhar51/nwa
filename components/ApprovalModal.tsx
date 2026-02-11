import React, { useState } from 'react';
import { ShieldAlert, CheckCircle, X, Lock } from 'lucide-react';
import { dataService } from '../services/dataService';

interface ApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({ isOpen, onClose, onConfirm, title, description }) => {
  const [codes, setCodes] = useState({
    president: '',
    vp: '',
    treasurer: ''
  });
  
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    setError('');
    
    // Verify all 3 officers
    const isPresValid = dataService.verifyOfficer('President', codes.president);
    const isVpValid = dataService.verifyOfficer('Vice President', codes.vp);
    const isTreasValid = dataService.verifyOfficer('Treasurer', codes.treasurer);

    if (isPresValid && isVpValid && isTreasValid) {
       onConfirm();
       // Reset
       setCodes({ president: '', vp: '', treasurer: '' });
    } else {
       setError('One or more approval codes are incorrect. Access Denied.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
       <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
          <div className="flex items-start gap-4 mb-6">
             <div className="p-3 bg-red-100 rounded-full text-red-600">
                <ShieldAlert size={32} />
             </div>
             <div>
                <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                <p className="text-sm text-slate-500 mt-1">{description}</p>
             </div>
             <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-600">
                <X size={24} />
             </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
             <h4 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-1">
               <Lock size={12} /> Officer Authorization Required
             </h4>
             
             <div className="space-y-3">
                <div>
                   <label className="block text-xs font-medium text-slate-700 mb-1">President Approval Code</label>
                   <input 
                     type="password" 
                     className="w-full p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-red-500 outline-none"
                     placeholder="Enter code (Hint: NWA_PRES)"
                     value={codes.president}
                     onChange={e => setCodes({...codes, president: e.target.value})}
                   />
                </div>
                <div>
                   <label className="block text-xs font-medium text-slate-700 mb-1">Vice President Approval Code</label>
                   <input 
                     type="password" 
                     className="w-full p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-red-500 outline-none"
                     placeholder="Enter code (Hint: NWA_VP)"
                     value={codes.vp}
                     onChange={e => setCodes({...codes, vp: e.target.value})}
                   />
                </div>
                <div>
                   <label className="block text-xs font-medium text-slate-700 mb-1">Treasurer Approval Code</label>
                   <input 
                     type="password" 
                     className="w-full p-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-red-500 outline-none"
                     placeholder="Enter code (Hint: NWA_TREAS)"
                     value={codes.treasurer}
                     onChange={e => setCodes({...codes, treasurer: e.target.value})}
                   />
                </div>
             </div>
             
             {error && (
                <div className="mt-3 text-xs text-red-600 font-bold flex items-center gap-1">
                   <ShieldAlert size={12} /> {error}
                </div>
             )}
          </div>

          <div className="flex gap-3">
             <button 
               onClick={onClose}
               className="flex-1 py-2.5 text-slate-700 font-bold bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
             >
               Cancel
             </button>
             <button 
               onClick={handleConfirm}
               className="flex-1 py-2.5 text-white font-bold bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-lg shadow-red-200"
             >
               Authorize & Execute
             </button>
          </div>
       </div>
    </div>
  );
};