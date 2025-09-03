import { getDatabase } from '../db/database';

interface CloudSyncPayload {
  userId: string;
  reports: any[];
  userStats: any;
  lastSyncAt: string;
  deviceId: string;
  platform: 'ios' | 'android';
}

export class CloudSyncService {
  private static readonly SYNC_ENDPOINT = 'https://your-backend-api.com/sync'; // À remplacer par votre API
  private static readonly DEVICE_ID_KEY = 'device_sync_id';
  
  // Obtenir l'ID unique de l'appareil
  static getDeviceId(): string {
    // Génère un ID unique pour cet appareil
    const existingId = localStorage.getItem(this.DEVICE_ID_KEY);
    if (existingId) return existingId;
    
    const newId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(this.DEVICE_ID_KEY, newId);
    return newId;
  }
  
  // Synchroniser les données vers le cloud
  static async syncToCloud(userId: string): Promise<boolean> {
    try {
      const db = getDatabase();
      
      // Récupérer tous les signalements de l'utilisateur
      const reports = db.getAllSync(`
        SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC
      `, [userId]) as any[];
      
      // Récupérer les stats utilisateur
      const user = db.getFirstSync(`SELECT * FROM users WHERE id = ?`, [userId]) as any;
      const userActions = db.getAllSync(`SELECT * FROM user_actions WHERE user_id = ?`, [userId]) as any[];
      const userBadges = db.getAllSync(`SELECT * FROM user_badges WHERE user_id = ?`, [userId]) as any[];
      
      const payload: CloudSyncPayload = {
        userId,
        reports: reports.map((report: any) => ({
          id: report.id,
          title: report.title,
          description: report.description,
          latitude: report.latitude,
          longitude: report.longitude,
          location_address: report.location_address,
          images: report.images,
          severity: report.severity,
          status: report.status,
          // S'assurer que les données sont au bon format
          createdAt: report.created_at,
          updatedAt: report.updated_at,
          userId: report.user_id,
          categoryId: report.category_id,
        })),
        userStats: {
          user,
          actions: userActions,
          badges: userBadges
        },
        lastSyncAt: new Date().toISOString(),
        deviceId: this.getDeviceId(),
        platform: this.getPlatform()
      };
      
      // Envoyer au serveur (remplacez par votre API)
      const response = await fetch(this.SYNC_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userId}` // Utilisez votre token d'authentification
        },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        // Marquer la dernière synchronisation
        db.runSync(`
          UPDATE users SET last_sync_at = ? WHERE id = ?
        `, [new Date().toISOString(), userId]);
        
        console.log('✅ Data synced to cloud successfully');
        return true;
      } else {
        console.error('❌ Failed to sync to cloud:', response.statusText);
        return false;
      }
      
    } catch (error) {
      console.error('❌ Cloud sync error:', error);
      return false;
    }
  }
  
  // Synchroniser depuis le cloud vers l'appareil local
  static async syncFromCloud(userId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.SYNC_ENDPOINT}/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${userId}`
        }
      });
      
      if (!response.ok) {
        console.log('No cloud data found or error:', response.statusText);
        return false;
      }
      
      const cloudData: CloudSyncPayload = await response.json();
      const db = getDatabase();
      
      // Synchroniser les signalements
      for (const report of cloudData.reports) {
        // Vérifier si le signalement existe déjà
        const existing = db.getFirstSync(`
          SELECT id FROM reports WHERE id = ? OR (user_id = ? AND title = ? AND created_at = ?)
        `, [report.id, report.userId, report.title, report.createdAt]);
        
        if (!existing) {
          // Insérer le nouveau signalement
          db.runSync(`
            INSERT INTO reports (
              user_id, category_id, title, description, 
              latitude, longitude, location_address, images, 
              severity, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            report.userId,
            report.categoryId,
            report.title,
            report.description,
            report.latitude,
            report.longitude,
            report.location_address,
            report.images,
            report.severity,
            report.status,
            report.createdAt,
            report.updatedAt
          ]);
        }
      }
      
      // Synchroniser les stats utilisateur si plus récentes
      if (cloudData.userStats && cloudData.userStats.user) {
        const localUser = db.getFirstSync(`SELECT * FROM users WHERE id = ?`, [userId]) as any;
        const cloudUserUpdatedAt = new Date(cloudData.userStats.user.updated_at || 0);
        const localUserUpdatedAt = new Date(localUser?.updated_at || 0);
        
        if (cloudUserUpdatedAt > localUserUpdatedAt) {
          // Mettre à jour l'utilisateur local avec les données cloud
          db.runSync(`
            UPDATE users SET 
              points = ?, level = ?, experience = ?, bio = ?,
              date_of_birth = ?, gender = ?, city = ?, country = ?,
              updated_at = ?, last_sync_at = ?
            WHERE id = ?
          `, [
            cloudData.userStats.user.points || 0,
            cloudData.userStats.user.level || 1,
            cloudData.userStats.user.experience || 0,
            cloudData.userStats.user.bio,
            cloudData.userStats.user.date_of_birth,
            cloudData.userStats.user.gender,
            cloudData.userStats.user.city,
            cloudData.userStats.user.country,
            cloudData.userStats.user.updated_at,
            new Date().toISOString(),
            userId
          ]);
        }
      }
      
      console.log('✅ Data synced from cloud successfully');
      return true;
      
    } catch (error) {
      console.error('❌ Error syncing from cloud:', error);
      return false;
    }
  }
  
  // Synchronisation bidirectionnelle (merge intelligent)
  static async fullSync(userId: string): Promise<boolean> {
    try {
      // 1. D'abord récupérer les données du cloud
      const cloudSyncSuccess = await this.syncFromCloud(userId);
      
      // 2. Puis envoyer nos données locales
      const localSyncSuccess = await this.syncToCloud(userId);
      
      console.log(`🔄 Full sync completed - Cloud: ${cloudSyncSuccess}, Local: ${localSyncSuccess}`);
      return cloudSyncSuccess || localSyncSuccess;
      
    } catch (error) {
      console.error('❌ Full sync error:', error);
      return false;
    }
  }
  
  // Synchronisation automatique en arrière-plan
  static async autoSync(userId: string): Promise<void> {
    if (!userId) return;
    
    try {
      const db = getDatabase();
      const user = db.getFirstSync(`SELECT last_sync_at FROM users WHERE id = ?`, [userId]) as any;
      
      if (!user) return;
      
      const lastSync = user.last_sync_at ? new Date(user.last_sync_at) : new Date(0);
      const now = new Date();
      const timeDiff = now.getTime() - lastSync.getTime();
      const hoursSinceLastSync = timeDiff / (1000 * 3600);
      
      // Synchroniser si plus de 2 heures depuis la dernière sync
      if (hoursSinceLastSync >= 2) {
        console.log('🔄 Starting auto-sync...');
        await this.fullSync(userId);
      }
      
    } catch (error) {
      console.error('❌ Auto-sync error:', error);
    }
  }
  
  // Détecter la plateforme
  private static getPlatform(): 'ios' | 'android' {
    // Dans React Native, vous pouvez utiliser Platform.OS
    const userAgent = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(userAgent)) return 'ios';
    return 'android';
  }
  
  // Résoudre les conflits de données
  static async resolveConflicts(localData: any, cloudData: any): Promise<any> {
    // Stratégie : le plus récent gagne (last-write-wins)
    const localUpdated = new Date(localData.updated_at || 0);
    const cloudUpdated = new Date(cloudData.updated_at || 0);
    
    if (cloudUpdated > localUpdated) {
      return { ...cloudData, syncSource: 'cloud' };
    } else {
      return { ...localData, syncSource: 'local' };
    }
  }
}
