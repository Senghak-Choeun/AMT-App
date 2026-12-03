import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import { ErrorBanner, Field, PrimaryButton, RequestCard, RequestHeader, RequestKeyboardFrame, RequestScreen, RequestScroll, SelectField, requestColors } from '@/components/requests/RequestUI';
import { LEAVE_TYPES, REQUEST_VALIDATION, uploadFile, type LeaveType, type UploadFileInput } from '@/features/requests/requestConfig';
import type { LeaveRequest, LeaveRequestPayload } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { ApiRequestError } from '@/services/apiClient';
import { createLeaveRequest, updateLeaveRequest } from '@/services/leaveService';
import { useAppStore } from '@/store/useAppStore';
import { DatePickerField } from '@/components/DatePickerField';

const leaveKeys = { sick: 'leaveTypeSick', personal: 'leaveTypePersonal', family_emergency: 'leaveTypeFamilyEmergency', other: 'leaveTypeOther' } as const;

function parseRequest(value?: string | string[]): LeaveRequest | null {
  if (!value || Array.isArray(value)) return null;
  try { return JSON.parse(value) as LeaveRequest; } catch { return null; }
}

function validLocalDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]);
}

function dayCount(start: string, end: string) {
  if (!validLocalDate(start) || !validLocalDate(end)) return null;
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000) + 1;
}

export default function LeaveRequestForm() {
  const params = useLocalSearchParams<{ request?: string | string[] }>();
  const existing = useMemo(() => parseRequest(params.request), [params.request]);
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  const [leaveType, setLeaveType] = useState<LeaveType | ''>(existing?.leave_type ?? '');
  const [startDate, setStartDate] = useState(existing?.start_date ?? '');
  const [endDate, setEndDate] = useState(existing?.end_date ?? '');
  const [reason, setReason] = useState(existing?.reason ?? '');
  const [attachments, setAttachments] = useState<string[]>(existing?.attachment_urls ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState('');
  const [retryable, setRetryable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  function update<K extends 'leave_type' | 'start_date' | 'end_date' | 'reason'>(key: K, value: K extends 'leave_type' ? LeaveType | '' : string) {
    if (key === 'leave_type') setLeaveType(value as LeaveType | '');
    if (key === 'start_date') setStartDate(value as string);
    if (key === 'end_date') setEndDate(value as string);
    if (key === 'reason') setReason(value as string);
    setErrors((current) => ({ ...current, [key]: '' }));
    setBanner('');
  }

  function validate() {
    const next: Record<string, string> = {};
    if (!leaveType) next.leave_type = t.fieldRequired;
    if (!startDate) next.start_date = t.fieldRequired;
    else if (!validLocalDate(startDate)) next.start_date = t.invalidDate;
    if (!endDate) next.end_date = t.fieldRequired;
    else if (!validLocalDate(endDate)) next.end_date = t.invalidDate;
    else if (validLocalDate(startDate) && endDate < startDate) next.end_date = t.endDateBeforeStart;
    if (!reason.trim()) next.reason = t.fieldRequired;
    else if (reason.trim().length < REQUEST_VALIDATION.reasonMin) next.reason = t.reasonTooShort;
    else if (reason.length > REQUEST_VALIDATION.reasonMax) next.reason = t.reasonTooLong;
    setErrors(next);
    if (Object.keys(next).length) setBanner(t.validationBanner);
    return Object.keys(next).length === 0;
  }

  async function addPickedAttachment(file: UploadFileInput) {
    setUploading(true);
    try {
      const url = await uploadFile(file);
      setAttachments((current) => [...current, url]);
    } catch (e) {
      setBanner(e instanceof Error ? e.message : t.attachmentFailed);
    } finally { setUploading(false); }
  }

  async function addPhoto() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { setBanner(t.photoPermission); return; }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const file: UploadFileInput = { uri: asset.uri, name: asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg', mimeType: asset.mimeType };
      await addPickedAttachment(file);
    } catch (e) {
      setBanner(e instanceof Error ? e.message : t.attachmentFailed);
    }
  }

  async function addFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await addPickedAttachment({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType });
    } catch (e) {
      setBanner(e instanceof Error ? e.message : t.attachmentFailed);
    }
  }

  function chooseAttachment() {
    Alert.alert(t.addPhotoOrFile, t.attachOptionPrompt, [
      { text: t.cancel, style: 'cancel' },
      { text: t.choosePhoto, onPress: () => { void addPhoto(); } },
      { text: t.chooseFile, onPress: () => { void addFile(); } },
    ]);
  }

  async function submit() {
    if (submitting || !validate() || !token) return;
    const payload: LeaveRequestPayload = { leave_type: leaveType as LeaveType, start_date: startDate, end_date: endDate, reason: reason.trim(), attachment_urls: attachments };
    setSubmitting(true);
    setBanner('');
    setRetryable(false);
    try {
      if (existing) await updateLeaveRequest(token, existing.id, payload);
      else await createLeaveRequest(token, payload);
      router.replace('/(tabs)/services/leave-list');
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) {
        setToken(null);
        router.replace('/(auth)/sign-in');
      } else if (e instanceof ApiRequestError && e.status === 422) {
        setErrors(e.fieldErrors);
        setBanner(t.validationBanner);
      } else {
        setBanner(e instanceof Error ? e.message : t.requestSubmitFailed);
        setRetryable(e instanceof ApiRequestError && !e.status);
      }
    } finally { setSubmitting(false); }
  }

  const days = dayCount(startDate, endDate);
  const leaveOptions = LEAVE_TYPES.map((value) => ({ value, label: t[leaveKeys[value]] }));
  return (
    <RequestScreen>
      <RequestHeader title={t.leaveRequestTitle} backLabel={t.back} onBack={() => router.back()} />
      <RequestKeyboardFrame>
        <RequestScroll>
          {banner ? <ErrorBanner message={banner} retryLabel={retryable ? t.retry : undefined} onRetry={retryable ? () => void submit() : undefined} /> : null}
          <RequestCard>
            <SelectField label={t.leaveType} placeholder={t.selectLeaveType} value={leaveType} options={leaveOptions} onSelect={(value) => update('leave_type', value as LeaveType)} error={errors.leave_type} />
            <View style={{ flexDirection: 'row', columnGap: 9 }}>
              <DatePickerField label={t.startDate} value={startDate} onChange={(value) => update('start_date', value)} placeholder={t.datePlaceholder} error={errors.start_date} />
              <DatePickerField label={t.endDate} value={endDate} onChange={(value) => update('end_date', value)} placeholder={t.datePlaceholder} error={errors.end_date} />
            </View>
            {days !== null && days > 0 ? <Text style={{ alignSelf: 'flex-start', marginTop: -5, marginBottom: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, color: requestColors.blue, backgroundColor: darkMode ? '#172554' : '#EAF0FF', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.totalDays}: {days}</Text> : null}
            <Field label={t.reason} value={reason} onChangeText={(value) => update('reason', value)} multiline maxLength={REQUEST_VALIDATION.reasonMax} error={errors.reason} />
            <Text style={{ alignSelf: 'flex-end', color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16, marginTop: -7, marginBottom: 12 }}>{reason.length}/{REQUEST_VALIDATION.reasonMax}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 16 }}>{t.attachments}</Text>
              <Text style={{ color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16 }}> {t.optional}</Text>
            </View>
            {attachments.map((url) => {
              const name = decodeURIComponent(url.split('/').at(-1) ?? url);
              return (
                <View key={url} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, borderRadius: 9, backgroundColor: darkMode ? '#1F2937' : '#F0F3FA', marginBottom: 7 }}>
                  <MaterialCommunityIcons name="paperclip" size={16} color={requestColors.blue} />
                  <Text numberOfLines={1} style={{ flex: 1, marginLeft: 7, color: darkMode ? '#D1D5DB' : '#37465B', fontFamily: 'JakartaSans', fontSize: 16 }}>{name}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${t.remove} ${name}`} onPress={() => setAttachments((current) => current.filter((item) => item !== url))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><MaterialCommunityIcons name="close" size={17} color={darkMode ? '#9CA3AF' : '#64748B'} /></Pressable>
                </View>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel={t.addPhotoOrFile} disabled={uploading} onPress={chooseAttachment} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9D5EA', borderRadius: 10 }}>
              <MaterialCommunityIcons name={uploading ? 'loading' : 'plus'} size={16} color={requestColors.blue} />
              <Text style={{ marginLeft: 5, color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{uploading ? t.uploading : t.addPhotoOrFile}</Text>
            </Pressable>
          </RequestCard>
          <Text style={{ color: darkMode ? '#9CA3AF' : '#8894A5', fontFamily: 'JakartaSans', fontSize: 16, lineHeight: 14, marginHorizontal: 2 }}>{t.mockUploadNotice}</Text>
          <View style={{ height: 10 }} />
          <PrimaryButton label={existing ? t.saveChanges : t.submitRequest} onPress={() => void submit()} loading={submitting} />
        </RequestScroll>
      </RequestKeyboardFrame>
    </RequestScreen>
  );
}
