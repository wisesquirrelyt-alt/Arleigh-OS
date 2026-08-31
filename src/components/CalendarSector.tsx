import React, { useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Tag,
  Trash2,
  Edit2,
  X,
  Filter,
  CheckCircle2,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { CalendarEvent, EventCategory } from '../types';

interface CalendarSectorProps {
  events: CalendarEvent[];
  onRefresh?: () => void;
}

export const CalendarSector: React.FC<CalendarSectorProps> = ({ events, onRefresh }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day' | 'agenda'>('month');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDateStr, setSelectedDateStr] = useState<string>(new Date().toISOString().split('T')[0]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('school');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isAllDay, setIsAllDay] = useState(false);

  const categories: { id: string; label: string; color: string }[] = [
    { id: 'all', label: 'All Events', color: 'bg-[#630D16]' },
    { id: 'school', label: 'School / Classes', color: 'bg-blue-600' },
    { id: 'study', label: 'Study Session', color: 'bg-purple-600' },
    { id: 'exam', label: 'Exams & Quizzes', color: 'bg-rose-600' },
    { id: 'deadline', label: 'Deadlines', color: 'bg-amber-600' },
    { id: 'extracurricular', label: 'Extracurricular', color: 'bg-emerald-600' },
    { id: 'personal', label: 'Personal', color: 'bg-stone-600' },
  ];

  const filteredEvents = events.filter((e) => {
    if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
    return true;
  });

  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() - 1);
    else if (viewMode === 'week') d.setDate(d.getDate() - 7);
    else if (viewMode === 'day') d.setDate(d.getDate() - 1);
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') d.setMonth(d.getMonth() + 1);
    else if (viewMode === 'week') d.setDate(d.getDate() + 7);
    else if (viewMode === 'day') d.setDate(d.getDate() + 1);
    setCurrentDate(d);
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(today.toISOString().split('T')[0]);
  };

  const openCreateModal = (prefillDate?: string) => {
    setEditingEvent(null);
    setTitle('');
    const targetDate = prefillDate || selectedDateStr;
    setStartDate(targetDate);
    setEndDate(targetDate);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('school');
    setLocation('');
    setDescription('');
    setIsAllDay(false);
    setIsModalOpen(true);
  };

  const openEditModal = (evt: CalendarEvent) => {
    setEditingEvent(evt);
    setTitle(evt.title);
    setStartDate(evt.startDate);
    setEndDate(evt.endDate || evt.startDate);
    setStartTime(evt.startTime || '09:00');
    setEndTime(evt.endTime || '10:00');
    setCategory(evt.category);
    setLocation(evt.location || '');
    setDescription(evt.description || '');
    setIsAllDay(evt.isAllDay);
    setIsModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;

    const now = new Date().toISOString();
    const eventData: CalendarEvent = {
      id: editingEvent ? editingEvent.id : generateUUID(),
      title: title.trim(),
      startDate,
      endDate: endDate || startDate,
      startTime: isAllDay ? undefined : startTime,
      endTime: isAllDay ? undefined : endTime,
      category,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      isAllDay,
      createdAt: editingEvent ? editingEvent.createdAt : now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.calendarEvents.put(eventData);
    setIsModalOpen(false);
    onRefresh?.();
  };

  const handleDeleteEvent = async (id: string) => {
    if (confirm('Delete this event?')) {
      await db.calendarEvents.delete(id);
      setIsModalOpen(false);
      onRefresh?.();
    }
  };

  // Month Grid Calculation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(currentDate);

  const getCategoryBadgeClass = (cat: EventCategory) => {
    switch (cat) {
      case 'school': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'study': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'exam': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'deadline': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'extracurricular': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      default: return 'bg-stone-100 text-stone-800 border-stone-200';
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Calendar Header Controls */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">{monthName}</h2>
            <p className="text-xs text-[#8C8279]">{filteredEvents.length} events recorded</p>
          </div>
        </div>

        {/* View Switchers + Date Nav Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] p-1 text-xs font-semibold">
            {(['month', 'week', 'day', 'agenda'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                  viewMode === mode ? 'bg-[#630D16] text-white shadow-xs' : 'text-[#8C8279] hover:text-[#2D2424]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handlePrev}
              className="p-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#E5E1DA]/50 text-[#630D16] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#E5E1DA]/50 text-[#630D16] transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={handleNext}
              className="p-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#E5E1DA]/50 text-[#630D16] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => openCreateModal()}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-[#FAF9F6] hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCategory(c.id)}
            className={`px-3 py-1.5 rounded-xl border whitespace-nowrap font-medium transition-all cursor-pointer ${
              selectedCategory === c.id
                ? 'bg-[#630D16] text-white border-[#630D16] shadow-xs'
                : 'bg-white text-[#8C8279] border-[#E5E1DA] hover:bg-[#FAF9F6]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* VIEW: MONTH GRID */}
      {viewMode === 'month' && (
        <div className="bg-white rounded-3xl border border-[#E5E1DA] shadow-xs overflow-hidden">
          {/* Day Headers */}
          <div className="grid grid-cols-7 border-b border-[#E5E1DA] bg-[#FAF9F6] text-center text-xs font-bold text-[#2D2424] py-2.5">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Month Cells Grid */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#E5E1DA]/80 bg-stone-50">
            {/* Empty Offset cells */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`offset-${i}`} className="min-h-[90px] sm:min-h-[110px] bg-[#FAF9F6]/50 p-1.5 opacity-40" />
            ))}

            {/* Actual Days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isToday = dateStr === new Date().toISOString().split('T')[0];
              const isSelected = dateStr === selectedDateStr;
              const dayEvents = filteredEvents.filter((e) => e.startDate === dateStr);

              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`min-h-[90px] sm:min-h-[110px] p-1.5 sm:p-2 bg-white hover:bg-[#FAF9F6]/70 transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected ? 'ring-2 ring-[#630D16] ring-inset' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                        isToday
                          ? 'bg-[#630D16] text-white shadow-2xs'
                          : 'text-[#2D2424]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] text-[#630D16] font-bold px-1 rounded bg-[#630D16]/10">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Day Events Stack */}
                  <div className="space-y-1 mt-1 overflow-hidden">
                    {dayEvents.slice(0, 3).map((evt) => (
                      <div
                        key={evt.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(evt);
                        }}
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border truncate cursor-pointer transition-transform hover:scale-102 ${getCategoryBadgeClass(
                          evt.category
                        )}`}
                      >
                        {evt.startTime ? `${evt.startTime} ` : ''}{evt.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="text-[9px] text-[#8C8279] font-medium pl-1">
                        +{dayEvents.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW: AGENDA LIST */}
      {viewMode === 'agenda' && (
        <div className="space-y-3">
          {filteredEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
              <CalendarDays className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
              <p>No upcoming events found.</p>
              <button
                onClick={() => openCreateModal()}
                className="mt-2 text-xs font-bold text-[#630D16] underline cursor-pointer"
              >
                + Schedule your first class or exam
              </button>
            </div>
          ) : (
            filteredEvents
              .sort((a, b) => a.startDate.localeCompare(b.startDate))
              .map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => openEditModal(evt)}
                  className="p-4 rounded-2xl bg-white border border-[#E5E1DA] hover:border-[#630D16]/30 shadow-xs flex items-center justify-between gap-4 cursor-pointer transition-all hover:scale-[1.005]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="text-center p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] min-w-[56px] shrink-0">
                      <span className="block text-[10px] uppercase font-bold text-[#630D16]">
                        {new Date(evt.startDate).toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="block text-base font-bold text-[#2D2424]">
                        {new Date(evt.startDate).getDate()}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[#2D2424] truncate">{evt.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C8279] mt-0.5">
                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5 text-[#630D16]" />
                          {evt.isAllDay ? 'All Day' : evt.startTime ? `${evt.startTime} - ${evt.endTime || ''}` : 'Time not set'}
                        </span>
                        {evt.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#8C8279]" />
                            {evt.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${getCategoryBadgeClass(evt.category)}`}>
                    {evt.category}
                  </span>
                </div>
              ))
          )}
        </div>
      )}

      {/* Selected Day Agenda Drawer below Month */}
      {viewMode === 'month' && (
        <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#2D2424]">
              Events for {selectedDateStr}
            </h3>
            <button
              onClick={() => openCreateModal(selectedDateStr)}
              className="text-xs font-semibold text-[#630D16] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to this date</span>
            </button>
          </div>

          {events.filter((e) => e.startDate === selectedDateStr).length === 0 ? (
            <p className="text-xs text-[#8C8279] py-3">No events scheduled on this date.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {events
                .filter((e) => e.startDate === selectedDateStr)
                .map((evt) => (
                  <div
                    key={evt.id}
                    onClick={() => openEditModal(evt)}
                    className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] flex items-start justify-between gap-2 text-xs cursor-pointer hover:bg-[#E5E1DA]/40 transition-colors"
                  >
                    <div>
                      <p className="font-bold text-[#2D2424]">{evt.title}</p>
                      <div className="flex items-center gap-2 text-[11px] text-[#8C8279] mt-0.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#630D16]" />
                          {evt.isAllDay ? 'All Day' : evt.startTime || 'Time not set'}
                        </span>
                        {evt.location && <span>• {evt.location}</span>}
                      </div>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getCategoryBadgeClass(evt.category)}`}>
                      {evt.category}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* EVENT MODAL (Create/Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">
                {editingEvent ? 'Edit Event' : 'Schedule Event'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 hover:text-[#630D16] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Physics Midterm Exam, Biology Lab..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                  >
                    <option value="school">School / Classes</option>
                    <option value="study">Study Session</option>
                    <option value="exam">Exam & Quiz</option>
                    <option value="deadline">Project Deadline</option>
                    <option value="extracurricular">Extracurricular</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="all-day-check"
                  checked={isAllDay}
                  onChange={(e) => setIsAllDay(e.target.checked)}
                  className="w-4 h-4 rounded text-[#630D16] cursor-pointer"
                />
                <label htmlFor="all-day-check" className="text-xs font-medium text-[#2D2424] cursor-pointer">
                  All-day event
                </label>
              </div>

              {!isAllDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#2D2424] mb-1">Start Time</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#2D2424] mb-1">End Time</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Location / Room / Online Link</label>
                <input
                  type="text"
                  placeholder="e.g. Science Building Rm 302 or Zoom"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Notes / Description</label>
                <textarea
                  rows={2}
                  placeholder="Topics to study, materials to bring..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-white text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
                />
              </div>

              <div className="pt-3 border-t border-[#E5E1DA] flex items-center justify-between">
                {editingEvent ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(editingEvent.id)}
                    className="px-3 py-2 text-xs font-semibold rounded-xl text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    Delete Event
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#E5E1DA]/50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
                  >
                    Save Event
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
