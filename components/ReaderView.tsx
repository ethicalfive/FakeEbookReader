/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Type, 
  Moon, 
  Sun, 
  Coffee,
  Bookmark,
  Menu,
  Sparkles
} from 'lucide-react';
import { Book, ReaderSettings, Chapter } from '../types';
import { generateChapterContent } from '../services/geminiService';

interface ReaderViewProps {
  book: Book;
  onBack: () => void;
  onUpdateBook: (updatedBook: Book) => void;
}

export function ReaderView({ book, onBack, onUpdateBook }: ReaderViewProps) {
  const [currentChapterIndex, setCurrentChapterIndex] = useState(book.lastChapterIndex ?? 0);
  const [currentPage, setCurrentPage] = useState(book.lastPage ?? 0);
  const [settings, setSettings] = useState<ReaderSettings>({
    fontSize: 20,
    lineHeight: 1.6,
    theme: 'sepia',
    fontFamily: 'serif',
    soundEnabled: true
  });
  const [showSettings, setShowSettings] = useState(false);
  const [isJumpModalOpen, setIsJumpModalOpen] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  
  const [totalPagesInChapter, setTotalPagesInChapter] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const flipSoundRef = useRef<HTMLAudioElement | null>(null);
  const isAutoScrolling = useRef(false);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
  const currentChapter = book.chapters[currentChapterIndex];

  // Load sound
  useEffect(() => {
    flipSoundRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3');
    flipSoundRef.current.volume = 0.3;
  }, []);

  const playFlipSound = () => {
    if (settings.soundEnabled && flipSoundRef.current) {
        flipSoundRef.current.currentTime = 0;
        flipSoundRef.current.play().catch(() => {});
    }
  };

  // Update total pages when content or window size changes
  useEffect(() => {
    const updatePages = () => {
        if (containerRef.current) {
            const { scrollWidth, clientWidth } = containerRef.current;
            if (clientWidth > 0) {
                const count = Math.round(scrollWidth / clientWidth);
                setTotalPagesInChapter(count);
                
                // Update book's chapter record if different
                if (currentChapter && currentChapter.pageCount !== count) {
                    const updatedChapters = [...book.chapters];
                    updatedChapters[currentChapterIndex] = { ...currentChapter, pageCount: count };
                    onUpdateBook({ ...book, chapters: updatedChapters });
                }
            }
        }
    };

    updatePages();
    const observer = new ResizeObserver(updatePages);
    if (containerRef.current) observer.observe(containerRef.current);
    window.addEventListener('resize', updatePages);
    
    // Also check after a short delay for font loading/rendering
    const timer = setTimeout(updatePages, 500);
    
    return () => {
        observer.disconnect();
        window.removeEventListener('resize', updatePages);
        clearTimeout(timer);
    };
  }, [currentChapter?.content, settings.fontSize, settings.fontFamily, book.id]);

  // Helper to handle smooth scroll to a specific page index
  const scrollToPage = (pageIdx: number, behavior: ScrollBehavior = 'smooth') => {
    if (!containerRef.current) return;
    const clientWidth = containerRef.current.clientWidth;
    if (clientWidth === 0) return;

    isAutoScrolling.current = true;
    containerRef.current.scrollTo({
        left: pageIdx * clientWidth,
        behavior
    });
    
    if (behavior === 'smooth') playFlipSound();

    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
        isAutoScrolling.current = false;
        setCurrentPage(pageIdx);
    }, 400); // Approximate duration of smooth scroll
  };

  useEffect(() => {
    // Check if chapter needs generation
    if (!currentChapter.content && !isGenerating) {
        handleGenerateChapter();
    }
  }, [currentChapterIndex]);

  // Sync position back to book
  useEffect(() => {
    onUpdateBook({
        ...book,
        lastChapterIndex: currentChapterIndex,
        lastPage: currentPage
    });
  }, [currentChapterIndex, currentPage]);

  // Handle restoring page position when chapter changes or on mount
  useEffect(() => {
    // When chapter or book changes, we strictly reset to the saved page
    if (containerRef.current) {
        isAutoScrolling.current = true;
        const targetScroll = currentPage * containerRef.current.clientWidth;
        containerRef.current.scrollTo({ 
            left: targetScroll, 
            behavior: 'auto' 
        });
        
        if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
        scrollTimeout.current = setTimeout(() => {
            isAutoScrolling.current = false;
        }, 100);
    }
  }, [currentChapterIndex, book.id]);

  const handleGenerateChapter = async () => {
    const targetIdx = currentChapterIndex;
    const targetChapter = book.chapters[targetIdx];
    if (!targetChapter) return;

    setIsGenerating(true);
    try {
      const content = await generateChapterContent(book, targetIdx);
      const updatedChapters = [...book.chapters];
      updatedChapters[targetIdx] = { ...targetChapter, content };
      onUpdateBook({ ...book, chapters: updatedChapters });
    } catch (error) {
      console.error("Chapter content generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateChapter = (idx: number) => {
    const updatedChapters = [...book.chapters];
    updatedChapters[idx] = { ...updatedChapters[idx], content: undefined };
    onUpdateBook({ ...book, chapters: updatedChapters });
    // The useEffect will trigger generation if we are currently on that chapter
    if (idx === currentChapterIndex) {
        handleGenerateChapter();
    }
  };

  const jumpToChapter = (idx: number) => {
    isAutoScrolling.current = true;
    setCurrentPage(0);
    setCurrentChapterIndex(idx);
    setShowSidebar(false);
    // Restoration effect will handle the scroll reset
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (isAutoScrolling.current) return;
    const target = e.currentTarget;
    const { scrollLeft, clientWidth } = target;
    if (clientWidth === 0) return;
    
    // Use a small threshold to avoid jitter and ensure we've "landed" on a page
    const page = Math.round(scrollLeft / clientWidth);
    const scrollProgress = scrollLeft / clientWidth;
    
    if (Math.abs(scrollProgress - page) < 0.01) {
        if (page !== currentPage) {
            setCurrentPage(page);
        }
    }
  };

  const nextPage = () => {
    if (containerRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
        const currentP = Math.round(scrollLeft / clientWidth);
        const totalP = Math.round(scrollWidth / clientWidth);

        if (currentP < totalP - 1) {
            scrollToPage(currentP + 1);
        } else if (currentChapterIndex < book.chapters.length - 1) {
            setCurrentPage(0);
            setCurrentChapterIndex(prev => prev + 1);
            playFlipSound();
        }
    }
  };

  const prevPage = () => {
    if (containerRef.current) {
        const { scrollLeft, clientWidth } = containerRef.current;
        const currentP = Math.round(scrollLeft / clientWidth);

        if (currentP > 0) {
            scrollToPage(currentP - 1);
        } else if (currentChapterIndex > 0) {
            // GO TO LAST PAGE OF PREVIOUS CHAPTER
            // By setting currentPage to a large number, the restoration effect will
            // scroll to the end of the previous chapter once it loads.
            setCurrentPage(999); 
            setCurrentChapterIndex(prev => prev - 1);
            playFlipSound();
        }
    }
  };

  const getTotalPageNumber = () => {
    let count = 0;
    for (let i = 0; i < currentChapterIndex; i++) {
        count += book.chapters[i].pageCount || 10; // Fallback estimate
    }
    return count + currentPage + 1;
  };

  const getMaxPages = () => {
    return book.chapters.reduce((sum, ch) => sum + (ch.pageCount || 10), 0);
  };

  const jumpToPage = (targetPage: number) => {
    let accumulated = 0;
    let foundChapter = 0;
    let foundPage = 0;

    for (let i = 0; i < book.chapters.length; i++) {
        const chPages = book.chapters[i].pageCount || 10;
        if (accumulated + chPages >= targetPage) {
            foundChapter = i;
            foundPage = targetPage - accumulated - 1;
            break;
        }
        accumulated += chPages;
        // If we reach the end and haven't found it, target last page
        if (i === book.chapters.length - 1) {
            foundChapter = i;
            foundPage = chPages - 1;
        }
    }

    setCurrentChapterIndex(foundChapter);
    setCurrentPage(foundPage);
    setIsJumpModalOpen(false);
  };

  const regenerateCover = () => {
    const newUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(book.coverPrompt || book.title)}?width=800&height=1200&seed=${Math.floor(Math.random() * 1000000)}&nologo=true`;
    onUpdateBook({ ...book, coverUrl: newUrl });
  };

  const themeClasses = {
    light: 'bg-white text-stone-900',
    sepia: 'theme-sepia',
    dark: 'theme-dark',
    paper: 'theme-paper'
  };

  const themeBgHex = {
    light: '#ffffff',
    sepia: '#f4ecd8',
    dark: '#1a1a1a',
    paper: '#ffffff'
  };

  return (
    <div className={`fixed inset-0 flex flex-col font-sans transition-colors duration-500 overflow-hidden ${themeClasses[settings.theme]}`}>
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-4 border-b border-stone-500/10 z-30 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-stone-500/10 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="hidden sm:block">
            <h1 className="font-serif font-bold text-sm truncate max-w-[200px]">{book.title}</h1>
            <p className="text-[10px] opacity-60 uppercase tracking-widest">{currentChapter.title}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
                setJumpPageInput(getTotalPageNumber().toString());
                setIsJumpModalOpen(true);
            }}
            className="flex bg-stone-500/10 rounded-full p-1 h-8 items-center px-3 hover:bg-stone-500/20 transition-colors"
          >
             <span className="text-[10px] font-mono opacity-50">PAGE {getTotalPageNumber()}</span>
          </button>
          <button onClick={() => setShowSidebar(!showSidebar)} className="p-2 hover:bg-stone-500/10 rounded-full">
            <Menu className="w-5 h-5" />
          </button>
          <button onClick={() => setShowSettings(!showSettings)} className="p-2 hover:bg-stone-500/10 rounded-full">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Nav with "Genned Cards" */}
        <AnimatePresence>
            {showSidebar && (
                <motion.div
                    initial={{ x: -400 }}
                    animate={{ x: 0 }}
                    exit={{ x: -400 }}
                    style={{ backgroundColor: themeBgHex[settings.theme] }}
                    className="absolute left-0 top-0 bottom-0 w-80 border-r border-stone-500/10 z-50 p-6 flex flex-col shadow-2xl overflow-y-auto"
                >
                    <div className="flex justify-between items-center mb-8">
                        <h2 className="font-serif text-xl font-bold">Manuscript</h2>
                        <button onClick={() => setShowSidebar(false)} className="p-1 hover:bg-stone-500/10 rounded-full cursor-pointer">
                             <ArrowLeft className="w-4 h-4 opacity-40" />
                        </button>
                    </div>
                    
                    <div className="space-y-4">
                        {book.chapters.map((ch, idx) => (
                            <button
                                key={ch.id}
                                onClick={() => jumpToChapter(idx)}
                                className={`w-full text-left rounded-xl transition-all group overflow-hidden border
                                    ${idx === currentChapterIndex ? 'border-stone-500/40 ring-1 ring-stone-500/20' : 'border-stone-500/10 hover:border-stone-500/30'}`}
                            >
                                <div className="p-3 bg-stone-500/5 flex items-start gap-3">
                                    <div className="w-8 h-8 rounded bg-stone-500/10 flex items-center justify-center shrink-0 font-mono text-xs">
                                        {idx + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <h4 className={`text-xs font-bold truncate ${idx === currentChapterIndex ? 'opacity-100' : 'opacity-60'}`}>
                                                {ch.title}
                                            </h4>
                                            {ch.content && <Sparkles className="w-3 h-3 text-stone-400" />}
                                        </div>
                                        <p className="text-[10px] opacity-40 line-clamp-2 leading-tight italic">
                                            {ch.summary}
                                        </p>
                                    </div>
                                </div>
                                {ch.content ? (
                                    <div className="px-3 py-2 bg-stone-500/2 text-[8px] font-mono opacity-30 flex items-center justify-between">
                                        <span>DRAFT COMPLETED</span>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRegenerateChapter(idx);
                                            }}
                                            className="hover:opacity-100 hover:text-emerald-500 transition-all p-1"
                                            title="Regenerate Chapter"
                                        >
                                            <Sparkles className="w-3 h-3" />
                                        </button>
                                    </div>
                                ) : (
                                     <div className="px-3 py-2 bg-stone-500/2 text-[8px] font-mono opacity-30 flex items-center justify-between">
                                        <span>DRAFT PENDING</span>
                                        <div className="w-1 h-1 rounded-full bg-stone-500 animate-pulse" />
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Reader Body - PAGINATED */}
        <main className="flex-1 flex flex-col relative overflow-hidden">
          {/* Tap Zones */}
          <div 
            className="absolute left-0 inset-y-0 w-[15%] z-50 cursor-w-resize pointer-events-auto" 
            style={{ WebkitTapHighlightColor: 'transparent' }}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                prevPage();
            }}
          />
          <div 
            className="absolute right-0 inset-y-0 w-[15%] z-50 cursor-e-resize pointer-events-auto" 
            style={{ WebkitTapHighlightColor: 'transparent' }}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                nextPage();
            }}
          />

          <div className="flex-1 relative overflow-hidden flex flex-col">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="loader"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center space-y-4"
                >
                  <Sparkles className="w-12 h-12 animate-pulse text-stone-400" />
                  <p className="font-serif italic text-stone-400 text-sm">Consulting the Muses...</p>
                </motion.div>
              ) : (
                <motion.div
                  key={currentChapter.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="w-full h-full flex flex-col"
                >
                    <div 
                        ref={containerRef}
                        onScroll={handleScroll}
                        className={`reader-column-root flex-1 pt-12 sm:pt-20 pb-20 w-full transition-all relative ${settings.fontFamily === 'serif' ? 'font-serif' : 'font-sans'}`}
                        style={{ 
                            fontSize: `${settings.fontSize}px`,
                            lineHeight: settings.lineHeight,
                            columnWidth: '100vw',
                            columnGap: '0',
                        }}
                    >
                        {/* Invisible Snap Points Overlay */}
                        <div className="absolute inset-0 pointer-events-none flex z-0">
                            {Array.from({ length: totalPagesInChapter }).map((_, i) => (
                                <div key={i} className="min-w-full h-full snap-start" />
                            ))}
                        </div>

                        {/* Virtual Cover Page for Chapter 1 */}
                        {currentChapterIndex === 0 && (
                            <div className="min-w-full h-full flex flex-col relative snap-start break-after-column overflow-hidden z-10 group/cover">
                                <div className="absolute inset-0 z-0">
                                    <img 
                                        src={book.coverUrl || `https://image.pollinations.ai/prompt/${encodeURIComponent(book.coverPrompt || book.title)}?width=800&height=1200&seed=1&nologo=true`} 
                                        className="w-full h-full object-cover transition-transform duration-[20s] group-hover/cover:scale-110"
                                        referrerPolicy="no-referrer"
                                        alt="Book Cover"
                                    />
                                    <div className="absolute inset-0 bg-stone-900/30 backdrop-blur-[1px]" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-900/40 to-transparent" />
                                </div>
                                <div className="relative z-10 px-8 py-20 text-center text-white flex flex-col items-center justify-end h-full max-w-2xl mx-auto pb-32">
                                    <motion.div
                                        initial={{ opacity: 0, y: 30 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, ease: "easeOut" }}
                                        className="space-y-8"
                                    >
                                        <div className="inline-block px-5 py-1.5 bg-white/10 backdrop-blur-xl rounded-full border border-white/20 text-[10px] sm:text-xs font-bold tracking-[0.5em] uppercase mb-4 shadow-xl">
                                            {book.genre}
                                        </div>
                                        <div className="space-y-4">
                                            <h1 className="text-6xl sm:text-8xl font-bold font-serif leading-[0.9] drop-shadow-2xl tracking-tighter">
                                                {book.title}
                                            </h1>
                                            <div className="flex items-center justify-center gap-4 py-6">
                                                <div className="h-px w-12 bg-white/20" />
                                                <p className="text-xl sm:text-3xl font-serif italic text-stone-200 drop-shadow-md">
                                                    by {book.author}
                                                </p>
                                                <div className="h-px w-12 bg-white/20" />
                                            </div>
                                        </div>
                                    </motion.div>
                                    
                                    <motion.div 
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: 2, duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                                        className="absolute bottom-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 opacity-50"
                                    >
                                        <div className="w-px h-12 bg-gradient-to-b from-white/0 to-white" />
                                        <span className="text-[10px] tracking-[0.6em] uppercase">Begin the Journey</span>
                                    </motion.div>
                                </div>
                            </div>
                        )}

                        <div className="px-8 sm:px-[15vw] lg:px-[25vw] min-w-full snap-start relative z-10">
                            <div className="mb-8 opacity-40 text-xs tracking-[0.3em] uppercase">
                            {book.title} • {currentChapter.title}
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-bold mb-12 leading-tight">
                                {currentChapter.title}
                            </h2>
                            <div className="article-content leading-relaxed whitespace-pre-wrap">
                                {currentChapter.content || "Initializing fragment..."}
                            </div>
                        </div>

                        {/* End of Book Page */}
                        {currentChapterIndex === book.chapters.length - 1 && (
                            <div className="min-w-full h-full flex flex-col items-center justify-center snap-start relative z-10 px-8 text-center space-y-8 break-before-column">
                                <div className="w-16 h-px bg-stone-500/20" />
                                <h3 className="font-serif text-3xl italic opacity-40">The End</h3>
                                <div className="w-16 h-px bg-stone-500/20" />
                                <p className="text-sm opacity-60 max-w-xs">You have reached the end of the current draft of {book.title}.</p>
                                <button 
                                    onClick={onBack}
                                    className="px-6 py-2 border border-stone-500/20 rounded-full text-xs uppercase tracking-widest hover:bg-stone-500/10 transition-colors pointer-events-auto"
                                >
                                    Return to Library
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Indicators */}
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center px-8 z-20 pointer-events-none">
             <div className="text-[10px] uppercase tracking-widest font-bold opacity-30">
                swipe or tap edges to turn
             </div>
          </div>
        </main>
      </div>

      {/* Setting Panel Overlay */}
        <AnimatePresence>
            {showSettings && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="absolute right-4 top-16 w-80 bg-stone-900 text-white rounded-2xl shadow-2xl p-6 z-50 border border-white/10"
                >
                    <div className="space-y-6">
                        <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Theme</label>
                            <div className="grid grid-cols-4 gap-2">
                                {(['light', 'sepia', 'dark', 'paper'] as const).map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => setSettings(s => ({ ...s, theme: t }))}
                                        className={`h-10 rounded-lg flex items-center justify-center border-2 transition-all
                                            ${settings.theme === t ? 'border-white' : 'border-transparent'}
                                            ${t === 'light' ? 'bg-white' : t === 'sepia' ? 'bg-[#f4ecd8]' : t === 'dark' ? 'bg-[#1a1a1a]' : 'bg-[#fff] border-dashed'}`}
                                    >
                                        {t === 'light' && <Sun className="w-4 h-4 text-stone-900" />}
                                        {t === 'sepia' && <Coffee className="w-4 h-4 text-brown-900" />}
                                        {t === 'dark' && <Moon className="w-4 h-4 text-white" />}
                                        {t === 'paper' && <Sparkles className="w-4 h-4 text-stone-900" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Size</label>
                                <span className="text-xs font-mono">{settings.fontSize}px</span>
                            </div>
                            <input 
                                type="range" min="14" max="32" 
                                value={settings.fontSize} 
                                onChange={(e) => setSettings(s => ({ ...s, fontSize: parseInt(e.target.value) }))}
                                className="w-full accent-white"
                            />
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Font</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, fontFamily: 'sans' }))}
                                    className={`p-2 rounded-lg text-sm transition-all border ${settings.fontFamily === 'sans' ? 'bg-white text-black border-white' : 'border-stone-800 hover:border-stone-600'}`}
                                >
                                    Sans
                                </button>
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, fontFamily: 'serif' }))}
                                    className={`p-2 rounded-lg text-sm transition-all border font-serif ${settings.fontFamily === 'serif' ? 'bg-white text-black border-white' : 'border-stone-800 hover:border-stone-600'}`}
                                >
                                    Serif
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-widest text-stone-500 font-bold">Sound</label>
                            <button 
                                onClick={() => setSettings(s => ({ ...s, soundEnabled: !s.soundEnabled }))}
                                className={`w-full p-3 rounded-xl flex items-center justify-between border transition-all ${settings.soundEnabled ? 'bg-white text-black border-white' : 'border-stone-800 text-stone-400'}`}
                            >
                                <span className="text-xs font-bold uppercase tracking-widest">Page Flip Audio</span>
                                <div className={`w-8 h-4 rounded-full relative transition-colors ${settings.soundEnabled ? 'bg-stone-900' : 'bg-stone-700'}`}>
                                    <div className={`absolute top-1 w-2 h-2 rounded-full transition-all ${settings.soundEnabled ? 'right-1 bg-white' : 'left-1 bg-stone-500'}`} />
                                </div>
                            </button>
                        </div>

                        <div className="pt-4 border-t border-stone-800">
                             <button
                                onClick={regenerateCover}
                                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold uppercase tracking-widest transition-all"
                             >
                                <Sparkles className="w-4 h-4" />
                                Regenerate Cover Art
                             </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Jump to Page Modal */}
        <AnimatePresence>
            {isJumpModalOpen && (
                <div className="absolute inset-0 z-[60] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setIsJumpModalOpen(false)}
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="relative w-full max-w-xs bg-stone-900 text-white p-6 rounded-3xl border border-white/10 shadow-2xl"
                    >
                        <h3 className="font-serif text-xl font-bold mb-4">Jump to Page</h3>
                        <p className="text-[10px] opacity-40 uppercase tracking-widest mb-6">Enter page number (1 - {getMaxPages()})</p>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const p = parseInt(jumpPageInput);
                            if (!isNaN(p)) jumpToPage(p);
                        }}>
                            <input 
                                autoFocus
                                type="number"
                                value={jumpPageInput}
                                onChange={(e) => setJumpPageInput(e.target.value)}
                                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 font-mono text-center text-2xl focus:outline-none focus:ring-2 ring-white/50 mb-6"
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <button type="button" onClick={() => setIsJumpModalOpen(false)} className="py-3 rounded-xl bg-white/5 text-xs font-bold uppercase tracking-widest">Cancel</button>
                                <button type="submit" className="py-3 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-widest">Jump</button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    </div>
  );
}
