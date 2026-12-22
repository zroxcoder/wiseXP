import Dexie, { type Table } from "dexie";

export type SavedTransfer = {
  id?: number;
  createdAt: string;
  sendingCurrency: string;
  amount: number;
  providerName: string;
  effectiveRate: number;
  netReceivedNpr: number;
  nrbBuy: number;
  nrbUnit: number;
  nrbDate: string;
  diffFromNrbNpr: number;
  explicitFeeNpr: number;
  type: "remit" | "freelancer";
  notes?: string;
};

export type SavedInvoice = {
  id?: number;
  createdAt: string;
  invoiceNo: string;
  clientName: string;
  clientCountry: string;
  invoiceDate: string;
  dueDate: string;
  currency: string;
  amount: number;
  description: string;
  notes?: string;
};

class WiseXPDB extends Dexie {
  transfers!: Table<SavedTransfer, number>;
  invoices!: Table<SavedInvoice, number>;

  constructor() {
    super("wisexp-db-v2"); // new DB name avoids v1/v2 migration issue
    this.version(1).stores({
      transfers: "++id, createdAt, providerName, sendingCurrency, type",
      invoices: "++id, createdAt, clientName, invoiceNo",
    });
  }
}

export const db = typeof window !== "undefined" ? new WiseXPDB() : (null as any);
