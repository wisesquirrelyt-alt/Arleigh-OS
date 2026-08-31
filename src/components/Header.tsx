import React, { useState, useEffect } from 'react';
import {
  Plus,
  Bot,
  Search,
  Wifi,
  WifiOff,
  Database,
  Menu,
  Sparkles,
  Calendar,
  CheckCircle2,
  Mic,
} from 'lucide-react';
import type { SectorTab, UserProfile } from '../types';
import { requestPersistentStorage } from '../db';

interface HeaderProps {
  activeSector: SectorTab;
  userProfile?: UserProfile | null;
  onOpenQuickAdd: (defaultType?: string) => void;
  onOpenSquirrel?: () => void;
  onOpenVoice?: () => void;
  onOpenSearch?: () => void;
  onOpenDrawer?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  isOnline?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeSector,
  userProfile,
  onOpenQuickAdd,
  onOpenSquirrel,
  onOpenVoice,
  onOpenSearch,
  onOpenDrawer,
  searchQuery = '',
  onSearchChange,
  isOnline: propIsOnline,
}) => {
  const [isOnline, setIsOnline] = useState(propIsOnline !== undefined ? propIsOnline : navigator.onLine);
  const [storagePersisted, setStoragePersisted] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check storage persistence
    requestPersistentStorage().then((res) => {
      setStoragePersisted(res.persisted);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const getSectorTitle = (sec: SectorTab) => {
    switch (sec) {
      case 'home':
        return 'Today & Overview';
      case 'squirrel':
        return 'Squirrel AI Buddy';
      case 'calendar':
        return 'Schedule & Calendar';
      case 'tasks':
        return 'Tasks & Homework';
      case 'projects':
        return 'Projects & Assignments';
      case 'goals':
        return 'Student Goals';
      case 'journal':
        return 'Personal Journal';
      case 'save-arleigh':
        return 'Save Arleigh — Finances';
      case 'notes':
        return 'Study Notes';
      case 'files':
        return 'Files & Media';
      case 'analytics':
        return 'Academic & Habits Analytics';
      case 'settings':
        return 'Settings & System Data';
      default:
        return 'Arleigh OS';
    }
  };

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E1DA] px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Sector Title */}
      <div className="flex items-center gap-3.5">
        {onOpenDrawer && (
          <button
            type="button"
            onClick={onOpenDrawer}
            className="lg:hidden p-2 rounded-xl text-[#630D16] hover:bg-[#630D16]/10 transition-colors cursor-pointer"
            aria-label="Open Sectors Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div>
          <p className="text-[11px] text-[#8C8279] uppercase tracking-widest font-medium">
            {todayFormatted}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#2D2424] leading-tight">
            {getSectorTitle(activeSector)}
          </h2>
        </div>
      </div>

      {/* Right: Quick Search + Storage Status + Voice Mic + Quick Add + Student Avatar */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global Search Input (visible on md+) */}
        {onSearchChange ? (
          <div className="hidden md:flex items-center relative">
            <Search className="w-4 h-4 text-[#8C8279] absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search OS (Ctrl+K)..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-48 lg:w-60 pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#E5E1DA] bg-white text-[#2D2424] placeholder-[#8C8279] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
            />
          </div>
        ) : onOpenSearch ? (
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs rounded-xl border border-[#E5E1DA] bg-white text-[#8C8279] hover:text-[#2D2424] hover:border-[#630D16]/40 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#630D16]" />
            <span>Search OS (Ctrl+K)...</span>
          </button>
        ) : null}

        {/* Persistence & Online Indicators */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-[#E5E1DA] text-[11px] text-[#8C8279]">
          {isOnline ? (
            <span className="flex items-center gap-1 text-emerald-700 font-medium" title="Online & Synced">
              <Wifi className="w-3 h-3 text-emerald-600" />
              <span className="hidden xl:inline">Online</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-amber-700 font-medium" title="Offline Mode (Dexie Active)">
              <WifiOff className="w-3 h-3 text-amber-600" />
              <span className="hidden xl:inline">Offline</span>
            </span>
          )}
          <span className="text-[#E5E1DA]">•</span>
          <span
            className="flex items-center gap-1 text-[#630D16] font-medium"
            title={storagePersisted ? 'IndexedDB Persistent Storage active' : 'IndexedDB active'}
          >
            <Database className="w-3 h-3" />
            <span className="hidden xl:inline">{storagePersisted ? 'Persisted' : 'IndexedDB'}</span>
          </span>
        </div>

        {/* Voice Activation Button */}
        {onOpenVoice && (
          <button
            type="button"
            id="header-voice-mic-btn"
            onClick={onOpenVoice}
            title="Voice Control / Speak to Squirrel"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E5E1DA] text-[#630D16] hover:bg-[#630D16]/5 hover:border-[#630D16]/40 transition-all shadow-2xs cursor-pointer active:scale-95"
          >
            <Mic className="w-4 h-4 text-[#630D16]" />
            <span className="hidden sm:inline">Voice</span>
          </button>
        )}

        {/* Quick Add Button */}
        <button
          type="button"
          id="header-quick-add-btn"
          onClick={() => onOpenQuickAdd()}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add</span>
        </button>

        {/* Student Avatar / Profile */}
        <div className="flex items-center pl-1">
          <div className="w-9 h-9 bg-[#E5E1DA] rounded-full border-2 border-[#630D16] flex items-center justify-center text-sm font-semibold text-[#630D16] shadow-xs">
            {userProfile?.studentName ? userProfile.studentName.charAt(0).toUpperCase() : 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};
