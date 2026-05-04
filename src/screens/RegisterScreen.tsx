import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '../theme/Colors';

interface RegisterScreenProps {
  onBack: () => void;
  onSuccess: () => void; // Redirige vers l'accueil après inscription
}

const RegisterScreen: React.FC<RegisterScreenProps> = ({ onBack, onSuccess }) => {
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeClient, setCodeClient] = useState('');
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  // Validation du formulaire
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!email.trim()) newErrors.email = 'L\'email est requis';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Format email invalide';
    if (!password) newErrors.password = 'Le mot de passe est requis';
    else if (password.length < 6) newErrors.password = 'Minimum 6 caractères';
    if (password !== confirmPassword) newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Soumission
  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      // 🔄 Simulation d'appel API / Base de données
      await new Promise(resolve => setTimeout(resolve, 800));

      //  Sauvegarde locale (remplace par ton backend plus tard)
      await AsyncStorage.setItem('user', JSON.stringify({ nom, email, codeClient }));
      await AsyncStorage.setItem('isLoggedIn', 'true');
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');

      Alert.alert('✅ Inscription réussie', 'Bienvenue sur IK !');
      onSuccess();
    } catch (err) {
      Alert.alert('❌ Erreur', 'Impossible de créer le compte. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#111" />
            </TouchableOpacity>
            <Text style={styles.title}>Créer un compte</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Formulaire */}
          <View style={styles.form}>
            <Field label="Nom complet *" value={nom} onChangeText={setNom} error={errors.nom} placeholder="Jean Dupont" />
            <Field label="Email *" value={email} onChangeText={setEmail} error={errors.email} placeholder="jean@entreprise.com" keyboardType="email-address" autoCapitalize="none" />
            <Field label="Code client (optionnel)" value={codeClient} onChangeText={setCodeClient} placeholder="Ex: CLI-84920" autoCapitalize="characters" />
            <Field label="Mot de passe *" value={password} onChangeText={setPassword} error={errors.password} placeholder="••••••••" secureTextEntry />
            <Field label="Confirmer le mot de passe *" value={confirmPassword} onChangeText={setConfirmPassword} error={errors.confirmPassword} placeholder="••••••••" secureTextEntry />

            <TouchableOpacity 
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]} 
              onPress={handleRegister} 
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>S'inscrire</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={onBack} style={styles.loginLink}>
              <Text style={styles.loginLinkText}>Déjà inscrit ? Se connecter</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

//  Composant champ réutilisable
const Field = ({ label, error, ...props }: any) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput style={[styles.input, error && styles.inputError]} {...props} />
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

export default RegisterScreen;

/* ─────────────────────────── Styles ─────────────────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 24, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  backBtn: { padding: 4 },
  title: { fontSize: 22, fontWeight: '700', color: '#111' },
  form: { gap: 16 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500', color: '#333' },
  input: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12,
    padding: 14, fontSize: 16, backgroundColor: '#fafafa',
  },
  inputError: { borderColor: '#ff3b30', backgroundColor: '#fff5f5' },
  errorText: { color: '#ff3b30', fontSize: 12, marginTop: -2 },
  submitBtn: {
    backgroundColor: '#2d8a45', paddingVertical: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 8,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  loginLink: { marginTop: 12, alignItems: 'center' },
  loginLinkText: { color: '#2d8a45', fontSize: 14, fontWeight: '500' },
});