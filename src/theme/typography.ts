export const typography = {
  screenTitle: 20,
  sectionTitle: 17,
  cardTitle: 15,
  cardSubtitle: 15,
  body: 14,
  caption: 12,
  button: 15,
  input: 15,
  serviceLabel: 12,
  tabLabel: 11,
  englishLineHeight: 1.35,
  khmerLineHeight: 1.5,
  maxFontSizeMultiplier: 1.15,
} as const;

export type TextRole = keyof Pick<typeof typography,
  'screenTitle' | 'sectionTitle' | 'cardTitle' | 'cardSubtitle' | 'body' | 'caption' | 'button' | 'input' | 'serviceLabel' | 'tabLabel'>;

export function appFont(locale: string, requestedWeight: 'regular' | 'medium' | 'semibold' | 'bold' | boolean = 'regular'): string {
  const weight = requestedWeight === true ? 'bold' : requestedWeight === false ? 'regular' : requestedWeight;
  if (locale === 'kh') {
    return weight === 'regular' ? 'Komtumruy' : `Komtumruy-${weight === 'semibold' ? 'SemiBold' : weight[0].toUpperCase() + weight.slice(1)}`;
  }
  return weight === 'regular' ? 'Inter' : `Inter-${weight === 'semibold' ? 'SemiBold' : weight[0].toUpperCase() + weight.slice(1)}`;
}

export function roleWeight(role: TextRole): 'regular' | 'medium' | 'semibold' | 'bold' {
  if (role === 'screenTitle' || role === 'sectionTitle') return 'bold';
  if (role === 'cardTitle' || role === 'cardSubtitle') return 'semibold';
  if (role === 'button') return 'medium';
  return 'regular';
}
