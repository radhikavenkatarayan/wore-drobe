import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, isValid } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined) {
    return "$0.00";
  }

  const numericValue = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(numericValue)) {
    return "$0.00";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(numericValue);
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
