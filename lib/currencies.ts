export const CURRENCIES = [
  { code: "USD", country: "United States", en: "US Dollar", ne: "अमेरिकी डलर" },
  { code: "EUR", country: "Eurozone", en: "Euro", ne: "युरो" },
  { code: "GBP", country: "United Kingdom", en: "Pound Sterling", ne: "ब्रिटिश पाउन्ड" },
  { code: "CHF", country: "Switzerland", en: "Swiss Franc", ne: "स्विस फ्र्याङ्क" },
  { code: "AUD", country: "Australia", en: "Australian Dollar", ne: "अस्ट्रेलियन डलर" },
  { code: "CAD", country: "Canada", en: "Canadian Dollar", ne: "क्यानेडियन डलर" },
  { code: "SGD", country: "Singapore", en: "Singapore Dollar", ne: "सिंगापुर डलर" },
  { code: "JPY", country: "Japan", en: "Japanese Yen", ne: "जापानी येन" },
  { code: "CNY", country: "China", en: "Chinese Yuan", ne: "चिनियाँ युआन" },
  { code: "SAR", country: "Saudi Arabia", en: "Saudi Riyal", ne: "साउदी रियाल" },
  { code: "QAR", country: "Qatar", en: "Qatari Riyal", ne: "कतारी रियाल" },
  { code: "THB", country: "Thailand", en: "Thai Baht", ne: "थाई बाट" },
  { code: "AED", country: "UAE", en: "UAE Dirham", ne: "यूएई दिरहम" },
  { code: "MYR", country: "Malaysia", en: "Malaysian Ringgit", ne: "मलेसियन रिंगिट" },
  { code: "KRW", country: "South Korea", en: "South Korean Won", ne: "दक्षिण कोरियाली वोन" },
  { code: "SEK", country: "Sweden", en: "Swedish Krona", ne: "स्विडिस क्रोना" },
  { code: "DKK", country: "Denmark", en: "Danish Krone", ne: "डेनिस क्रोन" },
  { code: "HKD", country: "Hong Kong", en: "Hong Kong Dollar", ne: "हङकङ डलर" },
  { code: "KWD", country: "Kuwait", en: "Kuwaiti Dinar", ne: "कुवेती दिनार" },
  { code: "BHD", country: "Bahrain", en: "Bahraini Dinar", ne: "बहराइनी दिनार" },
  { code: "OMR", country: "Oman", en: "Omani Rial", ne: "ओमानी रियाल" },
  { code: "INR", country: "India", en: "Indian Rupee", ne: "भारतीय रुपैयाँ" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const PROVIDER_SEED = [
  { id: "western-union", name: "Western Union", color: "#059669" },
  { id: "moneygram", name: "MoneyGram", color: "#0F172A" },
  { id: "remitly", name: "Remitly", color: "#D97706" },
  { id: "wise", name: "Wise", color: "#2563EB" },
] as const;