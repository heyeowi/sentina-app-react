import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { imageSource } from '../lib/images';

export const C = {
  blue: '#1565C0', bg: '#FDF4FF', teal: '#047857', tealBg: '#F0FDFA', red: '#C62828',
  orange: '#E65100', green: '#2E7D32', purple: '#6A1B9A', grey: '#6B7280', line: '#E5E7EB',
};

// Proper top padding below status bar/notch on phones
export const TOP_INSET = Platform.OS === 'web'
  ? 14
  : Platform.OS === 'android'
    ? (StatusBar.currentHeight || 28) + 14
    : 54;

// One look per role, like the Flutter app: Student = pink, Faculty = purple, Lab Technician = green.
export const THEMES = {
  Student: { main: '#C026D3', dark: '#A21CAF', soft: '#FAE8FF', bg: '#FDF4FF', grad: ['#C026D3', '#EC4899'] },
  Faculty: { main: '#7E22CE', dark: '#6B21A8', soft: '#F3E8FF', bg: '#FAF5FF', grad: ['#9333EA', '#7E22CE'] },
  'Lab Technician': { main: '#047857', dark: '#065F46', soft: '#D1FAE5', bg: '#F0FDFA', grad: ['#047857', '#0F766E'] },
};
export const LOGIN_THEME = { main: '#BE185D', dark: '#9D174D', soft: '#FCE7F3', bg: '#FDF2F8', grad: ['#BE185D', '#EC4899'] };
// extra keys (primary, badgeBg, badgeText) keep older screens/dialogs working
export const roleTheme = (role) => {
  const t = THEMES[role] || THEMES.Student;
  return { ...t, primary: t.main, badgeBg: t.soft, badgeText: t.dark };
};

// gradient on the web; plain color on phones
export const gradStyle = (g) => Platform.OS === 'web'
  ? { backgroundColor: g[0], backgroundImage: `linear-gradient(120deg, ${g[0]}, ${g[1]})` }
  : { backgroundColor: g[0] };

export function useWide(min = 900) {
  const { width } = useWindowDimensions();
  return width >= min;
}

export function Page({ children, bg = C.bg, onRefresh, maxWidth = 1180 }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.pageInner}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[s.pageMax, { maxWidth }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Header({ title, onBack, right, color = '#fff', textColor = '#111', grad }) {
  const bg = grad ? gradStyle(grad) : { backgroundColor: color };
  return (
    <View style={[s.header, bg]}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} style={s.hBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={[s.hBack, { color: textColor }]}>←</Text>
        </TouchableOpacity>
      ) : <View style={s.hBtn} />}
      <Text numberOfLines={1} style={[s.hTitle, { color: textColor }]}>{title}</Text>
      {right ? <View style={[s.hBtn, { alignItems: 'flex-end' }]}>{right}</View> : <View style={{ width: 12 }} />}
    </View>
  );
}

// the app logo (put the file at assets/images/logo.png)
export function Logo({ size = 38, radius = 12, style }) {
  return (
    <Image
      source={require('../../assets/images/logo.png')}
      style={[{ width: size, height: size, borderRadius: radius }, style]}
      resizeMode="cover"
    />
  );
}

// a list that stops growing at `max` px and scrolls inside itself
export function ScrollList({ children, max = 300, style }) {
  return (
    <ScrollView
      nestedScrollEnabled
      style={[{ maxHeight: max }, style]}
      contentContainerStyle={{ paddingRight: 4 }}
      showsVerticalScrollIndicator
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

// a titled white card with an optional small count badge (like "My Request & Due Updates [0 items]")
export function Panel({ title, badge, badgeColor = C.purple, children, style }) {
  return (
    <View style={[s.panel, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', marginRight: 8, flexShrink: 1 }}>{title}</Text>
        {badge != null && <Tag text={String(badge)} color={badgeColor} />}
      </View>
      {children}
    </View>
  );
}

export function Stat({ label, value, sub, color = C.purple }) {
  return (
    <View style={s.stat}>
      <Text style={{ fontSize: 12, color: '#374151', fontWeight: '600' }} numberOfLines={1}>{label}</Text>
      <Text style={{ fontSize: 24, fontWeight: '800', color, marginVertical: 4 }} numberOfLines={1}>{value}</Text>
      {sub ? <Text style={{ fontSize: 11.5, color: C.grey }} numberOfLines={1}>{sub}</Text> : null}
    </View>
  );
}

export function Btn({ title, onPress, kind = 'primary', color = C.blue, disabled, small, style }) {
  const outline = kind === 'outline';
  return (
    <TouchableOpacity
      onPress={onPress} disabled={disabled} activeOpacity={0.8}
      style={[
        s.btn, small && { paddingVertical: 7, paddingHorizontal: 12 },
        outline ? { backgroundColor: '#fff', borderWidth: 1, borderColor: color } : { backgroundColor: color },
        disabled && { opacity: 0.45 }, style,
      ]}>
      <Text style={[s.btnTxt, outline && { color }, small && { fontSize: 12 }]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Tag({ text, color = C.blue, bg }) {
  return (
    <View style={[s.tag, { backgroundColor: bg || color + '1F', borderColor: color + '55' }]}>
      <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export function Chips({ options, value, onChange, color = C.blue }) {
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = o === value;
        return (
          <TouchableOpacity key={o} onPress={() => onChange(o)}
            style={[s.chip, on && { backgroundColor: color + '22', borderColor: color }]}>
            <Text style={[s.chipTxt, on && { color, fontWeight: '700' }]}>{on ? '✓  ' : ''}{o}</Text>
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

export function Stepper({ value, onChange, min, max, color = C.blue, accent }) {
  color = accent || color;
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <View style={s.stepper}>
      <TouchableOpacity onPress={dec} style={[s.stepBtn, { backgroundColor: color + '1A' }]}><Text style={[s.stepTxt, { color }]}>−</Text></TouchableOpacity>
      <Text style={s.stepVal}>{value}</Text>
      <TouchableOpacity onPress={inc} style={[s.stepBtn, { backgroundColor: color + '1A' }]}><Text style={[s.stepTxt, { color }]}>+</Text></TouchableOpacity>
    </View>
  );
}

// floating dropdown picker (options are strings, or {value,label})
export function Select({ label, options, value, onChange, color = C.blue }) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState({ x: 0, y: 0, w: 180, h: 44 });
  const trigRef = React.useRef(null);
  const norm = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const cur = norm.find((o) => o.value === value);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (trigRef.current && trigRef.current.measureInWindow) {
      trigRef.current.measureInWindow((x, y, w, h) => {
        setPos({ x, y, w, h });
        setOpen(true);
      });
    } else {
      setOpen(true);
    }
  };

  return (
    <View style={{ marginBottom: 10 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TouchableOpacity
        ref={trigRef}
        onPress={toggle}
        activeOpacity={0.8}
        style={[s.input, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
      >
        <Text style={{ fontSize: 14, color: '#111', flex: 1, marginRight: 6 }} numberOfLines={1}>
          {cur ? cur.label : String(value)}
        </Text>
        <Text style={{ color: C.grey, fontSize: 12 }}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <Modal visible transparent animationType="none" onRequestClose={() => setOpen(false)}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setOpen(false)}
          >
            <View
              onStartShouldSetResponder={() => true}
              style={{
                position: 'absolute',
                top: pos.y + pos.h + 4,
                left: pos.x,
                width: pos.w,
                borderWidth: 1,
                borderColor: '#E5E7EB',
                borderRadius: 12,
                backgroundColor: '#fff',
                overflow: 'hidden',
                elevation: 20,
                shadowColor: '#000',
                shadowOpacity: 0.16,
                shadowRadius: 12,
              }}
            >
              <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                {norm.map((o) => (
                  <TouchableOpacity
                    key={String(o.value)}
                    onPress={() => { onChange(o.value); setOpen(false); }}
                    style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: o.value === value ? color + '1A' : 'transparent' }}
                  >
                    <Text style={{ fontSize: 13.5, color: o.value === value ? color : '#111', fontWeight: o.value === value ? '700' : '400' }}>
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}

// two big toggle buttons, e.g. Urgent (Now) / Reserved (Early / Later)
export function Segmented({ options, value, onChange, color = C.blue }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 10 }}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <TouchableOpacity key={o.value} onPress={() => onChange(o.value)}
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, alignItems: 'center', marginRight: i < options.length - 1 ? 8 : 0,
              borderColor: on ? color : '#D1D5DB', backgroundColor: on ? color + '22' : '#fff' }}>
            <Text style={{ fontSize: 12.5, fontWeight: on ? '700' : '500', color: on ? color : '#374151', textAlign: 'center' }}>{on ? '✓  ' : ''}{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function ErrorBox({ text }) {
  if (!text) return null;
  return <Text style={s.err}>{text}</Text>;
}

export function Sheet({ visible, onClose, title, children, footer }) {
  const { height } = useWindowDimensions();
  const maxBody = Math.max(220, Math.round(height * 0.52));
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={s.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={s.sheet}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle} numberOfLines={2}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={{ paddingLeft: 8 }}><Text style={{ fontSize: 22, color: C.grey }}>✕</Text></TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: maxBody }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
            {children}
          </ScrollView>
          {footer ? <View style={s.sheetFoot}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EquipImage({ path, size = 48 }) {
  const src = imageSource(path);
  if (src) return <Image source={src} style={{ width: size, height: size }} resizeMode="contain" />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.5, opacity: 0.45 }}>🗃️</Text>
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
  pageInner: { alignItems: 'center', padding: 14, paddingBottom: 80 },
  pageMax: { width: '100%', maxWidth: 1180 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: TOP_INSET,
    paddingBottom: 16,
    minHeight: TOP_INSET + 44,
  },
  hBtn: { width: 44, justifyContent: 'center' },
  hBack: { fontSize: 24, fontWeight: '700' },
  hTitle: { flex: 1, textAlign: 'left', fontSize: 18, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 12 },
  panel: { backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#F3E8FF', padding: 15, marginBottom: 12 },
  stat: { flex: 1, minWidth: 140, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: '#F3E8FF', padding: 14, margin: 6 },
  btn: { paddingVertical: 11, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  tag: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 14, alignSelf: 'flex-start', borderWidth: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#D1D5DB', marginRight: 8, marginBottom: 8, backgroundColor: '#fff' },
  chipTxt: { fontSize: 12.5, color: '#111' },
  label: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 5 },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, backgroundColor: '#fff', color: '#111' },
  stepper: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  stepBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 20, fontWeight: '700' },
  stepVal: { minWidth: 46, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  err: { color: C.red, backgroundColor: '#FEE2E2', padding: 10, borderRadius: 10, marginBottom: 10, fontSize: 12.5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 14 },
  sheet: { width: '100%', maxWidth: 480, backgroundColor: '#fff', borderRadius: 22, padding: 18 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sheetTitle: { flex: 1, fontSize: 17, fontWeight: '700' },
  sheetFoot: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 12 },
  toastWrap: { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
  toast: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 10, maxWidth: 520 },
});