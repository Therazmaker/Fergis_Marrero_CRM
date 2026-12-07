/**
 * Conversión PEN → USD para Fergis Marrero.
 * Por defecto usa tipo de cambio 3.75 PEN/USD y suma +$5 USD para cubrir
 * comisiones internacionales y variación del tipo de cambio.
 * Ambos valores se pueden ajustar desde la pantalla de Servicios.
 */

export interface CurrencySettings {
  exchangeRate: number; // Soles por 1 USD (ej. 3.75)
  usdFeeBuffer: number; // Dólares adicionales por comisión/cambio (ej. 5)
}

export const DEFAULT_CURRENCY_SETTINGS: CurrencySettings = {
  exchangeRate: 3.75,
  usdFeeBuffer: 5,
};

const STORAGE_KEY = 'fergis_currency_settings';

export function loadCurrencySettings(): CurrencySettings {
  if (typeof window === 'undefined') return DEFAULT_CURRENCY_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CURRENCY_SETTINGS;
    const parsed = JSON.parse(raw);
    const exchangeRate = Number(parsed.exchangeRate);
    const usdFeeBuffer = Number(parsed.usdFeeBuffer);
    return {
      exchangeRate: Number.isFinite(exchangeRate) && exchangeRate > 0 ? exchangeRate : DEFAULT_CURRENCY_SETTINGS.exchangeRate,
      usdFeeBuffer: Number.isFinite(usdFeeBuffer) && usdFeeBuffer >= 0 ? usdFeeBuffer : DEFAULT_CURRENCY_SETTINGS.usdFeeBuffer,
    };
  } catch {
    return DEFAULT_CURRENCY_SETTINGS;
  }
}

export function saveCurrencySettings(settings: CurrencySettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

/**
 * Convierte un monto en soles (PEN) a dólares (USD) redondeando hacia arriba
 * al dólar entero y sumando el margen fijo de comisión (+$5 por defecto).
 */
export function penToUsd(
  penAmount: number,
  settings: CurrencySettings = DEFAULT_CURRENCY_SETTINGS
): number {
  const pen = Number(penAmount) || 0;
  if (pen <= 0) return 0;
  const rate = settings.exchangeRate > 0 ? settings.exchangeRate : DEFAULT_CURRENCY_SETTINGS.exchangeRate;
  const fee = settings.usdFeeBuffer >= 0 ? settings.usdFeeBuffer : DEFAULT_CURRENCY_SETTINGS.usdFeeBuffer;
  return Math.ceil(pen / rate) + fee;
}

export function formatUsd(usdAmount: number): string {
  const n = Number(usdAmount) || 0;
  return Number.isInteger(n) ? `$${n} USD` : `$${n.toFixed(2)} USD`;
}

/**
 * Devuelve el precio en USD de un servicio:
 * - Si el usuario ingresó un precio manual (`priceUsd > 0`), ese manda.
 * - Si no, calcula automáticamente desde soles + tipo de cambio + recargo.
 */
export function getServiceUsd(
  service: { price: number; priceUsd?: number },
  settings: CurrencySettings = DEFAULT_CURRENCY_SETTINGS
): { usd: number; isManual: boolean } {
  const manual = Number(service.priceUsd);
  if (Number.isFinite(manual) && manual > 0) {
    return { usd: manual, isManual: true };
  }
  return { usd: penToUsd(service.price, settings), isManual: false };
}
