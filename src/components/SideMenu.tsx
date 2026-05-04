import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '../theme/Colors';

interface SideMenuProps {
  visible: boolean;
  onClose: () => void;
  totalDistance?: number;
  onShowGuide: () => void;
}

const { width } = Dimensions.get('window');
const MENU_WIDTH = Math.min(width * 0.85, 320);

const SideMenu: React.FC<SideMenuProps> = ({
  visible,
  onClose,
  totalDistance = 0,
  onShowGuide,
}) => {
  const [isKm, setIsKm] = useState(true);

  const handleToggleUnit = () => {
    setIsKm(!isKm);
    Alert.alert(
      'Unité changée',
      `Les distances seront désormais affichées en ${!isKm ? 'kilomètres (km)' : 'miles (mi)'}`,
      [{ text: 'OK' }]
    );
  };

  const handleContact = () => {
    Linking.openURL('mailto:contact@isium.fr');
  };

  const handleRateApp = () => {
    // Pourrait ouvrir le Play Store / App Store
    Alert.alert('Merci !', 'Lien vers le store à implémenter');
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Supprimer mon compte',
      'Cette action est irréversible. Toutes vos données seront supprimées. Continuer ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => Alert.alert('Info', 'Fonctionnalité à implémenter avec un backend'),
        },
      ]
    );
  };

  const handleShowGuide = async () => {
    onClose();
    // Reset le flag onboarding pour revoir le guide
    await AsyncStorage.removeItem('hasSeenOnboarding');
    onShowGuide();
  };

  const menuItems = [
    {
      icon: 'person-outline',
      iconType: 'ion',
      title: 'Vous n\'êtes pas enregistrés',
      subtitle: '',
      onPress: () => Alert.alert('Info', 'Inscription à implémenter'),
    },
    {
      icon: 'logo-instagram', // Remplacer par logo iK custom
      iconType: 'ion',
      title: 'Abonnement IK',
      subtitle: 'Vous êtes abonné(e) à IK',
      onPress: () => Alert.alert('Abonnement', 'Page d\'abonnement à implémenter'),
      showLogo: true,
    },
    {
      icon: 'ruler-outline',
      iconType: 'ion',
      title: 'Unité de longueur',
      subtitle: 'Enregistrement des trajets en :',
      onPress: handleToggleUnit,
      showToggle: true,
      toggleValue: isKm,
      toggleLabel: 'km / mi',
    },
    {
      icon: 'mail-outline',
      iconType: 'ion',
      title: 'Nous contacter',
      subtitle: 'contact@isium.fr',
      onPress: handleContact,
    },
    {
      icon: 'globe-outline',
      iconType: 'ion',
      title: 'Langues',
      subtitle: '',
      onPress: () => Alert.alert('Langues', 'Sélecteur de langue à implémenter'),
    },
    {
      icon: 'information-circle-outline',
      iconType: 'ion',
      title: 'Afficher le guide',
      subtitle: '',
      onPress: handleShowGuide,
    },
    {
      icon: 'star',
      iconType: 'ion',
      title: 'Noter l\'application',
      subtitle: '',
      onPress: handleRateApp,
      filled: true,
    },
    {
      icon: 'person-remove-outline',
      iconType: 'ion',
      title: 'Supprimer mon compte',
      subtitle: '',
      onPress: handleDeleteAccount,
      danger: true,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        
        <View style={[styles.menu, { width: MENU_WIDTH }]}>
          {/* Header du menu */}
          <View style={styles.menuHeader}>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>IK - Suivi kilométriques</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Liste des items */}
          <View style={styles.menuContent}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.menuItem, item.danger && styles.menuItemDanger]}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.menuItemLeft}>
                  {item.showLogo ? (
                    <View style={styles.logoIK}>
                      <Text style={styles.logoText}>iK</Text>
                    </View>
                  ) : (
                    <View style={styles.iconContainer}>
                      <Ionicons
                        name={item.icon as any}
                        size={22}
                        color={item.danger ? '#ff3b30' : Colors.textMain}
                      />
                    </View>
                  )}
                  <View style={styles.menuItemText}>
                    <Text
                      style={[
                        styles.menuItemTitle,
                        item.danger && styles.menuItemTitleDanger,
                      ]}
                    >
                      {item.title}
                    </Text>
                    {item.subtitle ? (
                      <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                    ) : null}
                  </View>
                </View>

                {item.showToggle && (
                  <View style={styles.toggleContainer}>
                    <View
                      style={[
                        styles.toggle,
                        item.toggleValue && styles.toggleActive,
                      ]}
                    >
                      <View
                        style={[
                          styles.toggleKnob,
                          item.toggleValue && styles.toggleKnobActive,
                        ]}
                      />
                    </View>
                    <Text style={styles.toggleLabel}>
                      {item.toggleValue ? 'km' : 'mi'}
                    </Text>
                  </View>
                )}

                {!item.showToggle && (
                  <Ionicons name="chevron-forward" size={18} color="#ccc" />
                )}
              </TouchableOpacity>
            ))}

            {/* Version de l'application */}
            <View style={styles.menuItem}>
              <View style={styles.menuItemLeft}>
                <View style={styles.iconContainer}>
                  <Ionicons name="pricetag-outline" size={22} color={Colors.textMain} />
                </View>
                <View style={styles.menuItemText}>
                  <Text style={styles.menuItemTitle}>Version de l'application</Text>
                  <Text style={styles.versionText}>1.0.3083.44</Text>
                </View>
              </View>
            </View>

            {/* Footer avec distance totale et logo Isium */}
            <View style={styles.footer}>
              <View style={styles.distanceBox}>
                <Text style={styles.distanceLabel}>DISTANCE TOTALE :</Text>
                <Text style={styles.distanceValue}>{totalDistance.toFixed(0)} km</Text>
              </View>
              <Text style={styles.isiumLogo}>Isium</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  overlayTouchable: {
    flex: 1,
  },
  menu: {
    backgroundColor: '#fff',
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  menuContent: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemDanger: {
    borderBottomColor: '#ffebee',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIK: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primary,
  },
  menuItemText: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textMain,
  },
  menuItemTitleDanger: {
    color: '#ff3b30',
    fontWeight: '600',
  },
  menuItemSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  versionText: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    padding: 2,
  },
  toggleActive: {
    backgroundColor: Colors.primary,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  toggleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    width: 20,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 'auto',
    backgroundColor: '#fafafa',
  },
  distanceBox: {
    alignItems: 'flex-start',
  },
  distanceLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#888',
    letterSpacing: 0.5,
  },
  distanceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
  },
  isiumLogo: {
    fontSize: 28,
    fontWeight: '300',
    color: '#888',
    fontStyle: 'italic',
  },
});

export default SideMenu;