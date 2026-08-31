import React, { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, Camera, Loader2 } from 'lucide-react';
import { storeImageFile } from '../db';
import type { StoredPhoto } from '../types';

interface PhotoUploaderProps {
  photoIds: string[];
  onChange: (newPhotoIds: string[]) => void;
  entityType: 'journal' | 'note' | 'transaction' | 'profile' | 'file';
  entityId?: string;
  maxPhotos?: number;
  compact?: boolean;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  photoIds,
  onChange,
  entityType,
  entityId,
  maxPhotos = 6,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [photoObjects, setPhotoObjects] = useState<{ id: string; url: string; caption?: string }[]>([]);
  const [loadingError, setLoadingError] = useState<string | null>(null);

  // Load photos from DB whenever photoIds changes
  React.useEffect(() => {
    let isMounted = true;
    const loadPhotos = async () => {
      if (!photoIds || photoIds.length === 0) {
        setPhotoObjects([]);
        return;
      }
      try {
        const { db } = await import('../db');
        const photos = await db.storedPhotos.where('id').anyOf(photoIds).toArray();
        if (isMounted) {
          setPhotoObjects(photos.map(p => ({ id: p.id, url: p.thumbnailDataUrl || p.dataUrl, caption: p.caption })));
        }
      } catch (err) {
        console.warn('Error loading photos:', err);
      }
    };
    loadPhotos();
    return () => {
      isMounted = false;
    };
  }, [photoIds]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (photoIds.length + files.length > maxPhotos) {
      setLoadingError(`Maximum ${maxPhotos} photos allowed.`);
      return;
    }
    setLoadingError(null);
    setIsUploading(true);

    try {
      const newIds: string[] = [...photoIds];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const stored = await storeImageFile(file, entityType, entityId);
        newIds.push(stored.id);
      }
      onChange(newIds);
    } catch (err: any) {
      setLoadingError(err.message || 'Failed to upload photo');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = (idToRemove: string) => {
    const updated = photoIds.filter(id => id !== idToRemove);
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {/* Upload Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        
        {photoIds.length < maxPhotos && (
          <button
            type="button"
            id="btn-upload-photo"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-[#2D2424] hover:bg-[#F2EFE9] active:scale-95 transition-all shadow-xs ${
              isUploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#630D16]" />
            ) : (
              <ImageIcon className="w-4 h-4 text-[#630D16]" />
            )}
            <span>{isUploading ? 'Compressing & Saving...' : 'Attach Photos'}</span>
          </button>
        )}

        <span className="text-xs text-[#8C8279]">
          {photoIds.length}/{maxPhotos} attached
        </span>
      </div>

      {loadingError && (
        <p className="text-xs text-red-600 font-medium">{loadingError}</p>
      )}

      {/* Photo Previews */}
      {photoObjects.length > 0 && (
        <div className={`grid gap-2.5 ${compact ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'}`}>
          {photoObjects.map((p) => (
            <div
              key={p.id}
              className="group relative rounded-xl overflow-hidden border border-[#E5E1DA] bg-white shadow-xs aspect-square"
            >
              <img
                src={p.url}
                alt={p.caption || 'Attachment'}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2">
                <span className="text-[10px] text-white/90 truncate max-w-[80%]">
                  {p.caption || 'Photo'}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(p.id)}
                  title="Remove photo"
                  className="p-1 rounded-full bg-red-600/80 hover:bg-red-600 text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {/* Always visible delete button on mobile */}
              <button
                type="button"
                onClick={() => handleRemove(p.id)}
                className="sm:hidden absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
