import type { SQLiteDatabase } from 'expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

let db: SQLiteDatabase | null = null;

// Fonction pour obtenir l'instance de base de données de manière paresseuse
const getDatabase = (): SQLiteDatabase => {
  if (!db) {
    db = openDatabaseSync('speero.db');
  }
  return db;
};

// Initialiser la base de données avec les tables
export const initializeDatabase = async (): Promise<void> => {
  try {
    const database = getDatabase();
    
    // Table des utilisateurs
    database.execSync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        first_name TEXT,
        last_name TEXT,
        image_url TEXT,
        phone_number TEXT,
        username TEXT UNIQUE,
        points INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        experience INTEGER NOT NULL DEFAULT 0,
        bio TEXT,
        date_of_birth TEXT,
        gender TEXT,
        city TEXT,
        country TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        last_login_at TEXT,
        last_sync_at TEXT
      )
    `);

    // Migration : Ajouter la colonne last_sync_at si elle n'existe pas
    try {
      database.execSync(`ALTER TABLE users ADD COLUMN last_sync_at TEXT`);
    } catch (error) {
      // La colonne existe déjà ou autre erreur, on continue
    }

    // Table des signalements - on supprime l'ancienne version s'il y a des problèmes
    try {
      // Vérifier si la table a la bonne structure
      const columns = database.getAllSync(`PRAGMA table_info(reports)`);
      const hasUserId = columns.some((col: any) => col.name === 'user_id');
      const hasCategoryId = columns.some((col: any) => col.name === 'category_id');
      
      if (columns.length > 0 && (!hasUserId || !hasCategoryId)) {
        // Ancienne structure, on supprime et recrée
        database.execSync(`DROP TABLE IF EXISTS reports`);
      }
    } catch (error) {
      // Table n'existe pas, on continue
    }

    database.execSync(`
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        category_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        images TEXT,
        latitude REAL,
        longitude REAL,
        address TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        severity TEXT NOT NULL DEFAULT 'medium',
        admin_note TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        cloud_id TEXT,
        synced_at TEXT,
        needs_sync INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(category_id) REFERENCES report_categories(id)
      )
    `);

    // Migration : Ajouter les colonnes de synchronisation si elles n'existent pas
    try {
      database.execSync(`ALTER TABLE reports ADD COLUMN cloud_id TEXT`);
    } catch (error) {
      // La colonne existe déjà
    }
    try {
      database.execSync(`ALTER TABLE reports ADD COLUMN synced_at TEXT`);
    } catch (error) {
      // La colonne existe déjà
    }
    try {
      database.execSync(`ALTER TABLE reports ADD COLUMN needs_sync INTEGER DEFAULT 1`);
    } catch (error) {
      // La colonne existe déjà
    }

    // Table des actions utilisateur
    database.execSync(`
      CREATE TABLE IF NOT EXISTS user_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        points_earned INTEGER NOT NULL DEFAULT 0,
        description TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    // Table des badges
    database.execSync(`
      CREATE TABLE IF NOT EXISTS badges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#3B82F6',
        points_required INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      )
    `);

    // Table de liaison utilisateurs-badges
    database.execSync(`
      CREATE TABLE IF NOT EXISTS user_badges (
        user_id TEXT NOT NULL,
        badge_id INTEGER NOT NULL,
        earned_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, badge_id),
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(badge_id) REFERENCES badges(id)
      )
    `);

    // Table des niveaux
    database.execSync(`
      CREATE TABLE IF NOT EXISTS levels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        level INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        min_points INTEGER NOT NULL,
        max_points INTEGER NOT NULL,
        color TEXT NOT NULL,
        benefits TEXT
      )
    `);

    // Table des catégories de signalement
    database.execSync(`
      CREATE TABLE IF NOT EXISTS report_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        type TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#3B82F6',
        is_active INTEGER NOT NULL DEFAULT 1
      )
    `);

    // Migration : Ajouter la colonne color si elle n'existe pas
    try {
      database.execSync(`ALTER TABLE report_categories ADD COLUMN color TEXT DEFAULT '#3B82F6'`);
    } catch (error) {
      // La colonne existe déjà ou autre erreur, on continue
    }

    // Table des confirmations de signalements
    database.execSync(`
      CREATE TABLE IF NOT EXISTS report_confirmations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        confirmed_at TEXT NOT NULL DEFAULT (datetime('now')),
        device_id TEXT,
        platform TEXT,
        synced_to_cloud INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(report_id, user_id),
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `);

    // Insérer les données par défaut
    await insertDefaultData();
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};

// Insertion des données par défaut
const insertDefaultData = async (): Promise<void> => {
  try {
    const database = getDatabase();
    
    // Insérer les niveaux par défaut
    database.execSync(`
      INSERT OR IGNORE INTO levels (level, name, min_points, max_points, color, benefits) VALUES
      (1, 'Débutant', 0, 99, '#94A3B8', '{"description": "Bienvenue dans Speero!"}'),
      (2, 'Explorateur', 100, 299, '#10B981', '{"description": "Débloquez de nouvelles fonctionnalités"}'),
      (3, 'Citoyen Actif', 300, 599, '#3B82F6', '{"description": "Priorité dans le traitement des signalements"}'),
      (4, 'Gardien', 600, 999, '#8B5CF6', '{"description": "Badge spécial et visibilité accrue"}'),
      (5, 'Champion', 1000, 1999, '#F59E0B', '{"description": "Accès aux fonctionnalités premium"}'),
      (6, 'Légende', 2000, 99999, '#EF4444', '{"description": "Statut de légende et avantages exclusifs"}');
    `);

    // Insérer les badges par défaut
    database.execSync(`
      INSERT OR IGNORE INTO badges (name, description, icon, color, points_required) VALUES
      ('Premier Pas', 'Première connexion', '🎯', '#3B82F6', 0),
      ('Profil Complet', 'Profil 100% complété', '✅', '#10B981', 50),
      ('Premier Signalement', 'Premier signalement effectué', '📋', '#F59E0B', 10),
      ('Citoyen Vigilant', '10 signalements validés', '🛡️', '#8B5CF6', 200),
      ('Défenseur', '25 signalements validés', '⚔️', '#EF4444', 500),
      ('Gardien de la Cité', '50 signalements validés', '🏰', '#DC2626', 1000);
    `);

    // Insérer les catégories de signalement par défaut (liées au trafic)
    database.execSync(`
      INSERT OR IGNORE INTO report_categories (name, description, type, icon, color) VALUES
      ('Embouteillage', 'Trafic dense ou bloqué', 'traffic', '🚗', '#DC2626'),
      ('Accident', 'Accident de la circulation', 'traffic', '🚨', '#EF4444'),
      ('Route fermée', 'Route fermée ou barrée', 'infrastructure', '🚧', '#F59E0B'),
      ('Travaux', 'Travaux routiers en cours', 'infrastructure', '🏗️', '#F59E0B'),
      ('Nids de poule', 'Route dégradée ou trous', 'infrastructure', '🕳️', '#92400E'),
      ('Feux défaillants', 'Feux de circulation en panne', 'infrastructure', '🚦', '#DC2626'),
      ('Véhicule en panne', 'Véhicule immobilisé sur la route', 'traffic', '🔧', '#059669'),
      ('Manifestation', 'Manifestation ou rassemblement', 'traffic', '👥', '#7C2D12'),
      ('Contrôle de police', 'Contrôle routier en cours', 'traffic', '👮', '#1E40AF'),
      ('Intempéries', 'Conditions météo difficiles', 'weather', '🌧️', '#0F766E'),
      ('Inondation', 'Route inondée', 'weather', '🌊', '#0891B2'),
      ('Autres', 'Autre problème de circulation', 'traffic', '❓', '#6B7280');
    `);
  } catch (error) {
    console.error('Error inserting default data:', error);
  }
};

// Interfaces pour TypeScript
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  imageUrl?: string;
  phoneNumber?: string;
  username?: string;
  points: number;
  level: number;
  experience: number;
  bio?: string;
  dateOfBirth?: string;
  gender?: string;
  city?: string;
  country?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface Report {
  id: number;
  userId: string;
  categoryId: number;
  title: string;
  description: string;
  images?: string[];
  latitude?: number;
  longitude?: number;
  address?: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  severity: 'low' | 'medium' | 'high' | 'critical';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAction {
  id: number;
  userId: string;
  action: string;
  pointsEarned: number;
  description?: string;
  createdAt: string;
}

export interface Badge {
  id: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  pointsRequired: number;
  isActive: boolean;
}

export interface Level {
  id: number;
  level: number;
  name: string;
  minPoints: number;
  maxPoints: number;
  color: string;
  benefits?: string;
}

export interface ReportCategory {
  id: number;
  name: string;
  description: string;
  type: string;
  icon: string;
  color: string;
  isActive: boolean;
}

export interface ReportConfirmation {
  id: number;
  reportId: string;
  userId: string;
  confirmedAt: string;
  deviceId?: string;
  platform?: string;
  syncedToCloud: boolean;
  createdAt: string;
}

// Export de la fonction pour obtenir la base de données
export { getDatabase };
