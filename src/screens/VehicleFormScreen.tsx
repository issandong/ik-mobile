import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Alert, ActivityIndicator, Switch, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import database from '../services/database';
import Colors from '../theme/Colors';

interface VehicleFormScreenProps {
  onBack: () => void;
  onSave: () => void;
  editVehicleId?: string;
}

const VehicleFormScreen: React.FC<VehicleFormScreenProps> = ({ onBack, onSave, editVehicleId }) => {
  const insets = useSafeAreaInsets(); // Hook pour les zones sécurisées
  
  const [nom, setNom] = useState('');
  const [immatriculation, setImmatriculation] = useState('');
  const [taux, setTaux] = useState('');
  const [co2, setCo2] = useState('');
  const [favori, setFavori] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const MOCK_USER_ID = 'user-001';

  useEffect(() => {
    if (editVehicleId) {
      setLoading(true);
      database.getVehicleById(editVehicleId)
        .then(vehicle => {
          if (vehicle) {
            setNom(vehicle.nom);
            setImmatriculation(vehicle.immatriculation || '');
            setTaux(vehicle.taux_remboursement.toString());
            setCo2(vehicle.co2?.toString() || '');
            setFavori(vehicle.favori);
          }
        })
        .catch(err => {
          console.error('Erreur chargement véhicule:', err);
          Alert.alert('Erreur', 'Impossible de charger les données');
        })
        .finally(() => setLoading(false));
    }
  }, [editVehicleId]);

  const handleSave = async () => {
    if (!nom.trim()) { Alert.alert('Erreur', 'Le nom est requis'); return; }
    setSaving(true);
    try {
      const vehicleData = {
        compteId: MOCK_USER_ID,
        nom: nom.trim(),
        immatriculation: immatriculation.trim() || undefined,
        tauxRemboursement: parseFloat(taux) || 0,
        co2: co2 ? parseFloat(co2) : undefined,
        favori,
      };
      if (editVehicleId) {
        await database.updateVehicle(editVehicleId, vehicleData);
        Alert.alert('Succès', 'Véhicule mis à jour');
      } else {
        await database.createVehicle(vehicleData);
        Alert.alert('Succès', 'Véhicule ajouté');
      }
      onSave();
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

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
              paddingTop: 20 + insets.top,    // Espace en haut pour la status bar
              paddingBottom: 20 + insets.bottom // Espace en bas pour la nav bar
            }
          ]} 
          showsVerticalScrollIndicator={false}
        >
          {/* Header avec padding top inclus via contentContainerStyle */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={Colors.textMain} />
            </TouchableOpacity>
            <Text style={styles.title}>{editVehicleId ? 'Modifier' : 'Nouveau'} véhicule</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Champs du formulaire */}
          <View style={styles.fields}>
            <Field label="Nom du véhicule *" value={nom} onChangeText={setNom} placeholder="Ex: Audi Q8" />
            <Field label="Immatriculation" value={immatriculation} onChangeText={setImmatriculation} placeholder="AB-123-CD" autoCapitalize="characters" />
            <Field label="Taux de remboursement (€/km)" value={taux} onChangeText={setTaux} placeholder="0.00" keyboardType="decimal-pad" />
            <Field label="Émissions CO2 (g/km)" value={co2} onChangeText={setCo2} placeholder="120" keyboardType="decimal-pad" />
            
            {/* Switch Favori */}
            <View style={styles.switchRow}>
              <Text style={styles.label}>Véhicule favori</Text>
              <Switch
                value={favori}
                onValueChange={setFavori}
                trackColor={{ false: '#e0e0e0', true: '#a3d9b1' }}
                thumbColor={favori ? Colors.primary : '#f4f3f4'}
              />
            </View>
          </View>
        </ScrollView>

        {/* Bouton Sauvegarder - Positionné avec padding bottom sécurisé */}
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
              {saving ? 'Enregistrement...' : `💾 ${editVehicleId ? 'Mettre à jour' : 'Ajouter'}`}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

//  Composant champ réutilisable
const Field = ({ label, ...props }: any) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput style={styles.input} {...props} />
  </View>
);

export default VehicleFormScreen;

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#888' },
  
  form: { paddingHorizontal: 20 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 24, paddingBottom: 8,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '600', color: '#111' },
  
  fields: { gap: 20 },
  fieldGroup: { gap: 8 },
  label: { fontSize: 14, fontWeight: '500', color: '#111' },
  input: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 10,
    padding: 14, fontSize: 16, backgroundColor: '#fafafa',
  },
  switchRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 8,
  },
  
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