import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ScrollView,
  Image,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import database from '../services/database';
import { Expense } from '../types/Expense';
import Colors from '../theme/Colors';

// Catégories disponibles
const CATEGORIES: Expense['categorie'][] = ['Autres', 'Transport', 'Restaurant', 'Hôtel', 'Carburant'];

interface ExpenseFormScreenProps {
  onBack: () => void;
  onSave: () => void;
  editExpenseId?: string;
  tripId?: string;
}

const ExpenseFormScreen: React.FC<ExpenseFormScreenProps> = ({
  onBack,
  onSave,
  editExpenseId,
  tripId,
}) => {
  const insets = useSafeAreaInsets(); // Hook pour les zones sécurisées
  
  const [categorie, setCategorie] = useState<Expense['categorie']>('Autres');
  const [montant, setMontant] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const MOCK_USER_ID = 'user-001';

  // Charger les données si mode édition
  useEffect(() => {
    const loadExpense = async () => {
      if (!editExpenseId) return;
      
      try {
        const expense = await database.getExpenseById(editExpenseId);
        if (expense) {
          setCategorie(expense.categorie);
          setMontant(expense.montant.toString());
          setCommentaire(expense.ocrData || '');
          if (expense.chemin_photo) {
            setPhotoUri(expense.chemin_photo);
          }
        }
      } catch (error) {
        console.error('Erreur chargement note de frais:', error);
        Alert.alert('Erreur', 'Impossible de charger la note de frais');
      }
    };
    loadExpense();
  }, [editExpenseId]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Accès à la caméra requis');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!montant || parseFloat(montant) <= 0) {
      Alert.alert('Erreur', 'Veuillez entrer un montant valide');
      return;
    }

    setSaving(true);
    try {
      if (editExpenseId) {
        await database.updateExpense(editExpenseId, {
          categorie,
          montant: parseFloat(montant),
          dateFrais: new Date(),
          cheminPhoto: photoUri || undefined,
          ocrData: commentaire || undefined,
          tripId,
        });
        Alert.alert('Succès', 'Note de frais mise à jour');
      } else {
        await database.createExpense({
          compteId: MOCK_USER_ID,
          tripId,
          categorie,
          montant: parseFloat(montant),
          dateFrais: new Date(),
          cheminPhoto: photoUri || undefined,
          ocrData: commentaire || undefined,
        });
        Alert.alert('Succès', 'Note de frais enregistrée');
      }
      onSave();
    } catch (error) {
      console.error('Erreur sauvegarde:', error);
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
            <Text style={styles.title}>
              {editExpenseId ? 'Modifier' : 'Nouvelle'} note de frais
            </Text>
            <View style={{ width: 60 }} />
          </View>

          {/* Catégorie */}
          <View style={styles.field}>
            <Text style={styles.label}>Catégorie *</Text>
            <View style={styles.categoryRow}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryBtn,
                    categorie === cat && styles.categoryBtnActive,
                  ]}
                  onPress={() => setCategorie(cat)}
                >
                  <Text
                    style={[
                      styles.categoryBtnText,
                      categorie === cat && styles.categoryBtnTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Montant */}
          <View style={styles.field}>
            <Text style={styles.label}>Montant (€) *</Text>
            <TextInput
              style={styles.input}
              value={montant}
              onChangeText={setMontant}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
          </View>

          {/* Photo */}
          <View style={styles.field}>
            <Text style={styles.label}>Photo du justificatif</Text>
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
                <Ionicons name="image-outline" size={20} color="#2d8a45" />
                <Text style={styles.photoBtnText}>Galerie</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
                <Ionicons name="camera-outline" size={20} color="#2d8a45" />
                <Text style={styles.photoBtnText}>Appareil</Text>
              </TouchableOpacity>
            </View>
            {photoUri && (
              <Image source={{ uri: photoUri }} style={styles.photoPreview} />
            )}
            <Text style={styles.helper}>
              💡 La reconnaissance OCR extraira automatiquement le montant et la date
            </Text>
          </View>

          {/* Commentaire */}
          <View style={styles.field}>
            <Text style={styles.label}>Commentaire (optionnel)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={commentaire}
              onChangeText={setCommentaire}
              placeholder="Ex: Déjeuner client, Péage A6..."
              multiline
              numberOfLines={3}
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
              {saving ? 'Enregistrement...' : '💾 Sauvegarder'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ExpenseFormScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const GREEN = '#2d8a45';

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  categoryBtnActive: { backgroundColor: '#2d8a45' },
  categoryBtnText: { fontSize: 13, color: '#666' },
  categoryBtnTextActive: { color: '#fff', fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  photoActions: { flexDirection: 'row', gap: 12 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#e8f5ec',
  },
  photoBtnText: { fontSize: 14, fontWeight: '500', color: '#2d8a45' },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 12,
    backgroundColor: '#f5f5f5',
  },
  helper: { fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 6 },
  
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
});