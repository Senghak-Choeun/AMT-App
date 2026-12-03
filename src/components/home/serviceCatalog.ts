import type { TranslationKey } from '@/i18n';
import type { HomeService, HomeServiceDefinition } from '@/components/home/home.dto';

export type { HomeService } from '@/components/home/home.dto';
export const homeServiceCatalog: HomeServiceDefinition[] = [
  {
    key: 'requests',
    labelKey: 'serviceRequests',
    icon: 'file-document-outline',
    color: '#4D8AF0',
    enabled: true,
  },
  {
    key: 'events',
    labelKey: 'serviceEvents',
    icon: 'calendar-month-outline',
    color: '#B34CDA',
    enabled: true,
  },
  {
    key: 'library',
    labelKey: 'serviceLibrary',
    icon: 'book-open-page-variant-outline',
    color: '#3F88E8',
    enabled: false,
  },
  {
    key: 'attendance',
    labelKey: 'serviceAttendance',
    icon: 'clipboard-check-outline',
    color: '#E8A800',
    enabled: false,
  },
  {
    key: 'members',
    labelKey: 'serviceMembers',
    icon: 'account-group-outline',
    color: '#16B9C7',
    enabled: false,
  },
  {
    key: 'borrow-book',
    labelKey: 'serviceBorrowBook',
    icon: 'book-plus-outline',
    color: '#EFC94C',
    enabled: false,
  },
  {
    key: 'book-room',
    labelKey: 'serviceBookRoom',
    icon: 'door-open',
    color: '#17B980',
    enabled: true,
  },
  {
    key: 'other-services',
    labelKey: 'serviceOther',
    icon: 'view-grid-plus-outline',
    color: '#4D8AF0',
    enabled: false,
  },
];

export function getHomeServices(copy: Record<TranslationKey, string>): HomeService[] {
  return homeServiceCatalog.map(({ key, labelKey, icon, color, enabled }) => ({
    key,
    label: copy[labelKey],
    icon,
    color,
    enabled,
  }));
}
