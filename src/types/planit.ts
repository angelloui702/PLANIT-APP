export type PrimaryGoal = 'studies' | 'work' | 'wellness';

export type RoutinePeriod = 'morning' | 'afternoon' | 'night';

export type AppView = 'splash' | 'registration' | 'workspace';

export type WorkspaceTab = 'agenda' | 'focus' | 'habits' | 'profile';

export interface UserProfile {
  name: string;
  alias: string;
  avatar: string;
  pin: string;
  biometricEnabled: boolean;
  goal: PrimaryGoal;
  routine: RoutinePeriod;
  isGuest: boolean;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  period: RoutinePeriod;
  priority: 'alta' | 'media' | 'suave';
  completed: boolean;
  dateKey: string;
  durationMin: number;
  category: string;
}

export interface HabitItem {
  id: string;
  title: string;
  subtitle: string;
  streak: number;
  completedDates: string[];
  targetDaysPerWeek: number;
}

export interface PlanitVaultData {
  profile: UserProfile;
  tasks: TaskItem[];
  habits: HabitItem[];
  focusMinutesTotal: number;
  focusSessionsCompleted: number;
}
