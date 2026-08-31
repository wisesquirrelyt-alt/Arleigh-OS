import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Sparkles,
  Command,
  ArrowRight,
  CheckCircle2,
  Calendar,
  DollarSign,
  BookOpen,
  FileText,
  Target,
  FolderKanban,
  ExternalLink,
  CornerDownLeft,
  X,
  Undo2,
} from 'lucide-react';
import type { Task, CalendarEvent, Note, JournalEntry, Goal, Project, SaveArleighTransaction, SectorTab, UserProfile } from '../types';
import { parseAndExecuteOfflineCommand, type CommandParseResult } from '../utils/offlineParser';
import { undoEntityCreation } from '../db';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (sector: SectorTab) => void;
  tasks: Task[];
  events: CalendarEvent[];
  notes: Note[];
  journalEntries: JournalEntry[];
  goals: Goal[];
  projects: Project[];
  transactions: SaveArleighTransaction[];
  userProfile?: UserProfile;
  onRefreshData?: () => Promise<void>;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  tasks,
  events,
  notes,
  journalEntries,
  goals,
  projects,
  transactions,
  userProfile,
  onRefreshData,
}) => {
  const [query, setQuery] = useState('');
  const [lastActionResult, setLastActionResult] = useState<CommandParseResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [undoStatus, setUndoStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setLastActionResult(null);
      setUndoStatus(null);
    }
  }, [isOpen]);

  // Handle keyboard navigation & escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Determine if current query is an actionable command
  const isCommandLike = useMemo(() => {
    const l = query.trim().toLowerCase();
    return (
      l.startsWith('add ') ||
      l.startsWith('task') ||
      l.startsWith('schedule') ||
      l.startsWith('spend') ||
      l.startsWith('spent') ||
      l.startsWith('how much') ||
      l.startsWith('open ') ||
      l.startsWith('go to ') ||
      l.startsWith('find ')
    );
  }, [query]);

  // Cross-sector search results
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return null;

    const matchedTasks = tasks.filter((t) => t.title.toLowerCase().includes(q) || t.subject?.toLowerCase().includes(q));
    const matchedEvents = events.filter((e) => e.title.toLowerCase().includes(q) || e.location?.toLowerCase().includes(q));
    const matchedNotes = notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
    const matchedJournal = journalEntries.filter((j) => j.title.toLowerCase().includes(q) || j.content.toLowerCase().includes(q));
    const matchedGoals = goals.filter((g) => g.title.toLowerCase().includes(q) || g.description?.toLowerCase().includes(q));
    const matchedProjects = projects.filter((p) => p.title.toLowerCase().includes(q) || p.subject?.toLowerCase().includes(q));
    const matchedTransactions = transactions.filter((t) => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));

    const totalCount =
      matchedTasks.length +
      matchedEvents.length +
      matchedNotes.length +
      matchedJournal.length +
      matchedGoals.length +
      matchedProjects.length +
      matchedTransactions.length;

    return {
      matchedTasks,
      matchedEvents,
      matchedNotes,
      matchedJournal,
      matchedGoals,
      matchedProjects,
      matchedTransactions,
      totalCount,
    };
  }, [query, tasks, events, notes, journalEntries, goals, projects, transactions]);

  const handleExecuteCommand = async () => {
    if (!query.trim()) return;
    setIsExecuting(true);
    try {
      const result = await parseAndExecuteOfflineCommand(query, userProfile);
      setLastActionResult(result);
      if (result.type === 'navigate' && result.targetSector) {
        onNavigate(result.targetSector);
        onClose();
        return;
      }
      if (result.actionExecuted) {
        if (onRefreshData) await onRefreshData();
      }
      if (result.type === 'search' && result.searchQuery) {
        setQuery(result.searchQuery);
      }
    } catch (err) {
      console.error('Error executing command:', err);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleUndo = async () => {
    if (!lastActionResult || !lastActionResult.createdEntityId || !lastActionResult.type) return;
    const type = lastActionResult.type;
    const success = await undoEntityCreation(type, lastActionResult.createdEntityId);
    if (success) {
      setUndoStatus('Action undone successfully.');
      setLastActionResult(null);
      if (onRefreshData) await onRefreshData();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#E5E1DA] bg-white flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center shrink-0">
            <Command className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleExecuteCommand();
              }
            }}
            placeholder="Type a command or search (e.g. 'Add task Buy books', 'Schedule study tomorrow', 'Open notes')..."
            className="w-full bg-transparent text-sm sm:text-base text-[#2D2424] placeholder-[#8C8279] focus:outline-none"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-[#8C8279] hover:text-[#2D2424] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-2 py-1 bg-[#FAF9F6] border border-[#E5E1DA] rounded-lg text-[#8C8279] hover:text-[#2D2424] cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Action result banner if executed */}
        {lastActionResult && (
          <div className="p-3.5 bg-[#FAF9F6] border-b border-[#E5E1DA] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#2D2424]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{lastActionResult.summary}</span>
            </div>
            <div className="flex items-center gap-2">
              {lastActionResult.actionExecuted && lastActionResult.createdEntityId && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E5E1DA] text-[#630D16] hover:bg-[#630D16]/5 font-semibold text-[11px] cursor-pointer shadow-2xs"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>Undo</span>
                </button>
              )}
              {lastActionResult.targetSector && (
                <button
                  type="button"
                  onClick={() => {
                    if (lastActionResult.targetSector) onNavigate(lastActionResult.targetSector);
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#630D16] text-white font-semibold text-[11px] cursor-pointer shadow-2xs"
                >
                  View Sector
                </button>
              )}
            </div>
          </div>
        )}

        {undoStatus && (
          <div className="p-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
            <span>{undoStatus}</span>
          </div>
        )}

        {/* Content Area */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* If user typed a command action, prompt execution */}
          {query.trim() && isCommandLike && (
            <div className="bg-white p-3.5 rounded-2xl border border-[#630D16]/20 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-[#630D16] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="truncate">
                  <div className="text-[11px] font-bold text-[#630D16] uppercase tracking-wider">Execute Command</div>
                  <div className="text-xs font-semibold text-[#2D2424] truncate">"{query}"</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleExecuteCommand}
                disabled={isExecuting}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#630D16] text-white font-bold text-xs hover:bg-[#4D0A11] active:scale-95 transition-all shrink-0 cursor-pointer shadow-xs"
              >
                <span>Run</span>
                <CornerDownLeft className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Cross Sector Search Results */}
          {searchResults && searchResults.totalCount > 0 && (
            <div className="space-y-3">
              <div className="text-[11px] font-bold text-[#8C8279] uppercase tracking-wider">
                Matching OS Records ({searchResults.totalCount})
              </div>

              {searchResults.matchedTasks.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#630D16] uppercase flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Tasks</span>
                  </div>
                  {searchResults.matchedTasks.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        onNavigate('tasks');
                        onClose();
                      }}
                      className="p-2.5 bg-white rounded-xl border border-[#E5E1DA] hover:border-[#630D16]/40 flex items-center justify-between cursor-pointer group transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2D2424]">{t.title}</div>
                        <div className="text-[10px] text-[#8C8279]">{t.subject || 'General'} • Due {t.dueDate || 'Anytime'}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8C8279] group-hover:text-[#630D16]" />
                    </div>
                  ))}
                </div>
              )}

              {searchResults.matchedEvents.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#630D16] uppercase flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>Calendar Events</span>
                  </div>
                  {searchResults.matchedEvents.slice(0, 3).map((e) => (
                    <div
                      key={e.id}
                      onClick={() => {
                        onNavigate('calendar');
                        onClose();
                      }}
                      className="p-2.5 bg-white rounded-xl border border-[#E5E1DA] hover:border-[#630D16]/40 flex items-center justify-between cursor-pointer group transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2D2424]">{e.title}</div>
                        <div className="text-[10px] text-[#8C8279]">{e.startDate} {e.startTime ? `at ${e.startTime}` : ''} • {e.category}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8C8279] group-hover:text-[#630D16]" />
                    </div>
                  ))}
                </div>
              )}

              {searchResults.matchedNotes.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#630D16] uppercase flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>Notes</span>
                  </div>
                  {searchResults.matchedNotes.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        onNavigate('notes');
                        onClose();
                      }}
                      className="p-2.5 bg-white rounded-xl border border-[#E5E1DA] hover:border-[#630D16]/40 flex items-center justify-between cursor-pointer group transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2D2424]">{n.title}</div>
                        <div className="text-[10px] text-[#8C8279] line-clamp-1">{n.content}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8C8279] group-hover:text-[#630D16]" />
                    </div>
                  ))}
                </div>
              )}

              {searchResults.matchedJournal.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#630D16] uppercase flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    <span>Journal</span>
                  </div>
                  {searchResults.matchedJournal.slice(0, 3).map((j) => (
                    <div
                      key={j.id}
                      onClick={() => {
                        onNavigate('journal');
                        onClose();
                      }}
                      className="p-2.5 bg-white rounded-xl border border-[#E5E1DA] hover:border-[#630D16]/40 flex items-center justify-between cursor-pointer group transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2D2424]">{j.title}</div>
                        <div className="text-[10px] text-[#8C8279]">{j.date} • {j.mood}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8C8279] group-hover:text-[#630D16]" />
                    </div>
                  ))}
                </div>
              )}

              {searchResults.matchedTransactions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold text-[#630D16] uppercase flex items-center gap-1">
                    <DollarSign className="w-3 h-3" />
                    <span>Save Arleigh</span>
                  </div>
                  {searchResults.matchedTransactions.slice(0, 3).map((tx) => (
                    <div
                      key={tx.id}
                      onClick={() => {
                        onNavigate('save-arleigh');
                        onClose();
                      }}
                      className="p-2.5 bg-white rounded-xl border border-[#E5E1DA] hover:border-[#630D16]/40 flex items-center justify-between cursor-pointer group transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-[#2D2424]">{tx.description}</div>
                        <div className="text-[10px] text-[#8C8279]">{userProfile?.preferredCurrency || '₱'}{tx.amount} • {tx.category} • {tx.date}</div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8C8279] group-hover:text-[#630D16]" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick Command Suggestions when empty */}
          {!query.trim() && (
            <div className="space-y-3">
              <div className="text-[11px] font-bold text-[#8C8279] uppercase tracking-wider">
                Quick Navigation & Common Student Actions
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { text: 'Add task Review Calculus Chapter 4', icon: CheckCircle2, desc: 'Quickly log academic task' },
                  { text: 'Schedule Study Group tomorrow 3pm', icon: Calendar, desc: 'Set calendar session' },
                  { text: 'Spent 150 snacks', icon: DollarSign, desc: 'Record daily expense' },
                  { text: 'How much did I spend this week?', icon: DollarSign, desc: 'Calculate weekly spending' },
                  { text: 'Open notes', icon: FileText, desc: 'Jump to lecture notes' },
                  { text: 'Open journal', icon: BookOpen, desc: 'Write daily reflection' },
                ].map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuery(s.text);
                    }}
                    className="p-3 rounded-2xl bg-white border border-[#E5E1DA] hover:border-[#630D16]/40 text-left transition-all group flex items-start gap-2.5 cursor-pointer shadow-2xs"
                  >
                    <s.icon className="w-4 h-4 text-[#630D16] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#2D2424] group-hover:text-[#630D16] truncate text-xs">
                        {s.text}
                      </div>
                      <div className="text-[10px] text-[#8C8279]">{s.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-white border-t border-[#E5E1DA] text-[11px] text-[#8C8279] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span>Press <kbd className="px-1.5 py-0.5 bg-[#FAF9F6] border border-[#E5E1DA] rounded text-[10px] text-[#2D2424] font-mono">↵ Enter</kbd> to run</span>
            <span>Press <kbd className="px-1.5 py-0.5 bg-[#FAF9F6] border border-[#E5E1DA] rounded text-[10px] text-[#2D2424] font-mono">ESC</kbd> to close</span>
          </div>
          <div className="font-medium text-[#630D16]">Arleigh OS Command Engine</div>
        </div>
      </div>
    </div>
  );
};
