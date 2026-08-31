import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  Database,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  FileCode,
  ShieldCheck,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import { exportDatabaseBackup, inspectBackupFile, importDatabaseBackup } from '../db';
import type { BackupPreviewData } from '../types';

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshData: () => Promise<void>;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  isOpen,
  onClose,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [includePhotos, setIncludePhotos] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Import state
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<BackupPreviewData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [confirmReplaceText, setConfirmReplaceText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const jsonStr = await exportDatabaseBackup(includePhotos);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
      a.href = url;
      a.download = `arleigh-os-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (e) {
      console.error('Failed to export backup:', e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setParseError(null);
    setPreviewData(null);
    setImportStatus(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setFileContent(text);
      const inspection = inspectBackupFile(text);
      if (inspection.valid && inspection.preview) {
        setPreviewData(inspection.preview);
      } else {
        setParseError(inspection.error || 'Invalid backup file structure.');
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (!fileContent || !previewData) return;
    if (importMode === 'replace' && confirmReplaceText !== 'RESTORE') {
      return;
    }

    setIsImporting(true);
    try {
      const res = await importDatabaseBackup(fileContent, importMode);
      setImportStatus(res);
      if (res.success) {
        await onRefreshData();
      }
    } catch (e: any) {
      setImportStatus({ success: false, message: e.message || 'Import failed unexpectedly.' });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#630D16] text-white flex items-center justify-center shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2D2424]">Backup & Restore OS</h3>
              <p className="text-xs text-[#8C8279]">Safely preserve or transfer your personal student records</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#FAF9F6] border border-[#E5E1DA] text-[#8C8279] hover:text-[#2D2424] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-5 pt-3 bg-white border-b border-[#E5E1DA] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-all cursor-pointer ${
              activeTab === 'export'
                ? 'border-[#630D16] text-[#630D16] bg-[#FAF9F6]'
                : 'border-transparent text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-all cursor-pointer ${
              activeTab === 'import'
                ? 'border-[#630D16] text-[#630D16] bg-[#FAF9F6]'
                : 'border-transparent text-[#8C8279] hover:text-[#2D2424]'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Restore / Import Data</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'export' ? (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-[#E5E1DA] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#630D16]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Personal Data Snapshot</span>
                </div>
                <p className="text-xs text-[#8C8279] leading-relaxed">
                  Exporting creates a complete offline JSON archive containing all tasks, calendar events, projects, goals, notes, finances, journal reflections, and Squirrel memories.
                </p>

                <div className="pt-2 border-t border-[#E5E1DA]">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#2D2424] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePhotos}
                      onChange={(e) => setIncludePhotos(e.target.checked)}
                      className="rounded accent-[#630D16] w-4 h-4"
                    />
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#8C8279]" />
                      Include stored photos & receipts in backup
                    </span>
                  </label>
                  <p className="text-[10px] text-[#8C8279] ml-6 mt-0.5">
                    Uncheck to create a lightweight, text-only backup for faster transfer.
                  </p>
                </div>
              </div>

              {exportSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 font-semibold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Backup downloaded successfully to your device!</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#630D16] text-white font-bold text-xs hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? 'Packaging Snapshot...' : 'Download Complete Personal Backup (.json)'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="bg-white border-2 border-dashed border-[#E5E1DA] hover:border-[#630D16]/40 p-6 rounded-2xl text-center cursor-pointer transition-all space-y-2 group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".json"
                  className="hidden"
                />
                <div className="w-10 h-10 mx-auto rounded-2xl bg-[#FAF9F6] border border-[#E5E1DA] group-hover:border-[#630D16]/40 flex items-center justify-center text-[#630D16]">
                  <FileCode className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-[#2D2424]">
                  {fileName ? fileName : 'Click or drop your Arleigh OS backup JSON here'}
                </div>
                <div className="text-[10px] text-[#8C8279]">Only valid JSON archives exported from Arleigh OS are accepted</div>
              </div>

              {parseError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2 text-xs text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Backup Preview Inspection */}
              {previewData && (
                <div className="bg-white p-4 rounded-2xl border border-[#E5E1DA] space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between text-xs font-bold text-[#630D16] border-b border-[#E5E1DA] pb-2">
                    <div className="flex items-center gap-1.5">
                      <FileCheck className="w-4 h-4 text-emerald-600" />
                      <span>Verified Arleigh OS Backup</span>
                    </div>
                    <span className="text-[10px] text-[#8C8279]">{previewData.totalEstimatedSizeKB} KB</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Tasks</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.tasks}</div>
                    </div>
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Events</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.calendarEvents}</div>
                    </div>
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Notes</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.notes}</div>
                    </div>
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Journal</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.journalEntries}</div>
                    </div>
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Transactions</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.transactions}</div>
                    </div>
                    <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E1DA]">
                      <div className="text-[10px] text-[#8C8279]">Memories</div>
                      <div className="font-bold text-[#2D2424]">{previewData.counts.squirrelMemories}</div>
                    </div>
                  </div>

                  {/* Mode Selection */}
                  <div className="pt-2 border-t border-[#E5E1DA] space-y-2">
                    <div className="text-[11px] font-bold text-[#2D2424]">Choose Restore Method:</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setImportMode('merge')}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          importMode === 'merge'
                            ? 'bg-[#630D16]/10 border-[#630D16] text-[#630D16]'
                            : 'bg-[#FAF9F6] border-[#E5E1DA] text-[#2D2424]'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5" />
                          <span>Safe Merge</span>
                        </div>
                        <div className="text-[10px] text-[#8C8279] mt-0.5">Keeps current data, updates matching items (Recommended)</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setImportMode('replace')}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          importMode === 'replace'
                            ? 'bg-red-50 border-red-600 text-red-700'
                            : 'bg-[#FAF9F6] border-[#E5E1DA] text-[#2D2424]'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                          <span>Full Replace</span>
                        </div>
                        <div className="text-[10px] text-[#8C8279] mt-0.5">Clears existing database and restores exact state</div>
                      </button>
                    </div>

                    {importMode === 'replace' && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1.5 animate-in fade-in">
                        <div className="text-[11px] font-bold text-red-800">Confirmation Required</div>
                        <p className="text-[10px] text-red-700">Type <strong>RESTORE</strong> below to confirm replacing your database:</p>
                        <input
                          type="text"
                          value={confirmReplaceText}
                          onChange={(e) => setConfirmReplaceText(e.target.value)}
                          placeholder="Type RESTORE"
                          className="w-full px-3 py-1.5 bg-white border border-red-300 rounded-lg text-xs font-mono text-red-900 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleExecuteImport}
                    disabled={isImporting || (importMode === 'replace' && confirmReplaceText !== 'RESTORE')}
                    className="w-full py-2.5 rounded-xl bg-[#630D16] text-white font-bold text-xs hover:bg-[#4D0A11] disabled:opacity-50 active:scale-95 transition-all shadow-xs cursor-pointer"
                  >
                    {isImporting ? 'Restoring Database...' : importMode === 'merge' ? 'Merge Records into Arleigh OS' : 'Replace & Restore Database'}
                  </button>
                </div>
              )}

              {importStatus && (
                <div
                  className={`p-3 rounded-2xl border flex items-center gap-2 text-xs font-semibold ${
                    importStatus.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {importStatus.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{importStatus.message}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
