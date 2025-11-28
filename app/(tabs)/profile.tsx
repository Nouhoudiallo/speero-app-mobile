import { api } from '@/convex/_generated/api'
import { useQuery } from 'convex/react'
import { LinearGradient } from 'expo-linear-gradient'
import { ActivityIndicator, Image, ScrollView, Text, View } from 'react-native'

const formatDate = (date: string | Date, pattern: string = 'dd/MM/yyyy'): string => {
  const d = new Date(date)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')

  const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  const monthName = monthNames[d.getMonth()]

  switch (pattern) {
    case 'dd/MM/yyyy':
      return `${day}/${month}/${year}`
    case 'dd/MM/yyyy HH:mm':
      return `${day}/${month}/${year} ${hours}:${minutes}`
    case 'dd MMMM yyyy':
      return `${day} ${monthName} ${year}`
    default:
      return `${day}/${month}/${year}`
  }
}

const ProgressBar = ({ current, max, color = '#3B82F6' }: any) => {
  const percentage = (current / max) * 100
  return (
    <View className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
      <View 
        className="h-full rounded-full" 
        style={{ 
          width: `${percentage}%`, 
          backgroundColor: color 
        }} 
      />
    </View>
  )
}

const BonusCard = ({ icon, title, description, bgColor, borderColor }: any) => (
  <View className={`flex-1 ${bgColor} rounded-2xl p-4 border-2 ${borderColor}`}>
    <Text className="text-2xl mb-2">{icon}</Text>
    <Text className="font-bold text-gray-900 text-sm">{title}</Text>
    <Text className="text-xs text-gray-600 mt-1">{description}</Text>
  </View>
)

export default function Profile() {
  const profileData = useQuery(api.users.getUserProfile)

  if (profileData === undefined) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-b from-slate-50 to-white">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    )
  }

  if (!profileData) {
    return (
      <View className="flex-1 justify-center items-center bg-gradient-to-b from-slate-50 to-white">
        <Text className="text-lg font-semibold text-red-600">Utilisateur non trouvé</Text>
      </View>
    )
  }

  const { user, stats, reports, confirmationsReceived } = profileData

  // Calcul pour la barre de progression du prochain niveau
  const levelPoints = [0, 100, 250, 500, 1000]
  const currentLevelIndex = Math.min(stats?.user_level || 1, 4)
  const currentLevelMin = levelPoints[currentLevelIndex - 1]
  const currentLevelMax = levelPoints[currentLevelIndex]
  const pointsInLevel = (stats?.points || 0) - currentLevelMin
  const pointsNeeded = currentLevelMax - currentLevelMin

  return (
    <ScrollView className="flex-1 bg-gradient-to-b from-slate-50 to-white" showsVerticalScrollIndicator={false}>
      {/* Header avec Gradient */}
      <LinearGradient colors={['#3B82F6', '#1E40AF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="pt-8 pb-16 px-4">
        <View className="items-center">
          {/* Avatar avec badge de niveau */}
          <View className="relative mb-6">
            {user.image_url ? (
              <Image
                source={{ uri: user.image_url }}
                className="w-32 h-32 rounded-full border-4 border-white shadow-xl"
              />
            ) : (
              <View className="w-32 h-32 rounded-full bg-blue-400 border-4 border-white shadow-xl items-center justify-center">
                <Text className="text-5xl font-bold text-white">
                  {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                </Text>
              </View>
            )}
            
            {/* Badge de niveau */}
            <View className="absolute -bottom-2 -right-2 bg-yellow-400 rounded-full w-12 h-12 items-center justify-center border-4 border-white shadow-lg">
              <Text className="text-2xl font-bold text-white">{stats?.user_level || 1}</Text>
            </View>
          </View>

          <Text className="text-3xl font-bold text-white">
            {user.first_name} {user.last_name}
          </Text>
          <Text className="text-blue-100 mt-1 text-sm">@{user.username || 'utilisateur'}</Text>
          
          {/* Barre de progression des points */}
          <View className="w-full mt-6 px-4 py-4 bg-white bg-opacity-10 rounded-xl backdrop-blur">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-blue-500 text-sm font-semibold">{pointsInLevel} / {pointsNeeded} XP</Text>
              <Text className="text-blue-500 text-xs">Niveau {(stats?.user_level || 1) + 1}</Text>
            </View>
            <ProgressBar current={pointsInLevel} max={pointsNeeded} color="#FBBF24" />
            <View className="flex-row justify-between mt-2">
              <Text className="text-blue-500 text-xs">XP actuel: {stats?.points || 0}</Text>
              <Text className="text-blue-500 text-xs">Prochain: {currentLevelMax}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Stats principales - Cartes 3 colonnes */}
      <View className="px-4 -mt-8 mb-6">
        <View className="flex-row gap-2 justify-between">
          <View className="flex-1 bg-white rounded-2xl p-4 shadow-md items-center">
            <Text className="text-2xl font-bold text-blue-600">{reports?.length || 0}</Text>
            <Text className="text-xs text-gray-600 mt-1 font-medium text-center">Signalements</Text>
          </View>
          
          <View className="flex-1 bg-white rounded-2xl p-4 shadow-md items-center">
            <Text className="text-2xl font-bold text-green-600">{stats?.total_confirmations || 0}</Text>
            <Text className="text-xs text-gray-600 mt-1 font-medium text-center">Confirmations</Text>
          </View>
          
          <View className="flex-1 bg-white rounded-2xl p-4 shadow-md items-center">
            <Text className="text-2xl font-bold text-purple-600">{confirmationsReceived || 0}</Text>
            <Text className="text-xs text-gray-600 mt-1 font-medium text-center">Reçues</Text>
          </View>
        </View>
      </View>

      {/* Cartes de Bonus */}
      <View className="px-4 mb-6">
        <Text className="text-lg font-bold text-gray-900 mb-3">Bonus & Réalisations</Text>
        
        <View className="gap-2 mb-4">
          <View className="flex-row gap-2">
            <BonusCard 
              icon="🔥" 
              title="Série" 
              description={`${stats?.streak_days || 0} jours consécutifs`}
              bgColor="bg-orange-50"
              borderColor="border-orange-200"
            />
            <BonusCard 
              icon="⭐" 
              title="Rang" 
              description={`${stats?.rank_position || 0}e position`}
              bgColor="bg-yellow-50"
              borderColor="border-yellow-200"
            />
          </View>
          
          <View className="flex-row gap-2">
            <BonusCard 
              icon="🎯" 
              title="Points" 
              description={`${stats?.points || 0} XP total`}
              bgColor="bg-blue-50"
              borderColor="border-blue-200"
            />
            <BonusCard 
              icon="📊" 
              title="Fiabilité" 
              description={confirmationsReceived && confirmationsReceived >= 3 ? "Très fiable ✓" : "En cours"}
              bgColor={confirmationsReceived && confirmationsReceived >= 3 ? "bg-green-50" : "bg-gray-50"}
              borderColor={confirmationsReceived && confirmationsReceived >= 3 ? "border-green-200" : "border-gray-200"}
            />
          </View>
        </View>
      </View>

      {/* Infos Personnelles */}
      <View className="mx-4 bg-white rounded-2xl p-5 shadow-md mb-6">
        <Text className="text-lg font-bold text-gray-900 mb-4">Informations Personnelles</Text>

        <View className="space-y-4">
          <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
            <View>
              <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</Text>
              <Text className="text-gray-900 font-medium mt-1">{user.email}</Text>
            </View>
          </View>

          {user.phone_number && (
            <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <View>
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Téléphone</Text>
                <Text className="text-gray-900 font-medium mt-1">{user.phone_number}</Text>
              </View>
            </View>
          )}

          {user.date_of_birth && (
            <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <View>
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date de naissance</Text>
                <Text className="text-gray-900 font-medium mt-1">
                  {formatDate(user.date_of_birth, 'dd/MM/yyyy')}
                </Text>
              </View>
            </View>
          )}

          {user.gender && (
            <View className="flex-row justify-between items-center py-3 border-b border-gray-100">
              <View>
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Genre</Text>
                <Text className="text-gray-900 font-medium mt-1">
                  {user.gender === 'male' ? 'Homme' : 'Femme'}
                </Text>
              </View>
            </View>
          )}

          {(user.city || user.country) && (
            <View className="flex-row justify-between items-center py-3">
              <View>
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Localisation</Text>
                <Text className="text-gray-900 font-medium mt-1">
                  {user.city && user.country ? `${user.city}, ${user.country}` : user.city || user.country}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Vos Signalements */}
      {reports && reports.length > 0 && (
        <View className="mx-4 bg-white rounded-2xl p-5 shadow-md mb-6">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-lg font-bold text-gray-900">Vos Signalements</Text>
            <View className="bg-blue-100 px-3 py-1 rounded-full">
              <Text className="text-xs font-bold text-blue-700">{reports.length}</Text>
            </View>
          </View>

          {reports.slice(0, 10).map((report: any, idx: number) => (
            <View key={report._id} className={`${idx > 0 ? 'border-t border-gray-100 mt-3 pt-3' : ''}`}>
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-1">
                  <Text className="font-bold text-gray-900">{report.title}</Text>
                  <Text className="text-xs text-gray-500 mt-1">{formatDate(report.created_at, 'dd/MM/yyyy')}</Text>
                </View>
                <View className={`px-2.5 py-1 rounded-lg ${
                  report.status === 'resolved' ? 'bg-green-100' :
                  report.status === 'in_progress' ? 'bg-blue-100' :
                  report.status === 'rejected' ? 'bg-red-100' :
                  'bg-yellow-100'
                }`}>
                  <Text className={`text-xs font-bold ${
                    report.status === 'resolved' ? 'text-green-700' :
                    report.status === 'in_progress' ? 'text-blue-700' :
                    report.status === 'rejected' ? 'text-red-700' :
                    'text-yellow-700'
                  }`}>
                    {report.status === 'resolved' ? '✓ Validé' :
                     report.status === 'in_progress' ? '⚙️ En cours' :
                     report.status === 'rejected' ? '✗ Rejeté' :
                     '⏳ En attente'}
                  </Text>
                </View>
              </View>
              
              <View className="flex-row items-center gap-3 mb-2">
                <View className={`flex-row items-center gap-1 px-2 py-1 rounded-full ${
                  report.confirmationCount >= 3 ? 'bg-green-100' :
                  report.confirmationCount >= 1 ? 'bg-blue-100' :
                  'bg-gray-100'
                }`}>
                  <Text className={`text-xs font-bold ${
                    report.confirmationCount >= 3 ? 'text-green-700' :
                    report.confirmationCount >= 1 ? 'text-blue-700' :
                    'text-gray-700'
                  }`}>
                    👥 {report.confirmationCount}
                  </Text>
                </View>
                
                <View className="flex-row items-center gap-1">
                  <Text className={`text-xs font-semibold ${
                    report.severity === 'high' ? 'text-red-600' :
                    report.severity === 'medium' ? 'text-orange-600' :
                    'text-yellow-600'
                  }`}>
                    {report.severity === 'high' ? '🔴' :
                     report.severity === 'medium' ? '🟠' :
                     '🟡'}
                  </Text>
                  <Text className={`text-xs font-semibold ${
                    report.severity === 'high' ? 'text-red-600' :
                    report.severity === 'medium' ? 'text-orange-600' :
                    'text-yellow-600'
                  }`}>
                    {report.severity.toUpperCase()}
                  </Text>
                </View>
              </View>
              
              <Text className="text-sm text-gray-600 line-clamp-2">{report.description}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Date d'inscription */}
      <View className="mx-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-5 shadow-md mb-6 border border-blue-100">
        <Text className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Membre depuis</Text>
        <Text className="text-2xl font-bold text-blue-700 mt-2">
          {formatDate(user.created_at, 'dd MMMM yyyy')}
        </Text>
      </View>
    </ScrollView>
  )
}