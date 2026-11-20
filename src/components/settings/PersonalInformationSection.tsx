import { SettingsRow } from '@/components/settings/SettingsRow';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { View } from 'react-native';

type PersonalInformationSectionProps = {
  title: string;
  personalLabel: string;
  academicLabel: string;
  documentsLabel: string;
  onPersonalPress: () => void;
  onAcademicPress: () => void;
  onDocumentsPress: () => void;
};

export function PersonalInformationSection({
  title,
  personalLabel,
  academicLabel,
  documentsLabel,
  onPersonalPress,
  onAcademicPress,
  onDocumentsPress,
}: PersonalInformationSectionProps) {
  return (
    <SettingsSection title={title}>
      <SettingsRow label={personalLabel} icon="account-outline" onPress={onPersonalPress} />
      <View className="mx-3 border-t border-slate-100" />
      <SettingsRow label={academicLabel} icon="school-outline" onPress={onAcademicPress} />
      <View className="mx-3 border-t border-slate-100" />
      <SettingsRow label={documentsLabel} icon="folder-outline" onPress={onDocumentsPress} />
    </SettingsSection>
  );
}
