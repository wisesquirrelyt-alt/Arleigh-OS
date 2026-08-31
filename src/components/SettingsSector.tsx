import React, { useState, useEffect, useRef } from 'react';
import {
  Settings,
  User,
  HardDrive,
  Download,
  Upload,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Camera,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  Info,
  Bot,
  Sliders,
  Wand2,
  Volume2,
  VolumeX,
  Mic,
  Cloud,
  Check,
  Bell,
  Calendar as CalendarIcon,
  BookOpen,
  PiggyBank,
  Palette,
  Lock,
  Trash2,
} from 'lucide-react';
import { db, requestPersistentStorage } from '../db';
import { BackupRestoreModal } from './BackupRestoreModal';
import { FirstRunSetupModal } from './FirstRunSetupModal';
import { ErrorBoundary } from './ErrorBoundary';
import { requestNotificationPermission } from '../utils/notifications';
import type { UserProfile, SquirrelPersonality, SquirrelSlangLevel } from '../types';

interface SettingsSectorProps {
  userProfile?: UserProfile | null;
  onRefresh?: () => void;
}

type SettingsTab =
  | 'identity'
  | 'squirrel'
  | 'appearance'
  | 'notifications'
  | 'calendar'
  | 'journal'
  | 'finance'
  | 'storage'
  | 'privacy';

export const SettingsSector: React.FC<SettingsSectorProps> = ({ userProfile, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('identity');

  // Student Identity
  const [studentName, setStudentName] = useState(userProfile?.studentName || 'Arleigh');
  const [schoolOrGrade, setSchoolOrGrade] = useState(userProfile?.schoolOrGrade || userProfile?.gradeLevel || 'Student');
  const [school, setSchool] = useState(userProfile?.school || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [customAppIcon, setCustomAppIcon] = useState<string | undefined>(userProfile?.customAppIcon);

  // Squirrel Settings
  const [squirrelPersonality, setSquirrelPersonality] = useState<SquirrelPersonality>(
    userProfile?.squirrelPersonality || 'casual'
  );
  const [squirrelSlangLevel, setSquirrelSlangLevel] = useState<SquirrelSlangLevel>(
    userProfile?.squirrelSlangLevel || 'normal'
  );
  const [squirrelAutoSpeak, setSquirrelAutoSpeak] = useState<boolean>(userProfile?.squirrelAutoSpeak ?? true);
  const [squirrelSpeechRate, setSquirrelSpeechRate] = useState<number>(userProfile?.squirrelSpeechRate ?? 1.05);
  const [squirrelSpeechPitch, setSquirrelSpeechPitch] = useState<number>(userProfile?.squirrelSpeechPitch ?? 1.0);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [micTestStatus, setMicTestStatus] = useState<string | null>(null);

  // Appearance
  const [themePreference, setThemePreference] = useState(userProfile?.themePreference || 'maroon');
  const [layoutSpacing, setLayoutSpacing] = useState<'comfortable' | 'compact'>(userProfile?.layoutSpacing || 'comfortable');
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(userProfile?.animationsEnabled ?? true);

  // Notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(userProfile?.notificationsEnabled ?? true);
  const [taskDeadlinesEnabled, setTaskDeadlinesEnabled] = useState<boolean>(userProfile?.taskDeadlinesEnabled ?? true);
  const [calendarRemindersEnabled, setCalendarRemindersEnabled] = useState<boolean>(userProfile?.calendarRemindersEnabled ?? true);
  const [reminderSound, setReminderSound] = useState<boolean>(userProfile?.reminderSound ?? true);
  const [browserNotificationStatus, setBrowserNotificationStatus] = useState<string>('default');

  // Calendar Preferences
  const [defaultCalendarView, setDefaultCalendarView] = useState<'day' | 'week' | 'month' | 'timetable'>(
    userProfile?.defaultCalendarView || 'month'
  );
  const [weekStartDay, setWeekStartDay] = useState<'sunday' | 'monday'>(userProfile?.weekStartDay || 'sunday');
  const [schoolStartHour, setSchoolStartHour] = useState(userProfile?.schoolStartHour || '07:30');
  const [schoolEndHour, setSchoolEndHour] = useState(userProfile?.schoolEndHour || '17:00');

  // Journal Preferences
  const [defaultJournalCategory, setDefaultJournalCategory] = useState(userProfile?.defaultJournalCategory || 'Daily Reflection');
  const [dailyJournalReminderTime, setDailyJournalReminderTime] = useState(userProfile?.dailyJournalReminderTime || '20:00');
  const [defaultJournalMood, setDefaultJournalMood] = useState(userProfile?.defaultJournalMood || 'good');

  // Save Arleigh (Finances)
  const [preferredCurrency, setPreferredCurrency] = useState(userProfile?.preferredCurrency || '₱');
  const [dailyBudget, setDailyBudget] = useState(userProfile?.dailyBudget ? String(userProfile?.dailyBudget) : '300');
  const [monthlyAllowance, setMonthlyAllowance] = useState(userProfile?.monthlyAllowance ? String(userProfile?.monthlyAllowance) : '2000');
  const [budgetWarningThreshold, setBudgetWarningThreshold] = useState(userProfile?.budgetWarningThreshold ? String(userProfile?.budgetWarningThreshold) : '80');
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState(userProfile?.defaultPaymentMethod || 'Cash');

  // Storage & Persistence
  const [isPersisted, setIsPersisted] = useState<boolean | null>(null);
  const [storageUsage, setStorageUsage] = useState<string>('0');
  const [storageQuota, setStorageQuota] = useState<string>('0');

  // Statuses
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isOnboardingModalOpen, setIsOnboardingModalOpen] = useState(false);

  const iconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkStorageStatus();
    if (typeof Notification !== 'undefined') {
      setBrowserNotificationStatus(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (userProfile) {
      setStudentName(userProfile.studentName || 'Arleigh');
      setSchoolOrGrade(userProfile.schoolOrGrade || userProfile.gradeLevel || 'Student');
      setSchool(userProfile.school || '');
      setBio(userProfile.bio || '');
      setCustomAppIcon(userProfile.customAppIcon);
      setSquirrelPersonality(userProfile.squirrelPersonality || 'casual');
      setSquirrelSlangLevel(userProfile.squirrelSlangLevel || 'normal');
      setSquirrelAutoSpeak(userProfile.squirrelAutoSpeak ?? true);
      setSquirrelSpeechRate(userProfile.squirrelSpeechRate ?? 1.05);
      setSquirrelSpeechPitch(userProfile.squirrelSpeechPitch ?? 1.0);
      setThemePreference(userProfile.themePreference || 'maroon');
      setLayoutSpacing(userProfile.layoutSpacing || 'comfortable');
      setAnimationsEnabled(userProfile.animationsEnabled ?? true);
      setNotificationsEnabled(userProfile.notificationsEnabled ?? true);
      setTaskDeadlinesEnabled(userProfile.taskDeadlinesEnabled ?? true);
      setCalendarRemindersEnabled(userProfile.calendarRemindersEnabled ?? true);
      setReminderSound(userProfile.reminderSound ?? true);
      setDefaultCalendarView(userProfile.defaultCalendarView || 'month');
      setWeekStartDay(userProfile.weekStartDay || 'sunday');
      setSchoolStartHour(userProfile.schoolStartHour || '07:30');
      setSchoolEndHour(userProfile.schoolEndHour || '17:00');
      setDefaultJournalCategory(userProfile.defaultJournalCategory || 'Daily Reflection');
      setDailyJournalReminderTime(userProfile.dailyJournalReminderTime || '20:00');
      setDefaultJournalMood(userProfile.defaultJournalMood || 'good');
      setPreferredCurrency(userProfile.preferredCurrency || '₱');
      setDailyBudget(userProfile.dailyBudget ? String(userProfile.dailyBudget) : '300');
      setMonthlyAllowance(userProfile.monthlyAllowance ? String(userProfile.monthlyAllowance) : '2000');
      setBudgetWarningThreshold(userProfile.budgetWarningThreshold ? String(userProfile.budgetWarningThreshold) : '80');
      setDefaultPaymentMethod(userProfile.defaultPaymentMethod || 'Cash');
    }
  }, [userProfile]);

  const checkStorageStatus = async () => {
    try {
      if (navigator.storage && navigator.storage.persisted) {
        const persisted = await navigator.storage.persisted();
        setIsPersisted(persisted);
      }
      if (navigator.storage && navigator.storage.estimate) {
        const { usage, quota } = await navigator.storage.estimate();
        setStorageUsage(((usage || 0) / (1024 * 1024)).toFixed(2));
        setStorageQuota(((quota || 0) / (1024 * 1024)).toFixed(0));
      }
    } catch (err) {
      console.warn('Storage check warning:', err);
    }
  };

  const handleRequestPersistent = async () => {
    const res = await requestPersistentStorage();
    setIsPersisted(res.persisted);
    if (res.persisted) {
      alert('Persistent storage granted! Your Arleigh OS data will never be cleared by browser storage cleanup.');
    } else {
      alert('Browser persistence status updated. Your data remains stored locally in IndexedDB.');
    }
    checkStorageStatus();
  };

  const handleRequestNotificationPermission = async () => {
    const granted = await requestNotificationPermission();
    if (typeof Notification !== 'undefined') {
      setBrowserNotificationStatus(Notification.permission);
    }
    if (granted) {
      alert('Browser notifications enabled for upcoming class reminders and study tasks!');
    } else {
      alert('Notification permission not granted. Reminders will display in-app.');
    }
  };

  const handleTestMicPermission = async () => {
    setMicTestStatus('Requesting microphone access...');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicTestStatus('MediaDevices API not available in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicTestStatus('Microphone is connected and authorized!');
      setTimeout(() => setMicTestStatus(null), 4000);
    } catch (err: any) {
      setMicTestStatus(`Microphone access blocked or unavailable: ${err.message || err.name}`);
    }
  };

  const handleTestSpeech = () => {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    const testPhrases = [
      `Yo ${studentName}, Squirrel voice is operational and locked in for school!`,
      `Hey ${studentName}! All your assignments and schedules are backed up locally.`,
      `What are we studying today, bro? Let's get these grades up!`,
    ];
    const phrase = testPhrases[Math.floor(Math.random() * testPhrases.length)];
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = squirrelSpeechRate;
    utterance.pitch = squirrelSpeechPitch;

    const voices = window.speechSynthesis.getVoices();
    const friendlyVoice =
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Samantha') ||
            v.name.includes('Alex'))
      ) || voices.find((v) => v.lang.startsWith('en'));

    if (friendlyVoice) utterance.voice = friendlyVoice;

    setIsTestingVoice(true);
    utterance.onend = () => setIsTestingVoice(false);
    utterance.onerror = () => setIsTestingVoice(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleClearSquirrelChat = async () => {
    if (confirm('Clear all conversation history with Squirrel? Your retained memory facts will be preserved.')) {
      try {
        await db.squirrelMessages.clear();
        alert('Squirrel chat history cleared.');
      } catch (err) {
        console.error('Failed to clear chat:', err);
      }
    }
  };

  const handleSaveAllSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const updated: UserProfile = {
        id: userProfile?.id || 'default_user',
        studentName: studentName.trim() || 'Arleigh',
        schoolOrGrade: schoolOrGrade.trim(),
        gradeLevel: schoolOrGrade.trim(),
        school: school.trim(),
        bio: bio.trim(),
        preferredCurrency: preferredCurrency.trim() || '₱',
        dailyBudget: parseFloat(dailyBudget) || 300,
        monthlyAllowance: parseFloat(monthlyAllowance) || 2000,
        budgetWarningThreshold: parseFloat(budgetWarningThreshold) || 80,
        defaultPaymentMethod,
        customAppIcon,
        squirrelPersonality,
        squirrelSlangLevel,
        squirrelAutoSpeak,
        squirrelSpeechRate,
        squirrelSpeechPitch,
        squirrelVoiceEnabled: true,
        themePreference: themePreference as any,
        theme: themePreference,
        layoutSpacing,
        animationsEnabled,
        notificationsEnabled,
        taskDeadlinesEnabled,
        calendarRemindersEnabled,
        reminderSound,
        defaultCalendarView,
        weekStartDay,
        schoolStartHour,
        schoolEndHour,
        defaultJournalCategory,
        dailyJournalReminderTime,
        defaultJournalMood,
        hasCompletedOnboarding: true,
        storagePersisted: true,
        updatedAt: new Date().toISOString(),
      };

      await db.userProfile.put(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      onRefresh?.();
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('Error saving preferences: ' + String(err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCustomIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Image file is too large. Please select an icon smaller than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = evt.target?.result as string;
      setCustomAppIcon(dataUrl);

      const link = (document.querySelector("link[rel*='icon']") || document.createElement('link')) as HTMLLinkElement;
      link.type = 'image/png';
      link.rel = 'shortcut icon';
      link.href = dataUrl;
      document.getElementsByTagName('head')[0].appendChild(link);
    };
    reader.readAsDataURL(file);
  };

  const handleResetIcon = () => {
    setCustomAppIcon(undefined);
  };

  const navTabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'identity', label: 'Student Identity', icon: User },
    { id: 'squirrel', label: 'Squirrel & Voice', icon: Bot },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'finance', label: 'Save Arleigh', icon: PiggyBank },
    { id: 'storage', label: 'Data & Backup', icon: HardDrive },
    { id: 'privacy', label: 'Privacy & Offline', icon: ShieldCheck },
  ];

  return (
    <ErrorBoundary fallbackTitle="Settings Sector Display Issue">
      <div className="space-y-6 max-w-5xl mx-auto pb-24">
        {/* Sector Top Bar */}
        <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-[#2D2424]">Arleigh OS System Settings</h2>
              <p className="text-xs text-[#8C8279]">
                Configure student identity, Squirrel AI voice & tone, notifications, calendar, finances, and data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <button
              type="button"
              onClick={() => setIsOnboardingModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#630D16] bg-[#630D16]/10 rounded-xl hover:bg-[#630D16]/20 transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Setup Wizard</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveAllSettings()}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#630D16] hover:bg-[#4D0A11] rounded-xl transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {saveSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save All Settings'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#630D16] text-white shadow-xs'
                    : 'bg-white text-[#8C8279] hover:text-[#2D2424] border border-[#E5E1DA] hover:border-[#630D16]/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Settings Content */}
        <form onSubmit={handleSaveAllSettings} className="space-y-6">
          {/* 1. STUDENT IDENTITY */}
          {activeTab === 'identity' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <User className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Student Identity & Personalization</h3>
              </div>

              {/* Custom Icon & Avatar Section */}
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA]">
                <div className="relative group cursor-pointer" onClick={() => iconInputRef.current?.click()}>
                  <div className="w-18 h-18 rounded-2xl overflow-hidden bg-[#630D16] text-[#FAF9F6] flex items-center justify-center shadow-xs border-2 border-white">
                    {customAppIcon ? (
                      <img src={customAppIcon} alt="Custom Icon" className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-3xl font-serif">A</span>
                    )}
                  </div>
                  <div className="absolute inset-0 bg-black/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">
                    Change
                  </div>
                </div>

                <div className="space-y-1 text-center sm:text-left flex-1">
                  <h4 className="font-bold text-xs text-[#2D2424]">Arleigh OS Application Icon & Avatar</h4>
                  <p className="text-xs text-[#8C8279]">
                    Personalize your installation with any uploaded photo, badge, or mascot.
                  </p>
                  <div className="flex items-center gap-3 pt-1 justify-center sm:justify-start">
                    <input
                      type="file"
                      ref={iconInputRef}
                      onChange={handleCustomIconUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => iconInputRef.current?.click()}
                      className="text-xs font-bold text-[#630D16] underline hover:text-[#4D0A11] cursor-pointer"
                    >
                      Upload Custom Icon
                    </button>
                    {customAppIcon && (
                      <button
                        type="button"
                        onClick={handleResetIcon}
                        className="text-xs font-semibold text-stone-500 hover:text-red-700 underline cursor-pointer"
                      >
                        Reset to Default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Arleigh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs font-semibold text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Grade Level / Year</label>
                  <input
                    type="text"
                    value={schoolOrGrade}
                    onChange={(e) => setSchoolOrGrade(e.target.value)}
                    placeholder="e.g. Grade 11 - STEM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">School / Academy Name</label>
                  <input
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="e.g. Science High School"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Student Bio / Motto</label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="e.g. Working hard for university entrance exams!"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. SQUIRREL & VOICE SETTINGS */}
          {activeTab === 'squirrel' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
                <div className="flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#630D16]" />
                  <h3 className="font-bold text-base text-[#2D2424]">Squirrel Companion & Voice Activation</h3>
                </div>
                <button
                  type="button"
                  onClick={handleClearSquirrelChat}
                  className="flex items-center gap-1 text-xs text-red-700 hover:underline font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Chat History</span>
                </button>
              </div>

              {/* Personality and Slang */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Companion Personality Style</label>
                  <select
                    value={squirrelPersonality}
                    onChange={(e) => setSquirrelPersonality(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] font-medium focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="casual">Casual & Friendly Buddy (Default)</option>
                    <option value="balanced">Balanced & Supportive Coach</option>
                    <option value="calm">Calm, Serene & Mindful</option>
                  </select>
                  <p className="text-[11px] text-[#8C8279] mt-1">Controls how Squirrel phrases assistance and moral support.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Slang & Vocabulary Level</label>
                  <select
                    value={squirrelSlangLevel}
                    onChange={(e) => setSquirrelSlangLevel(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] font-medium focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="low">Low (Clean & Standard academic tone)</option>
                    <option value="normal">Normal (Casual student terms: "bro", "locked in")</option>
                    <option value="high">High (Energetic student vernacular)</option>
                  </select>
                  <p className="text-[11px] text-[#8C8279] mt-1">Adjusts natural student colloquialisms in responses.</p>
                </div>
              </div>

              {/* Voice & Speech Synthesis */}
              <div className="bg-[#FAF9F6] p-5 rounded-2xl border border-[#E5E1DA] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E1DA]">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-[#630D16]" />
                    <h4 className="font-bold text-xs text-[#2D2424]">Text-to-Speech (TTS) Engine</h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestSpeech}
                    disabled={isTestingVoice}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#630D16]/10 text-[#630D16] hover:bg-[#630D16]/20 rounded-xl text-xs font-bold transition-all cursor-pointer w-fit"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isTestingVoice ? 'Speaking...' : 'Test Speech Synthesis'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between sm:flex-col sm:items-start gap-2">
                    <div>
                      <label className="block text-xs font-bold text-[#2D2424]">Auto-Speak Replies</label>
                      <p className="text-[11px] text-[#8C8279]">Speak answers aloud after answering</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer mt-1">
                      <input
                        type="checkbox"
                        checked={squirrelAutoSpeak}
                        onChange={(e) => setSquirrelAutoSpeak(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#630D16]"></div>
                    </label>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#2D2424]">Speech Speed</label>
                      <span className="text-xs font-mono text-[#630D16]">{squirrelSpeechRate.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="1.4"
                      step="0.05"
                      value={squirrelSpeechRate}
                      onChange={(e) => setSquirrelSpeechRate(parseFloat(e.target.value))}
                      className="w-full accent-[#630D16] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C8279]">
                      <span>Relaxed</span>
                      <span>Normal</span>
                      <span>Fast</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#2D2424]">Voice Pitch</label>
                      <span className="text-xs font-mono text-[#630D16]">{squirrelSpeechPitch.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="1.3"
                      step="0.05"
                      value={squirrelSpeechPitch}
                      onChange={(e) => setSquirrelSpeechPitch(parseFloat(e.target.value))}
                      className="w-full accent-[#630D16] cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-[#8C8279]">
                      <span>Deep</span>
                      <span>Natural</span>
                      <span>Bright</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Microphone & Voice Input Testing */}
              <div className="bg-[#FAF9F6] p-5 rounded-2xl border border-[#E5E1DA] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-[#630D16]" />
                    <h4 className="font-bold text-xs text-[#2D2424]">Microphone & Speech-to-Text Status</h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestMicPermission}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-[#630D16] text-white rounded-xl text-xs font-bold hover:bg-[#4D0A11] transition-all cursor-pointer shadow-2xs"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Check Mic Access</span>
                  </button>
                </div>
                <p className="text-xs text-[#8C8279] leading-relaxed">
                  Speech recognition uses your browser's native Web Speech API and microphone permissions to transcribe
                  voice commands directly into Squirrel actions without third-party audio logging.
                </p>
                {micTestStatus && (
                  <div className="p-3 rounded-xl bg-white border border-[#E5E1DA] text-xs font-medium text-[#2D2424] animate-in fade-in">
                    {micTestStatus}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. APPEARANCE & THEME */}
          {activeTab === 'appearance' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <Palette className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Appearance & Interface Styling</h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-2">Accent Theme Palette</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'maroon', name: 'Arleigh Maroon', hex: '#630D16', desc: 'Classic signature warm tone' },
                    { id: 'academic', name: 'Academic Navy', hex: '#1E3A8A', desc: 'Cool scholarly deep blue' },
                    { id: 'midnight', name: 'Slate Obsidian', hex: '#1F2937', desc: 'Modern focused dark slate' },
                  ].map((th) => (
                    <div
                      key={th.id}
                      onClick={() => setThemePreference(th.id as any)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                        themePreference === th.id
                          ? 'border-[#630D16] bg-[#630D16]/5 shadow-xs'
                          : 'border-[#E5E1DA] bg-[#FAF9F6] hover:border-stone-400'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-xl shrink-0 shadow-2xs" style={{ backgroundColor: th.hex }} />
                      <div>
                        <p className="font-bold text-xs text-[#2D2424]">{th.name}</p>
                        <p className="text-[10px] text-[#8C8279]">{th.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Layout Spacing</label>
                  <select
                    value={layoutSpacing}
                    onChange={(e) => setLayoutSpacing(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="comfortable">Comfortable (Spacious & Relaxed)</option>
                    <option value="compact">Compact (High Information Density)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">UI Motion & Animations</label>
                  <select
                    value={animationsEnabled ? 'enabled' : 'reduced'}
                    onChange={(e) => setAnimationsEnabled(e.target.value === 'enabled')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="enabled">Full Fluid Motion (Recommended)</option>
                    <option value="reduced">Reduced Motion (Low Power)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 4. NOTIFICATIONS & ALERTS */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#630D16]" />
                  <h3 className="font-bold text-base text-[#2D2424]">Notifications & Reminders Engine</h3>
                </div>
                <button
                  type="button"
                  onClick={handleRequestNotificationPermission}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#630D16] bg-[#630D16]/10 hover:bg-[#630D16]/20 rounded-xl transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Request Browser Permission</span>
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] flex items-center justify-between">
                <div>
                  <p className="font-bold text-xs text-[#2D2424]">Browser Push Permission Status</p>
                  <p className="text-[11px] text-[#8C8279]">
                    Current browser status: <span className="font-mono font-bold uppercase text-[#630D16]">{browserNotificationStatus}</span>
                  </p>
                </div>
                {browserNotificationStatus === 'granted' ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Granted / Active
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestNotificationPermission}
                    className="text-xs font-bold text-[#630D16] underline cursor-pointer"
                  >
                    Enable
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA]">
                  <div>
                    <p className="font-bold text-xs text-[#2D2424]">Task Due Date Alerts</p>
                    <p className="text-[11px] text-[#8C8279]">Alert when homework or project deadlines approach</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={taskDeadlinesEnabled}
                    onChange={(e) => setTaskDeadlinesEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#630D16] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA]">
                  <div>
                    <p className="font-bold text-xs text-[#2D2424]">Upcoming Event & Class Reminders</p>
                    <p className="text-[11px] text-[#8C8279]">Pop-up banner 15 minutes before scheduled classes or study blocks</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={calendarRemindersEnabled}
                    onChange={(e) => setCalendarRemindersEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#630D16] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA]">
                  <div>
                    <p className="font-bold text-xs text-[#2D2424]">Reminder Audio Chime</p>
                    <p className="text-[11px] text-[#8C8279]">Play subtle alert chime when urgent reminder pops up</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={reminderSound}
                    onChange={(e) => setReminderSound(e.target.checked)}
                    className="w-4 h-4 accent-[#630D16] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. CALENDAR PREFERENCES */}
          {activeTab === 'calendar' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <CalendarIcon className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Schedule & Timetable Preferences</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Default Calendar View</label>
                  <select
                    value={defaultCalendarView}
                    onChange={(e) => setDefaultCalendarView(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="month">Month Grid View</option>
                    <option value="week">Week Overview</option>
                    <option value="day">Day Agenda View</option>
                    <option value="timetable">School Timetable</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Week Start Day</label>
                  <select
                    value={weekStartDay}
                    onChange={(e) => setWeekStartDay(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="sunday">Sunday</option>
                    <option value="monday">Monday (School standard)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">School Timetable Start Time</label>
                  <input
                    type="time"
                    value={schoolStartHour}
                    onChange={(e) => setSchoolStartHour(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">School Timetable End Time</label>
                  <input
                    type="time"
                    value={schoolEndHour}
                    onChange={(e) => setSchoolEndHour(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 6. JOURNAL PREFERENCES */}
          {activeTab === 'journal' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <BookOpen className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Journal & Reflection Preferences</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Default Reflection Category</label>
                  <select
                    value={defaultJournalCategory}
                    onChange={(e) => setDefaultJournalCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="Daily Reflection">Daily Reflection</option>
                    <option value="School & Studies">School & Studies</option>
                    <option value="Wins & Progress">Wins & Progress</option>
                    <option value="Deep Thoughts">Deep Thoughts</option>
                    <option value="Challenges">Challenges</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Default Entry Mood</label>
                  <select
                    value={defaultJournalMood}
                    onChange={(e) => setDefaultJournalMood(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="great">🌟 Great</option>
                    <option value="good">😊 Good</option>
                    <option value="neutral">😐 Neutral</option>
                    <option value="stressed">😓 Stressed</option>
                    <option value="tired">😴 Tired</option>
                    <option value="inspired">💡 Inspired</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Daily Reflection Reminder Time</label>
                  <input
                    type="time"
                    value={dailyJournalReminderTime}
                    onChange={(e) => setDailyJournalReminderTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#630D16]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Private & Local Guarantee</span>
                  </div>
                  <p className="text-[11px] text-[#8C8279] leading-relaxed">
                    All journal entries and thoughts are stored 100% locally in your IndexedDB database. They never leave
                    your device unless you export a manual backup.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 7. SAVE ARLEIGH (FINANCES) */}
          {activeTab === 'finance' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <PiggyBank className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Save Arleigh — Financial Preferences</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Preferred Currency Symbol</label>
                  <input
                    type="text"
                    value={preferredCurrency}
                    onChange={(e) => setPreferredCurrency(e.target.value)}
                    placeholder="₱, $, €, ¥"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs font-bold text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Target Daily Budget ({preferredCurrency})</label>
                  <input
                    type="number"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs font-bold text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Monthly Allowance Target ({preferredCurrency})</label>
                  <input
                    type="number"
                    value={monthlyAllowance}
                    onChange={(e) => setMonthlyAllowance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs font-bold text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Budget Alert Threshold (%)</label>
                  <select
                    value={budgetWarningThreshold}
                    onChange={(e) => setBudgetWarningThreshold(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="70">70% of Daily Budget</option>
                    <option value="80">80% of Daily Budget (Default)</option>
                    <option value="90">90% of Daily Budget</option>
                    <option value="100">100% of Daily Budget</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Default Payment Method</label>
                  <select
                    value={defaultPaymentMethod}
                    onChange={(e) => setDefaultPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424] focus:outline-none focus:border-[#630D16]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="GCash / E-Wallet">GCash / E-Wallet</option>
                    <option value="Debit / Bank">Debit / Bank</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* 8. DATA & BACKUP */}
          {activeTab === 'storage' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <HardDrive className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Data Backup, Portability & Storage Engine</h3>
              </div>

              <p className="text-xs text-[#8C8279] leading-relaxed">
                Your data is strictly yours. Create full personal JSON backups, preview incoming backup contents with detailed record breakdown, and choose merge (non-destructive) or replace mode safely.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#8C8279]">Persistent Storage Status</span>
                    {isPersisted ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Protected / Permanent
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        Best-Effort Storage
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8C8279] leading-relaxed">
                    When persistent, the browser guarantees never to delete your Arleigh OS database during low disk storage cleanup.
                  </p>
                  <button
                    type="button"
                    onClick={handleRequestPersistent}
                    className="mt-1 px-3 py-1.5 rounded-lg bg-[#630D16]/10 hover:bg-[#630D16]/20 text-[#630D16] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Verify / Lock Permanent Storage
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-2">
                  <span className="text-xs font-semibold text-[#8C8279]">Storage Space Allocated</span>
                  <p className="text-xl font-bold text-[#2D2424]">
                    {storageUsage} MB <span className="text-xs font-normal text-[#8C8279]">/ {storageQuota} MB quota</span>
                  </p>
                  <p className="text-xs text-[#8C8279]">
                    All photos, notes, journals, spreadsheets, and tasks are stored locally on your device in high-speed IndexedDB.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsBackupModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] transition-all shadow-xs cursor-pointer flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Open Full Backup & Restore Manager</span>
                </button>
              </div>
            </div>
          )}

          {/* 9. PRIVACY & OFFLINE */}
          {activeTab === 'privacy' && (
            <div className="bg-white rounded-3xl p-6 border border-[#E5E1DA] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E5E1DA]">
                <ShieldCheck className="w-4 h-4 text-[#630D16]" />
                <h3 className="font-bold text-base text-[#2D2424]">Privacy, Offline Mode & Security</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-1.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-[#2D2424]">Zero Third-Party Trackers</h4>
                  <p className="text-[11px] text-[#8C8279]">
                    No external advertising, behavioral analytics, or telemetry scripts are loaded into Arleigh OS.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-1.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                    <HardDrive className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-[#2D2424]">Local-First Architecture</h4>
                  <p className="text-[11px] text-[#8C8279]">
                    All student records live securely in your browser's IndexedDB engine, operational with zero internet.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-1.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                    <Lock className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-[#2D2424]">User Data Ownership</h4>
                  <p className="text-[11px] text-[#8C8279]">
                    Export your complete database to portable JSON format anytime with zero lock-in.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Save Bar */}
          <div className="pt-2 flex items-center justify-between">
            <p className="text-xs text-[#8C8279]">
              Changes are saved locally to IndexedDB immediately upon saving.
            </p>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Backup & Restore Modal */}
        <BackupRestoreModal
          isOpen={isBackupModalOpen}
          onClose={() => setIsBackupModalOpen(false)}
          onRestoreComplete={onRefresh}
        />

        {/* First Run / Setup Wizard Modal */}
        <FirstRunSetupModal
          isOpen={isOnboardingModalOpen}
          initialProfile={userProfile}
          onSave={async (updates) => {
            if (!userProfile) return;
            await db.userProfile.put({
              ...userProfile,
              ...updates,
              updatedAt: new Date().toISOString(),
            });
            onRefresh?.();
          }}
          onClose={() => setIsOnboardingModalOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
};
