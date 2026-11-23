import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { RequestCard, RequestHeader, requestColors } from '@/components/requests/RequestUI';
import { getTranslations } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export function RequestsHubContent({ onBack }: { onBack: () => void }) {
  const locale = useAppStore((state) => state.locale);
  const t = getTranslations(locale);
  return (
    <View style={{ flex: 1, backgroundColor: '#F4F6FA' }}>
      <RequestHeader title={t.requestHubTitle} backLabel={t.back} onBack={onBack} />
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 8 }}>
        <Text style={{ color: '#68778C', fontFamily: 'JakartaSans', fontSize: 11, lineHeight: 17, marginBottom: 12 }}>{t.requestHubDescription}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t.leaveRequestsOption} onPress={() => router.push('/(tabs)/services/leave-form')}>
          <RequestCard style={{ minHeight: 92, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7EEFF' }}>
              <MaterialCommunityIcons name="file-document-outline" size={24} color={requestColors.blue} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 12 }}>{t.leaveRequestsOption}</Text>
              <Text style={{ marginTop: 4, color: '#718096', fontFamily: 'JakartaSans', fontSize: 9, lineHeight: 14 }}>{t.leaveRequestsDescription}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={21} color="#8390A2" />
          </RequestCard>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/services/leave-list')} style={{ minHeight: 44, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginTop: 2, marginBottom: 8 }}>
          <MaterialCommunityIcons name="history" size={16} color={requestColors.blue} />
          <Text style={{ marginLeft: 6, color: requestColors.blue, fontFamily: 'JakartaSans-SemiBold', fontSize: 10 }}>{t.leaveRequestHistory}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t.scholarshipOption} onPress={() => router.push('/(tabs)/services/scholarship-form')}>
          <RequestCard style={{ minHeight: 92, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E2F5ED' }}>
              <MaterialCommunityIcons name="school-outline" size={24} color="#16855E" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: requestColors.ink, fontFamily: 'JakartaSans-Bold', fontSize: 12 }}>{t.scholarshipOption}</Text>
              <Text style={{ marginTop: 4, color: '#718096', fontFamily: 'JakartaSans', fontSize: 9, lineHeight: 14 }}>{t.scholarshipOptionDescription}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={21} color="#8390A2" />
          </RequestCard>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/services/scholarship-list')} style={{ minHeight: 44, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginTop: 2 }}>
          <MaterialCommunityIcons name="history" size={16} color={requestColors.blue} />
          <Text style={{ marginLeft: 6, color: requestColors.blue, fontFamily: 'JakartaSans-SemiBold', fontSize: 10 }}>{t.scholarshipRegistrationHistory}</Text>
        </Pressable>
      </View>
    </View>
  );
}
