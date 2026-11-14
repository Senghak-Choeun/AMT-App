import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import type { Locale } from '@/store/useAppStore';
import type { HomeEvent } from '@/services/api';
import { getGatewayAssetUrl } from '@/services/api';
import { getTranslations } from '@/i18n';
import communityPhoto from '../../../assets/images/home/IMG_3255.jpg';
import studentPhoto from '../../../assets/images/home/IMG_3256.jpg';
import wellnessPhoto from '../../../assets/images/home/IMG_3257.jpg';
import exchangePhoto from '../../../assets/images/home/IMG_3258.jpg';

type CarouselSlide = {
  id: string;
  source: ImageSourcePropType;
  title: string;
  description: string;
  event?: HomeEvent;
};

type LocalHighlightAsset = {
  id: string;
  source: ImageSourcePropType;
  titleKey: 'highlightCommunityTitle' | 'highlightStudentsTitle' | 'highlightWellnessTitle' | 'highlightExchangeTitle';
  descriptionKey: 'highlightCommunityDescription' | 'highlightStudentsDescription' | 'highlightWellnessDescription' | 'highlightExchangeDescription';
};

const localHighlightAssets: LocalHighlightAsset[] = [
  {
    id: 'community-ceremony',
    source: communityPhoto,
    titleKey: 'highlightCommunityTitle',
    descriptionKey: 'highlightCommunityDescription',
  },
  {
    id: 'student-community',
    source: studentPhoto,
    titleKey: 'highlightStudentsTitle',
    descriptionKey: 'highlightStudentsDescription',
  },
  {
    id: 'wellness-activity',
    source: wellnessPhoto,
    titleKey: 'highlightWellnessTitle',
    descriptionKey: 'highlightWellnessDescription',
  },
  {
    id: 'education-exchange',
    source: exchangePhoto,
    titleKey: 'highlightExchangeTitle',
    descriptionKey: 'highlightExchangeDescription',
  },
];

type HighlightsCarouselProps = {
  events: HomeEvent[];
  token: string | null;
  locale: Locale;
};

const SLIDE_INTERVAL_MS = 5000;
const CARD_GAP = 12;

export function HighlightsCarousel({ events, token, locale }: HighlightsCarouselProps) {
  const listRef = useRef<FlatList<CarouselSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSlide, setSelectedSlide] = useState<CarouselSlide | null>(null);
  const { width: windowWidth } = useWindowDimensions();
  const copy = getTranslations(locale);
  const cardWidth = Math.max(0, Math.min(windowWidth - 40, 430));
  const cardHeight = Math.round((cardWidth * 1365) / 2048);
  const sideInset = Math.max((windowWidth - cardWidth) / 2, 20);
  const interval = cardWidth + CARD_GAP;
  const imageHeaders = useMemo(
    () => token ? { Authorization: `Bearer ${token}` } : undefined,
    [token],
  );

  const slides = useMemo<CarouselSlide[]>(() => [
    ...localHighlightAssets.map((asset) => ({
      id: asset.id,
      source: asset.source,
      title: copy[asset.titleKey],
      description: copy[asset.descriptionKey],
    })),
    ...events.flatMap((event) => event.images.map((imageUrl, imageIndex) => ({
      id: `${event.id}-${imageIndex}`,
      source: {
        uri: getGatewayAssetUrl(imageUrl),
        headers: imageHeaders,
      },
      title: event.title,
      description: event.description,
      event,
    }))),
  ], [copy, events, imageHeaders]);

  useEffect(() => {
    if (slides.length < 2 || selectedSlide) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((currentIndex) => {
        const nextIndex = (currentIndex + 1) % slides.length;
        listRef.current?.scrollToOffset({ offset: nextIndex * interval, animated: true });
        return nextIndex;
      });
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [interval, selectedSlide, slides.length]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (interval <= 0) return;
    const nextIndex = Math.max(0, Math.min(
      Math.round(event.nativeEvent.contentOffset.x / interval),
      slides.length - 1,
    ));
    setActiveIndex(nextIndex);
  };

  if (slides.length === 0) {
    return (
      <View className="mx-5 mt-3 h-[124px] items-center justify-center rounded-2xl bg-[#EAF3FC] px-6">
        <Text className="font-khmer text-sm text-primary">{copy.homeHighlightsTitle}</Text>
        <Text className="mt-2 text-center font-khmer text-[11px] leading-5 text-slate-600">
          {copy.emptyHighlights}
        </Text>
      </View>
    );
  }

  const renderSlide = ({ item, index }: { item: CarouselSlide; index: number }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${copy.homeTapForDetails}`}
      className="overflow-hidden rounded-2xl bg-[#123B61]"
      style={{ width: cardWidth, height: cardHeight, marginRight: CARD_GAP }}
      onPress={() => setSelectedSlide(item)}
    >
      <Image
        source={item.source}
        style={[StyleSheet.absoluteFill, { width: cardWidth, height: cardHeight }]}
        resizeMode="contain"
      />
      <View className="absolute inset-0 bg-black/10" />
      <View className="flex-1 justify-between p-4">
        <View className="self-start rounded-full bg-black/35 px-2.5 py-1">
          <Text className="font-khmer text-[10px] text-white">{copy.homeHighlightsTitle}</Text>
        </View>
        <View className="flex-row items-end justify-between">
          <View className="mr-3 flex-1">
            <Text numberOfLines={2} className="font-khmer text-base text-white">
              {item.title}
            </Text>
            <Text numberOfLines={2} className="mt-1 font-khmer text-[10px] leading-4 text-white/85">
              {item.description}
            </Text>
          </View>
          <MaterialCommunityIcons name="arrow-expand" size={19} color="#FFFFFF" />
        </View>
      </View>
      <View className="absolute right-3 top-3 rounded-full bg-black/35 px-2 py-1">
        <Text className="text-[10px] text-white">{index + 1}/{slides.length}</Text>
      </View>
    </Pressable>
  );
  const selectedEvent = selectedSlide?.event;

  return (
    <View className="mt-3">
      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        showsHorizontalScrollIndicator={false}
        snapToInterval={interval}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: sideInset }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollToIndexFailed={({ index }) => {
          listRef.current?.scrollToOffset({ offset: index * interval, animated: true });
        }}
      />
      {slides.length > 1 ? (
        <View className="mt-2 flex-row justify-center gap-1.5">
          {slides.map((slide, index) => (
            <Pressable
              key={slide.id}
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}/${slides.length}`}
              className={`h-1.5 rounded-full ${activeIndex === index ? 'w-5 bg-primary' : 'w-1.5 bg-slate-300'}`}
              onPress={() => {
                setActiveIndex(index);
                listRef.current?.scrollToOffset({ offset: index * interval, animated: true });
              }}
            />
          ))}
        </View>
      ) : null}

      <Modal
        animationType="slide"
        transparent
        visible={selectedSlide !== null}
        onRequestClose={() => setSelectedSlide(null)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[82%] rounded-t-3xl bg-white p-5">
            <View className="mb-4 flex-row items-start justify-between">
              <Text className="mr-4 flex-1 font-khmer text-lg text-slate-900">
                {selectedSlide?.title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={copy.close}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                onPress={() => setSelectedSlide(null)}
              >
                <MaterialCommunityIcons name="close" size={20} color="#334155" />
              </Pressable>
            </View>
            <ScrollView className="shrink" showsVerticalScrollIndicator={false}>
              {selectedSlide ? (
                <Image
                  source={selectedSlide.source}
                  style={{ width: '100%', height: 240, borderRadius: 16, marginBottom: 16 }}
                  resizeMode="stretch"
                />
              ) : null}
              {selectedEvent?.start_at ? (
                <Text className="mb-2 font-khmer text-xs text-slate-500">
                  {copy.eventDate}: {new Date(selectedEvent.start_at).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US')}
                </Text>
              ) : null}
              {selectedEvent?.location ? (
                <Text className="mb-2 font-khmer text-xs text-slate-500">
                  {copy.eventLocation}: {selectedEvent.location}
                </Text>
              ) : null}
              <Text className="font-khmer text-sm leading-6 text-slate-700">
                {selectedSlide?.description}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
