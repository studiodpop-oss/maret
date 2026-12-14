import React from 'react';
import * as Icons from 'lucide-react';
import { LucideProps } from 'lucide-react';

export type IconName = keyof typeof Icons;

interface DuoIconProps extends Omit<LucideProps, 'ref'> {
  name: IconName;
  color?: string;
  fillOpacity?: number;
}

/**
 * DuoIcon renders a Lucide icon with a custom Duo-Tone style.
 * It uses the same 'color' for both stroke and fill (with low opacity).
 */
const DuoIcon = ({ 
  name, 
  color = '#C4622A', 
  size = 20, 
  fillOpacity = 0.16,
  strokeWidth = 2,
  ...props 
}: DuoIconProps) => {
  // @ts-ignore - name is validated by type, but Icons is a large object
  const IconComponent = Icons[name] as React.FC<LucideProps>;

  if (!IconComponent) {
    console.error(`DuoIcon: Icon "${name}" not found in lucide-react.`);
    return null;
  }

  return (
    <IconComponent
      size={size}
      color={color}
      fill={color}
      fillOpacity={fillOpacity}
      strokeWidth={strokeWidth}
      {...props}
    />
  );
};

export default DuoIcon;
