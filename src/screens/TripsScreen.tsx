import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet, SafeAreaView,
  ActivityIndicator, Alert, Modal, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import database from '../services/database';
import Colors from '../theme/Colors';

// Types
export interface Trip {
  id: string;
  destination: string;
  vehicle: string;
  distance: number;
  date: Date;
  comment?: string;
  expenses?: number;
  positions?: { latitude: number; longitude: number; horodatage: Date }[];
}

type ExpenseCategory = 'carburant' | 'péage' | 'parking' | 'repas' | 'autre';

type Expense = {
  id: string;
  tripId: string;
  categorie: ExpenseCategory;
  montant: number;
  date: Date;
  commentaire?: string;
};

interface TripsScreenProps {
  onExport: (trips: Trip[]) => void;
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onViewMap: (trip: Trip) => void;
}

const CATEGORIES: { value: ExpenseCategory; label: string; icon: string }[] = [
  { value: 'carburant', label: 'Carburant', icon: 'fuel' },
  { value: 'péage', label: 'Péage', icon: 'ticket' },
  { value: 'parking', label: 'Parking', icon: 'parking' },
  { value: 'repas', label: 'Repas', icon: 'food' },
  { value: 'autre', label: 'Autre', icon: 'dots-horizontal' },
];

const TripsScreen: React.FC<TripsScreenProps> = ({
  onExport, onAdd, onEdit, onDelete, onViewMap,
}) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  
  // États pour l'ajout de frais
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedTripForExpense, setSelectedTripForExpense] = useState<Trip | null>(null);
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState<ExpenseCategory>('carburant');
  const [newExpenseComment, setNewExpenseComment] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);
  
  const MOCK_USER_ID = 'user-001';

  // 🔄 Charger les trajets depuis SQLite au montage
  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async (debut?: string, fin?: string) => {
    setLoading(true);
    try {
      const data = await database.getAllTripsWithPositions(MOCK_USER_ID);
      
      const filtered = data.filter((trip: Trip) => {
        if (!debut && !fin) return true;
        const tripDate = format(trip.date, 'yyyy-MM-dd');
        if (debut && tripDate < debut) return false;
        if (fin && tripDate > fin) return false;
        return true;
      });
      
      setTrips(filtered);
    } catch (error) {
      console.error('❌ Erreur chargement trajets:', error);
      Alert.alert('Erreur', 'Impossible de charger les trajets');
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    loadTrips(dateDebut || undefined, dateFin || undefined);
    setShowFilter(false);
  };

  const clearFilter = () => {
    setDateDebut('');
    setDateFin('');
    loadTrips();
    setShowFilter(false);
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer ce trajet ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.deleteTrip(id);
              setTrips(trips.filter(t => t.id !== id));
              Alert.alert('Succès', 'Trajet supprimé');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  //  Ouvrir le modal d'ajout de frais pour un trajet
  const openExpenseModal = (trip: Trip) => {
    setSelectedTripForExpense(trip);
    setNewExpenseAmount('');
    setNewExpenseCategory('carburant');
    setNewExpenseComment('');
    setShowExpenseModal(true);
  };

  //  Ajouter un nouveau frais lié au trajet sélectionné
  const handleAddExpense = async () => {
    const montant = parseFloat(newExpenseAmount);
    if (!montant || montant <= 0) {
      Alert.alert('Montant invalide', 'Veuillez entrer un montant valide');
      return;
    }
    if (!selectedTripForExpense) {
      Alert.alert('Erreur', 'Aucun trajet sélectionné');
      return;
    }

    setSavingExpense(true);
    try {
      await database.createExpense({
        compteId: MOCK_USER_ID,
        tripId: selectedTripForExpense.id,
        categorie: newExpenseCategory,
        montant,
        dateFrais: new Date(),
        commentaire: newExpenseComment || undefined,
      });

      // Recharger les trajets pour mettre à jour le total des frais
      await loadTrips(dateDebut || undefined, dateFin || undefined);
      
      setNewExpenseAmount('');
      setNewExpenseComment('');
      setShowExpenseModal(false);
      setSelectedTripForExpense(null);
      
      Alert.alert('✅ Frais ajouté', `${montant.toFixed(2)} € enregistrés pour ce trajet`);
    } catch (error: any) {
      console.error('❌ Erreur ajout frais:', error);
      Alert.alert('Erreur', `Impossible d'ajouter le frais : ${error?.message || 'Erreur inconnue'}`);
    } finally {
      setSavingExpense(false);
    }
  };

  // Charger les frais d'un trajet (pour affichage détaillé si besoin)
  const loadExpensesForTrip = async (tripId: string): Promise<Expense[]> => {
    try {
      const data = await database.getExpenses(MOCK_USER_ID, tripId);
      return data.map(e => ({
        id: e.id,
        tripId: e.trip_id || '',
        categorie: e.categorie as ExpenseCategory,
        montant: e.montant,
        date: e.date,
        commentaire: e.commentaire,
      }));
    } catch {
      return [];
    }
  };

  const renderItem = ({ item }: { item: Trip }) => {
    const totalExpenses = item.expenses || 0;
    const hasExpenses = totalExpenses > 0;

    return (
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.destination}>{item.destination}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="calendar-outline" size={11} color="#bbb" />
                <Text style={styles.metaText}>
                  {format(item.date, 'dd/MM')} — {format(item.date, 'HH')}h{format(item.date, 'mm')}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="car-outline" size={11} color="#bbb" />
                <Text style={styles.metaText}>{item.vehicle}</Text>
              </View>
            </View>
          </View>
          <View style={styles.distBadge}>
            <Text style={styles.distBadgeText}>{item.distance.toFixed(1)} km</Text>
          </View>
        </View>

        {/*  Section Frais (affichée si des frais existent OU bouton toujours visible) */}
        {hasExpenses && (
          <View style={styles.expensesRow}>
            <MaterialCommunityIcons name="receipt-text" size={14} color="#2d8a45" />
            <Text style={styles.expensesText}>
              {totalExpenses.toFixed(2)} € de frais
            </Text>
           {/* // Dans renderItem, remplace le bouton "Voir/Détails" par : */}
          <TouchableOpacity 
            style={styles.viewExpensesBtn}
            onPress={async () => {
              const expenses = await loadExpensesForTrip(item.id);
              if (expenses.length === 0) {
                Alert.alert('Aucun frais', 'Ce trajet n\'a pas encore de frais enregistrés');
                return;
              }
              // Option A : Alert simple
              const details = expenses.map(e => 
                `${CATEGORIES.find(c => c.value === e.categorie)?.label}: ${e.montant.toFixed(2)}€`
              ).join('\n');
              Alert.alert(`Frais — ${item.destination}`, details);
              
              // Option B : Ouvrir un modal dédié (à implémenter)
            }}
          >
            <Text style={styles.viewExpensesText}>Voir détails</Text>
          </TouchableOpacity>
          </View>
        )}

        {/* Footer */}
        <View style={styles.cardFooter}>
          <View style={styles.footerLeft}>
            {item.comment && !hasExpenses && (
              <Text style={styles.comment} numberOfLines={1}>
                {item.comment}
              </Text>
            )}
            {!item.comment && !hasExpenses && (
              <Text style={styles.commentEmpty}>Pas de commentaire</Text>
            )}
          </View>
          
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
              <Ionicons name="trash-outline" size={13} color="#888" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(item.id)}>
              <Ionicons name="pencil-outline" size={13} color="#888" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnMap]}
              onPress={() => onViewMap(item)}
            >
              <Ionicons name="map-outline" size={13} color="#2d8a45" />
            </TouchableOpacity>
            {/*  Bouton Ajouter un frais */}
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnExpense]}
              onPress={() => openExpenseModal(item)}
            >
              <MaterialCommunityIcons name="receipt-text-plus" size={13} color="#2d8a45" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  // Stats rapides
  const totalDistance = trips.reduce((sum, t) => sum + t.distance, 0);
  const totalExpensesAll = trips.reduce((sum, t) => sum + (t.expenses || 0), 0);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#2d8a45" />
          <Text style={styles.loadingText}>Chargement des trajets...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mes trajets</Text>
        <TouchableOpacity style={styles.filterPill} onPress={() => setShowFilter(true)}>
          <Ionicons name="calendar-outline" size={12} color="#aaa" />
          <Text style={styles.filterText}>
            {dateDebut && dateFin ? `${dateDebut} → ${dateFin}` : 'Filtrer'}
          </Text>
          <Ionicons name="chevron-down" size={12} color="#bbb" />
        </TouchableOpacity>
      </View>

      {/* Stats rapides */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{trips.length}</Text>
          <Text style={styles.statLabel}>Trajets</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalDistance.toFixed(1)}</Text>
          <Text style={styles.statLabel}>Km total</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalExpensesAll.toFixed(0)} €</Text>
          <Text style={styles.statLabel}>Frais totaux</Text>
        </View>
      </View>

      <FlatList
        data={trips}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={48} color="#ccc" />
            <Text style={styles.emptyTitle}>Aucun trajet</Text>
            <Text style={styles.emptySubtitle}>Commence un trajet depuis l'accueil</Text>
          </View>
        }
        onRefresh={() => loadTrips()}
        refreshing={loading}
      />

      {/* Bottom buttons */}
      <View style={styles.bottom}>
        <TouchableOpacity style={[styles.btn, styles.btnExport]} onPress={() => onExport(trips)}>
          <Ionicons name="download-outline" size={17} color="#fff" />
          <Text style={styles.btnExportText}>Exporter</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnAdd]} onPress={onAdd}>
          <Ionicons name="add-circle-outline" size={17} color="#fff" />
          <Text style={styles.btnAddText}>Ajouter</Text>
        </TouchableOpacity>
      </View>

      {/*  Modal Ajout de frais */}
      <Modal visible={showExpenseModal} transparent animationType="slide">
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Ajouter un frais — {selectedTripForExpense?.destination}
                </Text>
                <TouchableOpacity onPress={() => setShowExpenseModal(false)}>
                  <Ionicons name="close-circle-outline" size={28} color="#888" />
                </TouchableOpacity>
              </View>

              {/* Info trajet */}
              {selectedTripForExpense && (
                <View style={styles.tripInfo}>
                  <Text style={styles.tripInfoText}>
                    {`${selectedTripForExpense.vehicle} • ${format(selectedTripForExpense.date, 'dd/MM/yyyy')}`}
                  </Text>
                 <Text style={styles.tripInfoDistance}>
                    {`${selectedTripForExpense.distance.toFixed(1)} km`}
                  </Text>
                </View>
              )}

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
                        size={14} 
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
                  disabled={savingExpense}
                >
                  <Text style={styles.modalBtnCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.modalBtnSave, savingExpense && styles.modalBtnDisabled]} 
                  onPress={handleAddExpense}
                  disabled={savingExpense}
                >
                  {savingExpense ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.modalBtnSaveText}>💾 Enregistrer</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Filtre (inchangé) */}
      <Modal visible={showFilter} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrer par date</Text>
              <TouchableOpacity onPress={() => setShowFilter(false)}>
                <Ionicons name="close-circle-outline" size={28} color="#888" />
              </TouchableOpacity>
            </View>
            <View style={styles.filterForm}>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>Date de début</Text>
                <TextInput
                  style={styles.dateInput}
                  value={dateDebut}
                  onChangeText={setDateDebut}
                  placeholder="JJ/MM/AAAA"
                />
              </View>
              <View style={styles.filterField}>
                <Text style={styles.filterLabel}>Date de fin</Text>
                <TextInput
                  style={styles.dateInput}
                  value={dateFin}
                  onChangeText={setDateFin}
                  placeholder="JJ/MM/AAAA"
                />
              </View>
              <Text style={styles.filterHint}>Ex: 01/04/2026 — Format: JJ/MM/AAAA</Text>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnClear]} onPress={clearFilter}>
                <Text style={styles.modalBtnClearText}>Effacer</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnApply]} onPress={applyFilter}>
                <Text style={styles.modalBtnApplyText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default TripsScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const GREEN = '#2d8a45';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#888' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f4f4f2' },
  title: { fontSize: 22, fontWeight: '700', color: '#111', letterSpacing: -0.4 },
  filterPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e8e8e4', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 12 },
  filterText: { fontSize: 12, color: '#666', fontWeight: '500' },
  statsBar: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#f8f8f6', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', color: '#111' },
  statLabel: { fontSize: 11, color: '#888', marginTop: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: '#e0e0e0' },
  list: { padding: 16, paddingBottom: 100, gap: 10 },
  emptyState: { alignItems: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#111' },
  emptySubtitle: { fontSize: 13, color: '#888', textAlign: 'center' },
  
  // Card styles
  card: { backgroundColor: '#f8f8f6', borderRadius: 16, padding: 14 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  destination: { fontSize: 15, fontWeight: '600', color: '#111', marginBottom: 5 },
  metaRow: { flexDirection: 'row', gap: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, color: '#aaa' },
  distBadge: { backgroundColor: '#e8f5ec', borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10 },
  distBadgeText: { fontSize: 12, fontWeight: '600', color: GREEN },
  
  //  Expenses row in card
  expensesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#ececea', borderBottomWidth: 1, borderBottomColor: '#ececea', marginBottom: 10 },
  expensesText: { fontSize: 12, fontWeight: '500', color: GREEN, flex: 1 },
  viewExpensesBtn: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, backgroundColor: '#e8f5ec' },
  viewExpensesText: { fontSize: 10, fontWeight: '600', color: GREEN },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10 },
  footerLeft: { flex: 1, marginRight: 8 },
  comment: { fontSize: 12, color: '#bbb' },
  commentEmpty: { fontSize: 12, color: '#ddd' },
  actionRow: { flexDirection: 'row', gap: 5 },
  actionBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e8e8e4', alignItems: 'center', justifyContent: 'center' },
  actionBtnMap: { borderColor: '#e8f5ec' },
  actionBtnExpense: { borderColor: '#e8f5ec', backgroundColor: '#f0f9f4' },
  
  // Bottom buttons
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 28, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f4f4f2' },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 13, borderRadius: 12 },
  btnExport: { backgroundColor: '#111' },
  btnAdd: { backgroundColor: Colors.primary },
  btnExportText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  btnAddText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  
  //  Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  tripInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#f8f8f6', marginHorizontal: 20, marginTop: 8, borderRadius: 12 },
  tripInfoText: { fontSize: 13, color: '#666' },
  tripInfoDistance: { fontSize: 13, fontWeight: '600', color: GREEN },
  formField: { padding: 20, gap: 8 },
  formLabel: { fontSize: 14, fontWeight: '500', color: '#111' },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#f0f0f0' },
  categoryChipSelected: { backgroundColor: GREEN },
  categoryChipText: { fontSize: 12, fontWeight: '500', color: '#555' },
  categoryChipTextSelected: { color: '#fff' },
  input: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 14, fontSize: 16, backgroundColor: '#fafafa' },
  textArea: { height: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 12, padding: 20, paddingTop: 0 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalBtnCancel: { backgroundColor: '#f0f0f0' },
  modalBtnCancelText: { fontSize: 14, fontWeight: '600', color: '#111' },
  modalBtnSave: { backgroundColor: GREEN },
  modalBtnSaveText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  modalBtnDisabled: { opacity: 0.7 },
  
  // Filter modal (unchanged)
  filterForm: { padding: 20, gap: 16 },
  filterField: { gap: 8 },
  dateInput: { borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10, padding: 14, fontSize: 16, backgroundColor: '#fafafa' },
  filterHint: { fontSize: 12, color: '#888', fontStyle: 'italic' },
  modalBtnClear: { backgroundColor: '#f0f0f0' },
  modalBtnClearText: { fontSize: 14, fontWeight: '600', color: '#111' },
  modalBtnApply: { backgroundColor: GREEN },
  modalBtnApplyText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});