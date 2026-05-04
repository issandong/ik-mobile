import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

interface Trip {
  id: string;
  destination: string;
  vehicle: string;
  distance: number;
  date: Date;
  comment?: string;
  expenses?: number;
}

export const exportTripsToPDF = async (trips: Trip[]) => {
  try {
    const totalDistance = trips.reduce((sum, t) => sum + t.distance, 0);
    const totalExpenses = trips.reduce((sum, t) => sum + (t.expenses || 0), 0);
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 40px;
              color: #333;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #2d8a45;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #2d8a45;
              margin: 0;
              font-size: 32px;
            }
            .header p {
              color: #666;
              margin: 10px 0 0 0;
            }
            .summary {
              display: flex;
              justify-content: space-around;
              background: #f8f8f6;
              padding: 20px;
              border-radius: 12px;
              margin-bottom: 30px;
            }
            .stat {
              text-align: center;
            }
            .stat-value {
              font-size: 28px;
              font-weight: bold;
              color: #2d8a45;
            }
            .stat-label {
              font-size: 12px;
              color: #888;
              margin-top: 4px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
            }
            th {
              background: #2d8a45;
              color: white;
              padding: 12px;
              text-align: left;
              font-size: 14px;
            }
            td {
              padding: 12px;
              border-bottom: 1px solid #e0e0e0;
              font-size: 13px;
            }
            tr:nth-child(even) {
              background: #f8f8f6;
            }
            .footer {
              margin-top: 40px;
              text-align: center;
              color: #999;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>IK - Rapport de Trajets</h1>
            <p>Généré le ${new Date().toLocaleDateString('fr-FR')}</p>
          </div>
          
          <div class="summary">
            <div class="stat">
              <div class="stat-value">${trips.length}</div>
              <div class="stat-label">Trajets</div>
            </div>
            <div class="stat">
              <div class="stat-value">${totalDistance.toFixed(1)}</div>
              <div class="stat-label">Kilomètres</div>
            </div>
            <div class="stat">
              <div class="stat-value">${totalExpenses.toFixed(2)} €</div>
              <div class="stat-label">Frais totaux</div>
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Destination</th>
                <th>Véhicule</th>
                <th>Distance</th>
                <th>Frais</th>
              </tr>
            </thead>
            <tbody>
              ${trips.map(trip => `
                <tr>
                  <td>${trip.date.toLocaleDateString('fr-FR')}</td>
                  <td>${trip.destination}</td>
                  <td>${trip.vehicle}</td>
                  <td>${trip.distance.toFixed(1)} km</td>
                  <td>${trip.expenses ? trip.expenses.toFixed(2) + ' €' : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="footer">
            <p>IK - Application de suivi kilométrique</p>
            <p>Document généré automatiquement</p>
          </div>
        </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // Partager le PDF
    await Sharing.shareAsync(uri);
    
    return true;
  } catch (error) {
    console.error('Erreur export PDF:', error);
    throw error;
  }
};