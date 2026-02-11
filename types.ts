export interface Member {
  id: string;
  name: string;
  password: string; // Added password field
  phone: string;
  location: string;
  joinDate: string;
  totalContribution: number;
  totalLoanTaken: number;
  currentLoanOutstanding: number;
  loanSanctionedDate?: string;
  pendingDues: number;
  status: 'Active' | 'Inactive';
  monthlyEmiStatus: Record<string, { status: 'Paid' | 'Due' | 'N/A'; txnId?: string; hasProof?: boolean }>; // Updated for Loan Proofs
  monthlySubscriptionStatus: Record<string, Record<string, { status: 'Paid' | 'Due'; txnId?: string; hasProof?: boolean }>>; // Year -> Month -> {Status, TxnId, HasProof}
  totalDividendEarned: number;
  fatherName?: string;
}

export interface Transaction {
  id: string;
  memberId: string;
  memberName: string;
  type: 'Subscription' | 'Loan' | 'Repayment' | 'Penalty' | 'Expense' | 'Interest' | 'Dividend';
  amount: number;
  date: string;
  notes?: string;
  attachment?: string; // Filename of uploaded proof
  paymentMode?: 'Cash' | 'Online' | 'Cheque'; // Added Payment Mode
  paymentReference?: string; // Added UPI/Bank Reference ID
}

export interface BalanceSheetItem {
  particulars: string;
  deposit: number | null;
  withdrawal: number | null;
  balance?: number | null;
  link?: string;
}

export interface DashboardStats {
  totalDeposits: number;
  totalLoans: number;
  settledAmount: number;
  currentBalance: number;
}

export interface User {
  id: string;
  name: string;
  role: 'Admin' | 'Member';
}

export interface LoanRequest {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;
  reason: string;
  date: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}