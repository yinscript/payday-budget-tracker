import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { toISO } from "@/lib/format";
import { remainingOf } from "@/lib/payments";
import { isRecurring, nextDueDate } from "@/lib/recurrence";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeJoinCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = "";
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return code;
}

// Bills and categories someone created while on their own move into the
// household they just joined, so nothing they already tracked disappears.
async function adoptPersonalRecords(admin, userId, householdId) {
  try {
    await admin.entities.Bill.updateMany(
      { created_by_id: userId },
      { $set: { household_id: householdId } },
    );
    await admin.entities.Category.updateMany(
      { created_by_id: userId },
      { $set: { household_id: householdId } },
    );
  } catch {
    // A failed move must not block the household itself.
  }
}

export const createHousehold = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ name: z.string().trim().min(1).max(60) }))
  .handler(async ({ data, context }) => {
    const userId = context.user.id;
    const admin = context.getBase44().asServiceRole;

    const household = await context.getBase44().entities.Household.create({
      name: data.name,
      join_code: makeJoinCode(),
      members: [userId],
    });

    await admin.entities.User.update(userId, {
      household_id: household.id,
      household_name: household.name,
    });
    await adoptPersonalRecords(admin, userId, household.id);

    return { ok: true, household };
  });

export const joinHousehold = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ code: z.string().trim().min(4).max(12) }))
  .handler(async ({ data, context }) => {
    const userId = context.user.id;
    const admin = context.getBase44().asServiceRole;

    const page = await admin.entities.Household.filter(
      { join_code: data.code.toUpperCase() },
      { limit: 1 },
    );
    const household = page?.items?.[0];
    if (!household) return { ok: false, error: "That code doesn't match a household." };

    const members = Array.from(new Set([...(household.members || []), userId]));
    await admin.entities.Household.update(household.id, { members });
    await admin.entities.User.update(userId, {
      household_id: household.id,
      household_name: household.name,
    });
    await adoptPersonalRecords(admin, userId, household.id);

    return { ok: true, household: { ...household, members } };
  });

export const leaveHousehold = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const userId = context.user.id;
    const householdId = context.user.household_id;
    const admin = context.getBase44().asServiceRole;

    await admin.entities.User.update(userId, { household_id: userId, household_name: "" });

    if (householdId && householdId !== userId) {
      // Their own records come back out with them; the household keeps the rest.
      await admin.entities.Bill.updateMany(
        { created_by_id: userId, household_id: householdId },
        { $set: { household_id: userId } },
      );
      await admin.entities.Category.updateMany(
        { created_by_id: userId, household_id: householdId },
        { $set: { household_id: userId } },
      );
      const household = await admin.entities.Household.get(householdId).catch(() => null);
      if (household) {
        const members = (household.members || []).filter((id) => id !== userId);
        await admin.entities.Household.update(householdId, { members });
      }
    }

    return { ok: true };
  });

// Marking a bill paid also queues the next occurrence of a repeating expense,
// so it lands in the right upcoming list without anyone re-typing it.
async function queueNextOccurrence(base, bill, user) {
  if (!isRecurring(bill)) return null;
  const nextDate = nextDueDate(bill.due_date, bill.recurrence, user);
  if (!nextDate) return null;

  const existing = await base.entities.Bill.filter({ due_date: nextDate, title: bill.title }, { limit: 5 });
  const alreadyThere = (existing?.items ?? []).some(
    (item) => (item.household_id || "") === (bill.household_id || ""),
  );
  if (alreadyThere) return null;

  return base.entities.Bill.create({
    title: bill.title,
    amount: bill.amount,
    category: bill.category || "",
    due_date: nextDate,
    status: "unpaid",
    reminder_days: bill.reminder_days ?? 3,
    notes: bill.notes || "",
    recurrence: bill.recurrence,
    household_id: bill.household_id || "",
    list_id: bill.list_id || "",
  });
}

// Partial payments: every payment is kept on the bill, and the status follows
// from how much of the amount those payments cover.
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

function paymentsOf(bill) {
  return Array.isArray(bill?.payments) ? bill.payments : [];
}

function settleFields(bill, payments) {
  const amount = Number(bill.amount) || 0;
  const paid = round2(payments.reduce((total, item) => total + (Number(item.amount) || 0), 0));
  const settled = paid >= amount - 0.005;
  const lastDate = payments.length ? payments[payments.length - 1].date : "";
  return {
    payments,
    paid_amount: paid,
    status: settled ? "paid" : paid > 0 ? "partial" : "unpaid",
    paid_date: settled ? lastDate || toISO(new Date()) : "",
  };
}

function paymentEntry(amount, date, note) {
  return { id: crypto.randomUUID(), amount: round2(amount), date, note: note || "" };
}

export const setBillStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), paid: z.boolean() }))
  .handler(async ({ data, context }) => {
    const base = context.getBase44();
    const bill = await base.entities.Bill.get(data.id);

    // Reopening clears the payments: the bill is owed in full again.
    if (!data.paid) {
      await base.entities.Bill.update(data.id, { status: "unpaid", paid_amount: 0, paid_date: "", payments: [] });
      return { ok: true, next: null };
    }

    const left = remainingOf(bill);
    if (left <= 0) return { ok: true, next: null };

    const today = toISO(new Date());
    const fields = settleFields(bill, [...paymentsOf(bill), paymentEntry(left, today, "Settled in full")]);
    await base.entities.Bill.update(data.id, fields);

    const next = bill.status !== "paid" ? await queueNextOccurrence(base, { ...bill, ...fields }, context.user) : null;
    return { ok: true, next };
  });

// Record any amount toward a bill; the balance and status update themselves.
export const addBillPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      amount: z.number().positive().max(1000000000),
      date: z.string().min(8).max(10),
      note: z.string().trim().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base = context.getBase44();
    const bill = await base.entities.Bill.get(data.id);
    if (bill.status === "paid") return { ok: false, error: "This bill is already settled." };

    const fields = settleFields(bill, [...paymentsOf(bill), paymentEntry(data.amount, data.date, data.note)]);
    await base.entities.Bill.update(bill.id, fields);

    const next =
      fields.status === "paid" ? await queueNextOccurrence(base, { ...bill, ...fields }, context.user) : null;
    return { ok: true, remaining: Math.max(0, round2((Number(bill.amount) || 0) - fields.paid_amount)), next };
  });

// Undo a payment that was recorded by mistake.
export const removeBillPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), paymentId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const base = context.getBase44();
    const bill = await base.entities.Bill.get(data.id);
    const payments = paymentsOf(bill).filter((item) => item.id !== data.paymentId);
    await base.entities.Bill.update(bill.id, settleFields(bill, payments));
    return { ok: true };
  });

// Settle several bills at once, from a multi-select or a filtered list.
export const markBillsPaid = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().min(1)).max(60) }))
  .handler(async ({ data, context }) => {
    const base = context.getBase44();
    const today = toISO(new Date());

    const open = [];
    for (const id of Array.from(new Set(data.ids))) {
      const bill = await base.entities.Bill.get(id).catch(() => null);
      if (bill && bill.status !== "paid") open.push(bill);
    }
    if (!open.length) return { ok: true, paid: 0 };

    // Whatever is still owed becomes a final payment, so the history explains
    // the whole amount even when part of it was paid earlier.
    const settle = (bill) => {
      const left = remainingOf(bill);
      const payments = left > 0 ? [...paymentsOf(bill), paymentEntry(left, today, "Settled in full")] : paymentsOf(bill);
      return { id: bill.id, ...settleFields(bill, payments) };
    };

    const plain = open.filter((bill) => !isRecurring(bill));
    if (plain.length) {
      await base.entities.Bill.bulkUpdate(plain.map(settle));
    }

    for (const bill of open.filter(isRecurring)) {
      const { id: _ignored, ...fields } = settle(bill);
      await base.entities.Bill.update(bill.id, fields);
      await queueNextOccurrence(base, { ...bill, ...fields }, context.user);
    }

    return { ok: true, paid: open.length };
  });