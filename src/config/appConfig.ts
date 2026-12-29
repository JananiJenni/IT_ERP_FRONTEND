export const appConfig = {
  name: 'Universal Multi-Tenant ERP',
  shortName: 'Universal ERP',
  version: '1.0.0',
  apiBaseUrl:
    import.meta.env.VITE_API_URL?.trim() ||
    (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : ''),
  dateFormat: 'DD/MM/YYYY',
  currency: 'INR',
  currencySymbol: '₹',
};
