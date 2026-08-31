import React from 'react';
import {
  LayoutDashboard,
  Bot,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Target,
  BookOpen,
  PiggyBank,
  FileText,
  Paperclip,
  BarChart3,
  Settings,
  Sparkles,
  X,
  Plus,
  ChevronRight,
  Database,
} from 'lucide-react';
import type { SectorTab } from '../types';

interface NavigationProps {
  activeSector: SectorTab;
  onSelectSector?: (sector: SectorTab) => void;
  onNavigate?: (sector: SectorTab) => void;
  pendingTasksCount?: number;
  todayEventsCount?: number;
  customIcon?: string;
  customAppIcon?: string;
  onOpenQuickAdd?: (defaultType?: string) => void;
}

export const navigationItems: {
  id: SectorTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'tasks' | 'calendar';
  isSpecial?: boolean;
}[] = [
  { id: 'home', label: 'Home', description: 'Overview & Today', icon: LayoutDashboard },
  { id: 'squirrel', label: 'Squirrel', description: 'AI Buddy & Voice Assistant', icon: Bot, isSpecial: true },
  { id: 'calendar', label: 'Schedule', description: 'Timetable & Events', icon: CalendarDays, badgeKey: 'calendar' },
  { id: 'tasks', label: 'Tasks', description: 'Homework & Assignments', icon: CheckSquare, badgeKey: 'tasks' },
  { id: 'projects', label: 'Projects', description: 'Milestones & Research', icon: FolderKanban },
  { id: 'goals', label: 'Goals', description: 'Academic & Personal Targets', icon: Target },
  { id: 'journal', label: 'Journal', description: 'Daily Reflection & Thoughts', icon: BookOpen },
  { id: 'save-arleigh', label: 'Save Arleigh', description: 'Allowance, Budget & Expenses', icon: PiggyBank },
  { id: 'notes', label: 'Notes', description: 'Study Notes & Guides', icon: FileText },
  { id: 'files', label: 'Files', description: 'Documents & Spreadsheets', icon: Paperclip },
  { id: 'analytics', label: 'Analytics', description: 'Data Center & Charts', icon: BarChart3 },
  { id: 'settings', label: 'Settings', description: 'Preferences & System Data', icon: Settings },
];

export const DesktopSidebar: React.FC<NavigationProps> = ({
  activeSector,
  onSelectSector,
  onNavigate,
  pendingTasksCount = 0,
  todayEventsCount = 0,
  customIcon,
  customAppIcon,
}) => {
  const handleSelect = (sec: SectorTab) => {
    if (onSelectSector) onSelectSector(sec);
    if (onNavigate) onNavigate(sec);
  };

  const iconSrc = customIcon || customAppIcon;

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-[#630D16] text-white h-screen sticky top-0 shrink-0 z-30 select-none shadow-xl border-r border-[#4D0A11]">
      {/* Brand Header */}
      <div className="p-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-10 h-10 bg-[#FAF9F6] rounded-xl flex items-center justify-center font-bold text-[#630D16] text-xl shadow-md shrink-0 overflow-hidden">
          {iconSrc ? (
            <img src={iconSrc} alt="Arleigh OS" className="w-full h-full object-cover" />
          ) : (
            <span className="font-serif font-bold text-xl">A</span>
          )}
        </div>
        <div className="overflow-hidden">
          <h1 className="text-white font-semibold text-lg tracking-wider leading-tight">
            ARLEIGH OS
          </h1>
          <p className="text-[#E0B0B0] text-[10px] uppercase tracking-widest font-medium">
            Natural Tones
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1 scrollbar-thin">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSector === item.id;
          let badgeCount = 0;
          if (item.badgeKey === 'tasks') badgeCount = pendingTasksCount;
          if (item.badgeKey === 'calendar') badgeCount = todayEventsCount;

          return (
            <button
              key={item.id}
              id={`nav-btn-${item.id}`}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-white text-[#630D16] font-bold shadow-xs'
                  : 'text-[#E0B0B0] hover:bg-white/10 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-transform ${
                    isActive ? 'text-[#630D16]' : 'text-[#E0B0B0]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>

              {item.isSpecial && !isActive && (
                <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-white">
                  <Sparkles className="w-2.5 h-2.5 text-[#F7E7CE]" /> AI
                </span>
              )}

              {badgeCount > 0 && !item.isSpecial && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isActive ? 'bg-[#630D16] text-white' : 'bg-white/20 text-white'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer System Status */}
      <div className="p-4 border-t border-white/10 bg-[#540B13]/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          <span className="text-[#E0B0B0] text-[11px] font-medium">Local-First Engine</span>
        </div>
        <span className="text-white/60 text-[10px] font-mono">v3.2</span>
      </div>
    </aside>
  );
};

export const MobileBottomBar: React.FC<
  NavigationProps & { onOpenDrawer: () => void }
> = ({
  activeSector,
  onSelectSector,
  onNavigate,
  onOpenDrawer,
  pendingTasksCount = 0,
}) => {
  const handleSelect = (sec: SectorTab) => {
    if (onSelectSector) onSelectSector(sec);
    if (onNavigate) onNavigate(sec);
  };

  const primaryTabs: { id: SectorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'squirrel', label: 'Squirrel', icon: Bot },
    { id: 'calendar', label: 'Schedule', icon: CalendarDays },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E5E1DA] px-3 py-1.5 flex items-center justify-around shadow-lg">
      {primaryTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeSector === tab.id;
        const isSquirrel = tab.id === 'squirrel';

        return (
          <button
            key={tab.id}
            id={`mob-nav-${tab.id}`}
            onClick={() => handleSelect(tab.id)}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer relative ${
              isActive ? 'text-[#630D16] font-bold' : 'text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-transform ${
                isActive
                  ? isSquirrel
                    ? 'bg-[#630D16] text-[#FAF9F6] scale-110 shadow-xs'
                    : 'bg-[#630D16]/10 text-[#630D16]'
                  : isSquirrel
                  ? 'bg-amber-100/60 text-[#630D16]'
                  : ''
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight truncate">{tab.label}</span>
            {tab.id === 'tasks' && pendingTasksCount > 0 && !isActive && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-[#630D16]" />
            )}
          </button>
        );
      })}

      {/* All Sectors Drawer Button */}
      <button
        type="button"
        id="mob-nav-all-sectors-drawer"
        onClick={onOpenDrawer}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
          !primaryTabs.some((t) => t.id === activeSector)
            ? 'text-[#630D16] font-bold'
            : 'text-[#8C8279] hover:text-[#2D2424]'
        }`}
      >
        <div
          className={`p-1.5 rounded-xl ${
            !primaryTabs.some((t) => t.id === activeSector) ? 'bg-[#630D16]/10 text-[#630D16]' : ''
          }`}
        >
          <FolderKanban className="w-5 h-5" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight font-semibold">More (All)</span>
      </button>
    </nav>
  );
};

export const MobileDrawer: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  activeSector: SectorTab;
  onSelectSector?: (sec: SectorTab) => void;
  onNavigate?: (sec: SectorTab) => void;
  pendingTasksCount?: number;
  todayEventsCount?: number;
  onOpenQuickAdd?: () => void;
}> = ({
  isOpen,
  onClose,
  activeSector,
  onSelectSector,
  onNavigate,
  pendingTasksCount = 0,
  todayEventsCount = 0,
  onOpenQuickAdd,
}) => {
  const handleSelect = (sec: SectorTab) => {
    if (onSelectSector) onSelectSector(sec);
    if (onNavigate) onNavigate(sec);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden animate-in fade-in duration-150">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />

      {/* Drawer Content */}
      <div className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-[#630D16] text-white shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
        {/* Drawer Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-[#630D16] font-bold flex items-center justify-center text-lg font-serif">
              A
            </div>
            <div>
              <h3 className="font-bold text-sm text-white leading-tight">ARLEIGH OS</h3>
              <p className="text-[10px] text-[#E0B0B0] uppercase tracking-wider">All 12 Sectors</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sectors List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5 scrollbar-thin">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSector === item.id;
            let badgeCount = 0;
            if (item.badgeKey === 'tasks') badgeCount = pendingTasksCount;
            if (item.badgeKey === 'calendar') badgeCount = todayEventsCount;

            return (
              <button
                key={item.id}
                onClick={() => {
                  handleSelect(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-white text-[#630D16] font-bold shadow-md'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isActive ? 'bg-[#630D16]/10 text-[#630D16]' : 'bg-white/10 text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${isActive ? 'text-[#630D16]' : 'text-white'}`}>
                      {item.label}
                    </p>
                    <p className={`text-[10px] ${isActive ? 'text-[#8C8279]' : 'text-[#E0B0B0]'}`}>
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {badgeCount > 0 && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-[#630D16] text-white' : 'bg-white/20 text-white'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                  <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-[#630D16]' : 'text-white/40'}`} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Add CTA in Drawer */}
        <div className="p-4 border-t border-white/10 bg-[#540B13]/60 space-y-2">
          {onOpenQuickAdd && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickAdd();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white text-[#630D16] font-bold text-xs shadow-xs hover:bg-[#FAF9F6] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Quick Add Record</span>
            </button>
          )}

          <div className="flex items-center justify-between text-[11px] text-[#E0B0B0] pt-1">
            <span className="flex items-center gap-1">
              <Database className="w-3 h-3" />
              <span>IndexedDB Protected</span>
            </span>
            <span>All 12 Sectors Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};
