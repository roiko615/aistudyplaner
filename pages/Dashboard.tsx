import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import type { Week } from '../types'

export default function Dashboard() {
  const [weeks, setWeeks] = useState<Week[]>([]);
  const [loading, setLoading] = useState(true);
  const [newWeekDate, setNewWeekDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchWeeks = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not found");
      
      const { data, error } = await supabase
        .from('weeks')
        .select('*')
        .eq('user_id', user.id)
        .order('week_start', { ascending: false });

      if (error) throw error;
      setWeeks(data || []);
    } catch (error: any) {
      console.error('Error fetching weeks:', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeeks();
  }, [fetchWeeks]);

  const handleCreateWeek = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    // Check if a week with this start date already exists
    const { data: existingWeeks, error: checkError } = await supabase
      .from('weeks')
      .select('id')
      .eq('user_id', user.id)
      .eq('week_start', newWeekDate);

    if (checkError) {
      alert('Error checking for existing weeks.');
      return;
    }

    if (existingWeeks && existingWeeks.length > 0) {
      alert('A plan for this week start date already exists.');
      return;
    }

    const { data, error } = await supabase
        .from('weeks')
        .insert({ user_id: user.id, week_start: newWeekDate, weekly_goal: '' })
        .select()
        .single();
        
    if (error) {
      alert('Error creating new week.');
    } else if (data) {
      await fetchWeeks();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="max-w-7xl mx-auto bg-white p-6 md:p-8 rounded-2xl shadow-lg">
      <header className="flex justify-between items-center mb-8 border-b pb-4">
        <div>
            <h1 className="text-4xl font-bold text-slate-800">Study Dashboard</h1>
            <p className="text-slate-500 mt-1">Your journey to success starts here.</p>
        </div>
        <button onClick={handleLogout} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
            Logout
        </button>
      </header>
      
      <div className="mb-10 p-6 bg-slate-50 rounded-xl border border-slate-200">
          <h2 className="text-xl font-semibold text-slate-700 mb-2">
            Create a New Weekly Plan
          </h2>
          <div className="flex items-center space-x-4">
            <input
              type="date"
              value={newWeekDate}
              onChange={(e) => setNewWeekDate(e.target.value)}
              className="p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition"
            />
            <button onClick={handleCreateWeek} className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition">
                Create Week
            </button>
          </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-700 mb-4">Your Weekly Plans</h2>
        {loading ? <p>Loading plans...</p> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {weeks.length > 0 ? weeks.map((week) => (
                    <Link
                    key={week.id}
                    to={`/week/${week.id}`}
                    className="block text-center p-4 bg-white border-2 border-slate-200 rounded-lg shadow-sm hover:border-blue-500 hover:bg-blue-50 hover:shadow-md transform hover:-translate-y-1 transition-all duration-200"
                    >
                    <span className="font-bold text-slate-800">{week.week_start}</span>
                    </Link>
                )) : <p className="col-span-full text-slate-500">You haven't created any weekly plans yet. Start by creating one above!</p>}
            </div>
        )}
      </div>
    </div>
  );
}