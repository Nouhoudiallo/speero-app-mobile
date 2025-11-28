// import { useUser } from "@clerk/clerk-expo";
// import { Ionicons } from '@expo/vector-icons';
// import { router, Stack } from "expo-router";
// import React, { useEffect, useState } from "react";
// import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { ErrorDisplay } from "../src/components/ErrorDisplay";

// export default function EditProfile() {
//   const { user: clerkUser, isLoaded } = useUser()
//   const { user: appUser, actions } = useUserProfile();
  
//   // États du formulaire
//   const [firstName, setFirstName] = useState<string>('');
//   const [lastName, setLastName] = useState<string>('');
//   const [username, setUsername] = useState<string>('');
//   const [phoneNumber, setPhoneNumber] = useState<string>('');
  
//   // État pour indiquer la source des données
//   const [dataSource, setDataSource] = useState<'supabase' | 'clerk' | 'unknown'>('unknown');
  
//   // État pour les données de référence (éviter la boucle infinie)
//   const [initialData, setInitialData] = useState({
//     first_name: '',
//     last_name: '',
//     username: '',
//     phoneNumber: ''
//   });
  
//   // États de gestion
//   const [isLoading, setIsLoading] = useState<boolean>(false);
//   const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
//   const [hasChanges, setHasChanges] = useState<boolean>(false);
//   const [error, setError] = useState<{
//     title: string;
//     message: string;
//     details?: any;
//     type: 'network' | 'database' | 'authentication' | 'unknown';
//     canRetry?: boolean;
//   } | null>(null);

//   // Charger les données depuis la base de données en priorité
//   useEffect(() => {
//     const loadUserData = async () => {
//       if (!clerkUser || !isLoaded) return;
      
//       setIsLoadingData(true);
//       console.log('📥 [EditProfile] Chargement des données utilisateur...');
      
//       try {
//         // Récupérer les données depuis Supabase d'abord
//         const userProfile = await CloudUserService.getUserProfile(clerkUser.id);
        
//         if (userProfile) {
//           console.log('✅ [EditProfile] Données Supabase trouvées:', {
//             firstName: userProfile.first_name,
//             lastName: userProfile.last_name,
//             username: userProfile.username,
//             phoneNumber: userProfile.phone_number
//           });
          
//           // Utiliser les données de Supabase comme référence
//           const data = {
//             first_name: userProfile.first_name || '',
//             last_name: userProfile.last_name || '',
//             username: userProfile.username || '',
//             phoneNumber: userProfile.phone_number || clerkUser.primaryPhoneNumber?.phoneNumber || ''
//           };
          
//           setFirstName(data.first_name);
//           setLastName(data.last_name);
//           setUsername(data.username);
//           setPhoneNumber(data.phoneNumber);
//           setInitialData(data);
//           setDataSource('supabase');
//         } else {
//           console.log('⚠️ [EditProfile] Aucune donnée Supabase, utilisation des données Clerk');
//           // Fallback vers les données Clerk si pas de profil Supabase
//           const data = {
//             first_name: clerkUser.firstName || '',
//             last_name: clerkUser.lastName || '',
//             username: clerkUser.username || '',
//             phoneNumber: clerkUser.primaryPhoneNumber?.phoneNumber || ''
//           };
          
//           setFirstName(data.first_name);
//           setLastName(data.last_name);
//           setUsername(data.username);
//           setPhoneNumber(data.phoneNumber);
//           setInitialData(data);
//           setDataSource('clerk');
          
//           // Créer le profil dans Supabase s'il n'existe pas
//           if (clerkUser.firstName && clerkUser.lastName) {
//             console.log('🔄 [EditProfile] Création du profil Supabase...');
//             await CloudUserService.createOrUpdateUser({
//               id: clerkUser.id,
//               email: clerkUser.primaryEmailAddress?.emailAddress || '',
//               first_name: clerkUser.firstName,
//               last_name: clerkUser.lastName,
//               username: clerkUser.username || undefined,
//               image_url: clerkUser.imageUrl,
//               phone_number: clerkUser.primaryPhoneNumber?.phoneNumber || undefined,
//             });
//           }
//         }
//       } catch (error) {
//         console.error('❌ [EditProfile] Erreur lors du chargement des données:', error);
//         // En cas d'erreur, utiliser les données Clerk
//         const data = {
//           first_name: clerkUser.firstName || '',
//           last_name: clerkUser.lastName || '',
//           username: clerkUser.username || '',
//           phoneNumber: clerkUser.primaryPhoneNumber?.phoneNumber || ''
//         };
        
//         setFirstName(data.first_name);
//         setLastName(data.last_name);
//         setUsername(data.username);
//         setPhoneNumber(data.phoneNumber);
//         setInitialData(data);
//         setDataSource('clerk');
//       } finally {
//         setIsLoadingData(false);
//       }
//     };

//     loadUserData();
//   }, [clerkUser, isLoaded]);

//   // Détecter les changements (utiliser les données initiales comme référence)
//   useEffect(() => {
//     if (isLoadingData) return;
    
//     const changed = 
//       firstName !== initialData.first_name ||
//       lastName !== initialData.last_name ||
//       username !== initialData.username ||
//       phoneNumber !== initialData.phoneNumber;
    
//     setHasChanges(changed);
//   }, [firstName, lastName, username, phoneNumber, initialData, isLoadingData]);

//   const validateForm = (): boolean => {
//     // Validation du prénom
//     if (!firstName.trim()) {
//       setError({
//         title: 'Prénom requis',
//         message: 'Veuillez saisir votre prénom.',
//         type: 'authentication',
//         canRetry: false
//       });
//       return false;
//     }

//     // Validation du nom
//     if (!lastName.trim()) {
//       setError({
//         title: 'Nom requis',
//         message: 'Veuillez saisir votre nom.',
//         type: 'authentication',
//         canRetry: false
//       });
//       return false;
//     }

//     // Validation du nom d'utilisateur
//     if (username.trim() && username.trim().length < 3) {
//       setError({
//         title: 'Nom d\'utilisateur invalide',
//         message: 'Le nom d\'utilisateur doit contenir au moins 3 caractères.',
//         type: 'authentication',
//         canRetry: false
//       });
//       return false;
//     }

//     // Validation du numéro de téléphone (optionnel)
//     if (phoneNumber.trim() && !/^\+?[\d\s\-\(\)]{10,}$/.test(phoneNumber.trim())) {
//       setError({
//         title: 'Numéro de téléphone invalide',
//         message: 'Veuillez saisir un numéro de téléphone valide.',
//         type: 'authentication',
//         canRetry: false
//       });
//       return false;
//     }

//     return true;
//   };

//   const handleSaveProfile = async () => {
//     if (isLoading) return;
    
//     // Validation
//     if (!validateForm()) return;
    
//     let clerkUpdateFailed = false;
//     let supabaseUpdateSucceeded = false;
    
//     try {
//       setIsLoading(true);
//       setError(null);
//       console.log('🚀 [EditProfile] Sauvegarde du profil...');

//       if (!clerkUser) {
//         throw new Error('Utilisateur non connecté');
//       }

//       // Mettre à jour les données Clerk (non bloquant)
//       const clerkUpdates: any = {};
      
//       if (firstName.trim() !== (clerkUser.firstName || '')) {
//         clerkUpdates.firstName = firstName.trim();
//       }
      
//       if (lastName.trim() !== (clerkUser.lastName || '')) {
//         clerkUpdates.lastName = lastName.trim();
//       }
      
//       if (username.trim() !== (clerkUser.username || '')) {
//         clerkUpdates.username = username.trim() || undefined;
//       }

//       // Tentative de mise à jour Clerk (ne pas faire échouer le processus)
//       if (Object.keys(clerkUpdates).length > 0) {
//         console.log('📝 [EditProfile] Tentative mise à jour Clerk:', clerkUpdates);
        
//         try {
//           // Mise à jour des champs un par un pour éviter les erreurs de paramètres
//           if (clerkUpdates.firstName) {
//             console.log('📝 [EditProfile] Mise à jour firstName:', clerkUpdates.firstName);
//             await clerkUser.update({ firstName: clerkUpdates.firstName });
//           }
//           if (clerkUpdates.lastName) {
//             console.log('📝 [EditProfile] Mise à jour lastName:', clerkUpdates.lastName);
//             await clerkUser.update({ lastName: clerkUpdates.lastName });
//           }
//           if (clerkUpdates.username !== undefined) {
//             console.log('📝 [EditProfile] Mise à jour username:', clerkUpdates.username);
//             await clerkUser.update({ username: clerkUpdates.username });
//           }
          
//           // Attendre la synchronisation
//           await clerkUser.reload();
//           console.log('✅ [EditProfile] Données Clerk mises à jour avec succès');
//         } catch (clerkError: any) {
//           console.warn('⚠️ [EditProfile] Erreur Clerk (non bloquante):', clerkError.message);
//           clerkUpdateFailed = true;
//           // Continuer le processus sans interrompre
//         }
//       }

//       // Tentative de mise à jour du numéro de téléphone
//       if (phoneNumber.trim() !== (clerkUser.primaryPhoneNumber?.phoneNumber || '')) {
//         if (phoneNumber.trim()) {
//           try {
//             console.log('📞 [EditProfile] Mise à jour numéro de téléphone...');
//             await clerkUser.createPhoneNumber({ phoneNumber: phoneNumber.trim() });
//           } catch (phoneError: any) {
//             console.warn('⚠️ [EditProfile] Erreur numéro téléphone (non bloquante):', phoneError.message);
//           }
//         }
//       }

//       // Synchroniser avec la base de données Supabase (PRIORITAIRE)
//       console.log('☁️ [EditProfile] Synchronisation avec Supabase...');
//       try {
//         const updatedUser = await CloudUserService.createOrUpdateUser({
//           id: clerkUser.id,
//           email: clerkUser.primaryEmailAddress?.emailAddress || '',
//           first_name: firstName.trim(),
//           last_name: lastName.trim(),
//           username: username.trim() || undefined,
//           image_url: clerkUser.imageUrl,
//           phone_number: phoneNumber.trim() || undefined,
//         });
        
//         supabaseUpdateSucceeded = true;
//         console.log('✅ [EditProfile] Synchronisation Supabase réussie');
//       } catch (supabaseError: any) {
//         console.error('❌ [EditProfile] Erreur critique Supabase:', supabaseError);
//         throw new Error('Impossible de sauvegarder dans la base de données');
//       }

//       // Mettre à jour le store local immédiatement avec les nouvelles données
//       const newUserData = {
//         id: clerkUser.id,
//         email: clerkUser.primaryEmailAddress?.emailAddress || '',
//         firstName: firstName.trim(),
//         lastName: lastName.trim(),
//         username: username.trim() || undefined,
//         imageUrl: clerkUser.imageUrl,
//         stats: appUser?.stats || {
//           totalReports: 0,
//           totalConfirmations: 0,
//           recentReports: 0,
//           rank: 0,
//           level: 1,
//           badges: [],
//         },
//       };
      
//       console.log('🔄 [EditProfile] Mise à jour immédiate du store:', newUserData);
//       actions.setUser(newUserData);

//       // Mettre à jour les données de référence pour éviter la détection de changements
//       const newInitialData = {
//         first_name: firstName.trim(),
//         last_name: lastName.trim(),
//         username: username.trim(),
//         phoneNumber: phoneNumber.trim()
//       };
//       setInitialData(newInitialData);
//       setHasChanges(false);

//       // Enregistrer l'activité
//       await CloudUserService.recordUserActivity(clerkUser.id, 'profile_updated');

//       console.log('✅ [EditProfile] Profil mis à jour avec succès');
      
//       // Message de succès avec information sur le statut
//       const successMessage = clerkUpdateFailed 
//         ? "Vos informations ont été sauvegardées avec succès. Certaines données d'authentification seront synchronisées au prochain démarrage."
//         : "Vos informations ont été sauvegardées avec succès.";
      
//       Alert.alert(
//         "Profil mis à jour",
//         successMessage,
//         [
//           {
//             text: "OK",
//             onPress: () => {
//               // Forcer une mise à jour des données Clerk avant le retour
//               clerkUser.reload().then(() => {
//                 console.log('🔄 [EditProfile] Rechargement Clerk avant retour');
//                 router.back();
//               }).catch((error) => {
//                 console.warn('⚠️ [EditProfile] Erreur rechargement avant retour:', error);
//                 router.back(); // Retourner quand même
//               });
//             }
//           }
//         ]
//       );
      
//     } catch (err: any) {
//       console.error('❌ [EditProfile] Erreur critique:', err);
      
//       // Afficher une erreur seulement si Supabase a échoué
//       if (!supabaseUpdateSucceeded) {
//         let errorMessage = 'Une erreur est survenue lors de la sauvegarde.';
//         let errorType: 'network' | 'database' | 'authentication' | 'unknown' = 'unknown';
        
//         if (err.message) {
//           errorMessage = err.message;
//           if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
//             errorType = 'network';
//           } else if (errorMessage.includes('base de données') || errorMessage.includes('Supabase')) {
//             errorType = 'database';
//           } else {
//             errorType = 'database';
//           }
//         }

//         setError({
//           title: 'Erreur de sauvegarde',
//           message: errorMessage,
//           details: err,
//           type: errorType,
//           canRetry: true
//         });
//       } else {
//         // Si Supabase a réussi mais qu'il y a eu une autre erreur, traiter comme un succès partiel
//         console.log('✅ [EditProfile] Traitement comme succès partiel (Supabase OK)');
//         Alert.alert(
//           "Profil mis à jour",
//           "Vos informations ont été sauvegardées avec succès. Certaines données d'authentification seront synchronisées au prochain démarrage.",
//           [
//             {
//               text: "OK",
//               onPress: () => {
//                 // Forcer une mise à jour des données Clerk avant le retour
//                 if (clerkUser) {
//                   clerkUser.reload().then(() => {
//                     console.log('🔄 [EditProfile] Rechargement Clerk avant retour (succès partiel)');
//                     router.back();
//                   }).catch((error) => {
//                     console.warn('⚠️ [EditProfile] Erreur rechargement avant retour (succès partiel):', error);
//                     router.back(); // Retourner quand même
//                   });
//                 } else {
//                   router.back();
//                 }
//               }
//             }
//           ]
//         );
//       }
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleCancel = () => {
//     if (hasChanges) {
//       Alert.alert(
//         "Modifications non sauvegardées",
//         "Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir annuler ?",
//         [
//           { text: "Continuer l'édition", style: "cancel" },
//           { 
//             text: "Annuler", 
//             style: "destructive",
//             onPress: () => router.back()
//           }
//         ]
//       );
//     } else {
//       router.back();
//     }
//   };

//   if (!isLoaded || isLoadingData) {
//     return (
//       <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
//         <ActivityIndicator size="large" color="#3B82F6" />
//         <Text className="text-gray-600 mt-4">
//           {!isLoaded ? 'Chargement...' : 'Récupération des données...'}
//         </Text>
//       </SafeAreaView>
//     );
//   }

//   if (!clerkUser) {
//     return (
//       <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
//         <Text className="text-gray-800 text-xl font-bold mb-4">Accès non autorisé</Text>
//         <Pressable
//           onPress={() => router.back()}
//           className="bg-blue-600 px-6 py-3 rounded-lg"
//         >
//           <Text className="text-white font-semibold">Retour</Text>
//         </Pressable>
//       </SafeAreaView>
//     );
//   }

//   return (
//     <>
//       <Stack.Screen options={{ headerShown: false }} />
//       <SafeAreaView className="flex-1 bg-gray-50">
//       <KeyboardAvoidingView 
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//         className="flex-1"
//       >
//         {/* Header */}
//         <View className="bg-white border-b border-gray-200 px-6 py-4 pt-12">
//           <View className="flex-row items-center justify-between">
//             <Pressable onPress={handleCancel} className="flex-row items-center">
//               <Ionicons name="arrow-back" size={24} color="#374151" />
//               <Text className="text-gray-700 text-lg font-medium ml-2">Annuler</Text>
//             </Pressable>
//             <View className="flex-1" />
//             <Pressable
//               onPress={handleSaveProfile}
//               disabled={!hasChanges || isLoading}
//               className={`px-4 py-2 rounded-lg ${
//                 hasChanges && !isLoading 
//                   ? 'bg-blue-600' 
//                   : 'bg-gray-300'
//               }`}
//             >
//               {isLoading ? (
//                 <ActivityIndicator size="small" color="white" />
//               ) : (
//                 <Text 
//                   className={`font-semibold ${
//                     hasChanges ? 'text-white' : 'text-gray-500'
//                   }`}
//                 >
//                   Sauvegarder
//                 </Text>
//               )}
//             </Pressable>
//           </View>
//         </View>

//         <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
//           {/* Photo de profil */}
//           <View className="bg-white px-6 py-6 border-b border-gray-200">
//             <Text className="text-gray-800 text-lg font-semibold mb-4">Photo de profil</Text>
//             <View className="items-center">
//               <View className="relative mb-4">
//                 <Image
//                   source={{ uri: clerkUser.imageUrl || 'https://via.placeholder.com/120/CCCCCC/FFFFFF?text=User' }}
//                   className="w-30 h-30 rounded-full"
//                   style={{ resizeMode: 'cover' }}
//                 />
//                 <Pressable 
//                   className="absolute -bottom-1 -right-1 w-10 h-10 bg-blue-600 rounded-full items-center justify-center border-3 border-white shadow-lg"
//                   onPress={() => {
//                     Alert.alert("À venir", "La modification de photo de profil sera disponible prochainement.");
//                   }}
//                 >
//                   <Ionicons name="camera" size={20} color="white" />
//                 </Pressable>
//               </View>
//               <Text className="text-gray-600 text-sm text-center">
//                 Touchez l'icône caméra pour changer votre photo
//               </Text>
//             </View>
//           </View>

//           {/* Informations personnelles */}
//           <View className="bg-white px-6 py-6 border-b border-gray-200">
//             <View className="flex-row items-center justify-between mb-4">
//               <Text className="text-gray-800 text-lg font-semibold">Informations personnelles</Text>
              
//               {/* Indicateur de source des données */}
//               <View className={`px-3 py-1 rounded-full ${
//                 dataSource === 'supabase' ? 'bg-green-100' : 
//                 dataSource === 'clerk' ? 'bg-blue-100' : 'bg-gray-100'
//               }`}>
//                 <Text className={`text-xs font-medium ${
//                   dataSource === 'supabase' ? 'text-green-700' : 
//                   dataSource === 'clerk' ? 'text-blue-700' : 'text-gray-700'
//                 }`}>
//                   {dataSource === 'supabase' ? '☁️ Base de données' : 
//                    dataSource === 'clerk' ? '🔐 Authentification' : '❓ Inconnu'}
//                 </Text>
//               </View>
//             </View>
            
//             <View className="space-y-4">
//               {/* Prénom */}
//               <View>
//                 <Text className="text-gray-700 text-sm font-medium mb-2">Prénom *</Text>
//                 <TextInput
//                   value={firstName}
//                   onChangeText={setFirstName}
//                   placeholder="Votre prénom"
//                   className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-800"
//                   editable={!isLoading}
//                 />
//               </View>

//               {/* Nom */}
//               <View className="mt-4">
//                 <Text className="text-gray-700 text-sm font-medium mb-2">Nom *</Text>
//                 <TextInput
//                   value={lastName}
//                   onChangeText={setLastName}
//                   placeholder="Votre nom"
//                   className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-800"
//                   editable={!isLoading}
//                 />
//               </View>

//               {/* Nom d'utilisateur */}
//               <View className="mt-4">
//                 <Text className="text-gray-700 text-sm font-medium mb-2">Nom d'utilisateur</Text>
//                 <TextInput
//                   value={username}
//                   onChangeText={setUsername}
//                   placeholder="@utilisateur"
//                   autoCapitalize="none"
//                   className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-800"
//                   editable={!isLoading}
//                 />
//                 <Text className="text-gray-500 text-xs mt-1">
//                   Votre nom d'utilisateur unique sur Speero
//                 </Text>
//               </View>

//               {/* Email (lecture seule) */}
//               <View className="mt-4">
//                 <Text className="text-gray-700 text-sm font-medium mb-2">Email</Text>
//                 <View className="bg-gray-100 border border-gray-200 rounded-lg px-4 py-3">
//                   <Text className="text-gray-600">
//                     {clerkUser.primaryEmailAddress?.emailAddress}
//                   </Text>
//                 </View>
//                 <Text className="text-gray-500 text-xs mt-1">
//                   L'email ne peut pas être modifié ici
//                 </Text>
//               </View>

//               {/* Numéro de téléphone */}
//               <View className="mt-4">
//                 <Text className="text-gray-700 text-sm font-medium mb-2">Numéro de téléphone</Text>
//                 <TextInput
//                   value={phoneNumber}
//                   onChangeText={setPhoneNumber}
//                   placeholder="+33 6 12 34 56 78"
//                   keyboardType="phone-pad"
//                   className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-800"
//                   editable={!isLoading}
//                 />
//                 <Text className="text-gray-500 text-xs mt-1">
//                   Optionnel - Pour les notifications importantes
//                 </Text>
//               </View>
//             </View>
//           </View>

//           {/* Indicateur de modifications */}
//           {hasChanges && (
//             <View className="bg-blue-50 mx-6 mt-4 p-4 rounded-lg border border-blue-200">
//               <View className="flex-row items-center">
//                 <Ionicons name="information-circle" size={20} color="#3B82F6" />
//                 <Text className="text-blue-800 font-medium ml-2">
//                   Vous avez des modifications non sauvegardées
//                 </Text>
//               </View>
//             </View>
//           )}

//           {/* Note */}
//           <View className="px-6 py-4">
//             <Text className="text-gray-500 text-sm text-center">
//               * Champs obligatoires
//             </Text>
//           </View>

//           <View className="h-8" />
//         </ScrollView>

//         {/* Error Display */}
//         <ErrorDisplay
//           visible={!!error}
//           error={error}
//           onClose={() => setError(null)}
//           onRetry={() => {
//             setError(null);
//             setTimeout(() => handleSaveProfile(), 100);
//           }}
//         />
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//     </>
//   );
// }
