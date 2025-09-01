import { SignOutButton } from '@/src/components/SignOutButton'
import { SignedIn, SignedOut, useUser } from '@clerk/clerk-expo'
import { Link, useRouter } from 'expo-router'
import { Text, TouchableOpacity, View } from 'react-native'

export default function Page() {
  const { user } = useUser()
  const router = useRouter()

  return (
    <View className="flex-1 justify-center items-center bg-gradient-to-b from-violet-100 to-violet-300">
      <View className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md items-center">
        <Text className="text-3xl font-extrabold text-violet-700 mb-4 text-center">Speero</Text>
        <Text className="text-lg text-gray-700 mb-8 text-center">
          Bienvenue sur Speero, votre assistant pour connaître l’état de la circulation à Conakry.
        </Text>
        <TouchableOpacity
          className="bg-violet-600 px-6 py-3 rounded-full shadow-lg mb-4"
          onPress={() => router.push('/carte')}
        >
          <Text className="text-white text-lg font-semibold text-center">Voir la circulation</Text>
        </TouchableOpacity>
        <Text className="text-sm text-gray-400 mt-2 text-center">
          Appuyez sur le bouton pour accéder à la carte et l’état du trafic en temps réel.
        </Text>
        <SignedIn>
          <Text>Hello {user?.emailAddresses[0].emailAddress}</Text>
          <SignOutButton />
        </SignedIn>
        <SignedOut>
          <Link href="/sign-in">
            <Text>Sign in</Text>
          </Link>
        </SignedOut>
      </View>
    </View>
  )
}