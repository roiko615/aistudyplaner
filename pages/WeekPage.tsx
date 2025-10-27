import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import type { Week, DailyEntry } from '../types';
import { getAICoachComment } from '../services/geminiService';

const WeekPage: React.FC = () => {
  const { weekId } = useParams<{ weekId: string }>();
  const [weekData, setWeekData] = useState<Week | null>(null);
  const [dailyEntries, setDailyEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAi, setLoadingAi] = useState<string | null>(null);

  const fetchWeekData = useCallback(async () => {
    if (!weekId) return;
    try {
      setLoading(true);
      const { data: week, error: weekError } = await supabase
        .from('weeks')
        .select('*')
        .eq('id', weekId)
        .single();
      if (weekError) throw weekError;
      
      if (!week) {
        setWeekData(null);
        setLoading(false);
        return;
      }
      setWeekData(week);

      const { data: entries, error: entriesError } = await supabase
        .from('daily_entries')
        .select('*')
        .eq('week_id', weekId)
        .order('date', { ascending: true });
      if (entriesError) throw entriesError;

      // Ensure 7 days are always present
      const dayMap = new Map((entries || []).map(e => [e.date, e]));
      const weekStartDate = new Date(week.week_start + 'T00:00:00');
      const allDays: DailyEntry[] = [];
      
      for (let i = 0; i < 7; i++) {
        const currentDate = new Date(weekStartDate);
        currentDate.setDate(currentDate.getDate() + i);
        const dateString = currentDate.toISOString().split('T')[0];

        if (dayMap.has(dateString)) {
            // Fix: Cast the result to DailyEntry to satisfy TypeScript.
            allDays.push(dayMap.get(dateString)! as DailyEntry);
        } else {
            // Create a placeholder entry to be upserted
            const newEntry: Omit<DailyEntry, 'id' | 'created_at' | 'updated_at'> = {
                week_id: weekId,
                date: dateString,
                best: 0,
                min: 0,
                study_content: '',
                actual_min: 0,
                reflection: '',
                ai_comment: null,
            };
            const { data: upsertedEntry, error: upsertError } = await supabase
                .from('daily_entries')
                .insert(newEntry)
                .select()
                .single();
            if (upsertError) throw upsertError;
            if (upsertedEntry) {
              allDays.push(upsertedEntry as DailyEntry);
            }
        }
      }
      setDailyEntries(allDays);

    } catch (error: any) {
      console.error('Error fetching week data:', error.message);
    } finally {
      setLoading(false);
    }
  }, [weekId]);

  useEffect(() => {
    fetchWeekData();
  }, [fetchWeekData]);

  const handleWeekGoalChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!weekId || !weekData) return;
    const newGoal = e.target.value;
    setWeekData({ ...weekData, weekly_goal: newGoal });
    await supabase.from('weeks').update({ weekly_goal: newGoal }).eq('id', weekId);
  };

  const handleDailyChange = async (entryId: string, field: keyof DailyEntry, value: string | number) => {
    const updatedEntries = dailyEntries.map(e => e.id === entryId ? { ...e, [field]: value } : e);
    setDailyEntries(updatedEntries);
    await supabase.from('daily_entries').update({ [field]: value }).eq('id', entryId);
  };
  
  const handleGetAiComment = async (entry: DailyEntry) => {
      setLoadingAi(entry.id);
      const comment = await getAICoachComment(entry, weekData?.weekly_goal || '');
      await handleDailyChange(entry.id, 'ai_comment', comment);
      setLoadingAi(null);
  }

  if (loading) {
    return <div className="text-center p-8 text-xl font-semibold">Loading Week Details...</div>;
  }

  if (!weekData) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold text-red-600">Week not found.</h2>
        <Link to="/dashboard" className="text-blue-600 hover:underline mt-4 inline-block">
          &larr; Back to Dashboard
        </Link>
      </div>
    );
  }

  const formattedStartDate = new Date(weekData.week_start + 'T00:00:00').toLocaleDateString();

  return (
    <div className="max-w-full mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-lg">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Week Plan</h1>
          <p className="text-slate-500">記録開始日 (Week starting on): {formattedStartDate}</p>
        </div>
        <Link to="/dashboard" className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition">
          &larr; Back to Dashboard
        </Link>
      </div>
      
      <div className="mb-6 p-4 bg-slate-50 rounded-lg border">
        <label htmlFor="week-goal" className="block text-lg font-semibold text-slate-700 mb-2">
          今週の目標 (Weekly Goal)
        </label>
        <input
          id="week-goal"
          type="text"
          value={weekData.weekly_goal || ''}
          onChange={handleWeekGoalChange}
          placeholder="e.g., Complete Chapter 3 of the textbook..."
          className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse border border-slate-300">
          <thead className="bg-slate-200">
            <tr>
              <th rowSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700">日時 (Date)</th>
              <th colSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700 bg-sky-800 text-white">目標設定(分) (Target min)</th>
              <th rowSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700">勉強内容 (Study Content)</th>
              <th colSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700 bg-orange-500 text-white">実績(分) (Actual min)</th>
              <th rowSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700">一日合計時間 (Daily Total)</th>
              <th rowSpan={2} className="border border-slate-300 p-2 text-sm font-semibold text-slate-700 bg-red-800 text-white">AIコーチコメント (AI Coach)</th>
            </tr>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 p-2 text-xs font-medium text-slate-600 bg-sky-100">ベスト (Best)</th>
              <th className="border border-slate-300 p-2 text-xs font-medium text-slate-600 bg-sky-100">ミニマム (Min)</th>
              <th className="border border-slate-300 p-2 text-xs font-medium text-slate-600 bg-orange-100">実績 (Actual)</th>
              <th className="border border-slate-300 p-2 text-xs font-medium text-slate-600 bg-orange-100">一言振り返るコメント (Reflection)</th>
            </tr>
          </thead>
          <tbody>
            {dailyEntries.map((entry) => (
              <tr key={entry.id} className="hover:bg-slate-50">
                <td className="border border-slate-300 p-2 font-mono text-center text-slate-800">{new Date(entry.date + 'T00:00:00').toLocaleDateString()}</td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={entry.best} onBlur={e => handleDailyChange(entry.id, 'best', parseInt(e.target.value) || 0)} onChange={e => setDailyEntries(dailyEntries.map(d => d.id === entry.id ? {...d, best: parseInt(e.target.value) || 0} : d))} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={entry.min} onBlur={e => handleDailyChange(entry.id, 'min', parseInt(e.target.value) || 0)} onChange={e => setDailyEntries(dailyEntries.map(d => d.id === entry.id ? {...d, min: parseInt(e.target.value) || 0} : d))} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><textarea defaultValue={entry.study_content} onBlur={e => handleDailyChange(entry.id, 'study_content', e.target.value)} className="w-full min-w-[200px] h-24 p-1 rounded-md border-slate-300" placeholder="What did you study?"></textarea></td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={entry.actual_min} onBlur={e => handleDailyChange(entry.id, 'actual_min', parseInt(e.target.value) || 0)} onChange={e => setDailyEntries(dailyEntries.map(d => d.id === entry.id ? {...d, actual_min: parseInt(e.target.value) || 0} : d))} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><textarea defaultValue={entry.reflection} onBlur={e => handleDailyChange(entry.id, 'reflection', e.target.value)} className="w-full min-w-[200px] h-24 p-1 rounded-md border-slate-300" placeholder="How did it go?"></textarea></td>
                <td className="border border-slate-300 p-2 font-bold text-lg text-center text-blue-700">{entry.actual_min} <span className="text-sm font-normal text-slate-500">min</span></td>
                <td className="border border-slate-300 p-2 min-w-[300px]">
                  <div className="flex flex-col h-full justify-between">
                    <div className="text-sm text-slate-700 mb-2 whitespace-pre-wrap flex-grow">{loadingAi === entry.id ? 'Generating...' : entry.ai_comment}</div>
                    <button 
                      onClick={() => handleGetAiComment(entry)}
                      disabled={loadingAi === entry.id}
                      className="w-full mt-auto px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition"
                    >
                      {loadingAi === entry.id ? '...' : 'Get AI Coach Comment'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WeekPage;