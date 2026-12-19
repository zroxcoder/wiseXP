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

class WiseXPDB extends Dexie {
  transfers!: Table<SavedTransfer, number>;
  constructor() {
    super("wisexp-db");
    this.version(1).stores({
      transfers: "++id, createdAt, providerName, sendingCurrency, type",
    });
  }
}

export const db = typeof window !== "undefined" ? new WiseXPDB() : (null as any);