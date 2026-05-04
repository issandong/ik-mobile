import React, { useState, useEffect } from 'react';
import { StatusBar, Alert, View, Text, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Screens
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import TrackingScreen from './src/screens/TrackingScreen';
import VehicleScreen from './src/screens/VehicleScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import TripsScreen from './src/screens/TripsScreen';
import DestinationsScreen from './src/screens/DestinationsScreen';
import VehicleFormScreen from './src/screens/VehicleFormScreen';
import ExpenseFormScreen from './src/screens/ExpenseFormScreen';
import DestinationFormScreen from './src/screens/DestinationFormScreen';
import TripSummaryScreen from './src/screens/TripSummaryScreen';
import TripFormScreen from './src/screens/TripFormScreen';
import BeaconPairingScreen from './src/screens/BeaconPairingScreen';
// Components
import AppLayout from './src/components/layout/AppLayout';
import { TabKey } from './src/components/layout/BottomTabBar';
import TripMapModal from './src/components/TripMapModal';
import SideMenu from './src/components/SideMenu';

// Services
import database from './src/services/database';
import { trackingService } from './src/services/TrackingService';
import { NotificationService } from './src/services/NotificationService';
import { AppState } from 'react-native';
import './src/services/LocationTask';


// Utils
import { exportTripsToPDF } from './src/utils/exportPDF';
import beaconService from './src/services/BeaconService';
import { isExpoGo } from './src/utils/isExpoGo';
 // 🔍 Debug : vérifier l'import
console.log('🔍 [App.tsx] trackingService importé:', {
  type: typeof trackingService,
  hasStart: typeof trackingService?.start,
});
type AppScreen = 'onboarding' | 'home' | 'tracking' | 'vehicle' | 'trips' | 'expenses' | 'destination';

export default function App() {
  // ── États de navigation ──
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('onboarding');
  const [activeTab, setActiveTab] = useState<TabKey>('trip');
  const [isReady, setIsReady] = useState(false); // Pour gérer le chargement initial
  // ── États Menu Latéral ──
  const [showSideMenu, setShowSideMenu] = useState(false);
  const [totalDistance, setTotalDistance] = useState(0);
  // ── États Formulaires ──
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseTripId, setExpenseTripId] = useState<string | null>(null);

  const [showDestinationForm, setShowDestinationForm] = useState(false);
  const [editingDestinationId, setEditingDestinationId] = useState<string | null>(null);

  const [showTripForm, setShowTripForm] = useState(false);
  const [editingTripId, setEditingTripId] = useState<string | null>(null);

  //  État pour la carte du trajet sélectionné
  const [currentTripId, setCurrentTripId] = useState<string | null>(null);

  // ── États Tracking & Résumé ──
  const [tripContext, setTripContext] = useState({
    vehicleId: '',
    destinationId: '',
    comment: '',
  });

  const [tripSummary, setTripSummary] = useState<{
    distance: number;
    duration: number;
    positions: { latitude: number; longitude: number }[];
  } | null>(null);

  // ── États Map Modal ──
  const [showTripMap, setShowTripMap] = useState(false);
  const [selectedTripForMap, setSelectedTripForMap] = useState<any>(null);

  // ── Etats Beacon ──
  const [beaconPairingVehicle, setBeaconPairingVehicle] = useState<{
  id: string;
  name: string;
  currentBeacon?: string;
} | null>(null);

const [isBackgroundScanEnabled, setIsBackgroundScanEnabled] = useState(false);
// Dans App.tsx, remplace le check par :

useEffect(() => {
  //  Ne pas activer le scan background sur Expo Go
  if (isExpoGo()) {
    console.log('📱 Expo Go : détection beacon désactivée');
    return;
  }

  if (isBackgroundScanEnabled && currentScreen !== 'tracking') {
    beaconService.startBackgroundDetection((vehicle) => {
      // ... ton code d'alerte
    });
  }
  
  return () => {
    if (!isExpoGo() && !isBackgroundScanEnabled) {
      beaconService.stopBackgroundDetection();
    }
  };
}, [isBackgroundScanEnabled, currentScreen]);

  //  Vérification Onboarding au démarrage
  useEffect(() => {
    const checkOnboardingStatus = async () => {
      try {
        // Initialisation DB si nécessaire
        // await database.init(); 
        
        const hasSeen = await AsyncStorage.getItem('hasSeenOnboarding');
        if (hasSeen === 'true') {
          setCurrentScreen('home');
        } else {
          setCurrentScreen('onboarding');
        }
      } catch (e) {
        setCurrentScreen('onboarding');
      } finally {
        setIsReady(true);
      }
    };
    checkOnboardingStatus();
  }, []);
  // Dans App.tsx, après les autres useEffect :

    useEffect(() => {
      let isMounted = true;

      const startBeaconDetection = async () => {
        // Ne scanner que si l'utilisateur est sur un écran "normal" (pas tracking/onboarding)
        if (['home', 'vehicle', 'trips', 'expenses', 'destination'].includes(currentScreen)) {
          const hasPermission = await beaconService.requestPermissions();
          if (hasPermission && isMounted) {
            beaconService.startAutoDetection(async (vehicle) => {
              if (!isMounted) return;
              
              //  Afficher une alerte pour démarrer un trajet
              Alert.alert(
                `🚗 ${vehicle.vehicleName} détectée`,
                'Voulez-vous démarrer un trajet maintenant ?',
                [
                  { text: 'Plus tard', style: 'cancel' },
                  {
                    text: ' Démarrer',
                    onPress: () => {
                      setTripContext({
                        vehicleId: vehicle.vehicleId,
                        destinationId: '',
                        comment: 'Trajet auto-détecté via Beacon',
                      });
                      trackingService.start(vehicle.vehicleId);
                      setCurrentScreen('tracking');
                    },
                  },
                ]
              );
            });
          }
        }
      };

      startBeaconDetection();

      // Nettoyer au démontage ou changement d'écran critique
      return () => {
        isMounted = false;
        if (currentScreen === 'tracking' || currentScreen === 'onboarding') {
          beaconService.stopScanning();
        }
      };
    }, [currentScreen]);
    //  Ajoute un useEffect pour la détection auto
    useEffect(() => {
      if (isBackgroundScanEnabled && currentScreen !== 'tracking') {
        beaconService.startBackgroundDetection((vehicle) => {
          Alert.alert(
            `🚗 ${vehicle.vehicleName} détectée`,
            'Voulez-vous démarrer un trajet maintenant ?',
            [
              { text: 'Plus tard', style: 'cancel' },
              {
                text: ' Démarrer',
                onPress: () => {
                  setTripContext({
                    vehicleId: vehicle.vehicleId,
                    destinationId: '',
                    comment: 'Trajet auto-détecté via Beacon',
                  });
                  trackingService.start(vehicle.vehicleId);
                  setCurrentScreen('tracking');
                },
              },
            ]
          );
        });
      }
      
      return () => {
        if (!isBackgroundScanEnabled) {
          beaconService.stopBackgroundDetection();
        }
      };
    }, [isBackgroundScanEnabled, currentScreen]);

    useEffect(() => {
  const sub = AppState.addEventListener('change', async (stateApp) => {
    if (stateApp === 'active') {
      // 🔥 Recharge l'état réel
      setState(trackingService.getState());
    }
  });

  return () => sub.remove();
}, []);


  const handleTabPress = (tab: TabKey) => {
    setActiveTab(tab);
    switch (tab) {
      case 'vehicle': setCurrentScreen('vehicle'); break;
      case 'trip': setCurrentScreen('trips'); break;
      case 'expenses': setCurrentScreen('expenses'); break;
      case 'destination': setCurrentScreen('destination'); break;
      default: setCurrentScreen('home');
    }
  };

  // ── Écran de Chargement Initial ──
  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#2d8a45" />
        <Text style={{ marginTop: 12, color: '#888' }}>Chargement d'IK...</Text>
      </View>
    );
  }

  // ── Écrans Plein Écran (Returns Précoces) ──

  if (currentScreen === 'onboarding') {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <OnboardingScreen 
          onComplete={async () => {
            //  Sauvegarde que le guide est terminé
            await AsyncStorage.setItem('hasSeenOnboarding', 'true');
            setCurrentScreen('home');
          }} 
        />
      </View>
    );
  }

  if (showVehicleForm) {
    return (
      <SafeAreaProvider>
      <VehicleFormScreen
        onBack={() => { setShowVehicleForm(false); setEditingVehicleId(null); }}
        onSave={() => { setShowVehicleForm(false); setEditingVehicleId(null); }}
        editVehicleId={editingVehicleId || undefined}
      />
      </SafeAreaProvider>

    );
  }

  if (showExpenseForm) {
    return (
      <SafeAreaProvider>
      <ExpenseFormScreen
        onBack={() => { setShowExpenseForm(false); setEditingExpenseId(null); setExpenseTripId(null); }}
        onSave={() => { setShowExpenseForm(false); setEditingExpenseId(null); setExpenseTripId(null); }}
        editExpenseId={editingExpenseId || undefined}
        tripId={expenseTripId || undefined}
      />
      </SafeAreaProvider>
    );
  }

  if (showDestinationForm) {
    return (
      <SafeAreaProvider>
      <DestinationFormScreen
        onBack={() => { setShowDestinationForm(false); setEditingDestinationId(null); }}
        onSave={() => { setShowDestinationForm(false); setEditingDestinationId(null); }}
        editDestinationId={editingDestinationId || undefined}
      />
      </SafeAreaProvider>
    );
  }

  if (tripSummary) {
    return (
      <TripSummaryScreen
        distance={tripSummary.distance}
        duration={tripSummary.duration}
        tripPositions={tripSummary.positions}
        onStartNewTrip={() => {
          setTripSummary(null);
          setCurrentScreen('home');
          setActiveTab('trip');
        }}
        onBackToHome={() => {
          setTripSummary(null);
          setCurrentScreen('home');
          setActiveTab('trip');
        }}
      />
    );
  }

  if (showTripForm) {
    return (
      <SafeAreaProvider>
      <TripFormScreen
        tripId={editingTripId || undefined}  // undefined = mode création
        onBack={() => { setShowTripForm(false); setEditingTripId(null); }}
        onSave={() => { setShowTripForm(false); setEditingTripId(null); setCurrentScreen('trips'); }}
      />
      </SafeAreaProvider>
    );
  }

  //  le rendu conditionnel pour BeaconPairingScreen
  if (beaconPairingVehicle) {
    return (
      <SafeAreaProvider>
        <BeaconPairingScreen
          vehicleId={beaconPairingVehicle.id}
          vehicleName={beaconPairingVehicle.name}
          currentBeaconAddress={beaconPairingVehicle.currentBeacon}
          onBack={() => setBeaconPairingVehicle(null)}
          onBeaconLinked={(address, name) => {
            // Optionnel : rafraîchir la liste des véhicules
            console.log(` Beacon lié : ${name} (${address})`);
          }}
          onBackgroundScanToggled={setIsBackgroundScanEnabled}
          isBackgroundScanEnabled={isBackgroundScanEnabled}
        />
      </SafeAreaProvider>
    );
  }

  // ── Écran Principal (Layout + Navigation) ──
  return (
    <SafeAreaProvider>
      <AppLayout
        activeTab={activeTab}
        onTabPress={handleTabPress}
        headerProps={{
          showBack: currentScreen !== 'home',
          onBackPress: () => {
            //  Logique intelligente de retour
            if (currentScreen === 'home') return;
            
            if (trackingService.getState().isActive) {
              setCurrentScreen('tracking'); // Retour au tracking sans couper
            } else {
              setCurrentScreen('home'); // Retour à l'accueil
            }
          },
          onMenuPress: currentScreen === 'home' ? () => setShowSideMenu(true) : undefined,
        }}
      >
        <StatusBar style="dark" />
        
        {currentScreen === 'home' && (
           <HomeScreen 
              onStartTrip={async (vehicleId, destinationId, comment) => {
                const MOCK_USER_ID = 'user-001';
                
                try {
                  // 1 Crée D'ABORD le trajet en base pour avoir un VRAI tripId
                  const newTripId = await database.createTrip({
                    compteId: MOCK_USER_ID,
                    vehicleId,
                    destinationId,
                    commentaire: comment,
                  });
                  
                  // 2 Stocke l'ID pour le passer à TrackingScreen
                  setCurrentTripId(newTripId);
                  
                  // 3 Démarre le tracking
                  setTripContext({ vehicleId, destinationId: destinationId || '', comment: comment || '' });
                  trackingService.start(vehicleId, destinationId, comment);
                  setCurrentScreen('tracking');
                  
                } catch (error) {
                  Alert.alert('Erreur', 'Impossible de démarrer le trajet');
                  console.error('❌ Erreur création trajet:', error);
                }
              }} 
            />
        )}
        
      {/* // Dans la section {currentScreen === 'tracking' && ...} : */}

  {currentScreen === 'tracking' && (
    <TrackingScreen 
      tripId={currentTripId} // Passe le VRAI ID depuis la base
      onEndTrip={async () => {
        trackingService.stop();
        const finalState = trackingService.getState();
        const MOCK_USER_ID = 'user-001';

        try {
          //  currentTripId existe déjà, pas besoin de recréer le trajet
          if (currentTripId) {
            // Sauvegarder les positions GPS
            if (finalState.positions && finalState.positions.length > 0) {
              for (const pos of finalState.positions) {
                await database.savePosition(currentTripId, pos.latitude, pos.longitude);
              }
            }

            // Clôturer le trajet avec distance finale
            await database.endTrip(currentTripId, finalState.distance);

            // Afficher le résumé
            setTripSummary({
              distance: finalState.distance,
              duration: finalState.elapsedSeconds,
              positions: finalState.positions,
            });
            
            Alert.alert(' Succès', `Trajet sauvegardé : ${finalState.distance.toFixed(1)} km`);
            
            // Reset pour le prochain trajet
            setCurrentTripId(null);
          }
        } catch (error: any) {
          console.error('❌ Erreur sauvegarde trajet:', error);
          Alert.alert('Erreur', `Impossible de sauvegarder : ${error?.message || 'Erreur inconnue'}`);
        }
      }} 
    />
  )}
        
        {currentScreen === 'vehicle' && (
         // Dans la section {currentScreen === 'vehicle' && ...} de App.tsx :

          <VehicleScreen
            onAddVehicle={() => { setEditingVehicleId(null); setShowVehicleForm(true); }}
            
            //  onBeacon reçoit maintenant le véhicule sélectionné
            onBeacon={(vehicle) => {
              setBeaconPairingVehicle({
                id: vehicle.id,
                name: vehicle.nom,
                currentBeacon: vehicle.bluetooth_id,
              });
            }}
            
            onEdit={(id) => { setEditingVehicleId(id); setShowVehicleForm(true); }}
            onDelete={(id) => console.log('Delete vehicle', id)}
            onToggleFavorite={(id) => console.log('Toggle favorite', id)}
          />
        )}
        
        {currentScreen === 'trips' && (
          <TripsScreen
            onExport={async (trips) => {
              try {
                await exportTripsToPDF(trips);
                Alert.alert('Succès', 'PDF généré et partagé');
              } catch (error) {
                Alert.alert('Erreur', 'Impossible de générer le PDF');
              }
            }}
           onAdd={() => {
              setEditingTripId(null);  //  null = mode création
              setShowTripForm(true);
            }}
            onEdit={(id) => { setEditingTripId(id); setShowTripForm(true); }}
            onDelete={(id) => console.log('Delete trip', id)}
            onViewMap={(trip) => {
              console.log('🗺️ onViewMap:', trip.destination, trip.positions?.length);
              setSelectedTripForMap(trip);
              setShowTripMap(true);
            }}
          />
        )}
        
        {currentScreen === 'expenses' && (
          <ExpensesScreen
            onAdd={() => { setEditingExpenseId(null); setExpenseTripId(null); setShowExpenseForm(true); }}
            onEdit={(id) => { setEditingExpenseId(id); setShowExpenseForm(true); }}
            onDelete={(id) => console.log('Delete expense', id)}
          />
        )}
        
        {currentScreen === 'destination' && (
          <DestinationsScreen
            onAdd={() => { setEditingDestinationId(null); setShowDestinationForm(true); }}
            onEdit={(id) => { setEditingDestinationId(id); setShowDestinationForm(true); }}
            onDelete={(id) => console.log('Delete destination', id)}
          />
        )}
        
      </AppLayout>

      {/*  Modal Carte (Placé ici pour être au-dessus de tout) */}
      <TripMapModal
        visible={showTripMap}
        onClose={() => { setShowTripMap(false); setSelectedTripForMap(null); }}
        trip={selectedTripForMap || { 
          id: '', destination: '', vehicle: '', distance: 0, 
          date: new Date(), positions: [] 
        }}
      />
      <SideMenu
        visible={showSideMenu}
        onClose={() => setShowSideMenu(false)}
        totalDistance={totalDistance}
        onShowGuide={() => setCurrentScreen('onboarding')}
      />
    </SafeAreaProvider>
  );
}