import type { NrbRate } from "./nrb";

export type ProviderAssumption = {
  id: string;
  name: string;
  color: string;
  pctFee: number;       // e.g. 1.20 (%)
  fixedFee: number;     // in sending currency
  fxMarkup: number;     // e.g. 0.50 (%)
  manualRate?: number;  // optional manual provider quote (NPR per unit)
  manualActualReceived?: number; // optional user-entered actual received
};

export type ProviderResult = {
  id: string;
  name: string;
  color: string;
  gross: number;
  pctFeeAmount: number;
  fixedFee: number;
  fxRate: number;
  fxMarkup: number;
  fxCost: number;
  netReceived: number; // in NPR
  effectiveRate: number; // NPR per 1 sending currency unit
  diffFromNrbNpr: number;
  diffFromNrbPct: number;
  badge?: "highest" | "second" | null;
};

export type CalcInput = {
  amount: number;
  sendingCurrency: string;
  nrbRate: NrbRate; // buying rate + unit for sendingCurrency
};

export function calculateProvider(
  input: CalcInput,
  p: ProviderAssumption
): ProviderResult {
  const { amount, nrbRate } = input;

  // Reference NPR from NRB buying rate honoring unit
  const nrbUnitRate = nrbRate.buy / nrbRate.currency.unit; // NPR per 1 foreign unit

  // Apply % fee then fixed fee
  const pctFeeAmount = (amount * p.pctFee) / 100;
  const afterFees = Math.max(0, amount - pctFeeAmount - p.fixedFee);

  // Provider rate: either manual quote or NRB minus FX markup
  const providerRate = p.manualRate
    ? p.manualRate
    : nrbUnitRate * (1 - p.fxMarkup / 100);

  const netFromRate = afterFees * providerRate;
  const netReceived = p.manualActualReceived ?? netFromRate;

  // FX cost vs NRB reference on the after-fee amount
  const nrbRefAfterFees = afterFees * nrbUnitRate;
  const fxCost = Math.max(0, nrbRefAfterFees - netFromRate);

  const effectiveRate = amount > 0 ? netReceived / amount : 0;
  const nrbFullRef = (amount / nrbRate.currency.unit) * nrbRate.buy;
  const diffFromNrbNpr = netReceived - nrbFullRef;
  const diffFromNrbPct = nrbFullRef > 0 ? (diffFromNrbNpr / nrbFullRef) * 100 : 0;

  return {
    id: p.id,
    name: p.name,
    color: p.color,
    gross: amount,
    pctFeeAmount,
    fixedFee: p.fixedFee,
    fxRate: providerRate,
    fxMarkup: p.fxMarkup,
    fxCost,
    netReceived,
    effectiveRate,
    diffFromNrbNpr,
    diffFromNrbPct,
  };
}

export function rankProviders(results: ProviderResult[]): ProviderResult[] {
  const sorted = [...results].sort((a, b) => b.netReceived - a.netReceived);
  return results.map((r) => {
    const idx = sorted.findIndex((s) => s.id === r.id);
    return {
      ...r,
      badge: idx === 0 ? "highest" : idx === 1 ? "second" : null,
    };
  });
}