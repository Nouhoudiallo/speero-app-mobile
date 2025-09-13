import React, { useState } from 'react';
import { Alert, Modal, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import Logger from '../utils/logger';

interface LocationSelectorProps {
  visible: boolean;
  onClose: () => void;
  onLocationSelected: (location: { latitude: number; longitude: number; address?: string }) => void;
  initialLocation?: { latitude: number; longitude: number };
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  visible,
  onClose,
  onLocationSelected,
  initialLocation = { latitude: 9.5085, longitude: -13.7122 } // Centre de Conakry par défaut
}) => {
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number; address?: string } | null>(null);

  const handleConfirm = () => {
    if (selectedLocation) {
      onLocationSelected(selectedLocation);
      onClose();
    } else {
      Alert.alert('Aucune localisation', 'Veuillez sélectionner un point sur la carte.');
    }
  };

  // HTML pour la carte de sélection de localisation
  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        html, body {
          height: 100%;
          width: 100%;
          overflow: hidden;
          font-family: system-ui, -apple-system, sans-serif;
        }
        #map { 
          position: absolute;
          top: 0;
          left: 0;
          height: 100vh;
          width: 100vw;
          z-index: 1;
        }
        .leaflet-container {
          height: 100vh !important;
          width: 100vw !important;
        }
        .info-panel {
          position: fixed;
          top: 15px;
          left: 15px;
          right: 15px;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 12px;
          padding: 15px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          z-index: 1000;
          backdrop-filter: blur(10px);
          max-width: calc(100vw - 30px);
        }
        .instruction {
          color: #374151;
          font-size: 14px;
          margin-bottom: 8px;
          font-weight: 500;
          line-height: 1.4;
        }
        .coordinates {
          color: #6B7280;
          font-size: 12px;
          font-family: monospace;
          word-break: break-all;
        }
        .leaflet-control-container .leaflet-top,
        .leaflet-control-container .leaflet-bottom {
          z-index: 999;
        }
        .leaflet-control-zoom {
          border: none !important;
          border-radius: 8px !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
        }
        .leaflet-control-zoom a {
          background: rgba(255, 255, 255, 0.95) !important;
          border: none !important;
          border-radius: 6px !important;
          margin: 2px !important;
          backdrop-filter: blur(10px) !important;
        }
        .leaflet-control-zoom a:hover {
          background: white !important;
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <div class="info-panel">
        <div class="instruction">📍 Cliquez sur la carte pour sélectionner la localisation du problème</div>
        <div class="coordinates" id="coordinates">Aucune localisation sélectionnée</div>
      </div>
      
      <script>
        let map, selectedMarker;
        let selectedLocation = null;
        
        // Attendre que le DOM soit chargé
        document.addEventListener('DOMContentLoaded', function() {
          initializeMap();
        });
        
        function initializeMap() {
          try {
            // Initialiser la carte
            map = L.map('map', {
              center: [${initialLocation.latitude}, ${initialLocation.longitude}],
              zoom: 14,
              zoomControl: false
            });
            
            // Ajouter la couche de tuiles
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '© OpenStreetMap',
              maxZoom: 19
            }).addTo(map);
            
            // Contrôles de zoom repositionnés
            L.control.zoom({
              position: 'bottomright'
            }).addTo(map);
            
            // Forcer un redimensionnement après un court délai
            setTimeout(function() {
              map.invalidateSize();
            }, 100);
            
            // Événement de clic sur la carte
            map.on('click', function(e) {
              handleMapClick(e);
            });
            
            // Ajouter un marqueur de position initiale (grisé)
            L.circleMarker([${initialLocation.latitude}, ${initialLocation.longitude}], {
              color: '#6B7280',
              fillColor: '#9CA3AF',
              fillOpacity: 0.7,
              radius: 8,
              weight: 2
            }).addTo(map).bindPopup('📍 Position de référence');
            
            Logger.debug('Map initialized successfully');
          } catch (error) {
            Logger.error('Error initializing map:', error);
          }
        }
        
        function handleMapClick(e) {
          const lat = e.latlng.lat;
          const lng = e.latlng.lng;
          
          // Supprimer le marqueur précédent s'il existe
          if (selectedMarker) {
            map.removeLayer(selectedMarker);
          }
          
          // Créer un nouveau marqueur
          selectedMarker = L.circleMarker([lat, lng], {
            color: 'white',
            fillColor: '#EF4444',
            fillOpacity: 1,
            radius: 12,
            weight: 3
          }).addTo(map);
          
          // Animation du marqueur
          selectedMarker.setRadius(18);
          setTimeout(() => {
            if (selectedMarker) {
              selectedMarker.setRadius(12);
            }
          }, 200);
          
          // Mettre à jour les coordonnées affichées
          const coordsElement = document.getElementById('coordinates');
          if (coordsElement) {
            coordsElement.textContent = \`📍 \${lat.toFixed(6)}, \${lng.toFixed(6)}\`;
          }
          
          // Sauvegarder la localisation sélectionnée
          selectedLocation = { latitude: lat, longitude: lng };
          
          // Envoyer les données à React Native
          try {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'locationSelected',
                location: selectedLocation
              }));
            }
          } catch (error) {
            Logger.error('Error sending message to React Native:', error);
          }
        }
        
        // Si le DOM est déjà chargé, initialiser immédiatement
        if (document.readyState === 'complete' || document.readyState === 'interactive') {
          setTimeout(initializeMap, 50);
        }
      </script>
    </body>
    </html>
  `;

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'locationSelected') {
        setSelectedLocation(data.location);
      }
    } catch (error) {
      Logger.error('Error parsing WebView message:', error);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-white">
        {/* Header */}
        <View className="bg-blue-600 px-6 pt-12 pb-4 border-b border-blue-700">
          <View className="flex-row items-center justify-between">
            <TouchableOpacity
              onPress={onClose}
              className="p-2 rounded-full bg-blue-500"
            >
              <Text className="text-white text-lg font-bold">←</Text>
            </TouchableOpacity>
            <View className="flex-1 mx-4">
              <Text className="text-white text-lg font-semibold text-center">
                Sélectionner la localisation
              </Text>
              <Text className="text-blue-200 text-sm text-center mt-1">
                Cliquez sur la carte pour marquer l'emplacement
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleConfirm}
              className={`px-4 py-2 rounded-full ${selectedLocation ? 'bg-white' : 'bg-blue-400'}`}
              disabled={!selectedLocation}
            >
              <Text className={`font-semibold ${selectedLocation ? 'text-blue-600' : 'text-blue-200'}`}>
                ✓ OK
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Carte */}
        <WebView
          source={{ html: mapHTML }}
          style={{ flex: 1 }}
          onMessage={handleWebViewMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View className="flex-1 items-center justify-center bg-gray-100">
              <Text className="text-gray-600">Chargement de la carte...</Text>
            </View>
          )}
          onLoadStart={() => Logger.debug('WebView loading started')}
          onLoadEnd={() => Logger.debug('WebView loading finished')}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            Logger.error('WebView error: ', nativeEvent);
          }}
          mixedContentMode="compatibility"
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
        />

        {/* Instructions en bas */}
        <View className="bg-gray-50 p-4 border-t border-gray-200">
          <Text className="text-sm text-gray-600 text-center">
            Cliquez sur la carte pour marquer l'emplacement exact du problème de circulation
          </Text>
          {selectedLocation && (
            <Text className="text-xs text-green-600 text-center mt-2">
              ✅ Localisation sélectionnée : {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
};
