import React, { useState } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  Edit2,
  Pin,
  Search,
  BookOpen,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { Note } from '../types';
import { PhotoUploader } from './PhotoUploader';

interface NotesSectorProps {
  notes: Note[];
  onRefresh?: () => void;
}

export const NotesSector: React.FC<NotesSectorProps> = ({ notes, onRefresh }) => {
  const [selectedNote, setSelectedNote] = useState<Note | null>(
    notes.length > 0 ? notes[0] : null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subject, setSubject] = useState('General');
  const [category, setCategory] = useState('Study Notes');
  const [isPinned, setIsPinned] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>([]);

  const distinctSubjects = Array.from(
    new Set(notes.map((n) => n.subject).filter((s): s is string => !!s && s.trim().length > 0))
  );

  const filteredNotes = notes.filter((n) => {
    if (selectedSubject !== 'all' && n.subject !== selectedSubject) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = n.title.toLowerCase().includes(q);
      const matchContent = n.content.toLowerCase().includes(q);
      const matchSub = n.subject?.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchSub) return false;
    }
    return true;
  }).sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const handleStartNew = () => {
    setSelectedNote(null);
    setTitle('');
    setContent('');
    setSubject('General');
    setCategory('Study Notes');
    setIsPinned(false);
    setTagsText('');
    setPhotoIds([]);
    setIsEditing(true);
  };

  const handleStartEdit = (n: Note) => {
    setSelectedNote(n);
    setTitle(n.title);
    setContent(n.content);
    setSubject(n.subject || 'General');
    setCategory(n.category || 'Study Notes');
    setIsPinned(n.isPinned);
    setTagsText((n.tags || []).join(', '));
    setPhotoIds(n.photoIds || []);
    setIsEditing(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    const now = new Date().toISOString();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const noteData: Note = {
      id: selectedNote ? selectedNote.id : generateUUID(),
      title: title.trim() || 'Untitled Note',
      content: content.trim(),
      subject: subject.trim() || 'General',
      category: category.trim() || 'Study Notes',
      isPinned,
      tags,
      photoIds,
      createdAt: selectedNote ? selectedNote.createdAt : now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.notes.put(noteData);
    setSelectedNote(noteData);
    setIsEditing(false);
    onRefresh?.();
  };

  const handleDeleteNote = async (id: string) => {
    if (confirm('Delete this study note?')) {
      await db.notes.delete(id);
      setSelectedNote(null);
      setIsEditing(false);
      onRefresh?.();
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Study Notes & Formulas</h2>
            <p className="text-xs text-[#8C8279]">
              {notes.length} notes • Class lectures, summary sheets, formulas, and whiteboard captures
            </p>
          </div>
        </div>

        <button
          onClick={handleStartNew}
          className="px-4 py-2 rounded-xl bg-[#630D16] text-[#FAF9F6] text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Notes List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-4 border border-[#E5E1DA] shadow-xs space-y-3">
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C8279] absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search notes, formulas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424]"
              />
            </div>

            {distinctSubjects.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                <button
                  onClick={() => setSelectedSubject('all')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    selectedSubject === 'all'
                      ? 'bg-[#630D16] text-white font-semibold'
                      : 'bg-[#FAF9F6] text-[#8C8279]'
                  }`}
                >
                  All Subjects
                </button>
                {distinctSubjects.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubject(sub)}
                    className={`px-3 py-1 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                      selectedSubject === sub
                        ? 'bg-[#630D16] text-white font-semibold'
                        : 'bg-[#FAF9F6] text-[#8C8279]'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredNotes.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                <FileText className="w-6 h-6 mx-auto mb-1.5 opacity-40 text-[#630D16]" />
                <p>No notes found.</p>
              </div>
            ) : (
              filteredNotes.map((n) => {
                const isSelected = selectedNote?.id === n.id && !isEditing;
                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      setSelectedNote(n);
                      setIsEditing(false);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#630D16]/10 border-[#630D16] shadow-xs'
                        : 'bg-[#FAF9F6] hover:bg-[#F2EFE9] border-[#E5E1DA]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8C8279] mb-1">
                      <span className="font-semibold text-[#630D16]">{n.subject}</span>
                      {n.isPinned && <Pin className="w-3 h-3 text-amber-600 fill-amber-600" />}
                    </div>
                    <h4 className="font-bold text-xs text-[#2D2424] line-clamp-1">{n.title}</h4>
                    <p className="text-xs text-[#8C8279] line-clamp-2 mt-1 leading-relaxed">{n.content}</p>
                    {n.photoIds && n.photoIds.length > 0 && (
                      <span className="inline-block text-[10px] text-[#630D16] font-medium mt-1">
                        📷 {n.photoIds.length} attachments
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Note Viewer / Editor (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-7 border border-[#E5E1DA] shadow-xs min-h-[500px]">
          {isEditing ? (
            <form onSubmit={handleSaveNote} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
                <h3 className="font-bold text-base text-[#2D2424]">
                  {selectedNote ? 'Edit Study Note' : 'New Study Note'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] shadow-xs"
                  >
                    Save Note
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Note Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Organic Chemistry Reactions Summary"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Chemistry, Calculus"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Note Content / Formulas</label>
                <textarea
                  rows={10}
                  required
                  placeholder="Type notes, formulas, summary points..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full p-4 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs sm:text-sm leading-relaxed text-[#2D2424]"
                />
              </div>

              {/* Photo attachments */}
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Board / Formula Photos</label>
                <PhotoUploader
                  photoIds={photoIds}
                  onChange={setPhotoIds}
                  entityType="note"
                  entityId={selectedNote?.id}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="note-pin"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="w-4 h-4 rounded text-[#630D16]"
                  />
                  <label htmlFor="note-pin" className="text-xs font-semibold text-[#2D2424]">
                    Pin this note
                  </label>
                </div>
              </div>
            </form>
          ) : selectedNote ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#8C8279] mb-1">
                    <span className="font-bold text-[#630D16]">{selectedNote.subject}</span>
                    <span>•</span>
                    <span>Updated {new Date(selectedNote.updatedAt).toLocaleDateString()}</span>
                  </div>
                  <h2 className="font-bold text-xl text-[#2D2424]">{selectedNote.title}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStartEdit(selectedNote)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[#630D16] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteNote(selectedNote.id)}
                    className="p-2 rounded-xl text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="prose prose-stone max-w-none text-[#2D2424] text-sm leading-relaxed whitespace-pre-wrap font-sans">
                {selectedNote.content}
              </div>

              {selectedNote.photoIds && selectedNote.photoIds.length > 0 && (
                <div className="pt-4 border-t border-[#E5E1DA] space-y-2">
                  <h4 className="text-xs font-bold text-[#2D2424]">Attached Diagram Photos</h4>
                  <PhotoUploader
                    photoIds={selectedNote.photoIds}
                    onChange={() => {}}
                    entityType="note"
                    entityId={selectedNote.id}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-[#8C8279] space-y-3">
              <FileText className="w-10 h-10 mx-auto opacity-30 text-[#630D16]" />
              <p className="text-sm font-semibold text-[#2D2424]">Select a study note or write a new one</p>
              <button
                onClick={handleStartNew}
                className="px-4 py-2 rounded-xl bg-[#630D16] text-white font-semibold hover:bg-[#4D0A11] transition-colors"
              >
                + New Study Note
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
