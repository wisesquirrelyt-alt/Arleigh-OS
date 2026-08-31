export type SyncState = 'synced' | 'pending' | 'conflict';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  syncState?: SyncState;
}

export type SquirrelSlangLevel = 'low' | 'normal' | 'high';
export type SquirrelPersonality = 'casual' | 'balanced' | 'calm';
export type RecurrencePattern = 'none' | 'daily' | 'weekly' | 'weekdays' | 'monthly';

export interface UserProfile {
  id: string;
  studentName: string;
  nickname?: string;
  gradeLevel?: string;
  schoolOrGrade?: string;
  school?: string;
  timezone?: string;
  preferredCurrency: string;
  monthlyAllowance?: number;
  dailyBudget?: number;
  customAppIcon?: string; // base64 or URL if uploaded
  customAvatarUrl?: string;
  themePreference?: 'maroon' | 'academic' | 'midnight';
  theme?: string;
  layoutSpacing?: 'comfortable' | 'compact';
  animationsEnabled?: boolean;
  storagePersisted?: boolean;
  squirrelSlangLevel?: SquirrelSlangLevel;
  squirrelPersonality?: SquirrelPersonality;
  squirrelVoiceEnabled?: boolean;
  squirrelSpeechRate?: number; // 0.8 to 1.3
  squirrelSpeechPitch?: number; // 0.9 to 1.2
  squirrelAutoSpeak?: boolean;
  notificationsEnabled?: boolean;
  calendarRemindersEnabled?: boolean;
  taskDeadlinesEnabled?: boolean;
  savingsAlertsEnabled?: boolean;
  defaultCalendarView?: 'day' | 'week' | 'month' | 'timetable';
  weekStartDay?: 'sunday' | 'monday';
  defaultJournalCategory?: string;
  dailyJournalReminderTime?: string;
  defaultJournalMood?: string;
  budgetWarningThreshold?: number;
  defaultPaymentMethod?: string;
  reminderSound?: boolean;
  schoolStartHour?: string;
  schoolEndHour?: string;
  hasCompletedOnboarding?: boolean;
  connectedGoogleDocs?: boolean;
  connectedGoogleSheets?: boolean;
  googleAccountEmail?: string;
  bio?: string;
  updatedAt: string;
}

export type DocumentType = 'document' | 'spreadsheet' | 'notes' | 'presentation' | 'external_link';

export interface AppDocument extends BaseEntity {
  title: string;
  type: DocumentType;
  content: string; // Markdown / plain text or JSON string for table spreadsheet
  summary?: string;
  serviceProvider?: 'local' | 'google_docs' | 'google_sheets' | 'microsoft_office';
  externalUrl?: string;
  tags?: string[];
  projectId?: string;
  noteId?: string;
  taskId?: string;
  goalId?: string;
  isFavorite?: boolean;
}

export type PhotoAttachment = StoredPhoto;

export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export interface TaskChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task extends BaseEntity {
  title: string;
  description?: string;
  subject?: string;
  priority: Priority;
  status: TaskStatus;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  recurrence?: RecurrencePattern;
  completed: boolean;
  completedAt?: string | null;
  tags: string[];
  checklist: TaskChecklistItem[];
  projectId?: string;
  goalId?: string;
}

export type EventCategory = 'school' | 'study' | 'exam' | 'personal' | 'extracurricular' | 'deadline';

export interface CalendarEvent extends BaseEntity {
  title: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string;   // HH:mm
  isAllDay: boolean;
  category: EventCategory;
  location?: string;
  color?: string;
  recurrence?: RecurrencePattern;
  reminderMinutes?: number;
  relatedTaskId?: string;
  relatedProjectId?: string;
  subject?: string;
}

export type ProjectStatus = 'planning' | 'in_progress' | 'review' | 'completed';

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate?: string;
  completed: boolean;
}

export interface Project extends BaseEntity {
  title: string;
  description?: string;
  subject?: string;
  status: ProjectStatus;
  progress: number; // 0-100
  startDate?: string;
  dueDate?: string;
  color?: string;
  priority?: Priority;
  tags?: string[];
  milestones?: ProjectMilestone[];
  photoIds?: string[];
  goalId?: string;
}

export type GoalCategory = 'academic' | 'personal' | 'skills' | 'financial' | 'health';
export type GoalStatus = 'active' | 'achieved' | 'completed' | 'paused';

export interface GoalMilestone {
  id: string;
  title: string;
  target?: number;
  current?: number;
  completed: boolean;
}

export interface Goal extends BaseEntity {
  title: string;
  description?: string;
  category: GoalCategory;
  targetDate?: string;
  progress: number; // 0-100
  status: GoalStatus;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  milestones?: GoalMilestone[];
}

export type MoodType = 'great' | 'good' | 'neutral' | 'stressed' | 'tired' | 'inspired';

export interface JournalEntry extends BaseEntity {
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  mood: MoodType;
  category: string;
  tags: string[];
  isPinned: boolean;
  photoIds: string[];
  weather?: string;
  squirrelReflection?: string;
  goalId?: string;
  projectId?: string;
}

export type TransactionType = 'allowance' | 'income' | 'spending' | 'savings_deposit' | 'savings_withdrawal';

export interface SaveArleighTransaction extends BaseEntity {
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  paymentMethod: 'Cash' | 'E-Wallet' | 'Card' | 'Allowance' | 'Bank';
  savingsGoalId?: string;
  projectId?: string;
  recurrence?: RecurrencePattern;
  receiptPhotoId?: string;
  receiptPhotoIds?: string[];
}

export interface SavingsGoal extends BaseEntity {
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  category: string;
  icon?: string;
  color?: string;
  isCompleted: boolean;
  notes?: string;
}

export interface BudgetCategory extends BaseEntity {
  category: string;
  monthlyBudget: number;
  period: string; // YYYY-MM
}

export interface Note extends BaseEntity {
  title: string;
  content: string;
  category: string;
  subject?: string;
  isPinned: boolean;
  tags: string[];
  photoIds: string[];
  color?: string;
  relatedProjectId?: string;
  relatedGoalId?: string;
}

export interface StoredPhoto extends BaseEntity {
  dataUrl: string; // Base64 data URL
  thumbnailDataUrl?: string;
  fileName: string;
  mimeType: string;
  size: number;
  caption?: string;
  entityType: 'journal' | 'note' | 'transaction' | 'profile' | 'file';
  entityId?: string;
}

export interface SquirrelToolExecution {
  toolName: string;
  summary: string;
  args?: any;
  createdEntityId?: string;
  entityType?: 'task' | 'calendar' | 'transaction' | 'journal' | 'note' | 'goal' | 'memory' | 'document';
  isReversible?: boolean;
}

export interface SquirrelMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  toolCallsExecuted?: SquirrelToolExecution[];
  disambiguationOptions?: {
    prompt: string;
    choices: { id: string; label: string; action: string; payload: any }[];
  };
  isError?: boolean;
}

export interface SquirrelMemory extends BaseEntity {
  category: 'preference' | 'academic_goal' | 'habit' | 'friend_or_family' | 'financial_rule' | 'general';
  key: string;
  value: string;
  importance: number;
  lastAccessed: number;
}

export interface BackupPreviewData {
  app: string;
  version: number;
  exportedAt: string;
  counts: {
    tasks: number;
    calendarEvents: number;
    projects: number;
    goals: number;
    journalEntries: number;
    transactions: number;
    savingsGoals: number;
    budgetCategories: number;
    notes: number;
    photos: number;
    squirrelMemories: number;
  };
  totalEstimatedSizeKB: number;
}

export interface SyncQueueItem {
  id: string;
  entity: string;
  action: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
  retries: number;
}

export type SectorTab =
  | 'home'
  | 'squirrel'
  | 'calendar'
  | 'tasks'
  | 'projects'
  | 'goals'
  | 'journal'
  | 'save-arleigh'
  | 'notes'
  | 'files'
  | 'analytics'
  | 'settings';
