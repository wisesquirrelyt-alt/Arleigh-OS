import React, { useState } from 'react';
import {
  Target,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  CheckCircle2,
  Circle,
  TrendingUp,
  Sparkles,
  Award,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { Goal, GoalCategory } from '../types';

interface GoalsSectorProps {
  goals: Goal[];
  onRefresh?: () => void;
}

export const GoalsSector: React.FC<GoalsSectorProps> = ({ goals, onRefresh }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('academic');
  const [targetDate, setTargetDate] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [unit, setUnit] = useState('');

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');

  const categories: { id: string; label: string; icon: string }[] = [
    { id: 'all', label: 'All Goals', icon: '🎯' },
    { id: 'academic', label: 'Academic & GPA', icon: '📚' },
    { id: 'financial', label: 'Financial / Savings', icon: '💰' },
    { id: 'skills', label: 'Skills & Coding', icon: '💻' },
    { id: 'personal', label: 'Personal Growth', icon: '🌱' },
    { id: 'health', label: 'Health & Habits', icon: '🏃' },
  ];

  const filteredGoals = goals.filter((g) => {
    if (activeCategoryFilter !== 'all' && g.category !== activeCategoryFilter) return false;
    return true;
  });

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory('academic');
    setTargetDate('');
    setTargetValue('');
    setCurrentValue('');
    setUnit('');
    setIsModalOpen(true);
  };

  const openEditModal = (g: Goal) => {
    setEditingGoal(g);
    setTitle(g.title);
    setDescription(g.description || '');
    setCategory(g.category);
    setTargetDate(g.targetDate || '');
    setTargetValue(g.targetValue ? String(g.targetValue) : '');
    setCurrentValue(g.currentValue ? String(g.currentValue) : '');
    setUnit(g.unit || '');
    setIsModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const now = new Date().toISOString();
    const tVal = parseFloat(targetValue) || 100;
    const cVal = parseFloat(currentValue) || 0;
    const progress = Math.min(100, Math.round((cVal / tVal) * 100));

    const goalData: Goal = {
      id: editingGoal ? editingGoal.id : generateUUID(),
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      targetDate: targetDate || undefined,
      targetValue: parseFloat(targetValue) || undefined,
      currentValue: parseFloat(currentValue) || undefined,
      unit: unit.trim() || undefined,
      progress,
      status: progress >= 100 ? 'completed' : 'active',
      milestones: editingGoal ? editingGoal.milestones : [],
      createdAt: editingGoal ? editingGoal.createdAt : now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.goals.put(goalData);
    setIsModalOpen(false);
    onRefresh?.();
  };

  const handleDeleteGoal = async (id: string) => {
    if (confirm('Delete this goal?')) {
      await db.goals.delete(id);
      setIsModalOpen(false);
      onRefresh?.();
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Sector Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Student Goals & Objectives</h2>
            <p className="text-xs text-[#8C8279]">
              {goals.length} total goals • Track GPA milestones, habits, and long-term targets
            </p>
          </div>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCategoryFilter(c.id)}
            className={`px-3 py-1.5 rounded-xl border whitespace-nowrap font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              activeCategoryFilter === c.id
                ? 'bg-[#630D16] text-white border-[#630D16] shadow-xs'
                : 'bg-white text-[#8C8279] border-[#E5E1DA] hover:bg-[#FAF9F6] hover:text-[#2D2424]'
            }`}
          >
            <span>{c.icon}</span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGoals.length === 0 ? (
          <div className="col-span-full py-16 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
            <Target className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
            <p>No goals in this category yet.</p>
            <button
              onClick={openCreateModal}
              className="mt-2 text-xs font-bold text-[#630D16] underline cursor-pointer hover:text-[#4D0A11]"
            >
              + Create your first goal
            </button>
          </div>
        ) : (
          filteredGoals.map((g) => {
            const isCompleted = g.status === 'completed' || (g.progress || 0) >= 100;

            return (
              <div
                key={g.id}
                className="bg-white rounded-3xl p-5 border border-[#E5E1DA] hover:border-[#630D16]/30 shadow-xs flex flex-col justify-between space-y-4 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] uppercase font-bold text-[#630D16] px-2 py-0.5 rounded-md bg-[#630D16]/10">
                      {g.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(g)}
                        className="p-1 text-[#8C8279] hover:text-[#630D16] transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteGoal(g.id)}
                        className="p-1 text-[#8C8279] hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="font-bold text-base text-[#2D2424]">{g.title}</h4>
                  {g.description && (
                    <p className="text-xs text-[#8C8279] line-clamp-2 leading-relaxed">
                      {g.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E5E1DA]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#2D2424]">
                    <span>Progress: {g.progress || 0}%</span>
                    {g.targetValue && (
                      <span className="text-[#8C8279]">
                        {g.currentValue || 0} / {g.targetValue} {g.unit || ''}
                      </span>
                    )}
                  </div>

                  <div className="w-full bg-[#FAF9F6] h-2.5 rounded-full overflow-hidden border border-[#E5E1DA]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isCompleted ? 'bg-emerald-600' : 'bg-[#630D16]'
                      }`}
                      style={{ width: `${g.progress || 0}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#8C8279] pt-1">
                    {g.targetDate ? (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#630D16]" />
                        Target: {g.targetDate}
                      </span>
                    ) : <span />}

                    {isCompleted && (
                      <span className="text-emerald-700 font-bold flex items-center gap-1">
                        <Award className="w-3 h-3" /> Done!
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE / EDIT GOAL MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">
                {editingGoal ? 'Edit Goal' : 'Create New Goal'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Goal Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maintain 95+ GPA in Calculus, Run 5km daily..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GoalCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  >
                    <option value="academic">Academic & GPA 📚</option>
                    <option value="financial">Financial 💰</option>
                    <option value="skills">Skills & Coding 💻</option>
                    <option value="personal">Personal 🌱</option>
                    <option value="health">Health & Habits 🏃</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Current</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="0"
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="100"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Unit</label>
                  <input
                    type="text"
                    placeholder="pts, %, hrs"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Description / Strategy</label>
                <textarea
                  rows={3}
                  placeholder="How do you plan to achieve this goal?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                />
              </div>

              <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] shadow-xs transition-colors"
                >
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
