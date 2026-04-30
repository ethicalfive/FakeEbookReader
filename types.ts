/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Chapter {
  id: string;
  title: string;
  content?: string; // Optional because we generate content on demand
  summary: string; // Brief summary used for context in future chapter generations
  pageCount?: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  synopsis: string;
  coverUrl?: string;
  coverColor?: string;
  coverPrompt?: string;
  chapters: Chapter[];
  createdAt: number;
  lastChapterIndex?: number;
  lastPage?: number;
}

export type ReaderTheme = 'light' | 'sepia' | 'dark' | 'paper';

export interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  theme: ReaderTheme;
  fontFamily: 'serif' | 'sans';
  soundEnabled: boolean;
}
