import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Alert, ActivityIndicator, Modal, FlatList, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import database from '../services/database';
import Colors from '../theme/Colors';

interface Vehicle {
  id: string;
  nom: string;
  immatriculation?: string;
}

interface Destination {
  id: string;
  nom: string;
  adresse?: string;
  latitude?: number;
  longitude?: number;
}

interface TripFormScreenProps {
  tripId?: string;
  onBack: () => void;
  onSave: () => void;
}

const TripFormScreen: React.FC<TripFormScreenProps> = ({ tripId, onBack, onSave }) => {
  const insets = useSafeAreaInsets(); //  Hook pour les zones sécurisées
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [comment, setComment] = useState('');
  const [distance, setDistance] = useState('');
  const [dateString, setDateString] = useState('');
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDestinationModal, setShowDestinationModal] = useState(false);
  
  const MOCK_USER_ID = 'user-001';
  const isEditMode = !!tripId;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [vehData, destData] = await Promise.all([
        database.getVehicles(MOCK_USER_ID),
        database.getDestinations(MOCK_USER_ID),
      ]);
      
      setVehicles(vehData.map((v: any) => ({ id: v.id, nom: v.nom, immatriculation: v.immatriculation })));
      setDestinations(destData.map((d: any) => ({ id: d.id, nom: d.nom, adresse: d.adresse, latitude: d.latitude, longitude: d.longitude })));
      
      if (isEditMode && tripId) {
        const trip = await database.getTripWithDetails(tripId);
        if (trip) {
          setComment(trip.comment || '');
          setDistance(trip.distance.toString());
          setDateString(trip.date ? trip.date.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
          
          if (trip.vehicle && trip.vehicle !== 'Non spécifié') {
            const vehicle = vehData.find((v: any) => v.nom === trip.vehicle);
            if (vehicle) setSelectedVehicle({ id: vehicle.id, nom: vehicle.nom, immatriculation: vehicle.immatriculation });
          }
          if (trip.destination && trip.destination !== 'Inconnu') {
            const dest = destData.find((d: any) => d.nom === trip.destination);
            if (dest) setSelectedDestination({ id: dest.id, nom: dest.nom, adresse: dest.adresse, latitude: dest.latitude, longitude: dest.longitude });
          }
        }
      } else {
        setDateString(new Date().toISOString().slice(0, 10));
        setDistance('0');
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
      Alert.alert('Erreur', 'Impossible de charger les données');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedVehicle) {
      Alert.alert('Erreur', 'Veuillez sélectionner un véhicule');
      return;
    }
    if (!distance || parseFloat(distance) < 0) {
      Alert.alert('Erreur', 'Distance invalide');
      return;
    }

    setSaving(true);
    try {
      const tripData = {
        compteId: MOCK_USER_ID,
        vehicleId: selectedVehicle.id,
        destinationId: selectedDestination?.id,
        commentaire: comment,
      };

      if (isEditMode) {
        await database.updateTrip(tripId!, {
          vehicleId: selectedVehicle.id,
          destinationId: selectedDestination?.id,
          commentaire: comment,
          distance_km: parseFloat(distance),
        });
        Alert.alert('Succès', 'Trajet mis à jour');
      } else {
        const newTripId = await database.createTrip(tripData);
        await database.endTrip(newTripId, parseFloat(distance));
        
        if (selectedDestination?.latitude && selectedDestination?.longitude) {
          await database.savePosition(newTripId, selectedDestination.latitude, selectedDestination.longitude);
        }
        
        Alert.alert('Succès', 'Nouveau trajet ajouté');
      }
      onSave();
    } catch (error: any) {
      console.error('Erreur sauvegarde:', error);
      Alert.alert('Erreur', `Impossible de sauvegarder : ${error?.message || 'Erreur inconnue'}`);
    } finally {
      setSaving(false);
    }
  };

  // --- Composants de rendu modaux (extraits pour lisibilité) ---
  const renderVehicleItem = ({ item }: { item: Vehicle }) => (
    <TouchableOpacity 
      style={[styles.modalItem, selectedVehicle?.id === item.id && styles.modalItemSelected]} 
      onPress={() => { setSelectedVehicle(item); setShowVehicleModal(false); }}
    >
      <View style={styles.modalItemLeft}>
        <MaterialCommunityIcons name="car-outline" size={20} color="#555" />
        <View>
          <Text style={styles.modalItemName}>{item.nom}</Text>
          {item.immatriculation && <Text style={styles.modalItemSub}>{item.immatriculation}</Text>}
        </View>
      </View>
      {selectedVehicle?.id === item.id && <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />}
    </TouchableOpacity>
  );

  const renderDestinationItem = ({ item }: { item: Destination }) => (
    <TouchableOpacity 
      style={[styles.modalItem, selectedDestination?.id === item.id && styles.modalItemSelected]} 
      onPress={() => { setSelectedDestination(item); setShowDestinationModal(false); }}
    >
      <View style={styles.modalItemLeft}>
        <Ionicons name="location-outline" size={20} color="#555" />
        <View>
          <Text style={styles.modalItemName}>{item.nom}</Text>
          {item.adresse && <Text style={styles.modalItemSub}>{item.adresse}</Text>}
        </View>
      </View>
      {selectedDestination?.id === item.id && <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: '#fff' }]}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={[
            styles.form, 
            { 
              paddingTop: 20 + insets.top,      //  Espace pour status bar
              paddingBottom: 20 + insets.bottom  //  Espace pour nav bar
            }
          ]} 
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack}>
              <Ionicons name="arrow-back" size={24} color={Colors.textMain} />
            </TouchableOpacity>
            <Text style={styles.title}>{isEditMode ? 'Modifier' : 'Nouveau'} trajet</Text>
            <View style={{ width: 60 }} />
          </View>

          {/* Date */}
          <View style={styles.field}>
            <Text style={styles.label}>Date du trajet</Text>
            <TextInput 
              style={styles.input} 
              value={dateString} 
              onChangeText={setDateString} 
              placeholder="AAAA-MM-JJ" 
            />
            <Text style={styles.hint}>Format : AAAA-MM-JJ</Text>
          </View>

          {/* Véhicule */}
          <View style={styles.field}>
            <Text style={styles.label}>Véhicule *</Text>
            {selectedVehicle ? (
              <TouchableOpacity style={styles.cardFieldSelected} onPress={() => setShowVehicleModal(true)}>
                <MaterialCommunityIcons name="car-outline" size={18} color={Colors.primary} />
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldValue}>{selectedVehicle.nom}</Text>
                  {selectedVehicle.immatriculation && <Text style={styles.fieldSub}>{selectedVehicle.immatriculation}</Text>}
                </View>
                <Ionicons name="chevron-down" size={18} color="#ccc" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.cardField} onPress={() => setShowVehicleModal(true)}>
                <Text style={styles.placeholder}>Sélectionner un véhicule</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Destination */}
          <View style={styles.field}>
            <Text style={styles.label}>Destination</Text>
            {selectedDestination ? (
              <TouchableOpacity style={styles.cardFieldSelected} onPress={() => setShowDestinationModal(true)}>
                <Ionicons name="location-outline" size={18} color={Colors.primary} />
                <View style={styles.fieldContent}>
                  <Text style={styles.fieldValue}>{selectedDestination.nom}</Text>
                  {selectedDestination.adresse && <Text style={styles.fieldSub}>{selectedDestination.adresse}</Text>}
                </View>
                <Ionicons name="chevron-down" size={18} color="#ccc" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.cardField} onPress={() => setShowDestinationModal(true)}>
                <Text style={styles.placeholder}>Sélectionner une destination</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Distance */}
          <View style={styles.field}>
            <Text style={styles.label}>Distance (km) *</Text>
            <TextInput 
              style={styles.input} 
              value={distance} 
              onChangeText={setDistance} 
              placeholder="0.0" 
              keyboardType="decimal-pad" 
            />
          </View>

          {/* Commentaire */}
          <View style={styles.field}>
            <Text style={styles.label}>Commentaire</Text>
            <TextInput 
              style={[styles.input, styles.textArea]} 
              value={comment} 
              onChangeText={setComment} 
              placeholder="Ajouter un commentaire..." 
              multiline 
              numberOfLines={4} 
            />
          </View>
        </ScrollView>

        {/* Bouton Sauvegarder - Positionné comme VehicleFormScreen */}
        <View style={[
          styles.footer,
          { 
            paddingBottom: 16 + insets.bottom, // Espace sécurisé en bas
            paddingTop: 12 
          }
        ]}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Enregistrement...' : `💾 ${isEditMode ? 'Mettre à jour' : 'Ajouter'}`}
            </Text>
          </TouchableOpacity>
        </View>

        {/*  Modal Véhicule */}
        <Modal visible={showVehicleModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Sélectionner un véhicule</Text>
                <TouchableOpacity onPress={() => setShowVehicleModal(false)}>
                  <Ionicons name="close-circle-outline" size={28} color="#888" />
                </TouchableOpacity>
              </View>
              <FlatList 
                data={vehicles} 
                renderItem={renderVehicleItem} 
                keyExtractor={(item) => item.id} 
                contentContainerStyle={styles.modalList} 
              />
            </View>
          </View>
        </Modal>

        {/*  Modal Destination */}
        <Modal visible={showDestinationModal} transparent animationType="slide">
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
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default TripFormScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#888' },
  
  form: { paddingHorizontal: 20 }, //  Padding horizontal uniquement, vertical géré par contentContainerStyle
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 8,
  },
  title: { fontSize: 18, fontWeight: '600', color: '#111' },
  
  field: { marginBottom: 20, gap: 8 },
  label: { fontSize: 14, fontWeight: '500', color: '#111' },
  hint: { fontSize: 11, color: '#999', fontStyle: 'italic' },
  
  cardField: { 
    flexDirection: 'row', alignItems: 'center', gap: 12, 
    backgroundColor: '#f8f8f6', borderRadius: 12, padding: 14, 
    borderWidth: 1, borderColor: '#e0e0e0' 
  },
  cardFieldSelected: { 
    flexDirection: 'row', alignItems: 'center', gap: 12, 
    backgroundColor: '#e8f5ec', borderRadius: 12, padding: 14, 
    borderWidth: 1, borderColor: Colors.primary 
  },
  fieldContent: { flex: 1 },
  fieldValue: { fontSize: 15, fontWeight: '500', color: '#111' },
  fieldSub: { fontSize: 12, color: '#888', marginTop: 2 },
  placeholder: { fontSize: 15, color: '#bbb' },
  
  input: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10,
    padding: 14, fontSize: 16, backgroundColor: '#fafafa',
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  
  //  Footer comme VehicleFormScreen (pas de position: absolute)
  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingHorizontal: 20,
    // paddingBottom géré dynamiquement via inline style
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  
  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%' },
  modalHeader: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' 
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  modalList: { padding: 16 },
  modalItem: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
    padding: 14, borderRadius: 12, marginBottom: 8, backgroundColor: '#f8f8f6' 
  },
  modalItemSelected: { borderWidth: 2, borderColor: Colors.primary, backgroundColor: '#e8f5ec' },
  modalItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  modalItemName: { fontSize: 15, fontWeight: '500', color: '#111' },
  modalItemSub: { fontSize: 12, color: '#888', marginTop: 2 },
});
