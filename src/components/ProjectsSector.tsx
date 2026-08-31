import React, { useState } from 'react';
import {
  FolderKanban,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  CheckCircle2,
  Circle,
  Sparkles,
  Search,
  BookOpen,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { Project, ProjectMilestone } from '../types';
import { PhotoUploader } from './PhotoUploader';

interface ProjectsSectorProps {
  projects: Project[];
  onRefresh?: () => void;
}

export const ProjectsSector: React.FC<ProjectsSectorProps> = ({ projects, onRefresh }) => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(
    projects.length > 0 ? projects[0] : null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [status, setStatus] = useState<'planning' | 'in_progress' | 'completed'>('planning');
  const [dueDate, setDueDate] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>([]);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [newMilestoneText, setNewMilestoneText] = useState('');

  const filteredProjects = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchSubject = p.subject?.toLowerCase().includes(q);
      if (!matchTitle && !matchSubject) return false;
    }
    return true;
  });

  const handleStartNew = () => {
    setSelectedProject(null);
    setTitle('');
    setDescription('');
    setSubject('');
    setStatus('planning');
    setDueDate('');
    setPhotoIds([]);
    setMilestones([]);
    setIsEditing(true);
  };

  const handleStartEdit = (proj: Project) => {
    setSelectedProject(proj);
    setTitle(proj.title);
    setDescription(proj.description || '');
    setSubject(proj.subject || '');
    setStatus(proj.status);
    setDueDate(proj.dueDate || '');
    setPhotoIds(proj.photoIds || []);
    setMilestones(proj.milestones || []);
    setIsEditing(true);
  };

  const handleAddMilestone = () => {
    if (!newMilestoneText.trim()) return;
    const newM: ProjectMilestone = {
      id: generateUUID(),
      title: newMilestoneText.trim(),
      completed: false,
    };
    setMilestones([...milestones, newM]);
    setNewMilestoneText('');
  };

  const handleToggleMilestone = (id: string) => {
    setMilestones(
      milestones.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m))
    );
  };

  const handleDeleteMilestone = (id: string) => {
    setMilestones(milestones.filter((m) => m.id !== id));
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const now = new Date().toISOString();
    const completedM = milestones.filter((m) => m.completed).length;
    const progress = milestones.length > 0 ? Math.round((completedM / milestones.length) * 100) : (status === 'completed' ? 100 : 0);

    const projectData: Project = {
      id: selectedProject ? selectedProject.id : generateUUID(),
      title: title.trim(),
      description: description.trim() || undefined,
      subject: subject.trim() || 'General',
      status: progress === 100 ? 'completed' : status,
      progress,
      dueDate: dueDate || undefined,
      milestones,
      photoIds,
      createdAt: selectedProject ? selectedProject.createdAt : now,
      updatedAt: now,
      syncState: 'synced',
    };

    await db.projects.put(projectData);
    setSelectedProject(projectData);
    setIsEditing(false);
    onRefresh?.();
  };

  const handleDeleteProject = async (id: string) => {
    if (confirm('Delete this project?')) {
      await db.projects.delete(id);
      setSelectedProject(null);
      setIsEditing(false);
      onRefresh?.();
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16">
      {/* Sector Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <FolderKanban className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Academic Projects & Assignments</h2>
            <p className="text-xs text-[#8C8279]">
              {projects.length} projects • Research papers, group work, and semester assignments
            </p>
          </div>
        </div>

        <button
          onClick={handleStartNew}
          className="px-4 py-2 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Project List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-4 border border-[#E5E1DA] shadow-xs space-y-3">
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C8279] absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/20 focus:border-[#630D16]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              {(['all', 'planning', 'in_progress', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg capitalize whitespace-nowrap transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#630D16] text-white font-semibold'
                      : 'bg-[#FAF9F6] text-[#8C8279] hover:text-[#2D2424]'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredProjects.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8C8279] bg-[#FAF9F6] rounded-2xl border border-dashed border-[#E5E1DA]">
                <FolderKanban className="w-6 h-6 mx-auto mb-1.5 opacity-40 text-[#630D16]" />
                <p>No projects found.</p>
              </div>
            ) : (
              filteredProjects.map((p) => {
                const isSelected = selectedProject?.id === p.id && !isEditing;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedProject(p);
                      setIsEditing(false);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#630D16]/10 border-[#630D16] shadow-xs'
                        : 'bg-[#FAF9F6] hover:bg-[#F2EFE9] border-[#E5E1DA]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8C8279] mb-1">
                      <span className="font-semibold text-[#630D16]">{p.subject}</span>
                      <span className="capitalize">{p.status.replace('_', ' ')}</span>
                    </div>
                    <h4 className="font-bold text-xs text-[#2D2424] line-clamp-1">{p.title}</h4>
                    
                    {/* Mini Progress */}
                    <div className="w-full bg-white h-1.5 rounded-full overflow-hidden mt-2 border border-[#E5E1DA]/50">
                      <div className="bg-[#630D16] h-full" style={{ width: `${p.progress || 0}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Project Viewer / Editor (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-7 border border-[#E5E1DA] shadow-xs min-h-[500px]">
          {isEditing ? (
            <form onSubmit={handleSaveProject} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E1DA]">
                <h3 className="font-bold text-base text-[#2D2424]">
                  {selectedProject ? 'Edit Project' : 'New Project'}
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
                    className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] shadow-xs transition-colors"
                  >
                    Save Project
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Project Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Physics Solar Energy Model, History Term Paper..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Physics, History"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs font-semibold text-[#2D2424]"
                  >
                    <option value="planning">Planning</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#2D2424] mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Description / Project Scope</label>
                <textarea
                  rows={4}
                  placeholder="Outline project objectives, requirements, and deliverables..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-xs leading-relaxed text-[#2D2424]"
                />
              </div>

              {/* Milestones */}
              <div className="space-y-2 pt-2 border-t border-[#E5E1DA]">
                <label className="block text-xs font-bold text-[#2D2424]">Project Milestones</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add milestone (e.g. Gather research sources)..."
                    value={newMilestoneText}
                    onChange={(e) => setNewMilestoneText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMilestone();
                      }
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#E5E1DA] bg-[#FAF9F6] text-xs text-[#2D2424]"
                  />
                  <button
                    type="button"
                    onClick={handleAddMilestone}
                    className="px-3 py-1.5 rounded-lg bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11]"
                  >
                    + Add
                  </button>
                </div>

                <div className="space-y-1.5 mt-2">
                  {milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#FAF9F6] border border-[#E5E1DA] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={m.completed}
                          onChange={() => handleToggleMilestone(m.id)}
                          className="w-3.5 h-3.5 rounded text-[#630D16]"
                        />
                        <span className={m.completed ? 'line-through text-gray-400' : 'text-[#2D2424]'}>
                          {m.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMilestone(m.id)}
                        className="text-[#8C8279] hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Photo Attachments */}
              <div>
                <label className="block text-xs font-bold text-[#2D2424] mb-1">Attached References & Images</label>
                <PhotoUploader
                  photoIds={photoIds}
                  onChange={setPhotoIds}
                  entityType="project"
                  entityId={selectedProject?.id}
                />
              </div>
            </form>
          ) : selectedProject ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#8C8279] mb-1">
                    <span className="font-bold text-[#630D16]">{selectedProject.subject}</span>
                    <span>•</span>
                    <span className="capitalize">{selectedProject.status.replace('_', ' ')}</span>
                    {selectedProject.dueDate && <span>• Due {selectedProject.dueDate}</span>}
                  </div>
                  <h2 className="font-bold text-xl text-[#2D2424]">{selectedProject.title}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStartEdit(selectedProject)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] hover:bg-[#F2EFE9] text-[#630D16] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteProject(selectedProject.id)}
                    className="p-2 rounded-xl text-[#8C8279] hover:text-red-700 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#2D2424]">
                  <span>Project Completion</span>
                  <span>{selectedProject.progress || 0}%</span>
                </div>
                <div className="w-full bg-white h-2.5 rounded-full overflow-hidden border border-[#E5E1DA]">
                  <div
                    className="bg-[#630D16] h-full rounded-full transition-all"
                    style={{ width: `${selectedProject.progress || 0}%` }}
                  />
                </div>
              </div>

              {selectedProject.description && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[#2D2424]">Project Overview</h4>
                  <p className="text-xs text-[#8C8279] leading-relaxed whitespace-pre-wrap">
                    {selectedProject.description}
                  </p>
                </div>
              )}

              {/* Milestones */}
              {selectedProject.milestones && selectedProject.milestones.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-[#E5E1DA]">
                  <h4 className="text-xs font-bold text-[#2D2424]">Milestones</h4>
                  <div className="space-y-1.5">
                    {selectedProject.milestones.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] text-xs"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#630D16]" />
                        )}
                        <span className={m.completed ? 'line-through text-stone-400' : 'text-[#2D2424]'}>
                          {m.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attached Photos */}
              {selectedProject.photoIds && selectedProject.photoIds.length > 0 && (
                <div className="pt-4 border-t border-[#E5E1DA] space-y-2">
                  <h4 className="text-xs font-bold text-[#2D2424]">Project Diagrams & Photos</h4>
                  <PhotoUploader
                    photoIds={selectedProject.photoIds}
                    onChange={() => {}}
                    entityType="project"
                    entityId={selectedProject.id}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-[#8C8279] space-y-3">
              <FolderKanban className="w-10 h-10 mx-auto opacity-30 text-[#630D16]" />
              <p className="text-sm font-semibold text-[#2D2424]">Select a project or create a new one</p>
              <button
                onClick={handleStartNew}
                className="px-4 py-2 rounded-xl bg-[#630D16] text-white font-semibold hover:bg-[#4D0A11]"
              >
                + New Project
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
