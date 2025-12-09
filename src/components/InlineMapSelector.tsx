import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import Logger from '../utils/logger';
import { getWebViewProps } from '../utils/platformUtils';

interface InlineMapSelectorProps {
  onLocationSelected: (location: { latitude: number; longitude: number; address?: string }) => void;
  initialLocation?: { latitude: number; longitude: number };
  selectedLocation?: { latitude: number; longitude: number; address?: string } | null;
}

export const InlineMapSelector: React.FC<InlineMapSelectorProps> = ({
  onLocationSelected,
  initialLocation = { latitude: 9.5085, longitude: -13.7122 }, // Centre de Conakry par défaut
  selectedLocation
}) => {
  const [currentSelectedLocation, setCurrentSelectedLocation] = useState<{ latitude: number; longitude: number; address?: string } | null>(selectedLocation || null);
  
  // Configuration spécifique à la plateforme
  const isIOS = Platform.OS === 'ios';
  const mapHeight = isIOS ? 320 : 300; // Plus de hauteur sur iOS pour compenser les gestes
  
  // HTML pour la carte intégrée avec optimisations cross-platform
  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, minimum-scale=0.5, user-scalable=yes">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          -khtml-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }
        html, body {
          height: 100%;
          width: 100%;
          font-family: ${isIOS ? 'system-ui, -apple-system' : 'system-ui, Roboto'}, sans-serif;
          overflow: hidden;
          touch-action: none;
          -webkit-overflow-scrolling: touch;
        }
        #map { 
          height: ${mapHeight}px;
          width: 100%;
          touch-action: ${isIOS ? 'manipulation' : 'none'};
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          position: relative;
        }
        .leaflet-container {
          height: ${mapHeight}px !important;
          border-radius: 8px;
          touch-action: ${isIOS ? 'manipulation' : 'none'} !important;
          -webkit-touch-callout: none !important;
          -webkit-user-select: none !important;
        }
        .leaflet-container canvas,
        .leaflet-container svg {
          touch-action: ${isIOS ? 'manipulation' : 'none'} !important;
        }
        .info-bar {
          position: absolute;
          bottom: 10px;
          left: 10px;
          right: 10px;
          background: rgba(255, 255, 255, 0.95);
          border-radius: ${isIOS ? '12px' : '8px'};
          padding: ${isIOS ? '12px 16px' : '8px 12px'};
          box-shadow: ${isIOS ? '0 4px 20px rgba(0,0,0,0.15)' : '0 2px 8px rgba(0,0,0,0.15)'};
          z-index: 1000;
          backdrop-filter: blur(10px);
          pointer-events: none;
        }
        .coordinates {
          color: #374151;
          font-size: ${isIOS ? '12px' : '11px'};
          font-family: monospace;
          text-align: center;
          line-height: 1.2;
        }
        .leaflet-control-zoom {
          border: none !important;
          border-radius: ${isIOS ? '12px' : '8px'} !important;
          box-shadow: ${isIOS ? '0 4px 20px rgba(0,0,0,0.15)' : '0 2px 10px rgba(0,0,0,0.15)'} !important;
          background: rgba(255, 255, 255, 0.95) !important;
        }
        .leaflet-control-zoom a {
          background: transparent !important;
          border: none !important;
          border-radius: ${isIOS ? '10px' : '6px'} !important;
          margin: ${isIOS ? '4px' : '2px'} !important;
          width: ${isIOS ? '44px' : '40px'} !important;
          height: ${isIOS ? '44px' : '40px'} !important;
          line-height: ${isIOS ? '42px' : '38px'} !important;
          font-size: ${isIOS ? '22px' : '20px'} !important;
          font-weight: bold !important;
          color: #6B7280 !important;
          transition: all ${isIOS ? '0.3s ease' : '0.2s ease'} !important;
          touch-action: manipulation !important;
          -webkit-tap-highlight-color: transparent !important;
        }
        .leaflet-control-zoom a:hover,
        .leaflet-control-zoom a:active {
          background: rgba(139, 92, 246, ${isIOS ? '0.15' : '0.1'}) !important;
          color: #8B5CF6 !important;
          transform: scale(${isIOS ? '1.1' : '1.05'}) !important;
        }
        .leaflet-control-layers {
          border-radius: ${isIOS ? '12px' : '8px'} !important;
          box-shadow: ${isIOS ? '0 4px 20px rgba(0,0,0,0.15)' : '0 2px 8px rgba(0,0,0,0.15)'} !important;
          background: rgba(255, 255, 255, 0.95) !important;
          backdrop-filter: blur(10px) !important;
          border: none !important;
          font-size: ${isIOS ? '14px' : '13px'} !important;
        }
        .leaflet-control-layers-toggle {
          background: rgba(255, 255, 255, 0.95) !important;
          border-radius: ${isIOS ? '8px' : '6px'} !important;
          width: ${isIOS ? '40px' : '36px'} !important;
          height: ${isIOS ? '40px' : '36px'} !important;
        }
        .leaflet-control-layers-list {
          padding: ${isIOS ? '12px' : '8px'} !important;
        }
        .leaflet-control-layers label {
          margin: ${isIOS ? '6px 0' : '4px 0'} !important;
          font-weight: 500 !important;
          display: flex !important;
          align-items: center !important;
        }
        .leaflet-control-layers input[type="radio"] {
          margin-right: ${isIOS ? '10px' : '8px'} !important;
          transform: scale(${isIOS ? '1.2' : '1'});
        }
        .map-controls {
          position: absolute;
          top: 70px;
          left: 10px;
          z-index: 1000;
          display: flex;
          flex-direction: column;
          gap: ${isIOS ? '10px' : '8px'};
        }
        .control-button {
          background: rgba(255, 255, 255, 0.95);
          border: none;
          border-radius: ${isIOS ? '12px' : '8px'};
          width: ${isIOS ? '48px' : '44px'};
          height: ${isIOS ? '48px' : '44px'};
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: ${isIOS ? '0 4px 20px rgba(0,0,0,0.15)' : '0 2px 8px rgba(0,0,0,0.15)'};
          cursor: pointer;
          font-size: ${isIOS ? '20px' : '18px'};
          transition: all ${isIOS ? '0.3s ease' : '0.2s ease'};
          backdrop-filter: blur(10px);
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .control-button:hover,
        .control-button:active {
          background: rgba(139, 92, 246, ${isIOS ? '0.15' : '0.1'});
          transform: scale(${isIOS ? '1.1' : '1.05'});
        }
        .leaflet-popup {
          font-family: ${isIOS ? 'system-ui, -apple-system' : 'system-ui, Roboto'}, sans-serif;
        }
        .leaflet-popup-content-wrapper {
          border-radius: ${isIOS ? '12px' : '8px'} !important;
          padding: ${isIOS ? '8px' : '6px'} !important;
        }
        .selection-pulse {
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(${isIOS ? '1.3' : '1.2'}); opacity: 0.7; }
          100% { transform: scale(1); opacity: 1; }
        }
        
        /* Optimisations spécifiques iOS */
        ${isIOS ? `
          .leaflet-container {
            -webkit-transform: translate3d(0,0,0);
            transform: translate3d(0,0,0);
          }
          .leaflet-marker-icon {
            -webkit-transform: translate3d(0,0,0);
            transform: translate3d(0,0,0);
          }
          .leaflet-popup {
            -webkit-transform: translate3d(0,0,0);
            transform: translate3d(0,0,0);
          }
        ` : ''}
      </style>
    </head>
    <body>
      <div id="map"></div>
      <div class="info-bar">
        <div class="coordinates" id="coordinates">📍 ${isIOS ? 'Touchez et maintenez' : 'Glissez'} pour déplacer, ${isIOS ? 'tapotez' : 'touchez'} pour sélectionner</div>
      </div>
      
      <div class="map-controls">
        <button class="control-button" onclick="centerOnUser()" title="Me localiser">
          🎯
        </button>
        <button class="control-button" onclick="resetView()" title="Vue d'ensemble">
          🏠
        </button>
      </div>
      
      <script>
        let map, selectedMarker, userLocationMarker;
        let selectedLocation = ${selectedLocation ? JSON.stringify(selectedLocation) : 'null'};
        let isDragging = false;
        let dragStartTime = 0;
        let lastTouchTime = 0;
        
        function initializeMap() {
          try {
            // Configuration de la carte avec des paramètres optimisés selon la plateforme
            const mapConfig = {
              center: [${initialLocation.latitude}, ${initialLocation.longitude}],
              zoom: 15,
              zoomControl: false,
              maxZoom: 19,
              minZoom: 10,
              zoomSnap: ${isIOS ? '0.5' : '0.25'},
              zoomDelta: ${isIOS ? '1' : '0.5'},
              wheelPxPerZoomLevel: ${isIOS ? '80' : '60'},
              touchZoom: true,
              doubleClickZoom: true,
              scrollWheelZoom: 'center',
              boxZoom: false,
              keyboard: false,
              dragging: true,
              tap: true,
              tapTolerance: ${isIOS ? '30' : '20'},
              zoomAnimation: true,
              fadeAnimation: true,
              markerZoomAnimation: true,
              inertia: true,
              inertiaDeceleration: ${isIOS ? '2000' : '3000'},
              inertiaMaxSpeed: ${isIOS ? '1000' : '1500'},
              worldCopyJump: false
            };
            
            map = L.map('map', mapConfig);
            
            // Configuration des couches avec détection de retina pour iOS
            const tileConfig = {
              maxZoom: 19,
              tileSize: 256,
              zoomOffset: 0,
              detectRetina: ${isIOS ? 'true' : 'false'},
              crossOrigin: true
            };
            
            // Ajouter les couches de tuiles
            const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '© OpenStreetMap',
              ...tileConfig
            });
            
            const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
              attribution: '© Esri, DigitalGlobe, GeoEye, Earthstar, CNES/Airbus, USDA, USGS, AeroGRID, IGN',
              ...tileConfig
            });
            
            const hybridLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
              attribution: '',
              ...tileConfig,
              opacity: 0.8
            });
            
            // Ajouter la vue satellite par défaut
            satelliteLayer.addTo(map);
            hybridLayer.addTo(map);
            
            // Contrôle de couches
            const baseLayers = {
              "🛰️ Satellite": L.layerGroup([satelliteLayer, hybridLayer]),
              "🗺️ Plan": osmLayer
            };
            
            L.control.layers(baseLayers, null, {
              position: 'topleft',
              collapsed: ${isIOS ? 'true' : 'false'}
            }).addTo(map);
            
            // Contrôles de zoom repositionnés
            L.control.zoom({
              position: 'bottomright',
              zoomInTitle: ${isIOS ? "'Zoomer'":'\'Zoomer (+)\''},
              zoomOutTitle: ${isIOS ? "'Dézoomer'":'\'Dézoomer (-)\''}
            }).addTo(map);
            
            // Délai d'initialisation adapté à la plateforme
            setTimeout(() => {
              map.invalidateSize(true);
            }, ${isIOS ? '500' : '300'});
            
            // Marqueur de position de référence avec style adapté
            userLocationMarker = L.circleMarker([${initialLocation.latitude}, ${initialLocation.longitude}], {
              color: '#3B82F6',
              fillColor: '#93C5FD',
              fillOpacity: 0.8,
              radius: ${isIOS ? '10' : '8'},
              weight: ${isIOS ? '4' : '3'}
            }).addTo(map);
            
            userLocationMarker.bindPopup('📍 Votre position actuelle', {
              offset: [0, ${isIOS ? '-15' : '-10'}],
              closeButton: false
            });
            
            // Si une localisation est déjà sélectionnée, l'afficher
            if (selectedLocation) {
              showSelectedLocation(selectedLocation.latitude, selectedLocation.longitude);
            }
            
            // Événements de carte améliorés avec gestion spécifique iOS
            let touchTimeout = null;
            
            map.on('dragstart', function() {
              isDragging = true;
              dragStartTime = Date.now();
              updateCoordinatesDisplay('🔄 ${isIOS ? 'Déplacement...' : 'Déplacement en cours...'}');
            });
            
            map.on('dragend', function() {
              setTimeout(() => {
                isDragging = false;
                updateCoordinatesDisplay();
              }, ${isIOS ? '150' : '100'});
            });
            
            map.on('moveend', function() {
              updateCoordinatesDisplay();
            });
            
            map.on('zoomstart', function() {
              updateCoordinatesDisplay('🔍 ${isIOS ? 'Zoom...' : 'Zoom en cours...'}');
            });
            
            map.on('zoomend', function() {
              updateCoordinatesDisplay();
              // Forcer la mise à jour après le zoom
              setTimeout(() => map.invalidateSize(true), ${isIOS ? '200' : '100'});
            });
            
            map.on('click', handleMapClick);
            
            // Gestion spécifique des événements tactiles selon la plateforme
            map.getContainer().addEventListener('touchstart', function(e) {
              lastTouchTime = Date.now();
              ${isIOS ? `
              // iOS : gestion du touch and hold
              touchTimeout = setTimeout(() => {
                if (!isDragging) {
                  // Vibration légère sur iOS si disponible
                  if (navigator.vibrate) navigator.vibrate(50);
                }
              }, 500);
              ` : ''}
            }, { passive: true });
            
            ${isIOS ? `
            map.getContainer().addEventListener('touchend', function(e) {
              if (touchTimeout) {
                clearTimeout(touchTimeout);
                touchTimeout = null;
              }
            }, { passive: true });
            ` : ''}
            
            updateCoordinatesDisplay();
            Logger.debug('${isIOS ? 'iOS' : 'Android'} optimized map initialized');
          } catch (error) {
            Logger.error('Error initializing map:', error);
          }
        }
        
        function showSelectedLocation(lat, lng) {
          // Supprimer le marqueur précédent
          if (selectedMarker) {
            map.removeLayer(selectedMarker);
          }
          
          // Créer le nouveau marqueur avec style adapté à la plateforme
          selectedMarker = L.circleMarker([lat, lng], {
            color: 'white',
            fillColor: '#10B981',
            fillOpacity: 1,
            radius: ${isIOS ? '14' : '12'},
            weight: ${isIOS ? '5' : '4'},
            className: 'selection-pulse'
          }).addTo(map);
          
          // Popup d'information améliorée selon la plateforme
          selectedMarker.bindPopup(\`
            <div style="text-align: center; font-size: ${isIOS ? '15px' : '14px'}; padding: ${isIOS ? '8px' : '6px'};">
              <div style="font-weight: bold; color: #059669; margin-bottom: ${isIOS ? '8px' : '6px'};">
                ✅ Position confirmée
              </div>
              <div style="font-family: monospace; font-size: ${isIOS ? '12px' : '11px'}; color: #6B7280; line-height: 1.3;">
                Lat: \${lat.toFixed(6)}<br>Lng: \${lng.toFixed(6)}
              </div>
              <div style="font-size: ${isIOS ? '11px' : '10px'}; color: #9CA3AF; margin-top: ${isIOS ? '6px' : '4px'};">
                ${isIOS ? 'Glissez pour ajuster' : 'Glissez la carte pour ajuster'}
              </div>
            </div>
          \`, {
            closeButton: false,
            offset: [0, ${isIOS ? '-30' : '-25'}],
            className: 'selection-popup'
          });
          
          // Animation d'apparition avec délai adapté
          setTimeout(() => {
            if (selectedMarker) {
              selectedMarker.openPopup();
              setTimeout(() => selectedMarker.closePopup(), ${isIOS ? '4000' : '3000'});
            }
          }, ${isIOS ? '300' : '200'});
        }
        
        function handleMapClick(e) {
          const currentTime = Date.now();
          
          // Ignorer les clics trop rapides après un drag ou touch (adapté selon plateforme)
          const clickDelay = ${isIOS ? '300' : '200'};
          const touchDelay = ${isIOS ? '150' : '100'};
          
          if (isDragging || (currentTime - dragStartTime < clickDelay) || (currentTime - lastTouchTime < touchDelay)) {
            return;
          }
          
          const lat = e.latlng.lat;
          const lng = e.latlng.lng;
          
          // Afficher la nouvelle sélection
          showSelectedLocation(lat, lng);
          
          // Sauvegarder la sélection
          selectedLocation = { latitude: lat, longitude: lng };
          
          // Mettre à jour l'affichage
          updateCoordinatesDisplay();
          
          // Feedback tactile visuel adapté à la plateforme
          const clickFeedback = L.circleMarker([lat, lng], {
            color: '#8B5CF6',
            fillColor: '#A78BFA',
            fillOpacity: 0.8,
            radius: ${isIOS ? '25' : '20'},
            weight: ${isIOS ? '3' : '2'}
          }).addTo(map);
          
          setTimeout(() => map.removeLayer(clickFeedback), ${isIOS ? '600' : '500'});
          
          // Vibration sur iOS si disponible
          ${isIOS ? `
          if (navigator.vibrate) {
            navigator.vibrate(100);
          }
          ` : ''}
          
          // Envoyer à React Native
          try {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'locationSelected',
                location: selectedLocation,
                platform: '${isIOS ? 'ios' : 'android'}'
              }));
            }
          } catch (error) {
            Logger.error('Error sending message:', error);
          }
        }
        
        function updateCoordinatesDisplay(customMessage) {
          const coordsElement = document.getElementById('coordinates');
          if (!coordsElement) return;
          
          if (customMessage) {
            coordsElement.innerHTML = customMessage;
            return;
          }
          
          if (selectedLocation) {
            coordsElement.innerHTML = \`✅ <strong>Position fixée:</strong> \${selectedLocation.latitude.toFixed(5)}, \${selectedLocation.longitude.toFixed(5)}\`;
          } else {
            const center = map.getCenter();
            coordsElement.innerHTML = \`📍 Vue actuelle: \${center.lat.toFixed(5)}, \${center.lng.toFixed(5)} • Touchez pour marquer\`;
          }
        }
        
        function centerOnUser() {
          if (userLocationMarker) {
            map.setView(userLocationMarker.getLatLng(), 17, {
              animate: true,
              duration: 0.8,
              easeLinearity: 0.25
            });
            
            // Animation du marqueur
            userLocationMarker.setRadius(12);
            setTimeout(() => {
              if (userLocationMarker) userLocationMarker.setRadius(8);
            }, 400);
            
            // Popup temporaire
            userLocationMarker.openPopup();
            setTimeout(() => userLocationMarker.closePopup(), 2000);
          }
        }
        
        function resetView() {
          map.setView([${initialLocation.latitude}, ${initialLocation.longitude}], 15, {
            animate: true,
            duration: 0.8,
            easeLinearity: 0.25
          });
          updateCoordinatesDisplay();
        }
        
        // Initialiser quand le DOM est prêt
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initializeMap);
        } else {
          setTimeout(initializeMap, 150);
        }
        
        // Améliorer la gestion des événements tactiles
        let touchStarted = false;
        let touchMoved = false;
        
        document.addEventListener('touchstart', function(e) {
          if (e.target.closest('#map')) {
            touchStarted = true;
            touchMoved = false;
            e.stopPropagation();
          }
        }, { passive: false });
        
        document.addEventListener('touchmove', function(e) {
          if (e.target.closest('#map')) {
            touchMoved = true;
            e.stopPropagation();
          }
        }, { passive: false });
        
        document.addEventListener('touchend', function(e) {
          if (e.target.closest('#map')) {
            touchStarted = false;
            e.stopPropagation();
          }
        }, { passive: false });
        
        // Forcer la mise à jour de la carte régulièrement
        setInterval(() => {
          if (map && !isDragging) {
            map.invalidateSize(false);
          }
        }, 1000);
      </script>
    </body>
    </html>
  `;

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'locationSelected') {
        setCurrentSelectedLocation(data.location);
        onLocationSelected(data.location);
      }
    } catch (error) {
      Logger.error('Error parsing WebView message:', error);
    }
  };

  return (
    <View className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      {/* Header de la carte */}
      <View className="bg-purple-50 px-4 py-3 border-b border-purple-100">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-medium text-purple-700">
            🗺️ Sélection précise sur la carte
          </Text>
          {currentSelectedLocation && (
            <View className="bg-green-100 px-2 py-1 rounded-full">
              <Text className="text-xs text-green-700 font-medium">✓ Position fixée</Text>
            </View>
          )}
        </View>
        <View className="mt-2">
          <Text className="text-xs text-purple-600">
            🔄 <Text className="font-medium">Glissez</Text> pour naviguer • 
            🔍 <Text className="font-medium">Pincez</Text> pour zoomer • 
            👆 <Text className="font-medium">Touchez</Text> pour marquer
          </Text>
          <Text className="text-xs text-purple-500 mt-1">
            Utilisez les boutons 🎯 et 🏠 pour vous repérer
          </Text>
        </View>
      </View>

      {/* Carte WebView */}
      <View style={{ height: mapHeight }}>
        <WebView
          source={{ html: mapHTML }}
          style={{ height: mapHeight }}
          onMessage={handleWebViewMessage}
          {...getWebViewProps()}
          startInLoadingState={true}
          renderLoading={() => (
            <View className="flex-1 items-center justify-center bg-gray-100">
              <Text className="text-gray-600">
                {isIOS ? 'Chargement de la carte...' : 'Chargement de la carte...'}
              </Text>
            </View>
          )}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            Logger.error('WebView error: ', nativeEvent);
          }}
          mixedContentMode="compatibility"
          allowsProtectedMedia={false}
          mediaPlaybackRequiresUserAction={false}
          // Propriétés iOS spécifiques
          allowsInlineMediaPlayback={isIOS}
          bounces={isIOS}
          scrollEnabled={isIOS}
          // Propriétés Android spécifiques
          domStorageEnabled={!isIOS}
          javaScriptCanOpenWindowsAutomatically={!isIOS}
        />
      </View>

      {/* Footer avec coordonnées */}
      {currentSelectedLocation && (
        <View className="bg-green-50 px-4 py-3 border-t border-green-100">
          <Text className="text-xs text-green-700 text-center">
            📍 Coordonnées sélectionnées: {currentSelectedLocation.latitude.toFixed(6)}, {currentSelectedLocation.longitude.toFixed(6)}
          </Text>
        </View>
      )}
    </View>
  );
};
