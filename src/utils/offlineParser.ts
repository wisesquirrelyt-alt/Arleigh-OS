import { db, generateUUID } from '../db';
import type { Task, CalendarEvent, SaveArleighTransaction, AppDocument, UserProfile, SectorTab } from '../types';

export interface CommandParseResult {
  type: 'navigate' | 'task' | 'calendar' | 'transaction' | 'document' | 'search' | 'spending_calc' | 'message';
  targetSector?: SectorTab;
  searchQuery?: string;
  summary: string;
  actionExecuted?: boolean;
  createdEntityId?: string;
  payload?: any;
}

export async function parseAndExecuteOfflineCommand(
  rawInput: string,
  userProfile?: UserProfile
): Promise<CommandParseResult> {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const currency = userProfile?.preferredCurrency || '₱';

  // 1. Navigation Commands
  if (lower.startsWith('open ') || lower.startsWith('go to ') || lower.startsWith('show ')) {
    if (lower.includes('task') || lower.includes('todo') || lower.includes('assignment')) {
      return { type: 'navigate', targetSector: 'tasks', summary: 'Opening Academic Tasks' };
    }
    if (lower.includes('cal') || lower.includes('schedule') || lower.includes('timetable')) {
      return { type: 'navigate', targetSector: 'calendar', summary: 'Opening Interactive Calendar' };
    }
    if (lower.includes('journal') || lower.includes('diary') || lower.includes('reflection')) {
      return { type: 'navigate', targetSector: 'journal', summary: 'Opening Journal & Reflections' };
    }
    if (lower.includes('save') || lower.includes('money') || lower.includes('finance') || lower.includes('spend')) {
      return { type: 'navigate', targetSector: 'save-arleigh', summary: 'Opening Save Arleigh Finance' };
    }
    if (lower.includes('note')) {
      return { type: 'navigate', targetSector: 'notes', summary: 'Opening Study Notes' };
    }
    if (lower.includes('project')) {
      return { type: 'navigate', targetSector: 'projects', summary: 'Opening Projects & Milestones' };
    }
    if (lower.includes('goal')) {
      return { type: 'navigate', targetSector: 'goals', summary: 'Opening Long-Term Goals' };
    }
    if (lower.includes('file') || lower.includes('doc') || lower.includes('sheet') || lower.includes('photo') || lower.includes('gallery') || lower.includes('media')) {
      return { type: 'navigate', targetSector: 'files', summary: 'Opening Files & Document Workspace' };
    }
    if (lower.includes('analytic') || lower.includes('stat') || lower.includes('metric') || lower.includes('data')) {
      return { type: 'navigate', targetSector: 'analytics', summary: 'Opening Analytics Data Center' };
    }
    if (lower.includes('setting') || lower.includes('backup') || lower.includes('config')) {
      return { type: 'navigate', targetSector: 'settings', summary: 'Opening OS Settings' };
    }
    if (lower.includes('squirrel') || lower.includes('chat') || lower.includes('bot')) {
      return { type: 'navigate', targetSector: 'squirrel', summary: 'Opening Squirrel Companion' };
    }
    if (lower.includes('home') || lower.includes('dashboard') || lower.includes('today')) {
      return { type: 'navigate', targetSector: 'home', summary: 'Opening Home Dashboard' };
    }
  }

  // 2. Document & Spreadsheet commands
  if (lower.startsWith('create doc') || lower.startsWith('new doc') || lower.startsWith('create document') || lower.includes('research doc')) {
    const title = input.replace(/^(create doc|new doc|create document|write doc)\s+(about|on|for)?/i, '').trim() || 'Research Document';
    const newDoc: AppDocument = {
      id: generateUUID(),
      title,
      type: 'document',
      content: `# ${title}\n\nCreated with Squirrel on ${todayStr}.\n\n## Overview\nAdd your research notes and summary here.`,
      serviceProvider: 'local',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      syncState: 'synced',
    };
    await db.documents.put(newDoc);
    return {
      type: 'document',
      actionExecuted: true,
      createdEntityId: newDoc.id,
      summary: `Created document: "${newDoc.title}" in Files workspace!`,
      payload: newDoc,
    };
  }

  if (lower.startsWith('create spreadsheet') || lower.startsWith('new spreadsheet') || lower.startsWith('make a table') || lower.startsWith('make a spreadsheet')) {
    const title = input.replace(/^(create spreadsheet|new spreadsheet|make a table|make a spreadsheet)\s+(of|for|about)?/i, '').trim() || 'New Spreadsheet';
    const sampleTableData = JSON.stringify({
      columns: ['Item / Subject', 'Category', 'Target / Score', 'Status'],
      rows: [
        { 'Item / Subject': 'Sample Row 1', Category: 'Academic', 'Target / Score': '95', Status: 'In Progress' },
        { 'Item / Subject': 'Sample Row 2', Category: 'Personal', 'Target / Score': '100', Status: 'Completed' }
      ]
    });
    const newSheet: AppDocument = {
      id: generateUUID(),
      title,
      type: 'spreadsheet',
      content: sampleTableData,
      serviceProvider: 'local',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      syncState: 'synced',
    };
    await db.documents.put(newSheet);
    return {
      type: 'document',
      actionExecuted: true,
      createdEntityId: newSheet.id,
      summary: `Created spreadsheet: "${newSheet.title}" in Files workspace!`,
      payload: newSheet,
    };
  }

  // 2. Spending inquiry: "How much did I spend this week?" / "What did I spend today?"
  if (lower.includes('how much') && (lower.includes('spend') || lower.includes('spent') || lower.includes('money'))) {
    const allTx = await db.transactions.toArray();
    let totalSpend = 0;
    const isThisWeek = lower.includes('week');
    const isToday = lower.includes('today');

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysStr = sevenDaysAgo.toISOString().split('T')[0];

    allTx.forEach((tx) => {
      if (tx.type === 'spending') {
        if (isToday && tx.date === todayStr) {
          totalSpend += tx.amount;
        } else if (isThisWeek && tx.date >= sevenDaysStr) {
          totalSpend += tx.amount;
        } else if (!isToday && !isThisWeek) {
          totalSpend += tx.amount;
        }
      }
    });

    const timeframe = isToday ? 'today' : isThisWeek ? 'over the last 7 days' : 'in total recorded';
    return {
      type: 'spending_calc',
      summary: `You spent ${currency}${totalSpend.toLocaleString()} ${timeframe}.`,
      payload: { totalSpend, timeframe },
    };
  }

  // 3. Direct Search Command: "Find my agriculture notes" / "Search physics"
  if (lower.startsWith('find ') || lower.startsWith('search ') || lower.startsWith('lookup ')) {
    const query = input.replace(/^(find|search|lookup)\s+(my\s+)?/i, '').trim();
    return {
      type: 'search',
      searchQuery: query,
      summary: `Searching for "${query}" across all OS sectors...`,
    };
  }

  // 4. Quick Add Task: "Add task finish biology essay tomorrow" / "Task: review calculus"
  if (lower.startsWith('add task ') || lower.startsWith('task: ') || lower.startsWith('new task ')) {
    const taskContent = input.replace(/^(add task|task:|new task)\s+/i, '').trim();
    
    // Check for subject or priority or date hints
    let priority: 'high' | 'medium' | 'low' = 'medium';
    if (lower.includes('urgent') || lower.includes('high priority')) priority = 'high';
    if (lower.includes('low priority')) priority = 'low';

    let dueDate = todayStr;
    if (lower.includes('tomorrow')) {
      const tmrw = new Date();
      tmrw.setDate(tmrw.getDate() + 1);
      dueDate = tmrw.toISOString().split('T')[0];
    }

    const newTask: Task = {
      id: generateUUID(),
      title: taskContent,
      priority,
      status: 'todo',
      dueDate,
      completed: false,
      tags: ['QuickAdd'],
      checklist: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncState: 'synced',
    };

    await db.tasks.put(newTask);
    return {
      type: 'task',
      actionExecuted: true,
      createdEntityId: newTask.id,
      summary: `Created task: "${newTask.title}" (Due ${newTask.dueDate})`,
      payload: newTask,
    };
  }

  // 5. Quick Schedule Calendar Event: "Schedule study math tomorrow at 19:00"
  if (lower.startsWith('schedule ') || lower.startsWith('add event ') || lower.startsWith('event: ')) {
    const eventContent = input.replace(/^(schedule|add event|event:)\s+/i, '').trim();

    let startDate = todayStr;
    if (lower.includes('tomorrow')) {
      const tmrw = new Date();
      tmrw.setDate(tmrw.getDate() + 1);
      startDate = tmrw.toISOString().split('T')[0];
    }

    // Attempt time match (e.g. 7pm, 19:00, 3:30)
    let startTime = '14:00';
    const timeMatch = input.match(/(\d{1,2})(:(\d{2}))?\s*(am|pm)?/i);
    if (timeMatch) {
      let hour = parseInt(timeMatch[1], 10);
      const min = timeMatch[3] ? timeMatch[3] : '00';
      const meridian = timeMatch[4]?.toLowerCase();
      if (meridian === 'pm' && hour < 12) hour += 12;
      if (meridian === 'am' && hour === 12) hour = 0;
      startTime = `${hour.toString().padStart(2, '0')}:${min}`;
    }

    const newEvent: CalendarEvent = {
      id: generateUUID(),
      title: eventContent,
      startDate,
      endDate: startDate,
      startTime,
      isAllDay: false,
      category: lower.includes('study') ? 'study' : lower.includes('exam') ? 'exam' : 'school',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncState: 'synced',
    };

    await db.calendarEvents.put(newEvent);
    return {
      type: 'calendar',
      actionExecuted: true,
      createdEntityId: newEvent.id,
      summary: `Scheduled event "${newEvent.title}" on ${newEvent.startDate} at ${newEvent.startTime}`,
      payload: newEvent,
    };
  }

  // 6. Quick Expense / Income: "Spent 150 on snacks" / "Add expense 200 lunch" / "Allowance 500"
  const spendMatch = input.match(/(?:spent|spend|add expense|expense)\s+(\d+(?:\.\d+)?)\s*(?:on|for)?\s*(.*)/i);
  if (spendMatch) {
    const amount = parseFloat(spendMatch[1]);
    const desc = spendMatch[2]?.trim() || 'Quick Expense';

    const newTx: SaveArleighTransaction = {
      id: generateUUID(),
      type: 'spending',
      amount,
      category: 'Food & Snacks',
      description: desc,
      date: todayStr,
      paymentMethod: 'Cash',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncState: 'synced',
    };

    await db.transactions.put(newTx);
    return {
      type: 'transaction',
      actionExecuted: true,
      createdEntityId: newTx.id,
      summary: `Recorded expense: ${currency}${amount} for "${desc}"`,
      payload: newTx,
    };
  }

  // Default fallback: search query across all records
  return {
    type: 'search',
    searchQuery: input,
    summary: `Searching "${input}"...`,
  };
}
