import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { ErrorBanner, Field, PrimaryButton, RequestCard, RequestHeader, RequestKeyboardFrame, RequestScreen, RequestScroll, SelectField, SecondaryButton, requestColors } from '@/components/requests/RequestUI';
import { GENDERS, getAcademicYears, INCOME_CURRENCY_SYMBOL, REQUEST_VALIDATION, SCHOLARSHIP_TYPES, uploadFile, type Gender, type ScholarshipType, type UploadFileInput } from '@/features/requests/requestConfig';
import type { ScholarshipRegistrationPayload } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { ApiRequestError } from '@/services/apiClient';
import { createScholarshipRegistration } from '@/services/scholarshipService';
import { useAppStore } from '@/store/useAppStore';

type Draft = {
  scholarship_type: ScholarshipType | ''; academic_year: string; full_name: string; date_of_birth: string;
  gender: Gender | ''; phone: string; address: string; school_name: string; grade_level: string;
  guardian_name: string; guardian_phone: string; guardian_relationship: string; monthly_family_income: string;
  number_of_dependents: string; academic_average: string; achievements: string[]; statement: string; document_urls: string[];
};

const initialDraft: Draft = {
  scholarship_type: 'need_based', academic_year: getAcademicYears()[0], full_name: '', date_of_birth: '', gender: '', phone: '', address: '',
  school_name: '', grade_level: '', guardian_name: '', guardian_phone: '', guardian_relationship: '', monthly_family_income: '',
  number_of_dependents: '0', academic_average: '', achievements: [], statement: '', document_urls: [],
};
const scholarshipKeys = { need_based: 'scholarshipNeedBased', merit: 'scholarshipMerit' } as const;
const genderKeys = { male: 'genderMale', female: 'genderFemale', other: 'genderOther' } as const;

function validLocalDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]);
}

export default function ScholarshipRegistrationForm() {
  const token = useAppStore((state) => state.token);
  const setToken = useAppStore((state) => state.setToken);
  const locale = useAppStore((state) => state.locale);
  const t = getTranslations(locale);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState('');
  const [retryable, setRetryable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [achievementInput, setAchievementInput] = useState('');

  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
    setBanner('');
  }

  function validateStep(currentStep: number) {
    const next: Record<string, string> = {};
    const required = (key: keyof Draft, value: string) => { if (!value.trim()) next[key] = t.fieldRequired; };
    if (currentStep === 1) {
      required('scholarship_type', draft.scholarship_type);
      required('academic_year', draft.academic_year);
      required('full_name', draft.full_name);
      required('date_of_birth', draft.date_of_birth);
      if (draft.date_of_birth && !validLocalDate(draft.date_of_birth)) next.date_of_birth = t.invalidDate;
      required('gender', draft.gender);
      required('phone', draft.phone);
      if (draft.phone && !REQUEST_VALIDATION.phonePattern.test(draft.phone)) next.phone = t.invalidPhone;
      required('address', draft.address);
    }
    if (currentStep === 2) {
      required('school_name', draft.school_name);
      required('grade_level', draft.grade_level);
      required('guardian_name', draft.guardian_name);
      required('guardian_phone', draft.guardian_phone);
      if (draft.guardian_phone && !REQUEST_VALIDATION.phonePattern.test(draft.guardian_phone)) next.guardian_phone = t.invalidPhone;
      required('guardian_relationship', draft.guardian_relationship);
      if (draft.scholarship_type === 'need_based') {
        required('monthly_family_income', draft.monthly_family_income);
        if (draft.monthly_family_income && (!Number.isFinite(Number(draft.monthly_family_income)) || Number(draft.monthly_family_income) < 0)) next.monthly_family_income = t.invalidNonNegativeNumber;
      }
      if (!draft.number_of_dependents.trim() || !Number.isInteger(Number(draft.number_of_dependents)) || Number(draft.number_of_dependents) < 0) next.number_of_dependents = t.invalidNonNegativeInteger;
    }
    if (currentStep === 3) {
      required('statement', draft.statement);
      if (draft.statement.trim() && draft.statement.trim().length < REQUEST_VALIDATION.statementMin) next.statement = t.statementTooShort;
      if (draft.statement.length > REQUEST_VALIDATION.statementMax) next.statement = t.statementTooLong;
      if (draft.scholarship_type === 'merit') {
        required('academic_average', draft.academic_average);
        if (draft.academic_average && (!Number.isFinite(Number(draft.academic_average)) || Number(draft.academic_average) < 0 || Number(draft.academic_average) > 100)) next.academic_average = t.invalidAcademicAverage;
      } else if (draft.academic_average && (!Number.isFinite(Number(draft.academic_average)) || Number(draft.academic_average) < 0 || Number(draft.academic_average) > 100)) next.academic_average = t.invalidAcademicAverage;
    }
    setErrors(next);
    if (Object.keys(next).length) setBanner(t.validationBanner);
    return Object.keys(next).length === 0;
  }

  async function addPickedAttachment(file: UploadFileInput) {
    setUploading(true);
    try {
      const url = await uploadFile(file);
      setField('document_urls', [...draft.document_urls, url]);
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
      const file: UploadFileInput = { uri: asset.uri, name: asset.fileName ?? asset.uri.split('/').pop() ?? 'document.jpg', mimeType: asset.mimeType };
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

  function addAchievement() {
    const value = achievementInput.trim();
    if (value && !draft.achievements.includes(value)) setField('achievements', [...draft.achievements, value]);
    setAchievementInput('');
  }

  async function submit() {
    if (submitting || !validateStep(3) || !token) return;
    const payload: ScholarshipRegistrationPayload = {
      scholarship_type: draft.scholarship_type as ScholarshipType,
      academic_year: draft.academic_year,
      full_name: draft.full_name.trim(),
      date_of_birth: draft.date_of_birth,
      gender: draft.gender as Gender,
      phone: draft.phone.trim(),
      address: draft.address.trim(),
      school_name: draft.school_name.trim(),
      grade_level: draft.grade_level.trim(),
      guardian_name: draft.guardian_name.trim(),
      guardian_phone: draft.guardian_phone.trim(),
      guardian_relationship: draft.guardian_relationship.trim(),
      monthly_family_income: draft.monthly_family_income ? Number(draft.monthly_family_income) : null,
      number_of_dependents: Number(draft.number_of_dependents || 0),
      academic_average: draft.academic_average ? Number(draft.academic_average) : null,
      achievements: draft.achievements,
      statement: draft.statement.trim(),
      document_urls: draft.document_urls,
    };
    setSubmitting(true);
    setBanner('');
    setRetryable(false);
    try {
      await createScholarshipRegistration(token, payload);
      router.replace('/(tabs)/services/scholarship-list');
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) { setToken(null); router.replace('/(auth)/sign-in'); }
      else if (e instanceof ApiRequestError && e.status === 422) { setErrors(e.fieldErrors); setBanner(t.validationBanner); }
      else { setBanner(e instanceof Error ? e.message : t.requestSubmitFailed); setRetryable(e instanceof ApiRequestError && !e.status); }
    } finally { setSubmitting(false); }
  }

  function next() {
    if (!validateStep(step)) return;
    if (step < 3) setStep((current) => current + 1);
    else void submit();
  }

  const genderOptions = GENDERS.map((value) => ({ value, label: t[genderKeys[value]] }));
  const scholarshipOptions = SCHOLARSHIP_TYPES.map((value) => ({ value, label: t[scholarshipKeys[value]] }));
  const yearOptions = getAcademicYears().map((value) => ({ value, label: value }));
  const stepLabels = [t.aboutYou, t.schoolAndFamily, t.statementAndDocuments];
  return (
    <RequestScreen>
      <RequestHeader title={t.scholarshipRegistration} backLabel={t.back} onBack={() => step > 1 ? setStep((current) => current - 1) : router.back()} />
      <RequestKeyboardFrame>
        <RequestScroll>
          <View style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 9 }}>{t.stepOf.replace('{step}', String(step))}</Text>
              <Text style={{ color: '#65748A', fontFamily: 'JakartaSans', fontSize: 9 }}>{stepLabels[step - 1]}</Text>
            </View>
            <View style={{ height: 3, flexDirection: 'row', columnGap: 3 }}>
              {[1, 2, 3].map((index) => <View key={index} style={{ flex: 1, borderRadius: 4, backgroundColor: step >= index ? requestColors.blue : '#DCE3ED' }} />)}
            </View>
          </View>
          {banner ? <ErrorBanner message={banner} retryLabel={retryable ? t.retry : undefined} onRetry={retryable ? () => void submit() : undefined} /> : null}

          {step === 1 ? <RequestCard>
            <View style={{ flexDirection: 'row', columnGap: 9 }}>
              <SelectField label={t.scholarshipType} placeholder={t.selectScholarshipType} value={draft.scholarship_type} options={scholarshipOptions} onSelect={(value) => setField('scholarship_type', value as ScholarshipType)} error={errors.scholarship_type} />
              <SelectField label={t.academicYear} placeholder={t.selectAcademicYear} value={draft.academic_year} options={yearOptions} onSelect={(value) => setField('academic_year', value)} error={errors.academic_year} />
            </View>
            <Field label={t.fullName} value={draft.full_name} onChangeText={(value) => setField('full_name', value)} error={errors.full_name} />
            <View style={{ flexDirection: 'row', columnGap: 9 }}>
              <Field label={t.dateOfBirth} value={draft.date_of_birth} onChangeText={(value) => setField('date_of_birth', value)} placeholder={t.datePlaceholder} error={errors.date_of_birth} />
              <SelectField label={t.gender} placeholder={t.selectGender} value={draft.gender} options={genderOptions} onSelect={(value) => setField('gender', value as Gender)} error={errors.gender} />
            </View>
            <Field label={t.phoneNumber} value={draft.phone} onChangeText={(value) => setField('phone', value)} keyboardType="phone-pad" error={errors.phone} />
            <Field label={t.homeAddress} value={draft.address} onChangeText={(value) => setField('address', value)} error={errors.address} />
          </RequestCard> : null}

          {step === 2 ? <RequestCard>
            <SectionTitle title={t.school} />
            <Field label={t.schoolName} value={draft.school_name} onChangeText={(value) => setField('school_name', value)} error={errors.school_name} />
            <Field label={t.gradeLevel} value={draft.grade_level} onChangeText={(value) => setField('grade_level', value)} error={errors.grade_level} />
            <SectionTitle title={t.guardian} />
            <Field label={t.guardianName} value={draft.guardian_name} onChangeText={(value) => setField('guardian_name', value)} error={errors.guardian_name} />
            <View style={{ flexDirection: 'row', columnGap: 9 }}>
              <Field label={t.guardianPhone} value={draft.guardian_phone} onChangeText={(value) => setField('guardian_phone', value)} keyboardType="phone-pad" error={errors.guardian_phone} />
              <Field label={t.relationship} value={draft.guardian_relationship} onChangeText={(value) => setField('guardian_relationship', value)} error={errors.guardian_relationship} />
            </View>
            <SectionTitle title={t.family} />
            <View style={{ flexDirection: 'row', columnGap: 9 }}>
              <Field label={`${t.monthlyIncome} (${INCOME_CURRENCY_SYMBOL})`} value={draft.monthly_family_income} onChangeText={(value) => setField('monthly_family_income', value)} keyboardType="decimal-pad" error={errors.monthly_family_income} />
              <Field label={t.dependents} value={draft.number_of_dependents} onChangeText={(value) => setField('number_of_dependents', value)} keyboardType="number-pad" error={errors.number_of_dependents} />
            </View>
          </RequestCard> : null}

          {step === 3 ? <RequestCard>
            {draft.scholarship_type === 'merit' ? <Field label={t.academicAverage} value={draft.academic_average} onChangeText={(value) => setField('academic_average', value)} keyboardType="decimal-pad" rightLabel={t.range0to100} error={errors.academic_average} /> : <Field label={`${t.academicAverage} (${t.optional})`} value={draft.academic_average} onChangeText={(value) => setField('academic_average', value)} keyboardType="decimal-pad" rightLabel={t.range0to100} error={errors.academic_average} />}
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 11, marginBottom: 5 }}>{t.achievements} <Text style={{ color: '#8C96A6', fontFamily: 'JakartaSans' }}>({t.optional})</Text></Text>
            {draft.achievements.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 7, gap: 6 }}>{draft.achievements.map((achievement) => <Pressable key={achievement} accessibilityRole="button" accessibilityLabel={`${t.remove} ${achievement}`} onPress={() => setField('achievements', draft.achievements.filter((item) => item !== achievement))} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 9, backgroundColor: '#EAF0FF' }}><Text style={{ color: requestColors.blue, fontFamily: 'JakartaSans-SemiBold', fontSize: 9 }}>{achievement}</Text><MaterialCommunityIcons name="close" size={13} color={requestColors.blue} style={{ marginLeft: 5 }} /></Pressable>)}</View> : null}
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', columnGap: 7 }}>
              <TextInput accessibilityLabel={t.addAchievement} value={achievementInput} onChangeText={setAchievementInput} onSubmitEditing={addAchievement} returnKeyType="done" placeholder={t.addAchievement} placeholderTextColor="#9AA4B2" style={{ flex: 1, minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: '#E0E6EF', backgroundColor: '#FFFFFF', paddingHorizontal: 10, color: '#29364A', fontFamily: 'JakartaSans', fontSize: 10 }} />
              <SecondaryButton label={t.add} onPress={addAchievement} />
            </View>
            <View style={{ marginTop: 12 }}>
              <Field label={t.personalStatement} value={draft.statement} onChangeText={(value) => setField('statement', value)} multiline maxLength={REQUEST_VALIDATION.statementMax} error={errors.statement} />
              <Text style={{ alignSelf: 'flex-end', color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 9, marginTop: -6, marginBottom: 9 }}>{draft.statement.length} {t.characters} ({t.minimum} {REQUEST_VALIDATION.statementMin})</Text>
            </View>
            <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 11, marginBottom: 7 }}>{t.supportingDocuments} <Text style={{ color: '#8C96A6', fontFamily: 'JakartaSans' }}>({t.optional})</Text></Text>
            {draft.document_urls.map((url) => {
              const name = decodeURIComponent(url.split('/').at(-1) ?? url);
              return <View key={url} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, borderRadius: 9, backgroundColor: '#F0F3FA', marginBottom: 7 }}><MaterialCommunityIcons name="file-outline" size={16} color={requestColors.blue} /><Text numberOfLines={1} style={{ flex: 1, marginLeft: 7, color: '#37465B', fontFamily: 'JakartaSans', fontSize: 10 }}>{name}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${t.remove} ${name}`} onPress={() => setField('document_urls', draft.document_urls.filter((item) => item !== url))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><MaterialCommunityIcons name="close" size={16} color="#64748B" /></Pressable></View>;
            })}
            <Pressable accessibilityRole="button" accessibilityLabel={t.addPhotoOrFile} disabled={uploading} onPress={chooseAttachment} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9D5EA', borderRadius: 10 }}><MaterialCommunityIcons name={uploading ? 'loading' : 'plus'} size={16} color={requestColors.blue} /><Text style={{ marginLeft: 5, color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 10 }}>{uploading ? t.uploading : t.addPhotoOrFile}</Text></Pressable>
            <Text style={{ color: '#8894A5', fontFamily: 'JakartaSans', fontSize: 9, lineHeight: 14, marginTop: 7 }}>{t.mockUploadNotice}</Text>
          </RequestCard> : null}

          <View style={{ flexDirection: 'row', columnGap: 8, marginTop: 2 }}>
            {step > 1 ? <View style={{ flex: 0.8 }}><SecondaryButton label={t.back} onPress={() => setStep((current) => current - 1)} /></View> : null}
            <View style={{ flex: 1 }}><PrimaryButton label={step === 3 ? t.submitRegistration : t.next} onPress={next} loading={submitting} disabled={uploading} /></View>
          </View>
        </RequestScroll>
      </RequestKeyboardFrame>
    </RequestScreen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 9, letterSpacing: 0.5, marginTop: 1, marginBottom: 8 }}>{title.toUpperCase()}</Text>;
}
