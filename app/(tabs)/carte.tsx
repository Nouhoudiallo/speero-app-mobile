import { useUser } from '@clerk/clerk-expo'
import * as Location from 'expo-location'
import { ChevronDown, ChevronUp, MapPin, Repeat2, Users } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, Animated, Dimensions, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { useReports } from '../../src/hooks/useReportsNew'
import { ReportConfirmationService } from '../../src/services/reportConfirmationService'
import { formatRelativeTime } from '../../src/utils/dateUtils'
import { getWebViewProps } from '../../src/utils/platformUtils'

interface TrafficReport {
  id: string
  location: string
  severity: 'faible' | 'modéré' | 'élevé'
  description: string
  time: string
  reportedBy: string
  votes: number
  coordinates: {
    latitude: number
    longitude: number
  }
}

export default function Carte() {
  const { user } = useUser()
  const [selectedReport, setSelectedReport] = useState<TrafficReport | null>(null)
  const [location, setLocation] = useState<Location.LocationObject | null>(null)
  const [isBottomSheetExpanded, setIsBottomSheetExpanded] = useState(false)
  const [bottomSheetHeight] = useState(new Animated.Value(120)) // Hauteur initiale
  const screenHeight = Dimensions.get('window').height
  
  // Options mémorisées pour éviter la recréation à chaque rendu
  const reportsOptions = useMemo(() => ({ 
    status: 'pending' as const,
    limit: 50 
  }), []);
  
  // Charger les vrais signalements depuis la base de données
  const { reports: dbReports, loading: isLoading, refresh: refetch } = useReports(reportsOptions);

  // Fonction pour convertir les signalements de la DB en format TrafficReport
  const convertToTrafficReports = (dbReports: any[]): TrafficReport[] => {
    console.log('Converting DB reports:', dbReports.length, 'reports found');
    
    return dbReports
      .filter(report => report.latitude && report.longitude) // Maintenant on filtre car on a de vraies coordonnées
      .map((report, index) => {
        // Utiliser les données cloud directement (confirmation_count vient du cloud)
        const confirmationCount = report.confirmation_count || 0;
        
        // Mettre à jour le cache du service de confirmation
        if (user?.id) {
          ReportConfirmationService.updateCache(
            report.id.toString(), 
            user.id, 
            report.is_confirmed_by_user || false, 
            confirmationCount
          );
        }
        
        const trafficReport = {
          id: report.id.toString(),
          location: report.description || report.title || 'Signalement de traffic', // Utiliser la description comme titre principal
          severity: mapSeverityToFrench(report.severity),
          description: report.description,
          time: formatRelativeTime(report.createdAt || report.created_at || ''),
          reportedBy: report.user ? `${report.user.firstName || 'Utilisateur'} ${(report.user.lastName || '').charAt(0)}.` : 'Utilisateur',
          votes: confirmationCount, // Utiliser le vrai nombre de confirmations du cloud
          coordinates: {
            latitude: report.latitude,
            longitude: report.longitude
          }
        };
        
        console.log(`Report ${report.id}: ${report.title} at [${report.latitude}, ${report.longitude}] - Confirmations: ${confirmationCount}`);
        
        return trafficReport;
      });
  };

  const mapSeverityToFrench = (severity: string): 'faible' | 'modéré' | 'élevé' => {
    switch (severity) {
      case 'low': return 'faible';
      case 'medium': return 'modéré';
      case 'high': case 'critical': return 'élevé';
      default: return 'modéré';
    }
  };

  // Convertir les signalements de la base de données
  const realTrafficReports = convertToTrafficReports(dbReports);
  console.log('Real traffic reports:', realTrafficReports.length);

  // Pendant le chargement, ne pas afficher de signalements simulés
  const trafficReports = isLoading ? [] : realTrafficReports;

  // Demander la permission de géolocalisation et centrer la carte
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        Alert.alert(
          'Permission requise',
          'Nous avons besoin de votre localisation pour centrer la carte sur votre position actuelle.',
          [
            {
              text: 'Paramètres',
              onPress: () => Location.requestForegroundPermissionsAsync()
            },
            {
              text: 'Continuer sans',
              style: 'cancel'
            }
          ]
        )
        return
      }

      try {
        // Obtenir la position avec une précision élevée
        let currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High
        })
        setLocation(currentLocation)
        console.log('Position utilisateur obtenue:', currentLocation.coords.latitude, currentLocation.coords.longitude)
      } catch (error) {
        console.error('Erreur géolocalisation:', error)
        Alert.alert(
          'Localisation indisponible',
          'Impossible d\'obtenir votre position. La carte sera centrée sur Conakry.',
          [{ text: 'OK' }]
        )
      }
    })()
  }, [])

  // Pas besoin d'appeler refetch manuellement car le hook useReports se charge déjà du chargement initial

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "élevé": return { bg: "bg-red-500", border: "border-red-500", text: "text-red-600", color: "#DC2626" }
      case "modéré": return { bg: "bg-yellow-500", border: "border-yellow-500", text: "text-yellow-600", color: "#D97706" }
      case "faible": return { bg: "bg-green-500", border: "border-green-500", text: "text-green-600", color: "#16A34A" }
      default: return { bg: "bg-gray-500", border: "border-gray-500", text: "text-gray-600", color: "#6B7280" }
    }
  }

  const confirmReport = async (reportId: string) => {
    if (!user?.id) {
      Alert.alert(
        "Connexion requise",
        "Vous devez être connecté pour confirmer un signalement.",
        [{ text: "OK" }]
      );
      return;
    }

    // Vérifier si l'utilisateur a déjà confirmé ce signalement
    const hasConfirmed = ReportConfirmationService.hasUserConfirmed(reportId, user.id);
    
    if (hasConfirmed) {
      Alert.alert(
        "Déjà confirmé",
        "Vous avez déjà confirmé ce signalement.",
        [{ text: "OK" }]
      );
      return;
    }

    Alert.alert(
      "Confirmer le signalement",
      "Confirmez-vous ce problème de circulation ?",
      [
        {
          text: "Non",
          style: "cancel"
        },
        {
          text: "Oui, confirmer",
          onPress: async () => {
            try {
              const success = await ReportConfirmationService.confirmReport(reportId, user.id);
              
              if (success) {
                Alert.alert(
                  "Merci !",
                  "Votre confirmation a été enregistrée et aide la communauté.",
                  [{ text: "OK" }]
                );
                
                // Fermer le popup et actualiser les données
                setSelectedReport(null);
                refetch();
              } else {
                Alert.alert(
                  "Erreur",
                  "Impossible d'enregistrer votre confirmation. Réessayez plus tard.",
                  [{ text: "OK" }]
                );
              }
            } catch (error) {
              console.error('Erreur lors de la confirmation:', error);
              Alert.alert(
                "Erreur",
                "Une erreur s'est produite. Vérifiez votre connexion et réessayez.",
                [{ text: "OK" }]
              );
            }
          }
        }
      ]
    );
  };

  const toggleBottomSheet = () => {
    const toValue = isBottomSheetExpanded ? 120 : screenHeight * 0.6
    
    Animated.timing(bottomSheetHeight, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start()
    
    setIsBottomSheetExpanded(!isBottomSheetExpanded)
  }

  // HTML pour la carte Leaflet avec vue satellite et rotation
  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <!-- Plugin de rotation pour Leaflet -->
      <script src="https://cdn.jsdelivr.net/npm/leaflet-rotatedmarker@0.2.0/leaflet.rotatedMarker.min.js"></script>
      <style>
        body { margin: 0; padding: 0; overflow: hidden; }
        #map-container { 
          height: 100vh; 
          width: 100vw; 
          overflow: hidden;
          position: relative;
        }
        #map { 
          height: 150vh; 
          width: 150vw; 
          position: absolute;
          top: -25vh;
          left: -25vw;
          transform-origin: center center;
        }
        .leaflet-control-layers {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .rotation-control {
          position: absolute;
          top: 70px;
          right: 10px;
          z-index: 1000;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 12px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.15);
          padding: 8px;
          backdrop-filter: blur(10px);
        }
        .rotation-button {
          display: block;
          width: 36px;
          height: 36px;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          margin: 3px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: bold;
          transition: all 0.2s;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .rotation-button:hover {
          background: #f8fafc;
          transform: scale(1.05);
          box-shadow: 0 4px 8px rgba(0,0,0,0.15);
        }
        .compass {
          position: absolute;
          top: 220px;
          right: 10px;
          z-index: 1000;
          width: 55px;
          height: 55px;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 50%;
          box-shadow: 0 4px 15px rgba(0,0,0,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          cursor: pointer;
          transition: all 0.3s ease;
          backdrop-filter: blur(10px);
          border: 2px solid #e5e7eb;
        }
        .compass:hover {
          transform: scale(1.1);
          box-shadow: 0 6px 20px rgba(0,0,0,0.2);
        }
        .location-control button {
          width: 34px !important;
          height: 34px !important;
          background: rgba(255, 255, 255, 0.95) !important;
          border: 2px solid #e5e7eb !important;
          border-radius: 6px !important;
          cursor: pointer !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-size: 16px !important;
          margin-bottom: 5px !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
          backdrop-filter: blur(10px) !important;
          transition: all 0.2s !important;
        }
        .location-control button:hover {
          background: white !important;
          transform: scale(1.05) !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2) !important;
        }
      </style>
    </head>
    <body>
      <div id="map-container">
        <div id="map"></div>
      </div>
      
      <!-- Contrôles de rotation -->
      <div class="rotation-control">
        <button class="rotation-button" onclick="rotateMap(-15)" title="Rotation gauche">
          <span style="font-size: 18px;">↶</span>
        </button>
        <button class="rotation-button" onclick="rotateMap(15)" title="Rotation droite">
          <span style="font-size: 18px;">↷</span>
        </button>
        <button class="rotation-button" onclick="resetRotation()" title="Reset orientation">
          <span style="font-size: 16px;">🧭</span>
        </button>
      </div>
      
      <!-- Boussole -->
      <div class="compass" id="compass" onclick="resetRotation()" title="Cliquez pour remettre au nord">
        <span style="font-size: 26px;">🧭</span>
      </div>
      
      <script>
        // Variable globale pour la rotation
        let currentRotation = 0;
        let map, mapContainer;
        
        // Initialiser la carte centrée sur la position utilisateur ou Conakry par défaut
        ${location ? `
        map = L.map('map', {
          center: [${location.coords.latitude}, ${location.coords.longitude}],
          zoom: 16,
          zoomControl: false
        });
        ` : `
        map = L.map('map', {
          center: [9.5085, -13.7122],
          zoom: 13,
          zoomControl: false
        });
        `}
        
        mapContainer = map.getContainer();
        
        // Couche de base - Vue satellite (Esri World Imagery)
        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, GIS User Community',
          maxZoom: 19
        });
        
        // Couche de base - Vue standard
        const standardLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        });
        
        // Ajouter la vue satellite par défaut
        satelliteLayer.addTo(map);
        
        // Contrôle de couches pour changer entre satellite et standard
        const baseLayers = {
          "🛰️ Vue Satellite": satelliteLayer,
          "🗺️ Vue Standard": standardLayer
        };
        
        L.control.layers(baseLayers).addTo(map);
        
        // Repositionner les contrôles de zoom
        L.control.zoom({
          position: 'bottomleft'
        }).addTo(map);
        
        // Ajouter un bouton de géolocalisation
        const locationButton = L.control({ position: 'bottomleft' });
        locationButton.onAdd = function(map) {
          const div = L.DomUtil.create('div', 'location-control');
          div.innerHTML = '<button onclick="centerOnUser()" title="Centrer sur ma position" style="width: 34px; height: 34px; background: white; border: 2px solid #ccc; border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px; margin-bottom: 5px; box-shadow: 0 1px 5px rgba(0,0,0,0.1);">📍</button>';
          return div;
        };
        locationButton.addTo(map);
        
        // Fonction pour centrer sur l'utilisateur
        function centerOnUser() {
          ${location ? `
          map.setView([${location.coords.latitude}, ${location.coords.longitude}], 16);
          ` : `
          alert('Position non disponible');
          `}
        }
        
        // Fonctions de rotation
        function rotateMap(degrees) {
          currentRotation += degrees;
          if (currentRotation >= 360) currentRotation -= 360;
          if (currentRotation < 0) currentRotation += 360;
          
          mapContainer.style.transform = 'rotate(' + currentRotation + 'deg)';
          
          // Mettre à jour la boussole
          updateCompass();
        }
        
        function resetRotation() {
          currentRotation = 0;
          mapContainer.style.transform = 'rotate(0deg)';
          updateCompass();
        }
        
        function updateCompass() {
          const compass = document.getElementById('compass');
          compass.style.transform = 'rotate(' + (-currentRotation) + 'deg)';
        }
        
        // Support des gestes tactiles pour la rotation
        let startRotation = 0;
        let startAngle = 0;
        let rotating = false;
        
        // Fonction pour calculer l'angle entre deux points
        function getAngle(touches) {
          const dx = touches[1].clientX - touches[0].clientX;
          const dy = touches[1].clientY - touches[0].clientY;
          return Math.atan2(dy, dx) * 180 / Math.PI;
        }
        
        // Événements tactiles pour la rotation
        mapContainer.addEventListener('touchstart', function(e) {
          if (e.touches.length === 2) {
            rotating = true;
            startRotation = currentRotation;
            startAngle = getAngle(e.touches);
            e.preventDefault();
          }
        });
        
        mapContainer.addEventListener('touchmove', function(e) {
          if (rotating && e.touches.length === 2) {
            const currentAngle = getAngle(e.touches);
            const angleDiff = currentAngle - startAngle;
            currentRotation = startRotation + angleDiff;
            
            if (currentRotation >= 360) currentRotation -= 360;
            if (currentRotation < 0) currentRotation += 360;
            
            mapContainer.style.transform = 'rotate(' + currentRotation + 'deg)';
            updateCompass();
            e.preventDefault();
          }
        });
        
        mapContainer.addEventListener('touchend', function(e) {
          if (e.touches.length < 2) {
            rotating = false;
          }
        });
        
        // Données des signalements
        const reports = ${JSON.stringify(trafficReports)};
        
        // Fonction pour obtenir la couleur selon la sévérité
        function getSeverityColor(severity) {
          switch(severity) {
            case 'élevé': return '#DC2626';
            case 'modéré': return '#D97706';
            case 'faible': return '#16A34A';
            default: return '#6B7280';
          }
        }
        
        // Ajouter les marqueurs
        reports.forEach(report => {
          const marker = L.circleMarker([report.coordinates.latitude, report.coordinates.longitude], {
            color: 'white',
            fillColor: getSeverityColor(report.severity),
            fillOpacity: 0.9,
            radius: 10,
            weight: 3
          }).addTo(map);
          
          marker.bindPopup(\`
            <div style="font-family: system-ui; max-width: 250px;">
              <h3 style="margin: 0 0 8px 0; color: #1f2937; font-size: 16px; font-weight: bold;">\${report.location}</h3>
              <p style="margin: 0 0 4px 0; color: #6b7280; font-size: 12px;">\${report.time}</p>
              <p style="margin: 0 0 8px 0; color: #374151; font-size: 14px; line-height: 1.4;">\${report.description}</p>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <p style="margin: 0; color: #9ca3af; font-size: 11px;">Par \${report.reportedBy}</p>
                <span style="background: #3B82F6; color: white; padding: 2px 6px; border-radius: 12px; font-size: 10px;">
                  \${report.votes} confirmations
                </span>
              </div>
            </div>
          \`);
          
          // Animation au clic
          marker.on('click', function(e) {
            marker.setRadius(15);
            setTimeout(() => marker.setRadius(10), 200);
          });
        });
        
        // Ajouter position utilisateur si disponible
        ${location ? `
        const userIcon = L.divIcon({
          html: '<div style="background: #3B82F6; border: 3px solid white; width: 16px; height: 16px; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        });
        
        L.marker([${location.coords.latitude}, ${location.coords.longitude}], {icon: userIcon})
          .addTo(map)
          .bindPopup('<div style="font-family: system-ui; text-align: center;"><strong style="color: #3B82F6;">📍 Votre position</strong></div>')
          .openPopup();
        ` : ''}
        
        // Initialiser la boussole
        updateCompass();
        
        // Message d'instruction pour les gestes et géolocalisation
        setTimeout(() => {
          ${location ? `
          const instructionPopup = L.popup()
            .setLatLng([${location.coords.latitude}, ${location.coords.longitude}])
            .setContent('<div style="font-family: system-ui; text-align: center; padding: 5px;"><strong>� Vous êtes ici</strong><br>La carte a été centrée sur votre position<br><br><strong>�💡 Astuce</strong><br>Utilisez deux doigts pour faire pivoter la carte</div>')
            .openOn(map);
            
          setTimeout(() => map.closePopup(instructionPopup), 4000);
          ` : `
          const instructionPopup = L.popup()
            .setLatLng([9.5085, -13.7122])
            .setContent('<div style="font-family: system-ui; text-align: center; padding: 5px;"><strong>🗺️ Conakry</strong><br>Activez la géolocalisation pour centrer sur votre position<br><br><strong>💡 Astuce</strong><br>Utilisez deux doigts pour faire pivoter la carte</div>')
            .openOn(map);
            
          setTimeout(() => map.closePopup(instructionPopup), 4000);
          `}
        }, 1000);
      </script>
    </body>
    </html>
  `

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-blue-600 px-6 pt-12 pb-6 shadow-lg">
        <View className="flex-row justify-between items-center">
          <View>
            <Text className="text-white text-2xl font-bold">Carte Trafic</Text>
            <Text className="text-blue-200 text-sm">Conakry en temps réel</Text>
          </View>
          <View className="flex-row space-x-3">
            <TouchableOpacity
              className="bg-white bg-opacity-20 p-3 rounded-full border border-white border-opacity-30"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 6
              }}
              onPress={refetch}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Repeat2 color="blue" size={24} strokeWidth={2.5} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Carte WebView avec OpenStreetMap */}
      <View className="flex-1">
        <WebView
          source={{ html: mapHTML }}
          style={{ flex: 1 }}
          {...getWebViewProps()}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('WebView error: ', nativeEvent);
          }}
        />

        {/* Overlay de chargement */}
        {isLoading && (
          <View className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center">
            <View className="bg-white rounded-2xl p-6 shadow-lg items-center">
              <ActivityIndicator size="large" color="#3B82F6" />
              <Text className="text-gray-700 font-medium mt-3">
                Chargement des signalements...
              </Text>
              <Text className="text-gray-500 text-sm mt-1">
                Récupération depuis le cloud
              </Text>
            </View>
          </View>
        )}

        {/* Popup détails du signalement sélectionné */}
        {selectedReport && (
          <View className="absolute bottom-32 left-4 right-4 bg-white rounded-2xl p-5 shadow-2xl border border-gray-100">
            <View className="flex-row justify-between items-start mb-3">
              <View className="flex-1">
                <View className="flex-row items-center mb-3">
                  <MapPin color="#3B82F6" size={20} />
                  <Text className="text-gray-800 font-bold text-lg ml-2 flex-1">
                    {selectedReport.location}
                  </Text>
                  <TouchableOpacity
                    className="ml-2 p-2"
                    onPress={() => setSelectedReport(null)}
                  >
                    <Text className="text-gray-400 text-lg">✕</Text>
                  </TouchableOpacity>
                </View>
                
                <View className="flex-row items-center mb-3">
                  <View className={`${getSeverityColor(selectedReport.severity).bg} px-4 py-2 rounded-full`}>
                    <Text className="text-white text-sm font-bold">
                      {selectedReport.severity.toUpperCase()}
                    </Text>
                  </View>
                  <Text className="text-gray-500 text-sm ml-3">
                    {selectedReport.time}
                  </Text>
                </View>
                
                <Text className="text-gray-700 text-sm mb-4 leading-5">
                  {selectedReport.description}
                </Text>
                
                <View className="flex-row items-center justify-between mb-4">
                  <Text className="text-gray-500 text-xs">
                    Signalé par {selectedReport.reportedBy}
                  </Text>
                  <View className="flex-row items-center bg-blue-50 px-3 py-1 rounded-full">
                    <Users color="#3B82F6" size={14} />
                    <Text className="text-blue-600 text-xs font-semibold ml-1">
                      {selectedReport.votes} confirmations
                    </Text>
                  </View>
                </View>
                
                <View className="flex-row space-x-3">
                  <TouchableOpacity
                    className={`flex-1 py-3 px-4 rounded-xl flex-row items-center justify-center ${
                      user?.id && ReportConfirmationService.hasUserConfirmed(selectedReport.id, user.id)
                        ? 'bg-gray-100'
                        : 'bg-green-500'
                    }`}
                    onPress={() => confirmReport(selectedReport.id)}
                    disabled={user?.id ? ReportConfirmationService.hasUserConfirmed(selectedReport.id, user.id) : false}
                  >
                    <Users 
                      color={
                        user?.id && ReportConfirmationService.hasUserConfirmed(selectedReport.id, user.id)
                          ? '#9CA3AF'
                          : 'white'
                      } 
                      size={16} 
                    />
                    <Text className={`font-semibold ml-2 ${
                      user?.id && ReportConfirmationService.hasUserConfirmed(selectedReport.id, user.id)
                        ? 'text-gray-500'
                        : 'text-white'
                    }`}>
                      {user?.id && ReportConfirmationService.hasUserConfirmed(selectedReport.id, user.id)
                        ? 'Déjà confirmé'
                        : 'Confirmer'
                      }
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    className="flex-1 bg-gray-100 py-3 px-4 rounded-xl flex-row items-center justify-center"
                    onPress={() => setSelectedReport(null)}
                  >
                    <Text className="text-gray-600 font-semibold">Fermer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}
        
        {/* Liste des signalements récents (sliding up) - Animated */}
        <Animated.View 
          style={{ height: bottomSheetHeight }}
          className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl"
        >
          {/* Handle pour le drag */}
          <TouchableOpacity 
            onPress={toggleBottomSheet}
            className="w-full items-center pt-3 pb-2"
          >
            <View className="h-1 w-12 bg-gray-300 rounded-full mb-2" />
            <View className="flex-row items-center">
              {isBottomSheetExpanded ? (
                <ChevronDown color="#6B7280" size={20} />
              ) : (
                <ChevronUp color="#6B7280" size={20} />
              )}
              <Text className="text-gray-600 text-sm ml-1">
                {isBottomSheetExpanded ? 'Réduire' : 'Voir tous'}
              </Text>
            </View>
          </TouchableOpacity>
          
          <View className="px-6 pb-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-gray-800 text-lg font-bold">Signalements récents</Text>
              <View className="bg-red-100 px-3 py-1 rounded-full">
                <Text className="text-red-700 text-xs font-semibold">
                  {trafficReports.length} actifs
                </Text>
              </View>
            </View>
          </View>
          
          <ScrollView 
            className="flex-1 px-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {isLoading ? (
              // Affichage pendant le chargement
              <View className="flex-1 items-center justify-center py-10">
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text className="text-gray-600 mt-3 text-center">
                  Chargement des signalements...
                </Text>
                <Text className="text-gray-400 text-sm mt-1 text-center">
                  Récupération depuis le cloud
                </Text>
              </View>
            ) : trafficReports.length === 0 ? (
              // Affichage quand aucun signalement
              <View className="flex-1 items-center justify-center py-10">
                <Text className="text-gray-600 text-lg font-medium mb-2">
                  Aucun signalement
                </Text>
                <Text className="text-gray-400 text-sm text-center">
                  Aucun signalement actif dans cette zone pour le moment
                </Text>
              </View>
            ) : (
              // Affichage de la liste des signalements
              trafficReports.map((report, index) => {
                const colors = getSeverityColor(report.severity)
                return (
                  <TouchableOpacity
                    key={report.id}
                    className="mb-3 bg-gray-50 rounded-xl p-4 border border-gray-100 shadow-sm"
                    onPress={() => {
                      setSelectedReport(report)
                      setIsBottomSheetExpanded(false)
                      Animated.timing(bottomSheetHeight, {
                        toValue: 120,
                        duration: 300,
                        useNativeDriver: false,
                      }).start()
                    }}
                  >
                    <View className="flex-row items-center justify-between mb-3">
                      <View className="flex-row items-center flex-1">
                        <View 
                          className="w-4 h-4 rounded-full mr-3"
                          style={{ backgroundColor: colors.color }}
                        />
                        <Text className="font-bold text-gray-800 flex-1 text-base">
                          {report.location}
                        </Text>
                        <Text className="text-gray-500 text-xs">
                          {report.time}
                        </Text>
                      </View>
                    </View>
                    
                    <Text className="text-gray-600 text-sm mb-3 leading-5">
                      {report.description}
                    </Text>
                    
                    <View className="flex-row items-center justify-between">
                      <Text className="text-gray-500 text-xs">
                        Signalé par {report.reportedBy}
                      </Text>
                      <View className="flex-row items-center bg-blue-50 px-2 py-1 rounded-full">
                        <Users size={12} color="#3B82F6" />
                        <Text className="text-blue-600 text-xs font-semibold ml-1">
                          {report.votes} confirmations
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )
              })
            )}
            
            {/* Message de fin */}
            <View className="items-center mt-4 mb-2">
              <Text className="text-gray-400 text-xs">
                Données mises à jour en temps réel
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </View>
  )
}
