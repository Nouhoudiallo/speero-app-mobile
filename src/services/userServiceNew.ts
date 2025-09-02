import { getDatabase, type Badge, type Level, type User, type UserAction } from '../db/database';

export class UserService {
  // Créer ou mettre à jour un utilisateur depuis Clerk
  static async createOrUpdateUser(clerkUser: any): Promise<User | null> {
    try {
      const userData = {
        id: clerkUser.id,
        email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
        firstName: clerkUser.firstName || '',
        lastName: clerkUser.lastName || '',
        imageUrl: clerkUser.imageUrl || '',
        phoneNumber: clerkUser.phoneNumbers?.[0]?.phoneNumber || '',
        username: clerkUser.username || '',
        lastLoginAt: new Date().toISOString(),
      };

      // Vérifier si l'utilisateur existe
      const existingUser = getDatabase().getFirstSync(
        `SELECT * FROM users WHERE id = ?`,
        [clerkUser.id]
      ) as User | null;
      
      if (existingUser) {
        // Mettre à jour l'utilisateur existant
        getDatabase().runSync(`
          UPDATE users SET 
            email = ?, first_name = ?, last_name = ?, image_url = ?, 
            phone_number = ?, username = ?, updated_at = ?, last_login_at = ?
          WHERE id = ?
        `, [
          userData.email, userData.firstName, userData.lastName, userData.imageUrl,
          userData.phoneNumber, userData.username, new Date().toISOString(),
          userData.lastLoginAt, clerkUser.id
        ]);
        
        // Ajouter des points pour la connexion (une fois par jour)
        await this.addPoints(clerkUser.id, 'daily_login', 5, 'Connexion quotidienne');
        
        return getDatabase().getFirstSync(`SELECT * FROM users WHERE id = ?`, [clerkUser.id]) as User;
      } else {
        // Créer un nouveau utilisateur
        getDatabase().runSync(`
          INSERT INTO users (id, email, first_name, last_name, image_url, phone_number, username, last_login_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          userData.id, userData.email, userData.firstName, userData.lastName,
          userData.imageUrl, userData.phoneNumber, userData.username, userData.lastLoginAt
        ]);
        
        // Ajouter des points pour la première inscription
        await this.addPoints(clerkUser.id, 'first_signup', 50, 'Première inscription');
        
        // Attribuer le badge "Premier Pas"
        await this.awardBadge(clerkUser.id, 'Premier Pas');
        
        return getDatabase().getFirstSync(`SELECT * FROM users WHERE id = ?`, [clerkUser.id]) as User;
      }
    } catch (error) {
      console.error('Error creating/updating user:', error);
      return null;
    }
  }

  // Obtenir un utilisateur par ID
  static async getUserById(userId: string): Promise<User | null> {
    try {
      return getDatabase().getFirstSync(`SELECT * FROM users WHERE id = ?`, [userId]) as User | null;
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }

  // Mettre à jour le profil utilisateur
  static async updateUserProfile(userId: string, profileData: Partial<User>): Promise<User | null> {
    try {
      const updates = [];
      const values = [];
      
      if (profileData.firstName !== undefined) {
        updates.push('first_name = ?');
        values.push(profileData.firstName);
      }
      if (profileData.lastName !== undefined) {
        updates.push('last_name = ?');
        values.push(profileData.lastName);
      }
      if (profileData.bio !== undefined) {
        updates.push('bio = ?');
        values.push(profileData.bio);
      }
      if (profileData.dateOfBirth !== undefined) {
        updates.push('date_of_birth = ?');
        values.push(profileData.dateOfBirth);
      }
      if (profileData.gender !== undefined) {
        updates.push('gender = ?');
        values.push(profileData.gender);
      }
      if (profileData.city !== undefined) {
        updates.push('city = ?');
        values.push(profileData.city);
      }
      if (profileData.country !== undefined) {
        updates.push('country = ?');
        values.push(profileData.country);
      }

      if (updates.length > 0) {
        updates.push('updated_at = ?');
        values.push(new Date().toISOString());
        values.push(userId);

        getDatabase().runSync(`
          UPDATE users SET ${updates.join(', ')} WHERE id = ?
        `, values);

        // Vérifier si le profil est complet et attribuer des points
        const updatedUser = await this.getUserById(userId);
        if (updatedUser && this.isProfileComplete(updatedUser)) {
          await this.addPoints(userId, 'profile_completed', 50, 'Profil complété');
          await this.awardBadge(userId, 'Profil Complet');
        }

        return updatedUser;
      }

      return await this.getUserById(userId);
    } catch (error) {
      console.error('Error updating user profile:', error);
      return null;
    }
  }

  // Ajouter des points à un utilisateur
  static async addPoints(userId: string, action: string, points: number, description?: string): Promise<void> {
    try {
      const user = await this.getUserById(userId);
      if (!user) return;

      // Vérifier les actions récentes pour éviter les doublons (pour certaines actions)
      if (action === 'daily_login') {
        const today = new Date().toISOString().split('T')[0];
        const todayLogin = getDatabase().getFirstSync(`
          SELECT * FROM user_actions 
          WHERE user_id = ? AND action = 'daily_login' AND created_at LIKE ? 
          ORDER BY created_at DESC LIMIT 1
        `, [userId, `${today}%`]) as UserAction | null;

        if (todayLogin) {
          return; // Déjà connecté aujourd'hui
        }
      }

      // Ajouter l'action
      getDatabase().runSync(`
        INSERT INTO user_actions (user_id, action, points_earned, description) 
        VALUES (?, ?, ?, ?)
      `, [userId, action, points, description || null]);

      // Mettre à jour les points de l'utilisateur
      const newPoints = user.points + points;
      const newExperience = user.experience + points;

      // Calculer le nouveau niveau
      const newLevel = await this.calculateLevel(newPoints);

      getDatabase().runSync(`
        UPDATE users SET points = ?, experience = ?, level = ?, updated_at = ? WHERE id = ?
      `, [newPoints, newExperience, newLevel.level, new Date().toISOString(), userId]);

      // Vérifier si l'utilisateur a débloqué de nouveaux badges
      await this.checkAndAwardBadges(userId, newPoints);

      console.log(`Added ${points} points to user ${userId} for ${action}`);
    } catch (error) {
      console.error('Error adding points:', error);
    }
  }

  // Calculer le niveau en fonction des points
  static async calculateLevel(points: number): Promise<Level> {
    try {
      const level = getDatabase().getFirstSync(`
        SELECT * FROM levels 
        WHERE ? >= min_points AND ? <= max_points
        ORDER BY level ASC LIMIT 1
      `, [points, points]) as Level | null;

      if (level) return level;

      // Par défaut, niveau 1
      const defaultLevel = getDatabase().getFirstSync(`
        SELECT * FROM levels WHERE level = 1
      `) as Level;
      
      return defaultLevel || {
        id: 1,
        level: 1,
        name: 'Débutant',
        minPoints: 0,
        maxPoints: 99,
        color: '#94A3B8',
        benefits: undefined
      };
    } catch (error) {
      console.error('Error calculating level:', error);
      return {
        id: 1,
        level: 1,
        name: 'Débutant',
        minPoints: 0,
        maxPoints: 99,
        color: '#94A3B8',
        benefits: undefined
      };
    }
  }

  // Attribuer un badge à un utilisateur
  static async awardBadge(userId: string, badgeName: string): Promise<void> {
    try {
      const badge = getDatabase().getFirstSync(
        `SELECT * FROM badges WHERE name = ?`,
        [badgeName]
      ) as Badge | null;
      
      if (!badge) return;

      // Vérifier si l'utilisateur a déjà ce badge
      const existingBadge = getDatabase().getFirstSync(`
        SELECT * FROM user_badges WHERE user_id = ? AND badge_id = ?
      `, [userId, badge.id]);

      if (existingBadge) return;

      // Attribuer le badge
      getDatabase().runSync(`
        INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)
      `, [userId, badge.id]);

      console.log(`Awarded badge "${badgeName}" to user ${userId}`);
    } catch (error) {
      console.error('Error awarding badge:', error);
    }
  }

  // Vérifier et attribuer les badges basés sur les points
  static async checkAndAwardBadges(userId: string, points: number): Promise<void> {
    try {
      const availableBadges = getDatabase().getAllSync(`
        SELECT * FROM badges WHERE points_required <= ? AND is_active = 1
      `, [points]) as Badge[];

      for (const badge of availableBadges) {
        await this.awardBadge(userId, badge.name);
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    }
  }

  // Obtenir les statistiques d'un utilisateur
  static async getUserStats(userId: string) {
    try {
      const user = await this.getUserById(userId);
      if (!user) return null;

      // Obtenir le niveau actuel
      const currentLevel = await this.calculateLevel(user.points);

      // Obtenir les badges
      const userBadgesList = getDatabase().getAllSync(`
        SELECT badges.*, user_badges.earned_at
        FROM user_badges
        INNER JOIN badges ON user_badges.badge_id = badges.id
        WHERE user_badges.user_id = ?
        ORDER BY user_badges.earned_at DESC
      `, [userId]) as Array<Badge & { earnedAt: string }>;

      // Obtenir les actions récentes
      const recentActions = getDatabase().getAllSync(`
        SELECT * FROM user_actions WHERE user_id = ?
        ORDER BY created_at DESC LIMIT 10
      `, [userId]) as UserAction[];

      // Calculer le prochain niveau
      const nextLevel = getDatabase().getFirstSync(`
        SELECT * FROM levels WHERE level = ? LIMIT 1
      `, [currentLevel.level + 1]) as Level | null;

      return {
        user,
        currentLevel,
        nextLevel,
        badges: userBadgesList.map(item => ({
          badge: {
            id: item.id,
            name: item.name,
            description: item.description,
            icon: item.icon,
            color: item.color,
            pointsRequired: item.pointsRequired,
            isActive: item.isActive
          },
          earnedAt: item.earnedAt
        })),
        recentActions,
        totalPoints: user.points,
        pointsToNextLevel: nextLevel ? nextLevel.minPoints - user.points : 0,
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return null;
    }
  }

  // Vérifier si le profil est complet
  static isProfileComplete(user: User): boolean {
    return !!(
      user.firstName &&
      user.lastName &&
      user.bio &&
      user.dateOfBirth &&
      user.gender &&
      user.city &&
      user.country
    );
  }

  // Obtenir le classement des utilisateurs
  static async getLeaderboard(limit: number = 10) {
    try {
      return getDatabase().getAllSync(`
        SELECT id, first_name, last_name, username, image_url, points, level
        FROM users
        ORDER BY points DESC
        LIMIT ?
      `, [limit]) as Array<Partial<User>>;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return [];
    }
  }

  // Obtenir les niveaux disponibles
  static async getAllLevels() {
    try {
      return getDatabase().getAllSync(`SELECT * FROM levels ORDER BY level ASC`) as Level[];
    } catch (error) {
      console.error('Error getting levels:', error);
      return [];
    }
  }

  // Obtenir tous les badges disponibles
  static async getAllBadges() {
    try {
      return getDatabase().getAllSync(`SELECT * FROM badges WHERE is_active = 1`) as Badge[];
    } catch (error) {
      console.error('Error getting badges:', error);
      return [];
    }
  }
}
