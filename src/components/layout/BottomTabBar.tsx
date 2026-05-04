// src/components/layout/BottomTabBar.tsx
import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import Colors from '../../theme/Colors';

export type TabKey = 'vehicle' | 'expenses' | 'trip' | 'destination';

interface BottomTabBarProps {
  activeTab: TabKey;
  onTabPress: (tab: TabKey) => void;
}

const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabPress }) => {
  const insets = useSafeAreaInsets(); //  Hook pour la zone de sécurité

  const tabs: { key: TabKey; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
    { key: 'vehicle', icon: 'car-outline', label: 'Véhicule' },
    { key: 'expenses', icon: 'receipt-outline', label: 'N. de frais' },
    { key: 'trip', icon: 'map-outline', label: 'Trajets' },
    { key: 'destination', icon: 'location-outline', label: 'Destinations' },
  ];

  return (
    <View style={[
      styles.tabBar,
      { 
        paddingBottom: 12 + insets.bottom, //  Padding dynamique pour Android/iOS
        borderBottomWidth: insets.bottom > 0 ? 0 : 1, // Supprime bordure si padding présent
      }
    ]}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabItem}
            onPress={() => onTabPress(tab.key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={tab.icon}
              size={24}
              color={isActive ? Colors.primary : Colors.textLight}
            />
            <Text style={[
              styles.tabLabel,
              { color: isActive ? Colors.primary : Colors.textLight }
            ]}>
              {tab.label}
            </Text>
            {isActive && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    // Height géré par le padding + contenu
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    flex: 1,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 2, // Ajusté pour être au-dessus du padding safe area
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});

export default BottomTabBar;