import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { ServiceIconProps } from '@/components/home/home.dto';

export function ServiceIcon({ name, color, size = 23 }: ServiceIconProps) {
  return (
    <MaterialCommunityIcons name={name} size={size} color={color} />
  );
}
