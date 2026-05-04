// src/services/LocationTask.ts
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import database from './database';

export const LOCATION_TASK_NAME = 'ik-background-location-task';

//  Log de confirmation que le module est chargé
console.log('🔧 LocationTask.ts chargé, définition de la tâche:', LOCATION_TASK_NAME);

//  DOIT être au niveau module (hors composant/class)
try {
  TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: any) => {
    console.log('📡 Background task executée, data:', !!data, 'error:', !!error);
    
    if (error) {
      console.error(' Erreur tâche background:', error);
      return;
    }

    if (data?.locations) {
      try {
        const activeTripId = await database.getActiveTripId();
        console.log('🔍 activeTripId:', activeTripId);
        
        if (!activeTripId) {
          console.log(' Pas de trajet actif, ignore les positions');
          return;
        }

        for (const loc of data.locations) {
          await database.savePosition(
            activeTripId,
            loc.coords.latitude,
            loc.coords.longitude,
            loc.coords.accuracy
          );
        }
        console.log(` ${data.locations.length} positions sauvegardées en background`);
      } catch (e) {
        console.error('❌ Erreur sauvegarde background:', e);
      }
    }
  });
  console.log(' TaskManager.defineTask() appelé avec succès');
} catch (e) {
  console.error('❌ ERREUR CRITIQUE: defineTask a planté:', e);
}