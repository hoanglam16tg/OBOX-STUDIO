export interface ImageFile {
  file: File;
  previewUrl: string;
  base64: string;
}

export interface GenerationBatch {
  id: string;
  prompt: string;
  timestamp: number;
  status: 'loading' | 'success' | 'error';
  images: string[];
  error?: string;
  count: number; // How many were requested
}
