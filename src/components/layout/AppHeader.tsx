import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Colors from '../../theme/Colors';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  onMenuPress?: () => void; 
}

const AppHeader: React.FC<AppHeaderProps> = ({ 
  title = 'IK', 
  showBack = false, 
  onBackPress,
  onMenuPress 
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.header, 
      { paddingTop: 16 + insets.top }
    ]}>
      {/* Bouton Retour ou Menu Hamburger */}
      {showBack ? (
        <TouchableOpacity onPress={onBackPress} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
      ) : onMenuPress ? (
        <TouchableOpacity onPress={onMenuPress} style={styles.iconButton}>
          <Ionicons name="menu-outline" size={26} color={Colors.primary}  />
        </TouchableOpacity>
      ) : (
        <View style={styles.iconButton} />
      )}

      {/* Titre centré */}
      <Text style={styles.title}>{title}</Text>

      {/* Espace vide à droite pour équilibrer */}
      <View style={styles.iconButton} />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
});

export default AppHeader;