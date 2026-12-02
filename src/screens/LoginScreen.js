import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Btn, C, Chips, ErrorBox, Field, Label } from '../components/ui';
import { useApp } from '../context/AppContext';
import { FACULTY_DEPARTMENTS, LABS, ROLES, courseAligned, facultyDeptAligned, usesPin } from '../lib/rules';

// Dropdown-style option picker matching the Flutter Sign In form
function PickerRow({ label, options, value, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      <Label>{label}</Label>
      <TouchableOpacity
        onPress={() => setOpen(!open)}
        activeOpacity={0.8}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10,
          paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff',
        }}>
        <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#111' }}>{value}</Text>
        <Text style={{ color: C.grey, fontSize: 12 }}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={{ borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, marginTop: 4, backgroundColor: '#FAFAFA', overflow: 'hidden' }}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              onPress={() => { onSelect(opt); setOpen(false); }}
              style={{ paddingHorizontal: 12, paddingVertical: 9, backgroundColor: opt === value ? C.pinkSoft : 'transparent' }}>
              <Text style={{ fontSize: 13, color: opt === value ? C.pinkDark : '#111', fontWeight: opt === value ? '700' : '400' }}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default function LoginScreen() {
  const { signIn, signUp, bootError } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 720;

  const [isSignUp, setIsSignUp] = useState(false);
  const [role, setRole] = useState('Student');
  const [lab, setLab] = useState('Medical Lab');
  const [facDept, setFacDept] = useState(FACULTY_DEPARTMENTS[0]);
  const [fullName, setFullName] = useState('');
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const pinMode = usesPin(role);
  const idLabel = role === 'Faculty' ? 'Faculty ID' : role === 'Lab Technician' ? 'Lab Technician ID' : 'Student ID';

  const submit = async () => {
    setErr(null);
    const secret = pinMode ? pin.trim() : password.trim();

    if (isSignUp) {
      if (!email.trim() || !email.includes('@')) return setErr('Please enter a valid email address.');
    } else if (!email.trim()) return setErr('Please enter your email or ID.');
    if (pinMode && !/^\d{4}$/.test(secret)) return setErr('Please enter a 4-digit PIN.');
    if (!pinMode && secret.length < 4) return setErr('Password must be at least 4 characters.');

    if (isSignUp) {
      if (!fullName.trim() || !userId.trim()) return setErr('Please fill in all required fields.');
      let dept = null;
      if (role === 'Student') {
        if (!course.trim()) return setErr('Please enter your Course & Section.');
        if (!courseAligned(course, lab)) return setErr(`Your Course & Section ("${course}") does not align with ${lab}.`);
        dept = course.trim();
      } else if (role === 'Faculty') {
        if (!facultyDeptAligned(facDept, lab)) return setErr(`${facDept} does not align with ${lab}.`);
        dept = facDept;
      }
      setBusy(true);
      try {
        await signUp({
          secret,
          profile: { userId: userId.trim(), fullName: fullName.trim(), email: email.trim(), role, labName: lab, department: dept },
        });
      } catch (e) { setErr(e.message); }
      setBusy(false);
    } else {
      setBusy(true);
      try { await signIn({ identifier: email, secret, role, lab }); } catch (e) { setErr(e.message); }
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#F9EBF1' }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 18 }}>
      <View style={{
        width: '100%', maxWidth: 840, borderRadius: 20, overflow: 'hidden',
        backgroundColor: '#fff', flexDirection: wide ? 'row' : 'column',
        borderWidth: 1, borderColor: '#F3D5E2',
      }}>
        {/* Left magenta brand panel */}
        <View style={{
          width: wide ? '40%' : '100%', backgroundColor: C.pink, padding: 26, justifyContent: 'space-between',
        }}>
          <View>
            <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
              <Text style={{ fontSize: 20, color: '#fff' }}>⚗</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 0.5 }}>SENTINA</Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', marginTop: 4 }}>
              Medical Lab • Computer Lab • Culinary Lab
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>
              Centralized laboratory equipment borrowing, reservation scheduling, and live inventory tracking across campus labs.
            </Text>

            <View style={{ marginTop: 22 }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>⚡ Urgent & Reserved Borrowing</Text>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11.5, marginTop: 2, lineHeight: 16 }}>
                Request immediate lab gear or schedule ahead with date selection.
              </Text>
            </View>
            <View style={{ marginTop: 14 }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>📦 Live Stock & Condition Status</Text>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11.5, marginTop: 2, lineHeight: 16 }}>
                View available units per equipment, safety guidelines, and real-time lab updates.
              </Text>
            </View>
          </View>
        </View>

        {/* Right sign-in / sign-up form panel */}
        <View style={{ flex: 1, padding: 24 }}>
          {/* Top Sign In / Create Account tabs */}
          <View style={{ flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 10, padding: 3, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => { setIsSignUp(false); setErr(null); }}
              style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: !isSignUp ? C.pinkSoft : 'transparent', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', fontSize: 13, color: !isSignUp ? C.pinkDark : C.grey }}>
                {!isSignUp ? '✓  Sign In' : 'Sign In'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setIsSignUp(true); setErr(null); }}
              style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: isSignUp ? C.pinkSoft : 'transparent', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', fontSize: 13, color: isSignUp ? C.pinkDark : C.grey }}>
                {isSignUp ? '✓  Create Account' : 'Create Account'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 12 }}>
            {isSignUp ? 'Create Sentina Account' : 'Sign in to Sentina'}
          </Text>

          <ErrorBox text={err || bootError} />

          <View style={{ flexDirection: wide ? 'row' : 'column' }}>
            <View style={{ flex: 1, marginRight: wide ? 8 : 0 }}>
              <PickerRow label="Role" options={ROLES} value={role} onSelect={setRole} />
            </View>
            <View style={{ flex: 1 }}>
              <PickerRow label="Laboratory" options={LABS} value={lab} onSelect={setLab} />
            </View>
          </View>

          {isSignUp && (
            <>
              <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Enter your full name" />
              <Field label={idLabel} value={userId} onChangeText={setUserId} autoCapitalize="characters" placeholder="e.g. 2024-00123" />
              {role === 'Student' && (
                <Field label="Course & Section" value={course} onChangeText={setCourse} placeholder="e.g. BSCS 3A" />
              )}
              {role === 'Faculty' && (
                <>
                  <Label>Department</Label>
                  <Chips options={FACULTY_DEPARTMENTS} value={facDept} onChange={setFacDept} color={C.pink} />
                </>
              )}
            </>
          )}

          <Field
            label={isSignUp ? 'Email' : 'Email or ID'}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            placeholder={isSignUp ? 'name@school.edu' : 'Enter email or user ID'}
          />

          {pinMode ? (
            <Field label="4-digit PIN" value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad" maxLength={4} placeholder="••••" />
          ) : (
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Enter password" />
          )}

          <Btn
            title={busy ? 'Please wait…' : isSignUp ? 'Create Account' : 'Sign In'}
            color={C.pink}
            onPress={submit}
            disabled={busy}
            style={{ marginTop: 4 }}
          />

          <TouchableOpacity onPress={() => { setIsSignUp(!isSignUp); setErr(null); }} style={{ marginTop: 12 }}>
            <Text style={{ textAlign: 'center', color: C.grey, fontSize: 12.5 }}>
              {isSignUp ? 'Already have an account? ' : 'No account yet? '}
              <Text style={{ color: C.pinkDark, fontWeight: '700' }}>{isSignUp ? 'Sign in' : 'Create one'}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}