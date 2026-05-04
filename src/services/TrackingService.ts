import * as Location from 'expo-location';
import { calculateDistance } from '../utils/distance';
import './LocationTask';
import database from './database';
import { LOCATION_TASK_NAME } from './LocationTask';

export type TrackingState = {
  isActive: boolean;
  isPaused: boolean;
  distance: number;
  elapsedSeconds: number;
  positions: { latitude: number; longitude: number }[];
  vehicleId?: string;
  destinationId?: string;
  comment?: string;
};

class TrackingService {
  private state: TrackingState = {
    isActive: false,
    isPaused: false,
    distance: 0,
    elapsedSeconds: 0,
    positions: [],
  };

  private listeners: ((state: TrackingState) => void)[] = [];
  private subscription: Location.LocationSubscription | null = null;
  private uiTimer: ReturnType<typeof setInterval> | null = null;
  private lastCoord: Location.LocationObject | null = null;

  //  HORLOGE PAR TIMESTAMPS (Survie au verrouillage / arrière-plan)
  private startTime: number = 0;
  private pauseStartTime: number = 0;
  private totalPausedMs: number = 0;

  private calculateElapsed(): number {
    if (!this.startTime) return 0;
    const now = Date.now();
    let elapsed = now - this.startTime - this.totalPausedMs;
    
    if (this.state.isPaused && this.pauseStartTime) {
      elapsed -= (now - this.pauseStartTime);
    }
    
    return Math.max(0, Math.floor(elapsed / 1000));
  }

  getState(): TrackingState {
    return { ...this.state, elapsedSeconds: this.calculateElapsed() };
  }

  subscribe(callback: (state: TrackingState) => void) {
    this.listeners.push(callback);
    callback(this.getState()); // Envoie l'état initial immédiatement
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notify() {
    const newState = this.getState();
    this.state = newState; //  Met à jour la référence pour React
    this.listeners.forEach(cb => cb(newState));
  }

  async start(vehicleId?: string, destinationId?: string, comment?: string) {
    if (this.state.isActive) return;

    //  Permission premier plan
    const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
    if (fgStatus !== 'granted') {
      alert('Permission de localisation requise');
      return;
    }

    //  Permission arrière-plan (garde le GPS actif écran verrouillé)
    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    if (bgStatus !== 'granted') {
      console.warn('Mode arrière-plan non autorisé. Le GPS pourrait se couper en veille prolongée.');
    }

   const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);

if (!isRunning) {
  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.High,
    timeInterval: 5000,
    distanceInterval: 5,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "Tracking actif",
      notificationBody: "Votre trajet est en cours",
    },
  });
};

    // Initialisation des timestamps & état
    this.startTime = Date.now();
    this.totalPausedMs = 0;
    this.pauseStartTime = 0;

    this.state = {
      isActive: true,
      isPaused: false,
      distance: 0,
      elapsedSeconds: 0,
      positions: [],
      vehicleId,
      destinationId,
      comment,
    };
    this.notify();

    // 📡 Démarrage du suivi GPS
    this.subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 1000,
        distanceInterval: 5,
      },
      (loc) => this.handleLocation(loc)
    );

    // Position initiale
    const current = await Location.getCurrentPositionAsync({});
    this.lastCoord = null;
    this.state.positions = [{ latitude: current.coords.latitude, longitude: current.coords.longitude }];
    this.notify();

    //  Timer UI léger (rafraîchit l'affichage chaque seconde sans calculer le temps)
    this.uiTimer = setInterval(() => this.notify(), 1000);
  }

async stop() {
  if (!this.state.isActive) return;

  this.subscription?.remove();
  this.subscription = null;

  if (this.uiTimer) clearInterval(this.uiTimer);
  this.uiTimer = null;

  //  STOP BACKGROUND TRACKING
  const isRunning = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (isRunning) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }

  this.lastCoord = null;

  this.state = { ...this.state, isActive: false, isPaused: false };
  this.notify();
}

  pause() {
    if (!this.state.isActive || this.state.isPaused) return;
    this.state.isPaused = true;
    this.pauseStartTime = Date.now();
    this.notify();
  }

  resume() {
    if (!this.state.isActive || !this.state.isPaused) return;
    if (this.pauseStartTime) {
      this.totalPausedMs += Date.now() - this.pauseStartTime;
      this.pauseStartTime = 0;
    }
    this.state.isPaused = false;
    this.notify();
  }

private handleLocation(location: Location.LocationObject) {
  if (this.state.isPaused) return;

  if (!location.coords.accuracy || location.coords.accuracy > 20) {
    this.lastCoord = location; 
    return;
  }

  if (this.lastCoord) {
    const dist = calculateDistance(
      this.lastCoord.coords.latitude,
      this.lastCoord.coords.longitude,
      location.coords.latitude,
      location.coords.longitude
    );

    if (dist > 0.001 && dist < 2) {
      const newPos = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      this.state = {
        ...this.state,
        distance: this.state.distance + dist,
        positions: [...this.state.positions, newPos],
      };

      this.notify();
    }
  }

  //  TOUJOURS mettre à jour
  this.lastCoord = location;
}

  //  MÉTHODE POUR RAFRAÎCHIR L'UI AU RETOUR EN PREMIER PLAN
async refreshFromDatabase(tripId: string) {
  if (!tripId) return;
  
  const positions = await database.getPositionsForTrip(tripId);
  if (positions.length < 2) return;
  
  // Recalculer la distance totale depuis les positions en DB
  let totalDist = 0;
  for (let i = 1; i < positions.length; i++) {
    const dist = calculateDistance(
      positions[i-1].latitude, positions[i-1].longitude,
      positions[i].latitude, positions[i].longitude
    );
    totalDist += dist;
  }
  
  // Mettre à jour l'état
  this.state = {
    ...this.state,
    distance: totalDist / 1000, // km
    positions: positions.slice(-100), // Garde les 100 derniers pour l'UI
  };
  this.notify();
}
}

export const trackingService = new TrackingService();
console.log(' TrackingService.ts: instance créée et exportée');  //  Log de confirmation