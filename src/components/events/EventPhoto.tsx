import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { DEMO_EVENT_IMAGE_URL, getEventImage } from '@/services/api';
import { getGatewayAssetUrl } from '@/services/apiClient';
import { getTranslations } from '@/i18n';
import type { Locale } from '@/store/useAppStore';
import demoEventPhoto from '../../../assets/images/home/IMG_3255.jpg';

function getImageMimeType(uri: string): string {
  const path = uri.split('?')[0].toLowerCase();
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function EventPhoto({
  uri,
  token,
  locale,
  accessibilityLabel,
  style,
  height,
}: {
  uri: string | null;
  token: string | null;
  locale: Locale;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  height: number;
}) {
  const copy = getTranslations(locale);
  const [webImage, setWebImage] = useState<{ uri: string; source: string } | null>(null);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const imageUrl = uri || DEMO_EVENT_IMAGE_URL;
  const isDemoImage = !uri || /\/(?:IMG_3255|demo-event)\.jpg(?:$|\?)/i.test(uri);

  useEffect(() => {
    if (Platform.OS !== 'web' || !token || isDemoImage) return undefined;

    let active = true;
    let objectUrl: string | null = null;
    void getEventImage(token, imageUrl).then((imageData) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(new Blob([imageData], { type: getImageMimeType(imageUrl) }));
      setWebImage({ uri: imageUrl, source: objectUrl });
    }).catch(() => {
      if (active) setFailedUri(imageUrl);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl, isDemoImage, token]);

  const imageUri = getGatewayAssetUrl(imageUrl);
  const useBundledDemo = isDemoImage || !token || failedUri === imageUrl;
  const source = useBundledDemo
    ? demoEventPhoto
    : Platform.OS === 'web'
      ? webImage?.uri === imageUrl ? { uri: webImage.source } : null
      : { uri: imageUri, headers: { Authorization: `Bearer ${token}` } };

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          width: '100%',
          height,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#EAF3FC',
        },
        style,
      ]}
    >
      {source ? (
        <Image
          accessibilityLabel={accessibilityLabel}
          source={source}
          resizeMode="cover"
          onError={() => {
            if (!useBundledDemo) setFailedUri(imageUrl);
          }}
          style={{ width: '100%', height }}
        />
      ) : Platform.OS === 'web' ? (
        <ActivityIndicator color="#1769AA" />
      ) : (
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <MaterialCommunityIcons name="image-off-outline" size={30} color="#7B91A8" />
          <Text style={{ marginTop: 6, color: '#667085', fontSize: 11, fontFamily: locale === 'kh' ? 'Komtumruy' : 'JakartaSans' }}>
            {copy.eventsPhotoUnavailable}
          </Text>
        </View>
      )}
    </View>
  );
}
