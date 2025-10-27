

import React, { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { StudyPlan, DailyEntry } from '../types';
import { getAICoachComment } from '../services/geminiService';

interface WeekViewProps {
  studyPlan: StudyPlan;
  onPlanUpdate: (newPlan: StudyPlan) => void;
}

const WeekView: React.FC<WeekViewProps> = ({ studyPlan, onPlanUpdate }) => {
  const { weekNumber } = useParams<{ weekNumber: string }>();
  const weekNum = parseInt(weekNumber || '1', 10);

  const [loadingAi, setLoadingAi] = useState<number | null>(null);

  const weekData = useMemo(() => {
    return studyPlan.weeks.find((w) => w.week === weekNum);
  }, [studyPlan, weekNum]);
  
  if (!weekData) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold text-red-600">Week not found.</h2>
        <Link to="/" className="text-blue-600 hover:underline mt-4 inline-block">
          &larr; Back to Main Page
        </Link>
      </div>
    );
  }

  const handleWeekGoalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const updatedWeeks = studyPlan.weeks.map((w) =>
      w.week === weekNum ? { ...w, goal: e.target.value } : w
    );
    onPlanUpdate({ ...studyPlan, weeks: updatedWeeks });
  };

  const handleDailyChange = (dayIndex: number, field: string, value: string | number) => {
     const updatedWeeks = studyPlan.weeks.map((w) => {
      if (w.week === weekNum) {
        const updatedDays = w.days.map((d, i) =>
          i === dayIndex ? { ...d, [field]: value } : d
        );
        return { ...w, days: updatedDays };
      }
      return w;
    });
    onPlanUpdate({ ...studyPlan, weeks: updatedWeeks });
  };
  
  const handleGetAiComment = async (dayIndex: number) => {
      setLoadingAi(dayIndex);
      const dayLog = weekData.days[dayIndex];
      // Fix: Mapped dayLog to a DailyEntry compatible object and passed the correct arguments to getAICoachComment.
      const dailyEntryForAI: DailyEntry = {
        id: `day-${dayIndex}`,
        week_id: `week-${weekNum}`,
        date: dayLog.date,
        best: dayLog.bestTarget,
        min: dayLog.minTarget,
        study_content: dayLog.content,
        actual_min: dayLog.actual,
        reflection: dayLog.reflection,
        ai_comment: dayLog.aiComment,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const comment = await getAICoachComment(dailyEntryForAI, weekData.goal);
      handleDailyChange(dayIndex, 'aiComment', comment);
      setLoadingAi(null);
  }

  const firstDay = weekData.days[0].date;

  return (
    <div className="max-w-full mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-lg">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Week {weekNum}</h1>
          <p className="text-slate-500">記録開始日 (Week starting on): {firstDay}</p>
        </div>
        <Link to="/" className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition">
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
          value={weekData.goal}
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
            {weekData.days.map((day, index) => (
              <tr key={index} className="hover:bg-slate-50">
                <td className="border border-slate-300 p-2 font-mono text-center text-slate-800">{day.date}</td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={day.bestTarget} onChange={e => handleDailyChange(index, 'bestTarget', parseInt(e.target.value) || 0)} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={day.minTarget} onChange={e => handleDailyChange(index, 'minTarget', parseInt(e.target.value) || 0)} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><textarea value={day.content} onChange={e => handleDailyChange(index, 'content', e.target.value)} className="w-full min-w-[200px] h-24 p-1 rounded-md border-slate-300" placeholder="What did you study?"></textarea></td>
                <td className="border border-slate-300 p-1"><input type="number" min="0" value={day.actual} onChange={e => handleDailyChange(index, 'actual', parseInt(e.target.value) || 0)} className="w-20 p-1 text-center rounded-md border-slate-300"/></td>
                <td className="border border-slate-300 p-1"><textarea value={day.reflection} onChange={e => handleDailyChange(index, 'reflection', e.target.value)} className="w-full min-w-[200px] h-24 p-1 rounded-md border-slate-300" placeholder="How did it go?"></textarea></td>
                <td className="border border-slate-300 p-2 font-bold text-lg text-center text-blue-700">{day.actual} <span className="text-sm font-normal text-slate-500">min</span></td>
                <td className="border border-slate-300 p-2 min-w-[300px]">
                  <div className="flex flex-col h-full justify-between">
                    <div className="text-sm text-slate-700 mb-2 whitespace-pre-wrap flex-grow">{loadingAi === index ? 'Generating...' : day.aiComment}</div>
                    <button 
                      onClick={() => handleGetAiComment(index)}
                      disabled={loadingAi === index}
                      className="w-full mt-auto px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition"
                    >
                      {loadingAi === index ? '...' : 'Get AI Coach Comment'}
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

export default WeekView;