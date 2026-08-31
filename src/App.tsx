/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Search,
  Plus,
  CheckSquare,
  Calendar,
  BookOpen,
  PiggyBank,
  FileText,
  Target,
  FolderKanban,
  X,
  Sparkles,
  Bell,
} from 'lucide-react';
import { db, requestPersistentStorage } from './db';
import type {
  SectorTab,
  Task,
  CalendarEvent,
  JournalEntry,
  SaveArleighTransaction,
  SavingsGoal,
  BudgetCategory,
  Project,
  Goal,
  Note,
  UserProfile,
} from './types';

// Core Sector Components
import { Header } from './components/Header';
import { DesktopSidebar, MobileBottomBar, MobileDrawer } from './components/Navigation';
import { QuickAddModal } from './components/QuickAddModal';
import { HomeSector } from './components/HomeSector';
import { SquirrelSector } from './components/SquirrelSector';
import { CalendarSector } from './components/CalendarSector';
import { TasksSector } from './components/TasksSector';
import { ProjectsSector } from './components/ProjectsSector';
import { GoalsSector } from './components/GoalsSector';
import { JournalSector } from './components/JournalSector';
import { SaveArleighSector } from './components/SaveArleighSector';
import { NotesSector } from './components/NotesSector';
import { FilesSector } from './components/FilesSector';
import { AnalyticsSector } from './components/AnalyticsSector';
import { SettingsSector } from './components/SettingsSector';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { FirstRunSetupModal } from './components/FirstRunSetupModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { checkUpcomingReminders, requestNotificationPermission } from './utils/notifications';

export default function App() {
  const [activeSector, setActiveSector] = useState<SectorTab>('home');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddType, setQuickAddType] = useState<string>('task');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [activeReminderAlert, setActiveReminderAlert] = useState<{ id: string; title: string; timeText: string } | null>(null);

  // Reactive Live Queries from Dexie.js (Primary offline-first database)
  const userProfile = useLiveQuery(async () => {
    const profile = await db.userProfile.get('default_user');
    return profile;
  });

  const tasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const events = useLiveQuery(() => db.calendarEvents.toArray(), []) || [];
  const journalEntries = useLiveQuery(() => db.journalEntries.reverse().sortBy('date'), []) || [];
  const transactions = useLiveQuery(() => db.transactions.reverse().sortBy('date'), []) || [];
  const savingsGoals = useLiveQuery(() => db.savingsGoals.toArray(), []) || [];
  const budgetLimits = useLiveQuery(() => db.budgetLimits.toArray(), []) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const goals = useLiveQuery(() => db.goals.toArray(), []) || [];
  const notes = useLiveQuery(() => db.notes.toArray(), []) || [];

  // Request browser persistent storage on load
  useEffect(() => {
    requestPersistentStorage();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Keyboard shortcut for Quick Search / Command Palette (Ctrl+K or Cmd+K)
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Notifications & Reminders background loop (Runs every 30 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      if (events.length > 0 || tasks.length > 0) {
        const reminders = checkUpcomingReminders(events, tasks);
        if (reminders.length > 0) {
          setActiveReminderAlert(reminders[0]);
        }
      }
    }, 30000);

    // Initial check
    if (events.length > 0 || tasks.length > 0) {
      const reminders = checkUpcomingReminders(events, tasks);
      if (reminders.length > 0) {
        setActiveReminderAlert(reminders[0]);
      }
    }

    return () => clearInterval(interval);
  }, [events, tasks]);

  // Update dynamic favicon if customAppIcon exists
  useEffect(() => {
    if (userProfile?.customAppIcon) {
      const link = (document.querySelector("link[rel*='icon']") || document.createElement('link')) as HTMLLinkElement;
      link.type = 'image/png';
      link.rel = 'shortcut icon';
      link.href = userProfile.customAppIcon;
      document.getElementsByTagName('head')[0].appendChild(link);
    }
  }, [userProfile?.customAppIcon]);

  const handleOpenQuickAdd = (defaultType = 'task') => {
    setQuickAddType(defaultType);
    setIsQuickAddOpen(true);
  };

  const handleToggleTask = async (taskId: string) => {
    const task = await db.tasks.get(taskId);
    if (!task) return;
    const newCompleted = !task.completed;
    const now = new Date().toISOString();
    await db.tasks.put({
      ...task,
      completed: newCompleted,
      status: newCompleted ? 'completed' : 'todo',
      completedAt: newCompleted ? now : null,
      updatedAt: now,
    });
  };

  const handleSaveOnboarding = async (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    await db.userProfile.put({
      ...userProfile,
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    // Request notification permission during onboarding
    requestNotificationPermission();
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2D2424] flex flex-col font-sans selection:bg-[#630D16]/20 selection:text-[#630D16]">
      {/* Active Reminder Toast */}
      {activeReminderAlert && (
        <div className="fixed top-4 right-4 z-50 bg-[#630D16] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-white/20 animate-in slide-in-from-top-4 duration-200">
          <Bell className="w-4 h-4 text-[#F7E7CE] shrink-0 animate-bounce" />
          <div className="text-xs">
            <span className="font-bold">{activeReminderAlert.title}</span>
            <span className="opacity-90 ml-1">({activeReminderAlert.timeText})</span>
          </div>
          <button
            onClick={() => setActiveReminderAlert(null)}
            className="p-1 text-white/70 hover:text-white rounded-lg cursor-pointer ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <Header
        activeSector={activeSector}
        userProfile={userProfile}
        onOpenQuickAdd={() => handleOpenQuickAdd('task')}
        onOpenVoice={() => setIsVoiceModalOpen(true)}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onOpenSearch={() => setIsCommandPaletteOpen(true)}
        isOnline={isOnline}
      />

      {/* Main OS Body: Sidebar + Dynamic Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Left Sidebar */}
        <DesktopSidebar
          activeSector={activeSector}
          onNavigate={(sector) => setActiveSector(sector)}
          onOpenQuickAdd={() => handleOpenQuickAdd('task')}
          customAppIcon={userProfile?.customAppIcon}
        />

        {/* Dynamic Workspace Container wrapped in ErrorBoundary */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          <ErrorBoundary sectorName={activeSector}>
            {activeSector === 'home' && (
              <HomeSector
                userProfile={userProfile}
                tasks={tasks}
                events={events}
                transactions={transactions}
                goals={goals}
                journalEntries={journalEntries}
                onNavigate={(sector) => setActiveSector(sector)}
                onOpenQuickAdd={handleOpenQuickAdd}
                onToggleTask={handleToggleTask}
              />
            )}

            {activeSector === 'squirrel' && (
              <SquirrelSector
                userProfile={userProfile}
                onRefreshData={() => {}}
              />
            )}

            {activeSector === 'calendar' && (
              <CalendarSector
                events={events}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'tasks' && (
              <TasksSector
                tasks={tasks}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'projects' && (
              <ProjectsSector
                projects={projects}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'goals' && (
              <GoalsSector
                goals={goals}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'journal' && (
              <JournalSector
                entries={journalEntries}
                userProfile={userProfile}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'save-arleigh' && (
              <SaveArleighSector
                transactions={transactions}
                savingsGoals={savingsGoals}
                budgetLimits={budgetLimits}
                userProfile={userProfile}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'notes' && (
              <NotesSector
                notes={notes}
                onRefresh={() => {}}
              />
            )}

            {activeSector === 'files' && (
              <FilesSector />
            )}

            {activeSector === 'analytics' && (
              <AnalyticsSector
                tasks={tasks}
                events={events}
                journalEntries={journalEntries}
                transactions={transactions}
                goals={goals}
                userProfile={userProfile}
              />
            )}

            {activeSector === 'settings' && (
              <SettingsSector
                userProfile={userProfile}
                onRefresh={() => {}}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomBar
        activeSector={activeSector}
        onNavigate={(sector) => setActiveSector(sector)}
        onOpenQuickAdd={() => handleOpenQuickAdd('task')}
        onOpenDrawer={() => setIsDrawerOpen(true)}
      />

      {/* Mobile Full Sectors Drawer */}
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeSector={activeSector}
        onNavigate={(sector) => {
          setActiveSector(sector);
          setIsDrawerOpen(false);
        }}
        onOpenQuickAdd={() => {
          handleOpenQuickAdd('task');
          setIsDrawerOpen(false);
        }}
      />

      {/* Squirrel Voice Assistant Interactive Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        userProfile={userProfile}
        onNavigateSector={(sector) => setActiveSector(sector)}
      />

      {/* Quick Add Universal Modal */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        defaultType={quickAddType}
        currencySymbol={userProfile?.preferredCurrency || '₱'}
      />

      {/* Global Fast Command & Search Palette Modal */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={(sec) => setActiveSector(sec)}
        tasks={tasks}
        events={events}
        notes={notes}
        journalEntries={journalEntries}
        goals={goals}
        projects={projects}
        transactions={transactions}
        userProfile={userProfile}
      />

      {/* First Run Onboarding Modal */}
      {userProfile && userProfile.hasCompletedOnboarding === false && (
        <FirstRunSetupModal
          initialProfile={userProfile}
          onSave={handleSaveOnboarding}
          onClose={() => handleSaveOnboarding({ hasCompletedOnboarding: true })}
        />
      )}
    </div>
  );
}
