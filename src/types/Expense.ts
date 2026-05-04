// src/types/Expense.ts
export type ExpenseCategory = 'Autres' | 'Transport' | 'Restaurant' | 'Hôtel' | 'Carburant';

export interface Expense {
  id: string;
  compte_id: string;
  trip_id?: string;
  categorie: ExpenseCategory;
  montant: number;
  date: Date;
  hasPhoto: boolean;
  chemin_photo?: string;
  ocrData?: string;
}