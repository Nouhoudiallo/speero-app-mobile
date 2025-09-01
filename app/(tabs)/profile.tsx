import { useAuth, useUser } from "@clerk/clerk-expo";
import { Link, Redirect } from "expo-router";
import { Image, Pressable, SafeAreaView, Text, View } from "react-native";

export default function Profile() {
  const { signOut } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();

  if (!isLoaded) return null;
  if (!user) {
    <Redirect href={"/sign-in"} />;
  }
  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-gray-50">
      {isSignedIn ? (
        <View className="items-center">
          <Text className="text-3xl font-bold mb-8 text-violet-600">
            Mon Profil
          </Text>
          <View className="mb-6 items-center justify-center">
            <View className="w-24 h-24 rounded-full bg-gray-300 items-center justify-center shadow-lg">
              <Image
                source={{ uri: user?.imageUrl }}
                className="w-24 h-24 rounded-full"
              />
            </View>
          </View>
          <Text className="text-2xl font-semibold mt-2 mb-1 text-gray-800">
            {user?.fullName}
          </Text>
          <Text className="text-base text-gray-500 mb-8">
            {user?.primaryEmailAddress?.emailAddress}
          </Text>
          <View>
            <Pressable
              onPress={() => signOut()}
              className="p-4 bg-red-400 rounded-xl shadow"
            >
              <Text className="text-white">Se déconnecter</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View>
          <Link href="/sign-in" className="p-4 rounded-lg bg-violet-500 text-white font-bold">Se connecter</Link>
        </View>
      )}
    </SafeAreaView>
  );
}
