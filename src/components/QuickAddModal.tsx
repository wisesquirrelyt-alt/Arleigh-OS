import React, { useState } from 'react';
import {
  X,
  CheckSquare,
  Calendar,
  BookOpen,
  PiggyBank,
  FileText,
  Target,
  Sparkles,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { Task, CalendarEvent, JournalEntry, SaveArleighTransaction, Note, Goal } from '../types';
import { PhotoUploader } from './PhotoUploader';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: string;
  currencySymbol?: string;
  onSuccess?: () => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  defaultType = 'task',
  currencySymbol = '₱',
  onSuccess,
}) => {
  const [activeType, setActiveType] = useState<string>(defaultType);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [taskDueDate, setTaskDueDate] = useState('');

  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [eventStartTime, setEventStartTime] = useState('09:00');
  const [eventCategory, setEventCategory] = useState<'school' | 'study' | 'exam' | 'personal' | 'extracurricular' | 'deadline'>('school');

  const [journalTitle, setJournalTitle] = useState('');
  const [journalContent, setJournalContent] = useState('');
  const [journalMood, setJournalMood] = useState<'great' | 'good' | 'neutral' | 'stressed' | 'tired' | 'inspired'>('good');
  const [journalCategory, setJournalCategory] = useState('Daily Reflection');
  const [journalPhotos, setJournalPhotos] = useState<string[]>([]);

  const [txType, setTxType] = useState<'spending' | 'allowance' | 'income' | 'savings_deposit'>('spending');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('Food & Snacks');
  const [txDescription, setTxDescription] = useState('');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteSubject, setNoteSubject] = useState('');
  const [notePhotos, setNotePhotos] = useState<string[]>([]);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<'academic' | 'personal' | 'skills' | 'financial' | 'health'>('academic');
  const [goalTargetDate, setGoalTargetDate] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const now = new Date().toISOString();

    try {
      if (activeType === 'task') {
        if (!taskTitle.trim()) return;
        const newTask: Task = {
          id: generateUUID(),
          title: taskTitle.trim(),
          subject: taskSubject.trim() || 'General',
          priority: taskPriority,
          status: 'todo',
          dueDate: taskDueDate || undefined,
          completed: false,
          tags: taskSubject ? [taskSubject.trim()] : [],
          checklist: [],
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.tasks.put(newTask);
      } else if (activeType === 'calendar') {
        if (!eventTitle.trim()) return;
        const newEvent: CalendarEvent = {
          id: generateUUID(),
          title: eventTitle.trim(),
          startDate: eventDate,
          startTime: eventStartTime,
          isAllDay: false,
          category: eventCategory,
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.calendarEvents.put(newEvent);
      } else if (activeType === 'journal') {
        if (!journalTitle.trim() && !journalContent.trim()) return;
        const newEntry: JournalEntry = {
          id: generateUUID(),
          title: journalTitle.trim() || 'Untitled Reflection',
          content: journalContent.trim(),
          date: new Date().toISOString().split('T')[0],
          time: new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()),
          mood: journalMood,
          category: journalCategory,
          tags: [],
          isPinned: false,
          photoIds: journalPhotos,
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.journalEntries.put(newEntry);
      } else if (activeType === 'money') {
        const amt = parseFloat(txAmount);
        if (isNaN(amt) || amt <= 0) return;
        const newTx: SaveArleighTransaction = {
          id: generateUUID(),
          type: txType,
          amount: amt,
          category: txCategory,
          description: txDescription.trim() || (txType === 'spending' ? 'Expense' : 'Income / Allowance'),
          date: new Date().toISOString().split('T')[0],
          paymentMethod: 'Cash',
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.transactions.put(newTx);
      } else if (activeType === 'note') {
        if (!noteTitle.trim() && !noteContent.trim()) return;
        const newNote: Note = {
          id: generateUUID(),
          title: noteTitle.trim() || 'Untitled Note',
          content: noteContent.trim(),
          category: 'General',
          subject: noteSubject.trim() || 'General',
          isPinned: false,
          tags: noteSubject ? [noteSubject.trim()] : [],
          photoIds: notePhotos,
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.notes.put(newNote);
      } else if (activeType === 'goal') {
        if (!goalTitle.trim()) return;
        const newGoal: Goal = {
          id: generateUUID(),
          title: goalTitle.trim(),
          category: goalCategory,
          targetDate: goalTargetDate || undefined,
          progress: 0,
          status: 'active',
          milestones: [],
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        };
        await db.goals.put(newGoal);
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Error in Quick Add:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const types = [
    { id: 'task', label: 'Task', icon: CheckSquare },
    { id: 'calendar', label: 'Event', icon: Calendar },
    { id: 'money', label: 'Money', icon: PiggyBank },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'note', label: 'Note', icon: FileText },
    { id: 'goal', label: 'Goal', icon: Target },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#630D16] text-[#FAF9F6] flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2D2424]">Quick Capture</h3>
              <p className="text-xs text-[#8C8279]">Instantly record into Arleigh OS</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Type Selector Tabs */}
        <div className="flex items-center gap-1.5 p-2 bg-[#FAF9F6] border-b border-[#E5E1DA] overflow-x-auto scrollbar-none">
          {types.map((t) => {
            const Icon = t.icon;
            const isSel = activeType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                id={`quick-tab-${t.id}`}
                onClick={() => setActiveType(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSel
                    ? 'bg-[#630D16] text-white shadow-xs'
                    : 'text-[#8C8279] hover:bg-[#630D16]/8 hover:text-[#2D2424]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Form Content */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {activeType === 'task' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Read Physics Chapter 4..."
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/30"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Subject / Course</label>
                  <input
                    type="text"
                    placeholder="e.g. Physics, Math"
                    value={taskSubject}
                    onChange={(e) => setTaskSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="high">High Priority 🔴</option>
                    <option value="medium">Medium 🟡</option>
                    <option value="low">Low 🟢</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Due Date</label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>
            </>
          )}

          {activeType === 'calendar' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Math Exam, Study Group..."
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/30"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={eventStartTime}
                    onChange={(e) => setEventStartTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                <select
                  value={eventCategory}
                  onChange={(e) => setEventCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                >
                  <option value="school">School / Classes</option>
                  <option value="study">Study Session</option>
                  <option value="exam">Exam / Quiz</option>
                  <option value="deadline">Project Deadline</option>
                  <option value="extracurricular">Extracurricular</option>
                  <option value="personal">Personal</option>
                </select>
              </div>
            </>
          )}

          {activeType === 'money' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Type</label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="spending">Expense / Spending 💸</option>
                    <option value="allowance">Allowance 💰</option>
                    <option value="income">Side Income 💵</option>
                    <option value="savings_deposit">Deposit to Savings 🏦</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Amount ({currencySymbol}) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 200"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm font-semibold text-[#2D2424]"
                    autoFocus
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                >
                  <option value="Food & Snacks">Food & Snacks</option>
                  <option value="School Supplies">School Supplies</option>
                  <option value="Transportation">Transportation / Commute</option>
                  <option value="Study & Books">Study & Books</option>
                  <option value="Tech & Tools">Tech & Tools</option>
                  <option value="Entertainment & Leisure">Entertainment & Leisure</option>
                  <option value="Savings">Savings Goal</option>
                  <option value="Allowance">Allowance</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Description / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Lunch at cafeteria, Binder notebook"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>
            </>
          )}

          {activeType === 'journal' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Entry Title</label>
                <input
                  type="text"
                  placeholder="e.g. Breakthrough in Calculus, Productive Thursday..."
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Mood</label>
                  <select
                    value={journalMood}
                    onChange={(e) => setJournalMood(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="great">Great 🌟</option>
                    <option value="good">Good 😊</option>
                    <option value="neutral">Neutral 😐</option>
                    <option value="stressed">Stressed 😓</option>
                    <option value="tired">Tired 😴</option>
                    <option value="inspired">Inspired 💡</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={journalCategory}
                    onChange={(e) => setJournalCategory(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="Daily Reflection">Daily Reflection</option>
                    <option value="School & Studies">School & Studies</option>
                    <option value="Wins & Progress">Wins & Progress</option>
                    <option value="Deep Thoughts">Deep Thoughts</option>
                    <option value="Challenges">Challenges</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Reflection Content</label>
                <textarea
                  rows={3}
                  placeholder="How was today? What did you learn, overcome, or plan?"
                  value={journalContent}
                  onChange={(e) => setJournalContent(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Attach Photos</label>
                <PhotoUploader
                  photoIds={journalPhotos}
                  onChange={setJournalPhotos}
                  entityType="journal"
                  compact
                  maxPhotos={4}
                />
              </div>
            </>
          )}

          {activeType === 'note' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Note Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Chemistry Reactions Summary"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Chemistry"
                  value={noteSubject}
                  onChange={(e) => setNoteSubject(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Note Content</label>
                <textarea
                  rows={4}
                  placeholder="Write your study notes, formulas, ideas..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Attach Board / Diagram Photos</label>
                <PhotoUploader
                  photoIds={notePhotos}
                  onChange={setNotePhotos}
                  entityType="note"
                  compact
                  maxPhotos={4}
                />
              </div>
            </>
          )}

          {activeType === 'goal' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Goal Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maintain 95+ in Calculus, Save ₱5,000"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={goalCategory}
                    onChange={(e) => setGoalCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="academic">Academic 📚</option>
                    <option value="financial">Financial 💰</option>
                    <option value="skills">Skills & Coding 💻</option>
                    <option value="personal">Personal 🎯</option>
                    <option value="health">Health & Habits 🏃</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target Date</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
              </div>
            </>
          )}

          {/* Form Actions */}
          <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#630D16]/8 transition-colors cursor-pointer hover:text-[#2D2424]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
            >
              {isSubmitting ? 'Saving to OS...' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
