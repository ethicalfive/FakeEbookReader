/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Wand2, Loader2, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateBookBlueprint } from '../services/geminiService';
import { Book } from '../types';

interface GeneratorViewProps {
  onCancel: () => void;
  onBookCreated: (book: Book) => void;
}

const GENRE_SUGGESTIONS = [
  "Hard Sci-Fi", "Dark Academia", "Gothic Horror", "Cyberpunk noir", "Cozy Mystery", "Space Opera"
];

export function GeneratorView({ onCancel, onBookCreated }: GeneratorViewProps) {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [step, setStep] = useState<'input' | 'processing'>('input');

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setStep('processing');
    
    try {
      const blueprint = await generateBookBlueprint(prompt);
      const coverUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(blueprint.coverPrompt || blueprint.title || "")}?width=600&height=900&seed=${Math.floor(Math.random() * 100000)}&nologo=true`;
      onBookCreated({ ...blueprint, coverUrl } as Book);
    } catch (error) {
      console.error("Generator Error:", error);
      setIsGenerating(false);
      setStep('input');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-md"
        onClick={onCancel}
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20"
      >
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-stone-900 flex items-center justify-center text-white">
                <Wand2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-2xl font-bold">Forge a New World</h2>
                <p className="text-sm text-stone-500 italic">Describe the story you want to weave</p>
              </div>
            </div>
            <button 
              onClick={onCancel}
              className="p-2 hover:bg-stone-50 rounded-full transition-colors text-stone-400 hover:text-stone-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <AnimatePresence mode="wait">
            {step === 'input' ? (
              <motion.div
                key="input"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <textarea
                    autoFocus
                    placeholder="E.g. A mystery set in a clockwork city where time is the currency, followed by a lonely detective with a secret..."
                    className="w-full h-40 p-6 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none transition-all resize-none text-lg leading-relaxed placeholder:text-stone-300"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                  
                  <div className="flex flex-wrap gap-2">
                    {GENRE_SUGGESTIONS.map((genre) => (
                      <button
                        key={genre}
                        onClick={() => setPrompt(p => `${p} ${genre}`.trim())}
                        className="px-3 py-1.5 border border-stone-200 rounded-full text-xs font-medium text-stone-500 hover:border-stone-400 hover:text-stone-900 transition-all"
                      >
                        + {genre}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  disabled={!prompt.trim() || isGenerating}
                  onClick={handleGenerate}
                  className="w-full h-16 bg-stone-900 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-3 hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl active:scale-[0.98]"
                >
                  <Sparkles className="w-5 h-5" />
                  Begin Generation
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-12 flex flex-col items-center text-center space-y-6"
              >
                <div className="relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className="w-24 h-24 border-4 border-stone-100 border-t-stone-900 rounded-full"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                     <Sparkles className="w-8 h-8 text-stone-900 animate-pulse" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold font-serif">Weaving the narrative structure...</h3>
                  <p className="text-stone-500 max-w-xs mx-auto text-sm leading-relaxed">
                    Gemini is currently mapping out the genre, themes, and chapter summaries.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
