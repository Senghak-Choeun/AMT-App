import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { RequestCard, RequestHeader, requestColors } from '@/components/requests/RequestUI';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export function RequestsHubContent({ onBack }: { onBack: () => void }) {
  const locale = useAppStore((state) => state.locale);
  const darkMode = useAppStore((state) => state.darkMode);
  const t = getTranslations(locale);
  return (
    <View style={{ flex: 1, backgroundColor: darkMode ? '#000000' : '#F4F6FA' }}>
      <RequestHeader title={t.requestHubTitle} backLabel={t.back} onBack={onBack} />
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 8 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ color: darkMode ? '#9CA3AF' : '#68778C', fontFamily: 'Inter', fontSize: 14, lineHeight: 21, marginBottom: 12 }}>{t.requestHubDescription}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t.leaveRequestsOption} onPress={() => router.push('/(tabs)/services/leave-form')}>
          <RequestCard style={{ minHeight: 92, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7EEFF' }}>
              <MaterialCommunityIcons name="file-document-outline" size={24} color={requestColors.blue} />
            </View>
            <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
              <Text maxFontSizeMultiplier={1.15} style={{ color: requestColors.ink, fontFamily: 'Inter-SemiBold', fontSize: 15, lineHeight: 21 }}>{t.leaveRequestsOption}</Text>
              <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ marginTop: 3, flexShrink: 1, color: '#667085', fontFamily: 'Inter', fontSize: 14, lineHeight: 20 }}>{t.leaveRequestsDescription}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={21} color={darkMode ? '#9CA3AF' : '#8390A2'} />
          </RequestCard>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/services/leave-list')} style={{ minHeight: 44, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginTop: 2, marginBottom: 8 }}>
          <MaterialCommunityIcons name="history" size={16} color={requestColors.blue} />
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ marginLeft: 6, color: requestColors.blue, fontFamily: 'Inter-Medium', fontSize: 14 }}>{t.leaveRequestHistory}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t.scholarshipOption} onPress={() => router.push('/(tabs)/services/scholarship-form')}>
          <RequestCard style={{ minHeight: 92, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E2F5ED' }}>
              <MaterialCommunityIcons name="school-outline" size={24} color="#16855E" />
            </View>
            <View style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
              <Text maxFontSizeMultiplier={1.15} style={{ color: requestColors.ink, fontFamily: 'Inter-SemiBold', fontSize: 15, lineHeight: 21 }}>{t.scholarshipOption}</Text>
              <Text maxFontSizeMultiplier={1.15} numberOfLines={2} style={{ marginTop: 3, flexShrink: 1, color: '#667085', fontFamily: 'Inter', fontSize: 14, lineHeight: 20 }}>{t.scholarshipOptionDescription}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={21} color={darkMode ? '#9CA3AF' : '#8390A2'} />
          </RequestCard>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/services/scholarship-list')} style={{ minHeight: 44, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginTop: 2 }}>
          <MaterialCommunityIcons name="history" size={16} color={requestColors.blue} />
          <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ marginLeft: 6, color: requestColors.blue, fontFamily: 'Inter-Medium', fontSize: 14 }}>{t.scholarshipRegistrationHistory}</Text>
        </Pressable>
      </View>
    </View>
  );
}
