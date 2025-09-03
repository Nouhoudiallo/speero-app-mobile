import { getDatabase, type Report, type ReportCategory } from '../db/database';

export class ReportService {
  // Créer un nouveau signalement
  static async createReport(reportData: {
    userId: string;
    title: string;
    description: string;
    categoryId: number;
    location?: {
      latitude: number;
      longitude: number;
      address?: string;
    };
    images?: string[];
    severity?: 'low' | 'medium' | 'high' | 'critical';
  }): Promise<Report | null> {
    try {
      console.log('Creating report with data:', {
        userId: reportData.userId,
        title: reportData.title,
        categoryId: reportData.categoryId,
        severity: reportData.severity || 'medium'
      });

      const result = getDatabase().runSync(`
        INSERT INTO reports (
          user_id, title, description, category_id, latitude, longitude, 
          address, images, severity, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `, [
        reportData.userId,
        reportData.title,
        reportData.description,
        reportData.categoryId,
        reportData.location?.latitude || null,
        reportData.location?.longitude || null,
        reportData.location?.address || null,
        reportData.images ? JSON.stringify(reportData.images) : null,
        reportData.severity || 'medium'
      ]);

      const reportId = result.lastInsertRowId;
      console.log('Report created with ID:', reportId);
      
      // Ajouter des points à l'utilisateur
      const { UserService } = await import('./userServiceNew');
      await UserService.addPoints(
        reportData.userId, 
        'report_created', 
        20, 
        'Nouveau signalement'
      );

      // Récupérer et retourner le signalement créé
      const createdReport = await this.getReportById(Number(reportId));
      console.log('Created report details:', createdReport ? 'Found' : 'Not found');
      return createdReport;
    } catch (error) {
      console.error('Error creating report:', error);
      return null;
    }
  }

  // Obtenir un signalement par ID
  static async getReportById(reportId: number): Promise<Report | null> {
    try {
      const report = getDatabase().getFirstSync(`
        SELECT 
          r.*, 
          rc.name as category_name,
          rc.icon as category_icon,
          rc.color as category_color,
          u.first_name,
          u.last_name,
          u.username,
          u.image_url as user_image_url
        FROM reports r
        INNER JOIN report_categories rc ON r.category_id = rc.id
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
      `, [reportId]) as any;

      if (!report) return null;

      return {
        ...report,
        // Conversion des noms de colonnes SQLite vers camelCase pour getReportById
        createdAt: report.created_at,
        updatedAt: report.updated_at,
        userId: report.user_id,
        categoryId: report.category_id,
        adminNote: report.admin_note,
        images: report.images ? JSON.parse(report.images) : [],
        category: {
          id: report.category_id,
          name: report.category_name,
          icon: report.category_icon,
          color: report.category_color,
          isActive: true
        },
        user: {
          id: report.user_id,
          firstName: report.first_name,
          lastName: report.last_name,
          username: report.username,
          imageUrl: report.user_image_url
        }
      };
    } catch (error) {
      console.error('Error getting report:', error);
      return null;
    }
  }

  // Obtenir tous les signalements avec filtres
  static async getReports(options: {
    userId?: string;
    status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
    categoryId?: number;
    limit?: number;
    offset?: number;
    sortBy?: 'created_at' | 'updated_at' | 'severity' | 'status';
    sortOrder?: 'ASC' | 'DESC';
  } = {}): Promise<Report[]> {
    try {
      let query = `
        SELECT 
          r.*, 
          rc.name as category_name,
          rc.icon as category_icon,
          rc.color as category_color,
          u.first_name,
          u.last_name,
          u.username,
          u.image_url as user_image_url
        FROM reports r
        INNER JOIN report_categories rc ON r.category_id = rc.id
        LEFT JOIN users u ON r.user_id = u.id
        WHERE 1=1
      `;
      
      const params: any[] = [];

      if (options.userId) {
        query += ` AND r.user_id = ?`;
        params.push(options.userId);
      }

      if (options.status) {
        query += ` AND r.status = ?`;
        params.push(options.status);
      }

      if (options.categoryId) {
        query += ` AND r.category_id = ?`;
        params.push(options.categoryId);
      }

      // Tri
      const sortBy = options.sortBy || 'created_at';
      const sortOrder = options.sortOrder || 'DESC';
      query += ` ORDER BY r.${sortBy} ${sortOrder}`;

      // Limite et offset
      if (options.limit) {
        query += ` LIMIT ?`;
        params.push(options.limit);
        
        if (options.offset) {
          query += ` OFFSET ?`;
          params.push(options.offset);
        }
      }

      const reports = getDatabase().getAllSync(query, params) as any[];

      return reports.map(report => ({
        ...report,
        // Conversion des noms de colonnes SQLite vers camelCase pour getReports
        createdAt: report.created_at,
        updatedAt: report.updated_at,
        userId: report.user_id,
        categoryId: report.category_id,
        adminNote: report.admin_note,
        images: report.images ? JSON.parse(report.images) : [],
        category: {
          id: report.category_id,
          name: report.category_name,
          icon: report.category_icon,
          color: report.category_color,
          isActive: true
        },
        user: {
          id: report.user_id,
          firstName: report.first_name,
          lastName: report.last_name,
          username: report.username,
          imageUrl: report.user_image_url
        }
      }));
    } catch (error) {
      console.error('Error getting reports:', error);
      return [];
    }
  }

  // Obtenir les signalements d'un utilisateur
  static async getUserReports(userId: string, limit: number = 50): Promise<Report[]> {
    console.log('Getting user reports for userId:', userId);
    const reports = await this.getReports({ userId, limit });
    console.log('Found reports for user:', reports.length);
    return reports;
  }

  // Mettre à jour le statut d'un signalement
  static async updateReportStatus(
    reportId: number, 
    status: 'pending' | 'in_progress' | 'resolved' | 'rejected',
    adminNote?: string
  ): Promise<Report | null> {
    try {
      const updateParams = [status, new Date().toISOString()];
      let query = `UPDATE reports SET status = ?, updated_at = ?`;

      if (adminNote) {
        query += `, admin_note = ?`;
        updateParams.push(adminNote);
      }

      query += ` WHERE id = ?`;
      updateParams.push(reportId.toString());

      getDatabase().runSync(query, updateParams);

      // Si le signalement est résolu, ajouter des points bonus
      if (status === 'resolved') {
        const report = await this.getReportById(reportId);
        if (report) {
          // Récupérer l'utilisateur du rapport pour les points
          const reportForPoints = getDatabase().getFirstSync(`
            SELECT user_id FROM reports WHERE id = ?
          `, [reportId.toString()]) as { user_id: string } | null;
          
          if (reportForPoints) {
            const { UserService } = await import('./userServiceNew');
            await UserService.addPoints(
              reportForPoints.user_id, 
              'report_resolved', 
              30, 
              'Signalement résolu'
            );
          }
        }
      }

      return await this.getReportById(reportId);
    } catch (error) {
      console.error('Error updating report status:', error);
      return null;
    }
  }

  // Supprimer un signalement
  static async deleteReport(reportId: number, userId?: string): Promise<boolean> {
    try {
      let query = `DELETE FROM reports WHERE id = ?`;
      const params = [reportId.toString()];

      if (userId) {
        query += ` AND user_id = ?`;
        params.push(userId);
      }

      const result = getDatabase().runSync(query, params);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting report:', error);
      return false;
    }
  }

  // Obtenir toutes les catégories de signalements
  static async getReportCategories(): Promise<ReportCategory[]> {
    try {
      return getDatabase().getAllSync(`
        SELECT * FROM report_categories WHERE is_active = 1 ORDER BY name ASC
      `) as ReportCategory[];
    } catch (error) {
      console.error('Error getting report categories:', error);
      return [];
    }
  }

  // Obtenir les statistiques des signalements
  static async getReportStatistics(userId?: string) {
    try {
      let baseQuery = '';
      const params: any[] = [];

      if (userId) {
        baseQuery = ' WHERE user_id = ?';
        params.push(userId);
      }

      const totalReports = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count FROM reports${baseQuery}
      `, params) as { count: number } | null)?.count || 0;

      const pendingReports = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count FROM reports 
        WHERE status = 'pending'${userId ? ' AND user_id = ?' : ''}
      `, userId ? [userId] : []) as { count: number } | null)?.count || 0;

      const inProgressReports = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count FROM reports 
        WHERE status = 'in_progress'${userId ? ' AND user_id = ?' : ''}
      `, userId ? [userId] : []) as { count: number } | null)?.count || 0;

      const resolvedReports = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count FROM reports 
        WHERE status = 'resolved'${userId ? ' AND user_id = ?' : ''}
      `, userId ? [userId] : []) as { count: number } | null)?.count || 0;

      const rejectedReports = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count FROM reports 
        WHERE status = 'rejected'${userId ? ' AND user_id = ?' : ''}
      `, userId ? [userId] : []) as { count: number } | null)?.count || 0;

      // Statistiques par catégorie
      const categoryStats = getDatabase().getAllSync(`
        SELECT 
          rc.name as category_name,
          rc.icon as category_icon,
          rc.color as category_color,
          COUNT(r.id) as count
        FROM report_categories rc
        LEFT JOIN reports r ON rc.id = r.category_id${baseQuery ? ` AND r.${baseQuery.substring(7)}` : ''}
        WHERE rc.is_active = 1
        GROUP BY rc.id, rc.name, rc.icon, rc.color
        ORDER BY count DESC
      `, userId ? [userId] : []) as Array<{
        category_name: string;
        category_icon: string;
        category_color: string;
        count: number;
      }>;

      return {
        total: Number(totalReports),
        pending: Number(pendingReports),
        inProgress: Number(inProgressReports),
        resolved: Number(resolvedReports),
        rejected: Number(rejectedReports),
        categories: categoryStats.map(stat => ({
          name: stat.category_name,
          icon: stat.category_icon,
          color: stat.category_color,
          count: Number(stat.count)
        }))
      };
    } catch (error) {
      console.error('Error getting report statistics:', error);
      return {
        total: 0,
        pending: 0,
        inProgress: 0,
        resolved: 0,
        rejected: 0,
        categories: []
      };
    }
  }

  // Rechercher des signalements
  static async searchReports(searchTerm: string, options?: {
    categoryId?: number;
    status?: 'pending' | 'in_progress' | 'resolved' | 'rejected';
    limit?: number;
  }): Promise<Report[]> {
    try {
      let query = `
        SELECT 
          r.*, 
          rc.name as category_name,
          rc.icon as category_icon,
          rc.color as category_color,
          u.first_name,
          u.last_name,
          u.username,
          u.image_url as user_image_url
        FROM reports r
        INNER JOIN report_categories rc ON r.category_id = rc.id
        LEFT JOIN users u ON r.user_id = u.id
        WHERE (r.title LIKE ? OR r.description LIKE ? OR r.address LIKE ?)
      `;
      
      const searchPattern = `%${searchTerm}%`;
      const params = [searchPattern, searchPattern, searchPattern];

      if (options?.categoryId) {
        query += ` AND r.category_id = ?`;
        params.push(options.categoryId.toString());
      }

      if (options?.status) {
        query += ` AND r.status = ?`;
        params.push(options.status);
      }

      query += ` ORDER BY r.created_at DESC`;

      if (options?.limit) {
        query += ` LIMIT ?`;
        params.push(options.limit.toString());
      }

      const reports = getDatabase().getAllSync(query, params) as any[];

      return reports.map(report => ({
        ...report,
        // Conversion des noms de colonnes SQLite vers camelCase pour searchReports
        createdAt: report.created_at,
        updatedAt: report.updated_at,
        userId: report.user_id,
        categoryId: report.category_id,
        adminNote: report.admin_note,
        images: report.images ? JSON.parse(report.images) : [],
        category: {
          id: report.category_id,
          name: report.category_name,
          icon: report.category_icon,
          color: report.category_color,
          isActive: true
        },
        user: {
          id: report.user_id,
          firstName: report.first_name,
          lastName: report.last_name,
          username: report.username,
          imageUrl: report.user_image_url
        }
      }));
    } catch (error) {
      console.error('Error searching reports:', error);
      return [];
    }
  }

  // Obtenir les signalements récents
  static async getRecentReports(limit: number = 10): Promise<Report[]> {
    return this.getReports({ 
      limit, 
      sortBy: 'created_at', 
      sortOrder: 'DESC' 
    });
  }

  // Ajouter une note administrative à un signalement
  static async addAdminNote(reportId: number, adminNote: string): Promise<Report | null> {
    try {
      getDatabase().runSync(`
        UPDATE reports SET admin_note = ?, updated_at = ? WHERE id = ?
      `, [adminNote, new Date().toISOString(), reportId.toString()]);

      return await this.getReportById(reportId);
    } catch (error) {
      console.error('Error adding admin note:', error);
      return null;
    }
  }

  // Obtenir les statistiques globales du système
  static async getSystemStatistics() {
    try {
      // Nombre total d'utilisateurs actifs
      const activeUsersCount = (getDatabase().getFirstSync(`
        SELECT COUNT(DISTINCT user_id) as count 
        FROM reports 
        WHERE created_at >= datetime('now', '-7 days')
      `) as { count: number } | null)?.count || 0;

      // Nombre total de signalements actifs (non résolus)
      const activeReportsCount = (getDatabase().getFirstSync(`
        SELECT COUNT(*) as count 
        FROM reports 
        WHERE status IN ('pending', 'in_progress')
      `) as { count: number } | null)?.count || 0;

      // Nombre de routes uniques avec signalements actifs (basé sur les adresses distinctes)
      const surveilledRoutesCount = (getDatabase().getFirstSync(`
        SELECT COUNT(DISTINCT CASE 
          WHEN address IS NOT NULL AND address != '' 
          THEN substr(address, 1, instr(address || ',', ',') - 1)
          ELSE 'Route inconnue'
        END) as count
        FROM reports 
        WHERE status IN ('pending', 'in_progress')
          AND (address IS NOT NULL AND address != '')
      `) as { count: number } | null)?.count || 0;

      // Signalements par sévérité
      const severityStats = getDatabase().getAllSync(`
        SELECT 
          severity,
          COUNT(*) as count
        FROM reports 
        WHERE status IN ('pending', 'in_progress')
        GROUP BY severity
        ORDER BY 
          CASE severity
            WHEN 'critical' THEN 1
            WHEN 'high' THEN 2
            WHEN 'medium' THEN 3
            WHEN 'low' THEN 4
          END
      `) as Array<{ severity: string; count: number }>;

      return {
        activeUsers: Number(activeUsersCount),
        activeReports: Number(activeReportsCount), 
        surveilledRoutes: Math.max(Number(surveilledRoutesCount), 1), // Au moins 1 pour éviter 0
        severityBreakdown: severityStats.map(stat => ({
          severity: stat.severity,
          count: Number(stat.count)
        }))
      };
    } catch (error) {
      console.error('Error getting system statistics:', error);
      return {
        activeUsers: 0,
        activeReports: 0,
        surveilledRoutes: 1,
        severityBreakdown: []
      };
    }
  }
}
