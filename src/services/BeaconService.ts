// src/services/BeaconService.ts
import { Platform, PermissionsAndroid, Alert, AppState } from 'react-native';
import Constants from 'expo-constants';
import database from './database';

//  Détection Expo Go
const isExpoGo = Constants.appOwnership === 'expo';

// Types partagés
export type BeaconDetected = {
  address: string;
  name: string;
  rssi: number;
  timestamp: Date;
};

type ScanCallback = (device: BeaconDetected) => void;
type VehicleDetectedCallback = (vehicle: { vehicleId: string; vehicleName: string }) => void;

// ─────────────────────────────────────────────
//  VERSION MOCK (Expo Go)
// ─────────────────────────────────────────────
class MockBeaconService {
  private scanTimeout?: NodeJS.Timeout;
  private backgroundInterval?: NodeJS.Timeout;

  async requestPermissions(): Promise<boolean> { return true; }
  async checkBluetoothEnabled(): Promise<boolean> { return true; }

  async startScanning(onDeviceDetected: ScanCallback): Promise<boolean> {
    console.log(' [MOCK] Scan démarré (Expo Go)');
    this.scanTimeout = setTimeout(() => {
      onDeviceDetected({
        address: 'AA:BB:CC:11:22:33',
        name: 'Voiture Simulée 🚗',
        rssi: -65,
        timestamp: new Date(),
      });
    }, 3000);
    return true;
  }

  stopScanning(): void {
    if (this.scanTimeout) clearTimeout(this.scanTimeout);
  }

  async startBackgroundDetection(onVehicleDetected: VehicleDetectedCallback): Promise<boolean> {
    console.log('🤖 [MOCK] Détection background démarrée');
    this.backgroundInterval = setInterval(() => {
      onVehicleDetected({ vehicleId: 'mock-vehicle', vehicleName: 'Ma Voiture (Mock)' });
    }, 20000);
    return true;
  }

  stopBackgroundDetection(): void {
    if (this.backgroundInterval) clearInterval(this.backgroundInterval);
  }

  destroy(): void {
    this.stopScanning();
    this.stopBackgroundDetection();
  }

  isScanningActive(): boolean { return !!this.scanTimeout || !!this.backgroundInterval; }
  async getBluetoothState(): Promise<string> { return 'PoweredOn'; }
}

// ─────────────────────────────────────────────
//  VERSION RÉELLE (Dev Client / APK)
// ─────────────────────────────────────────────
class RealBeaconService {
  //  Import natif UNIQUEMENT chargé si on n'est PAS sur Expo Go
  private bleManager?: any;
  private isScanning = false;
  private isBackgroundScanning = false;
  private scanCallback?: ScanCallback;
  private backgroundCallback?: VehicleDetectedCallback;
  private backgroundScanInterval?: number;
  private scannedAddresses = new Set<string>();

  constructor() {
    //  Import dynamique pour éviter le crash sur Expo Go
    if (!isExpoGo) {
      import('react-native-ble-plx').then(({ BleManager }) => {
        this.bleManager = new BleManager();
      }).catch(err => console.error('❌ Erreur import BleManager:', err));
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      if (Platform.Version >= 31) {
        const results = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]);
        return Object.values(results).every(r => r === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch { return false; }
  }

  async startScanning(onDeviceDetected: ScanCallback): Promise<boolean> {
    if (isExpoGo || !this.bleManager) return false;
    
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) return false;

    this.isScanning = true;
    this.scanCallback = onDeviceDetected;
    this.scannedAddresses.clear();

    try {
      await this.bleManager.startDeviceScan(null, { allowDuplicates: false }, (error: any, device: any) => {
        if (error || !device?.id) return;
        const beacon: BeaconDetected = {
          address: device.id.toLowerCase(),
          name: device.name?.trim() || 'Inconnu',
          rssi: device.rssi ?? 0,
          timestamp: new Date(),
        };
        if (this.scanCallback) this.scanCallback(beacon);
      });
      return true;
    } catch {
      this.isScanning = false;
      return false;
    }
  }

  stopScanning(): void {
    if (this.bleManager) this.bleManager.stopDeviceScan();
    this.isScanning = false;
    this.scanCallback = undefined;
  }

  async startBackgroundDetection(onVehicleDetected: VehicleDetectedCallback): Promise<boolean> {
    if (isExpoGo || !this.bleManager) return false;
    
    this.isBackgroundScanning = true;
    this.backgroundCallback = onVehicleDetected;
    
    this.backgroundScanInterval = setInterval(async () => {
      await this.performBackgroundScan();
    }, 30000);
    
    return true;
  }

  stopBackgroundDetection(): void {
    if (this.backgroundScanInterval) clearInterval(this.backgroundScanInterval);
    if (this.bleManager) this.bleManager.stopDeviceScan();
    this.isBackgroundScanning = false;
    this.backgroundCallback = undefined;
    this.scannedAddresses.clear();
  }

  private async performBackgroundScan(): Promise<void> {
    if (!this.bleManager) return;
    
    const registeredBeacons = await database.getRegisteredBeacons('user-001');
    if (registeredBeacons.length === 0) return;

    const knownAddresses = new Set(registeredBeacons.map(b => b.beaconAddress.toLowerCase()));

    return new Promise<void>((resolve) => {
      let found = false;
      const timeout = setTimeout(() => {
        this.bleManager?.stopDeviceScan();
        resolve();
      }, 5000);

      this.bleManager.startDeviceScan(null, { allowDuplicates: false }, async (error: any, device: any) => {
        if (error || !device?.id) return;
        const address = device.id.toLowerCase();
        
        if (knownAddresses.has(address) && !this.scannedAddresses.has(address) && !found) {
          found = true;
          clearTimeout(timeout);
          this.bleManager?.stopDeviceScan();
          this.scannedAddresses.add(address);

          const vehicle = await database.getVehicleByBeaconAddress(address);
          if (vehicle && this.backgroundCallback) {
            this.backgroundCallback(vehicle);
          }
          resolve();
        }
      });
    });
  }

  destroy(): void {
    this.stopScanning();
    this.stopBackgroundDetection();
    if (this.bleManager) this.bleManager.destroy();
  }

  isScanningActive(): boolean { return this.isScanning || this.isBackgroundScanning; }
  
  async getBluetoothState(): Promise<string> {
    if (!this.bleManager) return 'Unknown';
    try { return await this.bleManager.state(); } 
    catch { return 'Unknown'; }
  }
}

// ─────────────────────────────────────────────
//  Export du bon service selon l'environnement
// ─────────────────────────────────────────────
const beaconService = isExpoGo 
  ? new MockBeaconService() 
  : new RealBeaconService();

export default beaconService;