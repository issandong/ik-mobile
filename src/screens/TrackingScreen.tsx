import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, SafeAreaView, 
  Animated, Modal, TextInput, FlatList, KeyboardAvoidingView, Platform
} from 'react-native';
import MapView, { Polyline, Marker } from 'react-native-maps';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { trackingService, type TrackingState } from '../services/TrackingService';
import database from '../services/database';
import { AppState } from 'react-native';

// Types pour les frais
type ExpenseCategory = 'carburant' | 'péage' | 'parking' | 'repas' | 'autre';

type Expense = {
  id: string;
  categorie: ExpenseCategory;
  montant: number;
  date: Date;
  commentaire?: string;
};

interface TrackingScreenProps {
  onEndTrip: () => void;
  tripId: string;
}

const CATEGORIES: { value: ExpenseCategory; label: string; icon: string }[] = [
  { value: 'carburant', label: 'Carburant', icon: 'fuel' },
  { value: 'péage', label: 'Péage', icon: 'ticket' },
   { value: 'parking', label: 'Parking', icon: 'parking' },
  { value: 'repas', label: 'Repas', icon: 'food' },
  { value: 'autre', label: 'Autre', icon: 'dots-horizontal' },
];

const TrackingScreen: React.FC<TrackingScreenProps> = ({ onEndTrip, tripId }) => {
  // État synchronisé avec le Service de Tracking
  const [state, setState] = useState<TrackingState>(trackingService.getState());
  
  // États pour la carte
  const [showMap, setShowMap] = useState(false);
  const mapRef = useRef<MapView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // États pour les frais
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState<ExpenseCategory>('carburant');
  const [newExpenseComment, setNewExpenseComment] = useState('');
  const [expenseTripId, setExpenseTripId] = useState<string | null>(null); // ID du trajet en cours

  const MOCK_USER_ID = 'user-001';

   // Utiliser le tripId passé en prop, ou générer un fallback (pour compatibilité)
      useEffect(() => {
        if (tripId) {
          setExpenseTripId(tripId);
          loadExpensesForTrip(tripId);
        }
      }, [tripId]);
    // Subscription au tracking + chargement des frais
    useEffect(() => {
      const unsubscribe = trackingService.subscribe(setState);
      
      // Animation du point "En direct"
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      ).start();

      return () => {
        unsubscribe();
      };
    }, []);

  // Charger les frais pour un trajet donné
  const loadExpensesForTrip = async (tripId: string) => {
    try {
      const data = await database.getExpenses(MOCK_USER_ID, tripId);
      setExpenses(data.map(e => ({
        id: e.id,
        categorie: e.categorie as ExpenseCategory,
        montant: e.montant,
        date: e.date,
        commentaire: e.commentaire,
      })));
    } catch (error) {
      console.warn(' Erreur chargement frais:', error);
    }
  };

  // Centrer la carte quand les positions changent
  useEffect(() => {
    if (showMap && mapRef.current && state.positions.length > 0) {
      mapRef.current.fitToCoordinates(state.positions, {
        edgePadding: { top: 50, right: 50, bottom: 100, left: 50 },
        animated: true,
      });
    }
  }, [showMap, state.positions.length]);

  //  Rafraîchir la distance depuis la DB au retour en premier plan
useEffect(() => {
  const subscription = AppState.addEventListener('change', async (nextState) => {
    if (nextState === 'active' && tripId) {
      //  Recalculer la distance depuis la DB
      await trackingService.refreshFromDatabase(tripId);
    }
  });
  return () => subscription.remove();
}, [tripId]);

  //  Pause / Reprendre
  const togglePause = () => {
    state.isPaused ? trackingService.resume() : trackingService.pause();
  };

  //  Ajouter un nouveau frais
  const handleAddExpense = async () => {
    const montant = parseFloat(newExpenseAmount);
    if (!montant || montant <= 0) {
      Alert.alert('Montant invalide', 'Veuillez entrer un montant valide');
      return;
    }
    if (!expenseTripId) {
      Alert.alert('Erreur', 'Impossible de lier le frais au trajet');
      return;
    }

    try {
      await database.createExpense({
        compteId: MOCK_USER_ID,
        tripId: expenseTripId,
        categorie: newExpenseCategory,
        montant,
        dateFrais: new Date(),
        commentaire: newExpenseComment || undefined,
      });

      // Recharger la liste et reset du formulaire
      await loadExpensesForTrip(expenseTripId);
      setNewExpenseAmount('');
      setNewExpenseComment('');
      setShowExpenseModal(false);
      
      Alert.alert(' Frais ajouté', `${montant.toFixed(2)} € enregistrés`);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'ajouter le frais');
    }
  };

  // Terminer le trajet
  const handleEndTrip = () => {
    const totalExpenses = expenses.reduce((sum, e) => sum + e.montant, 0);
    
    Alert.alert(
      'Trajet terminé', 
      `Distance : ${state.distance.toFixed(2)} km\nFrais totaux : ${totalExpenses.toFixed(2)} €`,
      [{ text: 'OK', onPress: onEndTrip }]
    );
  };

  // Formatage utilitaires
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const avgSpeed = state.elapsedSeconds > 0 
    ? (state.distance / (state.elapsedSeconds / 3600)).toFixed(0) 
    : '0';

  const totalExpenses = expenses.reduce((sum, e) => sum + e.montant, 0);

  const getCategoryIcon = (cat: ExpenseCategory) => {
    const found = CATEGORIES.find(c => c.value === cat);
    return found?.icon || 'dots-horizontal';
  };

  const renderExpenseItem = ({ item }: { item: Expense }) => (
    <View style={styles.expenseItem}>
      <View style={styles.expenseIcon}>
        <MaterialCommunityIcons 
          name={getCategoryIcon(item.categorie)} 
          size={18} 
          color="#2d8a45" 
        />
      </View>
      <View style={styles.expenseInfo}>
        <Text style={styles.expenseCategory}>
          {CATEGORIES.find(c => c.value === item.categorie)?.label || item.categorie}
        </Text>
        <Text style={styles.expenseDate}>
          {item.date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          {item.commentaire && ` • ${item.commentaire}`}
        </Text>
      </View>
      <Text style={styles.expenseAmount}>+{item.montant.toFixed(2)} €</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Trajets en cours</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.mapBtn} onPress={() => setShowMap(true)}>
            <Ionicons name="map-outline" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={styles.liveBadge}>
            <Animated.View style={[styles.liveDot, { opacity: state.isPaused ? 0.3 : pulseAnim }]} />
            <Text style={styles.liveText}>{state.isPaused ? 'En pause' : 'En direct'}</Text>
          </View>
        </View>
      </View>

      {/* Corps */}
      <View style={styles.body}>
        {/* Distance */}
        <View style={styles.distanceBlock}>
          <Text style={styles.distLabel}>Distance parcourue</Text>
          <View style={styles.distRow}>
            <Text style={styles.distValue}>{state.distance.toFixed(1)}</Text>
            <Text style={styles.distUnit}>km</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Durée</Text>
            <Text style={styles.statValue}>{formatTime(state.elapsedSeconds)}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Vitesse moy.</Text>
            <Text style={styles.statValue}>{avgSpeed}<Text style={styles.statUnit}> km/h</Text></Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Frais</Text>
            <Text style={[styles.statValue, { color: '#2d8a45' }]}>{totalExpenses.toFixed(0)} €</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(state.distance * 5, 100)}%` }]} />
        </View>

        {/* 🧾 Section Frais */}
        <View style={styles.expensesSection}>
          <View style={styles.expensesHeader}>
            <Text style={styles.expensesTitle}>Notes de frais</Text>
            <TouchableOpacity 
              style={styles.addExpenseBtn} 
              onPress={() => setShowExpenseModal(true)}
            >
              <Ionicons name="add-circle-outline" size={18} color="#2d8a45" />
              <Text style={styles.addExpenseText}>Ajouter</Text>
            </TouchableOpacity>
          </View>

          {expenses.length === 0 ? (
            <View style={styles.expensesEmpty}>
              <Text style={styles.expensesEmptyText}>Aucun frais ajouté pour ce trajet</Text>
            </View>
          ) : (
            <FlatList
              data={expenses}
              renderItem={renderExpenseItem}
              keyExtractor={(item) => item.id}
              style={styles.expensesList}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        {/* Boutons d'action */}
        <View style={styles.actionsCol}>
          <TouchableOpacity
            style={[styles.actionBtn, state.isPaused ? styles.btnResume : styles.btnPause]}
            onPress={togglePause}
          >
            <Ionicons name={state.isPaused ? 'play' : 'pause'} size={18} color={state.isPaused ? '#2d8a45' : '#1a1a1a'} />
            <Text style={[styles.actionBtnText, state.isPaused && { color: '#2d8a45' }]}>
              {state.isPaused ? 'Reprendre' : 'Faire une pause'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, styles.btnEnd]} onPress={handleEndTrip}>
            <Ionicons name="stop-circle-outline" size={18} color="#fff" />
            <Text style={[styles.actionBtnText, { color: '#fff' }]}>Fin du trajet</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* FAB pour ajouter un frais (alternative au bouton dans la section) */}
      <TouchableOpacity 
        style={styles.fab} 
        activeOpacity={0.85}
        onPress={() => setShowExpenseModal(true)}
      >
        <MaterialCommunityIcons name="receipt-text-plus" size={22} color="#fff" />
      </TouchableOpacity>

      {/* 🗺️ Modal Carte */}
      <Modal visible={showMap} transparent animationType="slide">
        <View style={styles.mapModal}>
          <View style={styles.mapHeader}>
            <TouchableOpacity onPress={() => setShowMap(false)}>
              <Ionicons name="close-circle" size={32} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.mapTitle}>Trajet en cours</Text>
            <View style={{ width: 32 }} />
          </View>

          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={{
              latitude: state.positions[0]?.latitude || 48.8566,
              longitude: state.positions[0]?.longitude || 2.3522,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
          >
            {state.positions[0] && (
              <Marker coordinate={state.positions[0]} title="Départ" pinColor="green" />
            )}
            {state.positions.length > 1 && (
              <>
                <Marker coordinate={state.positions[state.positions.length - 1]} title="Actuel" pinColor="blue" />
                <Polyline coordinates={state.positions} strokeColor="#2d8a45" strokeWidth={4} geodesic />
              </>
            )}
          </MapView>

          <View style={styles.mapOverlay}>
            <View style={styles.mapStat}>
              <Text style={styles.mapStatLabel}>Distance</Text>
              <Text style={styles.mapStatValue}>{state.distance.toFixed(1)} km</Text>
            </View>
            <View style={styles.mapStat}>
              <Text style={styles.mapStatLabel}>Frais</Text>
              <Text style={styles.mapStatValue}>{totalExpenses.toFixed(1)} €</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* 🧾 Modal Ajout de frais */}
      <Modal visible={showExpenseModal} transparent animationType="slide">
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Ajouter un frais</Text>
                <TouchableOpacity onPress={() => setShowExpenseModal(false)}>
                  <Ionicons name="close-circle-outline" size={28} color="#888" />
                </TouchableOpacity>
              </View>

              {/* Catégorie */}
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Catégorie</Text>
                <View style={styles.categoryRow}>
                  {CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat.value}
                      style={[
                        styles.categoryChip,
                        newExpenseCategory === cat.value && styles.categoryChipSelected
                      ]}
                      onPress={() => setNewExpenseCategory(cat.value)}
                    >
                      <MaterialCommunityIcons 
                        name={cat.icon} 
                        size={16} 
                        color={newExpenseCategory === cat.value ? '#fff' : '#555'} 
                      />
                      <Text 
                        style={[
                          styles.categoryChipText,
                          newExpenseCategory === cat.value && styles.categoryChipTextSelected
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Montant */}
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Montant (€) *</Text>
                <TextInput
                  style={styles.input}
                  value={newExpenseAmount}
                  onChangeText={setNewExpenseAmount}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  autoFocus
                />
              </View>

              {/* Commentaire optionnel */}
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Commentaire (optionnel)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={newExpenseComment}
                  onChangeText={setNewExpenseComment}
                  placeholder="Ex: Parking centre-ville"
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Boutons */}
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.modalBtnCancel]} 
                  onPress={() => setShowExpenseModal(false)}
                >
                  <Text style={styles.modalBtnCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.modalBtnSave]} 
                  onPress={handleAddExpense}
                >
                  <Text style={styles.modalBtnSaveText}>💾 Enregistrer</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

export default TrackingScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f4f4f2' },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#111' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mapBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#2d8a45', alignItems: 'center', justifyContent: 'center' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#e8f5ec', paddingVertical: 5, paddingHorizontal: 12, borderRadius: 99 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#2d8a45' },
  liveText: { fontSize: 12, fontWeight: '600', color: '#2d8a45' },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 28 },
  distanceBlock: { marginBottom: 28 },
  distLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', color: '#aaa', marginBottom: 6 },
  distRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  distValue: { fontSize: 80, fontWeight: '700', color: '#2d8a45', letterSpacing: -4, lineHeight: 84 },
  distUnit: { fontSize: 30, fontWeight: '500', color: '#2d8a45', opacity: 0.6, marginBottom: 10 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: '#f8f8f6', borderRadius: 12, padding: 12 },
  statLabel: { fontSize: 11, color: '#aaa', fontWeight: '500', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '600', color: '#111' },
  statUnit: { fontSize: 12, color: '#888' },
  progressTrack: { height: 4, backgroundColor: '#f0f0ec', borderRadius: 99, marginBottom: 28, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#2d8a45', borderRadius: 99, minWidth: 4 },
  
  // 🧾 Section Frais
  expensesSection: { marginBottom: 24 },
  expensesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  expensesTitle: { fontSize: 14, fontWeight: '600', color: '#111' },
  addExpenseBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addExpenseText: { fontSize: 13, fontWeight: '500', color: '#2d8a45' },
  expensesEmpty: { padding: 16, backgroundColor: '#f8f8f6', borderRadius: 12 },
  expensesEmptyText: { fontSize: 13, color: '#888', textAlign: 'center' },
  expensesList: { maxHeight: 120 },
  expenseItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  expenseIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#e8f5ec', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  expenseInfo: { flex: 1 },
  expenseCategory: { fontSize: 13, fontWeight: '500', color: '#111' },
  expenseDate: { fontSize: 11, color: '#888', marginTop: 2 },
  expenseAmount: { fontSize: 14, fontWeight: '600', color: '#2d8a45' },
  
  actionsCol: { gap: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 14 },
  btnPause: { backgroundColor: '#f4f4f2' },
  btnResume: { backgroundColor: '#e8f5ec' },
  btnEnd: { backgroundColor: '#2d8a45' },
  actionBtnText: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  
  fab: { position: 'absolute', right: 20, bottom: 36, width: 48, height: 48, borderRadius: 24, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 4 },
  
  // 🗺️ Modal Carte
  mapModal: { flex: 1, backgroundColor: '#000' },
  mapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,0.8)', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  mapTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  map: { flex: 1 },
  mapOverlay: { position: 'absolute', bottom: 100, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.95)', padding: 16, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  mapStat: { alignItems: 'center' },
  mapStatLabel: { fontSize: 11, color: '#888', fontWeight: '500' },
  mapStatValue: { fontSize: 18, fontWeight: '700', color: '#111' },
  
  // 🧾 Modal Ajout de frais
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  formField: { padding: 20, gap: 8 },
  formLabel: { fontSize: 14, fontWeight: '500', color: '#111' },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#f0f0f0' },
  categoryChipSelected: { backgroundColor: '#2d8a45' },
  categoryChipText: { fontSize: 12, fontWeight: '500', color: '#555' },
  categoryChipTextSelected: { color: '#fff' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 14, fontSize: 16, backgroundColor: '#fafafa' },
  textArea: { height: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 12, padding: 20, paddingTop: 0 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalBtnCancel: { backgroundColor: '#f0f0f0' },
  modalBtnCancelText: { fontSize: 14, fontWeight: '600', color: '#111' },
  modalBtnSave: { backgroundColor: '#2d8a45' },
  modalBtnSaveText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});