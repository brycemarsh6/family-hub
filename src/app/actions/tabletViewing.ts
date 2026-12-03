"use server";

// Sets or clears the wall tablet's "who's viewing" lens (mission 114). It is
// a cookie, not a sign-in: the login stays the Tablet. The action checks the
// login itself (a Server Action is a public POST), accepts only a person who
// currently has a face, and never throws. The rules are in
// src/lib/tabletLens.ts; the read is src/lib/tabletLensRead.ts.

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { getVerifiedUser } from "@/lib/dal";
import { TABLET_VIEWING_COOKIE, TABLET_VIEWING_MAX_AGE_SECONDS } from "@/lib/tabletLens";
import { TABLET_FACES_WORDS } from "@/lib/tabletFaces";
import { loadTabletFaceList } from "@/lib/tabletLensRead";
import { tabletMayChooseViewer } from "@/lib/tabletRules";

/** `null` goes back to Everyone; a person's id becomes the lens if that person has a face. */
export async function setTabletViewing(personId: unknown): Promise<{ error?: string }> {
  const user = await getVerifiedUser();
  if (!user || !tabletMayChooseViewer(user.role)) return { error: TABLET_FACES_WORDS.notAllowed };
  if (personId !== null && typeof personId !== "string") return { error: TABLET_FACES_WORDS.saveError };

  try {
    const cookieStore = await cookies();
    if (personId === null) {
      cookieStore.delete(TABLET_VIEWING_COOKIE);
    } else {
      if (!(await loadTabletFaceList()).some((person) => person.id === personId)) return { error: TABLET_FACES_WORDS.saveError };
      cookieStore.set(TABLET_VIEWING_COOKIE, personId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: TABLET_VIEWING_MAX_AGE_SECONDS,
        path: "/",
      });
    }
  } catch {
    console.error("Tablet viewing change failed");
    return { error: TABLET_FACES_WORDS.saveError };
  }
  revalidatePath("/", "layout");
  return {};
}
