import React, { useState } from 'react';
import {
  CheckSquare,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Clock,
  Tag,
  CheckCircle2,
  Circle,
  Sparkles,
  Search,
  Filter,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { db, generateUUID } from '../db';
import type { Task, Priority, TaskChecklistItem } from '../types';

interface TasksSectorProps {
  tasks: Task[];
  onRefresh?: () => void;
}

export const TasksSector: React.FC<TasksSectorProps> = ({ tasks, onRefresh }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick inline creation state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSubject, setQuickSubject] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');
  const [quickDueDate, setQuickDueDate] = useState('');

  // Detailed Modal Edit state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalChecklistText, setModalChecklistText] = useState('');

  // Get distinct subjects from tasks
  const distinctSubjects = Array.from(
    new Set(tasks.map((t) => t.subject).filter((s): s is string => !!s && s.trim().length > 0))
  );

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter === 'pending' && t.completed) return false;
    if (statusFilter === 'completed' && !t.completed) return false;
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (subjectFilter !== 'all' && t.subject !== subjectFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchSub = t.subject?.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      if (!matchTitle && !matchSub && !matchDesc) return false;
    }
    return true;
  });

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    const now = new Date().toISOString();
    const newTask: Task = {
      id: generateUUID(),
      title: quickTitle.trim(),
      subject: quickSubject.trim() || 'General',
      priority: quickPriority,
      status: 'todo',
      dueDate: quickDueDate || undefined,
      completed: false,
      tags: quickSubject ? [quickSubject.trim()] : [],
      checklist: [],
      createdAt: now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.tasks.put(newTask);
    setQuickTitle('');
    onRefresh?.();
  };

  const handleToggleComplete = async (task: Task) => {
    const newCompleted = !task.completed;
    const now = new Date().toISOString();

    if (newCompleted) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#731924', '#C5A059', '#FAF7F5'],
      });
    }

    const updated: Task = {
      ...task,
      completed: newCompleted,
      status: newCompleted ? 'completed' : 'todo',
      completedAt: newCompleted ? now : null,
      updatedAt: now,
    };

    await db.tasks.put(updated);
    onRefresh?.();
  };

  const handleDeleteTask = async (id: string) => {
    if (confirm('Delete this task?')) {
      await db.tasks.delete(id);
      if (editingTask?.id === id) setEditingTask(null);
      onRefresh?.();
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const now = new Date().toISOString();
    const updated: Task = {
      ...editingTask,
      updatedAt: now,
    };
    await db.tasks.put(updated);
    setEditingTask(null);
    onRefresh?.();
  };

  const handleAddChecklistItem = () => {
    if (!modalChecklistText.trim() || !editingTask) return;
    const newItem: TaskChecklistItem = {
      id: generateUUID(),
      text: modalChecklistText.trim(),
      completed: false,
    };
    setEditingTask({
      ...editingTask,
      checklist: [...(editingTask.checklist || []), newItem],
    });
    setModalChecklistText('');
  };

  const handleToggleChecklistItem = (itemId: string) => {
    if (!editingTask) return;
    const updatedList = (editingTask.checklist || []).map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setEditingTask({
      ...editingTask,
      checklist: updatedList,
    });
  };

  const handleDeleteChecklistItem = (itemId: string) => {
    if (!editingTask) return;
    setEditingTask({
      ...editingTask,
      checklist: (editingTask.checklist || []).filter((item) => item.id !== itemId),
    });
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Header & Quick Add Box */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-[#2D2424]">Student Tasks & Assignments</h2>
              <p className="text-xs text-[#8C8279]">
                {tasks.filter((t) => !t.completed).length} pending • {tasks.filter((t) => t.completed).length} completed
              </p>
            </div>
          </div>
        </div>

        {/* Quick Add Bar */}
        <form onSubmit={handleQuickAdd} className="p-2.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              placeholder="Quick Add: Type task title and hit enter (e.g. Finish Calculus p. 124)..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-xs sm:text-sm text-[#2D2424] placeholder-[#8C8279] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Task</span>
            </button>
          </div>

          {/* Quick Add Metadata Inputs */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              placeholder="Subject (e.g. Math, History)"
              value={quickSubject}
              onChange={(e) => setQuickSubject(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-[#E5E1DA] bg-white text-xs w-36 text-[#2D2424]"
            />
            <select
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as Priority)}
              className="px-2.5 py-1 rounded-lg border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
            >
              <option value="high">High Priority 🔴</option>
              <option value="medium">Medium Priority 🟡</option>
              <option value="low">Low Priority 🟢</option>
            </select>
            <input
              type="date"
              value={quickDueDate}
              onChange={(e) => setQuickDueDate(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
            />
          </div>
        </form>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center rounded-2xl bg-white border border-[#E5E1DA] p-1 text-xs font-semibold shadow-2xs">
          {(['all', 'pending', 'completed'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1.5 rounded-xl capitalize transition-all cursor-pointer ${
                statusFilter === s ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Priority & Subject Filters + Search */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-[#E5E1DA] bg-white text-[#2D2424]"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {distinctSubjects.length > 0 && (
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E5E1DA] bg-white text-[#2D2424]"
            >
              <option value="all">All Subjects</option>
              {distinctSubjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C8279] absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-[#E5E1DA] bg-white text-[#2D2424] text-xs"
            />
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-40 text-emerald-700" />
            <p>No tasks match the active filters.</p>
          </div>
        ) : (
          filteredTasks.map((t) => {
            const hasChecklist = t.checklist && t.checklist.length > 0;
            const completedCount = hasChecklist ? t.checklist.filter((i) => i.completed).length : 0;

            return (
              <div
                key={t.id}
                className={`p-4 rounded-2xl bg-white border border-[#E5E1DA] hover:border-[#630D16]/30 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  t.completed ? 'opacity-70 bg-[#FAF9F6]' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(t)}
                    className="mt-0.5 text-[#630D16] hover:scale-110 transition-transform cursor-pointer"
                  >
                    {t.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#630D16]/60 hover:text-[#630D16]" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`font-semibold text-sm ${
                          t.completed ? 'line-through text-stone-400' : 'text-[#2D2424]'
                        }`}
                      >
                        {t.title}
                      </h4>

                      {t.priority === 'high' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200">
                          High
                        </span>
                      )}
                    </div>

                    {t.description && (
                      <p className="text-xs text-[#8C8279] line-clamp-1">{t.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#8C8279]">
                      {t.subject && (
                        <span className="px-2 py-0.5 rounded-md bg-[#630D16]/8 text-[#630D16] font-medium text-[11px]">
                          {t.subject}
                        </span>
                      )}

                      {t.dueDate && (
                        <span className="flex items-center gap-1 text-[11px] font-medium">
                          <Calendar className="w-3 h-3 text-[#630D16]" />
                          Due {t.dueDate} {t.dueTime ? `at ${t.dueTime}` : ''}
                        </span>
                      )}

                      {hasChecklist && (
                        <span className="text-[11px] text-[#8C8279] font-medium">
                          Checklist: {completedCount}/{t.checklist.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right action buttons */}
                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  <button
                    onClick={() => setEditingTask(t)}
                    className="p-1.5 rounded-lg text-[#8C8279] hover:text-[#630D16] hover:bg-[#630D16]/8 transition-colors cursor-pointer"
                    title="Edit Task & Checklist"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteTask(t.id)}
                    className="p-1.5 rounded-lg text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    title="Delete Task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DETAILED TASK EDIT MODAL */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">Edit Task Details</h3>
              <button
                onClick={() => setEditingTask(null)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Subject</label>
                  <input
                    type="text"
                    value={editingTask.subject || ''}
                    onChange={(e) => setEditingTask({ ...editingTask, subject: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Priority</label>
                  <select
                    value={editingTask.priority}
                    onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value as Priority })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Due Date</label>
                <input
                  type="date"
                  value={editingTask.dueDate || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={editingTask.description || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>

              {/* Subtask Checklist Section */}
              <div className="space-y-2 pt-2 border-t border-[#E5E1DA]">
                <label className="block text-xs font-bold text-[#2D2424]">Subtask Checklist</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add step or subtask..."
                    value={modalChecklistText}
                    onChange={(e) => setModalChecklistText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem();
                      }
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E5E1DA] bg-white text-xs text-[#2D2424]"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="px-3 py-1.5 rounded-lg bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] transition-colors"
                  >
                    + Add Step
                  </button>
                </div>

                <div className="space-y-1.5 mt-2">
                  {(editingTask.checklist || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E5E1DA] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => handleToggleChecklistItem(item.id)}
                          className="w-3.5 h-3.5 rounded text-[#630D16]"
                        />
                        <span className={item.completed ? 'line-through text-gray-400' : 'text-[#2D2424]'}>
                          {item.text}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteChecklistItem(item.id)}
                        className="text-[#8C8279] hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
