import { api } from '@/convex/_generated/api'
import { useUser } from '@clerk/clerk-expo'
import { useMutation, useQuery } from 'convex/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronDown, ChevronUp, MapPin, X } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native'
import { WebView } from 'react-native-webview'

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
  isConfirmedByUser?: boolean
}

export default function ReportDetail() {
  const { user } = useUser()
  const router = useRouter()
  const params = useLocalSearchParams()
  const [selectedReport, setSelectedReport] = useState<TrafficReport | null>(null)
  const [isBottomSheetExpanded, setIsBottomSheetExpanded] = useState(true)
  const [bottomSheetHeight] = useState(new Animated.Value(Dimensions.get('window').height * 0.4))
  const [confirmingReport, setConfirmingReport] = useState<string | null>(null)
  const [userConfirmedReports, setUserConfirmedReports] = useState<Set<string>>(new Set())
  const screenHeight = Dimensions.get('window').height
  
  // Extraire les paramètres
  const reportId = params.reportId as string
  const latitude = parseFloat(params.latitude as string) || 9.5085
  const longitude = parseFloat(params.longitude as string) || -13.7122
  const title = params.title as string
  const description = params.description as string
  const severity = params.severity as 'faible' | 'modéré' | 'élevé' || 'faible'

  const repors = useQuery(api.report.GetAllReportsWithCounts)
  const confirmReportMutation = useMutation(api.report.ConfirmReport)
  const hasUserConfirmedQuery = useQuery(api.report.HasUserConfirmedReport, reportId ? { report_id: reportId as any } : 'skip')
  const webViewRef = useRef<WebView>(null)

  // Mapper sévérité vers français
  const mapSeverityToFrench = (severity: string): 'faible' | 'modéré' | 'élevé' => {
    switch (severity) {
      case 'low':
        return 'faible'
      case 'medium':
        return 'modéré'
      case 'high':
      case 'critical':
        return 'élevé'
      default:
        return 'modéré'
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'élevé':
        return {
          bg: 'bg-red-500',
          border: 'border-red-500',
          text: 'text-red-600',
          color: '#DC2626',
        }
      case 'modéré':
        return {
          bg: 'bg-yellow-500',
          border: 'border-yellow-500',
          text: 'text-yellow-600',
          color: '#D97706',
        }
      case 'faible':
        return {
          bg: 'bg-green-500',
          border: 'border-green-500',
          text: 'text-green-600',
          color: '#16A34A',
        }
      default:
        return {
          bg: 'bg-gray-500',
          border: 'border-gray-500',
          text: 'text-gray-600',
          color: '#6B7280',
        }
    }
  }

  // Initialiser le rapport sélectionné au chargement
  useEffect(() => {
    if (reportId && repors) {
      const report = repors.find((r: any) => r._id === reportId)
      if (report) {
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
        
        setSelectedReport({
          id: report._id,
          location: title || report.title,
          severity: mapSeverityToFrench(report.severity),
          description: description || report.description,
          time: report.created_at || 'Récemment',
          reportedBy: reportedByName,
          votes: report.confirmationCount || 0,
          coordinates: {
            latitude: latitude,
            longitude: longitude,
          },
          isConfirmedByUser: userConfirmedReports.has(reportId),
        })
      }
    }
  }, [reportId, repors, latitude, longitude, title, description, userConfirmedReports])

  // Charger le statut de confirmation au montage
  useEffect(() => {
    if (hasUserConfirmedQuery === true) {
      setUserConfirmedReports(prev => new Set([...prev, reportId]))
    }
  }, [hasUserConfirmedQuery, reportId])

  const confirmReport = async (reportId: string) => {
    if (!user?.id) {
      Alert.alert(
        'Connexion requise',
        'Vous devez être connecté pour confirmer un signalement.',
        [{ text: 'OK' }]
      )
      return
    }

    // Vérifier si l'utilisateur a déjà confirmé ce signalement
    if (userConfirmedReports.has(reportId)) {
      return
    }

    // Vérifier si une confirmation est déjà en cours
    if (confirmingReport === reportId) {
      return
    }

    Alert.alert('Confirmer le signalement', 'Confirmez-vous ce problème de circulation ?', [
      {
        text: 'Non',
        style: 'cancel',
      },
      {
        text: 'Oui, confirmer',
        onPress: async () => {
          if (confirmingReport === reportId || userConfirmedReports.has(reportId)) {
            return
          }

          setConfirmingReport(reportId)

          try {
            await confirmReportMutation({
              report_id: reportId as any,
            })

            // Mettre à jour l'état local pour refléter la confirmation
            setUserConfirmedReports(prev => new Set([...prev, reportId]))

            if (selectedReport) {
              setSelectedReport({
                ...selectedReport,
                votes: selectedReport.votes + 1,
                isConfirmedByUser: true,
              })
            }

            Alert.alert(
              'Merci !',
              'Votre confirmation a été enregistrée et aide la communauté.',
              [{ text: 'OK' }]
            )
          } catch (error: any) {
            if (error?.message?.includes('already confirmed')) {
              setUserConfirmedReports(prev => new Set([...prev, reportId]))
              if (selectedReport) {
                setSelectedReport({
                  ...selectedReport,
                  isConfirmedByUser: true,
                })
              }
            }
          } finally {
            setConfirmingReport(null)
          }
        },
      },
    ])
  }

  const toggleBottomSheet = () => {
    const toValue = isBottomSheetExpanded
      ? 120
      : screenHeight * 0.5

    Animated.timing(bottomSheetHeight, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start()

    setIsBottomSheetExpanded(!isBottomSheetExpanded)
  }

  // HTML pour la carte Leaflet centrée sur les coordonnées
  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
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
      
      <div class="compass" id="compass" onclick="resetRotation()" title="Cliquez pour remettre au nord">
        <span style="font-size: 26px;">🧭</span>
      </div>
      
      <script>
        let currentRotation = 0;
        let map, mapContainer;
        
        // Initialiser la carte centrée sur les coordonnées du rapport
        map = L.map('map', {
          center: [${latitude}, ${longitude}],
          zoom: 18,
          zoomControl: true
        });
        
        mapContainer = map.getContainer();
        
        // Couches de base
        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, GIS User Community',
          maxZoom: 19
        });
        
        const standardLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        });
        
        satelliteLayer.addTo(map);
        
        const baseLayers = {
          "🛰️ Vue Satellite": satelliteLayer,
          "🗺️ Vue Standard": standardLayer
        };
        
        L.control.layers(baseLayers).addTo(map);
        
        L.control.zoom({
          position: 'bottomleft'
        }).addTo(map);
        
        // Ajouter un marqueur pour le rapport
        const reportIcon = L.divIcon({
          html: '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="60" viewBox="0 0 50 60" style="filter: drop-shadow(0 3px 8px rgba(59, 130, 246, 0.5));"><defs><linearGradient id="blueGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#3B82F6;stop-opacity:1" /><stop offset="100%" style="stop-color:#1D4ED8;stop-opacity:1" /></linearGradient></defs><path d="M 25 2 C 13 2 5 10 5 22 C 5 35 25 58 25 58 C 25 58 45 35 45 22 C 45 10 37 2 25 2 Z" fill="url(#blueGradient)" stroke="#1D4ED8" stroke-width="1.5"/><circle cx="25" cy="20" r="6" fill="white" opacity="0.9"/><circle cx="25" cy="20" r="3.5" fill="#3B82F6"/></svg>',
          iconSize: [50, 60],
          iconAnchor: [25, 60],
          popupAnchor: [0, -60],
          className: 'report-location-icon'
        });
        
        L.marker([${latitude}, ${longitude}], {icon: reportIcon})
          .addTo(map)
          //.bindPopup('<div style="font-family: system-ui; text-align: center; padding: 10px; background: linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%); border-radius: 8px; color: white;"><strong style="font-size: 15px;">📍 Lieu du signalement</strong></div>')
          //.openPopup();
        
        // Fonctions de rotation
        function rotateMap(degrees) {
          currentRotation += degrees;
          if (currentRotation >= 360) currentRotation -= 360;
          if (currentRotation < 0) currentRotation += 360;
          
          mapContainer.style.transform = 'rotate(' + currentRotation + 'deg)';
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
        
        function getAngle(touches) {
          const dx = touches[1].clientX - touches[0].clientX;
          const dy = touches[1].clientY - touches[0].clientY;
          return Math.atan2(dy, dx) * 180 / Math.PI;
        }
        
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
        
        updateCompass();
      </script>
    </body>
    </html>
  `;

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-blue-600 px-6 pt-12 pb-6 shadow-lg flex-row justify-between items-center">
        <View className="flex-1">
          <Text className="text-white text-2xl font-bold">Détail du signalement</Text>
          <Text className="text-blue-200 text-sm">Localisation et confirmations</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <X color="white" size={24} />
        </TouchableOpacity>
      </View>

      {/* Carte WebView */}
      <View className="flex-1 relative">
        <WebView
          ref={webViewRef}
          source={{ html: mapHTML }}
          style={{ flex: 1 }}
          scrollEnabled={false}
          bounces={false}
          onError={(syntheticEvent: any) => {
            const { nativeEvent } = syntheticEvent
            console.error('WebView error: ', nativeEvent)
          }}
        />

        {/* Bottom Sheet avec détails du rapport */}
        {selectedReport && (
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
                  {isBottomSheetExpanded ? 'Réduire' : 'Voir détails'}
                </Text>
              </View>
            </TouchableOpacity>

            <ScrollView
              className="flex-1 px-6 pb-4"
              showsVerticalScrollIndicator={false}
              scrollEnabled={isBottomSheetExpanded}
            >
              {/* Titre et localisation */}
              <View className="flex-row justify-between items-start mb-3">
                <View className="flex-1">
                  <View className="flex-row items-center mb-3">
                    <MapPin color="#3B82F6" size={20} />
                    <Text className="text-gray-800 font-bold text-lg ml-2 flex-1">
                      {selectedReport.location}
                    </Text>
                  </View>

                  {/* Sévérité et temps */}
                  <View className="flex-row items-center mb-3">
                    <View
                      className={`${getSeverityColor(selectedReport.severity).bg} px-4 py-2 rounded-full`}
                    >
                      <Text className="text-white text-xs font-bold">
                        {selectedReport.severity.charAt(0).toUpperCase() +
                          selectedReport.severity.slice(1)}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-sm ml-3">
                      {selectedReport.time}
                    </Text>
                  </View>

                  {/* Description */}
                  <Text className="text-gray-700 text-sm mb-4 leading-5">
                    {selectedReport.description}
                  </Text>

                  {/* Utilisateur et confirmations */}
                  <View className="flex-row items-center justify-between mb-4 bg-gray-50 p-3 rounded-lg">
                    <Text className="text-gray-500 text-xs">
                      Signalé par {selectedReport.reportedBy}
                    </Text>
                    <View className="bg-blue-100 px-3 py-1 rounded-full flex-row items-center">
                      <Text className="text-blue-600 text-xs font-bold">
                        👥 {selectedReport.votes}
                      </Text>
                    </View>
                  </View>

                  {/* Boutons d'action */}
                  <View className="flex-row gap-2">
                    {/* Bouton confirmer */}
                    <TouchableOpacity
                      disabled={
                        selectedReport.isConfirmedByUser || confirmingReport === selectedReport.id
                      }
                      onPress={() => confirmReport(selectedReport.id)}
                      className={`flex-1 flex-row items-center justify-center rounded-lg p-3 ${
                        selectedReport.isConfirmedByUser
                          ? 'bg-gray-300'
                          : 'bg-green-500'
                      }`}
                      activeOpacity={selectedReport.isConfirmedByUser ? 0.5 : 0.7}
                    >
                      {confirmingReport === selectedReport.id ? (
                        <ActivityIndicator color="white" size="small" />
                      ) : (
                        <>
                          <Text className={`font-bold text-sm ${
                            selectedReport.isConfirmedByUser
                              ? 'text-gray-600'
                              : 'text-white'
                          }`}>
                            {selectedReport.isConfirmedByUser
                              ? '✓ Confirmé'
                              : '👍 Confirmer'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {/* Bouton annuler */}
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedReport(null)
                        router.back()
                      }}
                      className="flex-1 bg-gray-200 rounded-lg p-3 items-center justify-center"
                    >
                      <Text className="text-gray-700 font-bold text-sm">Fermer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Informations supplémentaires */}
              <View className="mt-4 pt-4 border-t border-gray-200">
                <Text className="text-gray-600 text-xs font-semibold mb-2">
                  COORDONNÉES
                </Text>
                <View className="bg-gray-50 rounded-lg p-3">
                  <Text className="text-gray-700 text-xs font-mono">
                    📍 {selectedReport.coordinates.latitude.toFixed(4)}, {selectedReport.coordinates.longitude.toFixed(4)}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </Animated.View>
        )}
      </View>
    </View>
  )
}
