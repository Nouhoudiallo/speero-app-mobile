import { api } from '@/convex/_generated/api'
import { useAuth } from '@clerk/clerk-expo'
import { useQuery } from 'convex/react'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { ActivityIndicator, Image, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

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
  <View className={`flex-1 ${bgColor} rounded-xl p-4 border ${borderColor}`}>
    <Text className="text-xl mb-2">{icon}</Text>
    <Text className="font-semibold text-gray-900 text-xs uppercase tracking-wide">{title}</Text>
    <Text className="text-xs text-gray-600 mt-1.5 font-medium">{description}</Text>
  </View>
)

export default function Profile() {
  const { isSignedIn } = useAuth()
  const router = useRouter()
  const profileData = useQuery(api.users.getUserProfile, isSignedIn ? {}: undefined)

  if (!isSignedIn) {
    return (
      <SafeAreaView className="flex-1 bg-gradient-to-b from-blue-50 to-white justify-center items-center px-6" edges={['bottom', 'left', 'right']}>
        <View className="items-center">
          <View className="w-20 h-20 bg-blue-100 rounded-full items-center justify-center mb-6">
            <Text className="text-4xl">👤</Text>
          </View>
          <Text className="text-2xl font-bold text-gray-900 mb-2 text-center">Connexion requise</Text>
          <Text className="text-gray-600 text-center text-base mb-8 leading-6">Veuillez vous connecter pour accéder à votre profil et voir vos statistiques</Text>
          <TouchableOpacity
            className="bg-blue-600 px-8 py-4 rounded-xl w-full items-center shadow-lg"
            onPress={() => router.push('/sign-in')}
          >
            <Text className="text-white font-bold text-lg">Se connecter</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="mt-4 px-8 py-3 rounded-xl border-2 border-blue-200 w-full items-center"
            onPress={() => router.push('/')}
          >
            <Text className="text-blue-600 font-semibold text-base">Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  // Ne pas charger les données si non connecté
  if (!isSignedIn) {
    return null
  }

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

  const { user, stats, reports,  confirmationsReceived} = profileData

  // Calcul pour la barre de progression du prochain niveau
  const levelPoints = [0, 100, 250, 500, 1000]
  const currentLevelIndex = Math.min(stats?.user_level || 1, 4)
  const currentLevelMin = levelPoints[currentLevelIndex - 1]
  const currentLevelMax = levelPoints[currentLevelIndex]
  const pointsInLevel = (stats?.points || 0) - currentLevelMin
  const pointsNeeded = currentLevelMax - currentLevelMin

  return (
    <SafeAreaView
      style={{
        flex: 1,
      }}
      edges={['bottom', 'left', 'right']}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView
        className="flex-1 bg-gradient-to-b from-slate-50 to-white"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 0 }}
      >
        {/* Header avec Gradient */}
      <LinearGradient colors={['#3B82F6', '#1E40AF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} className="pt-12 pb-20 px-4">
        <View className="items-center">
          {/* Avatar avec badge de niveau */}
          <View className="relative mb-5">
            {user.image_url ? (
              <Image
                source={{ uri: user.image_url }}
                className="w-28 h-28 rounded-full border-4 border-white shadow-xl"
              />
            ) : (
              <View className="w-28 h-28 rounded-full bg-blue-400 border-4 border-white shadow-xl items-center justify-center">
                <Text className="text-4xl font-bold text-white">
                  {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                </Text>
              </View>
            )}
            
            {/* Badge de niveau */}
            <View className="absolute -bottom-1 -right-1 bg-yellow-400 rounded-full w-11 h-11 items-center justify-center border-4 border-white shadow-lg">
              <Text className="text-xl font-bold text-white">{stats?.user_level || 1}</Text>
            </View>
          </View>

          <Text className="text-2xl font-bold text-white">
            {user.first_name} {user.last_name}
          </Text>
          {user.username && (
            <Text className="text-blue-100 mt-1 text-sm">@{user.username}</Text>
          )}
          
          {/* Barre de progression des points */}
          <View className="w-full mt-5 px-4 py-3.5 bg-white/15 rounded-xl backdrop-blur-md border border-white/15">
            <View className="flex-row justify-between items-center mb-2">
              <View className="bg-white/20 px-3 py-1 rounded-full">
                <Text className="text-white text-xs font-semibold">Niveau {(stats?.user_level || 1) + 1}</Text>
              </View>
              <View className="bg-white/20 px-3 py-1 rounded-full">
                <Text className="text-white text-xs font-semibold">{pointsInLevel} / {pointsNeeded} XP</Text>
              </View>
            </View>
            <ProgressBar current={pointsInLevel} max={pointsNeeded} color="#FBBF24" />
          </View>
        </View>
      </LinearGradient>

      {/* Stats principales */}
      <View className="px-4 -mt-10 mb-6">
        <View className="flex-row gap-3 justify-between">
          <View className="flex-1 bg-white rounded-2xl p-5 shadow-lg items-center border border-gray-100">
            <Text className="text-3xl font-bold text-blue-600">{reports?.length || 0}</Text>
            <Text className="text-xs text-gray-500 mt-1.5 font-medium uppercase tracking-wide">Signalements</Text>
          </View>
          
          <View className="flex-1 bg-white rounded-2xl p-5 shadow-lg items-center border border-gray-100">
            <Text className="text-3xl font-bold text-green-600">{stats?.total_confirmations || 0}</Text>
            <Text className="text-xs text-gray-500 mt-1.5 font-medium uppercase tracking-wide">Confirmations</Text>
          </View>
        </View>
      </View>

      {/* Cartes de Bonus */}
      <View className="px-4 mb-6">
        <Text className="text-xs font-bold text-gray-900 mb-4 uppercase tracking-wide">Statistiques</Text>
        
        <View className="gap-3">
          <View className="flex-row gap-3">
            <BonusCard 
              icon="🔥" 
              title="Série" 
              description={`${stats?.streak_days || 0} jours`}
              bgColor="bg-orange-50"
              borderColor="border-orange-200"
            />
            <BonusCard 
              icon="⭐" 
              title="Rang" 
              description={`#${stats?.rank_position || 0}`}
              bgColor="bg-yellow-50"
              borderColor="border-yellow-200"
            />
          </View>
          
          <View className="flex-row gap-3">
            <BonusCard 
              icon="🎯" 
              title="Points" 
              description={`${stats?.points || 0} XP`}
              bgColor="bg-blue-50"
              borderColor="border-blue-200"
            />
            <BonusCard 
              icon="📊" 
              title="Fiabilité" 
              description={confirmationsReceived && confirmationsReceived >= 3 ? "Vérifié ✓" : "En cours"}
              bgColor={confirmationsReceived && confirmationsReceived >= 3 ? "bg-green-50" : "bg-gray-50"}
              borderColor={confirmationsReceived && confirmationsReceived >= 3 ? "border-green-200" : "border-gray-200"}
            />
          </View>
        </View>
      </View>

      {/* Infos Personnelles */}
      <View className="mx-4 bg-white rounded-2xl p-5 shadow-lg mb-6 border border-gray-100">
        <Text className="text-xs font-bold text-gray-900 mb-5 uppercase tracking-wide">Informations</Text>

        <View>
          <View className="py-3 border-b border-gray-100">
            <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Email</Text>
            <Text className="text-gray-900 font-medium text-sm">{user.email}</Text>
          </View>

          {user.phone_number && (
            <View className="py-3 border-b border-gray-100">
              <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Téléphone</Text>
              <Text className="text-gray-900 font-medium text-sm">{user.phone_number}</Text>
            </View>
          )}

          {user.date_of_birth && (
            <View className="py-3 border-b border-gray-100">
              <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Date de naissance</Text>
              <Text className="text-gray-900 font-medium text-sm">
                {formatDate(user.date_of_birth, 'dd/MM/yyyy')}
              </Text>
            </View>
          )}

          {user.gender && (
            <View className="py-3 border-b border-gray-100">
              <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Genre</Text>
              <Text className="text-gray-900 font-medium text-sm">
                {user.gender === 'male' ? 'Homme' : 'Femme'}
              </Text>
            </View>
          )}

          {(user.city || user.country) && (
            <View className="py-3">
              <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Localisation</Text>
              <Text className="text-gray-900 font-medium text-sm">
                {user.city && user.country ? `${user.city}, ${user.country}` : user.city || user.country}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Vos Signalements */}
      {reports && reports.length > 0 && (
        <View className="mx-4 bg-white rounded-2xl p-5 shadow-lg mb-6 border border-gray-100">
          <View className="flex-row justify-between items-center mb-5">
            <Text className="text-xs font-bold text-gray-900 uppercase tracking-wide">Signalements</Text>
            <View className="bg-blue-600 px-3 py-1 rounded-full">
              <Text className="text-xs font-bold text-white">{reports.length}</Text>
            </View>
          </View>

          {reports.slice(0, 10).map((report: any, idx: number) => (
            <View key={report._id} className={`${idx > 0 ? 'border-t border-gray-100 mt-4 pt-4' : ''}`}>
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-1 mr-2">
                  <Text className="font-semibold text-gray-900 text-sm">{report.title}</Text>
                  <Text className="text-xs text-gray-400 mt-1">{formatDate(report.created_at, 'dd/MM/yyyy')}</Text>
                </View>
                <View className={`px-2.5 py-1 rounded-md ${
                  report.status === 'resolved' ? 'bg-green-100' :
                  report.status === 'in_progress' ? 'bg-blue-100' :
                  report.status === 'rejected' ? 'bg-red-100' :
                  'bg-yellow-100'
                }`}>
                  <Text className={`text-xs font-semibold ${
                    report.status === 'resolved' ? 'text-green-700' :
                    report.status === 'in_progress' ? 'text-blue-700' :
                    report.status === 'rejected' ? 'text-red-700' :
                    'text-yellow-700'
                  }`}>
                    {report.status === 'resolved' ? '✓' :
                     report.status === 'in_progress' ? '⚙' :
                     report.status === 'rejected' ? '✗' :
                     '⏳'}
                  </Text>
                </View>
              </View>
              
              <View className="flex-row items-center gap-2 mb-2">
                <View className={`px-2 py-0.5 rounded-full ${
                  report.confirmationCount >= 3 ? 'bg-green-100' :
                  report.confirmationCount >= 1 ? 'bg-blue-100' :
                  'bg-gray-100'
                }`}>
                  <Text className={`text-xs font-semibold ${
                    report.confirmationCount >= 3 ? 'text-green-700' :
                    report.confirmationCount >= 1 ? 'text-blue-700' :
                    'text-gray-700'
                  }`}>
                    {report.confirmationCount}
                  </Text>
                </View>
                
                <View className={`px-2 py-0.5 rounded-full ${
                  report.severity === 'high' ? 'bg-red-100' :
                  report.severity === 'medium' ? 'bg-orange-100' :
                  'bg-yellow-100'
                }`}>
                  <Text className={`text-xs font-semibold ${
                    report.severity === 'high' ? 'text-red-700' :
                    report.severity === 'medium' ? 'text-orange-700' :
                    'text-yellow-700'
                  }`}>
                    {report.severity.toUpperCase()}
                  </Text>
                </View>
              </View>
              
              <Text className="text-xs text-gray-600 leading-4 line-clamp-2">{report.description}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Date d'inscription */}
      <View className="mx-4 bg-gradient-to-r from-blue-50 via-white to-indigo-50 rounded-2xl p-5 shadow-lg mb-6 border border-blue-100">
        <Text className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Ancienneté</Text>
        <Text className="text-xl font-bold text-blue-800">
          Membre depuis le {formatDate(user.created_at, 'dd MMMM yyyy')}
        </Text>
        <Text className="text-xs text-blue-700 mt-1">Merci pour votre fidélité.</Text>
      </View>
    </ScrollView>
    </SafeAreaView>
  )
}