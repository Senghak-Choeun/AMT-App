import { useState } from 'react';
import { Alert, Platform, Pressable, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { ErrorBanner, Field, PrimaryButton, RequestCard, RequestHeader, RequestKeyboardFrame, RequestScreen, RequestScroll, SelectField, SecondaryButton, requestColors } from '@/components/requests/RequestUI';
import { GENDERS, getAcademicYears, INCOME_CURRENCY_SYMBOL, REQUEST_VALIDATION, SCHOLARSHIP_TYPES, type Gender, type ScholarshipType, type UploadFileInput } from '@/features/requests/requestConfig';
import type { ScholarshipAcademicRecord, ScholarshipFamilyMember, ScholarshipRegistrationPayload } from '@/features/requests/requestTypes';
import { getTranslations } from '@/i18n';
import { ApiRequestError } from '@/services/apiClient';
import { createScholarshipRegistration, uploadScholarshipAttachment } from '@/services/scholarshipService';
import { useAppStore } from '@/store/useAppStore';
import { DatePickerField } from '@/components/DatePickerField';

type Attachment = { url: string; name: string };
type RecordDraft = Omit<ScholarshipAcademicRecord, 'score'> & { score: string };
type Draft = {
  scholarship_type: ScholarshipType | '';
  academic_year: string;
  full_name: string;
  khmer_name: string;
  national_id: string;
  date_of_birth: string;
  gender: Gender | '';
  marital_status: string;
  phone: string;
  address: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  photo_url: string | null;
  school_name: string;
  grade_level: string;
  school_type: string;
  school_province: string;
  school_district: string;
  study_program: string;
  intended_major: string;
  graduation_year: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_relationship: string;
  father_name: string;
  father_occupation: string;
  father_phone: string;
  father_status: string;
  mother_name: string;
  mother_occupation: string;
  mother_phone: string;
  mother_status: string;
  lives_with_parent: boolean | null;
  receives_parent_support: boolean | null;
  family_members: ScholarshipFamilyMember[];
  academic_records: RecordDraft[];
  monthly_family_income: string;
  number_of_dependents: string;
  academic_average: string;
  achievements: string[];
  previously_received_scholarship: boolean | null;
  willing_to_maintain_academic_standing: boolean | null;
  financial_need: string;
  career_goal: string;
  statement: string;
  attachments: Attachment[];
  consent_accepted: boolean;
};

const blankMember = (): ScholarshipFamilyMember => ({ name: '', relationship: '', age: null, occupation: '', monthly_income: null });
const blankRecord = (): RecordDraft => ({ school_year: '', school_name: '', grade_level: '', subject: '', score: '' });

const initialDraft: Draft = {
  scholarship_type: 'need_based', academic_year: getAcademicYears()[0], full_name: '', khmer_name: '', national_id: '',
  date_of_birth: '', gender: '', marital_status: '', phone: '', address: '', province: '', district: '', commune: '', village: '', photo_url: null,
  school_name: '', grade_level: '', school_type: '', school_province: '', school_district: '', study_program: '', intended_major: '', graduation_year: '',
  guardian_name: '', guardian_phone: '', guardian_relationship: '', father_name: '', father_occupation: '', father_phone: '', father_status: '',
  mother_name: '', mother_occupation: '', mother_phone: '', mother_status: '', lives_with_parent: null, receives_parent_support: null,
  family_members: [blankMember()], academic_records: [blankRecord()], monthly_family_income: '', number_of_dependents: '0', academic_average: '',
  achievements: [], previously_received_scholarship: null, willing_to_maintain_academic_standing: null, financial_need: '', career_goal: '',
  statement: '', attachments: [], consent_accepted: false,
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
  const darkMode = useAppStore((state) => state.darkMode);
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
      if (!draft.consent_accepted) next.consent_accepted = t.consentRequired;
      required('full_name', draft.full_name);
      required('national_id', draft.national_id);
      required('date_of_birth', draft.date_of_birth);
      if (draft.date_of_birth && !validLocalDate(draft.date_of_birth)) next.date_of_birth = t.invalidDate;
      required('gender', draft.gender);
      required('marital_status', draft.marital_status);
      required('phone', draft.phone);
      if (draft.phone && !REQUEST_VALIDATION.phonePattern.test(draft.phone)) next.phone = t.invalidPhone;
      for (const key of ['province', 'district', 'commune', 'village'] as const) required(key, draft[key]);
    }
    if (currentStep === 2) {
      required('guardian_name', draft.guardian_name);
      required('guardian_phone', draft.guardian_phone);
      if (draft.guardian_phone && !REQUEST_VALIDATION.phonePattern.test(draft.guardian_phone)) next.guardian_phone = t.invalidPhone;
      required('guardian_relationship', draft.guardian_relationship);
      if (draft.lives_with_parent === null) next.lives_with_parent = t.answerRequired;
      if (draft.receives_parent_support === null) next.receives_parent_support = t.answerRequired;
    }
    if (currentStep === 3) {
      required('school_name', draft.school_name);
      required('grade_level', draft.grade_level);
      required('school_type', draft.school_type);
      if (draft.academic_average && (!Number.isFinite(Number(draft.academic_average)) || Number(draft.academic_average) < 0 || Number(draft.academic_average) > 100)) next.academic_average = t.invalidAcademicAverage;
      draft.academic_records.forEach((record, index) => {
        const hasValues = record.school_year || record.school_name || record.grade_level || record.subject || record.score;
        if (hasValues && record.score && (!Number.isFinite(Number(record.score)) || Number(record.score) < 0 || Number(record.score) > 100)) next[`record-${index}`] = t.invalidAcademicAverage;
      });
    }
    if (currentStep === 4) {
      required('scholarship_type', draft.scholarship_type);
      required('academic_year', draft.academic_year);
      required('number_of_dependents', draft.number_of_dependents);
      if (!Number.isInteger(Number(draft.number_of_dependents)) || Number(draft.number_of_dependents) < 0) next.number_of_dependents = t.invalidNonNegativeInteger;
      if (draft.scholarship_type === 'need_based') {
        required('monthly_family_income', draft.monthly_family_income);
        if (draft.monthly_family_income && (!Number.isFinite(Number(draft.monthly_family_income)) || Number(draft.monthly_family_income) < 0)) next.monthly_family_income = t.invalidNonNegativeNumber;
      }
      if (draft.previously_received_scholarship === null) next.previously_received_scholarship = t.answerRequired;
      if (draft.willing_to_maintain_academic_standing === null) next.willing_to_maintain_academic_standing = t.answerRequired;
    }
    if (currentStep === 5) {
      required('statement', draft.statement);
      if (draft.statement.trim() && draft.statement.trim().length < REQUEST_VALIDATION.statementMin) next.statement = t.statementTooShort;
      if (draft.statement.length > REQUEST_VALIDATION.statementMax) next.statement = t.statementTooLong;
      if (!draft.attachments.some((attachment) => attachment.url !== draft.photo_url)) next.attachments = t.documentsRequired;
    }
    setErrors(next);
    if (Object.keys(next).length) setBanner(t.validationBanner);
    else setBanner('');
    return Object.keys(next).length === 0;
  }

  async function addPickedAttachment(file: UploadFileInput, asPhoto = false) {
    if (!token) { router.replace('/(auth)/sign-in'); return; }
    setUploading(true);
    setBanner('');
    try {
      const uploaded = await uploadScholarshipAttachment(token, file);
      setDraft((current) => ({
        ...current,
        attachments: [...current.attachments, { url: uploaded.url, name: uploaded.filename }],
        ...(asPhoto ? { photo_url: uploaded.url } : {}),
      }));
      setErrors((current) => ({ ...current, attachments: '' }));
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 401) { setToken(null); router.replace('/(auth)/sign-in'); }
      else setBanner(e instanceof Error ? e.message : t.attachmentFailed);
    } finally { setUploading(false); }
  }

  async function addPhoto() {
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) { setBanner(t.photoPermission); return; }
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await addPickedAttachment({ uri: asset.uri, name: asset.fileName ?? asset.file?.name ?? 'student-photo.jpg', mimeType: asset.mimeType ?? 'image/jpeg', file: asset.file }, true);
    } catch (e) { setBanner(e instanceof Error ? e.message : t.attachmentFailed); }
  }

  async function addFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await addPickedAttachment({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType, file: asset.file });
    } catch (e) { setBanner(e instanceof Error ? e.message : t.attachmentFailed); }
  }

  function chooseAttachment(asPhoto = false) {
    if (Platform.OS === 'web') {
      // Browsers require the file picker to open directly from the user's click.
      // The document picker accepts both images and PDFs for the supporting files.
      if (asPhoto) void addPhoto();
      else void addFile();
      return;
    }
    Alert.alert(t.addPhotoOrFile, t.attachOptionPrompt, [
      { text: t.cancel, style: 'cancel' },
      { text: t.choosePhoto, onPress: () => { void addPhoto(); } },
      ...(!asPhoto ? [{ text: t.chooseFile, onPress: () => { void addFile(); } }] : []),
    ]);
  }

  function addAchievement() {
    const value = achievementInput.trim();
    if (value && !draft.achievements.includes(value)) setField('achievements', [...draft.achievements, value]);
    setAchievementInput('');
  }

  async function submit() {
    if (submitting || !validateStep(5)) return;
    if (!token) { router.replace('/(auth)/sign-in'); return; }
    const detailRecords: ScholarshipAcademicRecord[] = draft.academic_records
      .filter((record) => record.school_year || record.school_name || record.grade_level || record.subject || record.score)
      .map((record) => ({ ...record, score: record.score ? Number(record.score) : null }));
    const payload: ScholarshipRegistrationPayload = {
      scholarship_type: draft.scholarship_type as ScholarshipType,
      academic_year: draft.academic_year,
      full_name: draft.full_name.trim(),
      date_of_birth: draft.date_of_birth,
      gender: draft.gender as Gender,
      phone: draft.phone.trim(),
      address: [draft.address, draft.village, draft.commune, draft.district, draft.province].filter(Boolean).join(', '),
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
      document_urls: draft.attachments.map((attachment) => attachment.url),
      consent_accepted: draft.consent_accepted,
      application_details: {
        personal: {
          khmer_name: draft.khmer_name.trim(), national_id: draft.national_id.trim(), province: draft.province.trim(),
          district: draft.district.trim(), commune: draft.commune.trim(), village: draft.village.trim(),
          marital_status: draft.marital_status, photo_url: draft.photo_url,
        },
        family_members: draft.family_members,
        parents: {
          father_name: draft.father_name.trim(), father_occupation: draft.father_occupation.trim(), father_phone: draft.father_phone.trim(), father_status: draft.father_status,
          mother_name: draft.mother_name.trim(), mother_occupation: draft.mother_occupation.trim(), mother_phone: draft.mother_phone.trim(), mother_status: draft.mother_status,
          lives_with_parent: draft.lives_with_parent, receives_parent_support: draft.receives_parent_support,
        },
        education: {
          school_type: draft.school_type, school_province: draft.school_province.trim(), school_district: draft.school_district.trim(),
          study_program: draft.study_program.trim(), intended_major: draft.intended_major.trim(), graduation_year: draft.graduation_year.trim(),
        },
        academic_records: detailRecords,
        questionnaire: {
          previously_received_scholarship: draft.previously_received_scholarship,
          willing_to_maintain_academic_standing: draft.willing_to_maintain_academic_standing,
          financial_need: draft.financial_need.trim(), career_goal: draft.career_goal.trim(),
        },
      },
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
    if (step < 5) setStep((current) => current + 1);
    else void submit();
  }

  const genderOptions = GENDERS.map((value) => ({ value, label: t[genderKeys[value]] }));
  const scholarshipOptions = SCHOLARSHIP_TYPES.map((value) => ({ value, label: t[scholarshipKeys[value]] }));
  const yearOptions = getAcademicYears().map((value) => ({ value, label: value }));
  const maritalOptions = [{ value: 'single', label: t.single }, { value: 'married', label: t.married }];
  const parentStatusOptions = [{ value: 'living', label: t.living }, { value: 'deceased', label: t.deceased }, { value: 'unknown', label: t.unknown }];
  const schoolTypeOptions = [{ value: 'public', label: t.publicSchool }, { value: 'private', label: t.privateSchool }, { value: 'other', label: t.otherOption }];
  const stepLabels = [t.applicantInformation, t.familyInformation, t.educationHistory, t.scholarshipInformation, t.statementAndDocuments];

  return (
    <RequestScreen>
      <RequestHeader title={t.scholarshipRegistration} backLabel={t.back} onBack={() => step > 1 ? setStep((current) => current - 1) : router.back()} />
      <RequestKeyboardFrame>
        <View style={{ flex: 1 }}>
          <RequestScroll>
            <View style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.stepOf.replace('{step}', String(step)).replace('{total}', '5')}</Text>
                <Text style={{ color: darkMode ? '#9CA3AF' : '#65748A', fontFamily: 'JakartaSans', fontSize: 16 }}>{stepLabels[step - 1]}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {[1, 2, 3, 4, 5].map((index) => <View key={index} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: index <= step ? requestColors.blue : darkMode ? '#4B5563' : '#D1D5DB', backgroundColor: index < step ? requestColors.blue : darkMode ? '#111827' : '#FFFFFF' }}>
                    {index < step ? <MaterialCommunityIcons name="check" size={13} color="#FFFFFF" /> : <Text style={{ color: index === step ? requestColors.blue : '#9099A7', fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{index}</Text>}
                  </View>
                  {index < 5 ? <View style={{ flex: 1, height: 1, backgroundColor: index < step ? requestColors.blue : '#D1D5DB' }} /> : null}
                </View>)}
              </View>
            </View>
            {banner ? <ErrorBanner message={banner} retryLabel={retryable ? t.retry : undefined} onRetry={retryable ? () => void submit() : undefined} /> : null}

            {step === 1 ? <RequestCard>
              <ConsentRow checked={draft.consent_accepted} label={t.applicationConsent} onChange={(value) => setField('consent_accepted', value)} error={errors.consent_accepted} />
              <SectionTitle title={t.applicantInformation} />
              <Field label={`${t.fullName} *`} value={draft.full_name} onChangeText={(value) => setField('full_name', value)} error={errors.full_name} />
              <Field label={t.khmerName} value={draft.khmer_name} onChangeText={(value) => setField('khmer_name', value)} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={`${t.nationalId} *`} value={draft.national_id} onChangeText={(value) => setField('national_id', value)} error={errors.national_id} />
                <View style={{ width: 94 }}><AttachmentButton label={draft.photo_url ? t.photoAdded : t.addStudentPhoto} icon="camera-plus-outline" onPress={() => chooseAttachment(true)} loading={uploading} /></View>
              </View>
              {draft.photo_url ? <Text style={{ color: '#167A4A', fontFamily: 'JakartaSans', fontSize: 16, marginTop: -6, marginBottom: 8 }}>{t.photoAdded}</Text> : null}
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <DatePickerField label={`${t.dateOfBirth} *`} value={draft.date_of_birth} onChange={(value) => setField('date_of_birth', value)} placeholder={t.datePlaceholder} error={errors.date_of_birth} />
                <SelectField label={`${t.gender} *`} placeholder={t.selectGender} value={draft.gender} options={genderOptions} onSelect={(value) => setField('gender', value as Gender)} error={errors.gender} />
              </View>
              <SelectField label={`${t.maritalStatus} *`} placeholder={t.selectOption} value={draft.marital_status} options={maritalOptions} onSelect={(value) => setField('marital_status', value)} error={errors.marital_status} />
              <Field label={`${t.phoneNumber} *`} value={draft.phone} onChangeText={(value) => setField('phone', value)} keyboardType="phone-pad" error={errors.phone} />
              <SectionTitle title={t.homeAddress} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={`${t.province} *`} value={draft.province} onChangeText={(value) => setField('province', value)} error={errors.province} />
                <Field label={`${t.district} *`} value={draft.district} onChangeText={(value) => setField('district', value)} error={errors.district} />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={`${t.commune} *`} value={draft.commune} onChangeText={(value) => setField('commune', value)} error={errors.commune} />
                <Field label={`${t.village} *`} value={draft.village} onChangeText={(value) => setField('village', value)} error={errors.village} />
              </View>
              <Field label={`${t.homeAddress} (${t.optional})`} value={draft.address} onChangeText={(value) => setField('address', value)} />
            </RequestCard> : null}

            {step === 2 ? <RequestCard>
              <SectionTitle title={t.parents} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.fatherName} value={draft.father_name} onChangeText={(value) => setField('father_name', value)} />
                <SelectField label={t.fatherStatus} placeholder={t.selectOption} value={draft.father_status} options={parentStatusOptions} onSelect={(value) => setField('father_status', value)} />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.fatherOccupation} value={draft.father_occupation} onChangeText={(value) => setField('father_occupation', value)} />
                <Field label={t.fatherPhone} value={draft.father_phone} onChangeText={(value) => setField('father_phone', value)} keyboardType="phone-pad" />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.motherName} value={draft.mother_name} onChangeText={(value) => setField('mother_name', value)} />
                <SelectField label={t.motherStatus} placeholder={t.selectOption} value={draft.mother_status} options={parentStatusOptions} onSelect={(value) => setField('mother_status', value)} />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.motherOccupation} value={draft.mother_occupation} onChangeText={(value) => setField('mother_occupation', value)} />
                <Field label={t.motherPhone} value={draft.mother_phone} onChangeText={(value) => setField('mother_phone', value)} keyboardType="phone-pad" />
              </View>
              <YesNoField label={`${t.livesWithParent} *`} value={draft.lives_with_parent} onChange={(value) => setField('lives_with_parent', value)} yesLabel={t.yes} noLabel={t.no} error={errors.lives_with_parent} />
              <YesNoField label={`${t.receivesParentSupport} *`} value={draft.receives_parent_support} onChange={(value) => setField('receives_parent_support', value)} yesLabel={t.yes} noLabel={t.no} error={errors.receives_parent_support} />
              <SectionTitle title={t.guardian} />
              <Field label={`${t.guardianName} *`} value={draft.guardian_name} onChangeText={(value) => setField('guardian_name', value)} error={errors.guardian_name} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={`${t.guardianPhone} *`} value={draft.guardian_phone} onChangeText={(value) => setField('guardian_phone', value)} keyboardType="phone-pad" error={errors.guardian_phone} />
                <Field label={`${t.relationship} *`} value={draft.guardian_relationship} onChangeText={(value) => setField('guardian_relationship', value)} error={errors.guardian_relationship} />
              </View>
              <SectionTitle title={t.familyMembers} />
              {draft.family_members.map((member, index) => <View key={`family-${index}`} style={{ padding: 9, marginBottom: 8, borderWidth: 1, borderColor: darkMode ? '#374151' : '#E8EDF5', borderRadius: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.familyMember} {index + 1}</Text>
                  {draft.family_members.length > 1 ? <Pressable accessibilityRole="button" onPress={() => setField('family_members', draft.family_members.filter((_, row) => row !== index))}><MaterialCommunityIcons name="close-circle-outline" size={18} color="#9E302A" /></Pressable> : null}
                </View>
                <Field label={t.fullName} value={member.name} onChangeText={(value) => setField('family_members', draft.family_members.map((row, i) => i === index ? { ...row, name: value } : row))} />
                <View style={{ flexDirection: 'row', columnGap: 9 }}>
                  <Field label={t.relationship} value={member.relationship} onChangeText={(value) => setField('family_members', draft.family_members.map((row, i) => i === index ? { ...row, relationship: value } : row))} />
                  <Field label={t.age} value={member.age === null ? '' : String(member.age)} onChangeText={(value) => setField('family_members', draft.family_members.map((row, i) => i === index ? { ...row, age: value ? Number(value) : null } : row))} keyboardType="number-pad" />
                </View>
                <View style={{ flexDirection: 'row', columnGap: 9 }}>
                  <Field label={t.occupation} value={member.occupation} onChangeText={(value) => setField('family_members', draft.family_members.map((row, i) => i === index ? { ...row, occupation: value } : row))} />
                  <Field label={`${t.monthlyIncome} (${INCOME_CURRENCY_SYMBOL})`} value={member.monthly_income === null ? '' : String(member.monthly_income)} onChangeText={(value) => setField('family_members', draft.family_members.map((row, i) => i === index ? { ...row, monthly_income: value ? Number(value) : null } : row))} keyboardType="decimal-pad" />
                </View>
              </View>)}
              <SecondaryButton label={`+ ${t.addFamilyMember}`} onPress={() => setField('family_members', [...draft.family_members, blankMember()])} />
            </RequestCard> : null}

            {step === 3 ? <RequestCard>
              <SectionTitle title={t.educationHistory} />
              <Field label={`${t.schoolName} *`} value={draft.school_name} onChangeText={(value) => setField('school_name', value)} error={errors.school_name} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <SelectField label={`${t.schoolType} *`} placeholder={t.selectOption} value={draft.school_type} options={schoolTypeOptions} onSelect={(value) => setField('school_type', value)} error={errors.school_type} />
                <Field label={`${t.gradeLevel} *`} value={draft.grade_level} onChangeText={(value) => setField('grade_level', value)} error={errors.grade_level} />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.schoolProvince} value={draft.school_province} onChangeText={(value) => setField('school_province', value)} />
                <Field label={t.schoolDistrict} value={draft.school_district} onChangeText={(value) => setField('school_district', value)} />
              </View>
              <Field label={t.studyProgram} value={draft.study_program} onChangeText={(value) => setField('study_program', value)} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={t.intendedMajor} value={draft.intended_major} onChangeText={(value) => setField('intended_major', value)} />
                <Field label={t.graduationYear} value={draft.graduation_year} onChangeText={(value) => setField('graduation_year', value)} keyboardType="number-pad" />
              </View>
              <Field label={`${t.academicAverage} (${t.optional})`} value={draft.academic_average} onChangeText={(value) => setField('academic_average', value)} keyboardType="decimal-pad" rightLabel={t.range0to100} error={errors.academic_average} />
              <SectionTitle title={t.academicRecords} />
              {draft.academic_records.map((record, index) => <View key={`record-${index}`} style={{ padding: 9, marginBottom: 8, borderWidth: 1, borderColor: darkMode ? '#374151' : '#E8EDF5', borderRadius: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{t.academicRecord} {index + 1}</Text>
                  {draft.academic_records.length > 1 ? <Pressable accessibilityRole="button" onPress={() => setField('academic_records', draft.academic_records.filter((_, row) => row !== index))}><MaterialCommunityIcons name="close-circle-outline" size={18} color="#9E302A" /></Pressable> : null}
                </View>
                <View style={{ flexDirection: 'row', columnGap: 9 }}>
                  <Field label={t.schoolYear} value={record.school_year} onChangeText={(value) => setField('academic_records', draft.academic_records.map((row, i) => i === index ? { ...row, school_year: value } : row))} />
                  <Field label={t.gradeLevel} value={record.grade_level} onChangeText={(value) => setField('academic_records', draft.academic_records.map((row, i) => i === index ? { ...row, grade_level: value } : row))} />
                </View>
                <View style={{ flexDirection: 'row', columnGap: 9 }}>
                  <Field label={t.subject} value={record.subject} onChangeText={(value) => setField('academic_records', draft.academic_records.map((row, i) => i === index ? { ...row, subject: value } : row))} />
                  <Field label={t.score} value={record.score} onChangeText={(value) => setField('academic_records', draft.academic_records.map((row, i) => i === index ? { ...row, score: value } : row))} keyboardType="decimal-pad" error={errors[`record-${index}`]} />
                </View>
                <Field label={t.schoolName} value={record.school_name} onChangeText={(value) => setField('academic_records', draft.academic_records.map((row, i) => i === index ? { ...row, school_name: value } : row))} />
              </View>)}
              <SecondaryButton label={`+ ${t.addAcademicRecord}`} onPress={() => setField('academic_records', [...draft.academic_records, blankRecord()])} />
            </RequestCard> : null}

            {step === 4 ? <RequestCard>
              <SectionTitle title={t.scholarshipInformation} />
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <SelectField label={`${t.scholarshipType} *`} placeholder={t.selectScholarshipType} value={draft.scholarship_type} options={scholarshipOptions} onSelect={(value) => setField('scholarship_type', value as ScholarshipType)} error={errors.scholarship_type} />
                <SelectField label={`${t.academicYear} *`} placeholder={t.selectAcademicYear} value={draft.academic_year} options={yearOptions} onSelect={(value) => setField('academic_year', value)} error={errors.academic_year} />
              </View>
              <View style={{ flexDirection: 'row', columnGap: 9 }}>
                <Field label={`${t.monthlyIncome} (${INCOME_CURRENCY_SYMBOL})${draft.scholarship_type === 'need_based' ? ' *' : ''}`} value={draft.monthly_family_income} onChangeText={(value) => setField('monthly_family_income', value)} keyboardType="decimal-pad" error={errors.monthly_family_income} />
                <Field label={`${t.dependents} *`} value={draft.number_of_dependents} onChangeText={(value) => setField('number_of_dependents', value)} keyboardType="number-pad" error={errors.number_of_dependents} />
              </View>
              {draft.achievements.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 7, gap: 6 }}>{draft.achievements.map((achievement) => <Pressable key={achievement} accessibilityRole="button" accessibilityLabel={`${t.remove} ${achievement}`} onPress={() => setField('achievements', draft.achievements.filter((item) => item !== achievement))} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 9, backgroundColor: darkMode ? '#172554' : '#EAF0FF' }}><Text style={{ color: requestColors.blue, fontFamily: 'JakartaSans-SemiBold', fontSize: 16 }}>{achievement}</Text><MaterialCommunityIcons name="close" size={13} color={requestColors.blue} style={{ marginLeft: 5 }} /></Pressable>)}</View> : null}
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', columnGap: 7 }}>
                <TextInput accessibilityLabel={t.addAchievement} value={achievementInput} onChangeText={setAchievementInput} onSubmitEditing={addAchievement} returnKeyType="done" placeholder={t.addAchievement} placeholderTextColor="#9AA4B2" style={{ flex: 1, minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: darkMode ? '#374151' : '#E0E6EF', backgroundColor: darkMode ? '#111827' : '#FFFFFF', paddingHorizontal: 10, color: darkMode ? '#F9FAFB' : '#29364A', fontFamily: 'JakartaSans', fontSize: 16 }} />
                <SecondaryButton label={t.add} onPress={addAchievement} />
              </View>
              <YesNoField label={`${t.previouslyReceivedScholarship} *`} value={draft.previously_received_scholarship} onChange={(value) => setField('previously_received_scholarship', value)} yesLabel={t.yes} noLabel={t.no} error={errors.previously_received_scholarship} />
              <YesNoField label={`${t.maintainAcademicStanding} *`} value={draft.willing_to_maintain_academic_standing} onChange={(value) => setField('willing_to_maintain_academic_standing', value)} yesLabel={t.yes} noLabel={t.no} error={errors.willing_to_maintain_academic_standing} />
              <Field label={t.financialNeed} value={draft.financial_need} onChangeText={(value) => setField('financial_need', value)} multiline maxLength={1500} />
            </RequestCard> : null}

            {step === 5 ? <RequestCard>
              <SectionTitle title={t.statementAndDocuments} />
              <Field label={`${t.personalStatement} *`} value={draft.statement} onChangeText={(value) => setField('statement', value)} multiline maxLength={REQUEST_VALIDATION.statementMax} error={errors.statement} />
              <Text style={{ alignSelf: 'flex-end', color: '#8C96A6', fontFamily: 'JakartaSans', fontSize: 16, marginTop: -6, marginBottom: 9 }}>{draft.statement.length} {t.characters} ({t.minimum} {REQUEST_VALIDATION.statementMin})</Text>
              <Field label={t.careerGoal} value={draft.career_goal} onChangeText={(value) => setField('career_goal', value)} multiline maxLength={1500} />
              <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 16, marginBottom: 5 }}>{t.supportingDocuments} *</Text>
              <Text style={{ color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16, marginBottom: 8 }}>{t.pdfOrImageNote}</Text>
              {draft.attachments.map((attachment) => <View key={attachment.url} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, borderRadius: 9, backgroundColor: darkMode ? '#1F2937' : '#F0F3FA', marginBottom: 7 }}>
                <MaterialCommunityIcons name="file-outline" size={16} color={requestColors.blue} />
                <Text numberOfLines={1} style={{ flex: 1, marginLeft: 7, color: '#37465B', fontFamily: 'JakartaSans', fontSize: 16 }}>{attachment.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`${t.remove} ${attachment.name}`} onPress={() => setDraft((current) => ({ ...current, attachments: current.attachments.filter((item) => item.url !== attachment.url), photo_url: current.photo_url === attachment.url ? null : current.photo_url }))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><MaterialCommunityIcons name="close" size={16} color="#64748B" /></Pressable>
              </View>)}
              {errors.attachments ? <Text accessibilityRole="alert" style={{ marginBottom: 7, color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16 }}>{errors.attachments}</Text> : null}
              <AttachmentButton label={uploading ? t.uploading : t.addPhotoOrFile} icon={uploading ? 'loading' : 'file-upload-outline'} onPress={() => chooseAttachment(false)} loading={uploading} />
            </RequestCard> : null}
          </RequestScroll>
          <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 10, columnGap: 9, backgroundColor: darkMode ? '#000000' : '#FFFFFF' }}>
            <View style={{ flex: 1 }}><SecondaryButton label={t.back} onPress={() => step > 1 ? setStep((current) => current - 1) : router.back()} /></View>
            <View style={{ flex: 1 }}><PrimaryButton label={step === 5 ? t.submitRegistration : t.next} onPress={next} loading={submitting} disabled={uploading} /></View>
          </View>
        </View>
      </RequestKeyboardFrame>
    </RequestScreen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 16, marginTop: 4, marginBottom: 9 }}>{title}</Text>;
}

function ConsentRow({ checked, label, onChange, error }: { checked: boolean; label: string; onChange: (value: boolean) => void; error?: string }) {
  return <View style={{ marginBottom: 12 }}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={{ flexDirection: 'row', alignItems: 'flex-start', minHeight: 44 }}>
      <MaterialCommunityIcons name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20} color={checked ? '#3482E8' : '#7D8795'} />
      <Text style={{ flex: 1, marginLeft: 7, color: requestColors.ink, fontFamily: 'JakartaSans', fontSize: 16, lineHeight: 16 }}>{label}</Text>
    </Pressable>
    {error ? <Text accessibilityRole="alert" style={{ color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16 }}>{error}</Text> : null}
  </View>;
}

function YesNoField({ label, value, onChange, yesLabel, noLabel, error }: { label: string; value: boolean | null; onChange: (value: boolean) => void; yesLabel: string; noLabel: string; error?: string }) {
  return <View style={{ marginBottom: 11 }}>
    <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-SemiBold', fontSize: 16, marginBottom: 6 }}>{label}</Text>
    <View style={{ flexDirection: 'row', columnGap: 20 }}>
      {([{ value: true, label: yesLabel }, { value: false, label: noLabel }] as const).map((option) => <Pressable key={String(option.value)} accessibilityRole="radio" accessibilityState={{ checked: value === option.value }} onPress={() => onChange(option.value)} style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center' }}>
        <MaterialCommunityIcons name={value === option.value ? 'radiobox-marked' : 'radiobox-blank'} size={19} color={value === option.value ? '#3482E8' : '#737D8B'} />
        <Text style={{ marginLeft: 6, color: requestColors.ink, fontFamily: 'JakartaSans', fontSize: 16 }}>{option.label}</Text>
      </Pressable>)}
    </View>
    {error ? <Text accessibilityRole="alert" style={{ color: '#D93B32', fontFamily: 'JakartaSans', fontSize: 16 }}>{error}</Text> : null}
  </View>;
}

function AttachmentButton({ label, icon, onPress, loading }: { label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; onPress: () => void; loading: boolean }) {
  return <Pressable accessibilityRole="button" disabled={loading} onPress={onPress} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9D5EA', borderRadius: 10, paddingHorizontal: 8 }}>
    <MaterialCommunityIcons name={icon} size={16} color={requestColors.blue} />
    <Text style={{ marginLeft: 5, color: requestColors.blue, fontFamily: 'JakartaSans-Bold', fontSize: 16 }}>{label}</Text>
  </Pressable>;
}
