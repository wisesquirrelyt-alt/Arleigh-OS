import React, { useState, useEffect } from 'react';
import {
  FolderOpen,
  Image as ImageIcon,
  Download,
  Trash2,
  HardDrive,
  Sparkles,
  ExternalLink,
  Search,
  Filter,
  Eye,
  X,
  FileText,
  FileSpreadsheet,
  Plus,
  Edit3,
  Save,
  FileDown,
  Table as TableIcon,
  Tag,
  Clock,
  Share2,
} from 'lucide-react';
import { db, generateUUID } from '../db';
import type { PhotoAttachment, AppDocument, UserProfile } from '../types';

interface FilesSectorProps {
  userProfile?: UserProfile;
}

export const FilesSector: React.FC<FilesSectorProps> = ({ userProfile }) => {
  const [activeTab, setActiveTab] = useState<'documents' | 'media'>('documents');
  const [photos, setPhotos] = useState<PhotoAttachment[]>([]);
  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoAttachment | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<AppDocument | null>(null);
  const [isEditingDoc, setIsEditingDoc] = useState(false);
  const [editDocTitle, setEditDocTitle] = useState('');
  const [editDocContent, setEditDocContent] = useState('');
  const [editDocType, setEditDocType] = useState<'document' | 'spreadsheet' | 'notes' | 'presentation'>('document');
  const [editDocSummary, setEditDocSummary] = useState('');

  // New Document modal
  const [isCreatingDoc, setIsCreatingDoc] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'document' | 'spreadsheet' | 'notes'>('document');
  const [newContent, setNewContent] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const [entityFilter, setEntityFilter] = useState<string>('all');
  const [docFilter, setDocFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [storageEstimate, setStorageEstimate] = useState<{ usageMB: string; quotaMB: string } | null>(null);

  useEffect(() => {
    loadData();
    checkStorage();
  }, []);

  const loadData = async () => {
    try {
      const items = await db.photos.reverse().sortBy('createdAt');
      setPhotos(items);
      const docs = await db.documents.reverse().sortBy('updatedAt');
      setDocuments(docs);
    } catch (err) {
      console.error('Failed to load files and documents:', err);
    }
  };

  const checkStorage = async () => {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage, quota } = await navigator.storage.estimate();
      setStorageEstimate({
        usageMB: ((usage || 0) / (1024 * 1024)).toFixed(2),
        quotaMB: ((quota || 0) / (1024 * 1024)).toFixed(0),
      });
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    let initialContent = newContent;
    if (newType === 'spreadsheet' && !newContent.trim()) {
      initialContent = JSON.stringify({
        columns: ['Item / Name', 'Category', 'Target / Score', 'Status'],
        rows: [
          { 'Item / Name': 'Project Phase 1', Category: 'Academic', 'Target / Score': '100%', Status: 'In Progress' },
          { 'Item / Name': 'Lab Report Data', Category: 'Science', 'Target / Score': 'A', Status: 'Completed' }
        ]
      }, null, 2);
    } else if (newType === 'document' && !newContent.trim()) {
      initialContent = `# ${newTitle}\n\nCreated on ${new Date().toLocaleDateString()}.\n\n## Overview\nWrite your document or notes here.`;
    }

    const newDoc: AppDocument = {
      id: generateUUID(),
      title: newTitle.trim(),
      type: newType,
      content: initialContent,
      summary: newSummary.trim() || undefined,
      serviceProvider: 'local',
      tags: [newType],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncState: 'synced',
    };

    await db.documents.put(newDoc);
    setIsCreatingDoc(false);
    setNewTitle('');
    setNewContent('');
    setNewSummary('');
    loadData();
  };

  const handleSaveDocEdit = async () => {
    if (!selectedDoc || !editDocTitle.trim()) return;

    const updated: AppDocument = {
      ...selectedDoc,
      title: editDocTitle.trim(),
      content: editDocContent,
      type: editDocType,
      summary: editDocSummary.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    await db.documents.put(updated);
    setSelectedDoc(updated);
    setIsEditingDoc(false);
    loadData();
  };

  const handleDeleteDoc = async (id: string) => {
    if (confirm('Delete this document?')) {
      await db.documents.delete(id);
      if (selectedDoc?.id === id) setSelectedDoc(null);
      loadData();
    }
  };

  const handleDownloadDoc = (doc: AppDocument) => {
    const isSheet = doc.type === 'spreadsheet';
    let fileData = doc.content;
    let mimeType = 'text/markdown';
    let ext = 'md';

    if (isSheet) {
      try {
        const parsed = JSON.parse(doc.content);
        if (parsed.columns && Array.isArray(parsed.rows)) {
          // Convert to CSV
          const headers = parsed.columns.join(',');
          const rowLines = parsed.rows.map((row: any) =>
            parsed.columns.map((col: string) => `"${(row[col] ?? '').toString().replace(/"/g, '""')}"`).join(',')
          );
          fileData = [headers, ...rowLines].join('\n');
          mimeType = 'text/csv';
          ext = 'csv';
        }
      } catch (e) {
        mimeType = 'application/json';
        ext = 'json';
      }
    }

    const blob = new Blob([fileData], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.title.replace(/\s+/g, '_')}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeletePhoto = async (id: string) => {
    if (confirm('Delete this photo from storage?')) {
      await db.photos.delete(id);
      if (selectedPhoto?.id === id) setSelectedPhoto(null);
      loadData();
      checkStorage();
    }
  };

  const handleDownloadPhoto = (photo: PhotoAttachment) => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = photo.fileName || `arleigh_os_photo_${photo.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredPhotos = photos.filter((p) => {
    if (entityFilter !== 'all' && p.entityType !== entityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.fileName?.toLowerCase().includes(q);
      const matchCaption = p.caption?.toLowerCase().includes(q);
      if (!matchName && !matchCaption) return false;
    }
    return true;
  });

  const filteredDocs = documents.filter((d) => {
    if (docFilter !== 'all' && d.type !== docFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = d.title.toLowerCase().includes(q);
      const matchSummary = d.summary?.toLowerCase().includes(q);
      const matchContent = d.content.toLowerCase().includes(q);
      if (!matchTitle && !matchSummary && !matchContent) return false;
    }
    return true;
  });

  // Helper to render Spreadsheet table preview safely
  const renderSpreadsheetTable = (content: string) => {
    try {
      const parsed = JSON.parse(content);
      const columns = Array.isArray(parsed.columns) ? parsed.columns : [];
      const rows = Array.isArray(parsed.rows) ? parsed.rows : [];

      return (
        <div className="overflow-x-auto rounded-xl border border-[#E5E1DA] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] border-b border-[#E5E1DA] text-[#630D16] font-bold">
              <tr>
                {columns.map((col: string, idx: number) => (
                  <th key={idx} className="px-3.5 py-2.5">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E1DA]">
              {rows.map((row: any, rIdx: number) => (
                <tr key={rIdx} className="hover:bg-[#FAF9F6]">
                  {columns.map((col: string, cIdx: number) => (
                    <td key={cIdx} className="px-3.5 py-2 text-[#2D2424]">
                      {row[col] !== undefined ? String(row[col]) : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } catch (e) {
      return (
        <pre className="p-3 bg-[#FAF9F6] rounded-xl text-xs overflow-auto font-mono text-[#2D2424]">
          {content}
        </pre>
      );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl p-5 border border-[#E5E1DA] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#630D16]/10 text-[#630D16] flex items-center justify-center font-bold">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-lg text-[#2D2424]">Files & Documents Workspace</h2>
            <p className="text-xs text-[#8C8279]">
              {documents.length} docs & spreadsheets • {photos.length} media attachments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {storageEstimate && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] text-xs text-[#8C8279]">
              <HardDrive className="w-3.5 h-3.5 text-[#630D16]" />
              <span>
                Storage: <strong className="text-[#2D2424]">{storageEstimate.usageMB} MB</strong> used
              </span>
            </div>
          )}

          <button
            onClick={() => setIsCreatingDoc(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#630D16] text-[#FAF9F6] text-xs font-bold rounded-xl hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Doc / Sheet</span>
          </button>
        </div>
      </div>

      {/* Main Tab Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E1DA] pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('documents')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'documents'
                ? 'bg-[#630D16] text-white shadow-xs'
                : 'bg-white border border-[#E5E1DA] text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Documents & Spreadsheets ({documents.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('media')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'media'
                ? 'bg-[#630D16] text-white shadow-xs'
                : 'bg-white border border-[#E5E1DA] text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Media & Photos ({photos.length})</span>
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8C8279] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder={activeTab === 'documents' ? 'Search docs & sheets...' : 'Search media attachments...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#E5E1DA] bg-white text-[#2D2424] focus:outline-none focus:border-[#630D16]"
          />
        </div>
      </div>

      {/* TAB 1: DOCUMENTS & SPREADSHEETS */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {/* Subfilter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {[
              { id: 'all', label: 'All Documents' },
              { id: 'document', label: 'Docs / Essays' },
              { id: 'spreadsheet', label: 'Spreadsheets' },
              { id: 'notes', label: 'Research Notes' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDocFilter(tab.id)}
                className={`px-3 py-1 rounded-xl font-medium transition-all cursor-pointer ${
                  docFilter === tab.id
                    ? 'bg-[#630D16] text-white shadow-2xs'
                    : 'bg-white border border-[#E5E1DA] text-[#8C8279] hover:text-[#2D2424]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredDocs.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
              <p>No documents or spreadsheets found.</p>
              <p className="text-[11px] text-[#8C8279] mt-1">
                Create research docs, experiment tables, or ask Squirrel to make a spreadsheet for you!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map((doc) => {
                const isSpreadsheet = doc.type === 'spreadsheet';
                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      setSelectedDoc(doc);
                      setIsEditingDoc(false);
                    }}
                    className="group bg-white rounded-2xl border border-[#E5E1DA] p-4 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                              isSpreadsheet ? 'bg-emerald-50 text-emerald-700' : 'bg-cyan-50 text-cyan-700'
                            }`}
                          >
                            {isSpreadsheet ? <FileSpreadsheet className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                          </div>
                          <h3 className="font-bold text-sm text-[#2D2424] group-hover:text-[#630D16] transition-colors truncate">
                            {doc.title}
                          </h3>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E5E1DA] text-[#8C8279] capitalize">
                          {doc.type}
                        </span>
                      </div>

                      {doc.summary && (
                        <p className="text-xs text-[#8C8279] line-clamp-2 leading-relaxed">{doc.summary}</p>
                      )}
                    </div>

                    <div className="pt-4 mt-3 border-t border-[#E5E1DA] flex items-center justify-between text-[11px] text-[#8C8279]">
                      <span>Updated {new Date(doc.updatedAt).toLocaleDateString()}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadDoc(doc);
                          }}
                          title="Download file"
                          className="p-1 text-[#8C8279] hover:text-[#630D16] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteDoc(doc.id);
                          }}
                          title="Delete"
                          className="p-1 text-[#8C8279] hover:text-red-700 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MEDIA & ATTACHMENTS */}
      {activeTab === 'media' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {[
              { id: 'all', label: 'All Media' },
              { id: 'journal', label: 'Journal' },
              { id: 'note', label: 'Study Notes' },
              { id: 'project', label: 'Projects' },
              { id: 'transaction', label: 'Receipts' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setEntityFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl capitalize font-medium transition-all cursor-pointer ${
                  entityFilter === tab.id
                    ? 'bg-[#630D16] text-white shadow-xs'
                    : 'bg-white border border-[#E5E1DA] text-[#8C8279] hover:bg-[#FAF9F6] hover:text-[#2D2424]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#8C8279] bg-white rounded-3xl border border-dashed border-[#E5E1DA]">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#630D16]" />
              <p>No photos or media stored yet.</p>
              <p className="text-[11px] text-[#8C8279] mt-1">
                Attach diagrams, board photos, or receipts in Journal, Notes, or Save Arleigh!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredPhotos.map((photo) => (
                <div
                  key={photo.id}
                  onClick={() => setSelectedPhoto(photo)}
                  className="group relative bg-white rounded-2xl border border-[#E5E1DA] shadow-xs overflow-hidden cursor-pointer hover:shadow-md transition-all"
                >
                  <div className="aspect-square bg-stone-100 overflow-hidden relative">
                    <img
                      src={photo.thumbnailUrl || photo.dataUrl}
                      alt={photo.fileName || 'Attachment'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <span className="absolute top-2 left-2 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-black/60 text-white backdrop-blur-xs">
                      {photo.entityType}
                    </span>
                  </div>

                  <div className="p-2.5 text-xs">
                    <p className="font-semibold text-[#2D2424] truncate">
                      {photo.fileName || 'Image'}
                    </p>
                    <p className="text-[10px] text-[#8C8279] truncate mt-0.5">
                      {new Date(photo.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE NEW DOCUMENT MODAL */}
      {isCreatingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-[#E5E1DA] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#2D2424]">Create Document or Spreadsheet</h3>
              <button onClick={() => setIsCreatingDoc(false)} className="text-[#8C8279] hover:text-[#2D2424]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDocument} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#8C8279] mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Biology Lab Analysis"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] focus:border-[#630D16] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#8C8279] mb-1">Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E5E1DA] focus:border-[#630D16] focus:outline-none"
                  >
                    <option value="document">Document / Essay</option>
                    <option value="spreadsheet">Spreadsheet Table</option>
                    <option value="notes">Research Notes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8C8279] mb-1">Summary (Optional)</label>
                  <input
                    type="text"
                    placeholder="Brief description"
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] focus:border-[#630D16] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8C8279] mb-1">
                  {newType === 'spreadsheet' ? 'Initial Table Data (Optional JSON)' : 'Body Content (Markdown)'}
                </label>
                <textarea
                  rows={5}
                  placeholder={
                    newType === 'spreadsheet'
                      ? 'Leave blank for a default structured table'
                      : 'Write initial notes or outline...'
                  }
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] focus:border-[#630D16] focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingDoc(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#8C8279] hover:bg-[#FAF9F6] rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-[#630D16] text-white rounded-xl hover:bg-[#4D0A11] cursor-pointer shadow-xs"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW & EDIT MODAL */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-4 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    selectedDoc.type === 'spreadsheet' ? 'bg-emerald-50 text-emerald-700' : 'bg-cyan-50 text-cyan-700'
                  }`}
                >
                  {selectedDoc.type === 'spreadsheet' ? (
                    <FileSpreadsheet className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#2D2424]">{selectedDoc.title}</h4>
                  <p className="text-[11px] text-[#8C8279] capitalize">
                    {selectedDoc.type} • Updated {new Date(selectedDoc.updatedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isEditingDoc ? (
                  <button
                    onClick={() => {
                      setEditDocTitle(selectedDoc.title);
                      setEditDocContent(selectedDoc.content);
                      setEditDocType(selectedDoc.type);
                      setEditDocSummary(selectedDoc.summary || '');
                      setIsEditingDoc(true);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E5E1DA] text-xs font-semibold text-[#2D2424] hover:bg-[#FAF9F6] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                ) : (
                  <button
                    onClick={handleSaveDocEdit}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#630D16] text-white text-xs font-bold hover:bg-[#4D0A11] cursor-pointer shadow-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                )}

                <button
                  onClick={() => handleDownloadDoc(selectedDoc)}
                  title="Download File"
                  className="p-1.5 rounded-xl border border-[#E5E1DA] text-[#8C8279] hover:text-[#630D16] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setSelectedDoc(null)}
                  className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 cursor-pointer hover:text-[#630D16] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-auto p-5 space-y-4">
              {isEditingDoc ? (
                <div className="space-y-3 bg-white p-4 rounded-2xl border border-[#E5E1DA]">
                  <div>
                    <label className="block text-xs font-semibold text-[#8C8279] mb-1">Title</label>
                    <input
                      type="text"
                      value={editDocTitle}
                      onChange={(e) => setEditDocTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#E5E1DA] focus:border-[#630D16]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8C8279] mb-1">Type</label>
                      <select
                        value={editDocType}
                        onChange={(e) => setEditDocType(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#E5E1DA]"
                      >
                        <option value="document">Document / Essay</option>
                        <option value="spreadsheet">Spreadsheet Table</option>
                        <option value="notes">Research Notes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8C8279] mb-1">Summary</label>
                      <input
                        type="text"
                        value={editDocSummary}
                        onChange={(e) => setEditDocSummary(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#E5E1DA]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#8C8279] mb-1">
                      Content {editDocType === 'spreadsheet' ? '(JSON table structure)' : '(Markdown)'}
                    </label>
                    <textarea
                      rows={12}
                      value={editDocContent}
                      onChange={(e) => setEditDocContent(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-[#E5E1DA] font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-white p-5 rounded-2xl border border-[#E5E1DA] shadow-xs space-y-4">
                  {selectedDoc.summary && (
                    <div className="p-3 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA] text-xs text-[#8C8279]">
                      <strong className="text-[#2D2424]">Summary: </strong>
                      {selectedDoc.summary}
                    </div>
                  )}

                  {selectedDoc.type === 'spreadsheet' ? (
                    renderSpreadsheetTable(selectedDoc.content)
                  ) : (
                    <div className="prose prose-stone text-xs sm:text-sm max-w-none whitespace-pre-wrap leading-relaxed">
                      {selectedDoc.content}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white border-t border-[#E5E1DA] flex items-center justify-between">
              <button
                onClick={() => handleDeleteDoc(selectedDoc.id)}
                className="px-3 py-1.5 rounded-xl text-red-700 hover:bg-red-50 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Document</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadDoc(selectedDoc)}
                  className="px-4 py-2 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {selectedDoc.type === 'spreadsheet' ? 'CSV' : 'Markdown'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL PHOTO PREVIEW MODAL */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-[#2D2424] truncate">
                  {selectedPhoto.fileName || 'Attachment Photo'}
                </h4>
                <p className="text-[11px] text-[#8C8279] capitalize">
                  Sector: {selectedPhoto.entityType} • {new Date(selectedPhoto.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="p-1 rounded-full text-[#8C8279] hover:bg-[#630D16]/10 cursor-pointer hover:text-[#630D16] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-stone-900">
              <img
                src={selectedPhoto.dataUrl}
                alt="Full size attachment"
                className="max-h-[60vh] max-w-full object-contain rounded-xl"
              />
            </div>

            <div className="p-4 bg-white border-t border-[#E5E1DA] flex items-center justify-between">
              <button
                onClick={() => handleDeletePhoto(selectedPhoto.id)}
                className="px-3 py-1.5 rounded-xl text-red-700 hover:bg-red-50 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Photo</span>
              </button>

              <button
                onClick={() => handleDownloadPhoto(selectedPhoto)}
                className="px-4 py-2 rounded-xl bg-[#630D16] text-white text-xs font-semibold hover:bg-[#4D0A11] flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
