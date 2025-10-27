import { GoogleGenAI } from "@google/genai";
import type { DailyEntry } from '../types';

export const getAICoachComment = async (
  dailyEntry: DailyEntry,
  weekGoal: string | null
): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
      return "Error: API_KEY is not configured.";
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
      You are a supportive and encouraging AI study coach. Your goal is to provide positive reinforcement and constructive feedback in Japanese. Keep your comments concise, around 2-3 sentences.
      
      Analyze the following study log and provide a motivational comment:
      - Weekly Goal: ${weekGoal || 'Not set'}
      - Date: ${dailyEntry.date}
      - Best Target Time: ${dailyEntry.best} minutes
      - Minimum Target Time: ${dailyEntry.min} minutes
      - Study Content: ${dailyEntry.study_content || 'Not specified'}
      - Actual Study Time: ${dailyEntry.actual_min} minutes
      - User's Reflection: ${dailyEntry.reflection || 'No comment'}

      Based on this, generate a warm and encouraging comment in Japanese.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Error generating AI comment:", error);
    if (error instanceof Error) {
        return `Error: ${error.message}`;
    }
    return "An unknown error occurred while contacting the AI coach.";
  }
};