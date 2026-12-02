export const colors = {
  bg: '#F4F7FC',
  white: '#FFFFFF',
  text: '#212121',
  grey200: '#EEEEEE',
  grey300: '#E0E0E0',
  grey600: '#757575',
  grey700: '#616161',
  blue50: '#E3F2FD',
  blue100: '#BBDEFB',
  blue600: '#1E88E5',
  blue700: '#1976D2',
  blue800: '#1565C0',
  blue900: '#0D47A1',
  green: '#4CAF50',
  green50: '#E8F5E9',
  green700: '#388E3C',
  green800: '#2E7D32',
  orange: '#FF9800',
  orange50: '#FFF3E0',
  orange800: '#EF6C00',
  orange900: '#E65100',
  red: '#F44336',
  red50: '#FFEBEE',
  red800: '#C62828',
  teal: '#009688',
  tealDark: '#0D6E7A',
};

export const CATEGORIES = [
  'All',
  'Glassware',
  'Laboratory apparatus',
  'Medical laboratory-specific apparatus',
];

export const LOGIN_DEPARTMENTS = [
  'Medical Technology',
  'Nursing',
  'Biology',
  'Pharmacy',
  'Cardiology',
  'Hematology',
  'Clinical Microscopy',
];

export const BORROW_DEPARTMENTS = [
  'Medical Technology',
  'Nursing',
  'Biology',
  'Pharmacy',
  'Cardiology',
  'Radiology',
  'Emergency',
  'Hematology',
  'Clinical Microscopy',
  'General Laboratory',
];

export const RETURN_CONDITIONS = [
  'Good / Intact',
  'Cleaned & Sterilized',
  'Needs Cleaning',
  'Minor Wear',
  'Damaged / Broken',
];

export function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDate(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

// MaterialIcons names (from @expo/vector-icons)
export function categoryIcon(category) {
  switch (category) {
    case 'Glassware':
      return 'science';
    case 'Medical laboratory-specific apparatus':
      return 'biotech';
    default:
      return 'precision-manufacturing';
  }
}

export const cardBox = {
  backgroundColor: colors.white,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: colors.grey200,
};