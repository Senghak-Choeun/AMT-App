import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { EventPhoto } from '@/components/events/EventPhoto';
import type {
  CarouselSlide,
  CarouselSlideRendererProps,
  HighlightsCarouselProps,
  LocalHighlightAsset,
} from '@/components/home/home.dto';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { DEMO_EVENT_IMAGE_URL } from '@/services/api';
import communityPhoto from '../../../assets/images/home/IMG_3255.jpg';
import studentPhoto from '../../../assets/images/home/IMG_3256.jpg';
import wellnessPhoto from '../../../assets/images/home/IMG_3257.jpg';
import exchangePhoto from '../../../assets/images/home/IMG_3258.jpg';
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

const SLIDE_INTERVAL_MS = 5000;
const CARD_GAP = 12;

export function HighlightsCarousel({ events, token, locale }: HighlightsCarouselProps) {
  const router = useRouter();
  const darkMode = useAppStore((state) => state.darkMode);
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<CarouselSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSlide, setSelectedSlide] = useState<CarouselSlide | null>(null);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const copy = getTranslations(locale);
  const contentWidth = Math.min(windowWidth, 520);
  const sheetImageHeight = Math.min(260, Math.max(190, windowHeight * 0.3));
  const cardWidth = Math.max(0, Math.min(contentWidth - 40, 430));
  const cardHeight = Math.round((cardWidth * 1365) / 2048);
  const sideInset = Math.max((contentWidth - cardWidth) / 2, 20);
  const interval = cardWidth + CARD_GAP;
  const slides = useMemo<CarouselSlide[]>(() => [
    ...localHighlightAssets.map((asset) => ({
      id: asset.id,
      source: asset.source,
      title: copy[asset.titleKey],
      description: copy[asset.descriptionKey],
    })),
    ...events.flatMap((event) => {
      const imageUrls = event.images?.filter(Boolean);
      return (imageUrls?.length ? imageUrls : [DEMO_EVENT_IMAGE_URL]).map((imageUrl, imageIndex) => ({
        id: `${event.id}-${imageIndex}`,
        source: {
          uri: imageUrl,
        },
        imageUrl,
        title: event.title,
        description: event.description,
        event,
      }));
    }),
  ], [copy, events]);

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
        <Text className="font-khmer text-base text-primary">{copy.homeHighlightsTitle}</Text>
        <Text className="mt-2 text-center font-khmer text-[16px] leading-5 text-slate-600">
          {copy.emptyHighlights}
        </Text>
      </View>
    );
  }

  const renderSlide = ({ item, index }: CarouselSlideRendererProps) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${copy.homeTapForDetails}`}
      className="overflow-hidden rounded-2xl bg-[#123B61]"
      style={{ width: cardWidth, height: cardHeight, marginRight: CARD_GAP }}
      onPress={() => setSelectedSlide(item)}
    >
      {item.event ? (
        <EventPhoto
          uri={item.imageUrl ?? null}
          token={token}
          locale={locale}
          accessibilityLabel={item.title}
          height={cardHeight}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Image
          source={item.source}
          style={[StyleSheet.absoluteFill, { width: cardWidth, height: cardHeight }]}
          resizeMode="contain"
        />
      )}
      <View className="absolute inset-0 bg-black/10" />
      <View className="flex-1 justify-between p-4">
        <View className="self-start rounded-full bg-black/35 px-2.5 py-1">
          <Text className="font-khmer text-[16px] text-white">{copy.homeHighlightsTitle}</Text>
        </View>
        <View className="flex-row items-end justify-between">
          <View className="mr-3 flex-1">
            <Text numberOfLines={2} className="font-khmer text-base text-white">
              {item.title}
            </Text>
            <Text numberOfLines={2} className="mt-1 font-khmer text-[16px] leading-4 text-white/85">
              {item.description}
            </Text>
          </View>
          <MaterialCommunityIcons name="arrow-expand" size={19} color="#FFFFFF" />
        </View>
      </View>
      <View className="absolute right-3 top-3 rounded-full bg-black/35 px-2 py-1">
        <Text className="text-[16px] text-white">{index + 1}/{slides.length}</Text>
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
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.close}
            onPress={() => setSelectedSlide(null)}
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)' }]}
          />
          {selectedSlide ? (
            <View
              style={{
                minHeight: windowHeight * 0.72,
                maxHeight: windowHeight * 0.9,
                overflow: 'hidden',
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                backgroundColor: darkMode ? '#111827' : '#FFFFFF',
              }}
            >
              {selectedSlide.event ? (
                <EventPhoto
                  uri={selectedSlide.imageUrl ?? null}
                  token={token}
                  locale={locale}
                  accessibilityLabel={selectedSlide.title}
                  height={sheetImageHeight}
                />
              ) : (
                <Image
                  source={selectedSlide.source}
                  style={{ width: '100%', height: sheetImageHeight }}
                  resizeMode="cover"
                />
              )}
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12 }}
                showsVerticalScrollIndicator={false}
              >
                <Text className="font-khmer text-base font-semibold text-slate-900">
                  {selectedSlide.title}
                </Text>
                {selectedEvent?.start_at ? (
                  <Text className="mt-2 font-khmer text-base text-slate-500">
                    {copy.eventDate}: {new Date(selectedEvent.start_at).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US')}
                  </Text>
                ) : null}
                {selectedEvent?.location ? (
                  <Text className="mt-1 font-khmer text-base text-slate-500">
                    {copy.eventLocation}: {selectedEvent.location}
                  </Text>
                ) : null}
                <Text className="mt-2 font-khmer text-base leading-6 text-slate-600">
                  {selectedSlide.description}
                </Text>
              </ScrollView>
              <View
                style={{
                  flexDirection: 'row',
                  columnGap: 12,
                  paddingHorizontal: 16,
                  paddingTop: 12,
                  paddingBottom: Math.max(insets.bottom, 16),
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: darkMode ? '#374151' : '#E5E7EB',
                  backgroundColor: darkMode ? '#111827' : '#FFFFFF',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedSlide(null)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: darkMode ? '#4B5563' : '#A7AFB8',
                    borderRadius: 10,
                    backgroundColor: darkMode ? '#111827' : '#FFFFFF',
                  }}
                >
                  <Text className="font-khmer text-base font-medium text-slate-700">{copy.close}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSelectedSlide(null);
                    router.push(selectedEvent ? '/events' : '/(tabs)/notifications');
                  }}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    backgroundColor: '#287BEA',
                  }}
                >
                  <Text className="font-khmer text-base font-semibold text-white">{copy.readMore}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
