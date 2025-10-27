export interface Week {
  id: string;
  user_id: string;
  week_start: string;
  weekly_goal: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyEntry {
  id: string;
  week_id: string;
  date: string;
  best: number;
  min: number;
  study_content: string;
  actual_min: number;
  reflection: string;
  ai_comment: string | null;
  created_at: string;
  updated_at: string;
}

// Fix: Add missing StudyPlan related types that are used in legacy components.
export interface StudyPlanDay {
  date: string;
  bestTarget: number;
  minTarget: number;
  content: string;
  actual: number;
  reflection: string;
  aiComment: string | null;
}

export interface StudyPlanWeek {
  week: number;
  goal: string;
  days: StudyPlanDay[];
}

export interface StudyPlan {
  yearGoal: string;
  startDate: string;
  weeks: StudyPlanWeek[];
}
