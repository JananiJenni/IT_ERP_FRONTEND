// D:\ERP SYSTEM\frontend\src\utils\storageDiagnostics.ts
/**
 * Developer Diagnostics Utility for localStorage and Zustand persistence
 * Logs exact size in KB for every localStorage key.
 */
export function diagnoseStorageUsage(): {
  totalKb: number;
  keys: { key: string; sizeKb: number; percent: number }[];
  largestKey?: string;
} {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { totalKb: 0, keys: [] };
  }

  const keys: { key: string; sizeKb: number; percent: number }[] = [];
  let totalBytes = 0;

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    const val = localStorage.getItem(k) || '';
    const bytes = (k.length + val.length) * 2; // UTF-16 characters = 2 bytes
    const sizeKb = Math.round((bytes / 1024) * 100) / 100;
    totalBytes += bytes;
    keys.push({ key: k, sizeKb, percent: 0 });
  }

  const totalKb = Math.round((totalBytes / 1024) * 100) / 100;
  keys.forEach((item) => {
    item.percent = totalKb > 0 ? Math.round((item.sizeKb / totalKb) * 100) : 0;
  });

  keys.sort((a, b) => b.sizeKb - a.sizeKb);

  console.group('📦 [ERP Storage Diagnostic Report]');
  console.log(`Total Storage Used: ${totalKb} KB (~${(totalKb / 1024).toFixed(2)} MB / 5.0 MB quota)`);
  console.table(keys);
  if (keys[0]) {
    console.warn(`⚠️ Largest Key: "${keys[0].key}" consumes ${keys[0].sizeKb} KB (${keys[0].percent}% of total)`);
  }
  console.groupEnd();

  return { totalKb, keys, largestKey: keys[0]?.key };
}
