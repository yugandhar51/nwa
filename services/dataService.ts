import { Member, Transaction, DashboardStats, BalanceSheetItem, User, LoanRequest } from '../types';

const STORAGE_KEY = 'nwa_banking_data_v1';

class DataService {
  private members: Member[] = [];
  private transactions: Transaction[] = [];
  private loanRequests: LoanRequest[] = [];

  // Officer Credentials for Approval Workflow
  private officerCredentials = {
    'President': 'NWA_PRES',
    'Vice President': 'NWA_VP',
    'Treasurer': 'NWA_TREAS'
  };

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        this.members = parsed.members || [];
        this.transactions = parsed.transactions || [];
        this.loanRequests = parsed.loanRequests || [];
      } else {
        // Initialize empty if no data found (Fresh Start)
        this.members = [];
        this.transactions = [];
        this.loanRequests = [];
      }
    } catch (e) {
      console.error("Failed to load data from storage", e);
      this.members = [];
      this.transactions = [];
    }
  }

  private saveToStorage() {
    try {
      const data = {
        members: this.members,
        transactions: this.transactions,
        loanRequests: this.loanRequests
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to save data to storage", e);
    }
  }

  getMembers(): Member[] {
    return this.members;
  }

  getMemberById(id: string): Member | undefined {
    return this.members.find(m => m.id === id);
  }

  authenticate(identifier: string, password?: string): { success: boolean; user?: User; message?: string } {
    if (identifier.toLowerCase() === 'admin') {
      if (password === 'admin123') {
        return { success: true, user: { id: 'ADMIN', name: 'Administrator', role: 'Admin' } };
      }
      return { success: false, message: 'Invalid Admin Password' };
    }

    const member = this.members.find(m => m.id === identifier || m.phone === identifier);
    if (member) {
      if (!password) {
        return { success: false, message: 'Password is required' };
      }
      if (member.password === password) {
        return { success: true, user: { id: member.id, name: member.name, role: 'Member' } };
      }
      return { success: false, message: 'Invalid Password' };
    }

    return { success: false, message: 'Member ID or Phone not found' };
  }

  verifyOfficer(role: 'President' | 'Vice President' | 'Treasurer', code: string): boolean {
    return this.officerCredentials[role] === code;
  }

  // === DATA DELETION METHODS ===

  deleteAllData() {
    this.members = [];
    this.transactions = [];
    this.loanRequests = [];
    localStorage.removeItem(STORAGE_KEY);
  }

  deleteMember(id: string) {
    this.members = this.members.filter(m => m.id !== id);
    this.transactions = this.transactions.filter(t => t.memberId !== id);
    this.saveToStorage();
  }

  deleteTransaction(id: string) {
    const txn = this.transactions.find(t => t.id === id);
    if (txn) {
        // Attempt to revert the balance impact
        const member = this.getMemberById(txn.memberId);
        if (member) {
            if (txn.type === 'Subscription') {
                member.totalContribution = Math.max(0, member.totalContribution - txn.amount);
            } 
            else if (txn.type === 'Loan') {
                member.totalLoanTaken = Math.max(0, member.totalLoanTaken - txn.amount);
                member.currentLoanOutstanding = Math.max(0, member.currentLoanOutstanding - txn.amount);
            }
            else if (txn.type === 'Repayment') {
                member.currentLoanOutstanding += txn.amount;
            }
            else if (txn.type === 'Dividend') {
                member.totalDividendEarned = Math.max(0, member.totalDividendEarned - txn.amount);
            }
        }
    }
    this.transactions = this.transactions.filter(t => t.id !== id);
    this.saveToStorage();
  }

  // ==============================

  getBalanceSheet(): BalanceSheetItem[] {
    const joiningFees = this.members.length * 100; 
    const subscriptions = this.transactions.filter(t => t.type === 'Subscription').reduce((sum, t) => sum + t.amount, 0);
    const loansRepaid = this.transactions.filter(t => t.type === 'Repayment').reduce((sum, t) => sum + t.amount, 0);
    const interest = this.transactions.filter(t => t.type === 'Interest').reduce((sum, t) => sum + t.amount, 0);
    const penalties = this.transactions.filter(t => t.type === 'Penalty').reduce((sum, t) => sum + t.amount, 0);
    const loansGiven = this.transactions.filter(t => t.type === 'Loan').reduce((sum, t) => sum + t.amount, 0);
    const dividends = this.transactions.filter(t => t.type === 'Dividend').reduce((sum, t) => sum + t.amount, 0);

    return [
      { particulars: "Joining Fee / Corpus", deposit: joiningFees, withdrawal: null },
      { particulars: "Monthly Subscriptions", deposit: subscriptions, withdrawal: null },
      { particulars: "Loan Repayments (Principal)", deposit: loansRepaid, withdrawal: null },
      { particulars: "Interest Received", deposit: interest, withdrawal: null },
      { particulars: "Penalties Collected", deposit: penalties, withdrawal: null },
      { particulars: "Loans Disbursed", deposit: null, withdrawal: loansGiven },
      { particulars: "Dividends Distributed", deposit: null, withdrawal: dividends },
    ];
  }

  getDashboardStats(): DashboardStats {
    const totalDeposits = this.transactions
      .filter(t => ['Subscription', 'Repayment', 'Interest', 'Penalty'].includes(t.type))
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalLoansDisbursed = this.transactions
      .filter(t => t.type === 'Loan')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = this.transactions
      .filter(t => ['Expense', 'Dividend'].includes(t.type))
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      totalDeposits: totalDeposits,
      totalLoans: totalLoansDisbursed,
      settledAmount: expenses,
      currentBalance: totalDeposits - totalLoansDisbursed - expenses
    };
  }
  
  getTransactionsByMemberId(memberId: string): Transaction[] {
    return this.transactions.filter(t => t.memberId === memberId);
  }

  calculateMemberTenure(joinDate: string): number {
    const joinYear = new Date(joinDate).getFullYear();
    const currentYear = new Date().getFullYear();
    return Math.max(1, currentYear - joinYear + 1); // Minimum 1 year
  }

  distributeDividend(memberId: string, amount: number, date: string, notes: string) {
    const member = this.getMemberById(memberId);
    if (!member) return;

    member.totalDividendEarned += amount;
    
    this.addTransaction({
      memberId: member.id,
      memberName: member.name,
      type: 'Dividend',
      amount: Math.round(amount),
      date: date,
      notes: notes || 'Dividend Distribution'
    });
    this.saveToStorage();
  }

  distributeWeightedDividend(totalPoolAmount: number, date: string, notes: string): number {
    const activeMembers = this.members.filter(m => m.status === 'Active');
    let totalWeight = 0;
    const memberWeights = activeMembers.map(m => {
        const tenure = this.calculateMemberTenure(m.joinDate);
        const weight = m.totalContribution * tenure;
        totalWeight += weight;
        return { memberId: m.id, weight };
    });

    if (totalWeight === 0) return 0;

    let count = 0;
    memberWeights.forEach(mw => {
        const share = (mw.weight / totalWeight) * totalPoolAmount;
        if (share > 0) {
            this.distributeDividend(
                mw.memberId, 
                share, 
                date, 
                `${notes} (Weighted Share)`
            );
            count++;
        }
    });
    
    this.saveToStorage();
    return count;
  }

  distributeGlobalDividend(amount: number, date: string, notes: string): number {
    let count = 0;
    this.members.forEach(member => {
        if (member.status === 'Active') {
            this.distributeDividend(member.id, amount, date, notes);
            count++;
        }
    });
    this.saveToStorage();
    return count;
  }

  addMember(data: any) {
    const newMember: Member = {
      id: `MEM${String(this.members.length + 1).padStart(3, '0')}`,
      name: data.name,
      password: data.password || '123456',
      phone: data.phone,
      location: data.location,
      joinDate: data.joinDate,
      fatherName: data.fatherName,
      totalContribution: 0,
      totalLoanTaken: 0,
      currentLoanOutstanding: 0,
      pendingDues: 0,
      status: 'Active',
      monthlyEmiStatus: {},
      monthlySubscriptionStatus: {
        '2025': {}, '2024': {}, '2023': {}
      },
      totalDividendEarned: 0
    } as Member;
    this.members.unshift(newMember);
    this.saveToStorage();
    return newMember;
  }

  addTransaction(data: any): Transaction {
    const newTxn: Transaction = {
      id: `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
      memberId: data.memberId,
      memberName: data.memberName,
      type: data.type,
      amount: data.amount,
      date: data.date,
      notes: data.notes,
      attachment: data.attachment,
      paymentMode: data.paymentMode || 'Cash',
      paymentReference: data.paymentReference
    };
    this.transactions.unshift(newTxn);
    this.saveToStorage();
    return newTxn;
  }

  processPayment(
    memberId: string, 
    amount: number, 
    type: 'Subscription' | 'Repayment', 
    month?: string, 
    file?: File | null, 
    year?: string, 
    customDate?: string,
    paymentMode?: 'Cash' | 'Online' | 'Cheque',
    paymentReference?: string
  ) {
    if (type === 'Repayment') {
      this.recordLoanPayment(memberId, month || 'General', amount, file, customDate, paymentMode, paymentReference);
      return;
    }

    const member = this.getMemberById(memberId);
    if (!member) return;

    const currentYear = year || new Date().getFullYear().toString();
    const txnDate = customDate || new Date().toISOString().split('T')[0];
    
    // Construct Notes
    let notes = month ? `${type} for ${month} ${currentYear}` : type;
    if (paymentMode === 'Online') notes += ` (Online: ${paymentReference || 'N/A'})`;
    else if (paymentMode === 'Cheque') notes += ` (Cheque: ${paymentReference || 'N/A'})`;

    const txn = this.addTransaction({
      memberId,
      memberName: member.name,
      type,
      amount,
      date: txnDate,
      notes,
      attachment: file ? file.name : undefined,
      paymentMode,
      paymentReference
    });

    if (type === 'Subscription') {
      member.totalContribution += amount;
      if (month) {
        if (!member.monthlySubscriptionStatus[currentYear]) {
            member.monthlySubscriptionStatus[currentYear] = {};
        }
        member.monthlySubscriptionStatus[currentYear][month] = { status: 'Paid', txnId: txn.id, hasProof: !!file };
      }
    }
    this.saveToStorage();
  }

  processBulkImport(data: any[]): { success: number, failed: number, errors: string[] } {
    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    data.forEach((row, index) => {
        const dateStr = row['Date']; 
        const name = row['Name'];
        const memberId = row['Member ID'] || row['MemberID']; // Support explicitly ID
        const typeRaw = row['Type'] || '';
        const type = (typeRaw.charAt(0).toUpperCase() + typeRaw.slice(1).toLowerCase()) as 'Subscription' | 'Loan' | 'Repayment' | 'Dividend';
        const amount = Number(row['Amount']);
        const notes = row['Notes'] || '';
        const mode = row['Mode'] || 'Cash';
        const ref = row['Ref'] || '';

        if (!amount || !type) {
            failedCount++;
            errors.push(`Row ${index + 2}: Missing Amount or Type`);
            return;
        }

        // Find Member: Priority to Member ID, then Name
        let member: Member | undefined;
        if (memberId) {
            member = this.getMemberById(memberId);
        }
        if (!member && name) {
            member = this.members.find(m => m.name.toLowerCase() === name.toLowerCase() || m.id.toLowerCase() === name.toLowerCase());
        }
        
        if (!member) {
            failedCount++;
            errors.push(`Row ${index + 2}: Member '${name || memberId}' not found.`);
            return;
        }

        let txnDate = new Date().toISOString().split('T')[0];
        let monthStr = '';
        let yearStr = '';

        if (dateStr) {
             try {
                // Handle Excel serial date or string date
                let d;
                if (typeof dateStr === 'number') {
                     // Excel serial date conversion approx
                     d = new Date(Math.round((dateStr - 25569)*86400*1000));
                } else {
                     d = new Date(dateStr);
                }

                if (!isNaN(d.getTime())) {
                    txnDate = d.toISOString().split('T')[0];
                    monthStr = months[d.getMonth()];
                    yearStr = d.getFullYear().toString();
                }
             } catch (e) { console.warn(e); }
        }

        try {
            if (type === 'Subscription' || type === 'Repayment') {
                this.processPayment(member.id, amount, type, monthStr, null, yearStr, txnDate, mode, ref);
            } 
            else if (type === 'Loan') {
                member.totalLoanTaken += amount;
                member.currentLoanOutstanding += amount;
                this.addTransaction({
                    memberId: member.id,
                    memberName: member.name,
                    type: 'Loan',
                    amount: amount,
                    date: txnDate,
                    notes: notes || `Historical Loan Import`,
                    paymentMode: mode,
                    paymentReference: ref
                });
            }
            else if (type === 'Dividend') {
                member.totalDividendEarned += amount;
                this.addTransaction({
                    memberId: member.id,
                    memberName: member.name,
                    type: 'Dividend',
                    amount: amount,
                    date: txnDate,
                    notes: notes || 'Dividend',
                    paymentMode: mode,
                    paymentReference: ref
                });
            }
            successCount++;
        } catch (e) {
            failedCount++;
            errors.push(`Row ${index + 2}: Error processing transaction.`);
        }
    });

    this.saveToStorage();
    return { success: successCount, failed: failedCount, errors };
  }

  processBulkMemberImport(data: any[]): { success: number, failed: number, errors: string[] } {
    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    data.forEach((row, index) => {
        const name = row['Name'];
        const phone = row['Phone'];
        
        if (!name || !phone) {
            failedCount++;
            errors.push(`Row ${index + 2}: Missing Name or Phone`);
            return;
        }

        // Check for duplicate phone
        if (this.members.some(m => m.phone === String(phone))) {
             failedCount++;
             errors.push(`Row ${index + 2}: Phone ${phone} already registered.`);
             return;
        }

        let joinDate = new Date().toISOString().split('T')[0];
        const dateRaw = row['Join Date'] || row['JoinDate'];
        if (dateRaw) {
             try {
                if (typeof dateRaw === 'number') {
                     const d = new Date(Math.round((dateRaw - 25569)*86400*1000));
                     if (!isNaN(d.getTime())) joinDate = d.toISOString().split('T')[0];
                } else {
                     const d = new Date(dateRaw);
                     if (!isNaN(d.getTime())) joinDate = d.toISOString().split('T')[0];
                }
             } catch(e) {}
        }

        try {
            this.addMember({
                name: name,
                fatherName: row['Father Name'] || row['FatherName'],
                phone: String(phone),
                location: row['Location'] || row['Address'],
                password: String(row['Password'] || '123456'),
                joinDate: joinDate
            });
            successCount++;
        } catch (e) {
            failedCount++;
            errors.push(`Row ${index + 2}: Failed to create member.`);
        }
    });

    return { success: successCount, failed: failedCount, errors };
  }

  // ... (submitLoanRequest, updateMonthlyEmiStatus, bulkUpdateMonthlyEmiStatus remain same)
  submitLoanRequest(memberId: string, amount: number, reason: string): LoanRequest {
    const member = this.getMemberById(memberId);
    const newRequest: LoanRequest = {
        id: `LR-${Math.floor(Math.random() * 10000)}`,
        memberId,
        memberName: member ? member.name : 'Unknown',
        amount,
        reason,
        date: new Date().toISOString().split('T')[0],
        status: 'Pending'
    };
    this.loanRequests.push(newRequest);
    this.saveToStorage();
    return newRequest;
  }

  updateMonthlyEmiStatus(memberId: string, month: string, status: 'Paid' | 'Due' | 'N/A') {
    const member = this.members.find(m => m.id === memberId);
    if (member) {
      if (!member.monthlyEmiStatus[month]) member.monthlyEmiStatus[month] = { status };
      else member.monthlyEmiStatus[month].status = status;
    }
    this.saveToStorage();
  }

  bulkUpdateMonthlyEmiStatus(month: string, status: 'Paid' | 'Due' | 'N/A') {
    this.members.forEach(member => {
      if (member.currentLoanOutstanding > 0) {
        if (!member.monthlyEmiStatus[month]) member.monthlyEmiStatus[month] = { status };
        else member.monthlyEmiStatus[month].status = status;
      }
    });
    this.saveToStorage();
  }

  recordSubscriptionPayment(memberId: string, month: string, year: string, file?: File | null) {
    // Wrapper for legacy calls, defaulting to Cash
    this.processPayment(memberId, 1000, 'Subscription', month, file, year, undefined, 'Cash', '');
  }
  
  updateSubscriptionProof(memberId: string, month: string, year: string, file: File, txnId?: string) {
     const member = this.getMemberById(memberId);
     if (!member) return;
     
     let txn: Transaction | undefined;

     if (txnId) {
       txn = this.transactions.find(t => t.id === txnId);
     }

     if (!txn) {
        txn = this.transactions.find(t => 
            t.memberId === memberId && 
            t.type === 'Subscription' && 
            t.notes?.includes(`${month} ${year}`)
        );
     }

     if (txn) {
        txn.attachment = file.name;
        if (member.monthlySubscriptionStatus[year] && member.monthlySubscriptionStatus[year][month]) {
             member.monthlySubscriptionStatus[year][month].hasProof = true;
             if (!txnId && !member.monthlySubscriptionStatus[year][month].txnId) {
                  member.monthlySubscriptionStatus[year][month].txnId = txn.id;
             }
        }
     }
     this.saveToStorage();
  }

  recordLoanPayment(
    memberId: string, 
    month: string, 
    totalAmount: number, 
    file?: File | null, 
    customDate?: string,
    paymentMode?: 'Cash' | 'Online' | 'Cheque',
    paymentReference?: string
  ) {
    const member = this.getMemberById(memberId);
    if (!member) return;

    const txnDate = customDate || new Date().toISOString().split('T')[0];
    const mode = paymentMode || 'Cash';

    const interestAmount = Math.min(totalAmount, 500);
    const principalAmount = totalAmount - interestAmount;

    let mainTxnId: string | undefined;

    // Helper for notes
    const getNotes = (prefix: string) => {
        let n = `${prefix} - ${month} 2025`;
        if (mode === 'Online') n += ` (Ref: ${paymentReference})`;
        return n;
    };

    if (principalAmount > 0) {
      member.currentLoanOutstanding = Math.max(0, member.currentLoanOutstanding - principalAmount);
      
      const txn = this.addTransaction({
        memberId,
        memberName: member.name,
        type: 'Repayment',
        amount: principalAmount,
        date: txnDate,
        notes: getNotes('Principal EMI'),
        attachment: file ? file.name : undefined,
        paymentMode: mode,
        paymentReference
      });
      mainTxnId = txn.id;
    }

    if (interestAmount > 0) {
      const txn = this.addTransaction({
        memberId,
        memberName: member.name,
        type: 'Interest',
        amount: interestAmount,
        date: txnDate,
        notes: getNotes('Interest on Loan'),
        attachment: file ? file.name : undefined,
        paymentMode: mode,
        paymentReference
      });
      if (!mainTxnId) mainTxnId = txn.id;
    }

    member.monthlyEmiStatus[month] = { status: 'Paid', txnId: mainTxnId, hasProof: !!file };
    this.saveToStorage();
  }

  updateLoanProof(memberId: string, month: string, file: File, txnId?: string) {
     const member = this.getMemberById(memberId);
     if (!member) return;
     
     let txn: Transaction | undefined;
     if (txnId) {
       txn = this.transactions.find(t => t.id === txnId);
     }
     if (!txn) {
        txn = this.transactions.find(t => 
            t.memberId === memberId && 
            (t.type === 'Repayment' || t.type === 'Interest') && 
            t.notes?.includes(month)
        );
     }

     if (txn) {
        txn.attachment = file.name;
        if (member.monthlyEmiStatus[month]) {
             member.monthlyEmiStatus[month].hasProof = true;
             if (!txnId && !member.monthlyEmiStatus[month].txnId) {
                  member.monthlyEmiStatus[month].txnId = txn.id;
             }
        }
     }
     this.saveToStorage();
  }
}

export const dataService = new DataService();