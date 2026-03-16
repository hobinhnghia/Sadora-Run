
export enum Team {
  TEAM_A = 'Đội Xanh',
  TEAM_B = 'Đội Đỏ',
  TEAM_C = 'Đội Tím'
}

export interface UserProfile {
  id: string;
  name: string;
  avatar_url: string;
  target_km: number;
  team: Team | null;
  created_at: string;
}

export interface Run {
  id: string;
  user_id: string;
  date: string;
  distance_km: number;
  pace: string; // MM:SS
  created_at: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  avatar: string;
  targetKm: number;
  completedKm: number;
  progressPercent: number;
}

export interface TeamStats {
  team: Team;
  totalTarget: number;
  totalCompleted: number;
  memberCount: number;
}