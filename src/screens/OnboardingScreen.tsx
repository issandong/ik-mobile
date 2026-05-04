import React, { useState } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ActivityIndicator
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../theme/Colors';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [requestingPermission, setRequestingPermission] = useState(false);

  // Fonction pour demander la permission de localisation (premier plan + arrière-plan)
  const requestLocationPermission = async () => {
    setRequestingPermission(true);
    try {
      // 1️⃣ Permission premier plan
      const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
      if (fgStatus !== 'granted') {
        Alert.alert(
          'Permission refusée',
          'La localisation est nécessaire pour enregistrer vos trajets. Vous pouvez l\'activer dans les paramètres.',
          [{ text: 'OK' }]
        );
        setRequestingPermission(false);
        return false;
      }

      //  Permission arrière-plan (pour écran verrouillé / autre app)
      const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
      
      if (bgStatus === 'granted') {
        Alert.alert(
          ' Parfait !',
          'IK peut maintenant suivre vos trajets même écran éteint.',
          [{ text: 'Continuer', style: 'default' }]
        );
      } else {
        Alert.alert(
          '⚠️ Mode limité',
          'Le suivi fonctionnera, mais pourrait se couper si l\'écran reste verrouillé longtemps. Vous pouvez changer cela dans Paramètres → Applications → IK → Autorisations.',
          [{ text: 'Compris', style: 'cancel' }]
        );
      }
      
      return true;
    } catch (error) {
      console.error('Erreur permission:', error);
      Alert.alert('Erreur', 'Impossible de demander la permission');
      return false;
    } finally {
      setRequestingPermission(false);
    }
  };

  // --- COMPOSANTS DES ÉCRANS ---

  const renderWelcome = () => (
    <View style={styles.centerContainer}>
      <Text style={styles.logoText}>iK</Text>
      <Text style={styles.titleText}>Indemnités kilométriques iK</Text>
      <Text style={styles.subtitleText}>Bienvenue sur iK, votre compagnon de route</Text>
      <Text style={styles.descText}>
        Enregistrez vos trajets, gérez vos notes de frais et exportez tout en quelques secondes.
      </Text>
      <TouchableOpacity style={styles.primaryButton} onPress={() => setStep(1)}>
        <Text style={styles.buttonText}>Commencer le guide →</Text>
      </TouchableOpacity>
    </View>
  );

  const renderVehicle = () => (
    <View style={styles.scrollContainer}>
      <Text style={styles.stepLabel}>Étape 01</Text>
      <Text style={styles.sectionTitle}>Créez votre véhicule 🚗</Text>
      
      <View style={styles.emptyCard}>
        <Ionicons name="car-outline" size={40} color="#CCC" />
        <Text style={styles.emptyTitle}>Aucun véhicule configuré</Text>
        <Text style={styles.emptySub}>Ajoutez votre premier véhicule</Text>
      </View>

      <Text style={styles.infoText}>📍 Types de destination : Bureau, Client, Domicile…</Text>

      <TouchableOpacity style={styles.secondaryButton}>
        <Text style={styles.secondaryButtonText}>+ Ajouter une voiture</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.primaryButton, { marginTop: 20 }]} onPress={() => setStep(2)}>
        <Text style={styles.buttonText}>Suivant →</Text>
      </TouchableOpacity>
    </View>
  );

  const renderNotifications = () => (
    <View style={styles.scrollContainer}>
      <Text style={styles.stepLabel}>Étape 02</Text>
      <Text style={styles.sectionTitle}>Activez les notifications</Text>
      <Text style={styles.subTitle}>Autorisation de notifier</Text>
      <Text style={styles.descText}>
        Recevez une alerte dès que votre Bluetooth de voiture est détecté, pour ne jamais oublier d'enregistrer un trajet.
      </Text>

      <View style={styles.mockNotification}>
        <View style={styles.notifHeader}>
          <Ionicons name="map-outline" size={16} color="#333" />
          <Text style={styles.notifAppName}>IK · À l'instant</Text>
        </View>
        <Text style={styles.notifBody}>Périphérique Bluetooth détecté — Appuyer pour démarrer un trajet</Text>
      </View>

      <TouchableOpacity style={styles.primaryButton} onPress={() => setStep(3)}>
        <Text style={styles.buttonText}>Suivant →</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLocation = () => (
    <View style={styles.scrollContainer}>
      <Text style={styles.stepLabel}>Étape 03</Text>
      <Text style={styles.sectionTitle}>Autorisez la localisation</Text>
      
      <Text style={styles.descText}>
        Pour enregistrer vos trajets automatiquement, même écran verrouillé, IK a besoin d'accéder à votre position.
      </Text>

      <View style={styles.permissionBox}>
        <Ionicons name="location-outline" size={32} color={Colors.primary} />
        <Text style={styles.permissionTitle}>Accès à la position</Text>
        <Text style={styles.permissionDesc}>
          • Enregistrement précis des kilomètres{'\n'}
          • Suivi continu même en arrière-plan{'\n'}
          • Aucune donnée partagée sans votre accord
        </Text>
      </View>

      <TouchableOpacity 
        style={[styles.primaryButton, requestingPermission && styles.buttonDisabled]} 
        onPress={async () => {
          const granted = await requestLocationPermission();
          if (granted) {
            onComplete(); // Onboarding terminé
          }
        }}
        disabled={requestingPermission}
      >
        {requestingPermission ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Autoriser et terminer ✓</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.skipButton} 
        onPress={() => {
          Alert.alert(
            'Attention',
            'Sans localisation, vous devrez saisir vos trajets manuellement. Voulez-vous continuer quand même ?',
            [
              { text: 'Annuler', style: 'cancel' },
              { text: 'Continuer', onPress: onComplete }
            ]
          );
        }}
      >
        <Text style={styles.skipButtonText}>Passer pour l'instant</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {step > 0 && (
        <TouchableOpacity style={styles.backButton} onPress={() => setStep(step - 1)}>
          <Ionicons name="arrow-back" size={24} color={Colors.textMain} />
        </TouchableOpacity>
      )}

      {step === 0 && renderWelcome()}
      {step === 1 && renderVehicle()}
      {step === 2 && renderNotifications()}
      {step === 3 && renderLocation()}
    </SafeAreaView>
  );
};

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContainer: { padding: 24 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  backButton: { padding: 16 },
  
  logoText: { fontSize: 64, fontWeight: '900', color: Colors.primary, marginBottom: 8, letterSpacing: -2 },
  titleText: { fontSize: 24, fontWeight: 'bold', color: Colors.textMain, textAlign: 'center', marginBottom: 8 },
  subtitleText: { fontSize: 18, color: Colors.textSecondary, textAlign: 'center', marginBottom: 16 },
  descText: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: 32 },
  
  stepLabel: { fontSize: 14, fontWeight: '600', color: Colors.textLight, textTransform: 'uppercase', marginBottom: 8 },
  sectionTitle: { fontSize: 28, fontWeight: 'bold', color: Colors.textMain, marginBottom: 8 },
  subTitle: { fontSize: 18, color: Colors.textSecondary, marginBottom: 16 },
  
  emptyCard: { alignItems: 'center', padding: 20, marginVertical: 20, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, borderStyle: 'dashed', backgroundColor: Colors.grayBtn },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.textMain, marginTop: 8 },
  emptySub: { fontSize: 14, color: Colors.textSecondary },
  infoText: { fontSize: 15, color: Colors.textSecondary, fontStyle: 'italic', marginBottom: 16 },
  
  mockNotification: { backgroundColor: '#F2F2F2', borderRadius: 12, padding: 16, marginVertical: 24, borderLeftWidth: 4, borderLeftColor: Colors.primary },
  notifHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  notifAppName: { marginLeft: 6, fontWeight: '600', color: Colors.textMain },
  notifBody: { color: Colors.textSecondary, fontSize: 14 },
  
  //  Nouveaux styles pour la permission
  permissionBox: {
    backgroundColor: '#e8f5ec',
    borderRadius: 16,
    padding: 20,
    marginVertical: 24,
    alignItems: 'center',
    gap: 12,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textMain,
  },
  permissionDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: { opacity: 0.7 },
  
  skipButton: {
    marginTop: 16,
    alignItems: 'center',
    padding: 12,
  },
  skipButtonText: {
    fontSize: 14,
    color: Colors.textLight,
    fontWeight: '500',
  },
  
  secondaryButton: {
    backgroundColor: Colors.primaryLight,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  buttonText: { color: Colors.white, fontSize: 18, fontWeight: 'bold' },
  secondaryButtonText: { color: Colors.primary, fontSize: 16, fontWeight: '600' },
});

export default OnboardingScreen;