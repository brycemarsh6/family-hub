// Pins access.ts: who sees a shared and a private list, who gets the Private
// switch, what the server accepts for Private, and the shape of the query.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canSeeList,
  canUsePrivate,
  mayChangePrivacy,
  mayRestorePrivate,
  showsPrivateSwitch,
  visibleListsWhere,
  type ListViewer,
} from "./access";
import { dashboardReaders } from "../tabletLens";

const maker: ListViewer = { userId: "u-maker", role: "parent" };
const otherParent: ListViewer = { userId: "u-parent", role: "parent" };
const admin: ListViewer = { userId: "u-admin", role: "admin" };
const kid: ListViewer = { userId: "u-kid", role: "kid" };
const tablet: ListViewer = { userId: "u-tablet", role: "device" };
const everyone = [maker, otherParent, admin, kid, tablet];

const shared = { isPrivate: false, createdById: maker.userId };
const priv = { isPrivate: true, createdById: maker.userId };
const orphanShared = { isPrivate: false, createdById: null };
const orphanPrivate = { isPrivate: true, createdById: null };

test("a shared list is seen by every login", () => {
  for (const viewer of everyone) assert.equal(canSeeList(shared, viewer), true);
  for (const viewer of everyone) assert.equal(canSeeList(orphanShared, viewer), true);
});

test("a private list is seen only by its maker", () => {
  assert.equal(canSeeList(priv, maker), true);
  assert.equal(canSeeList(priv, otherParent), false);
  assert.equal(canSeeList(priv, admin), false);
  assert.equal(canSeeList(priv, kid), false);
  assert.equal(canSeeList(priv, tablet), false);
});

test("a private list with no maker is seen by no one", () => {
  for (const viewer of everyone) assert.equal(canSeeList(orphanPrivate, viewer), false);
});

test("only a parent or an admin may use Private", () => {
  assert.equal(canUsePrivate("parent"), true);
  assert.equal(canUsePrivate("admin"), true);
  assert.equal(canUsePrivate("kid"), false);
  assert.equal(canUsePrivate("device"), false);
  assert.equal(canUsePrivate("anything"), false);
});

test("the Private switch shows on a new list for a parent or admin only", () => {
  assert.equal(showsPrivateSwitch(maker, null), true);
  assert.equal(showsPrivateSwitch(admin, null), true);
  assert.equal(showsPrivateSwitch(kid, null), false);
  assert.equal(showsPrivateSwitch(tablet, null), false);
});

test("the Private switch shows on an existing list only for its maker", () => {
  assert.equal(showsPrivateSwitch(maker, shared), true);
  assert.equal(showsPrivateSwitch(otherParent, shared), false);
  assert.equal(showsPrivateSwitch(admin, shared), false);
  assert.equal(showsPrivateSwitch(maker, priv), true);
  assert.equal(showsPrivateSwitch(maker, orphanShared), false);
});

test("the server accepts Private on a new list only from a parent or admin", () => {
  assert.equal(mayChangePrivacy(maker, null, true), true);
  assert.equal(mayChangePrivacy(admin, null, true), true);
  assert.equal(mayChangePrivacy(kid, null, true), false);
  assert.equal(mayChangePrivacy(tablet, null, true), false);
  for (const viewer of everyone) assert.equal(mayChangePrivacy(viewer, null, false), true);
});

test("the server accepts turning Private on only for the maker, a parent or admin", () => {
  assert.equal(mayChangePrivacy(maker, shared, true), true);
  assert.equal(mayChangePrivacy(otherParent, shared, true), false);
  assert.equal(mayChangePrivacy(admin, shared, true), false);
  assert.equal(mayChangePrivacy(kid, shared, true), false);
  assert.equal(mayChangePrivacy(tablet, shared, true), false);
  assert.equal(mayChangePrivacy(maker, orphanShared, true), false);
});

test("leaving Private as it is, or turning it off, is never refused", () => {
  assert.equal(mayChangePrivacy(maker, priv, true), true);
  assert.equal(mayChangePrivacy(maker, priv, false), true);
  assert.equal(mayChangePrivacy(kid, shared, false), true);
  assert.equal(mayChangePrivacy(kid, shared, false), true);
});

test("a demoted maker may keep a private list private but not newly turn one on", () => {
  const demoted: ListViewer = { userId: maker.userId, role: "kid" };
  assert.equal(mayChangePrivacy(demoted, priv, true), true);
  assert.equal(mayChangePrivacy(demoted, shared, true), false);
});

test("visibleListsWhere is shared lists or the viewer's own private ones", () => {
  assert.deepEqual(visibleListsWhere(kid), {
    OR: [{ isPrivate: false }, { isPrivate: true, createdById: "u-kid" }],
  });
  assert.deepEqual(visibleListsWhere(tablet).OR[1], { isPrivate: true, createdById: "u-tablet" });
});

test("mayRestorePrivate is true only for the maker, a parent or admin", () => {
  assert.equal(mayRestorePrivate(maker, maker.userId), true);
  assert.equal(mayRestorePrivate(admin, admin.userId), true);
});

test("mayRestorePrivate refuses another parent, a kid, the Tablet and a missing maker", () => {
  assert.equal(mayRestorePrivate(otherParent, maker.userId), false);
  assert.equal(mayRestorePrivate(kid, kid.userId), false);
  assert.equal(mayRestorePrivate(tablet, tablet.userId), false);
  for (const viewer of everyone) assert.equal(mayRestorePrivate(viewer, null), false);
});

// The tablet lens (mission 114): a face on the wall tablet never shows a private list.
test("lens: a private list shows for its maker, not through the lens built by dashboardReaders", () => {
  const emily: ListViewer = { userId: "emily", role: "parent" };
  const privateList = { isPrivate: true, createdById: "emily" };
  const sharedList = { isPrivate: false, createdById: "emily" };
  // Positive control: the same list, the same person, no lens.
  assert.equal(canSeeList(privateList, emily), true);
  const lens = dashboardReaders({ userId: "tablet", role: "device", isDevice: true }, { id: "emily", displayName: "Emily", avatarColor: "blue" }).lists;
  assert.equal(canSeeList(privateList, lens), false);
  assert.equal(canSeeList(sharedList, lens), true);
  assert.deepEqual(visibleListsWhere(lens), { OR: [{ isPrivate: false }] });
});

test("lens: the where-clause, run against rows, rejects her private list and keeps a shared one", () => {
  const rows = [
    { id: "p", isPrivate: true, createdById: "emily" },
    { id: "s", isPrivate: false, createdById: "emily" },
  ];
  // The two shapes visibleListsWhere returns: a plain match, or OR branches.
  const matches = (row: Record<string, unknown>, where: Record<string, unknown>): boolean => {
    const branches = (where.OR as Record<string, unknown>[] | undefined) ?? [where];
    return branches.some((branch) => Object.entries(branch).every(([column, value]) => row[column] === value));
  };
  const lens = dashboardReaders({ userId: "tablet", role: "device", isDevice: true }, { id: "emily", displayName: "Emily", avatarColor: "blue" }).lists;
  const emily: ListViewer = { userId: "emily", role: "parent" };
  // Positive control: her own where-clause keeps both.
  assert.deepEqual(rows.filter((row) => matches(row, visibleListsWhere(emily))).map((row) => row.id), ["p", "s"]);
  assert.deepEqual(rows.filter((row) => matches(row, visibleListsWhere(lens))).map((row) => row.id), ["s"]);
});
