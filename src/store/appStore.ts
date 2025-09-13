import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Logger from '../utils/logger';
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
  ensureUserInDatabase: (clerkUser: any) => Promise<void>; // Nouvelle méthode
  
  // Actions - Onboarding
  checkOnboardingStatus: () => Promise<boolean>;
  completeOnboarding: () => Promise<void>;
  shouldShowOnboarding: boolean;
  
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
      
      // Méthode utilitaire pour les erreurs critiques
      handleCriticalError: (error: any, context: string) => void;  // Actions - UI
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
  fetchAllReports: (forceRefresh?: boolean) => Promise<Report[]>; // Nouvelle méthode pour tous les signalements
  fetchUserStats: (forceRefresh?: boolean) => Promise<void>;
  refreshData: () => Promise<void>;
  initializeFromCache: () => void;
  
  // Actions - Initialization
  setInitialized: (initialized: boolean) => void;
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
      shouldShowOnboarding: false,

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
        Logger.debug('📱 Store initialisé depuis le cache');
      },

      // Reports actions
      addReport: async (reportData) => {
        try {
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
        } catch (error) {
          get().handleCriticalError(error, 'création de signalement');
        }
      },

      updateReport: async (id, updates) => {
        try {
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

          // Notification de succès
          get().addNotification({
            type: 'success',
            title: 'Signalement modifié',
            message: 'Les modifications ont été enregistrées.',
          });

          if (get().isOnline) {
            try {
              await get().processPendingActions();
            } catch (error) {
              Logger.error('❌ Erreur lors de la synchronisation de la modification:', error);
              get().addNotification({
                type: 'warning',
                title: 'Synchronisation échouée',
                message: 'La modification sera synchronisée plus tard.',
                persistent: false
              });
            }
          }
        } catch (error) {
          get().handleCriticalError(error, 'modification de signalement');
        }
      },

      deleteReport: async (id) => {
        try {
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
            try {
              await get().processPendingActions();
            } catch (error) {
              Logger.error('❌ Erreur lors de la synchronisation de la suppression:', error);
              get().addNotification({
                type: 'warning',
                title: 'Synchronisation échouée',
                message: 'La suppression sera synchronisée plus tard.',
                persistent: false
              });
            }
          }

          get().addNotification({
            type: 'success',
            title: 'Signalement supprimé',
            message: 'Le signalement a été supprimé.',
          });
        } catch (error) {
          get().handleCriticalError(error, 'suppression de signalement');
        }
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

        Logger.debug('🔄 Début du processus de confirmation:', reportId);

        // ÉTAPE 1: Mise à jour du store local (immédiate)
        Logger.debug('📱 Étape 1: Mise à jour du store local');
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
        Logger.debug('📡 Étape 2: Propagation des données');
        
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
        Logger.debug('☁️ Étape 3: Ajout à la queue de synchronisation cloud');
        get().addPendingAction({
          type: 'CONFIRM_REPORT',
          data: { reportId, userId: currentUser.id },
          maxRetries: 3,
        });

        // ÉTAPE 4: Tenter la synchronisation cloud si en ligne
        if (get().isOnline) {
          Logger.debug('🌐 Tentative de synchronisation cloud immédiate');
          try {
            await get().processPendingActions();
            Logger.debug('✅ Confirmation synchronisée avec le cloud');
            
            // ÉTAPE 5: Rafraîchir les statistiques persistantes après confirmation
            Logger.debug('� Synchronisation des statistiques persistantes...');
            await get().fetchUserStats(true); // Force refresh des stats depuis la DB
            
            // Notification de succès de synchronisation
            get().addNotification({
              type: 'info',
              title: 'Synchronisation réussie',
              message: 'Votre confirmation a été enregistrée sur le serveur.',
            });
          } catch (error) {
            Logger.warn('⚠️ Synchronisation cloud échouée, sera reprise plus tard:', error);
            
            // Notification d'info sur la synchronisation différée
            get().addNotification({
              type: 'warning',
              title: 'Synchronisation en attente',
              message: 'Votre confirmation sera synchronisée dès que possible.',
              persistent: true,
            });
          }
        } else {
          Logger.debug('📴 Hors ligne - synchronisation différée');
          get().addNotification({
            type: 'info',
            title: 'Confirmation sauvegardée',
            message: 'Votre confirmation sera synchronisée une fois connecté.',
            persistent: true,
          });
        }

        Logger.debug('✅ Processus de confirmation terminé');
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

      ensureUserInDatabase: async (clerkUser) => {
        try {
          if (!clerkUser?.id) {
            Logger.error('❌ [ensureUserInDatabase] Aucun utilisateur Clerk fourni');
            get().addNotification({
              type: 'error',
              title: 'Erreur d\'authentification',
              message: 'Aucun utilisateur fourni pour la synchronisation.',
              persistent: true
            });
            return;
          }

          Logger.debug(`🔍 [ensureUserInDatabase] Début pour: ${clerkUser.id}`);
          Logger.debug(`📋 [ensureUserInDatabase] Données utilisateur:`, {
            id: clerkUser.id,
            email: clerkUser.emailAddresses?.[0]?.emailAddress,
            firstName: clerkUser.firstName,
            lastName: clerkUser.lastName
          });

          // Importer dynamiquement pour éviter les cycles de dépendance
          const { CloudUserService } = await import('../services/cloudUserService');

          Logger.debug(`🔍 [ensureUserInDatabase] Vérification existence utilisateur: ${clerkUser.id}`);

          // Vérifier si l'utilisateur existe déjà avec gestion d'erreur robuste
          let existingUser = null;
          let userCheckFailed = false;
          let checkError = null;

          try {
            existingUser = await CloudUserService.getUserProfile(clerkUser.id);
            Logger.debug(`📊 [ensureUserInDatabase] Résultat vérification:`, {
              userExists: !!existingUser,
              userId: existingUser?.id,
              email: existingUser?.email
            });
          } catch (error) {
            checkError = error;
            Logger.warn('⚠️ [ensureUserInDatabase] Erreur lors de la vérification utilisateur:', error);
            userCheckFailed = true;
            
            // Si c'est une erreur réseau, on peut réessayer plus tard
            const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
            if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
              Logger.error('🌐 [ensureUserInDatabase] Erreur réseau détectée');
              get().addNotification({
                type: 'error',
                title: 'Problème de connexion',
                message: 'Impossible de vérifier votre profil en raison d\'un problème de connexion. Vérifiez votre internet.',
                persistent: true,
                action: {
                  label: 'Réessayer',
                  onPress: () => get().ensureUserInDatabase(clerkUser)
                }
              });
              throw new Error('Problème de connexion lors de la vérification utilisateur');
            }
          }

          if (userCheckFailed) {
            // Erreur de vérification, ne pas créer pour éviter les doublons
            Logger.error('❌ [ensureUserInDatabase] Impossible de vérifier l\'utilisateur:', checkError);
            get().addNotification({
              type: 'error',
              title: 'Erreur de base de données',
              message: 'Impossible de vérifier votre profil dans la base de données. Consultez les logs pour plus de détails.',
              persistent: true,
              action: {
                label: 'Voir erreur',
                onPress: () => Logger.error('[Error Details]', checkError)
              }
            });
            throw new Error('Impossible de vérifier l\'existence de l\'utilisateur en base');
          }
          
          if (existingUser) {
            Logger.debug(`✅ [ensureUserInDatabase] Utilisateur existant trouvé: ${existingUser.id}`);
            Logger.debug(`📋 [ensureUserInDatabase] Détails utilisateur existant:`, {
              email: existingUser.email,
              firstName: existingUser.first_name,
              lastName: existingUser.last_name,
              hasCompletedOnboarding: existingUser.has_completed_onboarding,
              lastLogin: existingUser.updated_at
            });
            
            // Mettre à jour le store avec les données existantes
            set({ 
              currentUser: {
                id: existingUser.id,
                first_name: existingUser.first_name || '',
                last_name: existingUser.last_name || '',
                email: existingUser.email,
                image_url: existingUser.image_url,
                phone: existingUser.phone_number,
                created_at: existingUser.created_at,
                last_login: existingUser.updated_at || new Date().toISOString(),
                stats: get().currentUser?.stats || {
                  totalReports: 0,
                  totalConfirmations: 0,
                  recentReports: 0,
                  rank: 1,
                  level: 1,
                  badges: []
                }
              }
            });

            // Mettre à jour le last_login
            try {
              await CloudUserService.recordUserActivity(clerkUser.id, 'login');
              Logger.debug(`✅ [ensureUserInDatabase] Last login mis à jour pour: ${clerkUser.id}`);
            } catch (loginError) {
              Logger.warn(`⚠️ [ensureUserInDatabase] Impossible de mettre à jour last_login:`, loginError);
            }
            
            Logger.debug(`✅ [ensureUserInDatabase] Utilisateur existant synchronisé: ${clerkUser.id}`);
            return;
          }

          // Créer le nouvel utilisateur
          Logger.debug(`➕ [ensureUserInDatabase] Création nouvel utilisateur: ${clerkUser.id}`);
          
          const userData = {
            id: clerkUser.id,
            first_name: clerkUser.firstName || 'Utilisateur',
            last_name: clerkUser.lastName || '',
            email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
            image_url: clerkUser.imageUrl,
            phone_number: clerkUser.phoneNumbers?.[0]?.phoneNumber,
          };

          Logger.debug(`📋 [ensureUserInDatabase] Données à créer:`, userData);

          const newUser = await CloudUserService.createOrUpdateUser(userData);
          
          if (newUser) {
            Logger.debug(`✅ [ensureUserInDatabase] Nouvel utilisateur créé: ${newUser.id}`);
            Logger.debug(`📋 [ensureUserInDatabase] Détails utilisateur créé:`, {
              email: newUser.email,
              firstName: newUser.first_name,
              lastName: newUser.last_name,
              createdAt: newUser.created_at
            });
            
            // Mettre à jour le store avec le nouvel utilisateur
            set({ 
              currentUser: {
                id: newUser.id,
                first_name: newUser.first_name || '',
                last_name: newUser.last_name || '',
                email: newUser.email,
                image_url: newUser.image_url,
                phone: newUser.phone_number,
                created_at: newUser.created_at,
                last_login: newUser.updated_at || new Date().toISOString(),
                stats: {
                  totalReports: 0,
                  totalConfirmations: 0,
                  recentReports: 0,
                  rank: 1,
                  level: 1,
                  badges: []
                }
              }
            });

            // Créer les statistiques par défaut avec service robuste
            try {
              Logger.debug(`📊 [ensureUserInDatabase] Création des statistiques par défaut pour: ${newUser.id}`);
              const { CloudUserStatsServiceRobust } = await import('../services/cloudUserStatsServiceRobust');
              const statsResult = await CloudUserStatsServiceRobust.createDefaultStatsWithFallback(newUser.id);
              
              Logger.debug(`✅ [ensureUserInDatabase] Statistiques créées:`, statsResult);
              
              // Mettre à jour le store avec les statistiques créées (même si fallback)
              set(state => ({
                currentUser: state.currentUser ? {
                  ...state.currentUser,
                  stats: statsResult
                } : null
              }));
              
              Logger.debug(`✅ [ensureUserInDatabase] Statistiques initialisées pour: ${newUser.id}`);
            } catch (statsError) {
              Logger.error(`❌ [ensureUserInDatabase] ERREUR CRITIQUE - Impossible d'initialiser les stats pour ${newUser.id}:`, statsError);
              
              // Afficher l'erreur à l'utilisateur pour debug
              get().addNotification({
                type: 'warning',
                title: 'Statistiques non initialisées',
                message: 'Votre profil a été créé mais les statistiques ne sont pas disponibles. Consultez les logs pour plus de détails.',
                persistent: false,
                action: {
                  label: 'Voir erreur',
                  onPress: () => Logger.error('[Stats Error Details]', statsError)
                }
              });
              
              // Fallback final avec statistiques vides
              const fallbackStats = {
                totalReports: 0,
                totalConfirmations: 0,
                recentReports: 0,
                rank: 1,
                level: 1,
                badges: []
              };
              
              set(state => ({
                currentUser: state.currentUser ? {
                  ...state.currentUser,
                  stats: fallbackStats
                } : null
              }));
            }

            // Notification de bienvenue
            get().addNotification({
              type: 'success',
              title: 'Bienvenue sur Speero !',
              message: 'Votre compte a été créé avec succès. Vous pouvez maintenant signaler les problèmes de circulation.',
              persistent: false
            });
            
            Logger.debug(`🎉 [ensureUserInDatabase] Processus terminé avec succès pour: ${newUser.id}`);
          } else {
            Logger.error('❌ [ensureUserInDatabase] Échec de la création utilisateur - newUser est null');
            get().addNotification({
              type: 'error',
              title: 'Erreur de création de profil',
              message: 'Impossible de créer votre profil. La création a échoué sans erreur explicite.',
              persistent: true,
              action: {
                label: 'Réessayer',
                onPress: () => get().ensureUserInDatabase(clerkUser)
              }
            });
          }

        } catch (error) {
          Logger.error('❌ [ensureUserInDatabase] Erreur lors de la vérification/création utilisateur:', error);
          
          // Afficher les détails de l'erreur dans la console pour debug
          Logger.error('[ensureUserInDatabase] Error details:', {
            errorMessage: error instanceof Error ? error.message : 'Unknown error',
            errorStack: error instanceof Error ? error.stack : undefined,
            clerkUserId: clerkUser?.id,
            timestamp: new Date().toISOString()
          });
          
          // Notification d'erreur plus détaillée selon le type d'erreur
          const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
          const isNetworkError = errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('connection');
          const isRLSError = errorMessage.includes('42501') || errorMessage.includes('RLS') || errorMessage.includes('policy');
          const isDatabaseError = errorMessage.includes('database') || errorMessage.includes('DB') || errorMessage.includes('sql');
          
          let notificationConfig = {
            type: 'error' as const,
            title: 'Erreur de synchronisation',
            message: 'Une erreur s\'est produite lors de la synchronisation de votre profil.',
            persistent: true,
            action: {
              label: 'Réessayer',
              onPress: () => {
                Logger.debug('🔄 [ensureUserInDatabase] Tentative de re-synchronisation utilisateur');
                get().ensureUserInDatabase(clerkUser);
              }
            }
          };

          if (isNetworkError) {
            notificationConfig = {
              ...notificationConfig,
              title: 'Problème de connexion',
              message: 'Vérifiez votre connexion internet. Votre profil sera synchronisé dès que possible.'
            };
          } else if (isRLSError) {
            notificationConfig = {
              ...notificationConfig,
              title: 'Erreur de permissions',
              message: 'Problème de permissions dans la base de données. Contactez le support technique.',
              action: {
                label: 'Voir détails',
                onPress: () => Logger.error('[RLS Error Details]', error)
              }
            };
          } else if (isDatabaseError) {
            notificationConfig = {
              ...notificationConfig,
              title: 'Erreur de base de données',
              message: 'Problème avec la base de données. Réessayez ou contactez le support.',
              action: {
                label: 'Debug',
                onPress: () => Logger.error('[Database Error Details]', error)
              }
            };
          } else {
            notificationConfig.message = `Une erreur inattendue s'est produite: ${errorMessage}`;
          }
          
          get().addNotification(notificationConfig);
        }
      },

      // Onboarding actions
      checkOnboardingStatus: async () => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser?.id) {
            Logger.debug('🔐 Aucun utilisateur connecté pour vérifier l\'onboarding');
            return false;
          }

          // Importer le service utilisateur cloud
          const { CloudUserService } = await import('../services/cloudUserService');
          
          // S'assurer que l'utilisateur existe d'abord
          Logger.debug(`🔍 Vérification existence utilisateur pour onboarding: ${currentUser.id}`);
          let userProfile = await CloudUserService.getUserProfile(currentUser.id);
          
          if (!userProfile) {
            Logger.debug(`➕ Utilisateur non trouvé, création pour onboarding: ${currentUser.id}`);
            // L'utilisateur n'existe pas, le créer d'abord
            await get().ensureUserInDatabase(currentUser);
            
            // Attendre un peu pour s'assurer que la création est terminée
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Récupérer à nouveau le profil
            userProfile = await CloudUserService.getUserProfile(currentUser.id);
          }
          
          const hasCompleted = userProfile?.has_completed_onboarding || false;
          
          Logger.debug(`🎯 Statut onboarding pour ${currentUser.id}:`, hasCompleted);
          
          // Mettre à jour le store
          set({ shouldShowOnboarding: !hasCompleted });
          
          return hasCompleted;
        } catch (error) {
          Logger.error('❌ Erreur lors de la vérification du statut d\'onboarding:', error);
          // En cas d'erreur, considérer que l'onboarding est nécessaire
          set({ shouldShowOnboarding: true });
          return false;
        }
      },

      completeOnboarding: async () => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser?.id) {
            Logger.error('❌ Aucun utilisateur connecté pour marquer l\'onboarding comme terminé');
            return;
          }

          Logger.debug(`✅ Marquage de l'onboarding comme terminé pour ${currentUser.id}`);

          // Importer le service utilisateur cloud
          const { CloudUserService } = await import('../services/cloudUserService');
          
          // S'assurer que l'utilisateur existe d'abord
          Logger.debug(`🔍 Vérification existence utilisateur avant onboarding: ${currentUser.id}`);
          const existingUser = await CloudUserService.getUserProfile(currentUser.id);
          
          if (!existingUser) {
            Logger.debug(`➕ Utilisateur non trouvé, création avant onboarding: ${currentUser.id}`);
            // L'utilisateur n'existe pas, le créer d'abord
            await get().ensureUserInDatabase(currentUser);
            
            // Attendre un peu pour s'assurer que la création est terminée
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          
          // Mettre à jour le statut d'onboarding dans la base de données
          await CloudUserService.completeOnboarding(currentUser.id);
          
          // Mettre à jour le store local
          set({ shouldShowOnboarding: false });
          
          Logger.debug('🎉 Onboarding marqué comme terminé');
          
          // Notification de bienvenue
          get().addNotification({
            type: 'success',
            title: 'Bienvenue dans Speero !',
            message: 'Vous êtes maintenant prêt à utiliser toutes les fonctionnalités de l\'application.',
            persistent: false
          });

        } catch (error) {
          Logger.error('❌ Erreur lors de la finalisation de l\'onboarding:', error);
          get().addNotification({
            type: 'warning',
            title: 'Onboarding terminé',
            message: 'Le statut sera synchronisé dès que possible.',
            persistent: false
          });
        }
      },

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

      // Méthode utilitaire pour gérer les erreurs critiques
      handleCriticalError: (error, context) => {
        Logger.error(`❌ Erreur critique dans ${context}:`, error);
        
        const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
        const isNetworkError = errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('connection');
        
        get().addNotification({
          type: 'error',
          title: `Erreur dans ${context}`,
          message: isNetworkError 
            ? 'Problème de connexion réseau. Vérifiez votre connexion internet.' 
            : `Une erreur inattendue s'est produite: ${errorMessage}`,
          persistent: true,
          action: {
            label: 'Signaler le problème',
            onPress: () => {
              // Ici vous pourriez intégrer un système de rapport d'erreur
              Logger.debug('📧 Rapport d\'erreur demandé:', { error: errorMessage, context });
              get().addNotification({
                type: 'info',
                title: 'Merci pour le signalement',
                message: 'L\'erreur a été enregistrée pour analyse.',
              });
            }
          }
        });
      },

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
            Logger.debug('📱 Utilisation des signalements depuis le cache');
            return;
          }

          // Sinon, charger depuis le serveur
          set({ isLoading: !state.isInitialized }); // Pas de loading si on a déjà des données
          Logger.debug('☁️ Chargement des signalements depuis le serveur...');
          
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

      fetchAllReports: async (forceRefresh = false): Promise<Report[]> => {
        try {
          Logger.debug('☁️ Chargement de TOUS les signalements depuis le serveur...');
          
          const state = get();
          const allReports = await syncService.fetchAllReports(state.currentUser?.id);
          Logger.debug(`✅ ${allReports.length} signalements globaux récupérés`);
          
          // Mettre à jour le store avec tous les signalements si force refresh
          if (forceRefresh) {
            set({ reports: allReports });
            get().updateCacheTimestamp('reports');
          }
          
          return allReports;
        } catch (error) {
          Logger.error('Erreur lors du chargement de tous les signalements:', error);
          return []; // Retourner un tableau vide en cas d'erreur
        }
      },

      fetchUserStats: async (forceRefresh = false) => {
        try {
          const currentUser = get().currentUser;
          if (!currentUser?.id) {
            Logger.warn('No current user ID available for stats');
            return;
          }

          const state = get();
          
          // Si les stats en cache sont valides et qu'on ne force pas le refresh
          if (!forceRefresh && currentUser.stats && state.isCacheValid('userStats') && state.isInitialized) {
            Logger.debug('📱 Utilisation des statistiques depuis le cache');
            return;
          }

          Logger.debug('☁️ Chargement des statistiques depuis le serveur...');
          
          // Importer le service de statistiques persistantes (RLS maintenant désactivé)
          const { CloudUserStatsService } = await import('../services/cloudUserStatsService');
          
          let cloudStats = null;
          
          // Tentative unique avec fallback rapide pour éviter les longs délais
          try {
            cloudStats = await Promise.race([
              CloudUserStatsService.getUserStats(currentUser.id),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Timeout stats')), 3000)
              )
            ]) as any;
          } catch (error) {
            Logger.warn('⚠️ Impossible de charger les statistiques, utilisation des valeurs par défaut:', error);
            // Fallback immédiat avec des stats vides
            cloudStats = {
              totalReports: 0,
              totalConfirmations: 0,
              recentReports: 0,
              rank: 1,
              level: 1,
              badges: [],
              points: 0,
              streakDays: 0
            };
          }
          
          if (cloudStats) {
            // Mettre à jour le store avec les stats persistantes
            get().updateUserStats({
              totalReports: cloudStats.totalReports,
              totalConfirmations: cloudStats.totalConfirmations,
              recentReports: cloudStats.recentReports,
              rank: cloudStats.rank,
              level: cloudStats.level,
              badges: cloudStats.badges,
              points: cloudStats.points,
              streakDays: cloudStats.streakDays
            });
            
            // Mettre à jour l'activité utilisateur (avec persistance)
            await CloudUserStatsService.updateUserActivity(currentUser.id);
            
            get().updateCacheTimestamp('userStats');
            Logger.debug('✅ Statistiques persistantes synchronisées:', cloudStats);
          } else {
            Logger.warn('⚠️ Impossible de récupérer les statistiques persistantes');
          }
        } catch (error) {
          Logger.warn('⚠️ Erreur lors du chargement des statistiques persistantes:', error);
          
          // Notification informative mais non bloquante
          get().addNotification({
            type: 'warning',
            title: 'Synchronisation différée',
            message: 'Les statistiques se synchroniseront automatiquement une fois votre profil initialisé.',
            persistent: false
          });
        }
      },

      refreshData: async () => {
        // Force le refresh de toutes les données
        set({ isRefreshing: true });
        try {
          await get().fetchAllReports(true);
          await get().fetchUserStats(true);
          await get().processPendingActions();
        } finally {
          set({ isRefreshing: false });
        }
      },

      // Initialization actions
      setInitialized: (initialized: boolean) => {
        set({ isInitialized: initialized });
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
        shouldShowOnboarding: state.shouldShowOnboarding,
      }),
      onRehydrateStorage: () => (state) => {
        // Appelé après la restauration du cache
        if (state) {
          state.initializeFromCache();
          
          // Charger les données en arrière-plan si le cache est expiré
          setTimeout(() => {
            if (!state.isCacheValid('reports')) {
              Logger.debug('⏰ Cache des signalements expiré, refresh en arrière-plan');
              state.fetchReports(true);
            }
            if (!state.isCacheValid('userStats')) {
              Logger.debug('⏰ Cache des stats utilisateur expiré, refresh en arrière-plan');
              state.fetchUserStats(true);
            }
          }, 1000); // Délai pour éviter le rush initial
        }
      },
    }
  )
);
