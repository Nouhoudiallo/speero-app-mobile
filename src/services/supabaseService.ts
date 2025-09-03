import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getDatabase } from "../db/database";

// Configuration Supabase - À remplacer par vos vraies clés
const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || "https://your-project.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "your-anon-key";

interface CloudReport {
  id?: string;
  user_id: string;
  title: string;
  description: string;
  category_id: number;
  latitude?: number;
  longitude?: number;
  location_address?: string;
  images?: string;
  severity: string;
  status: string;
  created_at: string;
  updated_at: string;
  device_id: string;
  platform: "ios" | "android";
}

interface CloudUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  image_url?: string;
  phone_number?: string;
  username?: string;
  points: number;
  level: number;
  experience: number;
  bio?: string;
  date_of_birth?: string;
  gender?: string;
  city?: string;
  country?: string;
  created_at: string;
  updated_at: string;
  last_sync_at?: string;
  device_id: string;
  platform: "ios" | "android";
}

export class SupabaseService {
  private static client: SupabaseClient | null = null;

  // Initialiser le client Supabase (sans authentification - gérée par Clerk)
  private static getClient(): SupabaseClient {
    if (!this.client) {
      this.client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          detectSessionInUrl: false,
          autoRefreshToken: false,
        },
        global: {
          headers: {
            "X-Client-Info": "speero-mobile-app",
          },
        },
      });
    }
    return this.client;
  }

  // Obtenir l'ID unique de l'appareil (simplifié)
  private static async getDeviceId(): Promise<string> {
    try {
      // Génération d'un ID simple pour les tests
      // En production, utilisez expo-device ou AsyncStorage pour persister l'ID
      const platform = this.getPlatform();
      const timestamp = Date.now();
      const random = Math.random().toString(36).substr(2, 6);
      return `${platform}_${timestamp}_${random}`;
    } catch (error) {
      console.error("Error getting device ID:", error);
      return `fallback_${Date.now()}`;
    }
  }

  // Détecter la plateforme
  private static getPlatform(): "ios" | "android" {
    const userAgent = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(userAgent)) return "ios";
    return "android";
  }

  // Synchroniser les signalements vers Supabase
  static async syncReportsToCloud(userId: string): Promise<boolean> {
    try {
      const supabase = this.getClient();
      const db = getDatabase();

      // Récupérer tous les signalements locaux de l'utilisateur
      const localReports = db.getAllSync(
        `
        SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC
      `,
        [userId]
      ) as any[];

      const deviceId = await this.getDeviceId();
      const platform = this.getPlatform();

      if (localReports.length === 0) {
        console.log("No reports to sync to cloud");
        return true;
      }

      console.log(`📤 Syncing ${localReports.length} reports to cloud...`);

      // Traiter les signalements par petits lots pour éviter les timeouts
      const batchSize = 5;
      let syncedCount = 0;

      for (let i = 0; i < localReports.length; i += batchSize) {
        const batch = localReports.slice(i, i + batchSize);

        // Préparer les données pour Supabase
        const cloudReports: CloudReport[] = batch.map((report) => ({
          user_id: report.user_id,
          title: report.title,
          description: report.description,
          category_id: report.category_id,
          latitude: report.latitude,
          longitude: report.longitude,
          location_address: report.address, // Mapper la colonne locale "address" vers "location_address" dans le cloud
          images: report.images,
          severity: report.severity,
          status: report.status,
          created_at: report.created_at,
          updated_at: report.updated_at,
          device_id: deviceId,
          platform: platform,
        }));

        // Pour chaque signalement, vérifier s'il existe déjà
        for (const cloudReport of cloudReports) {
          try {
            // Vérifier d'abord si le signalement existe déjà
            const { data: existing } = await supabase
              .from("reports")
              .select("id, updated_at")
              .eq("user_id", cloudReport.user_id)
              .eq("title", cloudReport.title)
              .eq("created_at", cloudReport.created_at)
              .single();

            if (existing) {
              // Le signalement existe déjà, vérifier si une mise à jour est nécessaire
              const localUpdatedAt = new Date(cloudReport.updated_at);
              const cloudUpdatedAt = new Date(existing.updated_at);

              if (localUpdatedAt > cloudUpdatedAt) {
                // Mettre à jour le signalement existant
                const { error: updateError } = await supabase
                  .from("reports")
                  .update({
                    description: cloudReport.description,
                    latitude: cloudReport.latitude,
                    longitude: cloudReport.longitude,
                    location_address: cloudReport.location_address, // Déjà correct car cloudReport.location_address est mappé depuis report.address
                    images: cloudReport.images,
                    severity: cloudReport.severity,
                    status: cloudReport.status,
                    updated_at: cloudReport.updated_at,
                    device_id: cloudReport.device_id,
                    platform: cloudReport.platform,
                  })
                  .eq("id", existing.id);

                if (!updateError) {
                  syncedCount++;
                  console.log(
                    `✅ Updated existing report: ${cloudReport.title}`
                  );
                }
              }
            } else {
              // Nouveau signalement, l'insérer
              const { error: insertError } = await supabase
                .from("reports")
                .insert(cloudReport);

              if (!insertError) {
                syncedCount++;
                console.log(`✅ Inserted new report: ${cloudReport.title}`);
              }
            }
          } catch (reportError) {
            console.error(
              `❌ Error syncing report "${cloudReport.title}":`,
              reportError
            );
            // Continuer avec le prochain signalement même en cas d'erreur
          }
        }
      }

      console.log(
        `✅ Successfully synced ${syncedCount}/${localReports.length} reports to Supabase`
      );
      return true;
    } catch (error) {
      console.error("❌ Error in syncReportsToCloud:", error);
      return false;
    }
  }

  // Synchroniser les signalements depuis Supabase
  static async syncReportsFromCloud(userId: string): Promise<boolean> {
    try {
      const supabase = this.getClient();
      const db = getDatabase();

      // Récupérer les signalements du cloud pour cet utilisateur
      const { data: cloudReports, error } = await supabase
        .from("reports")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching reports from cloud:", error);
        return false;
      }

      if (!cloudReports || cloudReports.length === 0) {
        console.log("No cloud reports found");
        return true;
      }

      // Insérer ou mettre à jour les signalements locaux
      let syncedCount = 0;
      for (const cloudReport of cloudReports) {
        try {
          // Vérifier si le signalement existe déjà localement
          const existing = db.getFirstSync(
            `
            SELECT id FROM reports 
            WHERE user_id = ? AND title = ? AND created_at = ?
          `,
            [cloudReport.user_id, cloudReport.title, cloudReport.created_at]
          );

          if (!existing) {
            // Insérer le nouveau signalement
            db.runSync(
              `
              INSERT INTO reports (
                user_id, category_id, title, description, 
                latitude, longitude, address, images, 
                severity, status, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
              [
                cloudReport.user_id,
                cloudReport.category_id,
                cloudReport.title,
                cloudReport.description,
                cloudReport.latitude,
                cloudReport.longitude,
                cloudReport.location_address, // Nous gardons la valeur du cloud mais l'insérons dans la colonne locale "address"
                cloudReport.images,
                cloudReport.severity,
                cloudReport.status,
                cloudReport.created_at,
                cloudReport.updated_at,
              ]
            );
            syncedCount++;
          }
        } catch (insertError) {
          console.error("Error inserting report:", insertError);
        }
      }

      console.log(`✅ Synced ${syncedCount} reports from Supabase`);
      return true;
    } catch (error) {
      console.error("Error in syncReportsFromCloud:", error);
      return false;
    }
  }

  // Synchroniser les données utilisateur vers Supabase
  static async syncUserToCloud(userId: string): Promise<boolean> {
    try {
      const supabase = this.getClient();
      const db = getDatabase();

      // Récupérer les données utilisateur locales
      const localUser = db.getFirstSync(`SELECT * FROM users WHERE id = ?`, [
        userId,
      ]) as any;

      if (!localUser) {
        console.log("No local user found");
        return false;
      }

      const deviceId = await this.getDeviceId();
      const platform = this.getPlatform();

      // Préparer les données pour Supabase (sans les champs de synchronisation pour éviter les erreurs)
      const cloudUser = {
        id: localUser.id,
        email: localUser.email,
        first_name: localUser.first_name || null,
        last_name: localUser.last_name || null,
        image_url: localUser.image_url || null,
        phone_number: localUser.phone_number || null,
        username: localUser.username || null,
        points: localUser.points || 0,
        level: localUser.level || 1,
        experience: localUser.experience || 0,
        bio: localUser.bio || null,
        date_of_birth: localUser.date_of_birth || null,
        gender: localUser.gender || null,
        city: localUser.city || null,
        country: localUser.country || null,
        updated_at: new Date().toISOString(),
        device_id: deviceId,
        platform: platform,
      };

      // Essayer d'abord une mise à jour
      const { data: updateData, error: updateError } = await supabase
        .from("users")
        .update(cloudUser)
        .eq("id", userId)
        .select();

      // Si la mise à jour échoue (utilisateur n'existe pas), essayer l'insertion
      if (updateError || !updateData || updateData.length === 0) {
        const insertData = {
          ...cloudUser,
          created_at: localUser.created_at || new Date().toISOString(),
        };

        const { data: insertResult, error: insertError } = await supabase
          .from("users")
          .insert(insertData)
          .select();

        if (insertError) {
          // Simplifier le message d'erreur pour le debug
          console.error("Error inserting user to cloud:", {
            message: insertError.message,
            code: insertError.code,
            details: insertError.details,
          });
          return false;
        }

        console.log("✅ User inserted to Supabase");
      } else {
        console.log("✅ User updated in Supabase");
      }

      // Mettre à jour la date de dernière sync locale
      db.runSync(
        `
        UPDATE users SET last_sync_at = ? WHERE id = ?
      `,
        [new Date().toISOString(), userId]
      );

      return true;
    } catch (error) {
      console.error("Error in syncUserToCloud:", error);
      return false;
    }
  }

  // Synchroniser les données utilisateur depuis Supabase
  static async syncUserFromCloud(userId: string): Promise<boolean> {
    try {
      const supabase = this.getClient();
      const db = getDatabase();

      // Récupérer les données utilisateur du cloud
      const { data: cloudUser, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        console.error("Error fetching user from cloud:", error);
        return false;
      }

      if (!cloudUser) {
        console.log("No cloud user found");
        return true;
      }

      // Vérifier si les données cloud sont plus récentes
      const localUser = db.getFirstSync(
        `SELECT updated_at FROM users WHERE id = ?`,
        [userId]
      ) as any;

      if (localUser && localUser.updated_at) {
        const cloudUpdatedAt = new Date(cloudUser.updated_at);
        const localUpdatedAt = new Date(localUser.updated_at);

        if (localUpdatedAt >= cloudUpdatedAt) {
          console.log("Local user data is more recent, skipping cloud sync");
          return true;
        }
      }

      // Mettre à jour les données utilisateur locales
      db.runSync(
        `
        UPDATE users SET 
          email = ?, first_name = ?, last_name = ?, image_url = ?,
          phone_number = ?, username = ?, points = ?, level = ?,
          experience = ?, bio = ?, date_of_birth = ?, gender = ?,
          city = ?, country = ?, updated_at = ?, last_sync_at = ?
        WHERE id = ?
      `,
        [
          cloudUser.email,
          cloudUser.first_name,
          cloudUser.last_name,
          cloudUser.image_url,
          cloudUser.phone_number,
          cloudUser.username,
          cloudUser.points,
          cloudUser.level,
          cloudUser.experience,
          cloudUser.bio,
          cloudUser.date_of_birth,
          cloudUser.gender,
          cloudUser.city,
          cloudUser.country,
          cloudUser.updated_at,
          new Date().toISOString(),
          userId,
        ]
      );

      console.log("✅ User synced from Supabase");
      return true;
    } catch (error) {
      console.error("Error in syncUserFromCloud:", error);
      return false;
    }
  }

  // Synchronisation complète bidirectionnelle améliorée
  static async fullSync(userId: string): Promise<boolean> {
    try {
      console.log("🔄 Starting enhanced full sync with Supabase...");

      // Vérifier la connectivité d'abord
      const isConnected = await this.checkConnection();
      if (!isConnected) {
        throw new Error("Impossible de se connecter au serveur cloud");
      }

      // Étape 1: Synchroniser depuis le cloud en premier (récupérer les nouvelles données)
      // Cela évite de perdre des données créées sur d'autres appareils
      console.log("📥 Syncing FROM cloud first...");
      const userFromCloudSuccess = await this.syncUserFromCloud(userId);
      const reportsFromCloudSuccess = await this.syncReportsFromCloud(userId);

      // Étape 2: Ensuite synchroniser vers le cloud (envoyer nos données locales)
      console.log("📤 Syncing TO cloud...");
      const userToCloudSuccess = await this.syncUserToCloud(userId);
      const reportsToCloudSuccess = await this.syncReportsToCloud(userId);

      // Étape 3: Une dernière synchronisation depuis le cloud pour récupérer
      // d'éventuelles données créées pendant notre sync
      console.log("📥 Final sync FROM cloud...");
      const finalUserFromCloudSuccess = await this.syncUserFromCloud(userId);
      const finalReportsFromCloudSuccess =
        await this.syncReportsFromCloud(userId);

      const success =
        userFromCloudSuccess &&
        reportsFromCloudSuccess &&
        userToCloudSuccess &&
        reportsToCloudSuccess &&
        finalUserFromCloudSuccess &&
        finalReportsFromCloudSuccess;

      if (success) {
        console.log("✅ Enhanced full sync completed successfully");

        // Synchroniser aussi les confirmations de signalements
        try {
          await this.syncReportConfirmations(userId);
        } catch (confirmError) {
          console.warn("Erreur sync confirmations:", confirmError);
          // Ne pas faire échouer toute la sync pour les confirmations
        }
      } else {
        console.log("❌ Enhanced full sync completed with some errors");
      }

      return success;
    } catch (error) {
      console.error("❌ Error in enhanced fullSync:", error);
      return false;
    }
  }

  // Vérifier la connectivité avec Supabase
  static async checkConnection(): Promise<boolean> {
    try {
      const supabase = this.getClient();

      // Test simple avec les catégories (table publique, pas d'auth requise)
      const { data, error } = await supabase
        .from("report_categories")
        .select("id")
        .limit(1);

      if (error) {
        console.error("Supabase connection error:", error);
        return false;
      }

      console.log("✅ Supabase connection OK");
      return true;
    } catch (error) {
      console.error("Error checking Supabase connection:", error);
      return false;
    }
  }

  // Obtenir des statistiques de synchronisation
  static async getSyncStats(userId: string): Promise<{
    totalReports: number;
    syncedReports: number;
    lastSyncAt: string | null;
    isOnline: boolean;
  }> {
    try {
      const db = getDatabase();
      const supabase = this.getClient();

      // Compter les signalements locaux
      const localReportsCount = db.getFirstSync(
        `
        SELECT COUNT(*) as count FROM reports WHERE user_id = ?
      `,
        [userId]
      ) as any;

      // Compter les signalements cloud
      const { count: cloudReportsCount, error } = await supabase
        .from("reports")
        .select("id", { count: "exact" })
        .eq("user_id", userId);

      // Dernière synchronisation
      const user = db.getFirstSync(
        `
        SELECT last_sync_at FROM users WHERE id = ?
      `,
        [userId]
      ) as any;

      const isOnline = await this.checkConnection();

      return {
        totalReports: localReportsCount?.count || 0,
        syncedReports: cloudReportsCount || 0,
        lastSyncAt: user?.last_sync_at || null,
        isOnline,
      };
    } catch (error) {
      console.error("Error getting sync stats:", error);
      return {
        totalReports: 0,
        syncedReports: 0,
        lastSyncAt: null,
        isOnline: false,
      };
    }
  }

  // Synchroniser les confirmations de signalements
  static async syncReportConfirmations(userId: string): Promise<boolean> {
    try {
      const { ReportConfirmationService } = await import(
        "./reportConfirmationService"
      );

      // Synchroniser vers le cloud
      const toCloudSuccess =
        await ReportConfirmationService.syncAllConfirmationsToCloud(userId);

      // Synchroniser depuis le cloud
      const fromCloudSuccess =
        await ReportConfirmationService.syncConfirmationsFromCloud();

      console.log(
        `📝 Report confirmations sync - To cloud: ${toCloudSuccess}, From cloud: ${fromCloudSuccess}`
      );

      return toCloudSuccess && fromCloudSuccess;
    } catch (error) {
      console.error("Error syncing report confirmations:", error);
      return false;
    }
  }
}
