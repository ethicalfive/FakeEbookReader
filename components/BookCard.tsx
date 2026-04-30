/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Book } from '../types';
import { Book as BookIcon, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface BookCardProps {
  book: Book;
  onClick: () => void;
}

export function BookCard({ book, onClick }: BookCardProps) {
  const chapterCount = book.chapters.length;
  const completedChapters = book.chapters.filter(c => c.content).length;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="group bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col h-full"
      onClick={onClick}
    >
      <div 
        className="aspect-[3/4] relative overflow-hidden flex items-center justify-center border-b border-stone-100"
        style={{ backgroundColor: book.coverColor || '#e5e7eb' }}
      >
        {book.coverUrl ? (
            <img 
                src={book.coverUrl} 
                alt={book.title} 
                className="absolute inset-0 w-full h-full object-cover transition-transform group-hover:scale-110 duration-700"
                referrerPolicy="no-referrer"
            />
        ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-black/40 to-transparent" />
        )}
        
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <h4 className="font-serif text-white font-bold text-sm leading-tight drop-shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {book.title}
            </h4>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-10 text-center">
             <div className="px-2 py-1 bg-black/30 backdrop-blur-md rounded text-[9px] font-bold tracking-[0.2em] uppercase text-white/90 inline-block border border-white/10">
                {book.genre}
             </div>
        </div>

        {!book.coverUrl && <BookIcon className="w-12 h-12 text-white/20 relative z-0" />}
      </div>
      
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-serif text-lg font-bold text-stone-900 line-clamp-2 mb-1 group-hover:text-stone-600 transition-colors">
          {book.title}
        </h3>
        <p className="text-sm text-stone-500 mb-4 italic">
          by {book.author}
        </p>
        
        <div className="mt-auto space-y-3">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>{chapterCount} Chapters</span>
            <span>{completedChapters}/{chapterCount} Read</span>
          </div>
          
          <div className="w-full bg-stone-100 h-1 rounded-full overflow-hidden">
            <div 
              className="bg-stone-400 h-full transition-all duration-1000" 
              style={{ width: `${(completedChapters / chapterCount) * 100}%` }}
            />
          </div>

          <div className="flex items-center gap-1 text-xs font-medium text-stone-600 group-hover:gap-2 transition-all">
            Continue Reading <ChevronRight className="w-3 h-3" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
