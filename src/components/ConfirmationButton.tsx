import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useConfirmationSyncStatus, useReportConfirmation } from '../hooks/useReportConfirmation';

interface ConfirmationButtonProps {
  reportId: string;
  style?: any;
}

/**
 * Composant de bouton de confirmation qui implémente le processus :
 * Store -> Propagation -> Cloud
 */
export const ConfirmationButton: React.FC<ConfirmationButtonProps> = ({
  reportId,
  style,
}) => {
  const {
    confirmReport,
    isConfirming,
    isConfirmed,
    confirmationCount,
    canConfirm,
    error,
  } = useReportConfirmation(reportId);

  const handleConfirm = async () => {
    if (!canConfirm) {
      Alert.alert('Impossible de confirmer', 'Vous avez déjà confirmé ce signalement');
      return;
    }

    const success = await confirmReport();
    
    if (!success && error) {
      Alert.alert('Erreur', error);
    }
  };

  const getButtonText = () => {
    if (isConfirming) return 'Confirmation...';
    if (isConfirmed) return 'Déjà confirmé';
    return `Confirmer (${confirmationCount})`;
  };

  const getButtonStyle = () => {
    if (isConfirmed) return [styles.button, styles.buttonConfirmed];
    if (isConfirming) return [styles.button, styles.buttonLoading];
    return [styles.button, styles.buttonDefault];
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      onPress={handleConfirm}
      disabled={!canConfirm || isConfirming}
    >
      <Text style={styles.buttonText}>
        {getButtonText()}
      </Text>
    </TouchableOpacity>
  );
};

/**
 * Composant d'indicateur de statut de synchronisation des confirmations
 */
export const ConfirmationSyncIndicator: React.FC = () => {
  const {
    pendingConfirmations,
    isFullySynced,
    isOnline,
    forceSyncConfirmations,
  } = useConfirmationSyncStatus();

  if (isFullySynced) {
    return (
      <View style={styles.syncIndicator}>
        <Text style={styles.syncTextSuccess}>
          ✅ Toutes les confirmations synchronisées
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.syncIndicator}>
      <Text style={isOnline ? styles.syncTextPending : styles.syncTextOffline}>
        {isOnline ? '⏳' : '📴'} {pendingConfirmations} confirmation(s) en attente
      </Text>
      
      {isOnline && (
        <TouchableOpacity 
          style={styles.syncButton}
          onPress={forceSyncConfirmations}
        >
          <Text style={styles.syncButtonText}>Synchroniser</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

/**
 * Composant exemple d'utilisation dans une carte de signalement
 */
interface ReportCardWithConfirmationProps {
  reportId: string;
  title: string;
  description: string;
}

export const ReportCardWithConfirmation: React.FC<ReportCardWithConfirmationProps> = ({
  reportId,
  title,
  description,
}) => {
  const { confirmationCount, isConfirmed } = useReportConfirmation(reportId);

  return (
    <View style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <Text style={styles.reportTitle}>{title}</Text>
        <Text style={styles.confirmationBadge}>
          {confirmationCount} confirmation{confirmationCount > 1 ? 's' : ''}
        </Text>
      </View>
      
      <Text style={styles.reportDescription}>{description}</Text>
      
      <View style={styles.reportActions}>
        <ConfirmationButton 
          reportId={reportId}
          style={styles.confirmButton}
        />
        
        {isConfirmed && (
          <Text style={styles.confirmedLabel}>Vous avez confirmé ✓</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  buttonDefault: {
    backgroundColor: '#007AFF',
  },
  buttonLoading: {
    backgroundColor: '#34C759',
    opacity: 0.7,
  },
  buttonConfirmed: {
    backgroundColor: '#8E8E93',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    marginVertical: 8,
  },
  syncTextSuccess: {
    color: '#34C759',
    fontSize: 14,
    fontWeight: '500',
  },
  syncTextPending: {
    color: '#FF9500',
    fontSize: 14,
    fontWeight: '500',
  },
  syncTextOffline: {
    color: '#8E8E93',
    fontSize: 14,
    fontWeight: '500',
  },
  syncButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  syncButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  reportCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    flex: 1,
  },
  confirmationBadge: {
    fontSize: 12,
    color: '#8E8E93',
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  reportDescription: {
    fontSize: 14,
    color: '#3A3A3C',
    marginBottom: 12,
    lineHeight: 20,
  },
  reportActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmButton: {
    flex: 0,
  },
  confirmedLabel: {
    fontSize: 12,
    color: '#34C759',
    fontWeight: '500',
  },
});

export default ConfirmationButton;
