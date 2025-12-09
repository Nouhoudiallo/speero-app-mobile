import { useAuth, useUser } from "@clerk/clerk-expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ChangePasswordScreen() {
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    if (!newPassword || !confirmPassword) return false;
    if (newPassword !== confirmPassword) return false;
    if (newPassword.length < 8) return false;
    if (user?.passwordEnabled && !currentPassword) return false;
    return true;
  }, [confirmPassword, currentPassword, newPassword, user?.passwordEnabled]);

  const handleSubmit = async () => {
    if (!isLoaded || !user) return;

    setError(null);
    setSuccess(null);

    if (newPassword.length < 8) {
      setError("Minimum 8 caractères requis");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    if (user.passwordEnabled && !currentPassword) {
      setError("Veuillez saisir votre mot de passe actuel");
      return;
    }

    try {
      setLoading(true);

      if (!user.passwordEnabled && "createPassword" in user) {
        // First password setup for OAuth-only accounts
        await (user as any).createPassword({
          newPassword,
          signOutOfOtherSessions: true,
        });
      } else {
        await user.updatePassword({
          currentPassword: user.passwordEnabled ? currentPassword : undefined,
          newPassword,
          signOutOfOtherSessions: true,
        });
      }

      await user.reload();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Mot de passe mis à jour avec succès. Veuillez vous reconnecter.");

      Alert.alert(
        "Mot de passe mis à jour",
        "Reconnectez-vous avec votre nouveau mot de passe.",
        [
          {
            text: "OK",
            onPress: async () => {
              await signOut();
              router.replace("/sign-in");
            },
          },
        ]
      );
    } catch (err: any) {
      setError(
        err?.errors?.[0]?.longMessage ||
          err?.message ||
          "Erreur lors de la modification du mot de passe"
      );
    } finally {
      setLoading(false);
    }
  };

  const PasswordInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    secure,
    onToggle,
  }: {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder: string;
    secure: boolean;
    onToggle: () => void;
  }) => (
    <View className="w-full mb-5">
      <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{label}</Text>
      <View className="relative">
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          secureTextEntry={!secure}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          placeholderTextColor="#9CA3AF"
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3.5 pr-12 text-gray-900 text-base"
        />
        <Pressable
          onPress={onToggle}
          className="absolute right-4 top-3.5"
          hitSlop={10}
        >
          <Ionicons name={secure ? "eye-off" : "eye"} size={20} color="#6B7280" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom", "left", "right"]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          className="pb-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={["#3B82F6", "#1E40AF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="px-6 pt-12 pb-16"
          >
            <View className="flex-row items-center">
              <View className="w-12 h-12 bg-white bg-opacity-20 rounded-xl items-center justify-center">
                <Ionicons name="lock-closed" size={24} color="#FFFFFF" />
              </View>
              <View className="ml-4 flex-1">
                <Text className="text-white text-2xl font-bold">Sécurité du compte</Text>
                <Text className="text-blue-100 text-sm mt-1">
                  Protégez votre compte avec un mot de passe sécurisé
                </Text>
              </View>
            </View>
          </LinearGradient>

          <View className="bg-white rounded-2xl mx-5 -mt-8 p-6 shadow-lg border border-gray-100">
            <Text className="text-xl font-bold text-gray-900 mb-1">Modifier le mot de passe</Text>
            <Text className="text-gray-500 text-sm mb-6">
              Minimum 8 caractères requis
            </Text>

            {user?.passwordEnabled && (
              <PasswordInput
                label="Mot de passe actuel"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Votre mot de passe actuel"
                secure={showCurrent}
                onToggle={() => setShowCurrent((prev) => !prev)}
              />
            )}

            <PasswordInput
              label="Nouveau mot de passe"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Nouveau mot de passe"
              secure={showNew}
              onToggle={() => setShowNew((prev) => !prev)}
            />

            <PasswordInput
              label="Confirmer le nouveau mot de passe"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirmez le nouveau mot de passe"
              secure={showConfirm}
              onToggle={() => setShowConfirm((prev) => !prev)}
            />

            {error ? (
              <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex-row items-start">
                <Ionicons name="alert-circle" size={18} color="#EF4444" style={{ marginTop: 2, marginRight: 8 }} />
                <Text className="text-red-700 text-sm flex-1">{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 flex-row items-start">
                <Ionicons name="checkmark-circle" size={18} color="#10B981" style={{ marginTop: 2, marginRight: 8 }} />
                <Text className="text-green-700 text-sm flex-1">{success}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={loading || !canSubmit}
              className={`mt-4 rounded-xl py-4 items-center justify-center ${
                loading || !canSubmit ? "bg-gray-300" : "bg-blue-600"
              }`}
              style={({ pressed }) => ({
                opacity: pressed || loading || !canSubmit ? 0.7 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-base">Mettre à jour le mot de passe</Text>
              )}
            </Pressable>
          </View>

          <View className="mx-5 mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100">
            <Text className="text-gray-900 font-semibold text-sm mb-4 uppercase tracking-wide">
              Recommandations de sécurité
            </Text>
            {[
              "Utilisez une combinaison de lettres, chiffres et symboles",
              "Ne réutilisez pas un ancien mot de passe",
              "Toutes vos sessions seront déconnectées après le changement",
            ].map((tip, index) => (
              <View key={index} className="flex-row items-start mb-3 last:mb-0">
                <View className="w-5 h-5 bg-blue-600 rounded-full items-center justify-center mr-3 mt-0.5">
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                </View>
                <Text className="text-gray-700 text-sm flex-1 leading-5">{tip}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
