// src/services/BeaconService.mock.ts
//  Version simulée pour Expo Go (sans code natif)

import { Alert } from 'react-native';
import database from './database';

export type BeaconDetected = {
  address: string;
  name: string;
  rssi: number;
  timestamp: Date;
};

type ScanCallback = (device: BeaconDetected) => void;
type VehicleDetectedCallback = (vehicle: { vehicleId: string; vehicleName: string }) => void;

class MockBeaconService {
  private scanInterval?: NodeJS.Timeout;
  private backgroundInterval?: NodeJS.Timeout;

  async requestPermissions(): Promise<boolean> {
    //  Toujours "autorisé" en simulation
    return true;
  }

  async checkBluetoothEnabled(): Promise<boolean> {
    return true;
  }

  async startScanning(onDeviceDetected: ScanCallback): Promise<boolean> {
    console.log('🤖 [MOCK] Scan Bluetooth démarré (Expo Go)');
    
    // Simule la découverte d'un appareil après 3 secondes
    this.scanInterval = setTimeout(() => {
      onDeviceDetected({
        address: 'AA:BB:CC:11:22:33',
        name: 'Voiture Simulée 🚗',
        rssi: -65,
        timestamp: new Date(),
      });
      console.log('🤖 [MOCK] Appareil trouvé !');
    }, 3000);

    return true;
  }

  stopScanning(): void {
    if (this.scanInterval) clearTimeout(this.scanInterval);
    console.log('🤖 [MOCK] Scan arrêté');
  }

  async startBackgroundDetection(onVehicleDetected: VehicleDetectedCallback): Promise<boolean> {
    console.log('🤖 [MOCK] Détection background démarrée');
    
    // Simule une détection toutes les 20 secondes
    this.backgroundInterval = setInterval(() => {
      // Simule la détection d'un véhicule connu
      onVehicleDetected({
        vehicleId: 'user-001-vehicle',
        vehicleName: 'Ma Voiture (Mock)',
      });
    }, 20000);

    return true;
  }

  stopBackgroundDetection(): void {
    if (this.backgroundInterval) clearInterval(this.backgroundInterval);
    console.log(' [MOCK] Détection background arrêtée');
  }

  destroy(): void {
    this.stopScanning();
    this.stopBackgroundDetection();
  }

  isScanningActive(): boolean {
    return !!this.scanInterval || !!this.backgroundInterval;
  }

  async getBluetoothState(): Promise<string> {
    return 'PoweredOn';
  }
}

export default new MockBeaconService();