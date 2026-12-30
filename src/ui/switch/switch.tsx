import { cx } from '../utils';

import * as styles from './switch.css';

type SwitchProps = {
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
  label?: string;
};

export const Switch = ({ on, onToggle, disabled = false, label }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={disabled}
    className={cx(styles.track, on && styles.trackOn)}
    onClick={onToggle}
  >
    <div className={cx(styles.thumb, on && styles.thumbOn)} />
  </button>
);
