export interface InvoiceTemplateTheme {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  gradientHeader: string;
  accentPill: string;
  tableHeaderBg: string;
  grandTotalBg: string;
  cardHighlightBorder: string;
}

export const INVOICE_TEMPLATE_THEMES: Record<string, InvoiceTemplateTheme> = {
  'modern-blue': {
    id: 'modern-blue',
    name: 'Modern Blue',
    primaryColor: '#0284C7',
    secondaryColor: '#E0F2FE',
    gradientHeader: 'linear-gradient(90deg, #075985 0%, #0284C7 50%, #0369A1 100%)',
    accentPill: '#0284C7',
    tableHeaderBg: '#0369A1',
    grandTotalBg: '#082F49',
    cardHighlightBorder: '#0284C7',
  },
  'classic-purple': {
    id: 'classic-purple',
    name: 'Classic Purple',
    primaryColor: '#7C3AED',
    secondaryColor: '#EDE9FE',
    gradientHeader: 'linear-gradient(90deg, #1E0741 0%, #2D0A5E 50%, #3B1075 100%)',
    accentPill: '#2D0A5E',
    tableHeaderBg: '#3B1075',
    grandTotalBg: '#2D0A5E',
    cardHighlightBorder: '#7C3AED',
  },
  'premium-gold': {
    id: 'premium-gold',
    name: 'Premium Gold',
    primaryColor: '#D97706',
    secondaryColor: '#FEF3C7',
    gradientHeader: 'linear-gradient(90deg, #451A03 0%, #78350F 50%, #B45309 100%)',
    accentPill: '#78350F',
    tableHeaderBg: '#92400E',
    grandTotalBg: '#451A03',
    cardHighlightBorder: '#D97706',
  },
  'minimal-white': {
    id: 'minimal-white',
    name: 'Minimal White',
    primaryColor: '#334155',
    secondaryColor: '#F1F5F9',
    gradientHeader: 'linear-gradient(90deg, #0F172A 0%, #1E293B 50%, #334155 100%)',
    accentPill: '#1E293B',
    tableHeaderBg: '#1E293B',
    grandTotalBg: '#0F172A',
    cardHighlightBorder: '#475569',
  },
  'professional-blue': {
    id: 'professional-blue',
    name: 'Professional Blue',
    primaryColor: '#1E40AF',
    secondaryColor: '#DBEAFE',
    gradientHeader: 'linear-gradient(90deg, #172554 0%, #1E3A8A 50%, #1D4ED8 100%)',
    accentPill: '#1E3A8A',
    tableHeaderBg: '#1E40AF',
    grandTotalBg: '#172554',
    cardHighlightBorder: '#2563EB',
  },
  'elegant-pink': {
    id: 'elegant-pink',
    name: 'Elegant Pink',
    primaryColor: '#DB2777',
    secondaryColor: '#FCE7F3',
    gradientHeader: 'linear-gradient(90deg, #500724 0%, #831843 50%, #BE185D 100%)',
    accentPill: '#831843',
    tableHeaderBg: '#9D174D',
    grandTotalBg: '#500724',
    cardHighlightBorder: '#DB2777',
  },
};

export const DEFAULT_INVOICE_TEMPLATE_ID = 'classic-purple';

export const getSavedInvoiceTheme = (): InvoiceTemplateTheme => {
  const customColor = localStorage.getItem('universal_erp_custom_theme_color');
  const templateId = localStorage.getItem('universal_erp_selected_template_id') || DEFAULT_INVOICE_TEMPLATE_ID;
  const baseTheme = INVOICE_TEMPLATE_THEMES[templateId] || INVOICE_TEMPLATE_THEMES[DEFAULT_INVOICE_TEMPLATE_ID];

  if (customColor) {
    return {
      ...baseTheme,
      primaryColor: customColor,
      gradientHeader: `linear-gradient(90deg, ${customColor} 0%, ${customColor}DD 100%)`,
      accentPill: customColor,
      tableHeaderBg: customColor,
      grandTotalBg: customColor,
      cardHighlightBorder: customColor,
    };
  }

  return baseTheme;
};
