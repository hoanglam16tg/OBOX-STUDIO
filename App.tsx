import React, { useState, useRef } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ResultViewer } from './components/ResultViewer';
import { ImageFile, GenerationBatch } from './types';
import { replaceBackground } from './services/geminiService';
import { Wand2, Sparkles, Briefcase, Utensils, Hand, Layers, Sun, Shuffle, Palette } from 'lucide-react';

const SUGGESTIONS = [
  "on a rustic wooden table in a sunny garden",
  "floating in outer space with colorful nebula",
  "on a marble countertop in a modern kitchen",
  "on a snowy mountain peak at sunset",
  "on a sandy beach with palm tree shadows"
];

// Realistic scenarios: Strictly grounded, real-world photography contexts.
const REALISTIC_PROMPTS = [
  "placed on a dark walnut wooden table in a coffee shop, blurred cafe background, natural window light, photorealistic",
  "held in a hand against a simple grey concrete wall, soft daylight, urban minimalism, real photo",
  "sitting on a white marble kitchen island, morning sunlight casting long shadows, bowl of lemons in background, high resolution",
  "placed on a textured picnic blanket in a park, grass and trees in background, sunny day, shallow depth of field",
  "on a cluttered creative desk with notebooks and a laptop, warm desk lamp lighting, cozy workspace, realistic texture",
  "held by a person wearing a denim jacket, blurred city street background, candid lifestyle shot, natural lighting",
  "resting on a rustic wooden windowsill, rain on the window glass, moody natural light, detailed texture",
  "on a clean white table with a plant leaf casting a shadow, bright and airy aesthetics, professional product photo",
  "sitting on a wooden bookshelf next to old books, warm library atmosphere, soft focus background",
  "placed on a metal bistro table on a balcony, blue sky background, direct sunlight, sharp focus"
];

const MUG_COLORS = [
  "Black", "Red", "Blue", "Yellow", "Pink", "Orange", "Light Green", "Dark Green", "Dark Blue"
];

const App: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<ImageFile | null>(null);
  const [prompt, setPrompt] = useState<string>("");
  const [imageCount, setImageCount] = useState<number>(3); // Default to 3
  
  // Instead of a single result state, we keep a history of batches
  const [batches, setBatches] = useState<GenerationBatch[]>([]);

  // Updated to accept string or array of strings, and optional isFullPrompt flag
  const handleGenerate = async (overridePrompt?: string | string[], isFullPrompt: boolean = false) => {
    // Determine the prompt text for display and logic
    let promptToUse: string | string[] = prompt;
    let displayPrompt = prompt;

    if (overridePrompt) {
      promptToUse = overridePrompt;
      if (Array.isArray(overridePrompt)) {
        if (isFullPrompt && overridePrompt.some(p => p.includes("Change the mug"))) {
          displayPrompt = "Random Background + Mug Color Change";
        } else {
          displayPrompt = "Random Mixed Styles (Hand, Table, Outdoor, etc.)";
        }
      } else {
        displayPrompt = overridePrompt;
        if (!isFullPrompt) {
          setPrompt(overridePrompt); // Update text box only if it's a standard prompt
        }
      }
    } else if (!prompt.trim()) {
      return;
    }
    
    if (!selectedImage) return;

    // Create a new batch entry with a unique ID
    const newBatchId = Date.now().toString();
    const newBatch: GenerationBatch = {
      id: newBatchId,
      prompt: displayPrompt,
      timestamp: Date.now(),
      status: 'loading',
      images: [],
      count: imageCount
    };

    // Prepend the new batch to the UI immediately
    setBatches(prev => [newBatch, ...prev]);

    try {
      // Call service - promptToUse can now be an array
      const newImages = await replaceBackground(selectedImage.base64, promptToUse, imageCount, isFullPrompt);
      
      // Update the specific batch with success
      setBatches(prev => prev.map(batch => 
        batch.id === newBatchId 
          ? { ...batch, status: 'success', images: newImages }
          : batch
      ));
    } catch (error) {
      // Update the specific batch with error
      setBatches(prev => prev.map(batch => 
        batch.id === newBatchId 
          ? { ...batch, status: 'error', error: error instanceof Error ? error.message : "Failed to generate" }
          : batch
      ));
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(suggestion);
  };

  const handleQuickAction = (type: 'office' | 'kitchen' | 'hand' | 'outdoor') => {
    if (!selectedImage) {
      alert("Please upload an image first!");
      return;
    }

    let actionPrompt = "";
    switch (type) {
      case 'office':
        actionPrompt = "a professional wooden office desk with a laptop, notebook, and stationery, soft natural window light, depth of field";
        break;
      case 'kitchen':
        actionPrompt = "a clean modern marble kitchen counter with blurred kitchen appliances in the background, bright morning lighting";
        break;
      case 'hand':
        actionPrompt = "A hand holding the mug by the handle, held naturally away from the camera, design clearly visible. Background soft daylight. Real everyday home scene";
        break;
      case 'outdoor':
        actionPrompt = "a bright outdoor nature setting with sunlight, blurred green trees and park in the background, natural lighting, fresh atmosphere";
        break;
    }
    
    handleGenerate(actionPrompt);
  };

  const handleRandomSurprise = () => {
    if (!selectedImage) {
      alert("Please upload an image first!");
      return;
    }
    
    // Shuffle the realistic prompts array
    const shuffled = [...REALISTIC_PROMPTS].sort(() => 0.5 - Math.random());
    
    // Pick the top N prompts where N is the imageCount
    const selectedPrompts = shuffled.slice(0, imageCount);
    
    handleGenerate(selectedPrompts);
  };

  const handleMugColorSurprise = () => {
    if (!selectedImage) {
      alert("Please upload an image first!");
      return;
    }

    // 1. Shuffle backgrounds
    const shuffledBgs = [...REALISTIC_PROMPTS].sort(() => 0.5 - Math.random());
    
    // 2. Build full prompts with color changes for each image count
    const prompts: string[] = [];
    for (let i = 0; i < imageCount; i++) {
        const bg = shuffledBgs[i % shuffledBgs.length];
        const color = MUG_COLORS[Math.floor(Math.random() * MUG_COLORS.length)];
        
        // Construct a composite prompt
        prompts.push(
            `Change the background to ${bg}. Also, change the mug's handle and inside color to ${color}. Important: Keep the brand logo and the rest of the mug exactly as they are. Photorealistic.`
        );
    }

    // 3. Call generate with isFullPrompt = true
    handleGenerate(prompts, true);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
              OBOX STUDIO
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
          
          {/* Left Column: Input (40% width -> 2/5 columns) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Step 1: Upload */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-blue-400 border border-slate-700">1</span>
                Upload Image
              </div>
              <ImageUploader 
                onImageSelected={(img) => {
                  setSelectedImage(img);
                  // Optionally clear batches on new upload, or keep history. Keeping history is usually better UX.
                  // setBatches([]); 
                }} 
                selectedImage={selectedImage} 
              />
            </div>

            {/* Step 2: Controls */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 uppercase tracking-wider">
                  <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-blue-400 border border-slate-700">2</span>
                  Configuration
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 space-y-3">
                <label className="text-xs font-medium text-slate-400 flex items-center gap-2">
                  <Layers size={14} />
                  Number of images to generate
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((num) => (
                    <button
                      key={num}
                      onClick={() => setImageCount(num)}
                      className={`
                        py-2 rounded-lg text-sm font-semibold transition-all border
                        ${imageCount === num 
                          ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/50' 
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                        }
                      `}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Actions Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleQuickAction('office')}
                  disabled={!selectedImage}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-750 hover:border-indigo-500/50 hover:shadow-indigo-500/10 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
                >
                  <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <Briefcase size={20} />
                  </div>
                  <span className="text-xs font-medium text-slate-300">Office Desk</span>
                </button>

                <button
                  onClick={() => handleQuickAction('kitchen')}
                  disabled={!selectedImage}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-750 hover:border-orange-500/50 hover:shadow-orange-500/10 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
                >
                  <div className="p-3 rounded-full bg-orange-500/10 text-orange-400 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <Utensils size={20} />
                  </div>
                  <span className="text-xs font-medium text-slate-300">Kitchen</span>
                </button>

                <button
                  onClick={() => handleQuickAction('hand')}
                  disabled={!selectedImage}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-750 hover:border-emerald-500/50 hover:shadow-emerald-500/10 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
                >
                  <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <Hand size={20} />
                  </div>
                  <span className="text-xs font-medium text-slate-300">Held by Hand</span>
                </button>

                <button
                  onClick={() => handleQuickAction('outdoor')}
                  disabled={!selectedImage}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-750 hover:border-sky-500/50 hover:shadow-sky-500/10 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
                >
                  <div className="p-3 rounded-full bg-sky-500/10 text-sky-400 group-hover:bg-sky-500 group-hover:text-white transition-colors">
                    <Sun size={20} />
                  </div>
                  <span className="text-xs font-medium text-slate-300">Outdoors</span>
                </button>
              </div>

              {/* Random Button */}
              <button
                onClick={handleRandomSurprise}
                disabled={!selectedImage}
                className={`
                  w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all border border-dashed active:scale-[0.98]
                  ${!selectedImage
                    ? 'bg-slate-800/50 text-slate-600 border-slate-700 cursor-not-allowed'
                    : 'bg-slate-800/50 text-purple-300 border-purple-500/50 hover:bg-purple-500/10 hover:border-purple-400 hover:text-purple-200 hover:shadow-lg hover:shadow-purple-900/20'
                  }
                `}
              >
                <Shuffle size={16} />
                Random Background
              </button>

              {/* Change Color Accent Mug Button */}
              <button
                onClick={handleMugColorSurprise}
                disabled={!selectedImage}
                className={`
                  w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all border border-dashed active:scale-[0.98]
                  ${!selectedImage
                    ? 'bg-slate-800/50 text-slate-600 border-slate-700 cursor-not-allowed'
                    : 'bg-slate-800/50 text-pink-300 border-pink-500/50 hover:bg-pink-500/10 hover:border-pink-400 hover:text-pink-200 hover:shadow-lg hover:shadow-pink-900/20'
                  }
                `}
              >
                <Palette size={16} />
                Change Color Accent Mug
              </button>
              
              <div className="relative pt-2">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Or describe your own background (e.g., on a shiny marble table)..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none h-24 text-sm"
                />
              </div>

              {/* Suggestions */}
              <div className="space-y-2">
                <p className="text-xs text-slate-500 font-medium">More ideas:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(s)}
                      className="text-xs px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors text-left"
                    >
                      {s.slice(0, 30)}...
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Generate Button */}
            <button
              onClick={() => handleGenerate()}
              disabled={!selectedImage || !prompt}
              className={`
                w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98]
                ${(!selectedImage || !prompt) 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' 
                  : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-blue-900/20 hover:shadow-blue-900/40'
                }
              `}
            >
              <Sparkles size={20} />
              Generate ({imageCount})
            </button>

          </div>

          {/* Right Column: Result (60% width -> 3/5 columns) */}
          <div className="lg:col-span-3 space-y-6">
             <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-blue-400 border border-slate-700">3</span>
                Results Stream
              </div>
            
            <div className="space-y-4">
               {batches.length === 0 ? (
                 <div className="h-80 border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-600 bg-slate-800/20">
                   <div className="w-16 h-16 rounded-2xl bg-slate-800 mb-4 flex items-center justify-center">
                      <Wand2 className="text-slate-600" size={32} />
                   </div>
                   <p className="font-medium">Ready to transform</p>
                   <p className="text-sm opacity-60">Upload and choose a style</p>
                 </div>
               ) : (
                 <ResultViewer batches={batches} />
               )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;