import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EventPhoto } from '@/components/events/EventPhoto';
import { getEvents } from '@/services/api';
import { ApiRequestError } from '@/services/apiClient';
import type { HomeEvent } from '@/services/service.dto';
import { getTranslations, type TranslationKey } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

const EVENT_PAGE_SIZE = 100;

const categoryTranslationKeys: Partial<Record<string, TranslationKey>> = {
  scholarship: 'eventCategoryScholarship',
  fundraising: 'eventCategoryFundraising',
  workshop: 'eventCategoryWorkshop',
  ceremony: 'eventCategoryCeremony',
  announcement: 'eventCategoryAnnouncement',
  other: 'eventCategoryOther',
};

function formatEventDate(value: string, locale: 'en' | 'kh'): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(locale === 'kh' ? 'km-KH' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function categoryLabel(category: string, copy: Record<TranslationKey, string>): string {
  const key = categoryTranslationKeys[category];
  return key ? copy[key] : category.replace(/_/g, ' ');
}

function EventCard({
  event,
  locale,
  copy,
  token,
  onPress,
}: {
  event: HomeEvent;
  locale: 'en' | 'kh';
  copy: Record<TranslationKey, string>;
  token: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}. ${copy.eventOpenDetails}`}
      onPress={onPress}
      style={{
        marginHorizontal: 16,
        marginBottom: 12,
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E8EDF4',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        shadowColor: '#102A43',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      }}
    >
      <EventPhoto
        uri={event.images?.[0] ?? null}
        token={token}
        locale={locale}
        accessibilityLabel={event.title}
        height={176}
      />
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: '#EAF3FC' }}>
            <Text style={{ color: '#1769AA', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>
              {categoryLabel(event.category, copy)}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color="#98A2B3" />
        </View>

        <Text style={{ marginTop: 12, color: '#17212B', fontSize: 16, lineHeight: 23, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
          {event.title}
        </Text>
        <Text numberOfLines={3} style={{ marginTop: 6, color: '#667085', fontSize: 12, lineHeight: 19, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
          {event.description}
        </Text>

        <View style={{ height: 1, marginVertical: 13, backgroundColor: '#EEF1F5' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons name="calendar-month-outline" size={17} color="#1769AA" />
          <Text style={{ flex: 1, marginLeft: 8, color: '#344054', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>
            {formatEventDate(event.start_at, locale) || copy.eventDate}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <MaterialCommunityIcons name="map-marker-outline" size={17} color="#1769AA" />
          <Text numberOfLines={1} style={{ flex: 1, marginLeft: 8, color: '#667085', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
            {event.location}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function EventsScreen() {
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const copy = getTranslations(locale);
  const [events, setEvents] = useState<HomeEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<HomeEvent | null>(null);
  const requestSequence = useRef(0);

  const loadEvents = useCallback(async (refresh = false) => {
    if (!token) return;

    const requestId = ++requestSequence.current;
    setHasError(false);
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const result = await getEvents(token, { upcoming: true, limit: EVENT_PAGE_SIZE });
      if (!Array.isArray(result)) throw new Error('The event service returned an invalid response.');
      if (requestId === requestSequence.current) setEvents(result);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      if (error instanceof ApiRequestError && error.status === 401) {
        setEvents([]);
        setToken(null);
        router.replace('/(auth)/sign-in');
        return;
      }
      console.error('Failed to load upcoming events', error);
      setHasError(true);
    } finally {
      if (requestId === requestSequence.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [setToken, token]);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadEvents();
    });
    return () => {
      active = false;
      requestSequence.current += 1;
    };
  }, [loadEvents, token]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F7F9FC' }} edges={['top', 'right', 'bottom', 'left']}>
      <View style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EAECF0' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.back}
          onPress={() => router.back()}
          hitSlop={8}
          style={{ width: 42, height: 44, alignItems: 'flex-start', justifyContent: 'center' }}
        >
          <MaterialCommunityIcons name="arrow-left" size={23} color="#17212B" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#17212B', fontSize: 17, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
            {copy.eventsTitle}
          </Text>
          <Text style={{ marginTop: 2, color: '#667085', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
            {copy.eventsDescription}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.eventsRetry}
          disabled={!token || isLoading || isRefreshing}
          onPress={() => void loadEvents(true)}
          hitSlop={8}
          style={{ width: 40, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <MaterialCommunityIcons name="refresh" size={21} color={token ? '#1769AA' : '#98A2B3'} />
        </Pressable>
      </View>

      {!token ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          <View style={{ width: 68, height: 68, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: '#EAF3FC' }}>
            <MaterialCommunityIcons name="calendar-month-outline" size={34} color="#1769AA" />
          </View>
          <Text style={{ marginTop: 18, color: '#17212B', fontSize: 17, textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
            {copy.eventsSignInTitle}
          </Text>
          <Text style={{ marginTop: 8, color: '#667085', fontSize: 13, lineHeight: 20, textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
            {copy.eventsSignInDescription}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(auth)/sign-in')}
            style={{ minHeight: 46, marginTop: 20, paddingHorizontal: 26, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#1769AA' }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
              {copy.signIn}
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(event) => event.id}
          renderItem={({ item }) => (
            <EventCard
              event={item}
              locale={locale}
              copy={copy}
              token={token}
              onPress={() => setSelectedEvent(item)}
            />
          )}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadEvents(true)}
              tintColor="#1769AA"
            />
          }
          ListHeaderComponent={
            <View style={{ margin: 16, marginBottom: 18, padding: 18, borderRadius: 22, backgroundColor: '#EAF3FC' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: '#FFFFFF' }}>
                  <MaterialCommunityIcons name="calendar-star" size={25} color="#1769AA" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: '#15335E', fontSize: 15, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                    {copy.eventsTitle}
                  </Text>
                  {!isLoading && !hasError ? (
                    <Text style={{ marginTop: 3, color: '#52657A', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                      {events.length} {copy.eventsCount}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 36 }}>
                <ActivityIndicator size="large" color="#1769AA" />
                <Text style={{ marginTop: 12, color: '#667085', fontSize: 12, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                  {copy.eventsLoading}
                </Text>
              </View>
            ) : hasError ? (
              <View style={{ marginHorizontal: 20, marginTop: 16, padding: 20, alignItems: 'center', borderRadius: 18, backgroundColor: '#FFFFFF' }}>
                <MaterialCommunityIcons name="cloud-alert-outline" size={32} color="#D04444" />
                <Text style={{ marginTop: 12, color: '#475467', fontSize: 13, lineHeight: 20, textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                  {copy.eventsLoadError}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadEvents()}
                  style={{ minHeight: 44, marginTop: 12, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#1769AA' }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                    {copy.eventsRetry}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ marginHorizontal: 20, marginTop: 16, padding: 22, alignItems: 'center', borderRadius: 18, backgroundColor: '#FFFFFF' }}>
                <MaterialCommunityIcons name="calendar-blank-outline" size={34} color="#98A2B3" />
                <Text style={{ marginTop: 12, color: '#344054', fontSize: 14, textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                  {copy.eventsEmptyTitle}
                </Text>
                <Text style={{ marginTop: 6, color: '#667085', fontSize: 12, lineHeight: 19, textAlign: 'center', fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                  {copy.eventsEmptyDescription}
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            events.length > 0 && hasError ? (
              <View style={{ marginHorizontal: 16, marginTop: 2, marginBottom: 12, padding: 14, flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: '#FFF4E5' }}>
                <MaterialCommunityIcons name="cloud-alert-outline" size={19} color="#A15C00" />
                <Text style={{ flex: 1, marginHorizontal: 10, color: '#7A4B00', fontSize: 11, lineHeight: 16, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                  {copy.eventsLoadError}
                </Text>
                <Pressable accessibilityRole="button" onPress={() => void loadEvents(true)}>
                  <Text style={{ color: '#1769AA', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                    {copy.eventsRetry}
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
        />
      )}

      <Modal
        transparent
        animationType="slide"
        visible={selectedEvent !== null}
        onRequestClose={() => setSelectedEvent(null)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(16, 24, 40, 0.36)' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.close}
            onPress={() => setSelectedEvent(null)}
            style={{ flex: 1 }}
          />
          {selectedEvent ? (
            <View style={{ maxHeight: '82%', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#FFFFFF' }}>
              <View style={{ alignSelf: 'center', width: 38, height: 4, marginBottom: 18, borderRadius: 3, backgroundColor: '#D0D5DD' }} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <EventPhoto
                  uri={selectedEvent.images?.[0] ?? null}
                  token={token}
                  locale={locale}
                  accessibilityLabel={selectedEvent.title}
                  height={190}
                  style={{ borderRadius: 16 }}
                />
                <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: '#EAF3FC' }}>
                  <Text style={{ color: '#1769AA', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>
                    {categoryLabel(selectedEvent.category, copy)}
                  </Text>
                </View>
                <Text style={{ marginTop: 13, color: '#17212B', fontSize: 20, lineHeight: 29, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                  {selectedEvent.title}
                </Text>
                <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="calendar-month-outline" size={19} color="#1769AA" />
                  <Text style={{ flex: 1, marginLeft: 9, color: '#475467', fontSize: 12, fontFamily: locale === 'kh' ? 'Komtumruy-SemiBold' : 'JakartaSans-SemiBold' }}>
                    {formatEventDate(selectedEvent.start_at, locale) || copy.eventDate}
                  </Text>
                </View>
                <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="map-marker-outline" size={19} color="#1769AA" />
                  <Text style={{ flex: 1, marginLeft: 9, color: '#475467', fontSize: 12, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                    {selectedEvent.location}
                  </Text>
                </View>
                <Text style={{ marginTop: 18, marginBottom: 22, color: '#667085', fontSize: 13, lineHeight: 22, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
                  {selectedEvent.description}
                </Text>
              </ScrollView>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedEvent(null)}
                style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#1769AA' }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontFamily: locale === 'kh' ? 'Komtumruy-Bold' : 'JakartaSans-Bold' }}>
                  {copy.close}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
