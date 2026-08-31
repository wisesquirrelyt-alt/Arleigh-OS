import Dexie, { type Table } from 'dexie';
import type {
  Task,
  CalendarEvent,
  Project,
  Goal,
  JournalEntry,
  SaveArleighTransaction,
  SavingsGoal,
  BudgetCategory,
  Note,
  StoredPhoto,
  AppDocument,
  SquirrelMessage,
  SquirrelMemory,
  SyncQueueItem,
  UserProfile,
  BackupPreviewData,
} from '../types';

export class ArleighDatabase extends Dexie {
  tasks!: Table<Task, string>;
  calendarEvents!: Table<CalendarEvent, string>;
  projects!: Table<Project, string>;
  goals!: Table<Goal, string>;
  journalEntries!: Table<JournalEntry, string>;
  transactions!: Table<SaveArleighTransaction, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  budgetCategories!: Table<BudgetCategory, string>;
  budgetLimits!: Table<BudgetCategory, string>;
  notes!: Table<Note, string>;
  documents!: Table<AppDocument, string>;
  storedPhotos!: Table<StoredPhoto, string>;
  photos!: Table<StoredPhoto, string>;
  squirrelMessages!: Table<SquirrelMessage, string>;
  squirrelMemory!: Table<SquirrelMemory, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  userProfile!: Table<UserProfile, string>;

  constructor() {
    super('ArleighOS_Database');

    // Database Schema Version 1
    this.version(1).stores({
      tasks: 'id, dueDate, subject, priority, status, completed, projectId, goalId, createdAt, updatedAt, deletedAt',
      calendarEvents: 'id, startDate, endDate, category, relatedTaskId, relatedProjectId, createdAt, updatedAt, deletedAt',
      projects: 'id, status, subject, dueDate, priority, goalId, createdAt, updatedAt, deletedAt',
      goals: 'id, category, status, targetDate, createdAt, updatedAt, deletedAt',
      journalEntries: 'id, date, mood, category, isPinned, createdAt, updatedAt, deletedAt',
      transactions: 'id, type, category, date, paymentMethod, savingsGoalId, createdAt, updatedAt, deletedAt',
      savingsGoals: 'id, targetDate, isCompleted, category, createdAt, updatedAt, deletedAt',
      budgetCategories: 'id, category, period, createdAt, updatedAt, deletedAt',
      budgetLimits: 'id, category, period, createdAt, updatedAt, deletedAt',
      notes: 'id, category, subject, isPinned, relatedProjectId, createdAt, updatedAt, deletedAt',
      documents: 'id, type, serviceProvider, projectId, noteId, taskId, isFavorite, createdAt, updatedAt, deletedAt',
      storedPhotos: 'id, entityType, entityId, createdAt, updatedAt, deletedAt',
      photos: 'id, entityType, entityId, createdAt, updatedAt, deletedAt',
      squirrelMessages: 'id, role, timestamp',
      squirrelMemory: 'id, category, key, lastAccessed, createdAt, updatedAt, deletedAt',
      syncQueue: 'id, entity, action, timestamp',
      userProfile: 'id, studentName, updatedAt',
    });
  }
}

export const db = new ArleighDatabase();

// Request persistent storage so the browser does not evict data under storage pressure
export async function requestPersistentStorage(): Promise<{ persisted: boolean; quota?: number; usage?: number }> {
  try {
    let isPersisted = false;
    if (navigator.storage && navigator.storage.persist) {
      isPersisted = await navigator.storage.persist();
    }
    let estimateData: { quota?: number; usage?: number } = {};
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      estimateData = { quota: est.quota, usage: est.usage };
    }
    return { persisted: isPersisted, ...estimateData };
  } catch (error) {
    console.warn('Storage persistence request error:', error);
    return { persisted: false };
  }
}

// Generate standard UUID
export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Initialize user profile safely without overwriting existing data
export async function getOrCreateUserProfile(): Promise<UserProfile> {
  const existing = await db.userProfile.get('main_profile');
  if (existing) {
    return existing;
  }
  const defaultProfile: UserProfile = {
    id: 'main_profile',
    studentName: 'Arleigh',
    gradeLevel: 'Student',
    school: 'Arleigh Academy / High School',
    preferredCurrency: '₱',
    monthlyAllowance: 2000,
    themePreference: 'maroon',
    bio: 'Dedicated student aiming for academic excellence and balanced living with Squirrel.',
    updatedAt: new Date().toISOString(),
  };
  await db.userProfile.put(defaultProfile);
  return defaultProfile;
}

// Queue offline change
export async function queueMutation(entity: string, action: 'create' | 'update' | 'delete', data: any) {
  try {
    const queueItem: SyncQueueItem = {
      id: generateUUID(),
      entity,
      action,
      data,
      timestamp: Date.now(),
      retries: 0,
    };
    await db.syncQueue.add(queueItem);
  } catch (e) {
    console.warn('Failed to queue sync mutation:', e);
  }
}

// Helper: Compress and store photo in IndexedDB
export async function storeImageFile(
  file: File,
  entityType: 'journal' | 'note' | 'transaction' | 'profile' | 'file',
  entityId?: string,
  caption?: string
): Promise<StoredPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const rawDataUrl = e.target?.result as string;
        
        // Compress image using canvas
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1400;
          const MAX_HEIGHT = 1400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
          }
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

          // Generate small thumbnail for fast rendering
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = 180;
          thumbCanvas.height = 180;
          const thumbCtx = thumbCanvas.getContext('2d');
          if (thumbCtx) {
            const minDim = Math.min(img.width, img.height);
            const sx = (img.width - minDim) / 2;
            const sy = (img.height - minDim) / 2;
            thumbCtx.drawImage(img, sx, sy, minDim, minDim, 0, 0, 180, 180);
          }
          const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.7);

          const photoRecord: StoredPhoto = {
            id: generateUUID(),
            dataUrl: compressedDataUrl,
            thumbnailDataUrl: thumbDataUrl,
            fileName: file.name,
            mimeType: file.type || 'image/jpeg',
            size: Math.round(compressedDataUrl.length * 0.75),
            caption: caption || file.name,
            entityType,
            entityId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            syncState: 'synced',
          };

          await db.storedPhotos.put(photoRecord);
          resolve(photoRecord);
        };
        img.onerror = () => reject(new Error('Failed to load image for compression'));
        img.src = rawDataUrl;
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// Comprehensive JSON Backup Export
export async function exportDatabaseBackup(includePhotos: boolean = true): Promise<string> {
  const photos = includePhotos ? await db.storedPhotos.toArray() : [];
  const backup = {
    app: 'ARLEIGH OS',
    version: 1,
    exportedAt: new Date().toISOString(),
    includePhotos,
    profile: await db.userProfile.toArray(),
    tasks: await db.tasks.toArray(),
    calendarEvents: await db.calendarEvents.toArray(),
    projects: await db.projects.toArray(),
    goals: await db.goals.toArray(),
    journalEntries: await db.journalEntries.toArray(),
    transactions: await db.transactions.toArray(),
    savingsGoals: await db.savingsGoals.toArray(),
    budgetCategories: await db.budgetCategories.toArray(),
    notes: await db.notes.toArray(),
    documents: await db.documents.toArray(),
    storedPhotos: photos,
    squirrelMessages: await db.squirrelMessages.toArray(),
    squirrelMemory: await db.squirrelMemory.toArray(),
  };
  return JSON.stringify(backup, null, 2);
}

// Inspect backup before importing to show safe preview
export function inspectBackupFile(jsonString: string): { valid: boolean; error?: string; preview?: BackupPreviewData } {
  try {
    const data = JSON.parse(jsonString);
    if (!data.app || data.app !== 'ARLEIGH OS') {
      return { valid: false, error: 'Invalid file. This does not appear to be an official Arleigh OS backup.' };
    }

    const counts = {
      tasks: data.tasks?.length || 0,
      calendarEvents: data.calendarEvents?.length || 0,
      projects: data.projects?.length || 0,
      goals: data.goals?.length || 0,
      journalEntries: data.journalEntries?.length || 0,
      transactions: data.transactions?.length || 0,
      savingsGoals: data.savingsGoals?.length || 0,
      budgetCategories: data.budgetCategories?.length || 0,
      notes: data.notes?.length || 0,
      documents: data.documents?.length || 0,
      photos: data.storedPhotos?.length || 0,
      squirrelMemories: data.squirrelMemory?.length || 0,
    };

    const totalEstimatedSizeKB = Math.round(jsonString.length / 1024);

    return {
      valid: true,
      preview: {
        app: data.app,
        version: data.version || 1,
        exportedAt: data.exportedAt || 'Unknown Date',
        counts,
        totalEstimatedSizeKB,
      },
    };
  } catch (e: any) {
    return { valid: false, error: 'Failed to parse JSON backup file: ' + (e.message || 'Syntax error') };
  }
}

// Restore / Import Database from JSON with option to Merge (non-destructive) or Replace
export async function importDatabaseBackup(
  jsonString: string,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{ success: boolean; message: string }> {
  try {
    const data = JSON.parse(jsonString);
    if (!data.app || data.app !== 'ARLEIGH OS') {
      return { success: false, message: 'Invalid backup file format for Arleigh OS' };
    }

    await db.transaction('rw', [
      db.userProfile,
      db.tasks,
      db.calendarEvents,
      db.projects,
      db.goals,
      db.journalEntries,
      db.transactions,
      db.savingsGoals,
      db.budgetCategories,
      db.notes,
      db.documents,
      db.storedPhotos,
      db.squirrelMessages,
      db.squirrelMemory,
    ], async () => {
      if (mode === 'replace') {
        // Clear existing tables first if user explicitly selected replace
        await Promise.all([
          db.userProfile.clear(),
          db.tasks.clear(),
          db.calendarEvents.clear(),
          db.projects.clear(),
          db.goals.clear(),
          db.journalEntries.clear(),
          db.transactions.clear(),
          db.savingsGoals.clear(),
          db.budgetCategories.clear(),
          db.notes.clear(),
          db.documents.clear(),
          db.storedPhotos.clear(),
          db.squirrelMessages.clear(),
          db.squirrelMemory.clear(),
        ]);
      }

      if (data.profile?.length) await db.userProfile.bulkPut(data.profile);
      if (data.tasks?.length) await db.tasks.bulkPut(data.tasks);
      if (data.calendarEvents?.length) await db.calendarEvents.bulkPut(data.calendarEvents);
      if (data.projects?.length) await db.projects.bulkPut(data.projects);
      if (data.goals?.length) await db.goals.bulkPut(data.goals);
      if (data.journalEntries?.length) await db.journalEntries.bulkPut(data.journalEntries);
      if (data.transactions?.length) await db.transactions.bulkPut(data.transactions);
      if (data.savingsGoals?.length) await db.savingsGoals.bulkPut(data.savingsGoals);
      if (data.budgetCategories?.length) await db.budgetCategories.bulkPut(data.budgetCategories);
      if (data.notes?.length) await db.notes.bulkPut(data.notes);
      if (data.documents?.length) await db.documents.bulkPut(data.documents);
      if (data.storedPhotos?.length) await db.storedPhotos.bulkPut(data.storedPhotos);
      if (data.squirrelMessages?.length) await db.squirrelMessages.bulkPut(data.squirrelMessages);
      if (data.squirrelMemory?.length) await db.squirrelMemory.bulkPut(data.squirrelMemory);
    });

    return {
      success: true,
      message: mode === 'replace' ? 'Database completely restored from backup!' : 'Backup records safely merged into existing database!',
    };
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to parse and import backup' };
  }
}

// Helper to undo a created entity by ID
export async function undoEntityCreation(entityType: string, entityId: string): Promise<boolean> {
  try {
    switch (entityType) {
      case 'task':
        await db.tasks.delete(entityId);
        break;
      case 'calendar':
        await db.calendarEvents.delete(entityId);
        break;
      case 'transaction':
        await db.transactions.delete(entityId);
        break;
      case 'journal':
        await db.journalEntries.delete(entityId);
        break;
      case 'note':
        await db.notes.delete(entityId);
        break;
      case 'document':
        await db.documents.delete(entityId);
        break;
      case 'goal':
        await db.goals.delete(entityId);
        break;
      case 'memory':
        await db.squirrelMemory.delete(entityId);
        break;
      default:
        return false;
    }
    return true;
  } catch (err) {
    console.error(`Failed to undo entity ${entityType} ${entityId}:`, err);
    return false;
  }
}

export async function exportDatabaseJSON(): Promise<string> {
  return exportDatabaseBackup();
}

export async function importDatabaseJSON(jsonString: string): Promise<{ success: boolean; error?: string }> {
  const res = await importDatabaseBackup(jsonString, 'merge');
  return { success: res.success, error: res.message };
}
