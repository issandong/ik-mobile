import { Platform } from 'react-native';
import Constants from 'expo-constants';

// ✅ Détection fiable d'Expo Go
export const isExpoGo = () => {
  return Constants.appOwnership === 'expo';
};

// ✅ Détection du Dev Client ou APK
export const isDevClient = () => {
  return Constants.appOwnership === 'standalone' || Constants.appOwnership === 'guest';
};