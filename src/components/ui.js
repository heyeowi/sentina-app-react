import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { imageSource } from '../lib/images';

// Flutter-matched palette across Student (pink/magenta), Faculty (purple), and Lab Tech (emerald)
export const C = {
  blue: '#1565C0', bg: '#FDF4F8', teal: '#047857', tealBg: '#ECFDF5', red: '#C62828',
  orange: '#E65100', green: '#2E7D32', purple: '#7B1FA2', purpleBg: '#F3E5F5',
  pink: '#C2185B', pinkDark: '#AD1457', pinkSoft: '#FCE4EC',
  grey: '#6B7280', line: '#E5E7EB',
};

// Pick main accent color based on active role + lab
export function roleTheme(role, labName) {
  if (role === 'Lab Technician') {
    return { primary: '#047857', dark: '#065F46', soft: '#D1FAE5', bg: '#ECFDF5', badgeBg: '#A7F3D0', badgeText: '#064E3B' };
  }
  if (role === 'Faculty' || labName === 'Medical Lab') {
    return { primary: '#7B1FA2', dark: '#6A1B9A', soft: '#F3E5F5', bg: '#FAF5FF', badgeBg: '#E1BEE7', badgeText: '#4A148C' };
  }
  return { primary: '#C2185B', dark: '#AD1457', soft: '#FCE4EC', bg: '#FDF4F8', badgeBg: '#F8BBD0', badgeText: '#880E4F' };
}

export function Page({ children, bg = C.bg }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: bg }} contentContainerStyle={s.pageInner}>
      <View style={s.pageMax}>{children}</View>
    </ScrollView>
  );
}

export function Header({ title, subtitle, onBack, right, color = '#fff', textColor = '#111', borderColor = C.line }) {
  return (
    <View style={[s.header, { backgroundColor: color, borderBottomColor: borderColor }]}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} style={s.hBtn}>
          <Text style={[s.hBack, { color: textColor }]}>← Back</Text>
        </TouchableOpacity>
      ) : <View style={s.hBtn} />}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text numberOfLines={1} style={[s.hTitle, { color: textColor }]}>{title}</Text>
        {subtitle ? <Text numberOfLines={1} style={[s.hSub, { color: textColor === '#fff' ? 'rgba(255,255,255,0.85)' : C.grey }]}>{subtitle}</Text> : null}
      </View>
      <View style={[s.hBtn, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Btn({ title, onPress, kind = 'primary', color = C.pink, disabled, small, style, textStyle }) {
  const outline = kind === 'outline';
  return (
    <TouchableOpacity
      onPress={onPress} disabled={disabled} activeOpacity={0.8}
      style={[
        s.btn, small && { paddingVertical: 7, paddingHorizontal: 12 },
        outline ? { backgroundColor: '#fff', borderWidth: 1.2, borderColor: color } : { backgroundColor: color },
        disabled && { opacity: 0.45 }, style,
      ]}>
      <Text style={[s.btnTxt, outline && { color }, small && { fontSize: 12 }, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Tag({ text, color = C.pink, bg }) {
  return (
    <View style={[s.tag, { backgroundColor: bg || color + '1F' }]}>
      <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export function Chips({ options, value, onChange, color = C.pink }) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = o === value;
        return (
          <TouchableOpacity key={o} onPress={() => onChange(o)}
            style={[s.chip, on && { backgroundColor: color, borderColor: color }]}>
            <Text style={[s.chipTxt, on && { color: '#fff', fontWeight: '700' }]}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Field({ label, style, ...props }) {
  return (
    <View style={{ marginBottom: 10 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#9CA3AF" style={[s.input, style]} {...props} />
    </View>
  );
}

export function Label({ children }) { return <Text style={s.label}>{children}</Text>; }

// +/- counter used for quantity, duration, and reserved start day offset
export function Stepper({ value, onChange, min, max, accent = C.pink }) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <View style={s.stepper}>
      <TouchableOpacity onPress={dec} style={[s.stepBtn, { backgroundColor: accent + '1A' }]}>
        <Text style={[s.stepTxt, { color: accent }]}>−</Text>
      </TouchableOpacity>
      <Text style={s.stepVal}>{value}</Text>
      <TouchableOpacity onPress={inc} style={[s.stepBtn, { backgroundColor: accent + '1A' }]}>
        <Text style={[s.stepTxt, { color: accent }]}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

export function ErrorBox({ text }) {
  if (!text) return null;
  return <Text style={s.err}>{text}</Text>;
}

// Centered popup dialog matching Flutter's AlertDialog / modal cards
export function Sheet({ visible, onClose, title, children, footer }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle} numberOfLines={2}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Text style={{ fontSize: 22, color: C.grey }}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 480 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer ? <View style={s.sheetFoot}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function EquipImage({ path, size = 48 }) {
  const src = imageSource(path);
  if (src) return <Image source={src} style={{ width: size, height: size }} resizeMode="contain" />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.55 }}>📦</Text>
    </View>
  );
}

export function Toast({ msg }) {
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={s.toastWrap}>
      <View style={[s.toast, { backgroundColor: msg.kind === 'err' ? C.red : '#1F2937' }]}>
        <Text style={{ color: '#fff', fontSize: 13 }}>{msg.text}</Text>
      </View>
    </View>
  );
}

export const statusColor = (st) => ({
  Pending: C.orange, Reserved: '#AD1457', 'Pending Lab Permit': C.blue, Borrowed: C.green,
  'On Hold': C.orange, 'Requires payment': C.red, Returned: C.grey, 'Partially Returned': C.blue,
  'Waiver Declined': C.red,
}[st] || C.blue);

const s = StyleSheet.create({
  pageInner: { alignItems: 'center', padding: 16, paddingBottom: 60 },
  pageMax: { width: '100%', maxWidth: 960 },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14,
    paddingTop: Platform.OS === 'web' ? 12 : 44, paddingBottom: 12,
    borderBottomWidth: 1,
  },
  hBtn: { minWidth: 74, justifyContent: 'center' },
  hBack: { fontSize: 14, fontWeight: '700' },
  hTitle: { fontSize: 16, fontWeight: '800' },
  hSub: { fontSize: 11.5, marginTop: 1 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12 },
  btn: { paddingVertical: 11, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12, alignSelf: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1, borderColor: '#D1D5DB', marginRight: 6, marginBottom: 6, backgroundColor: '#fff' },
  chipTxt: { fontSize: 12.5, color: '#111' },
  label: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, backgroundColor: '#fff', color: '#111' },
  stepper: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  stepBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, fontWeight: '700' },
  stepVal: { minWidth: 46, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  err: { color: C.red, backgroundColor: '#FEE2E2', padding: 10, borderRadius: 8, marginBottom: 10, fontSize: 12.5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 14 },
  sheet: { width: '100%', maxWidth: 500, backgroundColor: '#fff', borderRadius: 18, padding: 18 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { flex: 1, fontSize: 17, fontWeight: '800' },
  sheetFoot: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 14 },
  toastWrap: { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
  toast: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 10, maxWidth: 520 },
});