/**
 * Système de logging centralisé
 * - En développement : tous les logs sont affichés
 * - En production : seuls les logs d'erreur et d'avertissement sont affichés
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class Logger {
  private static isDevelopment = __DEV__;

  private static shouldLog(level: LogLevel): boolean {
    if (this.isDevelopment) {
      return true; // En dev, on affiche tout
    }
    
    // En production, on affiche seulement warn et error
    return level === 'warn' || level === 'error';
  }

  static debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.log(`🔍 [DEBUG] ${message}`, ...args);
    }
  }

  static info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(`ℹ️ [INFO] ${message}`, ...args);
    }
  }

  static warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(`⚠️ [WARN] ${message}`, ...args);
    }
  }

  static error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(`❌ [ERROR] ${message}`, ...args);
    }
  }

  // Méthodes spéciales pour les cas d'usage fréquents
  static auth(message: string, ...args: any[]): void {
    this.debug(`[AUTH] ${message}`, ...args);
  }

  static sync(message: string, ...args: any[]): void {
    this.debug(`[SYNC] ${message}`, ...args);
  }

  static api(message: string, ...args: any[]): void {
    this.debug(`[API] ${message}`, ...args);
  }

  static db(message: string, ...args: any[]): void {
    this.debug(`[DB] ${message}`, ...args);
  }
}

export default Logger;