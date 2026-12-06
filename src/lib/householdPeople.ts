import "server-only";

import { db } from "@/lib/db";
import { MANAGER_ROLES, toRole, type Role } from "@/lib/constants";
import type { Prisma } from "@/generated/prisma/client";
import { startingHabitLook, toHabitLook, type HabitLook } from "@/lib/habits/habitLook";
import { PERSON_SELECT, toPersonInfo, type PersonInfo } from "@/lib/personInfo";

// The one rule for "the family": every active person who is not a shared
// device login (the wall tablet). Habit participants, the habit pickers and
// the vision boards all ask here, so a new kind of login only has to be
// decided once. No auth: the page or action calling it has already guarded.

/** The `User` filter for a household person: not deactivated, not a device. Query it only through this file. */
export const HOUSEHOLD_PERSON_WHERE = { deactivatedAt: null, role: { not: "device" } } satisfies Prisma.UserWhereInput;

/** A household person, as a list needs them. */
export type HouseholdPerson = { id: string; displayName: string; avatarColor: string };

/** The household order: placed people by `familyOrder`, then the unplaced by oldest profile. */
const HOUSEHOLD_ORDER_BY = [
  { familyOrder: { sort: "asc", nulls: "last" } },
  { createdAt: "asc" },
] satisfies Prisma.UserOrderByWithRelationInput[];

/** Every household person, in the household order (an admin sets it on Manage family). */
export async function loadHouseholdPeople(client: Prisma.TransactionClient = db): Promise<HouseholdPerson[]> {
  return client.user.findMany({
    where: HOUSEHOLD_PERSON_WHERE,
    orderBy: HOUSEHOLD_ORDER_BY,
    select: { id: true, displayName: true, avatarColor: true },
  });
}

/** How many household people there are (no shared device login, no deactivated person). */
export async function countHouseholdPeople(client: Prisma.TransactionClient = db): Promise<number> {
  return client.user.count({ where: HOUSEHOLD_PERSON_WHERE });
}

/** Every household person as the admin UI may see them (no password hash), in the household order. */
export async function loadHouseholdPersonInfos(client: Prisma.TransactionClient = db): Promise<PersonInfo[]> {
  const rows = await client.user.findMany({
    where: HOUSEHOLD_PERSON_WHERE,
    orderBy: HOUSEHOLD_ORDER_BY,
    select: PERSON_SELECT,
  });
  return rows.map(toPersonInfo);
}

/** A household adult (admin or parent), as the morning briefing needs them. */
export type HouseholdAdult = { id: string; displayName: string; role: Role };

/** Every active adult (role admin or parent, never a kid or the device login), in the household order. */
export async function loadHouseholdAdults(client: Prisma.TransactionClient = db): Promise<HouseholdAdult[]> {
  const rows = await client.user.findMany({
    where: { AND: [HOUSEHOLD_PERSON_WHERE, { role: { in: [...MANAGER_ROLES] } }] },
    orderBy: HOUSEHOLD_ORDER_BY,
    select: { id: true, displayName: true, role: true },
  });
  return rows.map((row) => ({ ...row, role: toRole(row.role) }));
}

/** The role of one household person, or null when the id is not one (unknown, deactivated or a device login). */
export async function loadHouseholdPersonRole(personId: string, client: Prisma.TransactionClient = db): Promise<Role | null> {
  const row = await client.user.findFirst({ where: { AND: [HOUSEHOLD_PERSON_WHERE, { id: personId }] }, select: { role: true } });
  return row ? toRole(row.role) : null;
}

/** A household person with their Habits look, for the Habits look settings page. */
export type HouseholdLook = HouseholdPerson & { role: Role; look: HabitLook };

/** Every household person, in the household order, with their role and their saved look repaired (one query). */
export async function loadHouseholdLooks(client: Prisma.TransactionClient = db): Promise<HouseholdLook[]> {
  const rows = await client.user.findMany({
    where: HOUSEHOLD_PERSON_WHERE,
    orderBy: HOUSEHOLD_ORDER_BY,
    select: {
      id: true,
      displayName: true,
      avatarColor: true,
      role: true,
      preferences: { select: { habitLayout: true, habitPictureSize: true, celebrations: true, celebrationSize: true } },
    },
  });
  return rows.map((row) => {
    const role = toRole(row.role);
    return { id: row.id, displayName: row.displayName, avatarColor: row.avatarColor, role, look: toHabitLook(row.preferences, role) };
  });
}

/** One household person's Habits look, repaired. A missing person (unknown, deactivated, a device) gets the adult starting look. */
export async function loadHouseholdPersonLook(personId: string, client: Prisma.TransactionClient = db): Promise<HabitLook> {
  const row = await client.user.findFirst({
    where: { AND: [HOUSEHOLD_PERSON_WHERE, { id: personId }] },
    select: { role: true, preferences: { select: { habitLayout: true, habitPictureSize: true, celebrations: true, celebrationSize: true } } },
  });
  if (!row) return startingHabitLook("parent");
  return toHabitLook(row.preferences, toRole(row.role));
}
