import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import database from '../services/database';
import beaconService from '../services/BeaconService';
import Colors from '../theme/Colors';


export interface Vehicle {
  id: string;
  nom: string;
  immatriculation?: string;
  taux_remboursement: number;
  co2?: number;
  favori: boolean;
  compte_id: string;
   bluetooth_id?: string;
}

interface VehicleScreenProps {
  onAddVehicle: () => void;
  onBeacon: (vehicleId?: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  
}

const VehicleScreen: React.FC<VehicleScreenProps> = ({
  onAddVehicle,
  onBeacon,
  onEdit,
  onDelete,
  onToggleFavorite,
}) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const MOCK_USER_ID = "user-001"; // À remplacer par le vrai compte connecté

  // Charger les véhicules au montage
  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const data = await database.getVehicles(MOCK_USER_ID);
    setVehicles(data as Vehicle[]);
    } catch (error) {
      console.error('Erreur chargement véhicules:', error);
      Alert.alert('Erreur', 'Impossible de charger les véhicules');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer ce véhicule ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.deleteVehicle(id);
              setVehicles(vehicles.filter(v => v.id !== id));
              Alert.alert('Succès', 'Véhicule supprimé');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  const handleToggleFavorite = async (id: string, current: boolean) => {
    try {
      await database.toggleFavorite(id, !current);
      setVehicles(vehicles.map(v => 
        v.id === id ? { ...v, favori: !current } : v
      ));
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour');
    }
  };

  const renderItem = ({ item }: { item: Vehicle }) => (
    <View style={styles.card}>
      {/* Favorite star */}
      {item.favori === true && (
        <View style={styles.favBadge}>
          <Ionicons name="star" size={14} color="#f0a500" />
        </View>
      )}
      {/* Top row */}
      <View style={styles.cardTop}>
        <View style={styles.carIcon}>
          <MaterialCommunityIcons name="car-outline" size={22} color="#555" />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardName}>{item.nom}</Text>
          <Text style={styles.cardPlate}>{item.immatriculation || 'Non renseignée'}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badgeGray}>
              <Text style={styles.badgeGrayText}>{item.taux_remboursement} €/km</Text>
            </View>
            {typeof item.co2 === 'number' && (
          <View style={styles.badgeGreen}>
            <Text style={styles.badgeGreenText}>CO₂ {item.co2}g</Text>
          </View>
        )}
          </View>
        </View>
      </View>

      {/* Bottom row */}
      <View style={styles.cardFooter}>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={15} color="#888" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(item.id)}>
            <Ionicons name="pencil-outline" size={15} color="#888" />
          </TouchableOpacity>
        </View>
        <View style={styles.footerRight}>
         <TouchableOpacity onPress={() => handleToggleFavorite(item.id, item.favori)}>
          <Ionicons
            name={item.favori ? 'star' : 'star-outline'}
            size={18}
            color={item.favori ? '#f0a500' : '#ccc'}
          />
        </TouchableOpacity>
        
        {/*  Icône Bluetooth cliquable pour appairer CE véhicule */}
        <TouchableOpacity 
          onPress={() => onBeacon(item.id)}
          style={{ padding: 4 }}
        >
          <Ionicons 
            name="bluetooth" 
            size={18} 
            color={item.bluetooth_id ? '#2d8a45' : '#ccc'} // Vert si déjà appairé
          />
        </TouchableOpacity>
        </View>
        <TouchableOpacity 
          style={[styles.btn, styles.btnBeacon]} 
          onPress={() => Alert.alert('ℹ️ Info', 'Cliquez sur l\'icône 📡 à côté d\'un véhicule pour l\'appairer')}
        >
          <Ionicons name="radio-outline" size={17} color="#444" />
          <Text style={styles.btnBeaconText}>Appairer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#2d8a45" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mes véhicules</Text>
        <Text style={styles.count}>
  {`${vehicles.length} véhicule${vehicles.length > 1 ? 's' : ''}`}
</Text>
      </View>

      {vehicles.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="car-off" size={60} color="#ccc" />
          <Text style={styles.emptyTitle}>Aucun véhicule</Text>
          <Text style={styles.emptySubtitle}>Ajoutez votre premier véhicule pour commencer</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={onAddVehicle}>
            <Text style={styles.emptyBtnText}>+ Ajouter un véhicule</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={vehicles}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Bottom buttons */}
      <View style={styles.bottom}>
        <TouchableOpacity style={[styles.btn, styles.btnBeacon]} onPress={onBeacon}>
          <Ionicons name="radio-outline" size={17} color="#444" />
          <Text style={styles.btnBeaconText}>Beacon</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnAdd]} onPress={onAddVehicle}>
          <Ionicons name="add-circle-outline" size={17} color="#fff" />
          <Text style={styles.btnAddText}>Ajouter</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default VehicleScreen;

/* ─────────────────────────── Styles ─────────────────────────── */

const GREEN = '#2d8a45';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#888' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f4f4f2',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#111', letterSpacing: -0.4 },
  count: { fontSize: 12, fontWeight: '600', color: '#bbb' },

  list: { padding: 16, paddingBottom: 100, gap: 10 },

  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  emptySubtitle: { fontSize: 14, color: '#888', textAlign: 'center' },
  emptyBtn: {
    backgroundColor: GREEN,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },

  card: {
    backgroundColor: '#f8f8f6',
    borderRadius: 16,
    padding: 14,
    position: 'relative',
  },
  favBadge: { position: 'absolute', top: 13, right: 13 },

  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginBottom: 12 },
  carIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ececea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '600', color: '#111', marginBottom: 2 },
  cardPlate: { fontSize: 12, color: '#aaa', fontWeight: '500', letterSpacing: 0.4, marginBottom: 6 },
  badgeRow: { flexDirection: 'row', gap: 6 },
  badgeGray: {
    backgroundColor: '#ececea',
    borderRadius: 99,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  badgeGrayText: { fontSize: 11, fontWeight: '600', color: '#666' },
  badgeGreen: {
    backgroundColor: '#e8f5ec',
    borderRadius: 99,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  badgeGreenText: { fontSize: 11, fontWeight: '600', color: GREEN },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ececea',
  },
  actionRow: { flexDirection: 'row', gap: 6 },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e8e8e4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRight: { flexDirection: 'row', gap: 12, alignItems: 'center' },

  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingBottom: 28,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f4f4f2',
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
  },
  btnBeacon: { backgroundColor: '#ececea' },
  btnAdd: { backgroundColor: Colors.primary },
  btnBeaconText: { fontSize: 14, fontWeight: '600', color: '#444' },
  btnAddText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});