// Every "thing that changes data" (borrow, return, approve, ...) lives here.
// Ported from the Dart dialogs/dashboard and adapted to SENTINA_ERD (ids are numbers).
import { TABLES, getRow, insertRow, updateRow } from './db';
import {
  addDays, clamp,
  durationDays,
  formatShortDate, isBrokenText, isOverdueNow, remainingToReturn,
} from './rules';
import { supabase } from './supabase';

// userId = a users.id number, OR role = everyone with that role in the lab
const notify = ({ userId = null, role = null, labId, title, message }) =>
  insertRow(TABLES.notifications, { targetUserId: userId, targetRole: role, labId, title, message, isRead: false, createdAt: new Date() });

const audit = (actor, labId, actionType, summary) =>
  insertRow(TABLES.audit, { actorId: actor.id, labId, actionType, summary, createdAt: new Date() });

const cut = (s, n) => (s == null ? s : String(s).slice(0, n)); // return_condition is varchar(100)

async function notifyWaitlist(eq, available) {
  if (available <= 0) return;
  const { data, error } = await supabase
    .from(TABLES.waitlist).select('*').eq('equipment_id', eq.id).eq('notified', false);
  if (error) throw new Error(error.message);
  for (const w of data || []) {
    await updateRow(TABLES.waitlist, w.id, { notified: true });
    await notify({
      userId: w.user_id, labId: eq.labId, title: 'Waitlist Ready',
      message: `${eq.name} (${eq.modelCode}) now has ${available} available.`,
    });
  }
}

export async function joinWaitlist({ user, equipment, quantity = 1 }) {
  const { data } = await supabase.from(TABLES.waitlist).select('id')
    .eq('equipment_id', equipment.id).eq('user_id', user.id).eq('notified', false);
  if (data && data.length) return;
  const qty = clamp(quantity, 1, 3);
  await insertRow(TABLES.waitlist, {
    userId: user.id, equipmentId: equipment.id, labId: equipment.labId, requestedQuantity: qty, notified: false, createdAt: new Date(),
  });
  await audit(user, equipment.labId, 'WAITLIST', `${user.fullName} waitlisted ${qty}x ${equipment.name} (${equipment.modelCode}).`);
}

export async function submitBorrow({ user, equipment, quantity, days, mode, startDate, professor, purpose }) {
  const eq = await getRow(TABLES.equipment, equipment.id);
  if (quantity > eq.availableStock) throw new Error(`Only ${eq.availableStock} unit(s) available for ${eq.name}.`);

  const dueDate = addDays(startDate, days);
  const requiresWaiver = user.role === 'Student';
  await insertRow(TABLES.borrows, {
    borrowerId: user.id, professorId: professor ? professor.id : null,
    equipmentId: eq.id, labId: user.labId, quantity,
    returnedQuantity: 0, pendingReturnQuantity: 0,
    borrowDate: startDate, dueDate, purpose, requestMode: mode,
    waiverStatus: requiresWaiver ? 'Pending Prof Waiver' : 'Not Required',
    paymentWaiverStatus: 'None', labPermitted: false,
    status: mode === 'Reserved' ? 'Reserved' : 'Pending',
  });

  const avail = clamp(eq.availableStock - quantity, 0, eq.totalStock);
  await updateRow(TABLES.equipment, eq.id, {
    availableStock: avail,
    borrowedStock: clamp(eq.borrowedStock + quantity, 0, eq.totalStock),
    status: avail === 0 ? 'On Loan' : eq.status,
  });

  if (requiresWaiver && professor) {
    await notify({
      userId: professor.id, role: 'Faculty', labId: user.labId, title: 'Waiver Request',
      message: `${user.fullName} requested ${quantity} x ${eq.name} (${mode}, ${days} d) for ${purpose}.`,
    });
  } else {
    await notify({
      role: 'Lab Technician', labId: user.labId, title: 'Borrow / Reservation Request',
      message: `${user.fullName} submitted ${quantity} x ${eq.name} (${mode}, date ${formatShortDate(startDate)}).`,
    });
  }
  await audit(user, user.labId, mode === 'Reserved' ? 'RESERVE' : 'BORROW',
    `${user.fullName} (${user.role}) requested ${quantity} x ${eq.name} [${mode}, ${formatShortDate(startDate)} to ${formatShortDate(dueDate)}] for ${purpose}.`);
}

export async function submitReturn({ user, record, quantity, condition, remarks }) {
  const returnDate = new Date();
  const wasLate = returnDate > new Date(record.dueDate);
  const claimed = cut(remarks.trim() ? `${condition} (${remarks.trim()})` : condition, 100);
  await updateRow(TABLES.borrows, record.id, {
    pendingReturnQuantity: quantity, returnDate, returnCondition: claimed, status: 'On Hold',
  });
  await notify({
    role: 'Lab Technician', labId: record.labId, title: 'Return On Hold for Inspection',
    message: `${record.borrowerName} submitted return for ${quantity} x ${record.equipmentName} (${record.modelCode}) — Claimed: ${claimed}. Please inspect.`,
  });
  await audit(user, record.labId, wasLate ? 'DELINQUENCY' : 'RETURN_HOLD',
    `${record.borrowerName} submitted return of ${quantity} x ${record.equipmentName} (${record.modelCode}) on ${formatShortDate(returnDate)} [On Hold — Claimed: ${claimed}]${wasLate ? ' [LATE RETURN]' : ''}.`);
}

export async function approveWaiver({ prof, record }) {
  await updateRow(TABLES.borrows, record.id, { waiverStatus: 'Approved', status: 'Pending Lab Permit', professorConfirmedBy: prof.id });
  await notify({
    userId: record.borrowerPk, labId: record.labId, title: 'Professor Waiver Approved',
    message: `Prof. ${prof.fullName} approved your waiver for ${record.quantity} x ${record.equipmentName}. Now awaiting Lab Technician permit.`,
  });
  await notify({
    role: 'Lab Technician', labId: record.labId, title: 'Request Ready for Lab Permit',
    message: `${record.borrowerName} (${record.quantity} x ${record.equipmentName}) has an approved waiver from Prof. ${prof.fullName} and awaits lab permit.`,
  });
  await audit(prof, record.labId, 'WAIVER',
    `Approved waiver for ${record.borrowerName} (${record.quantity}x ${record.equipmentName}, ${durationDays(record)}d).`);
}

export async function declineWaiver({ prof, record }) {
  await updateRow(TABLES.borrows, record.id, { waiverStatus: 'Declined', status: 'Waiver Declined' });
  const eq = await getRow(TABLES.equipment, record.equipmentId).catch(() => null);
  if (eq) {
    const avail = clamp(eq.availableStock + record.quantity, 0, eq.totalStock);
    await updateRow(TABLES.equipment, eq.id, {
      availableStock: avail,
      borrowedStock: clamp(eq.borrowedStock - record.quantity, 0, eq.totalStock),
      status: avail > 0 ? 'Available' : eq.status,
    });
    await notifyWaitlist(eq, avail);
  }
  await notify({
    userId: record.borrowerPk, labId: record.labId, title: 'Professor Waiver Declined',
    message: `Prof. ${prof.fullName} declined your waiver for ${record.quantity} x ${record.equipmentName}. Reserved stock was released.`,
  });
  await audit(prof, record.labId, 'WAIVER',
    `Declined waiver for ${record.borrowerName} (${record.quantity}x ${record.equipmentName}); stock restored.`);
}

export async function permitBorrow({ tech, rec }) {
  const who = `Ms./Mr. ${tech.fullName}`;
  await updateRow(TABLES.borrows, rec.id, { labPermitted: true, status: 'Borrowed' });
  await notify({
    userId: rec.borrowerPk, labId: rec.labId, title: 'Request Approved',
    message: `Approved by ${who} for ${rec.quantity}x ${rec.equipmentName} (${rec.modelCode}) • Due ${formatShortDate(rec.dueDate)}.`,
  });
  await audit(tech, rec.labId, 'PERMIT',
    `Approved by ${who}: ${rec.quantity}x ${rec.equipmentName} for ${rec.borrowerName} (${rec.requestMode}, Due ${formatShortDate(rec.dueDate)}).`);
}

// Lab tech says the returned item is fine -> stock goes back.
export async function verifyReturn({ tech, rec, condition, note = '' }) {
  const wasLate = isOverdueNow(rec);
  const qty = rec.pendingReturnQuantity > 0 ? rec.pendingReturnQuantity
    : (remainingToReturn(rec) > 0 ? remainingToReturn(rec) : rec.quantity);
  const declared = (rec.returnCondition && rec.returnCondition.trim()) || 'Good / Intact';
  const discrepancy = declared.toLowerCase() !== condition.toLowerCase();
  const returned = clamp((rec.returnedQuantity || 0) + qty, 0, rec.quantity);
  const status = returned >= rec.quantity ? 'Returned' : 'Partially Returned';

  await updateRow(TABLES.borrows, rec.id, {
    returnedQuantity: returned, pendingReturnQuantity: 0, returnDate: new Date(),
    returnCondition: cut(condition, 100), techNote: note || rec.techNote || null, status,
  });

  const eq = await getRow(TABLES.equipment, rec.equipmentId).catch(() => null);
  if (eq) {
    const borrowed = clamp(eq.borrowedStock - qty, 0, eq.totalStock);
    const avail = clamp(eq.totalStock - borrowed - eq.brokenStock, 0, eq.totalStock);
    let cond = eq.conditionStatus;
    if (!isBrokenText(cond) && eq.brokenStock === 0) {
      cond = condition.toLowerCase().includes('clean') ? 'Needs Cleaning' : 'Good / Ready';
    }
    await updateRow(TABLES.equipment, eq.id, {
      borrowedStock: borrowed, availableStock: avail, conditionStatus: cond,
      status: avail > 0 ? 'Available' : 'Unavailable',
    });
    await notifyWaitlist(eq, avail);
  }

  const noteSuffix = note ? ` • Lab Technician Note: ${note}` : '';
  await notify({
    userId: rec.borrowerPk, labId: rec.labId, title: `Return Verified: ${status}`,
    message: `${tech.fullName} verified your return of ${qty} x ${rec.equipmentName} as "${condition}"${noteSuffix}.`,
  });
  await audit(tech, rec.labId, wasLate ? 'DELINQUENCY' : 'RETURN',
    `${tech.fullName} approved return of ${qty} x ${rec.equipmentName} from ${rec.borrowerName} as "${status}" (${condition}${discrepancy ? ', Claimed: ' + declared : ''})${noteSuffix}.`);
}

// Lab tech found damage -> item is marked broken and borrower must pay.
export async function flagReturn({ tech, rec, inspected, note = '' }) {
  const declared = (rec.returnCondition && rec.returnCondition.trim()) || 'Good / Intact';
  const techNote = note || 'Broken / Damage';
  const qty = rec.pendingReturnQuantity > 0 ? rec.pendingReturnQuantity : remainingToReturn(rec);

  const eq = await getRow(TABLES.equipment, rec.equipmentId).catch(() => null);
  if (eq) {
    const broken = clamp(eq.brokenStock + qty, 0, eq.totalStock);
    const borrowed = clamp(eq.borrowedStock - qty, 0, eq.totalStock);
    const avail = clamp(eq.totalStock - borrowed - broken, 0, eq.totalStock);
    await updateRow(TABLES.equipment, eq.id, {
      brokenStock: broken, borrowedStock: borrowed, availableStock: avail,
      conditionStatus: 'Broken / Damaged', status: avail <= 0 ? 'Unavailable' : eq.status,
    });
  }
  await updateRow(TABLES.borrows, rec.id, {
    status: 'Requires payment', returnCondition: cut(inspected, 100), techNote,
    returnedQuantity: clamp((rec.returnedQuantity || 0) + qty, 0, rec.quantity), pendingReturnQuantity: 0,
  });
  await notify({
    userId: rec.borrowerPk, labId: rec.labId, title: 'Return Inspection: Requires payment',
    message: `${tech.fullName} inspected ${rec.quantity}x ${rec.equipmentName} (${rec.modelCode}) — Claimed: ${declared}, Inspected: ${inspected} (Lab Technician Note: ${techNote}).`,
  });
  await audit(tech, rec.labId, 'CONDITION_ALERT',
    `${tech.fullName} set ${rec.borrowerName}'s ${rec.equipmentName} return to "Requires payment" (Claimed: ${declared}, Found: ${inspected}) • Lab Technician Note: ${techNote}.`);
}

// SIMPLIFIED: the original multi-step payment-waiver flow is not ported yet.
export async function settlePayment({ tech, rec }) {
  await updateRow(TABLES.borrows, rec.id, { status: 'Returned', paymentWaiverStatus: 'Student Payment Confirmed', paymentWaiverUpdatedAt: new Date() });
  await notify({
    userId: rec.borrowerPk, labId: rec.labId, title: 'Payment Confirmed',
    message: `${tech.fullName} confirmed your payment for ${rec.equipmentName}. Record closed.`,
  });
  await audit(tech, rec.labId, 'PAYMENT_CONFIRMED',
    `${tech.fullName} confirmed payment from ${rec.borrowerName} for ${rec.equipmentName}.`);
}

export async function markNotificationsRead(ids) {
  if (!ids.length) return;
  const { error } = await supabase.from(TABLES.notifications).update({ is_read: true }).in('id', ids);
  if (error) throw new Error(error.message);
}

// Lab Technician: change an item's condition label (Good / Ready, Needs Cleaning, Broken / Damaged).
export async function setEquipmentCondition({ tech, eq, condition }) {
  await updateRow(TABLES.equipment, eq.id, { conditionStatus: condition });
  await audit(tech, eq.labId, 'CONDITION',
    `${tech.fullName} set ${eq.name} (${eq.modelCode}) condition to "${condition}".`);
}

// Lab Technician: switch an item on/off for borrowing (availability_override).
export async function setEquipmentAvailability({ tech, eq, available }) {
  await updateRow(TABLES.equipment, eq.id, {
    availabilityOverride: available,
    status: available ? 'Available' : 'Unavailable',
  });
  await audit(tech, eq.labId, 'CONDITION',
    `${tech.fullName} marked ${eq.name} (${eq.modelCode}) as ${available ? 'Available' : 'Unavailable'}.`);
}
