import { SymbolView } from 'expo-symbols';
import { ColorValue, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@/theme';

// Each app icon with its name on iOS (SF Symbols) and on Android / web (Material Symbols).
// A plain string name would only show on iOS, so we always pass both.
const ICONS = {
  members: { ios: 'person.3', android: 'groups' },
  settings: { ios: 'gearshape', android: 'settings' },
  edit: { ios: 'pencil', android: 'edit' },
  call: { ios: 'phone', android: 'call' },
  sms: { ios: 'message', android: 'sms' },
  mail: { ios: 'envelope', android: 'mail' },
  add: { ios: 'plus', android: 'add' },
  addMember: { ios: 'person.badge.plus', android: 'person_add' },
  charge: { ios: 'plus.circle', android: 'playlist_add' },
  payment: { ios: 'eurosign.circle', android: 'payments' },
  receipt: { ios: 'doc.text', android: 'receipt_long' },
  sail: { ios: 'sailboat', android: 'sailing' },
  search: { ios: 'magnifyingglass', android: 'search' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  deactivate: { ios: 'person.slash', android: 'person_off' },
  reactivate: { ios: 'person.crop.circle.badge.checkmark', android: 'how_to_reg' },
  person: { ios: 'person', android: 'person' },
  check: { ios: 'checkmark.circle', android: 'check_circle' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  info: { ios: 'info.circle', android: 'info' },
  error: { ios: 'exclamationmark.circle', android: 'error' },
  lock: { ios: 'lock', android: 'lock' },
  key: { ios: 'key', android: 'key' },
  backup: { ios: 'arrow.down.doc', android: 'download' },
  restore: { ios: 'arrow.up.doc', android: 'upload' },
  table: { ios: 'tablecells', android: 'table_view' },
  pricing: { ios: 'tag', android: 'sell' },
  bulk: { ios: 'person.3.sequence', android: 'group_add' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  cancel: { ios: 'xmark.circle', android: 'cancel' },
  close: { ios: 'xmark', android: 'close' },
  print: { ios: 'printer', android: 'print' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  date: { ios: 'calendar', android: 'event' },
  history: { ios: 'clock.arrow.circlepath', android: 'history' },
  club: { ios: 'building.2', android: 'apartment' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  back: { ios: 'chevron.left', android: 'arrow_back' },
  more: { ios: 'ellipsis.circle', android: 'more_vert' },
} as const;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
};

export default function Icon({ name, size = 22, color, style }: Props) {
  const { colors } = useTheme();
  const n = ICONS[name];
  return (
    <SymbolView
      name={{ ios: n.ios, android: n.android, web: n.android }}
      size={size}
      tintColor={color ?? colors.text}
      style={style}
    />
  );
}
