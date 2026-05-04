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
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import database from '../services/database';
import Colors from '../theme/Colors';


export interface Expense {
  id: string;
  compte_id: string;
  trip_id?: string;
  categorie: 'Autres' | 'Transport' | 'Restaurant' | 'Hôtel' | 'Carburant';
  montant: number;
  date: Date;
  hasPhoto: boolean;
  chemin_photo?: string;
  ocr_data?: string;
}

// Icon & color mapping per category
const CATEGORY_CONFIG: Record<
  Expense['categorie'],
  { icon: keyof typeof Ionicons.glyphMap; bg: string; iconColor: string }
> = {
  Autres: { icon: 'help-circle-outline', bg: '#ececea', iconColor: '#888' },
  Transport: { icon: 'car-outline', bg: '#e8f0fb', iconColor: '#4a7cdc' },
  Restaurant: { icon: 'restaurant-outline', bg: '#fde8e4', iconColor: '#d85a30' },
  Hôtel: { icon: 'bed-outline', bg: '#f0e8fb', iconColor: '#7c4adc' },
  Carburant: { icon: 'flame-outline', bg: '#fdf4e4', iconColor: '#c07a10' },
};

interface ExpensesScreenProps {
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  tripId?: string; // Optionnel : filtrer par trajet
}

const ExpensesScreen: React.FC<ExpensesScreenProps> = ({ 
  onAdd, 
  onEdit, 
  onDelete,
  tripId 
}) => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const MOCK_USER_ID = "user-001"; // À remplacer par le vrai compte connecté

  // Charger les notes de frais au montage
  useEffect(() => {
    loadExpenses();
  }, [tripId]);

  const loadExpenses = async () => {
    setLoading(true);
    try {
      const data = await database.getExpenses(MOCK_USER_ID, tripId);
      setExpenses(data);
    } catch (error) {
      console.error('Erreur chargement notes de frais:', error);
      Alert.alert('Erreur', 'Impossible de charger les notes de frais');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer cette note de frais ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.deleteExpense(id);
              setExpenses(expenses.filter(e => e.id !== id));
              Alert.alert('Succès', 'Note de frais supprimée');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

const renderItem = ({ item }: { item: Expense }) => {
  //  Fallback si la catégorie n'est pas trouvée
  const config = CATEGORY_CONFIG[item.categorie] || CATEGORY_CONFIG.Autres;

  return (
    <View style={styles.card}>
      {/* Top */}
      <View style={styles.cardTop}>
        <View style={styles.catRow}>
          <View style={[styles.catIcon, { backgroundColor: config.bg }]}>
            <Ionicons name={config.icon} size={16} color={config.iconColor} />
          </View>
          <View>
            <Text style={styles.catLabel}>{item.categorie}</Text>
            <Text style={styles.catDate}>
              {format(item.date, 'dd/MM')} — {format(item.date, 'HH')}h{format(item.date, 'mm')}
            </Text>
          </View>
        </View>
        <Text style={[styles.amount, item.montant === 0 && styles.amountZero]}>
          {item.montant % 1 === 0 ? item.montant : item.montant.toFixed(2)} €
        </Text>
      </View>

      {/* Footer */}
      <View style={styles.cardFooter}>
        {item.hasPhoto === true ? (
          <View style={styles.photoTag}>
            <Ionicons name="camera-outline" size={12} color="#2d8a45" />
            <Text style={styles.photoTagText}>Photo scannée</Text>
          </View>
        ) : (
          <Text style={styles.noPhoto}>Pas de photo</Text>
        )}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={13} color="#888" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(item.id)}>
            <Ionicons name="pencil-outline" size={13} color="#888" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

  const total = expenses.reduce((sum, e) => sum + e.montant, 0);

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
        <Text style={styles.title}>Notes de frais</Text>
        <Text style={styles.totalAmount}>
          {total % 1 === 0 ? total : total.toFixed(2)} €
        </Text>
      </View>

      {expenses.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="receipt-outline" size={60} color="#ccc" />
          <Text style={styles.emptyTitle}>Aucune note de frais</Text>
          <Text style={styles.emptySubtitle}>Ajoutez votre première note pour commencer</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={onAdd}>
            <Text style={styles.emptyBtnText}>+ Ajouter une note</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={expenses}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Bottom button */}
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.addBtn} onPress={onAdd}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Ajouter une note</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ExpensesScreen;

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
  totalAmount: { fontSize: 16, fontWeight: '700', color: GREEN },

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

  card: { backgroundColor: '#f8f8f6', borderRadius: 16, padding: 14 },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: { fontSize: 14, fontWeight: '600', color: '#111', marginBottom: 1 },
  catDate: { fontSize: 11, color: '#bbb' },
  amount: { fontSize: 18, fontWeight: '700', color: '#111', letterSpacing: -0.3 },
  amountZero: { color: '#ccc' },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ececea',
  },
  photoTag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  photoTagText: { fontSize: 11, fontWeight: '500', color: GREEN },
  noPhoto: { fontSize: 11, color: '#ccc' },

  actionRow: { flexDirection: 'row', gap: 5 },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e8e8e4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 28,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f4f4f2',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});