/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { Book, Chapter } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Generates the blueprint for a fictional book.
 */
export async function generateBookBlueprint(prompt: string): Promise<Partial<Book>> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a detailed blueprint for a fictional book based on this prompt: "${prompt}". 
    Create a unique title, compelling author name, a list of 5-8 chapter titles with short summaries for each, 
    and a visual description for the cover.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          genre: { type: Type.STRING },
          synopsis: { type: Type.STRING },
          coverPrompt: { type: Type.STRING, description: "A detailed visual description for an AI image generator (style, colors, key elements)" },
          coverColor: { type: Type.STRING, description: "A primary CSS color hex/name that represents the mood" },
          chapters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING }
              },
              required: ["title", "summary"]
            }
          }
        },
        required: ["title", "author", "genre", "synopsis", "chapters", "coverPrompt", "coverColor"]
      }
    }
  });

  const data = JSON.parse(response.text);
  return {
    ...data,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    chapters: data.chapters.map((c: any) => ({
      ...c,
      id: crypto.randomUUID()
    }))
  };
}

/**
 * Generates the content for a specific chapter.
 */
export async function generateChapterContent(
  book: Book,
  chapterIndex: number
): Promise<string> {
  const chapter = book.chapters[chapterIndex];
  const previousContext = book.chapters
    .slice(0, chapterIndex)
    .map(c => `Chapter ${c.title}: ${c.summary}`)
    .join("\n");

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Write the full content for CHAPTER ${chapterIndex + 1} of a fictional book.
    
    Book Title: ${book.title}
    Author: ${book.author}
    Genre: ${book.genre}
    Synopsis: ${book.synopsis}
    
    Previous Chapters Summary:
    ${previousContext || "This is the first chapter."}
    
    THIS IS CHAPTER NUMBER: ${chapterIndex + 1}
    Target Chapter Title: ${chapter.title}
    Chapter Summary/Goal: ${chapter.summary}
    
    IMPORTANT: You are writing CHAPTER ${chapterIndex + 1}. Ensure the narrative follows correctly from the previous summaries.
    Write in a prose style appropriate for the genre. Minimum 800 words. Focus on immersive descriptions and dialogue.`,
  });

  return response.text || "Failed to generate chapter content.";
}
