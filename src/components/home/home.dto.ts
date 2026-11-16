import type { ComponentProps } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { TranslationKey } from '@/i18n';
import type { Locale } from '@/store/useAppStore';
import type { HomeEvent, MemberProfile } from '@/services/api';

export type { HomeEvent, MemberProfile } from '@/services/api';

export type CarouselSlide = {
  id: string;
  source: ImageSourcePropType;
  title: string;
  description: string;
  event?: HomeEvent;
};

export type LocalHighlightAsset = {
  id: string;
  source: ImageSourcePropType;
  titleKey:
    | 'highlightCommunityTitle'
    | 'highlightStudentsTitle'
    | 'highlightWellnessTitle'
    | 'highlightExchangeTitle';
  descriptionKey:
    | 'highlightCommunityDescription'
    | 'highlightStudentsDescription'
    | 'highlightWellnessDescription'
    | 'highlightExchangeDescription';
};

export type HighlightsCarouselProps = {
  events: HomeEvent[];
  token: string | null;
  locale: Locale;
};

export type CarouselSlideRendererProps = {
  item: CarouselSlide;
  index: number;
};

export type HomeBannerProps = {
  title: string;
  subtitle: string;
  logoLabel: string;
};

export type HomeHeaderProps = {
  profile: MemberProfile | null;
  unreadCount: number;
  greeting: string;
  languageLabel: string;
  searchLabel: string;
  notificationsLabel: string;
  languageValue: string;
  onToggleLanguage: () => void;
  onSearchPress: () => void;
  onNotificationsPress: () => void;
};

export type NewsCardProps = {
  title: string;
  description: string;
  dateLabel: string;
  logoLabel: string;
  organizationLabel: string;
  hasAttachments: boolean;
};

export type ServiceIconProps = {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
  size?: number;
};

export type HomeServiceDefinition = {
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

export type ServiceCardProps = {
  service: HomeService;
  onPress: () => void;
};
