/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Book } from '../types';
import { BookCard } from './BookCard';
import { Plus, Search, BookMarked, Filter } from 'lucide-react';
import { motion } from 'motion/react';

interface LibraryViewProps {
  books: Book[];
  onAddBook: () => void;
  onOpenBook: (book: Book) => void;
}

export function LibraryView({ books, onAddBook, onOpenBook }: LibraryViewProps) {
  const [search, setSearch] = useState("");

  const filteredBooks = books.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) ||
    b.author.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 pb-20">
      {/* Search & Header */}
      <div className="sticky top-0 z-20 bg-stone-50/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-stone-900 rounded-xl flex items-center justify-center text-white rotate-3">
                <BookMarked className="w-6 h-6" />
             </div>
             <h1 className="font-serif text-2xl font-bold tracking-tight hidden sm:block">Inkweaver</h1>
          </div>

          <div className="flex-1 max-w-md relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 group-focus-within:text-stone-900 transition-colors" />
            <input 
                type="text"
                placeholder="Search your library..."
                className="w-full h-11 pl-11 pr-4 bg-stone-100 border-none rounded-full text-sm focus:ring-2 focus:ring-stone-900 focus:bg-white transition-all outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button 
           onClick={onAddBook}
           className="w-11 h-11 sm:w-auto sm:px-6 bg-stone-900 text-white rounded-full flex items-center justify-center gap-2 hover:bg-stone-800 transition-all shadow-lg active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline font-bold">New Book</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      <main className="max-w-6xl mx-auto px-4 mt-12">
        <div className="flex items-center justify-between mb-8">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                Your Collection
                <span className="px-2 py-0.5 bg-stone-200 rounded text-[10px] font-mono">{filteredBooks.length}</span>
            </h2>
            <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-stone-200 rounded-lg text-stone-400">
                    <Filter className="w-4 h-4" />
                </button>
            </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center">
                <BookMarked className="w-10 h-10 text-stone-200" />
            </div>
            <div className="space-y-1">
                <h3 className="font-bold text-stone-900">No books found</h3>
                <p className="text-stone-400 text-sm max-w-xs">Start by weaving a new story into existence using the generator.</p>
            </div>
            <button 
                onClick={onAddBook}
                className="mt-4 px-6 py-2 border-2 border-stone-900 rounded-full font-bold text-sm hover:bg-stone-900 hover:text-white transition-all"
            >
                Generate First Book
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-8">
            {filteredBooks.map((book, idx) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <BookCard book={book} onClick={() => onOpenBook(book)} />
              </motion.div>
            ))}
          </div>
        )}
      </main>
      
      {/* Footer Branding */}
      <footer className="mt-40 py-12 border-t border-stone-200 flex flex-col items-center gap-2 opacity-30 grayscale pointer-events-none">
         <BookMarked className="w-6 h-6" />
         <span className="font-serif text-xs uppercase tracking-[0.4em]">Inkweaver Narrative Engine</span>
      </footer>
    </div>
  );
}
