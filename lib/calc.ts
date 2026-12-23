import type { NrbRate } from "./nrb";

export type ProviderAssumption = {
  id: string;
  name: string;
  color: string;
  pctFee: number;       
  fixedFee: number;     
  fxMarkup: number;    
  manualRate?: number;  
  manualActualReceived?: number; 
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
  netReceived: number; 
  effectiveRate: number;
  diffFromNrbNpr: number;
  diffFromNrbPct: number;
  badge?: "highest" | "second" | null;
};

export type CalcInput = {
  amount: number;
  sendingCurrency: string;
  nrbRate: NrbRate; 
};

export function calculateProvider(
  input: CalcInput,
  p: ProviderAssumption
): ProviderResult {
  const { amount, nrbRate } = input;

   
  const nrbUnitRate = nrbRate.buy / nrbRate.currency.unit; 

  
  const pctFeeAmount = (amount * p.pctFee) / 100;
  const afterFees = Math.max(0, amount - pctFeeAmount - p.fixedFee);

  
  const providerRate = p.manualRate
    ? p.manualRate
    : nrbUnitRate * (1 - p.fxMarkup / 100);

  const netFromRate = afterFees * providerRate;
  const netReceived = p.manualActualReceived ?? netFromRate;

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