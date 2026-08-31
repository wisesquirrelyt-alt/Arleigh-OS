import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Bot,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  Send,
  CheckCircle2,
  AlertCircle,
  CornerDownLeft,
  RefreshCw,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import { parseAndExecuteOfflineCommand } from '../utils/offlineParser';
import type { UserProfile, SquirrelMessage, SectorTab } from '../types';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile?: UserProfile | null;
  onRefreshData?: () => void;
  onNavigateSector?: (sector: SectorTab) => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onRefreshData,
  onNavigateSector,
}) => {
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking' | 'error'>('idle');
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [lastResponse, setLastResponse] = useState<string | null>(null);
  const [actionSummary, setActionSummary] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      setTranscript('');
      setInterimText('');
      setLastResponse(null);
      setActionSummary(null);
      setErrorMessage(null);
      startListening();
    } else {
      stopListening();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isOpen]);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
    }
    setVoiceStatus('idle');
  };

  const startListening = async () => {
    setErrorMessage(null);
    setVoiceStatus('listening');

    // 1. Check browser speech support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus('error');
      setErrorMessage('Speech recognition is not supported in this browser. Please type your command instead.');
      return;
    }

    // 2. Request mic stream to trigger permissions explicitly if needed
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (err: any) {
      console.warn('Microphone permission request note:', err);
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setVoiceStatus('listening');
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) setInterimText(interim);
        if (final) {
          setTranscript(final);
          setInterimText('');
          processVoiceCommand(final);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech Recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setErrorMessage('Microphone access was denied. Please allow microphone permissions in your browser bar.');
          setVoiceStatus('error');
        } else if (event.error === 'no-speech') {
          setVoiceStatus('idle');
        } else {
          setVoiceStatus('idle');
        }
      };

      recognition.onend = () => {
        setVoiceStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error('Failed to start SpeechRecognition:', err);
      setVoiceStatus('error');
      setErrorMessage(err.message || 'Unable to start speech recognition.');
    }
  };

  const processVoiceCommand = async (commandText: string) => {
    if (!commandText.trim()) return;

    setVoiceStatus('processing');
    setActionSummary(null);

    // Save user message to Dexie
    const userMsg: SquirrelMessage = {
      id: generateUUID(),
      role: 'user',
      content: commandText,
      timestamp: Date.now(),
    };
    await db.squirrelMessages.put(userMsg);

    try {
      // 1. First attempt to call the full Squirrel AI API
      const recentMessages = await db.squirrelMessages.orderBy('timestamp').reverse().limit(10).toArray();
      recentMessages.reverse();

      const response = await fetch('/api/squirrel/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: recentMessages,
          personality: userProfile?.squirrelPersonality || 'casual',
          slangLevel: userProfile?.squirrelSlangLevel || 'normal',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.text || 'Command processed!';
        setLastResponse(text);

        // Execute any returned tool calls
        if (data.toolCalls && data.toolCalls.length > 0) {
          for (const tc of data.toolCalls) {
            await executeTool(tc.name, tc.args);
          }
          setActionSummary(`Squirrel executed: ${data.toolCalls.map((t: any) => t.name).join(', ')}`);
        }

        const botMsg: SquirrelMessage = {
          id: generateUUID(),
          role: 'assistant',
          content: text,
          timestamp: Date.now(),
        };
        await db.squirrelMessages.put(botMsg);
        speakResponse(text);
        onRefreshData?.();
        return;
      }
    } catch (err) {
      console.warn('Online AI chat failed, running local offline parser:', err);
    }

    // 2. Offline Parser Fallback
    try {
      const result = await parseAndExecuteOfflineCommand(commandText, userProfile || undefined);
      let reply = result.summary;

      if (result.type === 'navigate' && result.targetSector && onNavigateSector) {
        onNavigateSector(result.targetSector);
        reply = `Taking you to ${result.summary}!`;
      }

      setLastResponse(reply);
      setActionSummary(result.actionExecuted ? 'Action saved to Arleigh OS' : null);

      const botMsg: SquirrelMessage = {
        id: generateUUID(),
        role: 'assistant',
        content: reply,
        timestamp: Date.now(),
      };
      await db.squirrelMessages.put(botMsg);
      speakResponse(reply);
      onRefreshData?.();
    } catch (parseErr: any) {
      const fallback = `Got your command: "${commandText}". Saved in Squirrel.`;
      setLastResponse(fallback);
      speakResponse(fallback);
    }
  };

  const executeTool = async (name: string, args: any) => {
    const now = new Date().toISOString();
    try {
      if (name === 'createTask') {
        await db.tasks.put({
          id: generateUUID(),
          title: args.title || 'Untitled Task',
          subject: args.subject || 'General',
          priority: args.priority || 'medium',
          status: 'todo',
          dueDate: args.dueDate,
          dueTime: args.dueTime,
          recurrence: args.recurrence || 'none',
          completed: false,
          tags: args.tags || [],
          checklist: [],
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        });
      } else if (name === 'createCalendarEvent') {
        await db.calendarEvents.put({
          id: generateUUID(),
          title: args.title || 'Untitled Event',
          startDate: args.startDate || now.split('T')[0],
          endDate: args.endDate || args.startDate,
          startTime: args.startTime,
          endTime: args.endTime,
          recurrence: args.recurrence || 'none',
          category: args.category || 'school',
          isAllDay: !!args.isAllDay,
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        });
      } else if (name === 'recordTransaction') {
        await db.transactions.put({
          id: generateUUID(),
          type: args.type || 'spending',
          amount: Number(args.amount) || 0,
          category: args.category || 'Food & Snacks',
          description: args.description || 'Quick Expense',
          date: args.date || now.split('T')[0],
          paymentMethod: 'Cash',
          createdAt: now,
          updatedAt: now,
          syncState: 'synced',
        });
      }
    } catch (e) {
      console.error('Error executing tool from voice:', e);
    }
  };

  const speakResponse = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setVoiceStatus('idle');
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*_#`[\]]/g, '').slice(0, 250);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = userProfile?.squirrelSpeechRate || 1.05;
    utterance.pitch = userProfile?.squirrelSpeechPitch || 1.0;

    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice = voices.find(
      (v) =>
        v.lang.startsWith('en') &&
        (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha'))
    );
    if (friendlyVoice) utterance.voice = friendlyVoice;

    utterance.onstart = () => setVoiceStatus('speaking');
    utterance.onend = () => setVoiceStatus('idle');
    utterance.onerror = () => setVoiceStatus('idle');

    window.speechSynthesis.speak(utterance);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 bg-[#630D16] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Squirrel Voice Activation</h3>
              <p className="text-[10px] text-[#E0B0B0]">Arleigh OS Natural Voice Control</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Voice Body */}
        <div className="p-6 flex-1 flex flex-col items-center justify-center text-center space-y-6">
          {/* Animated Microphone Ring */}
          <div className="relative flex items-center justify-center my-2">
            {voiceStatus === 'listening' && (
              <>
                <div className="absolute w-28 h-28 rounded-full bg-[#630D16]/20 animate-ping" />
                <div className="absolute w-24 h-24 rounded-full bg-[#630D16]/30 animate-pulse" />
              </>
            )}
            {voiceStatus === 'speaking' && (
              <div className="absolute w-24 h-24 rounded-full bg-emerald-500/20 animate-pulse" />
            )}

            <button
              type="button"
              onClick={() => {
                if (voiceStatus === 'listening') {
                  stopListening();
                } else {
                  startListening();
                }
              }}
              className={`relative z-10 w-20 h-20 rounded-3xl flex items-center justify-center shadow-lg transition-all cursor-pointer active:scale-95 ${
                voiceStatus === 'listening'
                  ? 'bg-[#630D16] text-white scale-105'
                  : voiceStatus === 'speaking'
                  ? 'bg-emerald-700 text-white'
                  : voiceStatus === 'processing'
                  ? 'bg-amber-600 text-white animate-spin'
                  : 'bg-white border-2 border-[#E5E1DA] text-[#630D16] hover:border-[#630D16]'
              }`}
            >
              {voiceStatus === 'listening' ? (
                <Mic className="w-8 h-8 animate-bounce" />
              ) : voiceStatus === 'speaking' ? (
                <Volume2 className="w-8 h-8" />
              ) : voiceStatus === 'processing' ? (
                <RefreshCw className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>
          </div>

          {/* Status Text */}
          <div className="space-y-1 max-w-sm">
            <h4 className="font-bold text-sm text-[#2D2424]">
              {voiceStatus === 'listening'
                ? 'Listening... Speak your command'
                : voiceStatus === 'processing'
                ? 'Processing with Squirrel...'
                : voiceStatus === 'speaking'
                ? 'Squirrel is answering...'
                : voiceStatus === 'error'
                ? 'Microphone issue detected'
                : 'Tap microphone to speak'}
            </h4>
            <p className="text-xs text-[#8C8279]">
              {voiceStatus === 'listening'
                ? 'e.g. "Add task physics quiz tomorrow", "Spent 150 on lunch", "Open calendar"'
                : 'Supports tasks, scheduling, expenses, notes, and questions.'}
            </p>
          </div>

          {/* Live Transcript Display */}
          {(transcript || interimText) && (
            <div className="w-full p-4 rounded-2xl bg-white border border-[#E5E1DA] text-left shadow-2xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C8279]">You said:</span>
              <p className="text-xs font-semibold text-[#2D2424]">
                {transcript}
                {interimText && <span className="text-[#8C8279] italic font-normal"> {interimText}...</span>}
              </p>
            </div>
          )}

          {/* Squirrel Response Display */}
          {lastResponse && (
            <div className="w-full p-4 rounded-2xl bg-[#630D16]/5 border border-[#630D16]/20 text-left shadow-2xs space-y-1.5 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#630D16] flex items-center gap-1">
                  <Bot className="w-3 h-3" /> Squirrel
                </span>
                {actionSummary && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {actionSummary}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#2D2424] leading-relaxed whitespace-pre-line">{lastResponse}</p>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="w-full p-3 rounded-2xl bg-red-50 border border-red-200 text-left flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Microphone Note</p>
                <p className="text-[11px] leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Fallback Text Input & Footer Controls */}
        <div className="p-4 bg-white border-t border-[#E5E1DA] flex items-center gap-2">
          <input
            type="text"
            placeholder="Or type a command for Squirrel..."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && transcript.trim()) {
                processVoiceCommand(transcript);
              }
            }}
            className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
          />
          <button
            type="button"
            onClick={() => {
              if (transcript.trim()) {
                processVoiceCommand(transcript);
              }
            }}
            disabled={!transcript.trim() || voiceStatus === 'processing'}
            className="p-2.5 rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] transition-colors cursor-pointer disabled:opacity-40"
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
