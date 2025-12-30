import { useAuth, useSignIn, useSignUp } from "@clerk/clerk-expo";
import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
// import { AuthTestPanel } from '../../src/components/AuthTestPanel';
import { ErrorDisplay } from "../src/components/ErrorDisplay";
import { useOAuthFlow } from "../src/hooks/useOAuthFlow";
export const useWarmUpBrowser = () => {
  useEffect(() => {
    // Preloads the browser for Android devices to reduce authentication load time
    // See: https://docs.expo.dev/guides/authentication/#improving-user-experience
    void WebBrowser.warmUpAsync();
    return () => {
      // Cleanup: closes browser when component unmounts
      void WebBrowser.coolDownAsync();
    };
  }, []);
};

// Handle any pending authentication sessions
WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  useWarmUpBrowser();

  // Use the OAuth flow hook
  const {
    startGoogleAuth,
    isLoading: isOAuthLoading,
    error: oAuthError,
    clearError: clearOAuthError,
  } = useOAuthFlow();
  const { signIn, setActive } = useSignIn();
  const { signUp } = useSignUp();
  const { isLoaded, isSignedIn } = useAuth();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEmailLoading, setIsEmailLoading] = useState<boolean>(false);
  const [isAwaitingClerkVerification, setIsAwaitingClerkVerification] =
    useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [authError, setAuthError] = useState<{
    title: string;
    message: string;
    details?: any;
    type: "network" | "database" | "authentication" | "unknown";
    canRetry?: boolean;
  } | null>(null);

  // Combine OAuth and email errors
  const displayError = authError || oAuthError;

  // Effet pour rediriger une fois que Clerk confirme l'authentification
  useEffect(() => {
    if (isAwaitingClerkVerification && isLoaded && isSignedIn) {
      console.log(
        "✅ [SignIn] Clerk a confirmé l'authentification, redirection en cours..."
      );
      setTimeout(() => {
        setIsAwaitingClerkVerification(false);
        router.replace("/");
      });
    }
  }, [isAwaitingClerkVerification, isLoaded, isSignedIn]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailSignIn = useCallback(async () => {
    if (isEmailLoading) return; // Éviter les clics multiples

    // Validation basique
    if (!email.trim() || !password.trim()) {
      setAuthError({
        title: "Champs requis",
        message: "Veuillez saisir votre email et mot de passe.",
        type: "authentication",
        canRetry: false,
      });
      return;
    }

    // Validation de l'email
    if (!validateEmail(email.trim())) {
      setAuthError({
        title: "Email invalide",
        message: "Veuillez saisir une adresse email valide.",
        type: "authentication",
        canRetry: false,
      });
      return;
    }

    try {
      setIsEmailLoading(true);
      setAuthError(null); // Clear previous errors
      console.log("🚀 [SignIn] Début de l'authentification par email:", {
        email: email.trim(),
        hasPassword: !!password,
      });

      // Vérifier que signIn est disponible
      if (!signIn) {
        throw new Error("SignIn hook not initialized");
      }

      // Tentative de connexion
      try {
        const completeSignIn = await signIn.create({
          identifier: email.trim().toLowerCase(),
          password: password,
        });

        console.log("🔐 [SignIn] Résultat email signin:", {
          status: completeSignIn.status,
          createdSessionId: !!completeSignIn.createdSessionId,
        });

        if (completeSignIn.status === "complete") {
          console.log(
            "✅ [SignIn] Session créée avec succès:",
            completeSignIn.createdSessionId
          );
          await setActive!({ session: completeSignIn.createdSessionId });

          console.log("⏳ [SignIn] Attente de la confirmation de Clerk...");
          setIsAwaitingClerkVerification(true);
          return;
        } else {
          // Si l'authentification n'est pas complète, vérifier s'il y a des facteurs supplémentaires
          console.warn(
            "⚠️ [SignIn] Authentification incomplète, status:",
            completeSignIn.status
          );
          setAuthError({
            title: "Authentification incomplète",
            message:
              "Des étapes supplémentaires sont requises pour compléter la connexion.",
            details: {
              status: completeSignIn.status,
              factors: completeSignIn.supportedFirstFactors,
            },
            type: "authentication",
            canRetry: true,
          });
          return;
        }
      } catch (signInError: any) {
        // Si le compte n'existe pas, essayer de créer un compte
        if (signInError.errors && signInError.errors.length > 0) {
          const clerkError = signInError.errors[0];

          if (
            clerkError.code === "form_identifier_not_found" ||
            clerkError.code === "form_param_format_invalid"
          ) {
            console.log(
              "📝 [SignIn] Compte introuvable, tentative de création de compte..."
            );

            if (!signUp) {
              throw new Error("SignUp hook not initialized");
            }

            // Tentative de création de compte
            const completeSignUp = await signUp.create({
              emailAddress: email.trim().toLowerCase(),
              password: password,
            });

            console.log("🔐 [SignUp] Résultat email signup:", {
              status: completeSignUp.status,
              createdSessionId: !!completeSignUp.createdSessionId,
            });

            if (completeSignUp.status === "complete") {
              console.log(
                "✅ [SignUp] Compte créé et session activée:",
                completeSignUp.createdSessionId
              );
              await setActive!({ session: completeSignUp.createdSessionId });

              console.log("⏳ [SignUp] Attente de la confirmation de Clerk...");
              setIsAwaitingClerkVerification(true);
              return;
            } else if (completeSignUp.status === "missing_requirements") {
              // Email verification peut être requise
              console.log("📧 [SignUp] Vérification email requise");
              setAuthError({
                title: "Vérification requise",
                message:
                  "Un email de vérification a été envoyé. Veuillez vérifier votre boîte mail.",
                type: "authentication",
                canRetry: false,
              });
              return;
            } else {
              console.warn(
                "⚠️ [SignUp] Inscription incomplète, status:",
                completeSignUp.status
              );
              setAuthError({
                title: "Inscription incomplète",
                message: "L'inscription n'a pas pu être complétée.",
                details: { status: completeSignUp.status },
                type: "authentication",
                canRetry: true,
              });
              return;
            }
          } else {
            // Autres erreurs de connexion
            throw signInError;
          }
        } else {
          throw signInError;
        }
      }
    } catch (err: any) {
      console.error("❌ [SignIn] Erreur d'authentification par email:", err);
      console.error(
        "❌ [SignIn] Erreur details:",
        JSON.stringify(err, null, 2)
      );

      let errorMessage = "Une erreur est survenue lors de la connexion.";
      let errorType: "network" | "database" | "authentication" | "unknown" =
        "unknown";

      if (err.errors && err.errors.length > 0) {
        const clerkError = err.errors[0];
        console.log("🔍 [SignIn] Code d'erreur Clerk:", clerkError.code);

        switch (clerkError.code) {
          case "form_identifier_not_found":
            errorMessage = "Aucun compte trouvé avec cet email.";
            errorType = "authentication";
            break;
          case "form_password_incorrect":
            errorMessage = "Mot de passe incorrect.";
            errorType = "authentication";
            break;
          case "form_identifier_exists":
            errorMessage = "Un compte existe déjà avec cet email.";
            errorType = "authentication";
            break;
          case "form_param_format_invalid":
          case "form_identifier_invalid":
            errorMessage =
              "Format d'email invalide. Veuillez vérifier votre adresse email.";
            errorType = "authentication";
            break;
          case "session_exists":
            errorMessage = "Une session est déjà active.";
            errorType = "authentication";
            break;
          case "form_password_pwned":
            errorMessage =
              "Ce mot de passe est trop faible. Veuillez en choisir un plus sécurisé.";
            errorType = "authentication";
            break;
          case "form_password_length_too_short":
            errorMessage =
              "Le mot de passe doit contenir au moins 8 caractères.";
            errorType = "authentication";
            break;
          default:
            errorMessage =
              clerkError.longMessage || clerkError.message || errorMessage;
            errorType = "authentication";
        }
      } else if (err.message) {
        errorMessage = err.message;
        if (
          errorMessage.includes("network") ||
          errorMessage.includes("fetch")
        ) {
          errorType = "network";
        } else if (errorMessage.includes("Identifier is invalid")) {
          errorMessage =
            "Format d'email invalide. Veuillez vérifier votre adresse email.";
          errorType = "authentication";
        } else {
          errorType = "authentication";
        }
      }

      setAuthError({
        title: "Erreur de connexion",
        message: errorMessage,
        details: err,
        type: errorType,
        canRetry: true,
      });
    } finally {
      setIsEmailLoading(false);
    }
  }, [email, password, isEmailLoading, signIn, signUp, setActive]);

  const onPress = useCallback(async () => {
    const result = await startGoogleAuth();
    if (result?.cancelled) {
      // User cancelled, no need to show error
      return;
    }
    // Si l'authentification Google a réussi, attendre la confirmation de Clerk
    if (result?.success) {
      console.log("⏳ [Google Auth] Attente de la confirmation de Clerk...");
      setIsAwaitingClerkVerification(true);
    }
  }, [startGoogleAuth]);

  return (
    <View className="flex-1 bg-gradient-to-b from-blue-50 via-white to-gray-50">
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />
      <View className="flex-1 px-6 pt-16 pb-10">
        <View className="items-center mb-8">
          <View className="bg-blue-600/10 border border-blue-100 rounded-2xl px-4 py-3">
            <Text className="text-blue-700 font-semibold text-sm">Speero</Text>
          </View>
          <Text className="text-gray-900 text-3xl font-bold mt-4">
            Bienvenue
          </Text>
          <Text className="text-gray-600 text-center mt-2 leading-6 px-4">
            Connectez-vous pour signaler et suivre les problèmes de circulation
            en temps réel.
          </Text>
        </View>

        <View className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
          {/* Email and Password Form */}
          <View className="w-full mb-3">
            <Text className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="votre@email.com"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              className={`bg-gray-50 border ${
                email && !validateEmail(email.trim())
                  ? "border-red-300"
                  : "border-gray-200"
              } rounded-xl px-4 py-3 text-black mb-1`}
              editable={!isEmailLoading}
              placeholderTextColor="#9CA3AF"
            />
            {email && !validateEmail(email.trim()) && (
              <Text className="text-red-500 text-xs mb-3">
                Veuillez saisir une adresse email valide.
              </Text>
            )}
          </View>

          <View className="w-full mb-4">
            <Text className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
              Mot de passe
            </Text>
            <View className="relative">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Votre mot de passe"
                secureTextEntry={!showPassword}
                autoComplete="password"
                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 pr-12 text-black"
                editable={!isEmailLoading}
                placeholderTextColor="#9CA3AF"
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3"
                hitSlop={10}
              >
                <Ionicons
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color="#6B7280"
                />
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleEmailSignIn}
            disabled={
              isEmailLoading ||
              !email.trim() ||
              !password.trim() ||
              !validateEmail(email.trim())
            }
            className={`${
              isEmailLoading ||
              !email.trim() ||
              !password.trim() ||
              !validateEmail(email.trim())
                ? "bg-gray-300"
                : "bg-blue-600"
            } rounded-xl p-4 w-full flex-row items-center justify-center mb-4`}
            style={({ pressed }) => [
              {
                opacity: pressed || isEmailLoading ? 0.8 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            {isEmailLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="mail" size={20} color="white" />
            )}
            <Text className="text-white font-semibold text-base ml-3">
              {isEmailLoading ? "Connexion..." : "Se connecter / S'inscrire"}
            </Text>
          </Pressable>

          <View className="flex-row items-center mb-4">
            <View className="flex-1 h-px bg-gray-200" />
            <Text className="mx-4 text-gray-500 text-xs uppercase tracking-wide">
              ou
            </Text>
            <View className="flex-1 h-px bg-gray-200" />
          </View>

          <Pressable
            onPress={onPress}
            disabled={isOAuthLoading}
            className={`${isOAuthLoading ? "bg-blue-400" : "bg-blue-700"} rounded-xl p-4 w-full flex-row items-center justify-center`}
            style={({ pressed }) => [
              {
                opacity: pressed || isOAuthLoading ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            {isOAuthLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <AntDesign name="google" size={22} color="white" />
            )}
            <Text className="text-white font-semibold text-base ml-3">
              {isOAuthLoading ? "Connexion..." : "Continuer avec Google"}
            </Text>
          </Pressable>

          <Text className="text-gray-500 text-xs text-center mt-5 leading-5">
            En continuant, vous acceptez nos conditions d'utilisation et notre
            politique de confidentialité.
          </Text>
        </View>
      </View>

      {/* Error Display */}
      <ErrorDisplay
        visible={!!displayError}
        error={displayError}
        onClose={() => {
          setAuthError(null);
          clearOAuthError();
        }}
        onRetry={() => {
          setAuthError(null);
          clearOAuthError();
          setTimeout(() => {
            if (displayError?.type === "authentication" && email && password) {
              handleEmailSignIn();
            } else {
              onPress();
            }
          }, 100);
        }}
      />

      {/* Écran d'attente de confirmation Clerk */}
      {isAwaitingClerkVerification && (
        <View className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <View className="bg-white rounded-2xl p-8 items-center gap-4">
            <ActivityIndicator size="large" color="#2563EB" />
            <Text className="text-gray-900 font-semibold text-base text-center">
              Vérification en cours...
            </Text>
            <Text className="text-gray-600 text-sm text-center">
              Nous vérifions votre authentification
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
