import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  Brain,
  Trash2,
  CheckCircle,
  Plus,
  RefreshCw,
  Clock,
  Calendar,
  PiggyBank,
  CheckSquare,
  BookOpen,
  FileText,
  Target,
  HelpCircle,
  Undo2,
  CheckCircle2,
  AlertCircle,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Radio,
  FileSpreadsheet,
  TrendingUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { db, generateUUID, undoEntityCreation } from '../db';
import { parseAndExecuteOfflineCommand } from '../utils/offlineParser';
import type {
  SquirrelMessage,
  SquirrelMemory,
  UserProfile,
  Task,
  CalendarEvent,
  SaveArleighTransaction,
  JournalEntry,
  Note,
  Goal,
  AppDocument,
  SquirrelToolExecution,
} from '../types';

interface SquirrelSectorProps {
  userProfile?: UserProfile;
  onRefreshData?: () => void;
}

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'unavailable';

export const SquirrelSector: React.FC<SquirrelSectorProps> = ({ userProfile, onRefreshData }) => {
  const [messages, setMessages] = useState<SquirrelMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'memory' | 'capabilities'>('chat');
  const [memories, setMemories] = useState<SquirrelMemory[]>([]);
  const [newMemoryKey, setNewMemoryKey] = useState('');
  const [newMemoryValue, setNewMemoryValue] = useState('');
  const [newMemoryCategory, setNewMemoryCategory] = useState<'preference' | 'academic_goal' | 'habit' | 'financial_rule' | 'general'>('general');
  const [undoNotice, setUndoNotice] = useState<string | null>(null);

  // Voice Interaction States
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(userProfile?.squirrelVoiceEnabled ?? true);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat history & memory from Dexie
  useEffect(() => {
    loadChatAndMemory();
    setupSpeechRecognition();
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const setupSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceState('unavailable');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setVoiceState('listening');
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        if (currentText) {
          setInputPrompt(currentText);
        }

        if (finalTranscript) {
          setVoiceState('processing');
          handleSendMessage(undefined, finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setVoiceState('idle');
      };

      recognition.onend = () => {
        if (voiceState === 'listening') {
          setVoiceState('idle');
        }
      };

      recognitionRef.current = recognition;
    } catch (e) {
      console.warn('Speech recognition setup failed:', e);
      setVoiceState('unavailable');
    }
  };

  const toggleVoiceListening = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice speech recognition is not supported in this browser. You can still type commands directly to Squirrel!');
      setVoiceState('unavailable');
      return;
    }

    if (voiceState === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch (e) {}
      setVoiceState('idle');
    } else {
      try {
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
        // Try requesting audio permission
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((track) => track.stop());
          } catch (micErr) {
            console.warn('Microphone permission request:', micErr);
          }
        }
        recognitionRef.current?.start();
        setVoiceState('listening');
      } catch (err) {
        console.warn('Failed to start recognition:', err);
        setVoiceState('idle');
      }
    }
  };

  const speakText = (text: string, messageId?: string) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    if (speakingMessageId === messageId) {
      setSpeakingMessageId(null);
      setVoiceState('idle');
      return;
    }

    // Clean markdown for speech
    const cleanText = text
      .replace(/[*_#`[\]]/g, '')
      .replace(/https?:\/\/\S+/g, 'link')
      .slice(0, 300);

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = userProfile?.squirrelSpeechRate || 1.05;
    utterance.pitch = userProfile?.squirrelSpeechPitch || 1.0;
    
    // Choose natural friendly voice if available
    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
    if (friendlyVoice) {
      utterance.voice = friendlyVoice;
    }

    utterance.onstart = () => {
      setVoiceState('speaking');
      if (messageId) setSpeakingMessageId(messageId);
    };

    utterance.onend = () => {
      setVoiceState('idle');
      setSpeakingMessageId(null);
    };

    utterance.onerror = () => {
      setVoiceState('idle');
      setSpeakingMessageId(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const loadChatAndMemory = async () => {
    try {
      const storedMsgs = await db.squirrelMessages.orderBy('timestamp').toArray();
      if (storedMsgs.length === 0) {
        // Welcome message if fresh
        const welcomeMsg: SquirrelMessage = {
          id: generateUUID(),
          role: 'assistant',
          content: `Yo ${userProfile?.studentName || 'Arleigh'}! Squirrel here, your AI buddy and OS operator. I can help you stay on top of classes, track assignments, schedule study time, manage files & spreadsheets, keep tabs on your money, or just answer any homework question. What are we tackling today, bro?`,
          timestamp: Date.now(),
        };
        await db.squirrelMessages.put(welcomeMsg);
        setMessages([welcomeMsg]);
      } else {
        setMessages(storedMsgs);
      }

      const storedMems = await db.squirrelMemory.toArray();
      setMemories(storedMems);
    } catch (err) {
      console.error('Failed to load chat/memory:', err);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Execute tools returned by server or local fallback
  const executeToolCall = async (tool: { name: string; args: any }): Promise<SquirrelToolExecution> => {
    const now = new Date().toISOString();
    const args = tool.args || {};

    try {
      switch (tool.name) {
        case 'createTask': {
          const newTask: Task = {
            id: generateUUID(),
            title: args.title || 'Untitled Task',
            subject: args.subject || 'General',
            priority: args.priority || 'medium',
            status: 'todo',
            dueDate: args.dueDate,
            dueTime: args.dueTime,
            recurrence: args.recurrence || 'none',
            projectId: args.projectId,
            goalId: args.goalId,
            description: args.description,
            completed: false,
            tags: args.tags || (args.subject ? [args.subject] : []),
            checklist: [],
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.tasks.put(newTask);
          return {
            toolName: 'createTask',
            summary: `Created task "${newTask.title}" (${newTask.subject || 'General'})`,
            args,
            createdEntityId: newTask.id,
            entityType: 'task',
            isReversible: true,
          };
        }

        case 'completeTask': {
          const allTasks = await db.tasks.toArray();
          const target = allTasks.find(
            (t) => t.id === args.taskId || t.title.toLowerCase() === args.title?.toLowerCase()
          );
          if (target) {
            target.completed = true;
            target.status = 'completed';
            target.completedAt = now;
            target.updatedAt = now;
            await db.tasks.put(target);
            confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });
            return {
              toolName: 'completeTask',
              summary: `Marked "${target.title}" as completed!`,
              args,
              createdEntityId: target.id,
              entityType: 'task',
              isReversible: false,
            };
          }
          return {
            toolName: 'completeTask',
            summary: `Task "${args.title}" not found.`,
            args,
            isReversible: false,
          };
        }

        case 'createCalendarEvent': {
          const newEvent: CalendarEvent = {
            id: generateUUID(),
            title: args.title || 'Untitled Event',
            startDate: args.startDate || new Date().toISOString().split('T')[0],
            endDate: args.endDate || args.startDate,
            startTime: args.startTime,
            endTime: args.endTime,
            recurrence: args.recurrence || 'none',
            category: args.category || 'school',
            location: args.location,
            description: args.description,
            isAllDay: !!args.isAllDay,
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.calendarEvents.put(newEvent);
          return {
            toolName: 'createCalendarEvent',
            summary: `Scheduled "${newEvent.title}" on ${newEvent.startDate} ${newEvent.startTime ? `at ${newEvent.startTime}` : ''}`,
            args,
            createdEntityId: newEvent.id,
            entityType: 'calendar',
            isReversible: true,
          };
        }

        case 'recordTransaction': {
          const newTx: SaveArleighTransaction = {
            id: generateUUID(),
            type: args.type || 'spending',
            amount: Number(args.amount) || 0,
            category: args.category || 'Other',
            description: args.description || 'Transaction',
            date: args.date || new Date().toISOString().split('T')[0],
            paymentMethod: 'Cash',
            savingsGoalId: args.savingsGoalId,
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.transactions.put(newTx);
          return {
            toolName: 'recordTransaction',
            summary: `Recorded ${newTx.type === 'spending' ? 'expense' : 'income/allowance'} of ${userProfile?.preferredCurrency || '₱'}${newTx.amount} for "${newTx.description}"`,
            args,
            createdEntityId: newTx.id,
            entityType: 'transaction',
            isReversible: true,
          };
        }

        case 'createJournalEntry': {
          const newEntry: JournalEntry = {
            id: generateUUID(),
            title: args.title || 'Journal Entry',
            content: args.content || '',
            date: args.date || new Date().toISOString().split('T')[0],
            time: new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()),
            mood: args.mood || 'good',
            category: args.category || 'Daily Reflection',
            tags: args.tags || [],
            isPinned: false,
            photoIds: [],
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.journalEntries.put(newEntry);
          return {
            toolName: 'createJournalEntry',
            summary: `Created journal entry: "${newEntry.title}"`,
            args,
            createdEntityId: newEntry.id,
            entityType: 'journal',
            isReversible: true,
          };
        }

        case 'createNote': {
          const newNote: Note = {
            id: generateUUID(),
            title: args.title || 'Note',
            content: args.content || '',
            category: args.category || 'General',
            subject: args.subject || 'General',
            isPinned: !!args.isPinned,
            tags: args.tags || [],
            photoIds: [],
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.notes.put(newNote);
          return {
            toolName: 'createNote',
            summary: `Saved note: "${newNote.title}"`,
            args,
            createdEntityId: newNote.id,
            entityType: 'note',
            isReversible: true,
          };
        }

        case 'createDocument': {
          const newDoc: AppDocument = {
            id: generateUUID(),
            title: args.title || 'Document',
            content: args.content || '',
            type: args.type || 'document',
            summary: args.summary,
            serviceProvider: args.destination === 'google_docs' ? 'google_docs' : 'local',
            tags: args.tags || [],
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.documents.put(newDoc);
          return {
            toolName: 'createDocument',
            summary: `Created document "${newDoc.title}" in Files workspace!`,
            args,
            createdEntityId: newDoc.id,
            entityType: 'document',
            isReversible: true,
          };
        }

        case 'createSpreadsheet': {
          const sheetData = JSON.stringify({
            columns: args.columns || ['Item', 'Details', 'Value'],
            rows: args.rows || []
          });
          const newSheet: AppDocument = {
            id: generateUUID(),
            title: args.title || 'Spreadsheet',
            content: sheetData,
            type: 'spreadsheet',
            summary: args.summary || 'Table spreadsheet',
            serviceProvider: args.destination === 'google_sheets' ? 'google_sheets' : 'local',
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.documents.put(newSheet);
          return {
            toolName: 'createSpreadsheet',
            summary: `Created spreadsheet "${newSheet.title}" in Files workspace!`,
            args,
            createdEntityId: newSheet.id,
            entityType: 'document',
            isReversible: true,
          };
        }

        case 'createGoal': {
          const newGoal: Goal = {
            id: generateUUID(),
            title: args.title || 'Goal',
            description: args.description,
            category: args.category || 'academic',
            targetDate: args.targetDate,
            targetValue: args.targetValue,
            unit: args.unit,
            progress: 0,
            status: 'active',
            milestones: [],
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.goals.put(newGoal);
          return {
            toolName: 'createGoal',
            summary: `Set new goal: "${newGoal.title}"`,
            args,
            createdEntityId: newGoal.id,
            entityType: 'goal',
            isReversible: true,
          };
        }

        case 'saveMemory': {
          const newMem: SquirrelMemory = {
            id: generateUUID(),
            key: args.key || 'fact',
            value: args.value || '',
            category: args.category || 'general',
            importance: 5,
            lastAccessed: Date.now(),
            createdAt: now,
            updatedAt: now,
            syncState: 'synced',
          };
          await db.squirrelMemory.put(newMem);
          setMemories((prev) => [...prev.filter((m) => m.key !== newMem.key), newMem]);
          return {
            toolName: 'saveMemory',
            summary: `Memorized: ${newMem.key} -> "${newMem.value}"`,
            args,
            createdEntityId: newMem.id,
            entityType: 'memory',
            isReversible: true,
          };
        }

        default:
          return {
            toolName: tool.name,
            summary: `Executed action ${tool.name}`,
            args,
            isReversible: false,
          };
      }
    } catch (err) {
      console.error(`Error running tool ${tool.name}:`, err);
      return {
        toolName: tool.name,
        summary: `Failed to execute ${tool.name}`,
        args,
        isReversible: false,
      };
    }
  };

  const handleUndoToolAction = async (tc: SquirrelToolExecution) => {
    if (!tc.createdEntityId || !tc.entityType) return;
    const ok = await undoEntityCreation(tc.entityType, tc.createdEntityId);
    if (ok) {
      setUndoNotice(`Undone: ${tc.summary}`);
      setTimeout(() => setUndoNotice(null), 3000);
      onRefreshData?.();
    }
  };

  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const promptToSend = customText || inputPrompt;
    if (!promptToSend.trim() || isLoading) return;

    const userMsg: SquirrelMessage = {
      id: generateUUID(),
      role: 'user',
      content: promptToSend.trim(),
      timestamp: Date.now(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputPrompt('');
    setIsLoading(true);

    try {
      await db.squirrelMessages.put(userMsg);

      // Collect lightweight context from Dexie to ground Squirrel
      const todayStr = new Date().toISOString().split('T')[0];
      const todayTasks = await db.tasks.where('dueDate').equals(todayStr).toArray();
      const todayEvents = await db.calendarEvents.where('startDate').equals(todayStr).toArray();
      const allGoals = await db.goals.where('status').equals('active').toArray();
      const allTx = await db.transactions.toArray();
      const recentMems = await db.squirrelMemory.toArray();

      // Quick spending summaries
      const totalSpent = allTx.filter(t => t.type === 'spending').reduce((s, t) => s + t.amount, 0);

      const contextPayload = {
        studentName: userProfile?.studentName || 'Arleigh',
        preferredCurrency: userProfile?.preferredCurrency || '₱',
        currentDate: todayStr,
        currentTime: new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(new Date()),
        tasksDueToday: todayTasks.map((t) => ({ id: t.id, title: t.title, subject: t.subject, priority: t.priority })),
        eventsToday: todayEvents.map((ev) => ({ id: ev.id, title: ev.title, start: ev.startTime, category: ev.category })),
        activeGoals: allGoals.map((g) => ({ title: g.title, category: g.category })),
        totalSpentRecorded: totalSpent,
      };

      let botReply: SquirrelMessage | null = null;

      try {
        // Call Express backend endpoint
        const response = await fetch('/api/squirrel/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: newMessages.slice(-12).map((m) => ({ role: m.role, content: m.content })),
            context: contextPayload,
            memory: recentMems,
            personality: userProfile?.squirrelPersonality || 'casual',
            slangLevel: userProfile?.squirrelSlangLevel || 'normal',
          }),
        });

        if (!response.ok) {
          throw new Error(`Server returned status ${response.status}`);
        }

        const data = await response.json();
        let executedSummaries: SquirrelToolExecution[] = [];

        // Execute tool directives returned by Squirrel
        if (data.toolCalls && Array.isArray(data.toolCalls) && data.toolCalls.length > 0) {
          for (const tc of data.toolCalls) {
            const res = await executeToolCall(tc);
            executedSummaries.push(res);
          }
          onRefreshData?.();
        }

        botReply = {
          id: generateUUID(),
          role: 'assistant',
          content: data.text || "Got it, bro! Let's get to work.",
          timestamp: Date.now(),
          toolCallsExecuted: executedSummaries.length > 0 ? executedSummaries : undefined,
        };
      } catch (networkOrAiErr) {
        console.warn('Backend chat failed, triggering local offline intelligence fallback:', networkOrAiErr);
        // Local offline fallback parser
        const offlineResult = await parseAndExecuteOfflineCommand(promptToSend, userProfile);
        let executedSummaries: SquirrelToolExecution[] = [];

        if (offlineResult.actionExecuted && offlineResult.createdEntityId) {
          executedSummaries.push({
            toolName: offlineResult.type,
            summary: offlineResult.summary,
            createdEntityId: offlineResult.createdEntityId,
            entityType: offlineResult.type as any,
            isReversible: true,
          });
          onRefreshData?.();
        }

        let fallbackText = `I'm operating in offline mode right now, but I executed your command directly!`;
        if (offlineResult.type === 'spending_calc') {
          fallbackText = offlineResult.summary;
        } else if (offlineResult.type === 'task') {
          fallbackText = `Locked in! ${offlineResult.summary}. Anything else you need to add, bro?`;
        } else if (offlineResult.type === 'calendar') {
          fallbackText = `Got it on the schedule! ${offlineResult.summary}.`;
        } else if (offlineResult.type === 'transaction') {
          fallbackText = `Recorded in Save Arleigh! ${offlineResult.summary}.`;
        } else if (offlineResult.type === 'document') {
          fallbackText = `Saved in Files! ${offlineResult.summary}.`;
        } else {
          fallbackText = `Got your request! ${offlineResult.summary}`;
        }

        botReply = {
          id: generateUUID(),
          role: 'assistant',
          content: fallbackText,
          timestamp: Date.now(),
          toolCallsExecuted: executedSummaries.length > 0 ? executedSummaries : undefined,
        };
      }

      if (botReply) {
        await db.squirrelMessages.put(botReply);
        setMessages([...newMessages, botReply]);
        if (userProfile?.squirrelAutoSpeak) {
          speakText(botReply.content, botReply.id);
        }
      }
    } catch (err: any) {
      console.error('Error in Squirrel chat:', err);
      const errorMsg: SquirrelMessage = {
        id: generateUUID(),
        role: 'assistant',
        content: "Bruh, my connection ran into a hiccup. Give it another shot in a second!",
        timestamp: Date.now(),
        isError: true,
      };
      await db.squirrelMessages.put(errorMsg);
      setMessages([...newMessages, errorMsg]);
    } finally {
      setIsLoading(false);
      setVoiceState('idle');
    }
  };

  const handleClearHistory = async () => {
    if (confirm('Clear chat history with Squirrel? Memory will remain intact.')) {
      await db.squirrelMessages.clear();
      setMessages([]);
      loadChatAndMemory();
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryKey.trim() || !newMemoryValue.trim()) return;

    const newMem: SquirrelMemory = {
      id: generateUUID(),
      key: newMemoryKey.trim(),
      value: newMemoryValue.trim(),
      category: newMemoryCategory,
      importance: 5,
      lastAccessed: Date.now(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncState: 'synced',
    };

    await db.squirrelMemory.put(newMem);
    setMemories([...memories, newMem]);
    setNewMemoryKey('');
    setNewMemoryValue('');
  };

  const handleDeleteMemory = async (id: string) => {
    await db.squirrelMemory.delete(id);
    setMemories(memories.filter((m) => m.id !== id));
  };

  const getToolIcon = (toolName: string) => {
    switch (toolName) {
      case 'createTask':
      case 'task':
        return <CheckSquare className="w-3.5 h-3.5 text-blue-600" />;
      case 'completeTask':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />;
      case 'createCalendarEvent':
      case 'calendar':
        return <Calendar className="w-3.5 h-3.5 text-emerald-600" />;
      case 'recordTransaction':
      case 'transaction':
        return <PiggyBank className="w-3.5 h-3.5 text-amber-600" />;
      case 'createJournalEntry':
      case 'journal':
        return <BookOpen className="w-3.5 h-3.5 text-purple-600" />;
      case 'createNote':
      case 'note':
        return <FileText className="w-3.5 h-3.5 text-indigo-600" />;
      case 'createDocument':
        return <FileText className="w-3.5 h-3.5 text-cyan-600" />;
      case 'createSpreadsheet':
        return <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />;
      case 'createGoal':
      case 'goal':
        return <Target className="w-3.5 h-3.5 text-rose-600" />;
      default:
        return <CheckCircle className="w-3.5 h-3.5 text-[#630D16]" />;
    }
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col bg-white rounded-3xl border border-[#E5E1DA] shadow-sm overflow-hidden">
      {/* Top Header Bar */}
      <div className="p-4 border-b border-[#E5E1DA] bg-[#FAF9F6] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16] text-[#FAF9F6] flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-base text-[#2D2424]">Squirrel AI</h2>
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#630D16]/10 text-[#630D16]">
                <Sparkles className="w-2.5 h-2.5" /> Companion & Operator
              </span>
            </div>
            <p className="text-xs text-[#8C8279]">
              {voiceState === 'listening' ? (
                <span className="text-[#630D16] font-bold animate-pulse">Listening to voice command...</span>
              ) : voiceState === 'speaking' ? (
                <span className="text-[#630D16] font-bold">Speaking response...</span>
              ) : (
                'Friendly student buddy • Voice & text assistant'
              )}
            </p>
          </div>
        </div>

        {/* Tab switcher & Voice Status */}
        <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#E5E1DA] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'chat' ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            Chat
          </button>
          <button
            onClick={() => setActiveTab('memory')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'memory' ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Memory ({memories.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('capabilities')}
            className={`hidden sm:flex px-3 py-1.5 rounded-lg transition-all cursor-pointer items-center gap-1 ${
              activeTab === 'capabilities' ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Actions</span>
          </button>
          <button
            onClick={handleClearHistory}
            title="Clear Chat History"
            className="p-1.5 rounded-lg text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {undoNotice && (
        <div className="p-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
          <span>{undoNotice}</span>
        </div>
      )}

      {/* Main Content View */}
      {activeTab === 'chat' && (
        <>
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FAF9F6]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeaking = speakingMessageId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                      isUser ? 'bg-[#2D2424] text-white' : 'bg-[#630D16] text-[#FAF9F6]'
                    }`}
                  >
                    {isUser ? <span className="text-xs font-bold font-serif">A</span> : <Bot className="w-4 h-4" />}
                  </div>

                  <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
                    <div
                      className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm leading-relaxed relative group ${
                        isUser
                          ? 'bg-[#630D16] text-[#FAF9F6] rounded-tr-xs shadow-xs'
                          : 'bg-white text-[#2D2424] border border-[#E5E1DA] rounded-tl-xs shadow-2xs'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.content, msg.id)}
                          title={isSpeaking ? 'Stop speaking' : 'Speak message aloud'}
                          className={`mt-2 flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg border transition-colors cursor-pointer ${
                            isSpeaking
                              ? 'bg-[#630D16] text-white border-[#630D16]'
                              : 'text-[#8C8279] border-[#E5E1DA] hover:text-[#630D16] hover:bg-[#FAF9F6]'
                          }`}
                        >
                          {isSpeaking ? <VolumeX className="w-3 h-3 animate-pulse" /> : <Volume2 className="w-3 h-3" />}
                          <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                        </button>
                      )}
                    </div>

                    {/* Executed Tools Actions & Undo Confirmations */}
                    {msg.toolCallsExecuted && msg.toolCallsExecuted.length > 0 && (
                      <div className="space-y-1.5 pl-1">
                        {msg.toolCallsExecuted.map((tc, idx) => (
                          <div
                            key={idx}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E5E1DA] shadow-2xs text-[11px] font-semibold text-[#2D2424] mr-2 mb-1"
                          >
                            {getToolIcon(tc.toolName)}
                            <span>{tc.summary}</span>
                            {tc.isReversible && tc.createdEntityId && (
                              <button
                                type="button"
                                onClick={() => handleUndoToolAction(tc)}
                                title="Undo this change"
                                className="ml-1 flex items-center gap-0.5 text-[#630D16] hover:underline font-bold text-[10px] cursor-pointer"
                              >
                                <Undo2 className="w-3 h-3" />
                                <span>Undo</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#630D16] text-[#FAF9F6] flex items-center justify-center shadow-2xs">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-[#E5E1DA] text-xs text-[#630D16] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#630D16]" />
                  <span>Squirrel is processing and operating your OS...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Action Chips & Input Form */}
          <div className="p-3 sm:p-4 bg-[#FAF9F6] border-t border-[#E5E1DA] space-y-2.5">
            {/* Quick Action Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              {[
                '📊 How have I been doing this month?',
                '💰 What did I spend the most money on?',
                '📅 Schedule physics review tomorrow at 4 PM',
                '📝 Create research doc on Agriculture',
                '📊 Make a spreadsheet of my weekly expenses',
                '📈 Am I completing more tasks lately?',
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(undefined, chip)}
                  className="px-2.5 py-1 rounded-xl bg-white border border-[#E5E1DA] hover:border-[#630D16] text-[#630D16] whitespace-nowrap transition-all shadow-2xs cursor-pointer active:scale-95"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Active Voice Listening Banner */}
            {voiceState === 'listening' && (
              <div className="p-3 bg-[#630D16]/10 border border-[#630D16]/30 rounded-2xl flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-[#630D16] flex items-center justify-center text-white animate-pulse">
                    <Mic className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#630D16]">Listening... Speak your command</p>
                    <p className="text-[10px] text-[#8C8279]">e.g. "Add task math review tomorrow", "Spent 150 on food"</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleVoiceListening}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#630D16] text-white hover:bg-[#4D0A11] transition-colors cursor-pointer"
                >
                  Stop
                </button>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
              {/* Voice Input Button */}
              <button
                type="button"
                onClick={toggleVoiceListening}
                title={voiceState === 'listening' ? 'Stop Listening' : 'Talk to Squirrel (Voice)'}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-center ${
                  voiceState === 'listening'
                    ? 'bg-red-600 text-white border-red-600 animate-pulse shadow-md'
                    : 'bg-white border-[#E5E1DA] text-[#630D16] hover:bg-[#FAF9F6]'
                }`}
              >
                {voiceState === 'listening' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder={
                  voiceState === 'listening'
                    ? 'Listening... speak your request now!'
                    : 'Ask Squirrel anything or tell him to schedule, log money, or create docs...'
                }
                className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-2xl border border-[#E5E1DA] bg-white text-[#2D2424] placeholder-[#8C8279] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !inputPrompt.trim()}
                className="p-3 rounded-2xl bg-[#630D16] text-[#FAF9F6] hover:bg-[#4D0A11] disabled:opacity-40 active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </>
      )}

      {/* Memory Tab View */}
      {activeTab === 'memory' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#FAF9F6]">
          <div className="bg-white rounded-2xl p-5 border border-[#E5E1DA] shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center">
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#2D2424]">Squirrel Long-Term Memory</h3>
                <p className="text-xs text-[#8C8279]">Facts, preferences, and study habits Squirrel remembers about you</p>
              </div>
            </div>

            <form onSubmit={handleAddMemory} className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Key (e.g. favorite_subject)"
                  value={newMemoryKey}
                  onChange={(e) => setNewMemoryKey(e.target.value)}
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                />
                <input
                  type="text"
                  placeholder="Value (e.g. AP Chemistry)"
                  value={newMemoryValue}
                  onChange={(e) => setNewMemoryValue(e.target.value)}
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                />
                <select
                  value={newMemoryCategory}
                  onChange={(e) => setNewMemoryCategory(e.target.value as any)}
                  className="px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                >
                  <option value="preference">Preference</option>
                  <option value="academic_goal">Academic Goal</option>
                  <option value="habit">Habit</option>
                  <option value="financial_rule">Financial Rule</option>
                  <option value="general">General</option>
                </select>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 bg-[#630D16] text-[#FAF9F6] text-xs font-bold rounded-xl hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save to Memory</span>
              </button>
            </form>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-[#8C8279] uppercase tracking-wider">
              Stored Facts ({memories.length})
            </h4>
            {memories.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-[#E5E1DA] text-xs text-[#8C8279]">
                No memories recorded yet. Chat with Squirrel or add facts manually above!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {memories.map((mem) => (
                  <div
                    key={mem.id}
                    className="p-3.5 bg-white rounded-2xl border border-[#E5E1DA] flex items-start justify-between gap-3 shadow-2xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[#2D2424] font-mono">{mem.key}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 bg-[#630D16]/10 text-[#630D16] rounded-full">
                          {mem.category}
                        </span>
                      </div>
                      <p className="text-xs text-[#8C8279]">{mem.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemory(mem.id)}
                      className="text-[#8C8279] hover:text-red-700 p-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Capabilities Tab View */}
      {activeTab === 'capabilities' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FAF9F6]">
          <div className="bg-white rounded-2xl p-5 border border-[#E5E1DA] shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-[#2D2424]">What Squirrel Can Do in Arleigh OS</h3>
            <p className="text-xs text-[#8C8279]">
              Squirrel is integrated directly into your local database. Speak or type normally and he will execute actions without interrupting answers!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <CheckSquare className="w-4 h-4" />
                <span>Task Management</span>
              </div>
              <p className="text-[#8C8279]">"Add task finish calculus assignment due tomorrow 8pm"</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <Calendar className="w-4 h-4" />
                <span>Calendar & Timetables</span>
              </div>
              <p className="text-[#8C8279]">"Schedule group study session on Thursday at 3pm"</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <PiggyBank className="w-4 h-4" />
                <span>Save Arleigh Money Tracker</span>
              </div>
              <p className="text-[#8C8279]">"I spent ₱120 on school supplies" or "Received ₱1000 allowance"</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Docs & Spreadsheets</span>
              </div>
              <p className="text-[#8C8279]">"Create a spreadsheet for my experiment data" or "Write a research doc on AI"</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <TrendingUp className="w-4 h-4" />
                <span>Analytics Explanations</span>
              </div>
              <p className="text-[#8C8279]">"How have I been doing this month?" or "What did I spend the most on?"</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-[#E5E1DA] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#630D16]">
                <BookOpen className="w-4 h-4" />
                <span>Journal & Reflections</span>
              </div>
              <p className="text-[#8C8279]">"Write a journal reflection about how productive today was"</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
