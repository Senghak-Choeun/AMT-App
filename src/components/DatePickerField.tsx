import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

type DateParts = { year: number; month: number; day: number };
const pad = (value: number) => String(value).padStart(2, '0');
const dayCount = (year: number, month: number) => new Date(year, month, 0).getDate();

function parseDate(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : null;
}

export function DatePickerField({ label, value, onChange, error, placeholder }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder: string;
}) {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 121 }, (_, index) => currentYear + 10 - index), [currentYear]);
  const [open, setOpen] = useState(false);
  const [parts, setParts] = useState<DateParts>(() => parseDate(value) ?? { year: currentYear, month: new Date().getMonth() + 1, day: new Date().getDate() });
  const maxDay = dayCount(parts.year, parts.month);
  const months = Array.from({ length: 12 }, (_, index) => new Date(2024, index, 1).toLocaleDateString(locale === 'kh' ? 'km-KH' : 'en-US', { month: 'short' }));

  const chooseDate = () => {
    onChange(`${parts.year}-${pad(parts.month)}-${pad(parts.day)}`);
    setOpen(false);
  };

  return (
    <View style={{ flex: 1, marginBottom: 11 }}>
      <Text style={{ color: darkMode ? '#F9FAFB' : '#15335E', fontFamily: 'Inter-SemiBold', fontSize: 14, marginBottom: 5 }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={value || placeholder} onPress={() => { setParts(parseDate(value) ?? { year: currentYear, month: new Date().getMonth() + 1, day: new Date().getDate() }); setOpen(true); }} style={{ minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: error ? '#EF554F' : darkMode ? '#374151' : '#E0E6EF', backgroundColor: darkMode ? '#111827' : '#FFFFFF', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: value ? (darkMode ? '#F9FAFB' : '#29364A') : '#9AA4B2', fontFamily: 'Inter', fontSize: 15 }}>{value || placeholder}</Text>
        <MaterialCommunityIcons name="calendar-month-outline" size={19} color={darkMode ? '#9CA3AF' : '#667085'} />
      </Pressable>
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 4, color: '#D93B32', fontFamily: 'Inter', fontSize: 12 }}>{error}</Text> : null}
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#14223866' }}>
          <Pressable onPress={() => undefined} style={{ padding: 16, backgroundColor: darkMode ? '#111827' : '#FFFFFF', borderRadius: 18 }}>
            <Text style={{ color: darkMode ? '#F9FAFB' : '#15335E', fontFamily: 'Inter-Bold', fontSize: 17, marginBottom: 14 }}>{label}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <PickerColumn label={locale === 'kh' ? 'ឆ្នាំ' : 'Year'} values={years} selected={parts.year} width={92} onSelect={(year) => setParts((prev) => ({ ...prev, year, day: Math.min(prev.day, dayCount(year, prev.month)) }))} />
              <PickerColumn label={locale === 'kh' ? 'ខែ' : 'Month'} values={months.map((_, index) => index + 1)} labels={months} selected={parts.month} width={86} onSelect={(month) => setParts((prev) => ({ ...prev, month, day: Math.min(prev.day, dayCount(prev.year, month)) }))} />
              <PickerColumn label={locale === 'kh' ? 'ថ្ងៃ' : 'Day'} values={Array.from({ length: maxDay }, (_, index) => index + 1)} selected={parts.day} width={58} onSelect={(day) => setParts((prev) => ({ ...prev, day }))} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <Pressable onPress={() => setOpen(false)} style={{ minHeight: 42, justifyContent: 'center', paddingHorizontal: 14 }}><Text style={{ color: darkMode ? '#D1D5DB' : '#475467', fontFamily: 'Inter-Medium', fontSize: 14 }}>{t.datePickerCancel}</Text></Pressable>
              <Pressable onPress={chooseDate} style={{ minHeight: 42, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 10, backgroundColor: '#0866FF' }}><Text style={{ color: '#FFFFFF', fontFamily: 'Inter-Medium', fontSize: 14 }}>{t.datePickerDone}</Text></Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function PickerColumn({ label, values, labels, selected, width, onSelect }: {
  label: string;
  values: number[];
  labels?: string[];
  selected: number;
  width: number;
  onSelect: (value: number) => void;
}) {
  const darkMode = useAppStore((state) => state.darkMode);

  return (
    <View style={{ width, flex: 1 }}>
      <Text style={{ textAlign: 'center', color: darkMode ? '#9CA3AF' : '#667085', fontFamily: 'Inter-Medium', fontSize: 12, marginBottom: 5 }}>{label}</Text>
      <FlatList
        data={values}
        keyExtractor={(item) => String(item)}
        initialScrollIndex={Math.max(0, values.indexOf(selected))}
        getItemLayout={(_, index) => ({ length: 40, offset: 40 * index, index })}
        style={{ height: 200, borderRadius: 10, backgroundColor: darkMode ? '#030712' : '#F4F6FA' }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const active = item === selected;
          return <Pressable onPress={() => onSelect(item)} style={{ height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? (darkMode ? '#1E3A5F' : '#E5EEFF') : 'transparent' }}><Text style={{ color: active ? '#0866FF' : darkMode ? '#F9FAFB' : '#344054', fontFamily: active ? 'Inter-SemiBold' : 'Inter', fontSize: 14 }}>{labels?.[item - 1] ?? item}</Text></Pressable>;
        }}
      />
    </View>
  );
}
