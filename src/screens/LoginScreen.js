import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Btn, Chips, ErrorBox, Field, Label, Select, LOGIN_THEME as T, TOP_INSET, gradStyle, useWide } from '../components/ui';
import { useApp } from '../context/AppContext';
import { FACULTY_DEPARTMENTS, LABS, ROLES, courseAligned, facultyDeptAligned, usesPin } from '../lib/rules';

function Feature({ icon, title, text }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: 16 }}>
      <Text style={{ fontSize: 18, marginRight: 10 }}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{title}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12.5, marginTop: 2 }}>{text}</Text>
      </View>
    </View>
  );
}

function Tab({ text, on, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1,
      borderColor: on ? T.soft : '#D1D5DB', backgroundColor: on ? T.soft : '#fff', alignItems: 'center', marginRight: 6 }}>
      <Text style={{ fontWeight: '700', fontSize: 13 }}>{on ? '✓  ' : ''}{text}</Text>
    </TouchableOpacity>
  );
}

export default function LoginScreen() {
  const { signIn, signUp, bootError } = useApp();
  const wide = useWide(820);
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

  const brand = (
    <View style={[{ flex: wide ? 1 : undefined, padding: wide ? 28 : 22, borderRadius: 26, justifyContent: 'center', marginBottom: wide ? 0 : 14 }, gradStyle(T.grad)]}>
      <View style={{ width: 54, height: 54, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
        <Text style={{ fontSize: 26 }}>⚗️</Text>
      </View>
      <Text style={{ color: '#fff', fontSize: wide ? 34 : 28, fontWeight: '800' }}>SENTINA</Text>
      <Text style={{ color: '#fff', fontWeight: '700', marginTop: 6 }}>Medical Lab • Computer Lab • Culinary Lab</Text>
      <Text style={{ color: 'rgba(255,255,255,0.9)', marginTop: 8, fontSize: 13.5, lineHeight: 19 }}>
        Centralized laboratory equipment borrowing, reservation scheduling, and live inventory tracking across campus labs.
      </Text>
      {wide && (
        <>
          <Feature icon="📅" title="Urgent & Reserved Borrowing" text="Request immediate lab gear or schedule ahead with the built-in calendar picker." />
          <Feature icon="🗄️" title="Live Stock & Condition Status" text="View available units per equipment, safety guidelines, and real-time lab updates." />
        </>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: T.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 18,
          paddingTop: TOP_INSET,
          paddingBottom: 120,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 1000, flexDirection: wide ? 'row' : 'column' }}>
          {brand}
          <View style={{ flex: wide ? 1 : undefined, backgroundColor: '#fff', borderRadius: 26, padding: wide ? 24 : 20 }}>
            <View style={{ flexDirection: 'row', marginBottom: 16 }}>
              <Tab text="Sign In" on={!isSignUp} onPress={() => { setIsSignUp(false); setErr(null); }} />
              <Tab text="Create Account" on={isSignUp} onPress={() => { setIsSignUp(true); setErr(null); }} />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '800', marginBottom: 12 }}>{isSignUp ? 'Create Sentina Account' : 'Sign in to Sentina'}</Text>
            <ErrorBox text={err || bootError} />
            <View style={{ flexDirection: wide ? 'row' : 'column' }}>
              <View style={{ flex: wide ? 1 : undefined, marginRight: wide ? 8 : 0 }}><Select label="Role" options={ROLES} value={role} onChange={setRole} color={T.main} /></View>
              <View style={{ flex: wide ? 1 : undefined }}><Select label="Laboratory" options={LABS} value={lab} onChange={setLab} color={T.main} /></View>
            </View>

            {isSignUp && (
              <>
                <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Enter your full name" />
                <Field label={idLabel} value={userId} onChangeText={setUserId} autoCapitalize="characters" placeholder="e.g. 2024-00123" />
                {role === 'Student' && (
                  <Field label="Course & Section" value={course} onChangeText={setCourse} placeholder="e.g. BSCS 3A" />
                )}
                {role === 'Faculty' && (<><Label>Department</Label><Chips options={FACULTY_DEPARTMENTS} value={facDept} onChange={setFacDept} color={T.main} /></>)}
              </>
            )}

            <Field label={isSignUp ? 'Email' : 'Email or ID'} value={email} onChangeText={setEmail} autoCapitalize="none" placeholder={isSignUp ? 'name@school.edu' : 'Enter email or user ID'} />
            {pinMode ? (
              <Field label="4-digit PIN" value={pin} onChangeText={setPin} secureTextEntry keyboardType="number-pad" maxLength={4} />
            ) : (
              <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Enter password" />
            )}

            <Btn title={busy ? 'Please wait…' : isSignUp ? 'Create Account' : 'Sign In'} color={T.main} onPress={submit} disabled={busy} />
            <TouchableOpacity onPress={() => { setIsSignUp(!isSignUp); setErr(null); }} style={{ marginTop: 14 }}>
              <Text style={{ textAlign: 'center', color: '#1565C0', fontSize: 13 }}>
                {isSignUp ? 'Already have an account? Sign in' : 'No account yet? Create one'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}