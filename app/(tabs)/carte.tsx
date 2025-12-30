import { api } from '@/convex/_generated/api'
import { useUser } from '@clerk/clerk-expo'
import { useMutation, useQuery } from 'convex/react'
import * as Location from 'expo-location'
import { ChevronDown, ChevronUp, MapPin, Users } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Animated, Dimensions, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { getCategoryDisplayName } from '../../src/utils/categoryUtils'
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
  isConfirmedByUser?: boolean // Ajouter cette propriété
  title : string
}

export default function Carte() {
  const { user } = useUser()
  const [selectedReport, setSelectedReport] = useState<TrafficReport | null>(null)
  const [location, setLocation] = useState<Location.LocationObject | null>(null)
  const [isBottomSheetExpanded, setIsBottomSheetExpanded] = useState(false)
  const [bottomSheetHeight] = useState(new Animated.Value(120))
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [confirmingReport, setConfirmingReport] = useState<string | null>(null)
  const [reportConfirmationCounts, setReportConfirmationCounts] = useState<Record<string, number>>({})
  const [userConfirmedReports, setUserConfirmedReports] = useState<Set<string>>(new Set())
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const screenHeight = Dimensions.get('window').height
  const repors = useQuery(api.report.GetAllReportsWithCounts)
  const confirmReportMutation = useMutation(api.report.ConfirmReport)
  const hasUserConfirmedQuery = useQuery(api.report.HasUserConfirmedReport, selectedReportId ? { report_id: selectedReportId as any } : 'skip')
  const webViewRef = useRef<WebView>(null)

  // Mapper sévérité vers français
  const mapSeverityToFrench = (severity: string): 'faible' | 'modéré' | 'élevé' => {
    switch (severity) {
      case 'low': return 'faible'
      case 'medium': return 'modéré'
      case 'high': case 'critical': return 'élevé'
      default: return 'modéré'
    }
  }

  // Convertir les signalements de la DB en format TrafficReport
  const convertToTrafficReports = (dbReports: any[]): TrafficReport[] => {
    console.log('Converting DB reports:', dbReports.length, 'reports found')
    
    return dbReports
      .filter(report => report.latitude && report.longitude)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((report) => {
        const confirmationCount = report.confirmationCount || 0
        const isConfirmedByUser = report.is_confirmed_by_user || false
        
        // Récupérer le nom d'utilisateur
        let reportedByName = 'Utilisateur'
        if (report.user) {
          // Priorité 1: utiliser le nom complet (firstName + lastName)
          if (report.user.firstName || report.user.lastName) {
            reportedByName = `${report.user.firstName || ''} ${report.user.lastName || ''}`.trim()
          }
          // Priorité 2: utiliser le username s'il existe et que le nom complet n'existe pas
          else if (report.user.username) {
            reportedByName = report.user.username
          }
        }
        
        return {
          id: report._id || report.id?.toString() || '',
          location: getCategoryDisplayName(report.category_id || report.type),
          severity: mapSeverityToFrench(report.severity),
          description: report.description,
          time: formatRelativeTime(report.created_at || ''),
          reportedBy: reportedByName,
          votes: confirmationCount,
          coordinates: {
            latitude: report.latitude,
            longitude: report.longitude
          },
          isConfirmedByUser: isConfirmedByUser,
          title : report.title
        }
      })
  }

  // Charger les confirmations de l'utilisateur pour chaque rapport
  useEffect(() => {
    if (!user?.id || !repors || repors.length === 0) return;
    
    // Les confirmations sont tracées dans userConfirmedReports
    // Rien à faire ici, c'est juste pour s'assurer que le useEffect se réexécute
    console.log('Utilisateur confirmations mises à jour');
  }, [user?.id, repors, userConfirmedReports]);

  // Charger le statut de confirmation quand un rapport est sélectionné
  useEffect(() => {
    if (hasUserConfirmedQuery === true && selectedReportId) {
      setUserConfirmedReports(prev => new Set([...prev, selectedReportId]))
    }
  }, [hasUserConfirmedQuery, selectedReportId]);

  // Géolocalisation
  useEffect(() => {
    let isMounted = true
    
    const initLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync()
        
        if (status !== 'granted') {
          console.log('Permission refusée, utilisant Conakry par défaut')
          if (isMounted) {
            setLocation({
              coords: {
                latitude: 9.5085,
                longitude: -13.7122,
                altitude: 0,
                accuracy: 0,
                altitudeAccuracy: 0,
                heading: 0,
                speed: 0,
              },
              timestamp: Date.now(),
            })
          }
          return
        }

        try {
          const currentLocation = await Promise.race([
            Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Timeout')), 5000)
            ),
          ])
          
          if (isMounted) {
            setLocation(currentLocation as any)
            console.log('Position obtenue:', (currentLocation as any).coords.latitude)
          }
        } catch (err) {
          console.log('Timeout géolocalisation, utilisant Conakry')
          if (isMounted) {
            setLocation({
              coords: {
                latitude: 9.5085,
                longitude: -13.7122,
                altitude: 0,
                accuracy: 0,
                altitudeAccuracy: 0,
                heading: 0,
                speed: 0,
              },
              timestamp: Date.now(),
            })
          }
        }
      } catch (error) {
        console.error('Erreur géolocalisation:', error)
        if (isMounted) {
          setLocation({
            coords: {
              latitude: 9.5085,
              longitude: -13.7122,
              altitude: 0,
              accuracy: 0,
              altitudeAccuracy: 0,
              heading: 0,
              speed: 0,
            },
            timestamp: Date.now(),
          })
        }
      }
    }

    initLocation()
    return () => {
      isMounted = false
    }
  }, [])

  // Loader en attente de position
  if (!location) {
    return (
      <View className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="mt-4 text-gray-600">Chargement de la carte...</Text>
      </View>
    )
  }

  // Données converties
  const trafficReports = repors ? convertToTrafficReports(repors) : []

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'élevé': return { bg: 'bg-red-500', border: 'border-red-500', text: 'text-red-600', color: '#DC2626' }
      case 'modéré': return { bg: 'bg-yellow-500', border: 'border-yellow-500', text: 'text-yellow-600', color: '#D97706' }
      case 'faible': return { bg: 'bg-green-500', border: 'border-green-500', text: 'text-green-600', color: '#16A34A' }
      default: return { bg: 'bg-gray-500', border: 'border-gray-500', text: 'text-gray-600', color: '#6B7280' }
    }
  }

  // Centrer la carte sur la position de l'utilisateur
  const centerOnUser = () => {
    if (webViewRef.current && location) {
      const lat = location.coords.latitude
      const lng = location.coords.longitude
      webViewRef.current.injectJavaScript(`
        if (typeof map !== 'undefined') {
          map.setView([${lat}, ${lng}], 19);
          console.log('Carte centrée sur:', ${lat}, ${lng});
        }
      `)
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
    if (userConfirmedReports.has(reportId)) {
      Alert.alert(
        "Déjà confirmé",
        "Vous avez déjà confirmé ce signalement.",
        [{ text: "OK" }]
      );
      return;
    }

    // Vérifier si une confirmation est déjà en cours
    if (confirmingReport === reportId) {
      return; // Empêcher les doubles clics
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
            if (confirmingReport === reportId) {
              return; // Empêcher les doubles clics
            }

            // Marquer comme en cours de confirmation
            setConfirmingReport(reportId);

            try {
              console.log('🔄 Début confirmation signalement:', reportId);
              
              // Appeler la mutation Convex pour confirmer le signalement
              await confirmReportMutation({
                report_id: reportId as any
              });
              
              // Mettre à jour l'état local pour refléter la confirmation
              setUserConfirmedReports(prev => new Set([...prev, reportId]));
              
              // Incrémenter le nombre de confirmations
              setReportConfirmationCounts(prev => ({
                ...prev,
                [reportId]: (prev[reportId] || 0) + 1
              }));
              
              Alert.alert(
                "Merci !",
                "Votre confirmation a été enregistrée et aide la communauté.",
                [{ text: "OK" }]
              );
              
              // Fermer le popup
              setSelectedReport(null);
              setSelectedReportId(null);
              
              // Rafraîchir les données
              console.log('🔄 Rafraîchissement des données après confirmation...');
              setRefreshTrigger(prev => prev + 1);
              
              console.log('✅ Confirmation terminée avec succès');
              
            } catch (error: any) {
              console.error('Erreur lors de la confirmation:', error);
              
              const errorMessage = error?.message?.includes('already confirmed') 
                ? "Vous avez déjà confirmé ce signalement."
                : "Une erreur s'est produite. Vérifiez votre connexion et réessayez.";
              
              Alert.alert(
                "Erreur",
                errorMessage,
                [{ text: "OK" }]
              );
            } finally {
              // Réinitialiser l'état de confirmation
              setConfirmingReport(null);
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
        map = L.map('map', {
          center: [${location.coords.latitude}, ${location.coords.longitude}],
          zoom: 20,
          zoomControl: true
        });
        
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
        const locationButton = L.control({ position: 'bottomright' });
        locationButton.onAdd = function(map) {
          const div = L.DomUtil.create('div', 'location-control');
          div.style.background = 'none';
          div.style.border = 'none';
          div.style.margin = '10px';
          div.innerHTML = '<button onclick="centerOnUser()" title="Centrer sur ma position" style="width: 45px; height: 45px; background: white; border: 2px solid #3B82F6; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); transition: all 0.2s;"><span style="line-height: 1;">📍</span></button>';
          return div;
        };
        locationButton.addTo(map);
        
        // Fonction pour centrer sur l'utilisateur
        function centerOnUser() {
          map.setView([${location.coords.latitude}, ${location.coords.longitude}], 19);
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
            
            //if (currentRotation >= 360) currentRotation -= 360;
            //if (currentRotation < 0) currentRotation += 360;
             currentRotation = (currentRotation + 360) % 360;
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
          html: '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="60" viewBox="0 0 50 60" style="filter: drop-shadow(0 3px 8px rgba(239, 68, 68, 0.5)) drop-shadow(0 1px 3px rgba(0,0,0,0.4));"><defs><linearGradient id="redGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#FF5555;stop-opacity:1" /><stop offset="100%" style="stop-color:#EF4444;stop-opacity:1" /></linearGradient></defs><path d="M 25 2 C 13 2 5 10 5 22 C 5 35 25 58 25 58 C 25 58 45 35 45 22 C 45 10 37 2 25 2 Z" fill="url(#redGradient)" stroke="#DC2626" stroke-width="1.5"/><circle cx="25" cy="20" r="6" fill="white" opacity="0.9"/><circle cx="25" cy="20" r="3.5" fill="#EF4444"/></svg>',
          iconSize: [50, 60],
          iconAnchor: [25, 60],
          popupAnchor: [0, -60],
          className: 'user-location-icon'
        });
        
        L.marker([${location.coords.latitude}, ${location.coords.longitude}], {icon: userIcon})
          .addTo(map)
          .bindPopup('<div style="font-family: system-ui; text-align: center; padding: 10px; background: linear-gradient(135deg, #EF4444 0%, #dc2626 100%); border-radius: 8px; color: white;"><strong style="font-size: 15px;">📍 Vous êtes ici</strong></div>')
          .openPopup();
        ` : ''}
        
        // Initialiser la boussole
        updateCompass();
        
        // Message d'instruction pour les gestes et géolocalisation
        setTimeout(() => {
          ${location ? `
          const instructionPopup = L.popup()
            .setLatLng([${location.coords.latitude}, ${location.coords.longitude}])
            .setContent('<div style="font-family: system-ui; text-align: center; padding: 5px;"><strong>📍 Vous êtes ici</strong><br>La carte a été centrée sur votre position<br><br><strong>💡 Astuce</strong><br>Utilisez deux doigts pour faire pivoter la carte</div>')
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
`;
  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
            {/* Header avec indicateur de sync */}
      <View className="bg-blue-600 px-6 pt-12 pb-6 shadow-lg">
        <View className="flex-row justify-between items-center">
          <View className="flex-1">
            <Text className="text-white text-2xl font-bold">Carte Trafic</Text>
            <View className="flex-row items-center">
              <Text className="text-blue-200 text-sm">Conakry en temps réel</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Carte WebView avec OpenStreetMap */}
      <View className="flex-1 relative">
        <WebView
          ref={webViewRef}
          source={{ html: mapHTML }}
          style={{ flex: 1 }}
          {...getWebViewProps()}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('WebView error: ', nativeEvent);
          }}
        />

        {/* Bouton centrer sur position utilisateur */}
        <TouchableOpacity 
          className="absolute right-3 bg-white rounded-lg p-3 shadow-lg border-2 border-blue-600"
          style={{ bottom: 120 }}
          onPress={centerOnUser}
        >
          <Text className="text-2xl">📍</Text>
        </TouchableOpacity>

        {/* Overlay de chargement - seulement si pas de cache */}
        {repors && repors.length === 0 && (
          <View className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center">
            <View className="bg-white rounded-2xl p-6 shadow-lg items-center">
              <ActivityIndicator size="large" color="#3B82F6" />
              <Text className="text-gray-700 font-medium mt-3">
                Chargement des signalements...
              </Text>
              <Text className="text-gray-500 text-sm mt-1">
                Récupération depuis le store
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
                    {selectedReport.title}
                  </Text>
                  <TouchableOpacity
                    className="ml-2 p-2"
                    onPress={() => {
                      setSelectedReport(null);
                      setSelectedReportId(null);
                    }}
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
                      {selectedReport.votes} confirmation{selectedReport.votes !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                
                <View className="flex-row gap-2">
                  {/* Bouton Confirmer */}
                  <TouchableOpacity
                    className={`flex-1 py-3 px-4 rounded-xl flex-row items-center justify-center ${
                      userConfirmedReports.has(selectedReport.id) || confirmingReport === selectedReport.id
                        ? 'bg-gray-100 opacity-50'
                        : 'bg-green-500'
                    }`}
                    onPress={() => confirmReport(selectedReport.id)}
                    disabled={userConfirmedReports.has(selectedReport.id) || confirmingReport === selectedReport.id}
                  >
                    <Users 
                      color={
                        userConfirmedReports.has(selectedReport.id) || confirmingReport === selectedReport.id
                          ? '#9CA3AF'
                          : 'white'
                      } 
                      size={16} 
                    />
                    <Text className={`font-semibold ml-2 ${
                      userConfirmedReports.has(selectedReport.id) || confirmingReport === selectedReport.id
                        ? 'text-gray-500'
                        : 'text-white'
                    }`}>
                      {userConfirmedReports.has(selectedReport.id)
                        ? 'Confirmé ✓'
                        : confirmingReport === selectedReport.id
                          ? 'En cours...'
                          : 'Confirmer'
                      }
                    </Text>
                  </TouchableOpacity>
                  
                  {/* Bouton Voir sur la carte */}
                  <TouchableOpacity
                    className="flex-1 bg-blue-500 py-3 px-4 rounded-xl flex-row items-center justify-center"
                    onPress={() => {
                      if (webViewRef.current) {
                        const jsCode = `map.setView([${selectedReport.coordinates.latitude}, ${selectedReport.coordinates.longitude}], 18);`;
                        console.log('Executing JS (Voir button):', jsCode);
                        webViewRef.current.injectJavaScript(jsCode);
                      }
                      setSelectedReport(null);
                      setSelectedReportId(null);
                    }}
                  >
                    <MapPin color="white" size={16} />
                    <Text className="text-white font-semibold ml-2">Voir</Text>
                  </TouchableOpacity>
                  
                  {/* Bouton Fermer */}
                  <TouchableOpacity
                    className="flex-1 bg-gray-100 py-3 px-4 rounded-xl flex-row items-center justify-center"
                    onPress={() => {
                      setSelectedReport(null);
                      setSelectedReportId(null);
                    }}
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
                  {repors && repors.length} actifs
                </Text>
              </View>
            </View>
          </View>
          
          <ScrollView 
            className="flex-1 px-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {repors && repors.length === 0 ? (
              // Affichage pendant le chargement initial (sans cache)
              <View className="flex-1 items-center justify-center py-10">
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text className="text-gray-600 mt-3 text-center">
                  Chargement des signalements...
                </Text>
                <Text className="text-gray-400 text-sm mt-1 text-center">
                  Récupération depuis le store
                </Text>
              </View>
            ) : repors?.length === 0 ? (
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
              repors && [...repors].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((report, index) => {
                const colors = getSeverityColor(report.severity)
                const severityLabel = report.severity === 'high' ? 'Élevée' : report.severity === 'medium' ? 'Modérée' : 'Faible'
                const severityBgColor = report.severity === 'high' ? '#FEE2E2' : report.severity === 'medium' ? '#FEF3C7' : '#DCFCE7'
                const severityTextColor = report.severity === 'high' ? '#991B1B' : report.severity === 'medium' ? '#92400E' : '#166534'
                
                return (
                  <TouchableOpacity
                    key={report._id}
                    onPress={() => {
                      // Convert raw report to TrafficReport before setting state
                      const trafficReports = convertToTrafficReports(repors)
                      const traffic = trafficReports.find(r => r.id === report._id)
                      
                      // Réduire complètement le bottom sheet
                      setIsBottomSheetExpanded(false)
                      Animated.timing(bottomSheetHeight, {
                        toValue: 120,
                        duration: 300,
                        useNativeDriver: false,
                      }).start()
                      
                      // Centrer la carte sur les coordonnées du signalement avec un délai
                      if (webViewRef.current && traffic) {
                        // Délai pour laisser le temps au bottom sheet de se réduire
                        setTimeout(() => {
                          const jsCode = `map.setView([${traffic.coordinates.latitude}, ${traffic.coordinates.longitude}], 18);`;
                          console.log('Executing JS:', jsCode);
                          webViewRef.current?.injectJavaScript(jsCode);
                        }, 100);
                      }
                      
                      // Afficher le popup après le centrage
                      setTimeout(() => {
                        setSelectedReport(traffic || null);
                        if (traffic) setSelectedReportId(traffic.id);
                      }, 150);
                    }}
                    activeOpacity={0.7}
                  >
                    <View className="bg-white rounded-2xl p-4 mb-4 border border-gray-100" style={{ borderColor: colors.color, borderLeftWidth: 4 }}>
                      {/* En-tête avec titre et sévérité */}
                      <View className="flex-row items-start justify-between mb-3">
                        <View className="flex-1 mr-3">
                          <Text className="font-bold text-gray-900 text-base mb-1" numberOfLines={2}>
                            {report.title || 'Signalement'}
                          </Text>
                          <Text className="text-gray-500 text-xs">
                            {report.created_at || 'Récent'}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: severityBgColor }} className="px-3 py-1 rounded-lg">
                          <Text style={{ color: severityTextColor }} className="text-xs font-bold">
                            {severityLabel}
                          </Text>
                        </View>
                      </View>

                      {/* Description */}
                      <View className="mb-3 bg-gray-50 rounded-lg p-2.5">
                        <Text className="text-gray-700 text-sm leading-5" numberOfLines={3}>
                          {report.description || 'Pas de description fournie'}
                        </Text>
                      </View>

                      {/* Pied de page avec infos */}
                      <View className="flex-row items-center justify-between pt-3 border-t border-gray-100">
                        <View className="flex-row items-center flex-1">
                          <View 
                            className="w-6 h-6 rounded-full mr-2"
                            style={{ backgroundColor: colors.color }}
                          />
                          <Text className="text-gray-600 text-xs">
                            Signalé par {
                              report.user?.firstName || report.user?.lastName
                                ? `${report.user?.firstName || ''} ${report.user?.lastName || ''}`.trim()
                                : report.user?.username || 'Utilisateur'
                            }
                          </Text>
                        </View>
                        <View style={{ backgroundColor: colors.color + '15' }} className="flex-row items-center px-3 py-1.5 rounded-full">
                          <Users size={14} color={colors.color} />
                          <Text style={{ color: colors.color }} className="font-bold text-xs ml-1.5">
                            {report.confirmationCount || 0}
                          </Text>
                        </View>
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
