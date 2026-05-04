import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
  ScrollView,
} from 'react-native';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../theme/Colors';

interface TripSummaryScreenProps {
  distance: number;
  duration: number;
  tripPositions: { latitude: number; longitude: number }[];
  onStartNewTrip: () => void;
  onBackToHome: () => void;
}

const TripSummaryScreen: React.FC<TripSummaryScreenProps> = ({
  distance,
  duration,
  tripPositions,
  onStartNewTrip,
  onBackToHome,
}) => {
  const [showMap, setShowMap] = useState(false);
  const mapRef = React.useRef<MapView>(null);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}h ${m}min ${s}s`;
    }
    return `${m}min ${s}s`;
  };

  const fitMapToRoute = () => {
    if (mapRef.current && tripPositions.length > 0) {
      mapRef.current.fitToCoordinates(tripPositions, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={48} color={Colors.primary} />
          </View>
          <Text style={styles.title}>Fin du trajet !</Text>
          <Text style={styles.subtitle}>
            Vous avez parcouru {distance.toFixed(2)} km
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Ionicons name="speedometer-outline" size={24} color={Colors.primary} />
            <Text style={styles.statValue}>{distance.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Kilomètres</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="time-outline" size={24} color={Colors.primary} />
            <Text style={styles.statValue}>{formatTime(duration)}</Text>
            <Text style={styles.statLabel}>Durée</Text>
          </View>
          <View style={styles.statBox}>
            <Ionicons name="navigate-outline" size={24} color={Colors.primary} />
            <Text style={styles.statValue}>{tripPositions.length}</Text>
            <Text style={styles.statLabel}>Points GPS</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.mapBtn}
            onPress={() => {
              setShowMap(true);
              setTimeout(fitMapToRoute, 100);
            }}
          >
            <Ionicons name="map-outline" size={20} color="#fff" />
            <Text style={styles.mapBtnText}>Afficher mon trajet</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.homeBtn} onPress={onBackToHome}>
            <Ionicons name="home-outline" size={20} color={Colors.primary} />
            <Text style={[styles.homeBtnText, { color: Colors.primary }]}>
              Retour à l'accueil
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.newTripBtn} onPress={onStartNewTrip}>
            <Ionicons name="play-circle-outline" size={24} color="#fff" />
            <Text style={styles.newTripBtnText}>Nouveau trajet</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal Carte */}
      <Modal
        visible={showMap}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMap(false)}
      >
        <View style={styles.mapModal}>
          <View style={styles.mapHeader}>
            <TouchableOpacity onPress={() => setShowMap(false)}>
              <Ionicons name="close-circle" size={32} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.mapTitle}>Mon trajet</Text>
            <View style={{ width: 32 }} />
          </View>

          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={{
              latitude: tripPositions[0]?.latitude || 48.8566,
              longitude: tripPositions[0]?.longitude || 2.3522,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
          >
            {tripPositions[0] && (
              <Marker coordinate={tripPositions[0]} title="Départ" pinColor="green" />
            )}
            {tripPositions[tripPositions.length - 1] && tripPositions.length > 1 && (
              <Marker
                coordinate={tripPositions[tripPositions.length - 1]}
                title="Arrivée"
                pinColor="red"
              />
            )}
            {tripPositions.length > 1 && (
              <Polyline
                coordinates={tripPositions}
                strokeColor={Colors.primary}
                strokeWidth={4}
                geodesic
              />
            )}
          </MapView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default TripSummaryScreen;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 24, alignItems: 'center' },
  
  header: { alignItems: 'center', marginBottom: 40 },
  successIcon: { marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '700', color: '#111', marginBottom: 8 },
  subtitle: { fontSize: 18, color: '#666', textAlign: 'center' },
  
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 40,
  },
  statBox: { alignItems: 'center', padding: 16 },
  statValue: { fontSize: 24, fontWeight: '700', color: Colors.primary, marginTop: 8 },
  statLabel: { fontSize: 12, color: '#888', marginTop: 4 },
  
  actions: { width: '100%', gap: 12 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#111',
    paddingVertical: 16,
    borderRadius: 14,
  },
  mapBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  
  homeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#f0f0f0',
    paddingVertical: 16,
    borderRadius: 14,
  },
  homeBtnText: { fontSize: 16, fontWeight: '600' },
  
  newTripBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    borderRadius: 14,
    marginTop: 8,
  },
  newTripBtnText: { fontSize: 18, fontWeight: '700', color: '#fff' },
  
  // Modal
  mapModal: { flex: 1, backgroundColor: '#000' },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.8)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  mapTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  map: { flex: 1 },
});