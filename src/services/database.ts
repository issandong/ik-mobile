import * as SQLite from 'expo-sqlite';
import { Expense, ExpenseCategory } from '../types/Expense';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DB_NAME = 'ik_database.db';
const DB_VERSION = 3;

const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  
  CREATE TABLE IF NOT EXISTS comptes (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    code_client TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  
  CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    compte_id TEXT NOT NULL,
    nom TEXT NOT NULL,
    immatriculation TEXT,
    taux_remboursement REAL DEFAULT 0,
    co2 REAL,
    bluetooth_id TEXT,
    favori INTEGER DEFAULT 0,
    sync_status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS destinations (
    id TEXT PRIMARY KEY,
    compte_id TEXT NOT NULL,
    nom TEXT NOT NULL,
    adresse TEXT,
    latitude REAL,
    longitude REAL,
    sync_status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    compte_id TEXT NOT NULL,
    vehicle_id TEXT,
    destination_id TEXT,
    date_debut DATETIME,
    date_fin DATETIME,
    distance_km REAL DEFAULT 0,
    statut TEXT DEFAULT 'active', 
    commentaire TEXT,
    sync_status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    compte_id TEXT NOT NULL,
    trip_id TEXT,
    categorie TEXT NOT NULL,
    montant REAL DEFAULT 0,
    date_frais DATETIME,
    chemin_photo TEXT,
    ocr_data TEXT,
    sync_status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS trip_positions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    horodatage DATETIME DEFAULT CURRENT_TIMESTAMP,
    precision_m REAL
  );

  CREATE INDEX IF NOT EXISTS idx_trips_compte ON trips(compte_id);
  CREATE INDEX IF NOT EXISTS idx_trips_date ON trips(date_debut);
`;

class DatabaseService {
  private db: SQLite.SQLiteDatabase | null = null;
  private isReady: boolean = false;
  private isInitializing: boolean = false;

  async init() {
    if (this.isReady) return;
    if (this.isInitializing) {
      while (this.isInitializing) await new Promise(r => setTimeout(r, 100));
      return;
    }

    this.isInitializing = true;
    
    try {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      
      let currentVersion = 0;
      try {
        const result = await db.getFirstAsync('PRAGMA user_version');
        currentVersion = result?.user_version || 0;
      } catch (e) {}
      
      if (currentVersion < DB_VERSION) {
        console.log(`🔄 Migration: v${currentVersion} → v${DB_VERSION}`);
        await db.execAsync(`
          DROP TABLE IF EXISTS trip_positions;
          DROP TABLE IF EXISTS expenses;
          DROP TABLE IF EXISTS trips;
          DROP TABLE IF EXISTS destinations;
          DROP TABLE IF EXISTS vehicles;
          DROP TABLE IF EXISTS comptes;
          PRAGMA user_version = ${DB_VERSION};
        `);
      }
      
      await db.execAsync(SCHEMA_SQL);
      
      // Compte de test pour le développement
      try {
        await db.runAsync(
          `INSERT OR IGNORE INTO comptes (id, email, code_client) VALUES (?, ?, ?)`,
          ['user-001', 'dev@test.com', 'DEV001']
        );
        console.log(' Compte de test créé: user-001');
      } catch (e) {}
      
      this.db = db;
      this.isReady = true;
      console.log(` Base de données IK v${DB_VERSION} prête`);
      
    } catch (error: any) {
      console.error(' Erreur init DB:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  private async getDb() {
    if (!this.db) await this.init();
    if (!this.db) throw new Error('Impossible d\'ouvrir la base de données');
    return this.db;
  }

  // --- COMPTES ---
  async getOrCreateCompte(email: string, codeClient?: string) {
    const db = await this.getDb();
    // @ts-ignore
    const existing = await db.getFirstAsync(`SELECT id FROM comptes WHERE email = ?`, [email]);
    if (existing) return existing.id;
    
    const compteId = Date.now().toString() + Math.random().toString().slice(2, 7);
    // @ts-ignore
    await db.runAsync(`INSERT INTO comptes (id, email, code_client) VALUES (?, ?, ?)`, [compteId, email, codeClient || null]);
    return compteId;
  }

  // --- VÉHICULES ---
  async createVehicle(data: { compteId: string; nom: string; immatriculation?: string; tauxRemboursement?: number; co2?: number; bluetoothId?: string; favori?: boolean }) {
    const db = await this.getDb();
    const vehicleId = Date.now().toString() + Math.random().toString().slice(2, 7);
    // @ts-ignore
    await db.runAsync(
      `INSERT INTO vehicles (id, compte_id, nom, immatriculation, taux_remboursement, co2, bluetooth_id, favori, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [vehicleId, data.compteId, data.nom, data.immatriculation || null, data.tauxRemboursement || 0, data.co2 || null, data.bluetoothId || null, data.favori ? 1 : 0]
    );
    return vehicleId;
  }

  async getVehicles(compteId: string) {
    const db = await this.getDb();
    // @ts-ignore
    const result = await db.getAllAsync(`SELECT * FROM vehicles WHERE compte_id = ? ORDER BY favori DESC, nom ASC`, [compteId]);
    return (result || []).map((row: any) => ({
      id: String(row.id),
      nom: String(row.nom),
      immatriculation: row.immatriculation ? String(row.immatriculation) : undefined,
      taux_remboursement: Number(row.taux_remboursement) || 0,
      co2: row.co2 ? Number(row.co2) : undefined,
      favori: row.favori === 1 || row.favori === true,
      compte_id: String(row.compte_id),
      bluetooth_id: row.bluetooth_id ? String(row.bluetooth_id) : undefined,
      sync_status: String(row.sync_status || 'pending'),
    }));
  }

  async updateVehicle(id: string, updates: { nom?: string; immatriculation?: string; tauxRemboursement?: number; co2?: number; bluetoothId?: string; favori?: boolean }) {
    const db = await this.getDb();
    const fields: string[] = [];
    const values: any[] = [];
    
    if (updates.nom !== undefined) { fields.push('nom = ?'); values.push(updates.nom); }
    if (updates.immatriculation !== undefined) { fields.push('immatriculation = ?'); values.push(updates.immatriculation); }
    if (updates.tauxRemboursement !== undefined) { fields.push('taux_remboursement = ?'); values.push(updates.tauxRemboursement); }
    if (updates.co2 !== undefined) { fields.push('co2 = ?'); values.push(updates.co2); }
    if (updates.bluetoothId !== undefined) { fields.push('bluetooth_id = ?'); values.push(updates.bluetoothId); }
    if (updates.favori !== undefined) { fields.push('favori = ?'); values.push(updates.favori ? 1 : 0); }
    
    fields.push("sync_status = 'pending'");
    values.push(id);
    
    // @ts-ignore
    await db.runAsync(`UPDATE vehicles SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  async deleteVehicle(id: string) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`DELETE FROM vehicles WHERE id = ?`, [id]);
  }

  async toggleFavorite(id: string, isFavorite: boolean) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`UPDATE vehicles SET favori = ?, sync_status = 'pending' WHERE id = ?`, [isFavorite ? 1 : 0, id]);
  }
  
  // Méthode utilitaire : Charger un véhicule par ID (pour l'édition)
async getVehicleById(id: string) {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getFirstAsync(`SELECT * FROM vehicles WHERE id = ?`, [id]);
  if (!result) return null;

  return {
    id: String(result.id),
    compte_id: String(result.compte_id),
    nom: String(result.nom),
    immatriculation: result.immatriculation ? String(result.immatriculation) : undefined,
    taux_remboursement: Number(result.taux_remboursement) || 0,
    co2: result.co2 ? Number(result.co2) : undefined,
    favori: result.favori === 1 || result.favori === true,
    bluetooth_id: result.bluetooth_id ? String(result.bluetooth_id) : undefined,
  };
}

  // --- NOTES DE FRAIS (Expenses) ---

  async createExpense(data: { compteId: string; tripId?: string; categorie: ExpenseCategory; montant: number; dateFrais: Date; cheminPhoto?: string; ocrData?: string }) {
    const db = await this.getDb();
    const expenseId = Date.now().toString() + Math.random().toString().slice(2, 7);
    
    // @ts-ignore
    await db.runAsync(
      `INSERT INTO expenses (id, compte_id, trip_id, categorie, montant, date_frais, chemin_photo, ocr_data, sync_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [expenseId, data.compteId, data.tripId || null, data.categorie, data.montant, data.dateFrais.toISOString(), data.cheminPhoto || null, data.ocrData || null]
    );
    return expenseId;
  }

async getExpenses(compteId: string, tripId?: string): Promise<Expense[]> {
  const db = await this.getDb();
  let query = `SELECT * FROM expenses WHERE compte_id = ?`;
  const params: any[] = [compteId];
  
  if (tripId) {
    query += ` AND trip_id = ?`;
    params.push(tripId);
  }
  query += ` ORDER BY date_frais DESC`;
  
  // @ts-ignore
  const result = await db.getAllAsync(query, params);
  
  return (result || []).map((row: any): Expense => ({  // Typage explicite du map
    id: String(row.id),
    compte_id: String(row.compte_id),
    trip_id: row.trip_id ? String(row.trip_id) : undefined,
    categorie: row.categorie as ExpenseCategory,  // Cast explicite
    montant: Number(row.montant) || 0,
    date: new Date(row.date_frais),
    hasPhoto: !!row.chemin_photo,
    chemin_photo: row.chemin_photo ? String(row.chemin_photo) : undefined,
    ocrData: row.ocr_data ? String(row.ocr_data) : undefined,
     commentaire: row.commentaire ? String(row.commentaire) : undefined,

  }));
}

 // MÉTHODE : Charger une note de frais par ID (pour l'édition)
async getExpenseById(id: string): Promise<Expense | null> {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getFirstAsync(`SELECT * FROM expenses WHERE id = ?`, [id]);
  
  if (!result) return null;
  
  return {
    id: String(result.id),
    compte_id: String(result.compte_id),
    trip_id: result.trip_id ? String(result.trip_id) : undefined,
    categorie: result.categorie as ExpenseCategory,  // 
    montant: Number(result.montant) || 0,
    date: new Date(result.date_frais),
    hasPhoto: !!result.chemin_photo,
    chemin_photo: result.chemin_photo ? String(result.chemin_photo) : undefined,
    ocrData: result.ocr_data ? String(result.ocr_data) : undefined,
  };
}

  async updateExpense(id: string, updates: { categorie?: ExpenseCategory; montant?: number; dateFrais?: Date; cheminPhoto?: string; ocrData?: string; tripId?: string }) {
    const db = await this.getDb();
    const fields: string[] = [];
    const values: any[] = [];
    
    if (updates.categorie !== undefined) { fields.push('categorie = ?'); values.push(updates.categorie); }
    if (updates.montant !== undefined) { fields.push('montant = ?'); values.push(updates.montant); }
    if (updates.dateFrais !== undefined) { fields.push('date_frais = ?'); values.push(updates.dateFrais.toISOString()); }
    if (updates.cheminPhoto !== undefined) { fields.push('chemin_photo = ?'); values.push(updates.cheminPhoto); }
    if (updates.ocrData !== undefined) { fields.push('ocr_data = ?'); values.push(updates.ocrData); }
    if (updates.tripId !== undefined) { fields.push('trip_id = ?'); values.push(updates.tripId); }
    
    fields.push("sync_status = 'pending'");
    values.push(id);
    
    // @ts-ignore
    await db.runAsync(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  async deleteExpense(id: string) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`DELETE FROM expenses WHERE id = ?`, [id]);
  }

  async linkExpenseToTrip(expenseId: string, tripId: string) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`UPDATE expenses SET trip_id = ?, sync_status = 'pending' WHERE id = ?`, [tripId, expenseId]);
  }

  // --- DESTINATIONS ---

async createDestination(data: {
  compteId: string;
  nom: string;
  adresse?: string;
  latitude?: number;
  longitude?: number;
}) {
  const db = await this.getDb();
  const destId = Date.now().toString() + Math.random().toString().slice(2, 7);
  
  // @ts-ignore
  await db.runAsync(
    `INSERT INTO destinations (id, compte_id, nom, adresse, latitude, longitude, sync_status) 
     VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
    [
      destId,
      data.compteId,
      data.nom,
      data.adresse || null,
      data.latitude || null,
      data.longitude || null,
    ]
  );
  
  return destId;
}

async getDestinations(compteId: string) {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getAllAsync(
    `SELECT * FROM destinations WHERE compte_id = ? ORDER BY nom ASC`,
    [compteId]
  );
  
  return (result || []).map((row: any) => ({
    id: String(row.id),
    compte_id: String(row.compte_id),
    nom: String(row.nom),
    adresse: row.adresse ? String(row.adresse) : undefined,
    latitude: row.latitude ? Number(row.latitude) : undefined,
    longitude: row.longitude ? Number(row.longitude) : undefined,
    sync_status: String(row.sync_status || 'pending'),
  }));
}

async updateDestination(id: string, updates: {
  nom?: string;
  adresse?: string;
  latitude?: number;
  longitude?: number;
}) {
  const db = await this.getDb();
  const fields: string[] = [];
  const values: any[] = [];
  
  if (updates.nom !== undefined) { fields.push('nom = ?'); values.push(updates.nom); }
  if (updates.adresse !== undefined) { fields.push('adresse = ?'); values.push(updates.adresse); }
  if (updates.latitude !== undefined) { fields.push('latitude = ?'); values.push(updates.latitude); }
  if (updates.longitude !== undefined) { fields.push('longitude = ?'); values.push(updates.longitude); }
  
  fields.push("sync_status = 'pending'");
  values.push(id);
  
  // @ts-ignore
  await db.runAsync(
    `UPDATE destinations SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

    async deleteDestination(id: string) {
      const db = await this.getDb();
      // @ts-ignore
      await db.runAsync(`DELETE FROM destinations WHERE id = ?`, [id]);
    }

    // Méthode utilitaire : créer les destinations par défaut si la table est vide
    async seedDefaultDestinations(compteId: string) {
      const defaults = [
        { nom: 'Domicile', adresse: '' },
        { nom: 'Travail', adresse: '' },
        { nom: 'Fournisseur', adresse: '' },
        { nom: 'Client', adresse: '' },
      ];
      
      for (const dest of defaults) {
        // Vérifie si la destination existe déjà
        const existing = await this.getDestinations(compteId).then(
          list => list.find(d => d.nom === dest.nom)
        );
        
        if (!existing) {
          await this.createDestination({
            compteId,
            nom: dest.nom,
            adresse: dest.adresse,
          });
        }
      }
    }

  // --- TRAJECTOIRES ---
  async createTrip(data: { compteId: string; vehicleId?: string; destinationId?: string; commentaire?: string }) {
    const db = await this.getDb();
    const tripId = Date.now().toString() + Math.random().toString().slice(2, 7);
    
    // @ts-ignore
    await db.runAsync(
      `INSERT INTO trips (id, compte_id, vehicle_id, destination_id, date_debut, statut, commentaire, sync_status) VALUES (?, ?, ?, ?, datetime('now'), 'active', ?, 'pending')`,
      [tripId, data.compteId, data.vehicleId, data.destinationId, data.commentaire || '']
    );
    return tripId;
  }

  async savePosition(tripId: string, lat: number, lng: number, accuracy?: number) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`INSERT INTO trip_positions (trip_id, latitude, longitude, precision_m) VALUES (?, ?, ?, ?)`, [tripId, lat, lng, accuracy || null]);
  }

  async endTrip(tripId: string, distanceKm: number) {
    const db = await this.getDb();
    // @ts-ignore
    await db.runAsync(`UPDATE trips SET date_fin = datetime('now'), distance_km = ?, statut = 'completed', sync_status = 'pending' WHERE id = ?`, [distanceKm, tripId]);
  }


  // --- TRAJECTOIRES (suite) ---

// Récupérer les trajets avec filtres optionnels
async getTrips(compteId: string, dateDebut?: string, dateFin?: string) {
  const db = await this.getDb();
  let query = `SELECT * FROM trips WHERE compte_id = ?`;
  const params: any[] = [compteId];
  
  if (dateDebut && dateFin) {
    query += ` AND date_debut BETWEEN ? AND ?`;
    params.push(dateDebut, dateFin);
  }
  query += ` ORDER BY date_debut DESC`;
  
  // @ts-ignore
  const result = await db.getAllAsync(query, params);
  
  return (result || []).map((row: any) => ({
    id: String(row.id),
    compte_id: String(row.compte_id),
    vehicle_id: row.vehicle_id ? String(row.vehicle_id) : undefined,
    destination_id: row.destination_id ? String(row.destination_id) : undefined,
    date_debut: new Date(row.date_debut),
    date_fin: row.date_fin ? new Date(row.date_fin) : undefined,
    distance_km: Number(row.distance_km) || 0,
    duree_sec: Number(row.duree_sec) || 0,
    statut: String(row.statut || 'completed'),
    commentaire: row.commentaire ? String(row.commentaire) : undefined,
    sync_status: String(row.sync_status || 'pending'),
  }));
}

// Récupérer un trajet avec ses détails complets
async getTripWithDetails(tripId: string) {
  const db = await this.getDb();
  
  // @ts-ignore
  const trip = await db.getFirstAsync(`SELECT * FROM trips WHERE id = ?`, [tripId]);
  if (!trip) return null;
  
  // @ts-ignore
  const vehicle = trip.vehicle_id 
    ? await db.getFirstAsync(`SELECT nom, immatriculation FROM vehicles WHERE id = ?`, [trip.vehicle_id])
    : null;
    
  // @ts-ignore
  const destination = trip.destination_id
    ? await db.getFirstAsync(`SELECT nom, adresse FROM destinations WHERE id = ?`, [trip.destination_id])
    : null;
    
  // @ts-ignore
  const expenses = await db.getAllAsync(
    `SELECT SUM(montant) as total FROM expenses WHERE trip_id = ?`, 
    [tripId]
  );
  
  // @ts-ignore
  const positions = await db.getAllAsync(
    `SELECT latitude, longitude, horodatage FROM trip_positions WHERE trip_id = ? ORDER BY horodatage ASC`,
    [tripId]
  );
  
  return {
    id: String(trip.id),
    destination: destination?.nom || 'Inconnu',
    vehicle: vehicle?.nom || 'Non spécifié',
    distance: Number(trip.distance_km) || 0,
    date: new Date(trip.date_debut),
    comment: trip.commentaire || '',
    expenses: expenses?.[0]?.total ? Number(expenses[0].total) : 0,
    positions: positions?.map((p: any) => ({
      latitude: Number(p.latitude),
      longitude: Number(p.longitude),
      horodatage: new Date(p.horodatage),
    })) || [],
  };
}

// Supprimer un trajet et ses positions associées
async deleteTrip(id: string) {
  const db = await this.getDb();
  // @ts-ignore
  await db.runAsync(`DELETE FROM trip_positions WHERE trip_id = ?`, [id]);
  // @ts-ignore
  await db.runAsync(`DELETE FROM trips WHERE id = ?`, [id]);
}

// Mettre à jour un trajet
async updateTrip(id: string, updates: {
  vehicleId?: string;
  destinationId?: string;
  commentaire?: string;
  distance_km?: number;
}) {
  const db = await this.getDb();
  const fields: string[] = [];
  const values: any[] = [];
  
  if (updates.vehicleId !== undefined) { fields.push('vehicle_id = ?'); values.push(updates.vehicleId); }
  if (updates.destinationId !== undefined) { fields.push('destination_id = ?'); values.push(updates.destinationId); }
  if (updates.commentaire !== undefined) { fields.push('commentaire = ?'); values.push(updates.commentaire); }
  if (updates.distance_km !== undefined) { fields.push('distance_km = ?'); values.push(updates.distance_km); }
  
  fields.push("sync_status = 'pending'");
  values.push(id);
  
  // @ts-ignore
  await db.runAsync(`UPDATE trips SET ${fields.join(', ')} WHERE id = ?`, values);
}

// Export des trajets (pour CSV/PDF)
async exportTrips(compteId: string, dateDebut?: string, dateFin?: string) {
  const trips = await this.getTrips(compteId, dateDebut, dateFin);
  
  return trips.map((trip: any) => ({
    id: trip.id,
    date: trip.date_debut.toISOString(),
    destination: trip.destination_id || 'Inconnu',
    vehicle: trip.vehicle_id || 'Non spécifié',
    distance_km: trip.distance_km,
    duree_min: Math.round(trip.duree_sec / 60),
    commentaire: trip.commentaire || '',
  }));
}

//  MÉTHODE MANQUANTE : Trajets avec positions GPS
async getAllTripsWithPositions(compteId: string) {
  const db = await this.getDb();
  
  //  Récupérer tous les trajets de l'utilisateur
  // @ts-ignore
  const trips = await db.getAllAsync(
    `SELECT * FROM trips WHERE compte_id = ? ORDER BY date_debut DESC`, 
    [compteId]
  );
  
  if (!trips || trips.length === 0) return [];
  
  //  Pour chaque trajet, charger véhicule, destination et positions
  const tripsWithDetails = await Promise.all(
    (trips || []).map(async (trip: any) => {
      // Véhicule
      let vehicleName = 'Non spécifié';
      if (trip.vehicle_id) {
        // @ts-ignore
        const veh = await db.getFirstAsync(`SELECT nom FROM vehicles WHERE id = ?`, [trip.vehicle_id]);
        if (veh) vehicleName = String(veh.nom);
      }
      
      // Destination
      let destName = 'Inconnu';
      if (trip.destination_id) {
        // @ts-ignore
        const dest = await db.getFirstAsync(`SELECT nom FROM destinations WHERE id = ?`, [trip.destination_id]);
        if (dest) destName = String(dest.nom);
      }
      
      // Positions GPS
      // @ts-ignore
      const positionsRaw = await db.getAllAsync(
        `SELECT latitude, longitude, horodatage FROM trip_positions WHERE trip_id = ? ORDER BY horodatage ASC`,
        [trip.id]
      );
      
      // Frais totaux
      // @ts-ignore
      const expensesRaw = await db.getFirstAsync(
        `SELECT SUM(montant) as total FROM expenses WHERE trip_id = ?`,
        [trip.id]
      );
      
      return {
        id: String(trip.id),
        destination: destName,
        vehicle: vehicleName,
        distance: Number(trip.distance_km) || 0,
        date: new Date(trip.date_debut),
        comment: trip.commentaire || '',
        expenses: expensesRaw?.total ? Number(expensesRaw.total) : 0,
        positions: (positionsRaw || []).map((p: any) => ({
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
          horodatage: new Date(p.horodatage),
        })),
      };
    })
  );
  
  return tripsWithDetails;
}

// ─────────────────────────────────────────────
//  MÉTHODES BEACON (à ajouter dans database.ts)
// ─────────────────────────────────────────────

// Lier un beacon (adresse MAC/UUID) à un véhicule
async linkBeaconToVehicle(vehicleId: string, beaconAddress: string, beaconName?: string) {
  const db = await this.getDb();
  // @ts-ignore
  await db.runAsync(
    `INSERT OR REPLACE INTO vehicles (id, bluetooth_id, sync_status) VALUES (?, ?, 'pending')`,
    [vehicleId, beaconAddress]
  );
  console.log(` Beacon ${beaconAddress} lié au véhicule ${vehicleId}`);
}

// Récupérer tous les beacons enregistrés pour un utilisateur
async getRegisteredBeacons(compteId: string) {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getAllAsync(
    `SELECT v.id, v.nom, v.bluetooth_id FROM vehicles v WHERE v.compte_id = ? AND v.bluetooth_id IS NOT NULL`,
    [compteId]
  );
  return (result || []).map((row: any) => ({
    vehicleId: String(row.id),
    vehicleName: String(row.nom),
    beaconAddress: String(row.bluetooth_id),
  }));
}

// Vérifier si une adresse beacon correspond à un véhicule connu
async getVehicleByBeaconAddress(beaconAddress: string) {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getFirstAsync(
    `SELECT v.id, v.nom, v.compte_id FROM vehicles v WHERE v.bluetooth_id = ?`,
    [beaconAddress.toLowerCase()]
  );
  if (!result) return null;
  return {
    vehicleId: String(result.id),
    vehicleName: String(result.nom),
    compteId: String(result.compte_id),
  };
}

//methode 
async setActiveTripId(tripId: string) {
  await AsyncStorage.setItem('active_trip_id', tripId);
}

async getActiveTripId(): Promise<string | null> {
  return await AsyncStorage.getItem('active_trip_id');
}

async clearActiveTripId() {
  await AsyncStorage.removeItem('active_trip_id');
}

async getPositionsForTrip(tripId: string) {
  const db = await this.getDb();
  // @ts-ignore
  const result = await db.getAllAsync(
    `SELECT latitude, longitude FROM trip_positions WHERE trip_id = ? ORDER BY horodatage ASC`,
    [tripId]
  );
  return (result || []).map((row: any) => ({
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  }));
}
}

export default new DatabaseService();