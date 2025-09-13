// Types pour le store global
export interface Report {
  id: string;
  type: string; // Maintenu pour compatibilité
  category_id?: string; // Nouveau champ cohérent avec l'API cloud
  description: string;
  latitude: number;
  longitude: number;
  address: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  confirmations: number;
  status: 'active' | 'resolved' | 'false_alarm' | 'pending' | 'confirmed' | 'rejected';
  imageUrl?: string;
  isLocal?: boolean; // Pour les rapports en attente de sync
  is_confirmed_by_user?: boolean; // Information si l'utilisateur connecté a confirmé ce rapport
}

export interface UserStats {
  totalReports: number;
  totalConfirmations: number;
  recentReports: number;
  rank: number;
  level: number;
  badges: string[];
  points?: number; // Nouveau: système de points
  streakDays?: number; // Nouveau: jours consécutifs d'activité
}

export interface User {
  id: string;
  email: string;
  first_name?: string;  // Correspond à Supabase
  last_name?: string;   // Correspond à Supabase
  username?: string;
  image_url?: string;   // Correspond à Supabase
  phone?: string;
  created_at?: string;  // Correspond à Supabase
  last_login?: string;  // Correspond à Supabase
  stats: UserStats;
}

export interface PendingAction {
  id: string;
  type: 'CREATE_REPORT' | 'CONFIRM_REPORT' | 'DELETE_REPORT' | 'UPDATE_REPORT';
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: number;
  persistent?: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export interface AppState {
  // Data
  reports: Report[];
  currentUser: User | null;
  users: Record<string, User>;
  
  // Loading states
  isLoading: boolean;
  isRefreshing: boolean;
  
  // Sync & offline
  pendingActions: PendingAction[];
  isOnline: boolean;
  lastSyncTime: number;
  
  // Cache management
  cacheTimestamps: {
    reports: number;
    userStats: number;
    users: number;
  };
  cacheValidityPeriod: number; // en millisecondes
  isInitialized: boolean; // Indique si le store a été initialisé depuis la persistance
  
  // Notifications
  notifications: Notification[];
  
  // UI State
  selectedReport: Report | null;
  filters: {
    type: string[];
    status: string[];
    dateRange: [Date, Date] | null;
  };
}
