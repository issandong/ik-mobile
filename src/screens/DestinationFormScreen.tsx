import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  Alert, ScrollView, KeyboardAvoidingView, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import database from '../services/database';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../theme/Colors';

interface DestinationFormScreenProps {
  onBack: () => void;
  onSave: () => void;
  editDestinationId?: string;
}

const DestinationFormScreen: React.FC<DestinationFormScreenProps> = ({
  onBack,
  onSave,
  editDestinationId,
}) => {
  const insets = useSafeAreaInsets(); //  Hook pour les zones sécurisées
  
  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [saving, setSaving] = useState(false);
  
  const MOCK_USER_ID = 'user-001';

  // Charger les données si mode édition
  useEffect(() => {
    const loadDestination = async () => {
      if (!editDestinationId) return;
      try {
        const dests = await database.getDestinations(MOCK_USER_ID);
        const dest = dests.find(d => d.id === editDestinationId);
        if (dest) {
          setNom(dest.nom);
          setAdresse(dest.adresse || '');
        }
      } catch (error) {
        console.error('Erreur chargement destination:', error);
      }
    };
    loadDestination();
  }, [editDestinationId]);

  const handleSave = async () => {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom de la destination est requis');
      return;
    }

    setSaving(true);
    try {
      if (editDestinationId) {
        // Mode ÉDITION
        await database.updateDestination(editDestinationId, {
          nom: nom.trim(),
          adresse: adresse.trim() || undefined,
        });
        Alert.alert('Succès', 'Destination mise à jour');
      } else {
        // Mode CRÉATION
        await database.createDestination({
          compteId: MOCK_USER_ID,
          nom: nom.trim(),
          adresse: adresse.trim() || undefined,
        });
        Alert.alert('Succès', 'Destination ajoutée');
      }
      onSave();
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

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
              paddingTop: 20 + insets.top,    // Espace pour status bar
              paddingBottom: 20 + insets.bottom // Espace pour nav bar
            }
          ]} 
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack}>
              <Ionicons name="arrow-back" size={24} color={Colors.textMain} />
            </TouchableOpacity>
            <Text style={styles.title}>{editDestinationId ? 'Modifier' : 'Nouvelle'} destination</Text>
            <View style={{ width: 60 }} />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Nom *</Text>
            <TextInput
              style={styles.input}
              value={nom}
              onChangeText={setNom}
              placeholder="Ex: Domicile, Client, Entrepôt..."
              autoCapitalize="words"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Adresse (optionnel)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={adresse}
              onChangeText={setAdresse}
              placeholder="Ex: 12 rue des Lilas, Paris"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>📍 Coordonnées GPS (optionnel)</Text>
            <Text style={styles.helper}>
              Laissez vide pour l'instant — la géolocalisation sera ajoutée prochainement
            </Text>
          </View>
        </ScrollView>

        {/*  Bouton Sauvegarder - Positionné comme VehicleFormScreen */}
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
              {saving ? 'Enregistrement...' : '💾 Sauvegarder'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default DestinationFormScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1 },
  form: { paddingHorizontal: 20 }, // ✅ Padding horizontal uniquement, vertical géré par contentContainerStyle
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
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  helper: { fontSize: 12, color: '#888', fontStyle: 'italic' },
  
  // ✅ Footer comme VehicleFormScreen (pas de position: absolute)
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
});