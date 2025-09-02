import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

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

  // HTML pour la carte intégrée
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
          font-family: system-ui, -apple-system, sans-serif;
          overflow: hidden;
          touch-action: none;
          -webkit-overflow-scrolling: touch;
        }
        #map { 
          height: 300px;
          width: 100%;
          touch-action: none;
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          position: relative;
        }
        .leaflet-container {
          height: 300px !important;
          border-radius: 8px;
          touch-action: none !important;
          -webkit-touch-callout: none !important;
          -webkit-user-select: none !important;
        }
        .leaflet-container canvas,
        .leaflet-container svg {
          touch-action: none !important;
        }
        .info-bar {
          position: absolute;
          bottom: 10px;
          left: 10px;
          right: 10px;
          background: rgba(255, 255, 255, 0.95);
          border-radius: 8px;
          padding: 8px 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          z-index: 1000;
          backdrop-filter: blur(10px);
          pointer-events: none;
        }
        .coordinates {
          color: #374151;
          font-size: 11px;
          font-family: monospace;
          text-align: center;
          line-height: 1.2;
        }
        .leaflet-control-zoom {
          border: none !important;
          border-radius: 8px !important;
          box-shadow: 0 2px 10px rgba(0,0,0,0.15) !important;
          background: rgba(255, 255, 255, 0.95) !important;
        }
        .leaflet-control-zoom a {
          background: transparent !important;
          border: none !important;
          border-radius: 6px !important;
          margin: 2px !important;
          width: 40px !important;
          height: 40px !important;
          line-height: 38px !important;
          font-size: 20px !important;
          font-weight: bold !important;
          color: #6B7280 !important;
          transition: all 0.2s ease !important;
          touch-action: manipulation !important;
        }
        .leaflet-control-zoom a:hover {
          background: rgba(139, 92, 246, 0.1) !important;
          color: #8B5CF6 !important;
        }
        .leaflet-control-zoom a:active {
          background: rgba(139, 92, 246, 0.2) !important;
          transform: scale(0.95) !important;
        }
        .leaflet-control-layers {
          border-radius: 8px !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
          background: rgba(255, 255, 255, 0.95) !important;
          backdrop-filter: blur(10px) !important;
          border: none !important;
          font-size: 13px !important;
        }
        .leaflet-control-layers-toggle {
          background: rgba(255, 255, 255, 0.95) !important;
          border-radius: 6px !important;
          width: 36px !important;
          height: 36px !important;
        }
        .leaflet-control-layers-list {
          padding: 8px !important;
        }
        .leaflet-control-layers label {
          margin: 4px 0 !important;
          font-weight: 500 !important;
          display: flex !important;
          align-items: center !important;
        }
        .leaflet-control-layers input[type="radio"] {
          margin-right: 8px !important;
        }
        .map-controls {
          position: absolute;
          top: 70px;
          left: 10px;
          z-index: 1000;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .control-button {
          background: rgba(255, 255, 255, 0.95);
          border: none;
          border-radius: 8px;
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          cursor: pointer;
          font-size: 18px;
          transition: all 0.2s ease;
          backdrop-filter: blur(10px);
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .control-button:hover {
          background: rgba(139, 92, 246, 0.1);
          transform: scale(1.05);
        }
        .control-button:active {
          transform: scale(0.95);
          background: rgba(139, 92, 246, 0.2);
        }
        .leaflet-popup {
          font-family: system-ui, -apple-system, sans-serif;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 8px !important;
        }
        .selection-pulse {
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.7; }
          100% { transform: scale(1); opacity: 1; }
        }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <div class="info-bar">
        <div class="coordinates" id="coordinates">📍 Glissez pour déplacer, touchez pour sélectionner</div>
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
            // Initialiser la carte avec configuration optimisée pour mobile
            map = L.map('map', {
              center: [${initialLocation.latitude}, ${initialLocation.longitude}],
              zoom: 15,
              zoomControl: false,
              maxZoom: 19,
              minZoom: 10,
              zoomSnap: 0.25,
              zoomDelta: 0.5,
              wheelPxPerZoomLevel: 60,
              touchZoom: true,
              doubleClickZoom: true,
              scrollWheelZoom: 'center',
              boxZoom: false,
              keyboard: false,
              dragging: true,
              tap: true,
              tapTolerance: 20,
              zoomAnimation: true,
              fadeAnimation: true,
              markerZoomAnimation: true,
              inertia: true,
              inertiaDeceleration: 3000,
              inertiaMaxSpeed: 1500,
              worldCopyJump: false
            });
            
            // Ajouter les couches de tuiles avec vue satellite par défaut
            const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '© OpenStreetMap',
              maxZoom: 19,
              tileSize: 256,
              zoomOffset: 0,
              detectRetina: true,
              crossOrigin: true
            });
            
            const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
              attribution: '© Esri, DigitalGlobe, GeoEye, Earthstar, CNES/Airbus, USDA, USGS, AeroGRID, IGN',
              maxZoom: 19,
              tileSize: 256,
              zoomOffset: 0,
              detectRetina: true,
              crossOrigin: true
            });
            
            const hybridLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
              attribution: '',
              maxZoom: 19,
              tileSize: 256,
              zoomOffset: 0,
              detectRetina: true,
              crossOrigin: true,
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
              collapsed: false
            }).addTo(map);
            
            // Contrôles de zoom repositionnés
            L.control.zoom({
              position: 'bottomright',
              zoomInTitle: 'Zoomer (+)',
              zoomOutTitle: 'Dézoomer (-)'
            }).addTo(map);
            
            // Redimensionner avec délai plus long
            setTimeout(() => {
              map.invalidateSize(true);
            }, 300);
            
            // Marqueur de position de référence
            userLocationMarker = L.circleMarker([${initialLocation.latitude}, ${initialLocation.longitude}], {
              color: '#3B82F6',
              fillColor: '#93C5FD',
              fillOpacity: 0.8,
              radius: 8,
              weight: 3
            }).addTo(map);
            
            userLocationMarker.bindPopup('📍 Votre position actuelle', {
              offset: [0, -10],
              closeButton: false
            });
            
            // Si une localisation est déjà sélectionnée, l'afficher
            if (selectedLocation) {
              showSelectedLocation(selectedLocation.latitude, selectedLocation.longitude);
            }
            
            // Événements de carte améliorés
            map.on('dragstart', function() {
              isDragging = true;
              dragStartTime = Date.now();
              updateCoordinatesDisplay('🔄 Déplacement en cours...');
            });
            
            map.on('dragend', function() {
              setTimeout(() => {
                isDragging = false;
                updateCoordinatesDisplay();
              }, 100);
            });
            
            map.on('moveend', function() {
              updateCoordinatesDisplay();
            });
            
            map.on('zoomstart', function() {
              updateCoordinatesDisplay('🔍 Zoom en cours...');
            });
            
            map.on('zoomend', function() {
              updateCoordinatesDisplay();
              // Forcer la mise à jour après le zoom
              setTimeout(() => map.invalidateSize(true), 100);
            });
            
            map.on('click', handleMapClick);
            
            // Empêcher le comportement par défaut sur certains événements
            map.getContainer().addEventListener('touchstart', function(e) {
              lastTouchTime = Date.now();
            }, { passive: true });
            
            updateCoordinatesDisplay();
            console.log('Enhanced mobile map initialized');
          } catch (error) {
            console.error('Error initializing map:', error);
          }
        }
        
        function showSelectedLocation(lat, lng) {
          // Supprimer le marqueur précédent
          if (selectedMarker) {
            map.removeLayer(selectedMarker);
          }
          
          // Créer le nouveau marqueur avec meilleur design
          selectedMarker = L.circleMarker([lat, lng], {
            color: 'white',
            fillColor: '#10B981',
            fillOpacity: 1,
            radius: 12,
            weight: 4,
            className: 'selection-pulse'
          }).addTo(map);
          
          // Popup d'information améliorée
          selectedMarker.bindPopup(\`
            <div style="text-align: center; font-size: 14px; padding: 6px;">
              <div style="font-weight: bold; color: #059669; margin-bottom: 6px;">
                ✅ Position confirmée
              </div>
              <div style="font-family: monospace; font-size: 11px; color: #6B7280; line-height: 1.3;">
                Lat: \${lat.toFixed(6)}<br>Lng: \${lng.toFixed(6)}
              </div>
              <div style="font-size: 10px; color: #9CA3AF; margin-top: 4px;">
                Glissez la carte pour ajuster
              </div>
            </div>
          \`, {
            closeButton: false,
            offset: [0, -25],
            className: 'selection-popup'
          });
          
          // Animation d'apparition avec délai
          setTimeout(() => {
            if (selectedMarker) {
              selectedMarker.openPopup();
              setTimeout(() => selectedMarker.closePopup(), 3000);
            }
          }, 200);
        }
        
        function handleMapClick(e) {
          const currentTime = Date.now();
          
          // Ignorer les clics trop rapides après un drag ou touch
          if (isDragging || (currentTime - dragStartTime < 200) || (currentTime - lastTouchTime < 100)) {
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
          
          // Feedback tactile visuel
          const clickFeedback = L.circleMarker([lat, lng], {
            color: '#8B5CF6',
            fillColor: '#A78BFA',
            fillOpacity: 0.8,
            radius: 20,
            weight: 2
          }).addTo(map);
          
          setTimeout(() => map.removeLayer(clickFeedback), 500);
          
          // Envoyer à React Native
          try {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'locationSelected',
                location: selectedLocation
              }));
            }
          } catch (error) {
            console.error('Error sending message:', error);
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
      console.error('Error parsing WebView message:', error);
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
      <View style={{ height: 300 }}>
        <WebView
          source={{ html: mapHTML }}
          style={{ height: 300 }}
          onMessage={handleWebViewMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          scrollEnabled={true}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          startInLoadingState={true}
          scalesPageToFit={false}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          nestedScrollEnabled={true}
          onShouldStartLoadWithRequest={() => true}
          originWhitelist={['*']}
          mixedContentMode="compatibility"
          renderLoading={() => (
            <View className="h-full items-center justify-center bg-gray-100">
              <Text className="text-gray-600 text-sm">Chargement de la carte interactive...</Text>
            </View>
          )}
          onLoadEnd={() => {
            // Force la mise à jour de la taille après le chargement
            setTimeout(() => {
              // Aucune action spécifique nécessaire, la carte se redimensionne automatiquement
            }, 500);
          }}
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
