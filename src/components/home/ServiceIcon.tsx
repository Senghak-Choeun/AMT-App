import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type ServiceIconProps = {
  name: ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: string;
  size?: number;
};

export function ServiceIcon({ name, color, size = 23 }: ServiceIconProps) {
  return (
    <MaterialCommunityIcons name={name} size={size} color={color} />
  );
}
