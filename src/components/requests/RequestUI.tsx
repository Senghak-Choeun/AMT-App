import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ScrollViewProps,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';

const BLUE = '#003F76';
const INK = '#15335E';

export function RequestScreen({ children }: { children: ReactNode }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#F4F6FA' }}>{children}</SafeAreaView>;
}

export function RequestHeader({ title, onBack, backLabel }: { title: string; onBack: () => void; backLabel: string }) {
  const darkMode = useAppStore((state) => state.darkMode);
  const ink = darkMode ? '#F9FAFB' : INK;
  return (
    <View style={{ height: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: darkMode ? '#000000' : '#F4F6FA' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={8} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}>
        <MaterialCommunityIcons name="arrow-left" size={21} color={ink} />
      </Pressable>
      <Text numberOfLines={1} style={{ color: ink, fontFamily: 'JakartaSans-Bold', fontSize: 16, marginLeft: 4 }}>{title}</Text>
    </View>
  );
}

export function RequestScroll({ children, ...props }: ScrollViewProps) {
  return <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 24 }} {...props}>{children}</ScrollView>;
}

export function RequestKeyboardFrame({ children }: { children: ReactNode }) {
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}>{children}</KeyboardAvoidingView>;
}

export function RequestCard({ children, style }: { children: ReactNode; style?: object }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <View style={[{ backgroundColor: darkMode ? '#111827' : '#FFFFFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: darkMode ? '#374151' : '#E8EDF5', marginBottom: 10 }, style]}>{children}</View>;
}

export function Field({
  label, value, onChangeText, error, multiline, keyboardType, placeholder, rightLabel, onBlur, maxLength,
}: {
  label: string; value: string; onChangeText: (value: string) => void; error?: string; multiline?: boolean;
  keyboardType?: KeyboardTypeOptions; placeholder?: string; rightLabel?: string; onBlur?: TextInputProps['onBlur']; maxLength?: number;
}) {
  const darkMode = useAppStore((state) => state.darkMode);
  const ink = darkMode ? '#F9FAFB' : INK;
  return (
    <View style={{ marginBottom: 11, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
        <Text style={{ color: ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 16 }}>{label}</Text>
        {rightLabel ? <Text style={{ color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16 }}>{rightLabel}</Text> : null}
      </View>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        value={value}
        onChangeText={onChangeText}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor="#9AA4B2"
        keyboardType={keyboardType}
        multiline={multiline}
        maxLength={maxLength}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={{ minHeight: multiline ? 82 : 44, maxHeight: multiline ? 150 : undefined, paddingHorizontal: 11, paddingVertical: multiline ? 10 : 0, borderRadius: 10, borderWidth: 1, borderColor: error ? '#EF554F' : darkMode ? '#374151' : '#E0E6EF', backgroundColor: darkMode ? '#111827' : '#FFFFFF', color: darkMode ? '#F9FAFB' : '#29364A', fontFamily: 'JakartaSans', fontSize: 16 }}
      />
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 4, color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16 }}>{error}</Text> : null}
    </View>
  );
}

export function SelectField({
  label, value, options, onSelect, error, placeholder,
}: {
  label: string; value: string; options: { value: string; label: string }[]; onSelect: (value: string) => void; error?: string; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const darkMode = useAppStore((state) => state.darkMode);
  const ink = darkMode ? '#F9FAFB' : INK;
  const selected = options.find((option) => option.value === value)?.label;
  return (
    <View style={{ marginBottom: 11, flex: 1 }}>
      <Text style={{ color: ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 16, marginBottom: 5 }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={selected ?? placeholder} onPress={() => setOpen(true)} style={{ minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: error ? '#EF554F' : darkMode ? '#374151' : '#E0E6EF', backgroundColor: darkMode ? '#111827' : '#FFFFFF', paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: selected ? ink : '#9AA4B2', fontFamily: 'JakartaSans', fontSize: 16 }}>{selected ?? placeholder}</Text>
        <MaterialCommunityIcons name="chevron-down" size={17} color={darkMode ? '#9CA3AF' : '#6D7787'} />
      </Pressable>
      {error ? <Text accessibilityRole="alert" style={{ marginTop: 4, color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16 }}>{error}</Text> : null}
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, justifyContent: 'center', padding: 28, backgroundColor: '#14223866' }}>
          <Pressable style={{ padding: 12, backgroundColor: darkMode ? '#111827' : 'white', borderRadius: 16, maxHeight: '80%' }}>
            <Text style={{ marginBottom: 8, color: ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{label}</Text>
            <ScrollView>
              {options.map((option) => (
                <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: value === option.value }} onPress={() => { onSelect(option.value); setOpen(false); }} style={{ minHeight: 46, justifyContent: 'center', borderBottomWidth: 1, borderColor: darkMode ? '#374151' : '#EEF1F5', paddingHorizontal: 4 }}>
                  <Text style={{ color: value === option.value ? BLUE : ink, fontFamily: value === option.value ? 'JakartaSans-Bold' : 'JakartaSans', fontSize: 16 }}>{option.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function PrimaryButton({ label, onPress, loading, disabled }: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading, busy: loading }} disabled={disabled || loading} onPress={onPress} style={{ minHeight: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: disabled ? '#A8B9F4' : BLUE, paddingHorizontal: 16 }}>
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{label}</Text>}
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, destructive }: { label: string; onPress: () => void; destructive?: boolean }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: destructive ? '#F4D6D5' : darkMode ? '#374151' : '#E0E6EF', backgroundColor: destructive ? (darkMode ? '#2B1717' : '#FFF6F5') : darkMode ? '#111827' : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: destructive ? '#D93B32' : darkMode ? '#F9FAFB' : INK, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{label}</Text></Pressable>;
}

export function ErrorBanner({ message, retryLabel, onRetry }: { message: string; retryLabel?: string; onRetry?: () => void }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return (
    <View accessibilityRole="alert" style={{ padding: 10, borderRadius: 10, backgroundColor: darkMode ? '#2B1717' : '#FDECEA', marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
      <MaterialCommunityIcons name="alert-circle-outline" size={16} color="#D93B32" />
      <Text style={{ flex: 1, marginLeft: 7, color: darkMode ? '#FCA5A5' : '#9E302A', fontFamily: 'JakartaSans', fontSize: 16 }}>{message}</Text>
      {onRetry && retryLabel ? <Pressable accessibilityRole="button" onPress={onRetry} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: BLUE, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{retryLabel}</Text></Pressable> : null}
    </View>
  );
}

export function StatusBadge({ status, label }: { status: string; label: string }) {
  const colors: Record<string, { text: string; background: string }> = {
    pending: { text: '#996000', background: '#FFF2D7' },
    approved: { text: '#167A4A', background: '#DDF5E8' },
    rejected: { text: '#C33D37', background: '#FDE7E5' },
    cancelled: { text: '#626D7D', background: '#E9EDF2' },
  };
  const color = colors[status] ?? colors.pending;
  return <View style={{ borderRadius: 99, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: color.background }}><Text style={{ color: color.text, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{label}</Text></View>;
}

export function SmallIconButton({ icon, label, onPress }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; onPress: () => void }) {
  const darkMode = useAppStore((state) => state.darkMode);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: darkMode ? '#1F2937' : '#EFF3FB' }}><MaterialCommunityIcons name={icon} size={18} color={darkMode ? '#F9FAFB' : INK} /></Pressable>;
}

export const requestColors = {
  blue: BLUE,
  get ink() { return useAppStore.getState().darkMode ? '#F9FAFB' : INK; },
  get muted() { return useAppStore.getState().darkMode ? '#9CA3AF' : '#68778C'; },
  get card() { return useAppStore.getState().darkMode ? '#111827' : '#FFFFFF'; },
};
