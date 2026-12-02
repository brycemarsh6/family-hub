import "server-only";

import { cookies } from "next/headers";

import type { VerifiedUser } from "@/lib/dal";
import { loadHouseholdPeople, type HouseholdPerson } from "@/lib/householdPeople";
import { lensFromCookie, TABLET_VIEWING_COOKIE, type LensPerson } from "@/lib/tabletLens";
import { facesFor } from "@/lib/tabletFaces";
import { tabletMayChooseViewer } from "@/lib/tabletRules";
import { loadTabletFaces } from "@/lib/tabletSettingsRead";

// The one server read of the tablet lens (mission 114). The cookie holds a
// person id and is re-checked against the database on every read, so a
// deactivated or newly hidden person stops being a lens at once.

/** The one read of who has a face: active household people minus the hidden ones. */
export async function loadTabletFaceList(): Promise<HouseholdPerson[]> {
  const [people, { hiddenFaceIds }] = await Promise.all([loadHouseholdPeople(), loadTabletFaces()]);
  return facesFor(people, hiddenFaceIds);
}

/** The person the tablet is showing, or null. No database read unless the login is the Tablet and the cookie exists. */
export async function readTabletLens(user: VerifiedUser): Promise<LensPerson | null> {
  if (!tabletMayChooseViewer(user.role)) return null;
  const value = (await cookies()).get(TABLET_VIEWING_COOKIE)?.value;
  if (!value) return null;
  return lensFromCookie(user.role, value, await loadTabletFaceList());
}

/** The faces and who is selected, for the chrome. Null for any login but the Tablet. */
export async function loadTabletFacesFor(user: VerifiedUser): Promise<{ faces: HouseholdPerson[]; viewingId: string | null } | null> {
  if (!tabletMayChooseViewer(user.role)) return null;
  const faces = await loadTabletFaceList();
  const value = (await cookies()).get(TABLET_VIEWING_COOKIE)?.value;
  return { faces, viewingId: lensFromCookie(user.role, value, faces)?.id ?? null };
}
