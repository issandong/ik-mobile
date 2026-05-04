import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
} from 'react-native';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import Colors from '../theme/Colors';

interface Position {
  latitude: number;
  longitude: number;
  horodatage: Date;
}

interface TripMapModalProps {
  visible: boolean;
  onClose: () => void;
  trip: {
    id: string;
    destination: string;
    vehicle: string;
    distance: number;
    date: Date;
    positions: Position[];
  };
}

const TripMapModal: React.FC<TripMapModalProps> = ({ visible, onClose, trip }) => {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (visible && trip.positions.length > 0) {
      setTimeout(() => {
        fitMapToRoute();
      }, 100);
    }
  }, [visible, trip.positions]);

  const fitMapToRoute = () => {
    if (mapRef.current && trip.positions.length > 0) {
      mapRef.current.fitToCoordinates(
        trip.positions.map(p => ({
          latitude: p.latitude,
          longitude: p.longitude,
        })),
        {
          edgePadding: { top: 100, right: 50, bottom: 150, left: 50 },
          animated: true,
        }
      );
    }
  };

  const formatTime = (date: Date) => {
    return format(date, 'HH:mm');
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalContainer}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close-circle" size={32} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Trajet du {format(trip.date, 'dd/MM/yyyy')}</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Carte */}
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: trip.positions[0]?.latitude || 48.8566,
            longitude: trip.positions[0]?.longitude || 2.3522,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={false}
          showsMyLocationButton={true}
        >
          {/* Marqueur Départ */}
          {trip.positions[0] && (
            <Marker
              coordinate={{
                latitude: trip.positions[0].latitude,
                longitude: trip.positions[0].longitude,
              }}
              title="Départ"
              description={formatTime(trip.positions[0].horodatage)}
              pinColor="green"
            />
          )}

          {/* Marqueur Arrivée */}
          {trip.positions[trip.positions.length - 1] && trip.positions.length > 1 && (
            <Marker
              coordinate={{
                latitude: trip.positions[trip.positions.length - 1].latitude,
                longitude: trip.positions[trip.positions.length - 1].longitude,
              }}
              title="Arrivée"
              description={`${trip.destination} - ${formatTime(trip.positions[trip.positions.length - 1].horodatage)}`}
              pinColor="red"
            />
          )}

          {/* Ligne du trajet */}
          {trip.positions.length > 1 && (
            <Polyline
              coordinates={trip.positions.map(p => ({
                latitude: p.latitude,
                longitude: p.longitude,
              }))}
              strokeColor={Colors.primary}
              strokeWidth={4}
              geodesic
            />
          )}
        </MapView>

        {/* Infos flottantes */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="location" size={16} color={Colors.primary} />
              <Text style={styles.infoLabel}>{trip.destination}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="navigate" size={16} color={Colors.primary} />
              <Text style={styles.infoValue}>{trip.distance.toFixed(1)} km</Text>
            </View>
          </View>
          
          {trip.positions.length > 0 && (
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons name="time" size={16} color="#888" />
                <Text style={styles.infoSub}>
                  {formatTime(trip.positions[0].horodatage)} - {formatTime(trip.positions[trip.positions.length - 1].horodatage)}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Bouton recentrer */}
        <TouchableOpacity style={styles.recenterBtn} onPress={fitMapToRoute}>
          <Ionicons name="locate" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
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
  closeBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  map: {
    flex: 1,
  },
  infoCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  infoSub: {
    fontSize: 12,
    color: '#888',
  },
  recenterBtn: {
    position: 'absolute',
    bottom: 140,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
});

export default TripMapModal;