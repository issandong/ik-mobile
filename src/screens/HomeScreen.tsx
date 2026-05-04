import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Colors from '../theme/Colors';
import database from '../services/database';

interface Vehicle {
  id: string;
  nom: string;
  immatriculation?: string;
}

interface Destination {
  id: string;
  nom: string;
  adresse?: string;
}

interface HomeScreenProps {
  onStartTrip: (vehicleId: string, destinationId?: string, comment?: string) => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ onStartTrip }) => {
  const [comment, setComment] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDestinationModal, setShowDestinationModal] = useState(false);
  
  const MOCK_USER_ID = 'user-001';

  // Charger véhicules et destinations au montage
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [vehData, destData] = await Promise.all([
        database.getVehicles(MOCK_USER_ID),
        database.getDestinations(MOCK_USER_ID),
      ]);
      
      // Mapping simplifié pour l'interface
      setVehicles(vehData.map((v: any) => ({
        id: v.id,
        nom: v.nom,
        immatriculation: v.immatriculation,
      })));
      
      setDestinations(destData.map((d: any) => ({
        id: d.id,
        nom: d.nom,
        adresse: d.adresse,
      })));
      
      // Sélection automatique du premier véhicule si disponible
      if (vehData.length > 0 && !selectedVehicle) {
        setSelectedVehicle({
          id: vehData[0].id,
          nom: vehData[0].nom,
          immatriculation: vehData[0].immatriculation,
        });
      }
    } catch (error) {
      console.error('Erreur chargement données:', error);
    }
  };

  const handleStartTrip = () => {
    if (!selectedVehicle) {
      Alert.alert(
        'Véhicule requis',
        'Veuillez sélectionner un véhicule avant de démarrer un trajet.',
        [{ text: 'OK', onPress: () => setShowVehicleModal(true) }]
      );
      return;
    }
    
    onStartTrip(
      selectedVehicle.id,
      selectedDestination?.id,
      comment || undefined
    );
  };

  const renderVehicleItem = ({ item }: { item: Vehicle }) => (
    <TouchableOpacity
      style={[
        styles.modalItem,
        selectedVehicle?.id === item.id && styles.modalItemSelected,
      ]}
      onPress={() => {
        setSelectedVehicle(item);
        setShowVehicleModal(false);
      }}
    >
      <View style={styles.modalItemLeft}>
        <MaterialCommunityIcons name="car-outline" size={20} color="#555" />
        <View>
          <Text style={styles.modalItemName}>{item.nom}</Text>
          {item.immatriculation && (
            <Text style={styles.modalItemSub}>{item.immatriculation}</Text>
          )}
        </View>
      </View>
      {selectedVehicle?.id === item.id && (
        <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
      )}
    </TouchableOpacity>
  );

  const renderDestinationItem = ({ item }: { item: Destination }) => {
    const config = DEST_CONFIG[item.nom] ?? DEFAULT_CONFIG;
    
    return (
      <TouchableOpacity
        style={[
          styles.modalItem,
          selectedDestination?.id === item.id && styles.modalItemSelected,
        ]}
        onPress={() => {
          setSelectedDestination(item);
          setShowDestinationModal(false);
        }}
      >
        <View style={styles.modalItemLeft}>
          <View style={[styles.modalItemIcon, { backgroundColor: config.bg }]}>
            <Ionicons name={config.icon} size={16} color={config.color} />
          </View>
          <View>
            <Text style={styles.modalItemName}>{item.nom}</Text>
            {item.adresse && (
              <Text style={styles.modalItemSub}>{item.adresse}</Text>
            )}
          </View>
        </View>
        {selectedDestination?.id === item.id && (
          <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
        )}
      </TouchableOpacity>
    );
  };

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Bonjour 👋</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>JD</Text>
          </View>
        </View>

        {/* ── Vehicle section ── */}
        <Text style={styles.sectionLabel}>Véhicule *</Text>
        
        {selectedVehicle ? (
          <TouchableOpacity 
            style={styles.cardFieldSelected} 
            onPress={() => setShowVehicleModal(true)}
            activeOpacity={0.75}
          >
            <View style={[styles.fieldIcon, styles.iconGreen]}>
              <MaterialCommunityIcons name="car-outline" size={18} color={Colors.primary} />
            </View>
            <View style={styles.fieldContent}>
              <Text style={styles.fieldLabel}>Véhicule sélectionné</Text>
              <Text style={styles.fieldValue}>{selectedVehicle.nom}</Text>
              {selectedVehicle.immatriculation && (
                <Text style={styles.fieldSub}>{selectedVehicle.immatriculation}</Text>
              )}
            </View>
            <Ionicons name="chevron-down" size={18} color="#ccc" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.addVehicleBtn} 
            onPress={() => setShowVehicleModal(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="add-circle-outline" size={18} color={Colors.textSecondary} />
            <Text style={styles.addVehicleText}>Sélectionner un véhicule</Text>
            <Text style={styles.requiredBadge}>Requis</Text>
          </TouchableOpacity>
        )}

        {/* ── Trip section ── */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Trajet</Text>

        {/* Destination field */}
        <TouchableOpacity 
          style={styles.cardField} 
          onPress={() => setShowDestinationModal(true)}
          activeOpacity={0.75}
        >
          <View style={[styles.fieldIcon, styles.iconBlue]}>
            <Ionicons name="location" size={16} color="#4a7cdc" />
          </View>
          <View style={styles.fieldContent}>
            <Text style={styles.fieldLabel}>Destination</Text>
            <Text style={selectedDestination ? styles.fieldValue : styles.fieldPlaceholder}>
              {selectedDestination?.nom || 'Choisir une destination'}
            </Text>
            {selectedDestination?.adresse && (
              <Text style={styles.fieldSub}>{selectedDestination.adresse}</Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={18} color="#ccc" />
        </TouchableOpacity>

        {/* Comment field */}
        <View style={styles.cardField}>
          <View style={[styles.fieldIcon, styles.iconGray]}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="#888" />
          </View>
          <View style={styles.fieldContent}>
            <Text style={styles.fieldLabel}>Commentaire</Text>
            <TextInput
              style={styles.inlineInput}
              placeholder="Ajouter une note..."
              placeholderTextColor="#bbb"
              value={comment}
              onChangeText={setComment}
            />
          </View>
        </View>

        {/* ── Start button ── */}
        <View style={styles.startBtnArea}>
          <TouchableOpacity
            style={[
              styles.startBtn,
              !selectedVehicle && styles.startBtnDisabled,
            ]}
            activeOpacity={selectedVehicle ? 0.88 : 1}
            onPress={handleStartTrip}
            disabled={!selectedVehicle}
          >
            <View>
              <Text style={styles.startBtnTitle}>C'est parti !</Text>
              <Text style={styles.startBtnSub}>
                {selectedVehicle 
                  ? 'Démarrer l\'enregistrement' 
                  : 'Sélectionnez un véhicule d\'abord'}
              </Text>
            </View>
            <View style={[
              styles.playCircle,
              !selectedVehicle && styles.playCircleDisabled,
            ]}>
              <Ionicons 
                name={selectedVehicle ? "play" : "lock-closed"} 
                size={26} 
                color="#fff" 
                style={{ marginLeft: 3 }} 
              />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ── Modal Sélection Véhicule ── */}
      <Modal
        visible={showVehicleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVehicleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sélectionner un véhicule</Text>
              <TouchableOpacity onPress={() => setShowVehicleModal(false)}>
                <Ionicons name="close-circle-outline" size={28} color="#888" />
              </TouchableOpacity>
            </View>
            
            {vehicles.length === 0 ? (
              <View style={styles.modalEmpty}>
                <MaterialCommunityIcons name="car-off" size={48} color="#ccc" />
                <Text style={styles.modalEmptyText}>Aucun véhicule configuré</Text>
                <Text style={styles.modalEmptySub}>Ajoutez un véhicule depuis l'onglet "Véhicule"</Text>
              </View>
            ) : (
              <FlatList
                data={vehicles}
                renderItem={renderVehicleItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.modalList}
              />
            )}
            
            <TouchableOpacity 
              style={styles.modalAddBtn}
              onPress={() => {
                setShowVehicleModal(false);
                // Ici tu pourrais naviguer vers l'écran d'ajout de véhicule
                Alert.alert('Info', 'Ajoutez un véhicule depuis l\'onglet "Véhicule"');
              }}
            >
              <Ionicons name="add-circle-outline" size={18} color="#fff" />
              <Text style={styles.modalAddBtnText}>Ajouter un véhicule</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Modal Sélection Destination ── */}
      <Modal
        visible={showDestinationModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDestinationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sélectionner une destination</Text>
              <TouchableOpacity onPress={() => setShowDestinationModal(false)}>
                <Ionicons name="close-circle-outline" size={28} color="#888" />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={destinations}
              renderItem={renderDestinationItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.modalList}
            />
            
            <TouchableOpacity 
              style={styles.modalAddBtn}
              onPress={() => {
                setShowDestinationModal(false);
                Alert.alert('Info', 'Ajoutez une destination depuis l\'onglet "Destination"');
              }}
            >
              <Ionicons name="add-circle-outline" size={18} color="#fff" />
              <Text style={styles.modalAddBtnText}>Ajouter une destination</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Config pour les icônes de destination
const DEST_CONFIG: Record<string, { icon: keyof typeof Ionicons.glyphMap; bg: string; color: string }> = {
  Domicile:    { icon: 'home-outline',     bg: '#e8f5ec', color: '#2d8a45' },
  Travail:     { icon: 'briefcase-outline', bg: '#e8f0fb', color: '#4a7cdc' },
  Fournisseur: { icon: 'cube-outline',      bg: '#fde8e4', color: '#d85a30' },
  Client:      { icon: 'person-outline',    bg: '#f0e8fb', color: '#7c4adc' },
};
const DEFAULT_CONFIG = { icon: 'location-outline' as keyof typeof Ionicons.glyphMap, bg: '#ececea', color: '#888' };

export default HomeScreen;

/* ─────────────────────────── Styles ─────────────────────────── */

const GREEN = '#2d8a45';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 24, paddingBottom: 40 },

  /* Header */
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
  },
  greeting: { fontSize: 28, fontWeight: '700', color: '#111', letterSpacing: -0.5 },
  date: { fontSize: 13, color: '#999', marginTop: 2 },
  avatarCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#e8f5ec', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '600', color: GREEN },

  /* Section label */
  sectionLabel: {
    fontSize: 11, fontWeight: '600', letterSpacing: 0.8,
    textTransform: 'uppercase', color: '#aaa', marginBottom: 10,
  },

  /* Vehicle selection */
  addVehicleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1.5, borderColor: '#e0e0dc', borderStyle: 'dashed',
    borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16,
    marginBottom: 10,
  },
  addVehicleText: { fontSize: 14, fontWeight: '500', color: '#888', flex: 1 },
  requiredBadge: {
    fontSize: 10, fontWeight: '600', color: '#ff9500',
    backgroundColor: '#fff3cd', paddingVertical: 3, paddingHorizontal: 8,
    borderRadius: 6,
  },
  cardFieldSelected: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#e8f5ec', borderRadius: 14,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.primary,
  },

  /* Card fields */
  cardField: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#f8f8f6', borderRadius: 14,
    padding: 14, marginBottom: 10, borderWidth: 1, borderColor: 'transparent',
  },
  fieldIcon: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  iconGreen: { backgroundColor: '#e8f5ec' },
  iconBlue: { backgroundColor: '#e8f0fb' },
  iconGray: { backgroundColor: '#ececea' },
  fieldContent: { flex: 1 },
  fieldLabel: { fontSize: 11, color: '#aaa', fontWeight: '500', marginBottom: 2 },
  fieldPlaceholder: { fontSize: 15, color: '#bbb', fontWeight: '400' },
  fieldValue: { fontSize: 15, color: '#111', fontWeight: '500' },
  fieldSub: { fontSize: 12, color: '#888', marginTop: 1 },
  inlineInput: { fontSize: 15, color: '#111', padding: 0, margin: 0 },

  /* Start button */
  startBtnArea: { marginTop: 24 },
  startBtn: {
    backgroundColor: Colors.primary, borderRadius: 20,
    paddingVertical: 22, paddingHorizontal: 24,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  startBtnDisabled: { backgroundColor: '#ccc' },
  startBtnTitle: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  startBtnSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  playCircle: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  playCircleDisabled: { borderColor: 'rgba(0,0,0,0.1)', backgroundColor: 'rgba(0,0,0,0.1)' },

  /* Modals */
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: '80%', paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  modalList: { padding: 16 },
  modalItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, borderRadius: 12, marginBottom: 8,
    backgroundColor: '#f8f8f6',
  },
  modalItemSelected: { borderWidth: 2, borderColor: Colors.primary, backgroundColor: '#e8f5ec' },
  modalItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  modalItemIcon: {
    width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
  },
  modalItemName: { fontSize: 15, fontWeight: '500', color: '#111' },
  modalItemSub: { fontSize: 12, color: '#888', marginTop: 2 },
  modalEmpty: {
    padding: 32, alignItems: 'center', gap: 12,
  },
  modalEmptyText: { fontSize: 16, fontWeight: '500', color: '#111' },
  modalEmptySub: { fontSize: 13, color: '#888', textAlign: 'center' },
  modalAddBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    margin: 16, paddingVertical: 14, borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  modalAddBtnText: { fontSize: 14, fontWeight: '600', color: '#111' },
});