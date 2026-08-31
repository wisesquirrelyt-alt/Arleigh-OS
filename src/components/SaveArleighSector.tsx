import React, { useState } from 'react';
import {
  PiggyBank,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  TrendingUp,
  Target,
  Trash2,
  Edit2,
  Calendar,
  Sparkles,
  PieChart as PieChartIcon,
  Wallet,
  Download,
  AlertCircle,
  CheckCircle2,
  Coins,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type {
  SaveArleighTransaction,
  SavingsGoal,
  BudgetCategory,
  UserProfile,
  TransactionType,
} from '../types';
import { PhotoUploader } from './PhotoUploader';

interface SaveArleighSectorProps {
  transactions: SaveArleighTransaction[];
  savingsGoals: SavingsGoal[];
  budgetLimits: BudgetCategory[];
  userProfile?: UserProfile;
  onRefresh?: () => void;
}

export const SaveArleighSector: React.FC<SaveArleighSectorProps> = ({
  transactions,
  savingsGoals,
  budgetLimits,
  userProfile,
  onRefresh,
}) => {
  const currency = userProfile?.preferredCurrency || '₱';

  const [activeTab, setActiveTab] = useState<'ledger' | 'goals' | 'budget' | 'analytics'>('ledger');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Transaction Modal
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('spending');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Food & Snacks');
  const [txDescription, setTxDescription] = useState('');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txPaymentMethod, setTxPaymentMethod] = useState('Cash');
  const [txGoalId, setTxGoalId] = useState<string>('');
  const [txPhotoIds, setTxPhotoIds] = useState<string[]>([]);

  // Savings Goal Modal
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTargetAmount, setGoalTargetAmount] = useState('');
  const [goalCurrentAmount, setGoalCurrentAmount] = useState('');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalCategory, setGoalCategory] = useState('Emergency Fund');

  // Deposit to Goal Modal
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const categories = [
    'Food & Snacks',
    'School Supplies',
    'Transportation & Commute',
    'Study & Books',
    'Tech & Gadgets',
    'Entertainment & Leisure',
    'Personal Care',
    'Savings & Investments',
    'Allowance',
    'Side Income',
    'Other',
  ];

  // Financial Metrics
  const totalIncome = transactions
    .filter((t) => t.type === 'allowance' || t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSpending = transactions
    .filter((t) => t.type === 'spending')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDeposits = transactions
    .filter((t) => t.type === 'savings_deposit')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalWithdrawals = transactions
    .filter((t) => t.type === 'savings_withdrawal')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSaved = totalDeposits - totalWithdrawals;
  const netRemaining = totalIncome - totalSpending - totalSaved;

  // Filtered Transactions
  const filteredTransactions = transactions.filter((t) => {
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (filterCategory !== 'all' && t.category !== filterCategory) return false;
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));

  // Category spending breakdown map
  const spendingByCategory = transactions
    .filter((t) => t.type === 'spending')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(txAmount);
    if (isNaN(amt) || amt <= 0) return;

    const now = new Date().toISOString();
    const newTx: SaveArleighTransaction = {
      id: generateUUID(),
      type: txType,
      amount: amt,
      category: txCategory,
      description: txDescription.trim() || (txType === 'spending' ? 'Expense' : 'Income / Allowance'),
      date: txDate,
      paymentMethod: txPaymentMethod,
      savingsGoalId: txGoalId || undefined,
      receiptPhotoIds: txPhotoIds,
      createdAt: now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.transactions.put(newTx);

    // If transaction is linked to a savings goal, update goal's current amount
    if (txGoalId) {
      const goal = await db.savingsGoals.get(txGoalId);
      if (goal) {
        let updatedAmt = goal.currentAmount;
        if (txType === 'savings_deposit') updatedAmt += amt;
        else if (txType === 'savings_withdrawal') updatedAmt = Math.max(0, updatedAmt - amt);
        await db.savingsGoals.put({ ...goal, currentAmount: updatedAmt, updatedAt: now });
      }
    }

    setIsTxModalOpen(false);
    setTxAmount('');
    setTxDescription('');
    setTxPhotoIds([]);
    onRefresh?.();
  };

  const handleDeleteTransaction = async (id: string) => {
    if (confirm('Delete this transaction record?')) {
      await db.transactions.delete(id);
      onRefresh?.();
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmt = parseFloat(goalTargetAmount);
    const currAmt = parseFloat(goalCurrentAmount) || 0;
    if (isNaN(targetAmt) || targetAmt <= 0) return;

    const now = new Date().toISOString();
    const newGoal: SavingsGoal = {
      id: generateUUID(),
      title: goalTitle.trim(),
      targetAmount: targetAmt,
      currentAmount: currAmt,
      targetDate: goalTargetDate || undefined,
      category: goalCategory,
      isCompleted: currAmt >= targetAmt,
      createdAt: now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.savingsGoals.put(newGoal);
    setIsGoalModalOpen(false);
    setGoalTitle('');
    setGoalTargetAmount('');
    setGoalCurrentAmount('');
    onRefresh?.();
  };

  const handleGoalDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) return;

    const now = new Date().toISOString();
    const updatedGoal = {
      ...depositGoal,
      currentAmount: depositGoal.currentAmount + amt,
      updatedAt: now,
    };
    await db.savingsGoals.put(updatedGoal);

    // Also record transaction in ledger
    const newTx: SaveArleighTransaction = {
      id: generateUUID(),
      type: 'savings_deposit',
      amount: amt,
      category: 'Savings & Investments',
      description: `Deposit to ${depositGoal.title}`,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
      savingsGoalId: depositGoal.id,
      createdAt: now,
      updatedAt: now,
      syncState: 'synced',
    };
    await db.transactions.put(newTx);

    setDepositGoal(null);
    setDepositAmount('');
    onRefresh?.();
  };

  const exportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount', 'Payment Method'];
    const rows = transactions.map((t) => [
      t.date,
      t.type,
      `"${t.category}"`,
      `"${t.description}"`,
      t.amount,
      t.paymentMethod || 'Cash',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Save_Arleigh_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Sector Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <PiggyBank className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Save Arleigh Financial OS</h2>
            <p className="text-xs text-[#8C8279]">
              Allowance • Spending • Savings Goals • Student Budget
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[#630D16] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setIsTxModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#630D16] text-[#FAF9F6] text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Record Entry</span>
          </button>
        </div>
      </div>

      {/* 4-Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Remaining Cash</span>
            <Wallet className="w-4 h-4 text-[#630D16]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[#2D2424]">
            {currency}{netRemaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-[#8C8279]">Available to spend</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Total Income / Allowance</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-700">
            {currency}{totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-[#8C8279]">Received all time</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Total Spent</span>
            <ArrowDownLeft className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-red-700">
            {currency}{totalSpending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-[#8C8279]">Expenses logged</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Total in Savings</span>
            <Target className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-purple-700">
            {currency}{totalSaved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-[#8C8279]">Safely allocated</span>
        </div>
      </div>

      {/* Tabs Switcher: Ledger, Savings Goals, Breakdown */}
      <div className="flex items-center gap-1.5 p-1 bg-white rounded-2xl border border-[#E5E1DA] text-xs font-semibold shadow-2xs">
        {[
          { id: 'ledger', label: 'Transaction Ledger' },
          { id: 'goals', label: `Savings Goals (${savingsGoals.length})` },
          { id: 'analytics', label: 'Spending Breakdown' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#630D16] text-white shadow-xs'
                : 'text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: LEDGER */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-bold text-sm text-[#2D2424]">
              All Transaction Records ({filteredTransactions.length})
            </h3>

            {/* Ledger Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#8C8279]"
              >
                <option value="all">All Types</option>
                <option value="allowance">Allowance</option>
                <option value="income">Income</option>
                <option value="spending">Spending</option>
                <option value="savings_deposit">Savings Deposit</option>
                <option value="savings_withdrawal">Savings Withdrawal</option>
              </select>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#8C8279]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transactions List */}
          <div className="space-y-2">
            {filteredTransactions.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                <PiggyBank className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
                <p>No transactions logged yet.</p>
                <button
                  onClick={() => setIsTxModalOpen(true)}
                  className="mt-2 text-xs font-bold text-[#630D16] underline cursor-pointer hover:text-[#4D0A11]"
                >
                  + Record first allowance or expense
                </button>
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'allowance' || tx.type === 'income';
                const isSavings = tx.type === 'savings_deposit' || tx.type === 'savings_withdrawal';

                return (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-[#FAF9F6] hover:bg-[#F2EFE9] border border-[#E5E1DA] flex items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isIncome
                            ? 'bg-emerald-100 text-emerald-800'
                            : isSavings
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : isSavings ? (
                          <Target className="w-4 h-4" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="font-bold text-[#2D2424] truncate">{tx.description}</p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8C8279] mt-0.5">
                          <span>{tx.date}</span>
                          <span>•</span>
                          <span className="font-medium text-[#630D16]">{tx.category}</span>
                          {tx.paymentMethod && <span>• {tx.paymentMethod}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <p
                        className={`font-bold text-sm ${
                          isIncome
                            ? 'text-emerald-700'
                            : isSavings
                            ? 'text-purple-700'
                            : 'text-red-700'
                        }`}
                      >
                        {isIncome ? '+' : '-'}{currency}{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                      <button
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="p-1 rounded-lg text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB: SAVINGS GOALS */}
      {activeTab === 'goals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[#2D2424]">Active Student Savings Goals</h3>
            <button
              onClick={() => setIsGoalModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] transition-all shadow-xs cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Savings Goal</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savingsGoals.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
                <Target className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
                <p>No savings goals set yet.</p>
                <button
                  onClick={() => setIsGoalModalOpen(true)}
                  className="mt-2 text-xs font-bold text-[#630D16] underline cursor-pointer hover:text-[#4D0A11]"
                >
                  + Set a goal (e.g. Laptop, Books, Emergency Fund)
                </button>
              </div>
            ) : (
              savingsGoals.map((g) => {
                const percent = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) || 0;
                const isComplete = g.currentAmount >= g.targetAmount;

                return (
                  <div
                    key={g.id}
                    className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#630D16] px-2 py-0.5 rounded bg-[#630D16]/10">
                          {g.category || 'Goal'}
                        </span>
                        <h4 className="font-bold text-base text-[#2D2424] mt-1">{g.title}</h4>
                        {g.targetDate && (
                          <p className="text-[11px] text-[#8C8279]">Target: {g.targetDate}</p>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-base text-[#2D2424]">
                          {currency}{g.currentAmount.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-[#8C8279]">of {currency}{g.targetAmount.toLocaleString()}</p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-[#FAF9F6] h-3 rounded-full overflow-hidden border border-[#E5E1DA]">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            isComplete ? 'bg-emerald-600' : 'bg-[#630D16]'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#8C8279]">
                        <span>{percent}% Completed</span>
                        {isComplete && <span className="text-emerald-700 font-bold">Goal Achieved! 🎉</span>}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 border-t border-[#E5E1DA] flex items-center justify-between">
                      <button
                        onClick={() => {
                          setDepositGoal(g);
                          setDepositAmount('');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#630D16]/10 text-[#630D16] hover:bg-[#630D16]/20 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Deposit to Goal</span>
                      </button>

                      <button
                        onClick={async () => {
                          if (confirm('Delete this savings goal?')) {
                            await db.savingsGoals.delete(g.id);
                            onRefresh?.();
                          }
                        }}
                        className="text-xs text-[#8C8279] hover:text-red-700 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB: ANALYTICS / SPENDING BREAKDOWN */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
          <h3 className="font-bold text-base text-[#2D2424]">
            Spending Distribution by Category
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Visual Bars Breakdown */}
            <div className="space-y-3">
              {Object.entries(spendingByCategory).length === 0 ? (
                <p className="text-xs text-[#8C8279]">No spending data recorded yet.</p>
              ) : (
                Object.entries(spendingByCategory)
                  .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))
                  .map(([cat, amt]) => {
                    const numericAmt = Number(amt) || 0;
                    const percent = totalSpending > 0 ? Math.round((numericAmt / totalSpending) * 100) : 0;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#2D2424]">
                          <span>{cat}</span>
                          <span>
                            {currency}{numericAmt.toLocaleString()} ({percent}%)
                          </span>
                        </div>
                        <div className="w-full bg-[#FAF9F6] h-2.5 rounded-full overflow-hidden border border-[#E5E1DA]">
                          <div
                            className="bg-[#630D16] h-full rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            {/* Financial Health Summary Card */}
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-3">
              <div className="flex items-center gap-2 text-[#630D16]">
                <Coins className="w-5 h-5" />
                <h4 className="font-bold text-sm text-[#2D2424]">Student Savings Discipline</h4>
              </div>
              <p className="text-xs text-[#8C8279] leading-relaxed">
                You have allocated <span className="font-bold text-[#630D16]">{totalIncome > 0 ? Math.round((totalSaved / totalIncome) * 100) : 0}%</span> of your total allowance and income directly into savings goals.
              </p>
              <div className="pt-2 border-t border-[#E5E1DA] text-xs text-[#8C8279] space-y-1">
                <p>• Top expense category: <span className="font-bold text-[#2D2424]">{Object.entries(spendingByCategory)[0]?.[0] || 'N/A'}</span></p>
                <p>• Safe daily spending estimate: <span className="font-bold text-[#2D2424]">{currency}{(netRemaining / 30).toFixed(2)}/day</span></p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTION CREATION MODAL */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">Record Financial Entry</h3>
              <button
                onClick={() => setIsTxModalOpen(false)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16] transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Transaction Type</label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as TransactionType)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs font-semibold text-[#2D2424]"
                  >
                    <option value="spending">Expense 💸</option>
                    <option value="allowance">Allowance 💰</option>
                    <option value="income">Side Income 💵</option>
                    <option value="savings_deposit">Deposit to Savings 🏦</option>
                    <option value="savings_withdrawal">Withdrawal from Savings 🏧</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Amount ({currency}) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 150"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs font-bold text-[#2D2424]"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Description / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Lunch with study group, Spiral Notebooks"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Payment Method</label>
                  <select
                    value={txPaymentMethod}
                    onChange={(e) => setTxPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="E-Wallet">E-Wallet (GCash/Maya)</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {/* Link to Savings Goal (if deposit/withdrawal) */}
              {(txType === 'savings_deposit' || txType === 'savings_withdrawal') && savingsGoals.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Link to Savings Goal</label>
                  <select
                    value={txGoalId}
                    onChange={(e) => setTxGoalId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  >
                    <option value="">General Savings Pool</option>
                    {savingsGoals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Optional Receipt Attachment */}
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Receipt / Proof Photo</label>
                <PhotoUploader
                  photoIds={txPhotoIds}
                  onChange={setTxPhotoIds}
                  entityType="transaction"
                  compact
                  maxPhotos={2}
                />
              </div>

              <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAVINGS GOAL CREATION MODAL */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">Create Savings Goal</h3>
              <button
                onClick={() => setIsGoalModalOpen(false)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Goal Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Laptop Fund, Emergency Reserve..."
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target Amount ({currency}) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 5000"
                    value={goalTargetAmount}
                    onChange={(e) => setGoalTargetAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs font-bold text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Initial Amount ({currency})</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={goalCurrentAmount}
                    onChange={(e) => setGoalCurrentAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target Date</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  >
                    <option value="Emergency Fund">Emergency Fund</option>
                    <option value="Tech & Hardware">Tech & Hardware</option>
                    <option value="Education & Books">Education & Books</option>
                    <option value="Travel / Trip">Travel / Trip</option>
                    <option value="Personal Wishlist">Personal Wishlist</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGoalModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEPOSIT TO GOAL MODAL */}
      {depositGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">Deposit to {depositGoal.title}</h3>
              <button
                onClick={() => setDepositGoal(null)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGoalDeposit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">
                  Deposit Amount ({currency}) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 500"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm font-bold text-[#2D2424]"
                  autoFocus
                />
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#E5E1DA] text-xs text-[#8C8279]">
                <p>Current Progress: <span className="font-bold text-[#2D2424]">{currency}{depositGoal.currentAmount} / {currency}{depositGoal.targetAmount}</span></p>
              </div>

              <div className="pt-2 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDepositGoal(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] shadow-xs transition-colors"
                >
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
