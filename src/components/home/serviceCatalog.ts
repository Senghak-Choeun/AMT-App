import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { TranslationKey } from '@/i18n';

type HomeServiceDefinition = {
  key: string;
  labelKey: TranslationKey;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
};

export type HomeService = {
  key: string;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
};

export const homeServiceCatalog: HomeServiceDefinition[] = [
  {
    key: 'requests',
    labelKey: 'serviceRequests',
    icon: 'file-document-outline',
    color: '#4D8AF0',
  },
  {
    key: 'events',
    labelKey: 'serviceEvents',
    icon: 'calendar-month-outline',
    color: '#B34CDA',
  },
  {
    key: 'library',
    labelKey: 'serviceLibrary',
    icon: 'book-open-page-variant-outline',
    color: '#3F88E8',
  },
  {
    key: 'attendance',
    labelKey: 'serviceAttendance',
    icon: 'clipboard-check-outline',
    color: '#E8A800',
  },
  {
    key: 'members',
    labelKey: 'serviceMembers',
    icon: 'account-group-outline',
    color: '#16B9C7',
  },
  {
    key: 'borrow-book',
    labelKey: 'serviceBorrowBook',
    icon: 'book-plus-outline',
    color: '#EFC94C',
  },
  {
    key: 'book-room',
    labelKey: 'serviceBookRoom',
    icon: 'door-open',
    color: '#17B980',
  },
  {
    key: 'other-services',
    labelKey: 'serviceOther',
    icon: 'view-grid-plus-outline',
    color: '#4D8AF0',
  },
];

export function getHomeServices(copy: Record<TranslationKey, string>): HomeService[] {
  return homeServiceCatalog.map(({ key, labelKey, icon, color }) => ({
    key,
    label: copy[labelKey],
    icon,
    color,
  }));
}
