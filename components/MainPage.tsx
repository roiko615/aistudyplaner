
import React from 'react';
import { Link } from 'react-router-dom';
import type { StudyPlan } from '../types';

interface MainPageProps {
  studyPlan: StudyPlan;
  onPlanUpdate: (newPlan: StudyPlan) => void;
  onStartDateChange: (newStartDate: string) => void;
}

const MainPage: React.FC<MainPageProps> = ({ studyPlan, onPlanUpdate, onStartDateChange }) => {

  const handleYearGoalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onPlanUpdate({ ...studyPlan, yearGoal: e.target.value });
  };
  
  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onStartDateChange(e.target.value);
  };

  return (
    <div className="max-w-7xl mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-lg">
      <header className="mb-8 border-b pb-4">
        <h1 className="text-4xl font-bold text-slate-800">StudySheet</h1>
        <p className="text-slate-500 mt-1">Your journey to success starts here.</p>
      </header>
      
      <div className="mb-10 p-6 bg-slate-50 rounded-xl border border-slate-200">
          <label htmlFor="year-goal" className="block text-xl font-semibold text-slate-700 mb-2">
            Year Goal
          </label>
          <input
            id="year-goal"
            type="text"
            value={studyPlan.yearGoal}
            onChange={handleYearGoalChange}
            placeholder="e.g., Master React and TypeScript, Pass the JLPT N1 exam..."
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
          />
      </div>

       <div className="mb-10 p-6 bg-slate-50 rounded-xl border border-slate-200">
        <label htmlFor="start-date" className="block text-lg font-semibold text-slate-700 mb-2">
          記録開始日を入力→→ (Select Plan Start Date)
        </label>
        <input
          id="start-date"
          type="date"
          value={studyPlan.startDate}
          onChange={handleStartDateChange}
          className="p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-700 mb-4">Weekly goal</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {studyPlan.weeks.map((week) => (
            <Link
              key={week.week}
              to={`/week/${week.week}`}
              className="block text-center p-4 bg-white border-2 border-slate-200 rounded-lg shadow-sm hover:border-blue-500 hover:bg-blue-50 hover:shadow-md transform hover:-translate-y-1 transition-all duration-200"
            >
              <span className="font-bold text-slate-800">Week {week.week}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MainPage;
