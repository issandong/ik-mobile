import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet, SafeAreaView,
  ActivityIndicator, Alert, Modal, Switch, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import beaconService, { BeaconDetected } from '../services/BeaconService';
import database from '../services/database';
import Colors from '../theme/Colors';

interface BeaconPairingScreenProps {
  vehicleId: string;
  vehicleName: string;
  currentBeaconAddress?: string; // Si déjà appairé
  onBack: () => void;
  onBeaconLinked: (beaconAddress: string, beaconName: string) => void;
  onBackgroundScanToggled: (enabled: boolean) => void;
  isBackgroundScanEnabled: boolean;
}

const BeaconPairingScreen: React.FC<BeaconPairingScreenProps> = ({
  vehicleId,
  vehicleName,
  currentBeaconAddress,
  onBack,
  onBeaconLinked,
  onBackgroundScanToggled,
  isBackgroundScanEnabled,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<BeaconDetected[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<BeaconDetected | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [loading, setLoading] = useState(false);

  //  Démarrer le scan au montage
  useEffect(() => {
    startScan();
    return () => beaconService.stopScanning();
  }, []);

  const startScan = async () => {
    const hasPermission = await beaconService.requestPermissions();
    if (!hasPermission) {
      Alert.alert('Permission refusée', 'Activez Bluetooth et Localisation dans Paramètres');
      return;
    }

    setIsScanning(true);
    setDevices([]);

    beaconService.startScanning((device) => {
      // Éviter les doublons
      setDevices(prev => {
        if (prev.find(d => d.address === device.address)) return prev;
        return [...prev, device];
      });
    });
  };

  const stopScan = () => {
    beaconService.stopScanning();
    setIsScanning(false);
  };

  const handleDevicePress = (device: BeaconDetected) => {
    setSelectedDevice(device);
    setShowLinkModal(true);
  };

  const handleLinkBeacon = async () => {
    if (!selectedDevice) return;
    setLoading(true);

    try {
      // Si un beacon est déjà lié, proposer de le remplacer
      if (currentBeaconAddress) {
        Alert.alert(
          'Beacon déjà lié',
          `Ce véhicule est déjà associé à un beacon.\n\nRemplacer l'association actuelle ?`,
          [
            { text: 'Annuler', style: 'cancel', onPress: () => setLoading(false) },
            {
              text: 'Remplacer',
              style: 'destructive',
              onPress: async () => {
                await database.linkBeaconToVehicle(vehicleId, selectedDevice.address, selectedDevice.name);
                Alert.alert(' Succès', `Beacon "${selectedDevice.name}" lié à ${vehicleName}`);
                onBeaconLinked(selectedDevice.address, selectedDevice.name);
                onBack();
              },
            },
          ]
        );
      } else {
        // Première liaison
        await database.linkBeaconToVehicle(vehicleId, selectedDevice.address, selectedDevice.name);
        Alert.alert(' Succès', `Beacon "${selectedDevice.name}" lié à ${vehicleName}`);
        onBeaconLinked(selectedDevice.address, selectedDevice.name);
        onBack();
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de lier le beacon');
    } finally {
      setLoading(false);
      setShowLinkModal(false);
      setSelectedDevice(null);
    }
  };

        const handleToggleBackgroundScan = async (enabled: boolean) => {
        if (enabled) {
            const hasPermission = await beaconService.requestPermissions();
            if (!hasPermission) {
            Alert.alert('Permission refusée', 'Activez Bluetooth et Localisation pour la détection automatique');
            return;
            }
            
            Alert.alert(
            ' Détection en arrière-plan',
            'IK scannera périodiquement les beacons autour de vous pour proposer automatiquement de démarrer un trajet.\n\n⚠️ Cela peut légèrement augmenter la consommation de batterie.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                text: 'Activer',
                onPress: async () => {
                    onBackgroundScanToggled(true);
                    
                    //  Callback requise par startBackgroundDetection
                    await beaconService.startBackgroundDetection((vehicle) => {
                    Alert.alert(
                        ` ${vehicle.vehicleName} détectée`,
                        'Voulez-vous démarrer un trajet maintenant ?',
                        [
                        { text: 'Plus tard', style: 'cancel' },
                        {
                            text: ' Démarrer',
                            onPress: () => {
                            //  Démarre un trajet avec le véhicule détecté
                            // À adapter selon ta navigation
                            console.log('🚀 Démarrage trajet avec:', vehicle.vehicleId);
                            },
                        },
                        ]
                    );
                    });
                },
                },
            ]
            );
        } else {
            onBackgroundScanToggled(false);
            beaconService.stopBackgroundDetection();
        }
        };

  const renderItem = ({ item }: { item: BeaconDetected }) => {
    const isCurrentBeacon = item.address.toLowerCase() === currentBeaconAddress?.toLowerCase();
    const signalStrength = item.rssi < -80 ? 'Faible' : item.rssi < -60 ? 'Moyen' : 'Fort';
    const signalColor = item.rssi < -80 ? '#ff6b6b' : item.rssi < -60 ? '#feca57' : '#2d8a45';

    return (
      <TouchableOpacity
        style={[styles.deviceCard, isCurrentBeacon && styles.deviceCardCurrent]}
        onPress={() => !isCurrentBeacon && handleDevicePress(item)}
        disabled={isCurrentBeacon || loading}
      >
        <View style={styles.deviceInfo}>
          <View style={styles.deviceHeader}>
            <Ionicons name="bluetooth" size={20} color={isCurrentBeacon ? Colors.primary : '#555'} />
            <Text style={[styles.deviceName, isCurrentBeacon && styles.deviceNameCurrent]}>
              {item.name || 'Inconnu'}
            </Text>
            {isCurrentBeacon && (
              <View style={styles.currentBadge}>
                <Text style={styles.currentBadgeText}>Lié</Text>
              </View>
            )}
          </View>
          <Text style={styles.deviceAddress}>{item.address}</Text>
          <View style={styles.signalRow}>
            <Text style={styles.signalLabel}>Signal :</Text>
            <View style={[styles.signalDot, { backgroundColor: signalColor }]} />
            <Text style={[styles.signalText, { color: signalColor }]}>{signalStrength} ({item.rssi} dBm)</Text>
          </View>
        </View>
        {!isCurrentBeacon && (
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.textMain} />
        </TouchableOpacity>
        <Text style={styles.title}>Appairage Beacon</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Info véhicule */}
      <View style={styles.vehicleInfo}>
        <MaterialCommunityIcons name="car-outline" size={24} color={Colors.primary} />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.vehicleName}>{vehicleName}</Text>
          {currentBeaconAddress && (
            <Text style={styles.currentBeaconText}>
              Beacon actuel : {currentBeaconAddress.slice(-6).toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      {/* Toggle Background Scan */}
      <View style={styles.backgroundScanRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.backgroundScanTitle}>🔍 Détection automatique</Text>
          <Text style={styles.backgroundScanSubtitle}>
            Scanner en arrière-plan pour ne manquer aucun trajet
          </Text>
        </View>
        <Switch
          value={isBackgroundScanEnabled}
          onValueChange={handleToggleBackgroundScan}
          trackColor={{ false: '#e0e0e0', true: '#a3d9b1' }}
          thumbColor={isBackgroundScanEnabled ? Colors.primary : '#f4f3f4'}
        />
      </View>

      {/* Section Scan */}
      <View style={styles.scanSection}>
        <View style={styles.scanHeader}>
          <Text style={styles.scanTitle}>Appareils Bluetooth à proximité</Text>
          <TouchableOpacity 
            style={[styles.scanBtn, isScanning && styles.scanBtnActive]} 
            onPress={isScanning ? stopScan : startScan}
            disabled={loading}
          >
            <Ionicons 
              name={isScanning ? 'stop-circle-outline' : 'refresh-circle-outline'} 
              size={18} 
              color={isScanning ? '#ff3b30' : Colors.primary} 
            />
            <Text style={[styles.scanBtnText, isScanning && styles.scanBtnTextActive]}>
              {isScanning ? 'Arrêter' : 'Actualiser'}
            </Text>
          </TouchableOpacity>
        </View>

        {isScanning && (
          <View style={styles.scanningIndicator}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.scanningText}>Recherche d'appareils...</Text>
          </View>
        )}

        <FlatList
          data={devices}
          renderItem={renderItem}
          keyExtractor={(item) => item.address}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="bluetooth-outline" size={48} color="#ccc" />
              <Text style={styles.emptyTitle}>Aucun appareil trouvé</Text>
              <Text style={styles.emptySubtitle}>
                {isScanning 
                  ? 'Approchez-vous d\'un beacon et patientez...' 
                  : 'Appuyez sur "Actualiser" pour scanner'}
              </Text>
            </View>
          }
        />
      </View>

      {/* Modal de liaison */}
      <Modal visible={showLinkModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Lier ce beacon ?</Text>
              <TouchableOpacity onPress={() => { setShowLinkModal(false); setSelectedDevice(null); }}>
                <Ionicons name="close-circle-outline" size={28} color="#888" />
              </TouchableOpacity>
            </View>

            {selectedDevice && (
              <>
                <View style={styles.modalDevice}>
                  <Ionicons name="bluetooth" size={32} color={Colors.primary} />
                  <Text style={styles.modalDeviceName}>{selectedDevice.name || 'Inconnu'}</Text>
                  <Text style={styles.modalDeviceAddress}>{selectedDevice.address}</Text>
                  <Text style={styles.modalDeviceSignal}>
                    Signal : {selectedDevice.rssi} dBm
                  </Text>
                </View>

                <Text style={styles.modalHint}>
                  Ce beacon sera associé à <Text style={{ fontWeight: '600' }}>{vehicleName}</Text>. 
                  IK proposera automatiquement de démarrer un trajet lorsque cet appareil sera détecté.
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity 
                    style={[styles.modalBtn, styles.modalBtnCancel]} 
                    onPress={() => { setShowLinkModal(false); setSelectedDevice(null); }}
                    disabled={loading}
                  >
                    <Text style={styles.modalBtnCancelText}>Annuler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.modalBtn, styles.modalBtnLink, loading && styles.modalBtnDisabled]} 
                    onPress={handleLinkBeacon}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.modalBtnLinkText}>
                        {currentBeaconAddress ? '🔄 Remplacer' : '✅ Lier'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Import nécessaire pour l'icône voiture
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default BeaconPairingScreen;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  backBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '600', color: '#111' },
  
  vehicleInfo: {
    flexDirection: 'row', alignItems: 'center', padding: 20,
    backgroundColor: '#f8f8f6', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  vehicleName: { fontSize: 16, fontWeight: '600', color: '#111' },
  currentBeaconText: { fontSize: 12, color: '#888', marginTop: 2 },
  
  backgroundScanRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  backgroundScanTitle: { fontSize: 14, fontWeight: '600', color: '#111' },
  backgroundScanSubtitle: { fontSize: 12, color: '#888', marginTop: 2 },
  
  scanSection: { flex: 1 },
  scanHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  scanTitle: { fontSize: 14, fontWeight: '600', color: '#111' },
  scanBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  scanBtnActive: { backgroundColor: '#ffebee' },
  scanBtnText: { fontSize: 12, fontWeight: '500', color: Colors.primary },
  scanBtnTextActive: { color: '#ff3b30' },
  
  scanningIndicator: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 12, backgroundColor: '#f8f8f6', marginHorizontal: 20, marginVertical: 8, borderRadius: 10,
  },
  scanningText: { fontSize: 12, color: '#666' },
  
  list: { padding: 20, gap: 10 },
  deviceCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, borderRadius: 12, backgroundColor: '#f8f8f6', borderWidth: 1, borderColor: '#e8e8e4',
  },
  deviceCardCurrent: { backgroundColor: '#e8f5ec', borderColor: Colors.primary },
  deviceInfo: { flex: 1, marginRight: 12 },
  deviceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deviceName: { fontSize: 14, fontWeight: '500', color: '#111', flex: 1 },
  deviceNameCurrent: { color: Colors.primary },
  currentBadge: {
    backgroundColor: Colors.primary, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 10, marginLeft: 8,
  },
  currentBadgeText: { fontSize: 10, fontWeight: '600', color: '#fff' },
  deviceAddress: { fontSize: 11, color: '#888', marginTop: 4, fontFamily: 'monospace' },
  signalRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  signalLabel: { fontSize: 11, color: '#666' },
  signalDot: { width: 8, height: 8, borderRadius: 4 },
  signalText: { fontSize: 11, fontWeight: '500' },
  
  emptyState: { alignItems: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 14, fontWeight: '600', color: '#111' },
  emptySubtitle: { fontSize: 12, color: '#888', textAlign: 'center' },
  
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff', borderRadius: 20, padding: 24, margin: 20, maxWidth: 400,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111' },
  modalDevice: { alignItems: 'center', marginBottom: 20, padding: 16, backgroundColor: '#f8f8f6', borderRadius: 12 },
  modalDeviceName: { fontSize: 16, fontWeight: '600', color: '#111', marginTop: 8 },
  modalDeviceAddress: { fontSize: 12, color: '#888', fontFamily: 'monospace', marginTop: 4 },
  modalDeviceSignal: { fontSize: 12, color: '#666', marginTop: 4 },
  modalHint: { fontSize: 13, color: '#666', textAlign: 'center', marginBottom: 24, lineHeight: 18 },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalBtnCancel: { backgroundColor: '#f0f0f0' },
  modalBtnCancelText: { fontSize: 14, fontWeight: '600', color: '#111' },
  modalBtnLink: { backgroundColor: Colors.primary },
  modalBtnLinkText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  modalBtnDisabled: { opacity: 0.7 },
});