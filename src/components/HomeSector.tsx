import React, { useState } from 'react';
import {
  CalendarDays,
  CheckSquare,
  PiggyBank,
  Sparkles,
  BookOpen,
  Target,
  ArrowRight,
  Plus,
  Clock,
  TrendingUp,
  AlertCircle,
  FolderKanban,
  CheckCircle2,
  Sun,
  LayoutGrid,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { db } from '../db';
import type { Task, CalendarEvent, JournalEntry, SaveArleighTransaction, Goal, UserProfile, SectorTab } from '../types';

interface HomeSectorProps {
  userProfile?: UserProfile;
  tasks: Task[];
  events: CalendarEvent[];
  transactions: SaveArleighTransaction[];
  goals: Goal[];
  journalEntries: JournalEntry[];
  onNavigate: (sector: SectorTab) => void;
  onOpenQuickAdd: (defaultType?: string) => void;
  onToggleTask: (taskId: string) => void;
}

export const HomeSector: React.FC<HomeSectorProps> = ({
  userProfile,
  tasks,
  events,
  transactions,
  goals,
  journalEntries,
  onNavigate,
  onOpenQuickAdd,
  onToggleTask,
}) => {
  const [viewMode, setViewMode] = useState<'bento' | 'today'>('bento');
  const currency = userProfile?.preferredCurrency || '$';
  const todayStr = new Date().toISOString().split('T')[0];

  // Today's events sorted by startTime
  const todayEvents = events
    .filter((e) => e.startDate === todayStr)
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

  // Pending tasks sorted by priority
  const pendingTasks = tasks.filter((t) => !t.completed);
  const priorityTasks = [...pendingTasks].sort((a, b) => {
    const pWeight = { high: 3, medium: 2, low: 1 };
    return (pWeight[b.priority] || 0) - (pWeight[a.priority] || 0);
  }).slice(0, 5);

  // Today's specific tasks
  const todayTasks = tasks.filter((t) => t.dueDate === todayStr || (!t.dueDate && !t.completed));

  // Financial calculations for Save Arleigh
  const totalIncome = transactions
    .filter((t) => t.type === 'allowance' || t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSpending = transactions
    .filter((t) => t.type === 'spending')
    .reduce((sum, t) => sum + t.amount, 0);

  const todaySpending = transactions
    .filter((t) => t.type === 'spending' && t.date === todayStr)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSavings = transactions
    .filter((t) => t.type === 'savings_deposit')
    .reduce((sum, t) => sum + t.amount, 0) -
    transactions
      .filter((t) => t.type === 'savings_withdrawal')
      .reduce((sum, t) => sum + t.amount, 0);

  const netRemaining = totalIncome - totalSpending - totalSavings;
  const dailyBudget = userProfile?.dailyBudget || 300;

  // Recent Journal
  const recentJournal = journalEntries.length > 0 ? journalEntries[0] : null;

  const handleTaskComplete = (id: string, completed: boolean) => {
    if (!completed) {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#630D16', '#D9CAB3', '#FAF9F6'],
      });
    }
    onToggleTask(id);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Overview Top Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF9F6] p-4 sm:p-6 rounded-3xl border border-[#E5E1DA]">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs text-[#8C8279] uppercase tracking-widest font-semibold">
              {new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())}
            </p>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#630D16]/10 text-[#630D16] font-bold">
              {userProfile?.schoolOrGrade || 'Student'}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-[#2D2424] mt-0.5">
            Good day, {userProfile?.studentName || 'Student'}
          </h2>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          {/* Toggle Bento vs Today View */}
          <div className="flex items-center p-1 bg-white rounded-xl border border-[#E5E1DA] text-xs font-semibold">
            <button
              onClick={() => setViewMode('bento')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'bento' ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => setViewMode('today')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === 'today' ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Today View</span>
            </button>
          </div>

          <div className="text-left sm:text-right hidden sm:block">
            <p className="text-xs text-[#8C8279] uppercase tracking-wider font-medium">Remaining Funds</p>
            <p className="text-xl font-bold text-[#630D16]">
              {currency}{netRemaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="w-12 h-12 bg-[#E5E1DA] rounded-full border-2 border-[#630D16] flex items-center justify-center text-lg font-bold text-[#630D16] shadow-xs">
            {userProfile?.studentName ? userProfile.studentName.charAt(0).toUpperCase() : 'A'}
          </div>
        </div>
      </div>

      {/* TODAY VIEW / FOCUS MODE */}
      {viewMode === 'today' && (
        <div className="space-y-6">
          {/* Top Quick Focus Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-3xl border border-[#E5E1DA] shadow-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#8C8279] uppercase">Today's Schedule</span>
                <CalendarDays className="w-4 h-4 text-[#630D16]" />
              </div>
              <p className="text-2xl font-bold text-[#2D2424]">{todayEvents.length}</p>
              <p className="text-xs text-[#8C8279]">{todayEvents.length > 0 ? `Next: ${todayEvents[0].title}` : 'No events scheduled'}</p>
            </div>

            <div className="p-5 bg-white rounded-3xl border border-[#E5E1DA] shadow-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#8C8279] uppercase">Tasks Due Today</span>
                <CheckSquare className="w-4 h-4 text-[#630D16]" />
              </div>
              <p className="text-2xl font-bold text-[#2D2424]">{todayTasks.filter(t => !t.completed).length}</p>
              <p className="text-xs text-[#8C8279]">{todayTasks.filter(t => t.completed).length} completed today</p>
            </div>

            <div className="p-5 bg-white rounded-3xl border border-[#E5E1DA] shadow-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#8C8279] uppercase">Daily Budget Spent</span>
                <PiggyBank className="w-4 h-4 text-[#630D16]" />
              </div>
              <p className="text-2xl font-bold text-[#630D16]">{currency}{todaySpending.toFixed(2)}</p>
              <p className="text-xs text-[#8C8279]">Target: {currency}{dailyBudget.toFixed(2)} / day</p>
            </div>
          </div>

          {/* Today Timeline and Action Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today Schedule Timeline */}
            <div className="bg-white rounded-3xl border border-[#E5E1DA] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#630D16]" />
                  <h3 className="font-bold text-base text-[#2D2424]">Today's Timetable & Events</h3>
                </div>
                <button
                  onClick={() => onOpenQuickAdd('calendar')}
                  className="text-xs font-bold text-[#630D16] hover:underline"
                >
                  + Add Event
                </button>
              </div>

              {todayEvents.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                  <p>Your calendar is clear for today!</p>
                  <button
                    onClick={() => onOpenQuickAdd('calendar')}
                    className="mt-2 text-xs font-bold text-[#630D16] hover:underline"
                  >
                    Schedule study time or classes
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-10 rounded-full bg-[#630D16]" />
                        <div>
                          <p className="text-sm font-bold text-[#2D2424]">{evt.title}</p>
                          <p className="text-xs text-[#8C8279]">
                            {evt.startTime || 'Time unset'} {evt.endTime ? ` - ${evt.endTime}` : ''} {evt.location ? `• ${evt.location}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#E5E1DA] text-[#630D16] uppercase">
                        {evt.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Today Top Priorities */}
            <div className="bg-white rounded-3xl border border-[#E5E1DA] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#630D16]" />
                  <h3 className="font-bold text-base text-[#2D2424]">Top Daily Focus & Tasks</h3>
                </div>
                <button
                  onClick={() => onOpenQuickAdd('task')}
                  className="text-xs font-bold text-[#630D16] hover:underline"
                >
                  + Add Task
                </button>
              </div>

              {priorityTasks.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                  <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-600" />
                  <p>All focus tasks are completed!</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {priorityTasks.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${
                        t.completed ? 'bg-[#FAF9F6] border-[#E5E1DA] opacity-50 line-through' : 'bg-[#FAF9F6] border-[#E5E1DA] hover:border-[#630D16]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleTaskComplete(t.id, t.completed)}
                        className={`w-5 h-5 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                          t.completed ? 'bg-[#630D16] text-white text-[10px]' : 'border-2 border-[#630D16] bg-white'
                        }`}
                      >
                        {t.completed && '✓'}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-[#2D2424] truncate">{t.title}</p>
                        <p className="text-[11px] text-[#8C8279] truncate">{t.subject || 'General'} {t.dueDate ? `• Due ${t.dueDate}` : ''}</p>
                      </div>
                      {t.priority === 'high' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-bold uppercase">
                          High
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CLASSIC BENTO DASHBOARD VIEW */}
      {viewMode === 'bento' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Squirrel AI Primary Assistant Column */}
          <div className="md:col-span-12 lg:col-span-4 bg-[#630D16] text-white rounded-3xl p-6 sm:p-7 flex flex-col shadow-xl relative overflow-hidden min-h-[420px]">
            <div className="absolute top-2 right-3 p-4 opacity-10 text-[120px] pointer-events-none select-none">
              🐿
            </div>

            <div className="relative z-10 flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2.5">
                <span>Squirrel</span>
                <span className="text-[10px] font-semibold bg-white text-[#630D16] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Online
                </span>
              </h3>
              <button
                onClick={() => onNavigate('squirrel')}
                className="text-xs text-[#E0B0B0] hover:text-white transition-colors cursor-pointer"
              >
                Open Full Chat ➜
              </button>
            </div>

            <div className="relative z-10 flex-1 space-y-3.5 text-sm font-light leading-relaxed">
              <div className="bg-white/15 p-4 rounded-2xl rounded-tl-none border border-white/10 shadow-xs">
                <p className="text-white text-xs sm:text-sm">
                  Yo bro! You have <span className="font-semibold text-[#F7E7CE]">{pendingTasks.length} pending tasks</span> and <span className="font-semibold text-[#F7E7CE]">{todayEvents.length} scheduled events</span> for today. Want me to help you focus or organize?
                </p>
              </div>
              <div className="bg-white/8 p-3.5 rounded-2xl rounded-tr-none text-right ml-6 border border-white/5">
                <p className="text-[#E0B0B0] text-xs">
                  Keep an eye on my high priority assignments and study milestones.
                </p>
              </div>
              <div className="bg-white/15 p-3.5 rounded-2xl rounded-tl-none border border-white/10 text-xs text-white">
                <p>
                  Got you covered. All data is saved directly in your offline-first IndexedDB database.
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-6 bg-white rounded-2xl p-2 sm:p-2.5 flex items-center shadow-md">
              <input
                type="text"
                placeholder="Talk to Squirrel or give a command..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onNavigate('squirrel');
                }}
                className="flex-1 bg-transparent border-none text-[#2D2424] px-3 text-xs sm:text-sm outline-none placeholder-[#8C8279]"
              />
              <button
                onClick={() => onNavigate('squirrel')}
                className="w-9 h-9 bg-[#630D16] hover:bg-[#4D0A11] text-white rounded-xl flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-xs"
                aria-label="Send to Squirrel"
              >
                ➜
              </button>
            </div>
          </div>

          {/* Center/Right Section */}
          <div className="md:col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Today's Schedule Card */}
            <div className="bg-white rounded-3xl border border-[#E5E1DA] p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-[#2D2424]">Today's Schedule</h3>
                    <p className="text-xs text-[#8C8279]">{todayEvents.length} events today</p>
                  </div>
                  <button
                    onClick={() => onNavigate('calendar')}
                    className="text-xs text-[#630D16] font-semibold border-b border-[#630D16] pb-0.5 uppercase tracking-wider hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    View Calendar
                  </button>
                </div>

                {todayEvents.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                    <CalendarDays className="w-6 h-6 mx-auto mb-2 text-[#630D16] opacity-40" />
                    <p>No events scheduled for today.</p>
                    <button
                      onClick={() => onOpenQuickAdd('calendar')}
                      className="mt-2 text-xs font-semibold text-[#630D16] hover:underline cursor-pointer"
                    >
                      + Add class or study session
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-3.5">
                    {todayEvents.slice(0, 3).map((evt, idx) => (
                      <li key={evt.id} className="flex gap-3.5 items-center">
                        <div
                          className={`w-1.5 h-10 rounded-full shrink-0 ${
                            idx % 2 === 0 ? 'bg-[#630D16]' : 'bg-[#D9CAB3]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#2D2424] truncate">{evt.title}</p>
                          <p className="text-xs text-[#8C8279] truncate">
                            {evt.isAllDay ? 'All Day' : evt.startTime || 'Time unset'} {evt.location ? `• ${evt.location}` : ''}
                          </p>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F2EDE7] text-[#630D16] font-semibold uppercase">
                          {evt.category}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <button
                onClick={() => onOpenQuickAdd('calendar')}
                className="mt-4 w-full py-2 text-xs font-semibold rounded-xl bg-[#FAF9F6] text-[#630D16] border border-[#E5E1DA] hover:bg-[#F2EDE7] transition-colors cursor-pointer"
              >
                + Quick Schedule Event
              </button>
            </div>

            {/* 2. Save Arleigh Card */}
            <div className="bg-[#F2EDE7] rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold italic font-serif text-[#630D16]">Save Arleigh</h3>
                  <button
                    onClick={() => onNavigate('save-arleigh')}
                    className="text-xs text-[#630D16] font-semibold border-b border-[#630D16] pb-0.5 uppercase tracking-wider cursor-pointer"
                  >
                    Ledger
                  </button>
                </div>

                <div className="space-y-3">
                  {/* Savings goal progress */}
                  <div className="bg-white p-3.5 rounded-2xl shadow-xs border border-[#E5E1DA]/50">
                    <div className="flex justify-between items-center text-xs mb-1.5">
                      <span className="font-medium text-[#2D2424]">Remaining Balance</span>
                      <span className="font-bold text-[#630D16]">
                        {currency}{netRemaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="w-full bg-[#E5E1DA] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#630D16] h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(10, totalIncome > 0 ? Math.round(((totalIncome - totalSpending) / totalIncome) * 100) : 50))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white p-3 rounded-2xl shadow-xs border border-[#E5E1DA]/50">
                      <p className="text-[10px] text-[#8C8279] uppercase font-semibold">Total Spent</p>
                      <p className="text-sm font-bold text-[#2D2424] mt-0.5">
                        {currency}{totalSpending.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-white p-3 rounded-2xl shadow-xs border border-[#E5E1DA]/50">
                      <p className="text-[10px] text-[#8C8279] uppercase font-semibold">Saved</p>
                      <p className="text-sm font-bold text-emerald-700 mt-0.5">
                        {currency}{totalSavings.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onOpenQuickAdd('money')}
                className="mt-4 bg-[#630D16] hover:bg-[#4D0A11] text-white py-2.5 px-4 rounded-xl shadow-xs text-center cursor-pointer transition-colors text-xs font-semibold"
              >
                Log Transaction
              </button>
            </div>

            {/* 3. Recent Tasks Card */}
            <div className="bg-white border border-[#E5E1DA] rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-[#2D2424]">Recent Tasks</h3>
                  <button
                    onClick={() => onNavigate('tasks')}
                    className="text-xs text-[#630D16] font-semibold border-b border-[#630D16] pb-0.5 uppercase tracking-wider cursor-pointer"
                  >
                    All Tasks
                  </button>
                </div>

                {priorityTasks.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                    <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-600 opacity-60" />
                    <p>All tasks completed!</p>
                    <button
                      onClick={() => onOpenQuickAdd('task')}
                      className="mt-2 text-xs font-semibold text-[#630D16] hover:underline cursor-pointer"
                    >
                      + Add new task
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {priorityTasks.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                          t.completed ? 'bg-[#FAF9F6] opacity-50 line-through' : 'bg-[#FAF9F6] hover:bg-[#F2EDE7]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTaskComplete(t.id, t.completed)}
                          className={`w-5 h-5 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                            t.completed
                              ? 'bg-[#630D16] text-white text-[10px]'
                              : 'border-2 border-[#630D16] bg-white'
                          }`}
                        >
                          {t.completed && '✓'}
                        </button>
                        <span className="text-xs sm:text-sm font-medium text-[#2D2424] truncate flex-1">
                          {t.title}
                        </span>
                        {t.priority === 'high' && !t.completed && (
                          <span className="text-[10px] bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full uppercase">
                            Urgent
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => onOpenQuickAdd('task')}
                className="mt-4 w-full py-2 text-xs font-semibold rounded-xl bg-[#FAF9F6] text-[#630D16] border border-[#E5E1DA] hover:bg-[#F2EDE7] transition-colors cursor-pointer"
              >
                + Add New Assignment
              </button>
            </div>

            {/* 4. Journal Reflection Card */}
            <div className="bg-[#E5E1DA] rounded-3xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <h3 className="text-lg font-bold text-[#2D2424]">Journal</h3>
                  <button
                    onClick={() => onNavigate('journal')}
                    className="text-xs text-[#630D16] font-semibold border-b border-[#630D16] pb-0.5 uppercase tracking-wider cursor-pointer"
                  >
                    Entries
                  </button>
                </div>
                <p className="text-xs italic text-[#8C8279] mb-4">"Reflect, learn, and grow..."</p>

                {recentJournal ? (
                  <div className="bg-white p-4 rounded-2xl shadow-inner text-xs sm:text-sm font-serif italic text-[#4A4540] line-clamp-4 leading-relaxed border border-white/80">
                    "{recentJournal.content}"
                  </div>
                ) : (
                  <div className="bg-white p-4 rounded-2xl shadow-inner text-xs font-serif italic text-[#8C8279] leading-relaxed border border-white/80 text-center py-6">
                    Today was productive. Take a moment to write down your thoughts or reflections for the day.
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-[11px] text-[#8C8279] font-medium">
                  {recentJournal ? `Last entry: ${recentJournal.date}` : 'No entries yet'}
                </span>
                <button
                  onClick={() => onOpenQuickAdd('journal')}
                  className="w-10 h-10 bg-white text-[#630D16] hover:bg-[#FAF9F6] rounded-full shadow-md border border-[#E5E1DA] flex items-center justify-center text-lg transition-transform active:scale-95 cursor-pointer"
                  title="Write journal entry"
                  aria-label="Write journal entry"
                >
                  ✎
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
