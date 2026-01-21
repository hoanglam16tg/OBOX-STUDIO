import React, { useCallback, useState } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { ImageFile } from '../types';

interface ImageUploaderProps {
  onImageSelected: (image: ImageFile | null) => void;
  selectedImage: ImageFile | null;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelected, selectedImage }) => {
  const [isDragging, setIsDragging] = useState(false);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      onImageSelected({
        file,
        previewUrl: URL.createObjectURL(file),
        base64
      });
    };
    reader.readAsDataURL(file);
  }, [onImageSelected]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  }, [processFile]);

  const clearImage = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onImageSelected(null);
  }, [onImageSelected]);

  return (
    <div className="w-full">
      <div
        className={`relative border-2 border-dashed rounded-xl transition-all duration-300 h-80 flex flex-col items-center justify-center cursor-pointer overflow-hidden
          ${isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-slate-600 hover:border-slate-500 bg-slate-800/50'}
          ${selectedImage ? 'border-solid border-slate-700' : ''}
        `}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById('fileInput')?.click()}
      >
        <input
          type="file"
          id="fileInput"
          className="hidden"
          accept="image/*"
          onChange={handleFileInput}
        />

        {selectedImage ? (
          <div className="relative w-full h-full flex items-center justify-center bg-black/20">
             <img 
               src={selectedImage.previewUrl} 
               alt="Original" 
               className="max-w-full max-h-full object-contain p-4"
             />
             <button
               onClick={clearImage}
               className="absolute top-4 right-4 p-2 bg-red-500/80 hover:bg-red-500 text-white rounded-full transition-colors backdrop-blur-sm"
             >
               <X size={20} />
             </button>
             <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-md text-xs font-medium text-white border border-white/10">
                Original Image
             </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-slate-400 p-8 text-center">
            <div className="p-4 rounded-full bg-slate-700/50 mb-4">
              <Upload size={32} />
            </div>
            <p className="text-lg font-medium text-slate-200 mb-2">Click or drag image here</p>
            <p className="text-sm text-slate-500">Supports JPG, PNG, WEBP</p>
          </div>
        )}
      </div>
    </div>
  );
};
