import React from 'react';
import { Download, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import { GenerationBatch } from '../types';

interface ResultViewerProps {
  batches: GenerationBatch[];
}

export const ResultViewer: React.FC<ResultViewerProps> = ({ batches }) => {
  const handleDownload = (imageUrl: string, batchId: string, index: number) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `bg-magic-${batchId}-${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-8">
      {batches.map((batch) => (
        <div key={batch.id} className="animate-in fade-in slide-in-from-top-4 duration-500">
          {/* Batch Header */}
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${
                batch.status === 'loading' ? 'bg-blue-400 animate-pulse' :
                batch.status === 'success' ? 'bg-green-400' : 'bg-red-400'
              }`} />
              <p className="text-xs font-mono text-slate-400">
                {new Date(batch.timestamp).toLocaleTimeString()}
              </p>
            </div>
            <p className="text-xs text-slate-500 truncate max-w-[200px]" title={batch.prompt}>
              {batch.prompt}
            </p>
          </div>

          {/* Batch Content */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-4 space-y-4">
            
            {batch.status === 'error' && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400 text-sm">
                <AlertCircle size={16} />
                <span>{batch.error}</span>
              </div>
            )}

            {batch.status === 'loading' && (
              <div className="flex flex-col items-center justify-center py-12 gap-4 text-blue-400/80">
                <RefreshCw className="animate-spin" size={32} />
                <span className="text-sm font-medium animate-pulse">Generating {batch.count} variations...</span>
              </div>
            )}

            {batch.status === 'success' && (
              <div className="grid grid-cols-2 gap-4">
                {batch.images.map((imgSrc, idx) => (
                  <div 
                    key={idx} 
                    className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-900/50 aspect-square"
                  >
                    <img 
                      src={imgSrc} 
                      alt={`Result ${idx}`}
                      className="w-full h-full object-contain p-2"
                    />
                    
                    {/* Always visible download button in bottom right */}
                    <button
                      onClick={() => handleDownload(imgSrc, batch.id, idx)}
                      className="absolute bottom-3 right-3 bg-slate-900/80 hover:bg-black text-white p-2.5 rounded-lg border border-slate-600 hover:border-slate-500 backdrop-blur-md transition-all shadow-lg"
                      title="Download"
                    >
                      <Download size={18} />
                    </button>

                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/50 rounded text-[10px] text-white/70 backdrop-blur-sm pointer-events-none border border-white/5">
                      #{idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
