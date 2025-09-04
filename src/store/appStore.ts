import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { syncService } from './syncService';
import { AppState, Notification, PendingAction, Report, User } from './types';

interface AppStore extends AppState {
  // Actions - Reports
  addReport: (report: Omit<Report, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateReport: (id: string, updates: Partial<Report>) => Promise<void>;
  deleteReport: (id: string) => Promise<void>;
  confirmReport: (reportId: string) => Promise<void>;
  setReports: (reports: Report[]) => void;
  
  // Actions - User
  setCurrentUser: (user: User | null) => void;
  updateUserStats: (stats: Partial<User['stats']>) => void;
  
  // Actions - Sync
  addPendingAction: (action: Omit<PendingAction, 'id' | 'timestamp' | 'retryCount'>) => void;
  removePendingAction: (id: string) => void;
  processPendingActions: () => Promise<void>;
  setOnlineStatus: (isOnline: boolean) => void;
  forceSync: () => Promise<void>;
  
  // Actions - Notifications
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  
  // Actions - UI
  setSelectedReport: (report: Report | null) => void;
  setFilters: (filters: Partial<AppState['filters']>) => void;
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  
  // Actions - Cache management
  isCacheValid: (cacheType: keyof AppState['cacheTimestamps']) => boolean;
  invalidateCache: (cacheType?: keyof AppState['cacheTimestamps']) => void;
  updateCacheTimestamp: (cacheType: keyof AppState['cacheTimestamps']) => void;
  
  // Actions - Data fetching with smart cache
  fetchReports: (forceRefresh?: boolean) => Promise<void>;
  fetchUserStats: (forceRefresh?: boolean) => Promise<void>;
  refreshData: () => Promise<void>;
  initializeFromCache: () => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Initial state
      reports: [],
      currentUser: null,
      users: {},
      isLoading: false,
      isRefreshing: false,
      pendingActions: [],
      isOnline: true,
      lastSyncTime: 0,
      notifications: [],
      selectedReport: null,
      filters: {
        type: [],
        status: [],
        dateRange: null,
      },
      
      // Cache management state
      cacheTimestamps: {
        reports: 0,
        userStats: 0,
        users: 0,
      },
      cacheValidityPeriod: 5 * 60 * 1000, // 5 minutes en millisecondes
      isInitialized: false,

      // Cache management actions
      isCacheValid: (cacheType) => {
        const now = Date.now();
        const cacheTime = get().cacheTimestamps[cacheType];
        const validityPeriod = get().cacheValidityPeriod;
        return (now - cacheTime) < validityPeriod;
      },

      invalidateCache: (cacheType) => {
        if (cacheType) {
          set((state) => ({
            cacheTimestamps: {
              ...state.cacheTimestamps,
              [cacheType]: 0,
            },
          }));
        } else {
          // Invalider tout le cache
          set({
            cacheTimestamps: {
              reports: 0,
              userStats: 0,
              users: 0,
            },
          });
        }
      },

      updateCacheTimestamp: (cacheType) => {
        set((state) => ({
          cacheTimestamps: {
            ...state.cacheTimestamps,
            [cacheType]: Date.now(),
          },
        }));
      },

      initializeFromCache: () => {
        set({ isInitialized: true });
        console.log('📱 Store initialisé depuis le cache');
      },

      // Reports actions
      addReport: async (reportData) => {
        const currentUser = get().currentUser;
        if (!currentUser?.id) {
          get().addNotification({
            type: 'error',
            title: 'Erreur',
            message: 'Vous devez être connecté pour créer un signalement.',
          });
          return;
        }

        const report: Report = {
          ...reportData,
          id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          confirmations: 0,
          status: 'active', // Définir le statut comme actif par défaut
          isLocal: true,
        };

        // Mise à jour optimiste
        set((state) => ({
          reports: [report, ...state.reports],
        }));

        // Invalider le cache des signalements puisqu'on en ajoute un
        get().invalidateCache('reports');
        get().invalidateCache('userStats'); // Les stats vont changer aussi

        // Ajouter à la queue de sync avec userId
        get().addPendingAction({
          type: 'CREATE_REPORT',
          data: { ...reportData, userId: currentUser.id },
          maxRetries: 3,
        });

        // Tenter la sync immédiatement si en ligne
        if (get().isOnline) {
          await get().processPendingActions();
        }

        // Notification de succès local
        get().addNotification({
          type: 'success',
          title: 'Signalement créé',
          message: 'Votre signalement a été enregistré et sera synchronisé.',
        });
      },

      updateReport: async (id, updates) => {
        // Mise à jour optimiste
        set((state) => ({
          reports: state.reports.map((report) =>
            report.id === id
              ? { ...report, ...updates, updatedAt: new Date().toISOString() }
              : report
          ),
        }));

        // Ajouter à la queue de sync
        get().addPendingAction({
          type: 'UPDATE_REPORT',
          data: { id, updates },
          maxRetries: 3,
        });

        if (get().isOnline) {
          await get().processPendingActions();
        }
      },

      deleteReport: async (id) => {
        const currentUser = get().currentUser;
        if (!currentUser?.id) {
          get().addNotification({
            type: 'error',
            title: 'Erreur',
            message: 'Vous devez être connecté pour supprimer un signalement.',
          });
          return;
        }

        // Mise à jour optimiste
        set((state) => ({
          reports: state.reports.filter((report) => report.id !== id),
        }));

        get().addPendingAction({
          type: 'DELETE_REPORT',
          data: { id, userId: currentUser.id },
          maxRetries: 3,
        });

        if (get().isOnline) {
          await get().processPendingActions();
        }

        get().addNotification({
          type: 'success',
          title: 'Signalement supprimé',
          message: 'Le signalement a été supprimé.',
        });
      },

      confirmReport: async (reportId) => {
        const currentUser = get().currentUser;
        if (!currentUser?.id) {
          get().addNotification({
            type: 'error',
            title: 'Erreur',
            message: 'Vous devez être connecté pour confirmer un signalement.',
          });
          return;
        }

        console.log('🔄 Début du processus de confirmation:', reportId);

        // ÉTAPE 1: Mise à jour du store local (immédiate)
        console.log('📱 Étape 1: Mise à jour du store local');
        set((state) => ({
          reports: state.reports.map((report) =>
            report.id === reportId
              ? { 
                  ...report, 
                  confirmations: report.confirmations + 1,
                  is_confirmed_by_user: true, // Marquer que l'utilisateur a confirmé
                  updatedAt: new Date().toISOString()
                }
              : report
          ),
        }));

        // Mettre à jour les stats utilisateur localement
        get().updateUserStats({
          totalConfirmations: (get().currentUser?.stats?.totalConfirmations || 0) + 1
        });

        // ÉTAPE 2: Propager les données (cache et notification)
        console.log('📡 Étape 2: Propagation des données');
        
        // Invalider le cache car les confirmations changent les stats
        get().invalidateCache('userStats');
        get().invalidateCache('reports');

        // Notification immédiate de succès (UX optimiste)
        get().addNotification({
          type: 'success',
          title: 'Confirmation enregistrée',
          message: 'Votre confirmation sera synchronisée avec le serveur.',
        });

        // ÉTAPE 3: Ajouter à la queue pour synchronisation cloud
        console.log('☁️ Étape 3: Ajout à la queue de synchronisation cloud');
        get().addPendingAction({
          type: 'CONFIRM_REPORT',
          data: { reportId, userId: currentUser.id },
          maxRetries: 3,
        });

        // ÉTAPE 4: Tenter la synchronisation cloud si en ligne
        if (get().isOnline) {
          console.log('🌐 Tentative de synchronisation cloud immédiate');
          try {
            await get().processPendingActions();
            console.log('✅ Confirmation synchronisée avec le cloud');
            
            // ÉTAPE 5: Rafraîchir les données pour obtenir les informations de confirmation à jour
            console.log('🔄 Rafraîchissement des données après confirmation...');
            await get().fetchReports(true);
            
            // Notification de succès de synchronisation
            get().addNotification({
              type: 'info',
              title: 'Synchronisation réussie',
              message: 'Votre confirmation a été enregistrée sur le serveur.',
            });
          } catch (error) {
            console.warn('⚠️ Synchronisation cloud échouée, sera reprise plus tard:', error);
            
            // Notification d'info sur la synchronisation différée
            get().addNotification({
              type: 'warning',
              title: 'Synchronisation en attente',
              message: 'Votre confirmation sera synchronisée dès que possible.',
              persistent: true,
            });
          }
        } else {
          console.log('📴 Hors ligne - synchronisation différée');
          get().addNotification({
            type: 'info',
            title: 'Confirmation sauvegardée',
            message: 'Votre confirmation sera synchronisée une fois connecté.',
            persistent: true,
          });
        }

        console.log('✅ Processus de confirmation terminé');
      },

      setReports: (reports) => set({ reports }),

      // User actions
      setCurrentUser: (user) => set({ currentUser: user }),

      updateUserStats: (stats) =>
        set((state) => ({
          currentUser: state.currentUser
            ? { ...state.currentUser, stats: { ...state.currentUser.stats, ...stats } }
            : null,
        })),

      // Sync actions
      addPendingAction: (actionData) => {
        const action: PendingAction = {
          ...actionData,
          id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
          retryCount: 0,
        };

        set((state) => ({
          pendingActions: [...state.pendingActions, action],
        }));
      },

      removePendingAction: (id) =>
        set((state) => ({
          pendingActions: state.pendingActions.filter((action) => action.id !== id),
        })),

      processPendingActions: async () => {
        const { pendingActions, isOnline } = get();
        
        if (!isOnline || pendingActions.length === 0) return;

        for (const action of pendingActions) {
          try {
            await syncService.processAction(action);
            get().removePendingAction(action.id);
          } catch (error) {
            // Incrémenter le compteur de retry
            const updatedAction = { ...action, retryCount: action.retryCount + 1 };
            
            if (updatedAction.retryCount >= action.maxRetries) {
              // Action échouée définitivement
              get().removePendingAction(action.id);
              get().addNotification({
                type: 'error',
                title: 'Synchronisation échouée',
                message: `L'action "${action.type}" a échoué après ${action.maxRetries} tentatives.`,
                persistent: true,
                action: {
                  label: 'Réessayer',
                  onPress: () => {
                    get().addPendingAction({
                      type: action.type,
                      data: action.data,
                      maxRetries: action.maxRetries,
                    });
                  },
                },
              });
            } else {
              // Réessayer plus tard
              set((state) => ({
                pendingActions: state.pendingActions.map((a) =>
                  a.id === action.id ? updatedAction : a
                ),
              }));
            }
          }
        }

        set({ lastSyncTime: Date.now() });
      },

      setOnlineStatus: (isOnline) => {
        set({ isOnline });
        if (isOnline) {
          // Tenter de synchroniser quand on revient en ligne
          setTimeout(() => get().processPendingActions(), 1000);
        }
      },

      forceSync: async () => {
        set({ isRefreshing: true });
        try {
          await get().fetchReports();
          await get().fetchUserStats();
          await get().processPendingActions();
        } finally {
          set({ isRefreshing: false });
        }
      },

      // Notifications actions
      addNotification: (notificationData) => {
        const notification: Notification = {
          ...notificationData,
          id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
        };

        set((state) => ({
          notifications: [notification, ...state.notifications],
        }));

        // Auto-remove non-persistent notifications
        if (!notification.persistent) {
          setTimeout(() => {
            get().removeNotification(notification.id);
          }, 5000);
        }
      },

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((notif) => notif.id !== id),
        })),

      clearNotifications: () => set({ notifications: [] }),

      // UI actions
      setSelectedReport: (report) => set({ selectedReport: report }),
      setFilters: (filters) => set((state) => ({ filters: { ...state.filters, ...filters } })),
      setLoading: (loading) => set({ isLoading: loading }),
      setRefreshing: (refreshing) => set({ isRefreshing: refreshing }),

      // Data fetching with smart cache
      fetchReports: async (forceRefresh = false) => {
        try {
          const state = get();
          
          // Si on a des données en cache et qu'elles sont valides, et que l'utilisateur ne force pas le refresh
          if (!forceRefresh && state.reports.length > 0 && state.isCacheValid('reports') && state.isInitialized) {
            console.log('📱 Utilisation des signalements depuis le cache');
            return;
          }

          // Sinon, charger depuis le serveur
          set({ isLoading: !state.isInitialized }); // Pas de loading si on a déjà des données
          console.log('☁️ Chargement des signalements depuis le serveur...');
          
          const reports = await syncService.fetchReports(state.currentUser?.id);
          set({ reports });
          get().updateCacheTimestamp('reports');
          
        } catch (error) {
          // Si on a des données en cache en cas d'erreur, les garder
          const hasCache = get().reports.length > 0;
          
          get().addNotification({
            type: hasCache ? 'warning' : 'error',
            title: hasCache ? 'Synchronisation échouée' : 'Erreur de chargement',
            message: hasCache 
              ? 'Impossible de synchroniser. Affichage des données en cache.'
              : 'Impossible de charger les signalements.',
          });
        } finally {
          set({ isLoading: false });
        }
      },

      fetchUserStats: async (forceRefresh = false) => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser?.id) {
            console.warn('No current user ID available for stats');
            return;
          }

          const state = get();
          
          // Si les stats en cache sont valides et qu'on ne force pas le refresh
          if (!forceRefresh && currentUser.stats && state.isCacheValid('userStats') && state.isInitialized) {
            console.log('📱 Utilisation des statistiques depuis le cache');
            return;
          }

          console.log('☁️ Chargement des statistiques depuis le serveur...');
          const stats = await syncService.fetchUserStats(currentUser.id);
          if (stats) {
            get().updateUserStats(stats);
            get().updateCacheTimestamp('userStats');
          }
        } catch (error) {
          console.warn('Erreur lors du chargement des statistiques:', error);
          // En cas d'erreur, on garde les stats existantes sans notification
        }
      },

      refreshData: async () => {
        // Force le refresh de toutes les données
        set({ isRefreshing: true });
        try {
          await get().fetchReports(true);
          await get().fetchUserStats(true);
          await get().processPendingActions();
        } finally {
          set({ isRefreshing: false });
        }
      },
    }),
    {
      name: 'speero-app-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Persister les données importantes et les timestamps de cache
        reports: state.reports,
        currentUser: state.currentUser,
        pendingActions: state.pendingActions,
        filters: state.filters,
        lastSyncTime: state.lastSyncTime,
        cacheTimestamps: state.cacheTimestamps,
        cacheValidityPeriod: state.cacheValidityPeriod,
      }),
      onRehydrateStorage: () => (state) => {
        // Appelé après la restauration du cache
        if (state) {
          state.initializeFromCache();
          
          // Charger les données en arrière-plan si le cache est expiré
          setTimeout(() => {
            if (!state.isCacheValid('reports')) {
              console.log('⏰ Cache des signalements expiré, refresh en arrière-plan');
              state.fetchReports(true);
            }
            if (!state.isCacheValid('userStats')) {
              console.log('⏰ Cache des stats utilisateur expiré, refresh en arrière-plan');
              state.fetchUserStats(true);
            }
          }, 1000); // Délai pour éviter le rush initial
        }
      },
    }
  )
);
