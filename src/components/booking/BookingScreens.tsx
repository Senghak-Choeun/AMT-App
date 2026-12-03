import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getTranslations } from '@/i18n';
import { appFont, typography } from '@/theme/typography';
import { cancelBooking, createBooking, getMyBookings, getRooms, getTakenSlots, type Booking, type Room } from '@/services/bookingService';

const blue = '#315FEA';
const defaultBookingDay = new Date();
defaultBookingDay.setDate(defaultBookingDay.getDate() + 1);
const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16]; // ASSUMED, confirm with backend: 1-hour slots 08:00â€“17:00.
const font = appFont;
function dateLabel(d: Date, locale = 'en') { return d.toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }); }
function roomLabel(room: Pick<Room, 'name'>, locale: string, localizedRoom: string) {
  const match = room.name.match(/(?:Meeting\s+)?Room\s+(\d+)/i);
  if (!match) return room.name;
  if (locale !== 'kh') return `Room ${match[1]}`;
  const digits = match[1].replace(/\d/g, digit => String.fromCodePoint(0x17e0 + Number(digit)));
  return `${localizedRoom} ${digits}`;
}
function Header({ title, back }: { title: string; back?: () => void }) {
  const locale = useAppStore(s => s.locale);
  const darkMode = useAppStore(s => s.darkMode);
  const c = getTranslations(locale);
  const ink = darkMode ? '#F9FAFB' : '#1B2438';
  return <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, backgroundColor: darkMode ? '#09090B' : 'white' }}>
    {back && <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={c.bookingGoBack} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><MaterialCommunityIcons name="arrow-left" size={25} color={ink}/></Pressable>}
    <Text style={{ fontSize: typography.screenTitle, color: ink, fontFamily: font(locale, true), flexShrink: 1 }}>{title}</Text>
  </View>;
}
function BookingProgress({ step, label }: { step: 1 | 2 | 3; label: string }) {
  const locale = useAppStore(s => s.locale);
  const darkMode = useAppStore(s => s.darkMode);
  const c = getTranslations(locale);
  const muted = darkMode ? '#9CA3AF' : '#596579';
  const stepLabel = step === 1 ? c.bookingStep1 : step === 2 ? c.bookingStep2 : c.bookingStep3;
  return <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, backgroundColor: darkMode ? '#09090B' : 'white' }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
      <Text maxFontSizeMultiplier={1.15} style={{ color: blue, fontSize: 14, fontFamily: font(locale, true) }}>{stepLabel}</Text>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: muted, fontSize: 14, fontFamily: font(locale) }}>{label}</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2].map(i => <View key={i} style={{ flex: 1, height: 5, borderRadius: 4, backgroundColor: i < step ? blue : darkMode ? '#374151' : '#DCE2EF' }}/>)}</View>
  </View>;
}
function Button({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const locale = useAppStore(s => s.locale);
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ minHeight: 56, borderRadius: 14, backgroundColor: disabled ? '#AAB8D5' : blue, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}><Text style={{ color: 'white', fontSize: typography.button, fontFamily: font(locale, true) }}>{label}</Text></Pressable>;
}
function useCopy() { const locale = useAppStore(s => s.locale); return { locale, c: getTranslations(locale) }; }

async function notifyBookingSent(booking: Booking, title: string, message: string) {
  if (Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('booking-updates', {
        name: 'Booking updates',
        importance: AndroidImportance.DEFAULT,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    await Notifications.scheduleNotificationAsync({
      content: { title, body: message, data: { url: '/my-bookings' } },
      trigger: null,
    });
  } catch {
    // Booking success must remain visible even if notification delivery is unavailable.
  }
}

export function BookingRoomSelect() {
  const router = useRouter(); const route = useLocalSearchParams<{ room?: string; date?: string }>(); const token = useAppStore(s => s.token) ?? ''; const { locale, c } = useCopy();
  const darkMode = useAppStore(s => s.darkMode);
  const ink = darkMode ? '#F9FAFB' : '#1B2438'; const muted = darkMode ? '#9CA3AF' : '#596579'; const bg = darkMode ? '#000000' : '#F4F6FA'; const surface = darkMode ? '#111827' : '#FFFFFF';
  const initialRoom = useMemo(() => { try { return JSON.parse(route.room ?? 'null') as Room | null; } catch { return null; } }, [route.room]);
  const [rooms, setRooms] = useState<Room[]>([]); const [selected, setSelected] = useState<Room | null>(initialRoom); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    setLoading(true); setError('');
    getRooms(token).then(data => { setRooms(data); setSelected(current => data.find(room => room.id === current?.id) ?? data[0] ?? null); })
      .catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [token]);
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);
  const group = (capacity: number) => rooms.filter(r => r.capacity <= capacity && (capacity === 6 ? r.capacity <= 6 : r.capacity > 6));
  return <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
    <Header title={c.bookingTitle} back={() => router.back()}/>
    <BookingProgress step={1} label={c.bookingChooseRoom}/>
    <View style={{ paddingHorizontal: 16, paddingTop: 10, backgroundColor: surface }}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/my-bookings' as never)} style={{ minHeight: 48, borderRadius: 14, backgroundColor: darkMode ? '#1E3A5F' : '#E5EDFF', alignItems: 'center', justifyContent: 'center' }}>
        <Text maxFontSizeMultiplier={1.15} style={{ color: blue, fontSize: 15, fontFamily: font(locale) }}>{c.bookingMyBookings}</Text>
      </Pressable>
    </View>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, color: ink, fontFamily: font(locale, true) }}>{c.bookingSmallRooms}</Text>
        <Text maxFontSizeMultiplier={1.15} style={{ color: muted, fontSize: 14, fontFamily: font(locale) }}>{c.bookingUpTo6}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {group(6).map(room => <Pressable key={room.id} accessibilityRole="button" accessibilityState={{ selected: selected?.id === room.id }} onPress={() => setSelected(room)} style={{ width: '31.5%', minHeight: 68, paddingHorizontal: 4, paddingVertical: 6, backgroundColor: selected?.id === room.id ? (darkMode ? '#1E3A5F' : '#E4ECFF') : surface, borderColor: selected?.id === room.id ? blue : darkMode ? '#374151' : '#D6DCE8', borderWidth: selected?.id === room.id ? 2 : 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={2} ellipsizeMode="tail" maxFontSizeMultiplier={1.15} adjustsFontSizeToFit style={{ textAlign: 'center', flexShrink: 1, color: selected?.id === room.id ? blue : ink, fontSize: 14, lineHeight: 19, fontFamily: font(locale) }}>{roomLabel(room, locale, c.bookingRoom)}</Text></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, color: ink, fontFamily: font(locale, true) }}>{c.bookingLargeRooms}</Text>
        <Text maxFontSizeMultiplier={1.15} style={{ color: muted, fontSize: 14, fontFamily: font(locale) }}>{c.bookingUpTo12}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {group(12).map(room => <Pressable key={room.id} accessibilityRole="button" accessibilityState={{ selected: selected?.id === room.id }} onPress={() => setSelected(room)} style={{ width: '48%', minHeight: 68, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: selected?.id === room.id ? (darkMode ? '#1E3A5F' : '#E4ECFF') : surface, borderColor: selected?.id === room.id ? blue : darkMode ? '#374151' : '#D6DCE8', borderWidth: selected?.id === room.id ? 2 : 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={2} ellipsizeMode="tail" maxFontSizeMultiplier={1.15} adjustsFontSizeToFit style={{ textAlign: 'center', flexShrink: 1, color: selected?.id === room.id ? blue : ink, fontSize: 14, lineHeight: 19, fontFamily: font(locale) }}>{roomLabel(room, locale, c.bookingRoom)}</Text></Pressable>)}
      </View>
      {rooms.length > 0 ? <Text style={{ color: muted, marginTop: 22, fontFamily: font(locale), lineHeight: 22 }}>{c.bookingAvailabilityNote}</Text> : null}
      {loading && <Text style={{ color: muted, marginTop: 16, fontFamily: font(locale) }}>{c.bookingLoading}</Text>}
      {error ? <View style={{ padding: 14, marginTop: 16, borderRadius: 12, backgroundColor: '#FDECEC' }}><Text style={{ color: '#B42318', fontFamily: font(locale) }}>{error}</Text><Pressable accessibilityRole="button" onPress={load} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: blue, fontFamily: font(locale, true) }}>{c.bookingRetry}</Text></Pressable></View> : null}
      {!loading && !error && rooms.length === 0 ? <View style={{ marginTop: 18, padding: 16, borderRadius: 14, backgroundColor: surface }}><Text style={{ color: ink, fontFamily: font(locale, true) }}>{c.bookingNoRooms}</Text><Text style={{ color: muted, marginTop: 4, fontFamily: font(locale) }}>{c.bookingNoRoomsHelp}</Text><Pressable accessibilityRole="button" onPress={load} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: blue, fontFamily: font(locale, true) }}>{c.bookingRetry}</Text></Pressable></View> : null}
    </ScrollView>
    <View style={{ padding: 16, backgroundColor: surface }}>
      {selected && <Text style={{ color: ink, fontSize: 16, fontFamily: font(locale), marginBottom: 8 }}>{roomLabel(selected, locale, c.bookingRoom)} · {c.bookingUpTo} {selected.capacity} {c.bookingPeople}</Text>}
      <Button label={c.bookingNextTime} disabled={!selected || loading} onPress={() => selected && router.push({ pathname: '/booking-date-time' as never, params: { room: JSON.stringify(selected), date: route.date } })}/>
    </View>
  </SafeAreaView>;
}

export function BookingDateTime() {
  const router = useRouter();
  const p = useLocalSearchParams<{ room?: string; date?: string; start?: string; notice?: string }>();
  const token = useAppStore(s => s.token) ?? '';
  const darkMode = useAppStore(s => s.darkMode);
  const { locale, c } = useCopy();
  const ink = darkMode ? '#F9FAFB' : '#1B2438'; const muted = darkMode ? '#9CA3AF' : '#596579'; const bg = darkMode ? '#000000' : '#F4F6FA'; const surface = darkMode ? '#111827' : '#FFFFFF';
  const room = useMemo(() => { try { return JSON.parse(p.room ?? '{}') as Room; } catch { return {} as Room; } }, [p.room]);
  const [date, setDate] = useState(p.date ? new Date(p.date) : defaultBookingDay);
  const [month, setMonth] = useState(new Date(date.getFullYear(), date.getMonth(), 1));
  const [start, setStart] = useState<number | null>(p.start ? Number(p.start) : null);
  const [duration, setDuration] = useState(1);
  const [busy, setBusy] = useState<{ start_at: string; end_at: string }[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [error, setError] = useState(p.notice ? c.bookingConflict : '');
  useEffect(() => {
    if (!room.id) return;
    void Promise.resolve().then(() => {
      setAvailabilityLoading(true);
      return getTakenSlots(token, room.id, date);
    }).then(setBusy).catch(e => setError(e.message)).finally(() => setAvailabilityLoading(false));
  }, [room.id, date, token, availabilityRetry]);
  const days = Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1));
  const weekdays = c.bookingWeekdays.split(',');
  function slotBusy(hour: number) {
    const local = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour);
    const now = new Date();
    if (date.toDateString() === now.toDateString() && local < now) return true;
    return busy.some(slot => local >= new Date(slot.start_at) && local < new Date(slot.end_at));
  }
  function selectDay(day: Date) { setDate(day); setMonth(new Date(day.getFullYear(), day.getMonth(), 1)); setStart(null); setDuration(1); setError(''); }
  function proceed() {
    if (start === null) return;
    const startAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), start);
    const endAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), start + duration);
    router.push({ pathname: '/booking-details' as never, params: { room: JSON.stringify(room), date: date.toISOString(), start_at: startAt.toISOString(), end_at: endAt.toISOString() } });
  }
  const selectedEnd = start === null ? null : start + duration;
  const rangeLabel = start === null ? c.bookingChooseTime : String(start).padStart(2, '0') + ':00 - ' + String(selectedEnd).padStart(2, '0') + ':00 · ' + duration + 'h';
  return <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
    <Header title={c.bookingTitle} back={() => router.back()}/>
    <BookingProgress step={2} label={c.bookingDateTime}/>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: darkMode ? '#172554' : '#E5EDFF', padding: 14, borderRadius: 18, marginBottom: 14 }}>
        <Text style={{ color: blue, fontSize: 16, fontFamily: font(locale), flex: 1 }}>{roomLabel(room, locale, c.bookingRoom)} {'\u00b7'} {c.bookingUpTo} {room.capacity} {c.bookingPeople}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/booking-room-select' as never, params: { room: JSON.stringify(room), date: date.toISOString() } })} style={{ backgroundColor: surface, minHeight: 44, paddingHorizontal: 16, borderRadius: 12, justifyContent: 'center' }}><Text style={{ color: blue, fontFamily: font(locale, true) }}>{c.bookingChange}</Text></Pressable>
      </View>
      <View style={{ backgroundColor: surface, borderRadius: 22, padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 19, color: ink, fontFamily: font(locale, true) }}>{month.toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US', { month: 'long', year: 'numeric' })}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={c.bookingPreviousMonth} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: bg }}><MaterialCommunityIcons name="chevron-left" size={24} color={ink}/></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={c.bookingNextMonth} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: bg }}><MaterialCommunityIcons name="chevron-right" size={24} color={ink}/></Pressable>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {weekdays.map(day => <Text key={day} style={{ width: '14.28%', textAlign: 'center', color: muted, paddingVertical: 8, fontFamily: font(locale, true) }}>{day}</Text>)}
          {Array.from({ length: days[0]?.getDay() ?? 0 }, (_, i) => <View key={'blank-' + i} style={{ width: '14.28%', height: 42 }}/>)}
          {days.map(day => {
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const disabled = day < today;
            const chosen = day.toDateString() === date.toDateString();
            const isToday = day.toDateString() === today.toDateString();
            return <Pressable key={day.toISOString()} disabled={disabled} onPress={() => selectDay(day)} style={{ width: '14.28%', height: 42, alignItems: 'center', justifyContent: 'center' }}><Text style={{ minWidth: 34, minHeight: 34, textAlign: 'center', textAlignVertical: 'center', color: chosen ? 'white' : disabled ? '#A8B0C0' : ink, backgroundColor: chosen ? blue : 'transparent', borderColor: isToday && !chosen ? blue : 'transparent', borderWidth: isToday && !chosen ? 1 : 0, borderRadius: 22, overflow: 'hidden', paddingTop: 5, fontFamily: font(locale, chosen) }}>{day.getDate()}</Text></Pressable>;
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18, marginBottom: 8 }}>
        <Text style={{ fontSize: 17, color: ink, fontFamily: font(locale, true) }}>{c.bookingTimeOn} {dateLabel(date, locale)}</Text>
        <Text style={{ color: muted, fontSize: 16, fontFamily: font(locale) }}>{c.bookingSlotAssumption}</Text>
      </View>
      {availabilityLoading ? <Text style={{ color: muted, paddingVertical: 8, fontFamily: font(locale) }}>{c.bookingLoading}</Text> : null}
      {error ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}><Text style={{ color: '#B42318', flex: 1, fontFamily: font(locale) }}>{error}</Text><Pressable accessibilityRole="button" onPress={() => { setError(''); setAvailabilityRetry(value => value + 1); }} style={{ minWidth: 56, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: blue, fontFamily: font(locale, true) }}>{c.bookingRetry}</Text></Pressable></View> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {hours.map(hour => {
          const occupied = slotBusy(hour);
          const chosen = hour === start || (duration === 2 && start !== null && hour === start + 1);
          const isFollowing = start !== null && hour === start + 1;
          const blocked = occupied;
          return           <Pressable key={hour} accessibilityRole="button" accessibilityState={{ selected: chosen, disabled: blocked }} disabled={blocked} onPress={() => {
            if (isFollowing) { setDuration(duration === 2 ? 1 : 2); return; }
            setStart(start === hour ? null : hour); setDuration(1);
          }} style={{ width: '31.8%', minHeight: 40, paddingVertical: 9, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: blocked ? (darkMode ? '#27272A' : '#E9ECF2') : chosen ? blue : surface, borderWidth: 1, borderColor: chosen ? blue : darkMode ? '#374151' : '#D5DBE6' }}>
            <Text style={{ color: blocked ? '#99A2B2' : chosen ? 'white' : ink, textDecorationLine: blocked ? 'line-through' : 'none', fontFamily: font(locale, chosen) }}>{String(hour).padStart(2, '0')}:00</Text>
          </Pressable>;
        })}
      </View>
    </ScrollView>
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, backgroundColor: surface, borderTopWidth: 1, borderTopColor: darkMode ? '#27272A' : '#E0E4ED' }}>
      <Text style={{ color: ink, fontFamily: font(locale, true) }}>{dateLabel(date, locale)} {'\u00b7'} {rangeLabel}</Text>
      <Button label={c.bookingNextDetails} onPress={proceed} disabled={start === null || availabilityLoading}/>
    </View>
  </SafeAreaView>;
}

export function BookingDetails() {
  const router = useRouter();
  const p = useLocalSearchParams<{ room?: string; date?: string; start_at?: string; end_at?: string }>();
  const token = useAppStore(s => s.token) ?? '';
  const profile = useAppStore(s => s.profile);
  const darkMode = useAppStore(s => s.darkMode);
  const { locale, c } = useCopy();
  const ink = darkMode ? '#F9FAFB' : '#1B2438'; const muted = darkMode ? '#9CA3AF' : '#596579'; const bg = darkMode ? '#000000' : '#F4F6FA'; const surface = darkMode ? '#111827' : '#FFFFFF';
  const [people, setPeople] = useState(1);
  const formScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState('');
  const [purposeError, setPurposeError] = useState('');
  const [loading, setLoading] = useState(false);
  const room = useMemo(() => { try { return JSON.parse(p.room ?? '{}') as Room; } catch { return {} as Room; } }, [p.room]);
  const startAt = p.start_at ? new Date(p.start_at) : null;
  const endAt = p.end_at ? new Date(p.end_at) : null;
  const initials = (profile?.full_name ?? 'AM').split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('');
  async function submit() {
    setError(''); setPurposeError('');
    if (!room.id || !p.start_at || !p.end_at || purpose.trim().length < 3) { setPurposeError(c.bookingRequired); return; }
    if (people < 1 || people > (room.capacity ?? 0)) { setError(c.bookingCapacityHint + ' ' + room.capacity); return; }
    setLoading(true);
    try {
      const booking = await createBooking(token, { room_id: room.id, start_at: p.start_at, end_at: p.end_at, attendees: people, purpose: purpose.trim() });
      await notifyBookingSent(booking, c.bookingSent, c.bookingReviewMessage);
      router.replace({ pathname: '/booking-sent' as never, params: { booking: JSON.stringify(booking), capacity: String(room.capacity) } });
    } catch (e) {
      const apiError = e as { message?: string; status?: number; fieldErrors?: Record<string, string> };
      setError(apiError.message ?? c.bookingNetworkError);
      setPurposeError(apiError.fieldErrors?.purpose ?? '');
      if (apiError.fieldErrors?.attendees) setError(apiError.fieldErrors.attendees);
      if (apiError.status === 409) router.replace({ pathname: '/booking-date-time' as never, params: { room: p.room, date: p.date, notice: 'conflict' } });
    } finally { setLoading(false); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
    <Header title={c.bookingTitle} back={() => router.back()}/>
    <BookingProgress step={3} label={c.bookingPeoplePurpose}/>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}>
      <Pressable style={{ flex: 1 }} onPress={() => Keyboard.dismiss()}>
      <ScrollView ref={formScrollRef} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16, paddingBottom: 180 }}>
        <View style={{ padding: 16, borderRadius: 20, backgroundColor: darkMode ? '#172554' : '#E5EDFF', marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: blue, fontSize: 19, fontFamily: font(locale, true), flex: 1 }}>{roomLabel(room, locale, c.bookingRoom)}</Text>
            <Text style={{ color: blue, backgroundColor: surface, borderRadius: 20, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 5, fontFamily: font(locale, true) }}>{c.bookingUpTo} {room.capacity} {c.bookingPeople}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><MaterialCommunityIcons name="calendar-blank-outline" size={20} color={blue}/><Text style={{ color: ink, fontFamily: font(locale) }}>{startAt ? dateLabel(startAt, locale) : ''}</Text></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><MaterialCommunityIcons name="clock-outline" size={20} color={blue}/><Text style={{ color: ink, fontFamily: font(locale) }}>{startAt?.toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' })} - {endAt?.toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</Text></View>
          </View>
        </View>
        <View style={{ backgroundColor: surface, borderRadius: 22, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5EDFF' }}><Text style={{ color: blue, fontFamily: font(locale, true), fontSize: 17 }}>{initials}</Text></View>
            <View style={{ flex: 1 }}><Text style={{ color: muted, fontFamily: font(locale) }}>{c.bookingAs}</Text><Text numberOfLines={2} style={{ color: ink, fontFamily: font(locale, true) }}>{profile?.full_name ?? ''}{profile?.email ? '\u00b7 ' + profile.email : ''}</Text></View>
          </View>
          <View style={{ height: 1, backgroundColor: darkMode ? '#374151' : '#E0E4ED', marginBottom: 14 }}/>
          <Text style={{ color: ink, fontSize: 17, fontFamily: font(locale, true) }}>{c.bookingNumberOfPeople}</Text>
          <View style={{ minHeight: 58, borderWidth: 1, borderColor: darkMode ? '#374151' : '#D6DCE8', borderRadius: 18, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 6 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={c.bookingDecreasePeople} accessibilityState={{ disabled: people <= 1 }} disabled={people <= 1} onPress={() => setPeople(value => Math.max(1, value - 1))} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><MaterialCommunityIcons name="minus" size={22} color={ink}/></Pressable>
            <Text style={{ color: ink, fontSize: 22, fontFamily: font(locale, true) }}>{people}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={c.bookingIncreasePeople} accessibilityState={{ disabled: people >= (room.capacity ?? 1) }} disabled={people >= (room.capacity ?? 1)} onPress={() => setPeople(value => Math.min(room.capacity ?? 1, value + 1))} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><MaterialCommunityIcons name="plus" size={22} color={ink}/></Pressable>
          </View>
          <Text style={{ color: muted, marginTop: 8, fontFamily: font(locale) }}>{c.bookingCapacityHint} {room.capacity} {c.bookingPeople.toLowerCase()}.</Text>
          <Text style={{ color: ink, fontSize: 17, fontFamily: font(locale, true), marginTop: 18 }}>{c.bookingPurpose}</Text>
          <TextInput accessibilityLabel={c.bookingPurpose} value={purpose} onChangeText={value => { setPurpose(value); setPurposeError(''); }} onFocus={() => setTimeout(() => formScrollRef.current?.scrollToEnd({ animated: true }), 250)} multiline numberOfLines={3} returnKeyType="done" blurOnSubmit onSubmitEditing={() => Keyboard.dismiss()} placeholder={c.bookingPurposePlaceholder} textAlignVertical="top" style={{ minHeight: 112, backgroundColor: surface, borderWidth: 1, borderColor: purposeError ? '#B42318' : darkMode ? '#374151' : '#D6DCE8', borderRadius: 16, padding: 14, marginTop: 8, color: ink, fontFamily: font(locale), fontSize: 16 }}/>
          {purposeError ? <Text style={{ color: '#B42318', marginTop: 6, fontFamily: font(locale) }}>{purposeError}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 16, paddingHorizontal: 8 }}><MaterialCommunityIcons name="information-outline" size={20} color={blue}/><Text style={{ color: muted, flex: 1, lineHeight: 22, fontFamily: font(locale) }}>{c.bookingRequestReviewLong}</Text></View>
        {error ? <Text style={{ color: '#B42318', marginTop: 12, fontFamily: font(locale) }}>{error}</Text> : null}
      </ScrollView>
      </Pressable>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, backgroundColor: surface, borderTopWidth: 1, borderTopColor: darkMode ? '#27272A' : '#E0E4ED' }}><Button label={loading ? c.bookingSending : c.bookingSend} onPress={() => void submit()} disabled={loading}/></View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function BookingSent() {
  const router = useRouter();
  const p = useLocalSearchParams<{ booking?: string; capacity?: string }>();
  const darkMode = useAppStore(s => s.darkMode);
  const { locale, c } = useCopy();
  const ink = darkMode ? '#F9FAFB' : '#1B2438'; const muted = darkMode ? '#9CA3AF' : '#596579'; const bg = darkMode ? '#000000' : '#F4F6FA'; const surface = darkMode ? '#111827' : '#FFFFFF';
  let booking: Booking | undefined;
  try { booking = JSON.parse(p.booking ?? '{}') as Booking; } catch { booking = undefined; }
  useEffect(() => {
    if (booking?.id) Alert.alert(c.bookingSent, c.bookingReviewMessage);
  }, [booking?.id, c.bookingReviewMessage, c.bookingSent]);
  const time = booking ? new Date(booking.start_at).toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date(booking.end_at).toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' }) : '';
  return <SafeAreaView style={{ flex: 1, backgroundColor: bg, padding: 16 }}>
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: 26 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF3D9', marginBottom: 16 }}><View style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E49B00' }}><MaterialCommunityIcons name="clock-outline" size={30} color="white"/></View></View>
        <Text style={{ fontSize: 28, color: ink, fontFamily: font(locale, true), textAlign: 'center' }}>{c.bookingSent}</Text>
        <Text style={{ color: muted, textAlign: 'center', marginTop: 8, fontSize: 16, lineHeight: 22, fontFamily: font(locale) }}>{c.bookingReviewMessage}</Text>
      </View>
      <View style={{ backgroundColor: surface, padding: 18, borderRadius: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: darkMode ? '#374151' : '#E0E4ED', paddingBottom: 14 }}>
          <Text style={{ fontSize: 20, color: ink, fontFamily: font(locale, true), flex: 1 }}>{booking ? roomLabel({ name: booking.room_name }, locale, c.bookingRoom) : c.bookingRoom}</Text>
          <Text style={{ color: '#946200', backgroundColor: '#FFF3D9', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6, fontFamily: font(locale, true) }}>{c.statusPending}</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
          <View style={{ width: '50%', paddingRight: 8, marginBottom: 12 }}><Text style={{ color: muted, fontFamily: font(locale) }}>{c.bookingDate}</Text><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale, true), marginTop: 3 }}>{booking ? dateLabel(new Date(booking.start_at), locale) : ''}</Text></View>
          <View style={{ width: '50%', paddingLeft: 8, marginBottom: 12 }}><Text style={{ color: muted, fontFamily: font(locale) }}>{c.bookingTime}</Text><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale, true), marginTop: 3 }}>{time}</Text></View>
          <View style={{ width: '50%', paddingRight: 8 }}><Text style={{ color: muted, fontFamily: font(locale) }}>{c.bookingPeople}</Text><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale, true), marginTop: 3 }}>{booking?.attendees} {c.bookingOf} {p.capacity}</Text></View>
          <View style={{ width: '50%', paddingLeft: 8 }}><Text style={{ color: muted, fontFamily: font(locale) }}>{c.bookingPurpose}</Text><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale, true), marginTop: 3, flexShrink: 1 }}>{booking?.purpose}</Text></View>
        </View>
      </View>
    </View>
    <View style={{ paddingBottom: 8 }}>
      <Button label={c.bookingMyBookings} onPress={() => router.replace('/my-bookings' as never)}/>
      <Pressable onPress={() => router.replace('/(tabs)')} style={{ minHeight: 52, padding: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: darkMode ? '#1F2937' : '#ECEFF5', marginTop: 8 }}><Text style={{ color: ink, fontFamily: font(locale, true) }}>{c.bookingHome}</Text></Pressable>
    </View>
  </SafeAreaView>;
}

export function MyBookings() {
  const router = useRouter();
  const token = useAppStore(s => s.token) ?? '';
  const darkMode = useAppStore(s => s.darkMode);
  const { locale, c } = useCopy();
  const ink = darkMode ? '#F9FAFB' : '#1B2438'; const muted = darkMode ? '#9CA3AF' : '#596579'; const bg = darkMode ? '#000000' : '#F4F6FA'; const surface = darkMode ? '#111827' : '#FFFFFF';
  const [items, setItems] = useState<Booking[]>([]);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const requestIdRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const load = useCallback(async (reset = false) => {
    if (!reset && (loadingRef.current || !hasMoreRef.current)) return;
    const requestId = ++requestIdRef.current;
    if (reset) {
      skipRef.current = 0;
      hasMoreRef.current = true;
    }
    loadingRef.current = true;
    setLoading(true); setError('');
    try {
      const offset = reset ? 0 : skipRef.current;
      const rows = await getMyBookings(token, tab === 'upcoming' ? { upcoming: true, skip: offset, limit: 20 } : { skip: offset, limit: 20 });
      if (requestId !== requestIdRef.current) return;
      const visible = tab === 'upcoming' ? rows : rows.filter(item => new Date(item.end_at).getTime() < Date.now());
      setItems(previous => reset ? visible : [...previous, ...visible]);
      skipRef.current = offset + rows.length;
      hasMoreRef.current = rows.length === 20;
    } catch (e) {
      if (requestId === requestIdRef.current) setError(e instanceof Error ? e.message : c.bookingNetworkError);
    } finally {
      if (requestId === requestIdRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [token, tab, c]);
  useEffect(() => {
    const timer = setTimeout(() => void load(true), 0);
    return () => clearTimeout(timer);
  }, [load, refreshKey]);
  function askCancel(booking: Booking) {
    Alert.alert(c.bookingCancelTitle, c.bookingCancelConfirm, [
      { text: c.bookingDismiss, style: 'cancel' },
      { text: booking.status === 'pending' ? c.bookingCancelRequest : c.bookingCancel, style: 'destructive', onPress: () => void cancelBooking(token, booking.id).then(() => { skipRef.current = 0; setRefreshKey(key => key + 1); }).catch(e => setError(e.message)) },
    ]);
  }
  const statusStyle = (status: Booking['status']) => status === 'approved'
    ? { backgroundColor: '#E1F5EB', color: '#137A45' }
    : status === 'rejected' || status === 'cancelled'
      ? { backgroundColor: '#FDEBEC', color: '#B42318' }
      : { backgroundColor: '#FFF3D9', color: '#946200' };
  return <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
    <Header title={c.bookingMyBookings} back={() => router.back()}/>
    <View style={{ marginHorizontal: 16, marginTop: 8, marginBottom: 12, padding: 4, borderRadius: 18, backgroundColor: darkMode ? '#1F2937' : '#E9ECF3', flexDirection: 'row' }}>
      {(['upcoming', 'past'] as const).map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: tab === value }} onPress={() => setTab(value)} style={{ flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: tab === value ? surface : 'transparent', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: tab === value ? blue : ink, fontFamily: font(locale, true) }}>{value === 'upcoming' ? c.bookingUpcoming : c.bookingPast}</Text></Pressable>)}
    </View>
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 18 }} onScroll={({ nativeEvent }) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      const canScroll = contentSize.height > layoutMeasurement.height + 1;
      const nearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 80;
      if (canScroll && nearBottom && !loadingRef.current && hasMoreRef.current && items.length > 0) void load();
    }} scrollEventThrottle={350} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => { skipRef.current = 0; setRefreshKey(key => key + 1); }}/>}>
      {items.map(booking => {
        const badge = statusStyle(booking.status);
        const canCancel = (booking.status === 'pending' || booking.status === 'approved') && new Date(booking.start_at) > new Date();
        return <View key={booking.id} style={{ backgroundColor: surface, padding: 16, borderRadius: 22, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 18, color: ink, fontFamily: font(locale, true) }}>{roomLabel({ name: booking.room_name }, locale, c.bookingRoom)}</Text>
            <Text style={{ color: badge.color, backgroundColor: badge.backgroundColor, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6, fontFamily: font(locale, true) }}>{c['status' + booking.status[0].toUpperCase() + booking.status.slice(1) as keyof typeof c]}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}><MaterialCommunityIcons name="calendar-blank-outline" size={19} color={muted}/><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale) }}>{dateLabel(new Date(booking.start_at), locale)}</Text></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }}><MaterialCommunityIcons name="clock-outline" size={19} color={muted}/><Text style={{ color: ink, fontSize: 16, fontFamily: font(locale) }}>{new Date(booking.start_at).toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' })} - {new Date(booking.end_at).toLocaleTimeString(locale === 'kh' ? 'km-KH' : 'en-US', { hour: '2-digit', minute: '2-digit' })} · {booking.attendees} {c.bookingPeople.toLowerCase()}</Text></View>
          <Text style={{ color: muted, marginTop: 12, fontSize: 16, fontFamily: font(locale) }}>{booking.purpose}</Text>
          {booking.admin_note ? <Text style={{ color: muted, backgroundColor: bg, padding: 12, borderRadius: 14, marginTop: 12, fontFamily: font(locale) }}><Text style={{ fontFamily: font(locale, true) }}>{c.bookingAdminNote}: </Text>{booking.admin_note}</Text> : null}
          {canCancel ? <Pressable accessibilityRole="button" onPress={() => askCancel(booking)} style={{ minHeight: 48, marginTop: 12, padding: 12, backgroundColor: '#FDEBEC', borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#B42318', fontFamily: font(locale, true) }}>{booking.status === 'pending' ? c.bookingCancelRequest : c.bookingCancel}</Text></Pressable> : null}
        </View>;
      })}
      {loading ? <Text style={{ color: muted, textAlign: 'center', padding: 12, fontFamily: font(locale) }}>{c.bookingLoading}</Text> : null}
      {error ? <View style={{ padding: 14, backgroundColor: '#FDEBEC', borderRadius: 14 }}><Text style={{ color: '#B42318', fontFamily: font(locale) }}>{error}</Text><Pressable onPress={() => void load(true)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: blue, fontFamily: font(locale, true) }}>{c.bookingRetry}</Text></Pressable></View> : null}
      {!loading && !items.length && !error ? <Text style={{ color: muted, textAlign: 'center', padding: 30, fontFamily: font(locale) }}>{c.bookingEmpty}</Text> : null}
    </ScrollView>
    <View style={{ paddingHorizontal: 16, paddingBottom: 12, paddingTop: 8, backgroundColor: bg }}>
      <Button label={c.bookingBookRoom} onPress={() => router.push('/booking-room-select' as never)}/>
      <Pressable accessibilityRole="button" onPress={() => router.replace('/(tabs)')} style={{ minHeight: 48, marginTop: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: darkMode ? '#374151' : '#D6DCE8', backgroundColor: surface }}>
        <Text maxFontSizeMultiplier={1.15} style={{ color: ink, fontSize: 14, fontFamily: font(locale) }}>{c.bookingHome}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}
