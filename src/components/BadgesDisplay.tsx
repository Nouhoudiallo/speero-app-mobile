import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { Badge } from '../db/database';
import Card from './UI/Card';

interface BadgeItemProps {
  badge: Badge;
  earned?: boolean;
  earnedAt?: string;
}

const BadgeItem: React.FC<BadgeItemProps> = ({ badge, earned = false, earnedAt }) => {
  return (
    <View 
      className={`p-3 rounded-lg border-2 min-w-[100px] items-center ${
        earned 
          ? 'border-yellow-400 bg-yellow-50' 
          : 'border-gray-200 bg-gray-50'
      }`}
    >
      <Text className={`text-2xl mb-1 ${earned ? 'opacity-100' : 'opacity-30'}`}>
        {badge.icon}
      </Text>
      <Text 
        className={`text-xs font-semibold text-center ${
          earned ? 'text-gray-900' : 'text-gray-400'
        }`}
      >
        {badge.name}
      </Text>
      <Text 
        className={`text-xs text-center mt-1 ${
          earned ? 'text-gray-600' : 'text-gray-400'
        }`}
      >
        {badge.description}
      </Text>
      {earned && earnedAt && (
        <Text className="text-xs text-yellow-600 mt-1">
          Obtenu le {new Date(earnedAt).toLocaleDateString('fr-FR')}
        </Text>
      )}
      {!earned && (
        <Text className="text-xs text-gray-500 mt-1">
          {badge.pointsRequired} pts requis
        </Text>
      )}
    </View>
  );
};

interface BadgesDisplayProps {
  userBadges: Array<{ badge: Badge; earnedAt: string }>;
  allBadges: Badge[];
  className?: string;
}

export const BadgesDisplay: React.FC<BadgesDisplayProps> = ({
  userBadges,
  allBadges,
  className
}) => {
  const earnedBadgeIds = new Set(userBadges.map(ub => ub.badge.id));
  
  return (
    <Card className={`p-4 ${className}`}>
      <Text className="text-lg font-bold text-gray-900 mb-4">
        Badges ({userBadges.length}/{allBadges.length})
      </Text>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 4, gap: 16 }}
      >
        <View className="flex-row" style={{ gap: 16 }}>
          {/* Badges obtenus en premier */}
          {userBadges.map(({ badge, earnedAt }) => (
            <BadgeItem
              key={badge.id}
              badge={badge}
              earned={true}
              earnedAt={earnedAt}
            />
          ))}
          
          {/* Badges non obtenus */}
          {allBadges
            .filter(badge => !earnedBadgeIds.has(badge.id))
            .map(badge => (
              <BadgeItem
                key={badge.id}
                badge={badge}
                earned={false}
              />
            ))}
        </View>
      </ScrollView>
    </Card>
  );
};
