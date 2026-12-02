// ALL Supabase table names + the "join the tables together" logic live in THIS file.
// Matches SENTINA_ERD.png. If a table name differs in Supabase, change TABLES below.
import { supabase } from './supabase';

export const TABLES = {
  labs: 'labs',
  users: 'users',
  equipment: 'equipment',
  borrows: 'borrow_records',
  notifications: 'notifications',
  audit: 'audit_logs',
  waitlist: 'waitlist_entries',
};

// never download passwords/PINs into the app's lists
export const USER_COLS = 'id,user_code,full_name,email,role,lab_id,department';

const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const toSnake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const DATE_KEY = /(Date|At)$/;

export function fromRow(row) {
  if (!row) return row;
  const out = {};
  for (const k of Object.keys(row)) {
    const ck = toCamel(k);
    let v = row[k];
    if (v && DATE_KEY.test(ck)) v = new Date(v);
    out[ck] = v;
  }
  return out;
}

export function toRow(obj) {
  const out = {};
  for (const k of Object.keys(obj)) {
    let v = obj[k];
    if (v === undefined) continue;
    if (v instanceof Date) v = v.toISOString();
    out[toSnake(k)] = v;
  }
  return out;
}

const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

export async function insertRow(table, obj) {
  return fromRow(must(await supabase.from(table).insert(toRow(obj)).select().single()));
}
export async function updateRow(table, id, patch) {
  must(await supabase.from(table).update(toRow(patch)).eq('id', id).select());
}
export async function getRow(table, id) {
  return fromRow(must(await supabase.from(table).select('*').eq('id', id).single()));
}

export async function fetchLabs() {
  return must(await supabase.from(TABLES.labs).select('*').order('id')).map(fromRow);
}

// users table row -> app user object (userId = user_code, e.g. the student/faculty ID)
export function enrichUser(row, labs) {
  const u = fromRow(row);
  delete u.password;
  delete u.securityPin;
  const lab = labs.find((l) => l.id === u.labId);
  return { ...u, userId: u.userCode, labName: lab ? lab.name : '' };
}

export async function fetchUserById(id, labs) {
  const { data, error } = await supabase.from(TABLES.users).select(USER_COLS).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? enrichUser(data, labs) : null;
}

// Loads everything for one lab and "joins" names in JavaScript,
// because Borrow_Records only stores ids (borrower_id, equipment_id, ...).
export async function fetchLabData(user, labs) {
  const labId = user.labId;
  const labName = user.labName;
  const q = (t, col, asc, limit, cols = '*') => {
    let b = supabase.from(t).select(cols).eq('lab_id', labId).order(col, { ascending: asc });
    if (limit) b = b.limit(limit);
    return b;
  };
  const [eq, br, nt, au, wl, us] = await Promise.all([
    q(TABLES.equipment, 'model_code', true),
    q(TABLES.borrows, 'id', false, 500),
    q(TABLES.notifications, 'created_at', false, 300),
    q(TABLES.audit, 'created_at', false, 300),
    q(TABLES.waitlist, 'created_at', false),
    q(TABLES.users, 'full_name', true, null, USER_COLS),
  ]);

  const profiles = must(us).map((r) => enrichUser(r, labs));
  const userById = new Map(profiles.map((p) => [p.id, p]));
  const equipment = must(eq).map((r) => ({ ...fromRow(r), labName }));
  const eqById = new Map(equipment.map((e) => [e.id, e]));

  const borrows = must(br).map((r) => {
    const b = fromRow(r);
    const bu = userById.get(b.borrowerId);
    const pr = b.professorId != null ? userById.get(b.professorId) : null;
    const e = eqById.get(b.equipmentId);
    return {
      ...b,
      borrowerPk: b.borrowerId,                       // number (users.id)
      borrowerId: bu ? bu.userId : String(b.borrowerId), // text ID like the Flutter app used
      borrowerName: bu ? bu.fullName : 'Unknown user',
      borrowerRole: bu ? bu.role : 'Student',
      department: (bu && bu.department) || 'General',
      professorName: pr ? pr.fullName : null,
      professorEmail: pr ? pr.email : null,
      equipmentName: e ? e.name : 'Unknown item',
      modelCode: e ? e.modelCode : '',
      labName,
      returnedQuantity: b.returnedQuantity || 0,
      pendingReturnQuantity: b.pendingReturnQuantity || 0,
      paymentWaiverStatus: b.paymentWaiverStatus || 'None',
    };
  });

  const audit = must(au).map((r) => {
    const a = fromRow(r);
    const actor = userById.get(a.actorId);
    return { ...a, actorName: actor ? actor.fullName : 'Unknown', actorRole: actor ? actor.role : '', timestamp: a.createdAt };
  });

  const waitlist = must(wl).map((r) => {
    const w = fromRow(r);
    const u = userById.get(w.userId);
    const e = eqById.get(w.equipmentId);
    return { ...w, userName: u ? u.fullName : 'Unknown', equipmentName: e ? e.name : '', modelCode: e ? e.modelCode : '' };
  });

  return { equipment, borrows, notifications: must(nt).map(fromRow), audit, waitlist, profiles };
}
