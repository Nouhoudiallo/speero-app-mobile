import React from 'react';
import { Text, View } from 'react-native';
import type { UserStats } from '../hooks/useUserSync';
import Card from './UI/Card';

interface UserStatsCardProps {
  userStats: UserStats;
  className?: string;
}

export const UserStatsCard: React.FC<UserStatsCardProps> = ({ userStats, className }) => {
  const { user, currentLevel, nextLevel, badges, pointsToNextLevel } = userStats;
  
  const progressPercentage = nextLevel 
    ? ((user.points - currentLevel.minPoints) / (nextLevel.minPoints - currentLevel.minPoints)) * 100
    : 100;

  return (
    <Card className={`p-4 ${className}`}>
      {/* En-tête avec niveau et points */}
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-lg font-bold text-gray-900">
            {user.firstName} {user.lastName}
          </Text>
          <Text className="text-sm text-gray-600">
            @{user.username || 'utilisateur'}
          </Text>
        </View>
        <View className="items-end">
          <View 
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: currentLevel.color + '20' }}
          >
            <Text 
              className="text-sm font-semibold"
              style={{ color: currentLevel.color }}
            >
              Niveau {currentLevel.level}
            </Text>
          </View>
          <Text className="text-xs text-gray-500 mt-1">
            {currentLevel.name}
          </Text>
        </View>
      </View>

      {/* Barre de progression vers le niveau suivant */}
      {nextLevel && (
        <View className="mb-4">
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-sm font-medium text-gray-700">
              Progression vers {nextLevel.name}
            </Text>
            <Text className="text-sm text-gray-600">
              {user.points} / {nextLevel.minPoints} pts
            </Text>
          </View>
          <View className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <View 
              className="h-full rounded-full transition-all duration-300"
              style={{ 
                width: `${Math.min(progressPercentage, 100)}%`,
                backgroundColor: currentLevel.color
              }}
            />
          </View>
          {pointsToNextLevel > 0 && (
            <Text className="text-xs text-gray-500 mt-1">
              Plus que {pointsToNextLevel} points pour passer au niveau suivant
            </Text>
          )}
        </View>
      )}

      {/* Statistiques */}
      <View className="flex-row justify-between">
        <View className="items-center">
          <Text className="text-2xl font-bold text-blue-600">
            {user.points}
          </Text>
          <Text className="text-xs text-gray-600">Points Total</Text>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-bold text-green-600">
            {user.level}
          </Text>
          <Text className="text-xs text-gray-600">Niveau</Text>
        </View>
        <View className="items-center">
          <Text className="text-2xl font-bold text-purple-600">
            {badges.length}
          </Text>
          <Text className="text-xs text-gray-600">Badges</Text>
        </View>
      </View>
    </Card>
  );
};
