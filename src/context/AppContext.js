import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { enrichUser, fetchLabData, fetchLabs, fetchUserById, insertRow, TABLES } from '../lib/db';
import { usesPin } from '../lib/rules';
import { supabase } from '../lib/supabase';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const SESSION_KEY = 'sentina_user_id';
const EMPTY = { equipment: [], borrows: [], notifications: [], audit: [], waitlist: [], profiles: [] };

// escape % and _ so ilike behaves like "equals, ignoring capital letters"
const esc = (s) => s.trim().replace(/[\\%_]/g, (c) => '\\' + c);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [labs, setLabs] = useState([]);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [toastMsg, setToastMsg] = useState(null);
  const userRef = useRef(null); userRef.current = user;
  const labsRef = useRef([]); labsRef.current = labs;

  const toast = useCallback((text, kind = 'ok') => {
    setToastMsg({ text, kind });
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const refresh = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    try { setData(await fetchLabData(u, labsRef.current)); }
    catch (e) { console.warn('refresh failed', e.message); }
  }, []);

  // on app open: load labs, and restore the last logged-in user
  useEffect(() => {
    (async () => {
      try {
        const ls = await fetchLabs();
        setLabs(ls);
        if (!ls.length) setBootError('The "labs" table is empty or not readable. Ask your friend to check it.');
        const saved = await AsyncStorage.getItem(SESSION_KEY);
        if (saved) { const u = await fetchUserById(Number(saved), ls); if (u) setUser(u); }
      } catch (e) { setBootError(e.message); }
      setBooting(false);
    })();
  }, []);

  useEffect(() => {
    if (!user) { setData(EMPTY); return; }
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [user, refresh]);

  const labIdOf = (name) => { const l = labs.find((x) => x.name === name); return l ? l.id : null; };

  // identifier = email OR user ID (like the Flutter app)
  const signIn = async ({ identifier, secret, role, lab }) => {
    const labId = labIdOf(lab);
    if (labId == null) throw new Error(`Lab "${lab}" was not found in the labs table.`);
    const find = async (col) => {
      const { data: rows, error } = await supabase.from(TABLES.users).select('*')
        .ilike(col, esc(identifier)).eq('role', role).eq('lab_id', labId).limit(1);
      if (error) throw new Error(error.message);
      return rows && rows[0];
    };
    const row = (await find('email')) || (await find('user_code'));
    // NOTE: this compares plain text. If your friend stores HASHED passwords, tell me and we change this one line.
    const stored = row ? (usesPin(role) ? row.security_pin : row.password) : null;
    if (!row || stored == null || String(stored) !== secret) throw new Error('Wrong ID/email, password, or PIN for that role and lab.');
    const u = enrichUser(row, labs);
    await AsyncStorage.setItem(SESSION_KEY, String(u.id));
    setUser(u);
  };

  const signUp = async ({ profile, secret }) => {
    const labId = labIdOf(profile.labName);
    if (labId == null) throw new Error(`Lab "${profile.labName}" was not found in the labs table.`);
    const dupE = await supabase.from(TABLES.users).select('id').ilike('email', esc(profile.email)).limit(1);
    const dupC = await supabase.from(TABLES.users).select('id').ilike('user_code', esc(profile.userId)).limit(1);
    if ((dupE.data && dupE.data.length) || (dupC.data && dupC.data.length))
      throw new Error('An account with this ID or email already exists.');
    const row = await insertRow(TABLES.users, {
      userCode: profile.userId, fullName: profile.fullName, email: profile.email, role: profile.role, labId,
      department: profile.department,
      password: usesPin(profile.role) ? null : secret,
      securityPin: usesPin(profile.role) ? secret : null,
    });
    const u = enrichUser(row, labs);
    await insertRow(TABLES.audit, {
      actorId: u.id, labId, actionType: 'SIGNUP', summary: `${u.fullName} (${u.role}) registered in ${u.labName}.`, createdAt: new Date(),
    });
    await AsyncStorage.setItem(SESSION_KEY, String(u.id));
    setUser(u);
  };

  const signOut = async () => { await AsyncStorage.removeItem(SESSION_KEY); setUser(null); };

  const run = useCallback(async (fn, okMsg) => {
    try { await fn(); if (okMsg) toast(okMsg); await refresh(); return true; }
    catch (e) { toast(e.message || 'Something went wrong', 'err'); return false; }
  }, [refresh, toast]);

  return (
    <Ctx.Provider value={{ user, labs, booting, bootError, data, toastMsg, toast, refresh, run, signIn, signUp, signOut }}>
      {children}
    </Ctx.Provider>
  );
}