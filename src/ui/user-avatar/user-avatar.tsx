import { type CSSProperties, useState } from 'react';

import { cx } from '@/ui/utils';

import * as styles from './user-avatar.css';

type UserAvatarProps = {
  imageUrl: string | null | undefined;
  alt: string;
  className?: string;
  style?: CSSProperties;
};

export const UserAvatar = ({ imageUrl, alt, className, style }: UserAvatarProps) => {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  if (!imageUrl || failedImageUrl === imageUrl) {
    return (
      <div className={cx(styles.fallback, className)} style={style} role="img" aria-label={alt}>
        <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" fill="currentColor" />
          <path d="M4.5 21c0-4.2 3.2-7.5 7.5-7.5s7.5 3.3 7.5 7.5" fill="currentColor" />
        </svg>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={imageUrl}
      alt={alt}
      style={style}
      onError={() => setFailedImageUrl(imageUrl)}
    />
  );
};
