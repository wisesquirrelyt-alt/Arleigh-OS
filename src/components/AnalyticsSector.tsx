import React from 'react';
import {
  TrendingUp,
  CheckSquare,
  Calendar,
  BookOpen,
  PiggyBank,
  Target,
  Sparkles,
  Award,
  Flame,
  Brain,
} from 'lucide-react';
import type {
  Task,
  CalendarEvent,
  JournalEntry,
  SaveArleighTransaction,
  Goal,
  UserProfile,
} from '../types';

interface AnalyticsSectorProps {
  tasks: Task[];
  events: CalendarEvent[];
  journalEntries: JournalEntry[];
  transactions: SaveArleighTransaction[];
  goals: Goal[];
  userProfile?: UserProfile;
}

export const AnalyticsSector: React.FC<AnalyticsSectorProps> = ({
  tasks,
  events,
  journalEntries,
  transactions,
  goals,
  userProfile,
}) => {
  const currency = userProfile?.preferredCurrency || '₱';

  // Task Stats
  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // High Priority Tasks
  const highPriorityTotal = tasks.filter((t) => t.priority === 'high').length;
  const highPriorityDone = tasks.filter((t) => t.priority === 'high' && t.completed).length;

  // Finance Stats
  const totalIncome = transactions
    .filter((t) => t.type === 'allowance' || t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSpent = transactions
    .filter((t) => t.type === 'spending')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSaved = transactions
    .filter((t) => t.type === 'savings_deposit')
    .reduce((sum, t) => sum + t.amount, 0) -
    transactions
      .filter((t) => t.type === 'savings_withdrawal')
      .reduce((sum, t) => sum + t.amount, 0);

  const savingsRate = totalIncome > 0 ? Math.round((totalSaved / totalIncome) * 100) : 0;

  // Journal Mood Distribution
  const moodCounts = journalEntries.reduce((acc, e) => {
    acc[e.mood] = (acc[e.mood] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Goal Progress
  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed' || (g.progress || 0) >= 100);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Student Productivity Analytics</h2>
            <p className="text-xs text-[#8C8279]">Performance metrics, habit momentum, and financial velocity</p>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Task Completion</span>
            <CheckSquare className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-[#2D2424]">{taskCompletionRate}%</p>
          <span className="text-[10px] text-[#8C8279]">{completedTasks} of {totalTasks} finished</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Savings Rate</span>
            <PiggyBank className="w-4 h-4 text-[#630D16]" />
          </div>
          <p className="text-2xl font-bold text-[#630D16]">{savingsRate}%</p>
          <span className="text-[10px] text-[#8C8279]">of allowance saved</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Reflections</span>
            <BookOpen className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-700">{journalEntries.length}</p>
          <span className="text-[10px] text-[#8C8279]">journal entries written</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E1DA] shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#8C8279] mb-1">
            <span>Goals Achieved</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-purple-700">{completedGoals.length}</p>
          <span className="text-[10px] text-[#8C8279]">{activeGoals.length} in progress</span>
        </div>
      </div>

      {/* 2-Column Analytics Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Task & Study Velocity */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-[#630D16]">
            <CheckSquare className="w-5 h-5" />
            <h3 className="font-bold text-base text-[#2D2424]">Academic Task Momentum</h3>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[#2D2424]">
                <span>Overall Completion</span>
                <span>{completedTasks} / {totalTasks} ({taskCompletionRate}%)</span>
              </div>
              <div className="w-full bg-[#FAF9F6] h-2.5 rounded-full overflow-hidden border border-[#E5E1DA]">
                <div className="bg-[#630D16] h-full rounded-full" style={{ width: `${taskCompletionRate}%` }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[#2D2424]">
                <span>High Priority Completion</span>
                <span>{highPriorityDone} / {highPriorityTotal}</span>
              </div>
              <div className="w-full bg-[#FAF9F6] h-2.5 rounded-full overflow-hidden border border-[#E5E1DA]">
                <div
                  className="bg-red-600 h-full rounded-full"
                  style={{ width: `${highPriorityTotal > 0 ? Math.round((highPriorityDone / highPriorityTotal) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mood & Well-being Distribution */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-[#630D16]">
            <BookOpen className="w-5 h-5" />
            <h3 className="font-bold text-base text-[#2D2424]">Mood & Well-being Distribution</h3>
          </div>

          <div className="space-y-2">
            {Object.entries(moodCounts).length === 0 ? (
              <p className="text-xs text-[#8C8279]">No journal mood entries yet.</p>
            ) : (
              Object.entries(moodCounts).map(([m, count]) => {
                const numericCount = Number(count) || 0;
                const percent = journalEntries.length > 0 ? Math.round((numericCount / journalEntries.length) * 100) : 0;
                return (
                  <div key={m} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#2D2424]">
                      <span className="capitalize">{m} Mood</span>
                      <span>{numericCount} entries ({percent}%)</span>
                    </div>
                    <div className="w-full bg-[#FAF9F6] h-2 rounded-full overflow-hidden border border-[#E5E1DA]">
                      <div className="bg-[#630D16] h-full rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
