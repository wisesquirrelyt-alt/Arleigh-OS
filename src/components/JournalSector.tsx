import React, { useState } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Pin,
  Calendar,
  Sparkles,
  Trash2,
  Edit2,
  Tag,
  Smile,
  Frown,
  Meh,
  Sun,
  Flame,
  Moon,
  ChevronRight,
  Filter,
  Camera,
  X,
  Bot,
  RefreshCw,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { JournalEntry, MoodType, UserProfile } from '../types';
import { PhotoUploader } from './PhotoUploader';

interface JournalSectorProps {
  entries: JournalEntry[];
  userProfile?: UserProfile;
  onRefresh?: () => void;
}

export const JournalSector: React.FC<JournalSectorProps> = ({ entries, userProfile, onRefresh }) => {
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(
    entries.length > 0 ? entries[0] : null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMood, setSelectedMood] = useState<string>('all');
  const [isSquirrelReflecting, setIsSquirrelReflecting] = useState(false);

  // Form State for Create / Edit
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(
    new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
  );
  const [mood, setMood] = useState<MoodType>('good');
  const [category, setCategory] = useState('Daily Reflection');
  const [tagsText, setTagsText] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [weather, setWeather] = useState('Sunny ☀️');

  const categories = [
    'Daily Reflection',
    'School & Studies',
    'Wins & Progress',
    'Deep Thoughts',
    'Challenges',
    'Personal',
  ];

  const moods: { id: MoodType; label: string; icon: string; color: string }[] = [
    { id: 'great', label: 'Great', icon: '🌟', color: 'bg-emerald-100 text-emerald-800' },
    { id: 'good', label: 'Good', icon: '😊', color: 'bg-blue-100 text-blue-800' },
    { id: 'neutral', label: 'Neutral', icon: '😐', color: 'bg-stone-100 text-stone-800' },
    { id: 'inspired', label: 'Inspired', icon: '💡', color: 'bg-amber-100 text-amber-800' },
    { id: 'tired', label: 'Tired', icon: '😴', color: 'bg-indigo-100 text-indigo-800' },
    { id: 'stressed', label: 'Stressed', icon: '😓', color: 'bg-rose-100 text-rose-800' },
  ];

  const filteredEntries = entries.filter((e) => {
    if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
    if (selectedMood !== 'all' && e.mood !== selectedMood) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = e.title.toLowerCase().includes(q);
      const matchBody = e.content.toLowerCase().includes(q);
      const matchTags = e.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchBody && !matchTags) return false;
    }
    return true;
  });

  const handleStartNew = () => {
    setSelectedEntry(null);
    setTitle('');
    setContent('');
    setDate(new Date().toISOString().split('T')[0]);
    setTime(new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()));
    setMood('good');
    setCategory('Daily Reflection');
    setTagsText('');
    setIsPinned(false);
    setPhotoIds([]);
    setWeather('Sunny ☀️');
    setIsEditing(true);
  };

  const handleStartEdit = (entry: JournalEntry) => {
    setSelectedEntry(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setDate(entry.date);
    setTime(entry.time || '12:00');
    setMood(entry.mood);
    setCategory(entry.category);
    setTagsText((entry.tags || []).join(', '));
    setIsPinned(entry.isPinned);
    setPhotoIds(entry.photoIds || []);
    setWeather(entry.weather || 'Sunny ☀️');
    setIsEditing(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    const now = new Date().toISOString();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const entryData: JournalEntry = {
      id: selectedEntry ? selectedEntry.id : generateUUID(),
      title: title.trim() || 'Untitled Journal Entry',
      content: content.trim(),
      date,
      time,
      mood,
      category,
      tags,
      isPinned,
      photoIds,
      weather,
      squirrelReflection: selectedEntry?.squirrelReflection,
      createdAt: selectedEntry ? selectedEntry.createdAt : now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.journalEntries.put(entryData);
    setSelectedEntry(entryData);
    setIsEditing(false);
    onRefresh?.();
  };

  const handleDeleteEntry = async (id: string) => {
    if (confirm('Delete this journal entry permanently?')) {
      await db.journalEntries.delete(id);
      setSelectedEntry(null);
      setIsEditing(false);
      onRefresh?.();
    }
  };

  const handleAskSquirrelReflection = async () => {
    if (!selectedEntry) return;
    setIsSquirrelReflecting(true);

    try {
      const prompt = `Bro, give me a short, friendly, and insightful reflection on this journal entry I wrote today titled "${selectedEntry.title}":\n\n"${selectedEntry.content}"\n\nKeep it supportive, natural, and helpful as my buddy Squirrel!`;
      
      const res = await fetch('/api/squirrel/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          context: {
            studentName: userProfile?.studentName || 'Arleigh',
            entryMood: selectedEntry.mood,
            entryCategory: selectedEntry.category,
          },
        }),
      });

      const data = await res.json();
      const reflectionText = data.text || "Proud of you for writing this down, bro! Keep up the momentum!";

      const updated = {
        ...selectedEntry,
        squirrelReflection: reflectionText,
        updatedAt: new Date().toISOString(),
      };
      await db.journalEntries.put(updated);
      setSelectedEntry(updated);
      onRefresh?.();
    } catch (err) {
      console.error('Failed to get Squirrel reflection:', err);
    } finally {
      setIsSquirrelReflecting(false);
    }
  };

  const getMoodBadge = (m: MoodType) => {
    const found = moods.find((item) => item.id === m);
    return found ? `${found.icon} ${found.label}` : m;
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Sector Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Personal Student Journal</h2>
            <p className="text-xs text-[#8C8279]">
              {entries.length} reflections recorded • Daily thoughts, wins, and study reflections
            </p>
          </div>
        </div>

        <button
          onClick={handleStartNew}
          className="px-4 py-2.5 rounded-xl bg-[#630D16] text-[#FAF9F6] text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Entry</span>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: History & Entry List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-4 border border-[#E5E1DA] shadow-xs space-y-3">
          {/* Search & Filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C8279] absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search reflections, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-[#E5E1DA] bg-white text-xs text-[#8C8279]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={selectedMood}
                onChange={(e) => setSelectedMood(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-[#E5E1DA] bg-white text-xs text-[#8C8279]"
              >
                <option value="all">All Moods</option>
                {moods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.icon} {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Entries Feed */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                <BookOpen className="w-6 h-6 mx-auto mb-1.5 opacity-40 text-[#630D16]" />
                <p>No journal entries found.</p>
              </div>
            ) : (
              filteredEntries.map((e) => {
                const isSelected = selectedEntry?.id === e.id && !isEditing;
                return (
                  <div
                    key={e.id}
                    onClick={() => {
                      setSelectedEntry(e);
                      setIsEditing(false);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#630D16]/10 border-[#630D16] shadow-xs'
                        : 'bg-[#FAF9F6] hover:bg-[#F2EFE9] border-[#E5E1DA]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8C8279] mb-1">
                      <span className="font-semibold text-[#630D16]">{e.date}</span>
                      <div className="flex items-center gap-1.5">
                        {e.isPinned && <Pin className="w-3 h-3 text-amber-600 fill-amber-600" />}
                        <span>{getMoodBadge(e.mood)}</span>
                      </div>
                    </div>
                    <h4 className="font-bold text-xs text-[#2D2424] line-clamp-1">{e.title}</h4>
                    <p className="text-xs text-[#8C8279] line-clamp-2 mt-1 leading-relaxed">{e.content}</p>
                    {e.photoIds && e.photoIds.length > 0 && (
                      <span className="inline-block text-[10px] text-[#630D16] font-medium mt-1">
                        📷 {e.photoIds.length} photos
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Full Reader / Editor Workspace (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-7 border border-[#E5E1DA] shadow-xs min-h-[500px]">
          {isEditing ? (
            /* EDITOR MODE */
            <form onSubmit={handleSaveEntry} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
                <h3 className="font-bold text-base text-[#2D2424]">
                  {selectedEntry ? 'Edit Reflection' : 'New Journal Entry'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] cursor-pointer shadow-xs transition-colors"
                  >
                    Save Entry
                  </button>
                </div>
              </div>

              {/* Title & Date Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Entry Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Breakthrough in Calculus, Productive Thursday..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm font-bold text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              {/* Mood & Category Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Mood</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {moods.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMood(m.id)}
                        className={`p-2 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          mood === m.id
                            ? 'bg-[#630D16] text-white border-[#630D16] shadow-xs font-bold'
                            : 'bg-[#FAF9F6] border-[#E5E1DA] text-[#8C8279] hover:bg-[#F2EFE9]'
                        }`}
                      >
                        <span>{m.icon}</span>
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Main Content Body */}
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Your Thoughts & Reflection</label>
                <textarea
                  rows={10}
                  required
                  placeholder="Pour your thoughts out... What did you accomplish? What challenged you? What are you grateful for?"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full p-4 rounded-2xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs sm:text-sm leading-relaxed text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
                />
              </div>

              {/* Photos Uploader */}
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Persistent Photos & Attachments</label>
                <PhotoUploader
                  photoIds={photoIds}
                  onChange={setPhotoIds}
                  entityType="journal"
                  entityId={selectedEntry?.id}
                  maxPhotos={6}
                />
              </div>

              {/* Pin & Tags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. math, exam, personal win"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                </div>
                <div className="flex items-center gap-2 self-end pb-2">
                  <input
                    type="checkbox"
                    id="pin-check"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="w-4 h-4 rounded text-[#630D16] cursor-pointer"
                  />
                  <label htmlFor="pin-check" className="text-xs font-semibold text-[#2D2424] cursor-pointer flex items-center gap-1">
                    <Pin className="w-3.5 h-3.5 text-amber-600" />
                    Pin this entry to highlights
                  </label>
                </div>
              </div>
            </form>
          ) : selectedEntry ? (
            /* READER VIEW */
            <div className="space-y-6">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#8C8279] mb-1">
                    <span className="font-bold text-[#630D16]">{selectedEntry.date}</span>
                    <span>•</span>
                    <span>{selectedEntry.time || 'Logged'}</span>
                    <span>•</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#630D16]/10 text-[#630D16] font-semibold text-[10px]">
                      {selectedEntry.category}
                    </span>
                  </div>
                  <h2 className="font-bold text-xl sm:text-2xl text-[#2D2424]">
                    {selectedEntry.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStartEdit(selectedEntry)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[#630D16] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteEntry(selectedEntry.id)}
                    className="p-2 rounded-xl text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    title="Delete Entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Mood & Weather Badge */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#E5E1DA] text-[#2D2424]">
                  Mood: {getMoodBadge(selectedEntry.mood)}
                </span>
                {selectedEntry.weather && (
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#FAF9F6] border border-[#E5E1DA] text-[#8C8279]">
                    {selectedEntry.weather}
                  </span>
                )}
              </div>

              {/* Entry Content Body */}
              <div className="prose prose-stone max-w-none text-[#2D2424] text-sm leading-relaxed whitespace-pre-wrap font-sans">
                {selectedEntry.content}
              </div>

              {/* Photos Gallery */}
              {selectedEntry.photoIds && selectedEntry.photoIds.length > 0 && (
                <div className="pt-4 border-t border-[#E5E1DA] space-y-2">
                  <h4 className="text-xs font-bold text-[#2D2424]">Attached Photos</h4>
                  <PhotoUploader
                    photoIds={selectedEntry.photoIds}
                    onChange={() => {}}
                    entityType="journal"
                    entityId={selectedEntry.id}
                  />
                </div>
              )}

              {/* Squirrel AI Reflection Block */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#630D16]/8 via-[#FAF9F6] to-[#630D16]/4 border border-[#E5E1DA] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#630D16] text-[#FAF9F6] flex items-center justify-center">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-bold text-xs text-[#2D2424]">Squirrel's Reflection</span>
                  </div>

                  <button
                    onClick={handleAskSquirrelReflection}
                    disabled={isSquirrelReflecting}
                    className="text-xs font-bold text-[#630D16] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {isSquirrelReflecting ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>{selectedEntry.squirrelReflection ? 'Re-reflect' : 'Ask Squirrel for Insight'}</span>
                  </button>
                </div>

                {selectedEntry.squirrelReflection ? (
                  <p className="text-xs text-[#2D2424] italic leading-relaxed">
                    "{selectedEntry.squirrelReflection}"
                  </p>
                ) : (
                  <p className="text-xs text-[#8C8279]">
                    Want a thoughtful take on this entry? Tap "Ask Squirrel for Insight" above.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-[#8C8279] space-y-3">
              <BookOpen className="w-10 h-10 mx-auto opacity-30 text-[#630D16]" />
              <p className="text-sm font-semibold text-[#2D2424]">Select an entry or start a new reflection</p>
              <button
                onClick={handleStartNew}
                className="px-4 py-2 rounded-xl bg-[#630D16] text-white font-semibold shadow-xs hover:bg-[#4D0A11]"
              >
                + Write New Entry
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
