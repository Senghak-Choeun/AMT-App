import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { getEventImage } from '@/services/api';
import { getGatewayAssetUrl } from '@/services/apiClient';
import { getTranslations } from '@/i18n';
import type { Locale } from '@/store/useAppStore';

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

  useEffect(() => {
    if (Platform.OS !== 'web' || !uri || !token) return undefined;

    let active = true;
    let objectUrl: string | null = null;
    void getEventImage(token, uri).then((imageData) => {
      if (!active) return;
      objectUrl = URL.createObjectURL(new Blob([imageData], { type: getImageMimeType(uri) }));
      setWebImage({ uri, source: objectUrl });
    }).catch((error: unknown) => {
      console.error('Failed to load event image', error);
      if (active) setFailedUri(uri);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, uri]);

  const imageUri = uri ? getGatewayAssetUrl(uri) : null;
  const source = Platform.OS === 'web'
    ? webImage?.uri === uri ? webImage.source : null
    : imageUri && token ? imageUri : null;
  const hasFailed = !uri || !token || failedUri === uri;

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
      {source && !hasFailed ? (
        <Image
          accessibilityLabel={accessibilityLabel}
          source={Platform.OS === 'web'
            ? { uri: source }
            : { uri: source, headers: { Authorization: `Bearer ${token}` } }}
          resizeMode="cover"
          onError={(error) => {
            console.error('Failed to load event image', error.nativeEvent.error);
            setFailedUri(uri);
          }}
          style={{ width: '100%', height }}
        />
      ) : !hasFailed && Platform.OS === 'web' ? (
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
