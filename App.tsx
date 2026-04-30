/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Book } from './types';
import { LibraryView } from './components/LibraryView';
import { ReaderView } from './components/ReaderView';
import { GeneratorView } from './components/GeneratorView';
import { AnimatePresence } from 'motion/react';

const LOCAL_STORAGE_KEY = 'inkweaver_library';

const SEED_BOOK: Book = {
  id: 'progenitor',
  title: 'The Silent Clockwork',
  author: 'Elias Thorne',
  genre: 'Steam-Fantasy',
  synopsis: 'In a world where time is a physical resource mined from deep beneath the earth, a young engineer discovers a pocket watch that can record thoughts instead of seconds.',
  coverColor: '#3d2b1f',
  coverUrl: 'https://image.pollinations.ai/prompt/A%20moody%20steam-fantasy%20gear%20city%20at%20twilight%20with%20a%20glowing%20pocket%20watch?width=400&height=600&seed=42&nologo=true',
  createdAt: Date.now(),
  chapters: [
    {
      id: 'ch1',
      title: 'The First Tick',
      summary: 'Introduction to Elias and the Great Gear City.',
      content: 'The city of Aethelgard did not sleep; it ticked. \n\nEvery cobblestone, every gas-lamp, and every breath taken by its residents was regulated by the Great Gear—a monolithic assembly of brass and iron that towered over the skyline. Elias sat at his workbench, his fingers stained with oil and his eyes weary from hours of labor. In his hand held the reason for his exhaustion: a watch that hummed with a frequency he had never heard before.\n\n"It is not measuring time," he whispered to the empty room. "It is listening."'
    },
    {
      id: 'ch2',
      title: 'Echoes of Brass',
      summary: 'Elias explores the city and finds an abnormality.',
    }
  ]
};

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [readingBook, setReadingBook] = useState<Book | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        setBooks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse library", e);
        setBooks([SEED_BOOK]);
      }
    } else {
      setBooks([SEED_BOOK]);
    }
    setIsInitialized(true);
  }, []);

  // Sync to local storage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(books));
    }
  }, [books, isInitialized]);

  const addBook = (book: Book) => {
    setBooks(prev => [book, ...prev]);
    setIsGenerating(false);
    setReadingBook(book);
  };

  const updateBook = (updatedBook: Book) => {
    setBooks(prev => prev.map(b => b.id === updatedBook.id ? updatedBook : b));
    if (readingBook?.id === updatedBook.id) {
      setReadingBook(updatedBook);
    }
  };

  if (!isInitialized) return null;

  return (
    <div className="min-h-screen bg-stone-50 select-none">
      <AnimatePresence mode="wait">
        {readingBook ? (
          <ReaderView 
            key="reader"
            book={readingBook} 
            onBack={() => setReadingBook(null)} 
            onUpdateBook={updateBook}
          />
        ) : (
          <LibraryView 
            key="library"
            books={books} 
            onAddBook={() => setIsGenerating(true)} 
            onOpenBook={setReadingBook}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isGenerating && (
          <GeneratorView 
            onCancel={() => setIsGenerating(false)}
            onBookCreated={addBook}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
