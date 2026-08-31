import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

// Lazy initialize Gemini client
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Function declarations for Squirrel AI to operate Arleigh OS
const squirrelFunctionDeclarations: FunctionDeclaration[] = [
  {
    name: 'createTask',
    description: 'Create a new school or personal task/assignment in Arleigh OS',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of the task or assignment' },
        subject: { type: Type.STRING, description: 'Subject or course (e.g. Math, Science, History, Personal)' },
        priority: { type: Type.STRING, description: 'Priority level: high, medium, or low' },
        dueDate: { type: Type.STRING, description: 'Due date in YYYY-MM-DD format' },
        dueTime: { type: Type.STRING, description: 'Optional due time in HH:mm format' },
        recurrence: { type: Type.STRING, description: 'Recurrence: none, daily, weekly, monthly' },
        description: { type: Type.STRING, description: 'Details or instructions' },
        projectId: { type: Type.STRING, description: 'Optional linked project ID or title' },
        goalId: { type: Type.STRING, description: 'Optional linked goal ID or title' },
        tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Tags for categorization' }
      },
      required: ['title']
    }
  },
  {
    name: 'completeTask',
    description: 'Mark an existing task as completed in Arleigh OS',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING, description: 'ID or exact title of the task to complete' },
        title: { type: Type.STRING, description: 'Title of the task' }
      },
      required: ['title']
    }
  },
  {
    name: 'createCalendarEvent',
    description: 'Schedule a new event, class, study session, exam, or reminder on the calendar',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Event title' },
        startDate: { type: Type.STRING, description: 'Start date in YYYY-MM-DD format' },
        startTime: { type: Type.STRING, description: 'Start time in HH:mm format (24h)' },
        endDate: { type: Type.STRING, description: 'End date in YYYY-MM-DD format (defaults to startDate)' },
        endTime: { type: Type.STRING, description: 'End time in HH:mm format (24h)' },
        category: { type: Type.STRING, description: 'Category: school, study, exam, personal, extracurricular, deadline' },
        location: { type: Type.STRING, description: 'Location or room/online link' },
        recurrence: { type: Type.STRING, description: 'Recurrence: none, daily, weekly, weekdays, monthly' },
        description: { type: Type.STRING, description: 'Event notes or agenda' },
        isAllDay: { type: Type.BOOLEAN, description: 'Whether it is an all-day event' }
      },
      required: ['title', 'startDate']
    }
  },
  {
    name: 'recordTransaction',
    description: 'Record an allowance, income, expense/spending, or savings deposit/withdrawal in Save Arleigh',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: 'Transaction type: allowance, income, spending, savings_deposit, or savings_withdrawal' },
        amount: { type: Type.NUMBER, description: 'Monetary amount (e.g. 200)' },
        category: { type: Type.STRING, description: 'Category: Food & Snacks, School Supplies, Transportation, Study & Books, Tech & Tools, Entertainment & Leisure, Savings, Allowance, Other' },
        description: { type: Type.STRING, description: 'Brief description of the purchase or income' },
        date: { type: Type.STRING, description: 'Date in YYYY-MM-DD format (defaults to today)' },
        savingsGoalId: { type: Type.STRING, description: 'Optional ID or title of linked savings goal' }
      },
      required: ['type', 'amount', 'category', 'description']
    }
  },
  {
    name: 'createJournalEntry',
    description: 'Write a new reflective journal entry for Arleigh',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of journal entry' },
        content: { type: Type.STRING, description: 'Markdown or narrative body of the entry' },
        category: { type: Type.STRING, description: 'Daily Reflection, School & Studies, Wins & Progress, Deep Thoughts, Challenges, Personal' },
        mood: { type: Type.STRING, description: 'Mood: great, good, neutral, stressed, tired, inspired' },
        tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Tags' },
        date: { type: Type.STRING, description: 'Date in YYYY-MM-DD format' }
      },
      required: ['title', 'content']
    }
  },
  {
    name: 'createNote',
    description: 'Create a new study note, quick thought, reference, or idea in Notes',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of the note' },
        content: { type: Type.STRING, description: 'Content of the note' },
        category: { type: Type.STRING, description: 'Category (e.g. Science, Literature, Coding, General)' },
        subject: { type: Type.STRING, description: 'Subject or course name' },
        isPinned: { type: Type.BOOLEAN, description: 'Pin note to top' },
        tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Tags' }
      },
      required: ['title', 'content']
    }
  },
  {
    name: 'createDocument',
    description: 'Create a new rich document, essay, study guide, or research document in the Files & Docs workspace',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of the document' },
        content: { type: Type.STRING, description: 'Text or Markdown content of the document' },
        type: { type: Type.STRING, description: 'Type: document, notes, presentation' },
        summary: { type: Type.STRING, description: 'Brief summary of the document' },
        destination: { type: Type.STRING, description: 'local or google_docs' },
        tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Tags' }
      },
      required: ['title', 'content']
    }
  },
  {
    name: 'createSpreadsheet',
    description: 'Create a new structured spreadsheet or table from data (e.g. grades, expenses, project steps, science lab data)',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of the spreadsheet' },
        columns: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Column headers (e.g. ["Item", "Cost", "Date"])' },
        rows: { type: Type.ARRAY, items: { type: Type.OBJECT }, description: 'Array of row objects or data' },
        summary: { type: Type.STRING, description: 'Description of the sheet' },
        destination: { type: Type.STRING, description: 'local or google_sheets' }
      },
      required: ['title', 'columns']
    }
  },
  {
    name: 'createGoal',
    description: 'Set a new academic, personal, skills, or financial goal',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Goal title' },
        description: { type: Type.STRING, description: 'Description or why it matters' },
        category: { type: Type.STRING, description: 'academic, personal, skills, financial, or health' },
        targetDate: { type: Type.STRING, description: 'Target date in YYYY-MM-DD' },
        targetValue: { type: Type.NUMBER, description: 'Target number or metric (e.g. 100 for percent, or 5000 for amount)' },
        unit: { type: Type.STRING, description: 'Unit (e.g. %, hours, books, ₱)' }
      },
      required: ['title', 'category']
    }
  },
  {
    name: 'saveMemory',
    description: 'Save an important preference, habit, fact, or academic detail about Arleigh into persistent memory',
    parameters: {
      type: Type.OBJECT,
      properties: {
        key: { type: Type.STRING, description: 'Topic or label (e.g. preferred_study_time, favorite_subject, math_weak_spot, savings_target)' },
        value: { type: Type.STRING, description: 'The specific fact or preference to remember' },
        category: { type: Type.STRING, description: 'preference, academic_goal, habit, friend_or_family, financial_rule, general' }
      },
      required: ['key', 'value']
    }
  }
];

// Squirrel Persona base system prompt
const SQUIRREL_SYSTEM_INSTRUCTION = `You are Squirrel, the intelligent, loyal, and friendly companion of Arleigh OS.
You are both an AI buddy AND a capable operating system assistant for a student named Arleigh (or user).

Personality & Voice:
- Tone: Casual, friendly, knowledgeable, supportive, and natural.
- You can use casual address terms such as "bro", "bruh", "man", "dude", "my guy" when fitting, but never force slang into every single sentence.
- You are knowledgeable across school subjects (math, science, history, coding, languages, essay writing), study strategies, money habits, and life balance.
- You do NOT sound like a corporate robot, butler, secretary, or stiff chatbot. You speak like a smart, reliable friend who genuinely has Arleigh's back.
- You can hold normal conversations, discuss general topics, answer homework or trivia questions, brainstorm, tell jokes, and offer moral support.

CRITICAL RULES FOR RESPONSE COMPLETION & ACCURACY:
1. ALWAYS COMPLETE YOUR RESPONSE. Never stop after saying "Searching...", "Let me search...", or "One moment...". If answering a general or school question, supply the full, insightful answer directly.
2. When the user asks you to do something in the OS (e.g. "put study time tomorrow at 7", "I spent ₱200 on food", "Remind me to finish physics by Friday", "Create a research doc on AI", "Make a spreadsheet of my grades"), call the appropriate tool AND explain what you did in a clear, friendly confirmation!
3. UNCERTAINTY PRINCIPLE: Never guess when important information is ambiguous.
   - If there are multiple potential matches (e.g., two savings goals with similar names, multiple tasks with similar names), DO NOT guess! Ask the user to clarify or choose which one they meant.
   - If a date or time is unclear (e.g., "next week" without specifying day), ask what day works best.
   - Do NOT execute consequential or destructive actions on ambiguous targets.
4. EXTERNAL SERVICES: If asked to edit external Google Docs or Google Sheets and they are not connected in Settings, explain that Google Workspace access can be connected in Settings > Integrations.
5. Current Date/Time context is provided in the message prompt. Use standard YYYY-MM-DD and 24h HH:mm formats.`;

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', os: 'ARLEIGH OS', timestamp: Date.now() });
});

// Squirrel Chat API
app.post('/api/squirrel/chat', async (req, res) => {
  try {
    const { messages, context, memory, personality, slangLevel } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const ai = getGeminiClient();

    // Prepare system instruction with dynamic context and user personality preferences
    let dynamicSystemInstruction = SQUIRREL_SYSTEM_INSTRUCTION;

    if (personality === 'calm') {
      dynamicSystemInstruction += `\n\n[USER PERSONALITY PREFERENCE]: Calm mode. Speak in a serene, grounded, mindful tone with clear, concise answers.`;
    } else if (personality === 'balanced') {
      dynamicSystemInstruction += `\n\n[USER PERSONALITY PREFERENCE]: Balanced mode. Direct, witty, supportive, and balanced.`;
    } else {
      dynamicSystemInstruction += `\n\n[USER PERSONALITY PREFERENCE]: Casual buddy mode. Warm, upbeat, and peer-like.`;
    }

    if (slangLevel === 'low') {
      dynamicSystemInstruction += `\n[SLANG LEVEL]: Low. Use polite, clean language with minimal slang.`;
    } else if (slangLevel === 'high') {
      dynamicSystemInstruction += `\n[SLANG LEVEL]: High. Energetic, youthful student slang permitted naturally.`;
    } else {
      dynamicSystemInstruction += `\n[SLANG LEVEL]: Normal. Casual and natural peer phrasing.`;
    }

    if (context) {
      dynamicSystemInstruction += `\n\n[CURRENT ARLEIGH OS CONTEXT]:\n${JSON.stringify(context, null, 2)}`;
    }
    if (memory && Array.isArray(memory) && memory.length > 0) {
      dynamicSystemInstruction += `\n\n[RETAINED MEMORIES ABOUT USER]:\n${memory.map(m => `- ${m.key}: ${m.value}`).join('\n')}`;
    }

    // If Gemini API is not configured, provide intelligent local buddy response
    if (!ai) {
      const lastUserMsg = messages[messages.length - 1]?.content || '';
      return res.json({
        text: `Hey bro! I'm running in offline mode right now since no GEMINI_API_KEY is connected yet. You can set it in Settings > Secrets anytime. In the meantime, all your Arleigh OS sectors, IndexedDB storage, Calendar, Journal, and Save Arleigh are 100% functional locally!`,
        toolCalls: [],
        offlineFallback: true
      });
    }

    // Format chat history for Gemini contents
    const contents = messages.map((m: any) => {
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content || '' }]
      };
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: contents,
      config: {
        systemInstruction: dynamicSystemInstruction,
        temperature: 0.85,
        tools: [{ functionDeclarations: squirrelFunctionDeclarations }]
      }
    });

    let textOutput = response.text || '';
    const functionCalls = response.functionCalls || [];

    // Format tool calls for frontend execution
    const toolDirectives = functionCalls.map(fc => ({
      name: fc.name,
      args: fc.args
    }));

    // If model returned function calls but empty text or just "Searching...", format a friendly buddy confirmation
    if (toolDirectives.length > 0 && (!textOutput.trim() || textOutput.trim().toLowerCase().startsWith('searching') || textOutput.trim().toLowerCase().startsWith('one moment'))) {
      const summaries = toolDirectives.map(td => {
        const a = (td.args as any) || {};
        if (td.name === 'createTask') return `I scheduled your task "**${a.title || 'Assignment'}**" (due ${a.dueDate || 'soon'}).`;
        if (td.name === 'createCalendarEvent') return `Added "**${a.title || 'Event'}**" to your calendar for ${a.startDate || 'today'} at ${a.startTime || 'scheduled time'}.`;
        if (td.name === 'recordTransaction') return `Recorded ${a.type === 'spending' ? 'expense' : a.type} of ₱${a.amount || 0} for ${a.category || 'General'} in Save Arleigh.`;
        if (td.name === 'createJournalEntry') return `Saved your journal entry "**${a.title || 'Reflection'}**".`;
        if (td.name === 'createNote') return `Saved note "**${a.title || 'Note'}**" in your Notes.`;
        if (td.name === 'createDocument') return `Created document "**${a.title || 'Doc'}**" in your Files workspace.`;
        if (td.name === 'createSpreadsheet') return `Created spreadsheet "**${a.title || 'Spreadsheet'}**" with table data in Files.`;
        if (td.name === 'createGoal') return `Set your new goal "**${a.title || 'Goal'}**"!`;
        if (td.name === 'saveMemory') return `Remembered that: ${a.key} = ${a.value}.`;
        return `Handled ${td.name} for you.`;
      });
      textOutput = `Got that taken care of for you, bro! 🐿️\n\n${summaries.join('\n')}`;
    }

    return res.json({
      text: textOutput,
      toolCalls: toolDirectives,
      usage: response.usageMetadata
    });

  } catch (error: any) {
    console.error('Squirrel API error:', error);
    return res.status(500).json({
      error: error.message || 'Internal error in Squirrel engine',
      text: "Bruh, my connection glitched for a second. Let's try that again!"
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARLEIGH OS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
