import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';

import { SettingsRow } from '@/components/settings/SettingsRow';
import { getTranslations, type TranslationKey } from '@/i18n';
import { changePassword, downloadMyDocument, getMyDocuments, getMyProfile, updateMyProfile } from '@/services/api';
import type { MemberDocument, MemberProfile } from '@/services/service.dto';
import { useAppStore } from '@/store/useAppStore';

const sectionCopy: Record<string, { title: TranslationKey; description: TranslationKey }> = {
  personal: { title: 'settingsPersonalInformation', description: 'settingsProfileDetails' },
  academic: { title: 'settingsAcademicInformation', description: 'settingsAcademicDetails' },
  documents: { title: 'settingsOtherDocuments', description: 'settingsDocumentDetails' },
  'edit-profile': { title: 'settingsEditProfile', description: 'settingsProfileDetails' },
  'change-password': { title: 'settingsChangePassword', description: 'settingsChangePasswordDetails' },
  terms: { title: 'settingsTerms', description: 'settingsTermsDetails' },
};

export default function SettingsDetailScreen() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const locale = useAppStore((state) => state.locale);
  const token = useAppStore((state) => state.token);
  const setProfile = useAppStore((state) => state.setProfile);
  const t = getTranslations(locale);
  const activeSection = typeof section === 'string' ? section : '';
  const content = sectionCopy[activeSection] ?? sectionCopy.personal;
  const [profileResult, setProfileResult] = useState<{ token: string; profile: MemberProfile | null } | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [nameError, setNameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [dobError, setDobError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [documents, setDocuments] = useState<MemberDocument[]>([]);
  const [documentsResultToken, setDocumentsResultToken] = useState<string | null>(null);
  const [documentError, setDocumentError] = useState('');
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);
  const [downloadedDocumentIds, setDownloadedDocumentIds] = useState<Set<string>>(() => new Set());
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    if (['personal', 'edit-profile'].includes(activeSection)) {
      void getMyProfile(token)
        .then((result) => {
          if (!active) return;
          setProfileResult({ token, profile: result });
          setProfile(result);
          setFullName(result.full_name ?? '');
          setPhone(result.phone ?? '');
          setAddress(result.address ?? '');
          setDateOfBirth(normalizeDobForInput(result.date_of_birth));
          setProfileImage(result.profile_image);
        })
        .catch(() => { if (active) setProfileResult({ token, profile: null }); });
    }
    if (activeSection === 'documents') {
      void getMyDocuments(token)
        .then((result) => {
          if (!active) return;
          setDocuments(result);
          setDocumentsResultToken(token);
          setDocumentError('');
        })
        .catch((error) => {
          if (!active) return;
          setDocumentsResultToken(token);
          setDocumentError(error instanceof Error ? error.message : t.settingsDocumentsLoadError);
        })
    }
    return () => { active = false; };
  }, [activeSection, setProfile, t.settingsDocumentsLoadError, token]);

  function validateName(value: string) {
    if (!value) return t.settingsRequiredName;
    if (!/^[\p{L}\p{M} ]+$/u.test(value)) return t.settingsNameLettersOnly;
    return '';
  }

  function validatePhone(value: string) {
    if (!value) return '';
    if (!/^0[0-9]*$/.test(value)) return t.settingsPhoneStartZero;
    if (value.length > 10) return t.settingsPhoneMaxLength;
    return '';
  }

  function validateAddress(value: string) {
    if (!value.trim()) return t.settingsAddressRequired;
    if (value.trim().length < 2) return t.settingsAddressRequired;
    if (value.length > 300) return t.settingsAddressMaxLength;
    return '';
  }

  function validateDob(value: string) {
    if (!value) return '';
    if (!/^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-[0-9]{4}$/.test(value)) {
      return t.settingsDobFormat;
    }
    const [day, month, year] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return t.settingsDobFormat;
    }
    const today = new Date();
    if (date > today) return t.settingsDobFuture;
    return '';
  }

  function updateName(value: string) {
    setFullName(value);
    setNameError(validateName(value));
  }

  function updatePhone(value: string) {
    if (/[^0-9]/.test(value)) {
      setPhone(value.replace(/[^0-9]/g, '').slice(0, 10));
      setPhoneError(t.settingsPhoneDigitsOnly);
      return;
    }
    const digits = value.replace(/[^0-9]/g, '').slice(0, 10);
    setPhone(digits);
    setPhoneError(validatePhone(digits));
  }

  function updateAddress(value: string) {
    setAddress(value);
    setAddressError(validateAddress(value));
  }

  function updateDob(value: string) {
    const digits = value.replace(/[^0-9]/g, '').slice(0, 8);
    const formatted = digits.length > 4
      ? `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
      : digits.length > 2
        ? `${digits.slice(0, 2)}-${digits.slice(2)}`
        : digits;
    setDateOfBirth(formatted);
    setDobError(validateDob(formatted));
  }

  async function pickProfileImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage(t.settingsProfileImagePermission);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        setProfileImage(`data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`);
      } else {
        setProfileImage(asset.uri);
      }
    }
  }

  async function saveProfile() {
    if (!token) return;
    const nextNameError = validateName(fullName);
    const nextPhoneError = validatePhone(phone);
    const nextAddressError = validateAddress(address);
    const nextDobError = validateDob(dateOfBirth);
    setNameError(nextNameError);
    setPhoneError(nextPhoneError);
    setAddressError(nextAddressError);
    setDobError(nextDobError);
    if (nextNameError || nextPhoneError || nextAddressError || nextDobError) return;
    setErrorMessage('');
    setSaving(true);
    try {
      const updatedProfile = await updateMyProfile(token, {
        full_name: fullName.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        date_of_birth: dateOfBirth.trim() || null,
        profile_image: profileImage,
      });
      setProfile(updatedProfile);
      router.back();
    } catch {
      setErrorMessage(t.settingsSaveError);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (!token) return;
    if (!currentPassword || newPassword.length < 8) {
      setPasswordError(t.authPasswordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t.authPasswordMismatch);
      return;
    }
    setPasswordError('');
    setPasswordSaving(true);
    try {
      await changePassword(token, { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      router.back();
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : t.settingsChangePasswordError);
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleDownload(document: MemberDocument) {
    if (!token) return;
    setDownloadingDocumentId(document.id);
    setDocumentError('');
    try {
      const filename = `${document.id}-${document.original_filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const file = new File(Paths.cache, filename);
      await file.write(await downloadMyDocument(token, document.id));
      setDownloadedDocumentIds((current) => new Set(current).add(document.id));
      try {
        await file.preview({ title: document.title, mimeType: document.content_type });
      } catch {
        if (!(await Sharing.isAvailableAsync())) {
          throw new Error(t.settingsDocumentPreviewError);
        }
        await Sharing.shareAsync(file.uri, {
          dialogTitle: document.title,
          mimeType: document.content_type,
        });
      }
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : t.settingsDocumentDownloadError);
    } finally {
      setDownloadingDocumentId(null);
    }
  }

  const hasLoadedProfile = Boolean(token && profileResult?.token === token);
  const profile = hasLoadedProfile ? profileResult?.profile ?? null : null;
  const loading = Boolean(token && ['personal', 'edit-profile'].includes(activeSection) && !hasLoadedProfile);
  const documentsLoading = Boolean(token && activeSection === 'documents' && documentsResultToken !== token);
  const pageBackground = '#F8FAFC';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pageBackground }}>
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-3">
        <Pressable accessibilityRole="button" accessibilityLabel={t.close} onPress={() => router.back()} className="h-9 w-9 items-center justify-center rounded-full bg-white">
          <MaterialCommunityIcons name="arrow-left" size={20} color="#344054" />
        </Pressable>
        <Text className="font-khmer text-[18px] text-slate-900">{t[content.title]}</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
        <Text className="mb-4 mt-2 font-khmer text-[13px] leading-5 text-slate-500">{t[content.description]}</Text>
        {loading ? <ActivityIndicator className="mt-8" color="#1769AA" /> : null}
        {activeSection === 'personal' && profile ? (
          <View className="rounded-2xl bg-white px-3">
            <SettingsRow label={t.settingsName} icon="account-outline" trailing={<Text className="font-khmer text-[12px] text-slate-500">{profile.full_name || '—'}</Text>} />
            <View className="mx-3 border-t border-slate-100" />
            <SettingsRow label={t.settingsEmail} icon="email-outline" trailing={<Text className="font-jakarta text-[11px] text-slate-500">{profile.email}</Text>} />
            <View className="mx-3 border-t border-slate-100" />
            <SettingsRow label={t.phone} icon="phone-outline" trailing={<Text className="font-jakarta text-[11px] text-slate-500">{profile.phone || '—'}</Text>} />
            <View className="mx-3 border-t border-slate-100" />
            <SettingsRow label={t.settingsAddress} icon="map-marker-outline" trailing={<Text className="font-khmer text-[11px] text-slate-500">{profile.address || '—'}</Text>} />
            <View className="mx-3 border-t border-slate-100" />
            <SettingsRow label={t.settingsDateOfBirth} icon="calendar-blank-outline" trailing={<Text className="font-jakarta text-[11px] text-slate-500">{profile.date_of_birth || '—'}</Text>} />
          </View>
        ) : null}
        {activeSection === 'edit-profile' && !loading ? (
          <View className="gap-4 rounded-2xl bg-white p-4">
            <>
              <View className="items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.settingsProfileImage}
                  onPress={() => void pickProfileImage()}
                  className="h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-full border-2 border-[#C5D0DC] bg-[#EAF3FC]"
                >
                  {profileImage ? (
                    <Image source={{ uri: profileImage }} className="h-full w-full" resizeMode="cover" />
                  ) : (
                    <MaterialCommunityIcons name="account-outline" size={42} color="#1769AA" />
                  )}
                </Pressable>
                <Pressable onPress={() => void pickProfileImage()} className="mt-2">
                  <Text className="font-khmer text-[12px] text-[#1769AA]">{t.settingsUploadProfile}</Text>
                </Pressable>
              </View>
              <ProfileInput label={t.settingsName} value={fullName} onChangeText={updateName} error={nameError} />
              <ProfileInput label={t.phone} value={phone} onChangeText={updatePhone} keyboardType="phone-pad" error={phoneError} />
              <ProfileInput label={t.settingsAddress} value={address} onChangeText={updateAddress} error={addressError} />
              <ProfileInput label={t.settingsDateOfBirth} value={dateOfBirth} onChangeText={updateDob} keyboardType="number-pad" placeholder="DD-MM-YYYY" error={dobError} />
              {errorMessage ? <Text className="font-khmer text-[12px] text-red-600">{errorMessage}</Text> : null}
              <Pressable
                disabled={saving || Boolean(nameError || phoneError || addressError || dobError)}
                onPress={() => void saveProfile()}
                className={`h-11 items-center justify-center rounded-xl ${saving || nameError || phoneError || addressError || dobError ? 'bg-slate-300' : 'bg-[#1186C9]'}`}
              >
                <Text className="font-khmer text-[13px] text-white">{saving ? t.loading : t.settingsSave}</Text>
              </Pressable>
            </>
          </View>
        ) : null}
        {activeSection === 'academic' ? <EmptyState text={t.settingsEmptyAcademic} /> : null}
        {activeSection === 'documents' ? (
          documentsLoading ? <ActivityIndicator className="mt-8" color="#1769AA" /> : (
            <View className="gap-3">
              {documentError ? <Text className="rounded-2xl bg-white p-4 font-khmer text-[12px] text-red-600">{documentError}</Text> : null}
              {documents.length ? documents.map((document) => (
                <View key={document.id} className="rounded-2xl bg-white p-4">
                  <View className="flex-row items-start gap-3">
                    <MaterialCommunityIcons name="file-document-outline" size={23} color="#1769AA" />
                    <View className="flex-1">
                      <Text className="font-khmer text-[13px] text-slate-800">{document.title}</Text>
                      <Text className="mt-1 font-jakarta text-[11px] text-slate-500">{document.original_filename}</Text>
                      {downloadedDocumentIds.has(document.id) ? (
                        <View className="mt-1 flex-row items-center gap-1">
                          <MaterialCommunityIcons name="check-circle" size={13} color="#12A150" />
                          <Text className="font-khmer text-[10px] text-green-700">{t.settingsDocumentDownloaded}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={downloadedDocumentIds.has(document.id) ? t.settingsDocumentDownloaded : t.settingsDownloadDocument}
                      disabled={downloadingDocumentId === document.id}
                      onPress={() => void handleDownload(document)}
                      className="h-9 w-9 items-center justify-center rounded-full bg-[#EAF3FC]"
                    >
                      {downloadingDocumentId === document.id
                        ? <ActivityIndicator size="small" color="#1769AA" />
                        : downloadedDocumentIds.has(document.id)
                          ? <MaterialCommunityIcons name="check-circle" size={20} color="#12A150" />
                          : <MaterialCommunityIcons name="download-outline" size={19} color="#1769AA" />}
                    </Pressable>
                  </View>
                </View>
              )) : <EmptyState text={t.settingsEmptyDocuments} />}
            </View>
          )
        ) : null}
        {activeSection === 'change-password' ? (
          <View className="gap-4 rounded-2xl bg-white p-4">
            <PasswordInput label={t.settingsCurrentPassword} value={currentPassword} onChangeText={setCurrentPassword} />
            <PasswordInput
              label={t.settingsNewPassword}
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                setPasswordError(value && value.length < 8 ? t.authPasswordTooShort : '');
              }}
            />
            <PasswordInput
              label={t.settingsConfirmPassword}
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                setPasswordError(value && value !== newPassword ? t.authPasswordMismatch : '');
              }}
            />
            {passwordError ? <Text className="font-khmer text-[12px] text-red-600">{passwordError}</Text> : null}
            <Pressable
              disabled={passwordSaving}
              onPress={() => void handleChangePassword()}
              className="h-11 items-center justify-center rounded-xl bg-[#1186C9]"
            >
              <Text className="font-khmer text-[13px] text-white">
                {passwordSaving ? t.loading : t.settingsChangePassword}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {activeSection === 'terms' ? (
          <View className="rounded-2xl bg-white p-4">
            <Text className="font-khmer text-[13px] leading-6 text-slate-600">{t.settingsTermsBody}</Text>
          </View>
        ) : null}
        {!token && ['personal', 'edit-profile'].includes(activeSection) ? <EmptyState text={t.settingsNoProfile} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileInput({
  label,
  value,
  onChangeText,
  keyboardType,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
  placeholder?: string;
  error?: string;
}) {
  return (
    <View>
      <Text className="mb-1 font-khmer text-[12px] text-slate-600">{label}</Text>
      <TextInput className="h-11 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-khmer text-[13px] text-slate-800" value={value} onChangeText={onChangeText} keyboardType={keyboardType} placeholder={placeholder} />
      {error ? <Text className="mt-1 font-khmer text-[11px] text-red-600">{error}</Text> : null}
    </View>
  );
}

function PasswordInput({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View>
      <Text className="mb-1 font-khmer text-[12px] text-slate-600">{label}</Text>
      <TextInput
        secureTextEntry
        autoCapitalize="none"
        className="h-11 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 font-khmer text-[13px] text-slate-800"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

function normalizeDobForInput(value: string | null) {
  if (!value) return '';
  const isoMatch = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(value);
  return isoMatch ? `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}` : value;
}

function EmptyState({ text }: { text: string }) {
  return <View className="rounded-2xl bg-white p-4"><Text className="font-khmer text-[13px] leading-5 text-slate-600">{text}</Text></View>;
}
