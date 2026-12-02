// Pure helper functions + business rules (ported from equipment.dart). No database calls here.

export const LABS = ['Medical Lab', 'Computer Lab', 'Culinary Lab'];
export const ROLES = ['Student', 'Faculty', 'Lab Technician'];
export const FACULTY_DEPARTMENTS = [
  'Medical Sciences Department',
  'Computing & Information Sciences',
  'Hospitality & Culinary Arts',
  'General Sciences',
];
export const CONDITIONS = [
  'Good / Intact',
  'Cleaned & Sterilized',
  'Needs Cleaning',
  'Chipped / Cracked',
  'Damaged / Broken',
];
export const MAX_OVERALL = 8;
export const MAX_PER_ITEM = 3;

const LAB_KEYWORDS = {
  'Medical Lab': ['med','nursing','bsn','sn','pharma','pharmacy','bsph','medtech','medical technology','bsmt','bio','biology','bsbio','pt','physical therapy','ot','occupational therapy','radtech','radiologic','dentistry','dmd','midwifery','psych','psychology','public health','nutrition','dietetics','health','clinical','rt','mt','ph'],
  'Computer Lab': ['cs','bscs','computer science','it','bsit','information technology','is','bsis','information systems','cpe','bscpe','computer engineering','mma','bma','multimedia','emc','game','data science','cyber','software','computing','ict','act','lis'],
  'Culinary Lab': ['culinary','hm','bshm','hospitality','hrm','bshrm','tm','bstm','tourism','fb','food','baking','pastry','chef','kitchen','hotel','restaurant','cruiseline'],
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function courseAligned(text, lab) {
  const t = (text || '').toLowerCase().trim();
  if (!t) return false;
  return (LAB_KEYWORDS[lab] || []).some((kw) =>
    new RegExp('(^|[^a-z])' + escapeRe(kw) + '([^a-z]|$)').test(t)
  );
}

export function facultyDeptAligned(dept, lab) {
  if (dept === 'General Sciences') return true;
  const map = {
    'Medical Sciences Department': 'Medical Lab',
    'Computing & Information Sciences': 'Computer Lab',
    'Hospitality & Culinary Arts': 'Culinary Lab',
  };
  return map[dept] === lab;
}

export const usesPin = (role) => role === 'Faculty' || role === 'Lab Technician';
export const maxBorrowDays = (user) => (user.role === 'Faculty' ? 14 : 5);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const pad = (n) => String(n).padStart(2, '0');

export function formatShortDate(d) {
  if (!d) return '-';
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const isBrokenText = (s) => {
  const t = (s || '').toLowerCase();
  return t.includes('broken') || t.includes('damaged');
};

export const remainingToReturn = (r) => clamp(r.quantity - (r.returnedQuantity || 0), 0, r.quantity);

export function durationDays(r) {
  const end = r.returnDate || r.dueDate;
  const days = Math.floor((new Date(end) - new Date(r.borrowDate)) / 86400000);
  return days < 1 ? 1 : days;
}

export const isOverdueNow = (r) => startOfDay(new Date()) > startOfDay(new Date(r.dueDate));

export function isDelinquent(r) {
  if (remainingToReturn(r) <= 0) return false;
  const skip = ['Returned', 'Waiver Declined', 'Pending', 'On Hold', 'Requires payment', 'Pending Final Return Check'];
  if (skip.includes(r.status)) return false;
  return isOverdueNow(r);
}

export function conditionDisplay(r) {
  if (r.returnCondition && r.returnCondition.trim()) return r.returnCondition;
  if (r.status === 'Returned') return 'Good / Intact';
  if (r.status === 'On Hold') return 'Pending Lab Tech Inspection';
  if (!r.labPermitted) return 'Pending Release Check';
  return 'Active / In Use';
}

const activeFor = (records, userId) =>
  records.filter(
    (r) =>
      r.borrowerId.toLowerCase() === userId.toLowerCase() &&
      r.status !== 'Waiver Declined' &&
      r.status !== 'Returned' &&
      remainingToReturn(r) > 0
  );

export const activeUnits = (records, userId) =>
  activeFor(records, userId).reduce((s, r) => s + remainingToReturn(r), 0);

export const activeUnitsForItem = (records, userId, equipmentId) =>
  activeFor(records, userId)
    .filter((r) => r.equipmentId === equipmentId)
    .reduce((s, r) => s + remainingToReturn(r), 0);

export const remainingOverall = (records, userId) =>
  clamp(MAX_OVERALL - activeUnits(records, userId), 0, MAX_OVERALL);

export function remainingItem(records, userId, equipmentId) {
  const perItem = clamp(MAX_PER_ITEM - activeUnitsForItem(records, userId, equipmentId), 0, MAX_PER_ITEM);
  return Math.min(perItem, remainingOverall(records, userId));
}

export function searchFaculty(profiles, query, lab) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  return profiles.filter((u) => {
    if (u.role !== 'Faculty' || u.labName !== lab) return false;
    const full = u.fullName.trim().toLowerCase();
    const email = u.email.trim().toLowerCase();
    return full.split(/\s+/).some((p) => p.startsWith(q)) || full.includes(q) || email.startsWith(q);
  });
}

export function recordMatchesFaculty(rec, faculty) {
  if (faculty.role !== 'Faculty') return false;
  if (rec.professorEmail && rec.professorEmail.trim())
    return rec.professorEmail.trim().toLowerCase() === faculty.email.trim().toLowerCase();
  if (rec.professorName && rec.professorName.trim())
    return rec.professorName.trim().toLowerCase() === faculty.fullName.trim().toLowerCase();
  return false;
}

// Notifications table: target_user_id (a user), or target_role (everyone with that role), or neither (whole lab).
export function notifIsForUser(n, user) {
  if (n.labId != null && n.labId !== user.labId) return false;
  if (n.targetUserId != null) return n.targetUserId === user.id;
  if (n.targetRole) return n.targetRole === user.role;
  return true;
}

// availability_override === false means the Lab Technician switched it off manually.
export const isAvailable = (e) => e.availableStock > 0 && e.status !== 'Unavailable' && e.availabilityOverride !== false;

export const labHours = (lab) =>
  lab === 'Computer Lab' ? 'Mon–Sat • 7:30 AM – 6:00 PM'
  : lab === 'Culinary Lab' ? 'Mon–Sat • 7:00 AM – 5:30 PM'
  : 'Mon–Sat • 7:00 AM – 6:00 PM';
