import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, isValid } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Cache settings to avoid frequent API calls
let currencyCache: { currency: string; symbol: string } | null = null;

export async function getCurrencySettings(): Promise<{ currency: string; symbol: string }> {
  if (currencyCache) {
    return currencyCache;
  }
  
  try {
    const response = await fetch('/api/settings');
    if (!response.ok) {
      return { currency: 'USD', symbol: '$' };
    }
    
    const settings = await response.json();
    currencyCache = {
      currency: settings.currency || 'USD',
      symbol: settings.currencySymbol || '$'
    };
    
    return currencyCache;
  } catch (error) {
    console.error('Error fetching currency settings:', error);
    return { currency: 'USD', symbol: '$' };
  }
}

export function formatCurrency(value: number | string | null | undefined, currencySymbol = '$'): string {
  if (value === null || value === undefined) {
    return `${currencySymbol}0.00`;
  }

  const numericValue = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(numericValue)) {
    return `${currencySymbol}0.00`;
  }

  return `${currencySymbol}${numericValue.toFixed(2)}`;
}

export async function formatCurrencyWithSettings(value: number | string | null | undefined): Promise<string> {
  const { symbol } = await getCurrencySettings();
  return formatCurrency(value, symbol);
}

export function formatDate(date: string | Date | null | undefined, pattern = "MMM d, yyyy"): string {
  if (!date) return "";
  
  try {
    const dateObj = typeof date === "string" ? parseISO(date) : date;
    
    if (!isValid(dateObj)) {
      return "";
    }
    
    return format(dateObj, pattern);
  } catch (error) {
    console.error("Date formatting error:", error);
    return "";
  }
}

export function formatDateRelative(date: string | Date | null | undefined): string {
  if (!date) return "";
  
  try {
    const dateObj = typeof date === "string" ? parseISO(date) : date;
    
    if (!isValid(dateObj)) {
      return "";
    }
    
    return formatDistanceToNow(dateObj, { addSuffix: true });
  } catch (error) {
    console.error("Date formatting error:", error);
    return "";
  }
}

export function getWearStatus(lastWorn: string | null, wearCount: number): {
  className: string;
  label: string;
} {
  if (!lastWorn || wearCount === 0) {
    return {
      className: "bg-red-50",
      label: "Never worn"
    };
  }

  const lastWornDate = parseISO(lastWorn);
  const now = new Date();
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(now.getMonth() - 3);
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(now.getMonth() - 1);

  if (lastWornDate < threeMonthsAgo) {
    return {
      className: "bg-red-50",
      label: "Last worn more than 3 months ago"
    };
  } else if (lastWornDate < oneMonthAgo) {
    return {
      className: "bg-amber-50",
      label: "Last worn more than 1 month ago"
    };
  } else {
    return {
      className: "bg-gray-50",
      label: formatDateRelative(lastWorn)
    };
  }
}

/**
 * Generate a quick wear URL for an item
 * @param itemId The ID of the item
 * @param baseUrl Optional base URL (defaults to window.location.origin)
 * @returns A URL that can be used to quickly log a wear for an item
 */
export function getQuickWearUrl(itemId: number | string, baseUrl?: string): string {
  const base = baseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}/wear?id=${itemId}`;
}
