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
import database from '../services/database';
import Colors from '../theme/Colors';

export interface Destination {
  id: string;
  compte_id: string;
  nom: string;
  adresse?: string;
  latitude?: number;
  longitude?: number;
}

// Icon & color per destination type
const DEST_CONFIG: Record<string, { icon: keyof typeof Ionicons.glyphMap; bg: string; color: string }> = {
  Domicile:    { icon: 'home-outline',     bg: '#e8f5ec', color: '#2d8a45' },
  Travail:     { icon: 'briefcase-outline', bg: '#e8f0fb', color: '#4a7cdc' },
  Fournisseur: { icon: 'cube-outline',      bg: '#fde8e4', color: '#d85a30' },
  Client:      { icon: 'person-outline',    bg: '#f0e8fb', color: '#7c4adc' },
};
const DEFAULT_CONFIG = { icon: 'location-outline' as keyof typeof Ionicons.glyphMap, bg: '#ececea', color: '#888' };

interface DestinationsScreenProps {
  onAdd: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const DestinationsScreen: React.FC<DestinationsScreenProps> = ({ onAdd, onEdit, onDelete }) => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const MOCK_USER_ID = 'user-001'; // À remplacer par le vrai compte connecté

  // Charger les destinations au montage
  useEffect(() => {
    loadDestinations();
  }, []);

  const loadDestinations = async () => {
    setLoading(true);
    try {
      let data = await database.getDestinations(MOCK_USER_ID);
      
      // 🎯 Si la liste est vide → créer les destinations par défaut
      if (data.length === 0) {
        await database.seedDefaultDestinations(MOCK_USER_ID);
        data = await database.getDestinations(MOCK_USER_ID);
      }
      
      setDestinations(data);
    } catch (error) {
      console.error('Erreur chargement destinations:', error);
      Alert.alert('Erreur', 'Impossible de charger les destinations');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    // Empêcher la suppression des destinations par défaut (optionnel)
    const dest = destinations.find(d => d.id === id);
    const isDefault = ['Domicile', 'Travail', 'Fournisseur', 'Client'].includes(dest?.nom || '');
    
    if (isDefault) {
      Alert.alert(
        'Destination par défaut',
        'Cette destination ne peut pas être supprimée, mais vous pouvez modifier son adresse.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer cette destination ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.deleteDestination(id);
              setDestinations(destinations.filter(d => d.id !== id));
              Alert.alert('Succès', 'Destination supprimée');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Destination }) => {
    const config = DEST_CONFIG[item.nom] ?? DEFAULT_CONFIG;

    return (
      <View style={styles.card}>
        {/* Left icon */}
        <View style={[styles.destIcon, { backgroundColor: config.bg }]}>
          <Ionicons name={config.icon} size={20} color={config.color} />
        </View>

        {/* Content */}
        <View style={styles.cardContent}>
          <Text style={styles.destName}>{item.nom}</Text>
          <Text style={[styles.destAddress, !item.adresse && styles.destAddressEmpty]}>
            {item.adresse || 'Ajouter une adresse'}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.actionCol}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={14} color="#888" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => onEdit(item.id)}>
            <Ionicons name="pencil-outline" size={14} color="#888" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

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
        <Text style={styles.title}>Destinations</Text>
        <Text style={styles.count}>{destinations.length} enregistrées</Text>
      </View>

      <FlatList
        data={destinations}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom button */}
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.addBtn} onPress={onAdd}>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Ajouter une destination</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default DestinationsScreen;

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

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#f8f8f6',
    borderRadius: 16,
    padding: 14,
  },
  destIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardContent: { flex: 1 },
  destName: { fontSize: 15, fontWeight: '600', color: '#111', marginBottom: 3 },
  destAddress: { fontSize: 12, color: '#888' },
  destAddressEmpty: { color: '#ccc', fontStyle: 'italic' },

  actionCol: { flexDirection: 'column', gap: 6 },
  actionBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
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