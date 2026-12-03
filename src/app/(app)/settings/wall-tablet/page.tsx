import { redirect } from "next/navigation";

import { BackLink } from "@/components/BackLink";
import { StartPageSetting } from "@/components/StartPageSetting";
import { TabletPermissionsSetting } from "@/components/TabletPermissionsSetting";
import { TabletCelebrationsSetting } from "@/components/TabletCelebrationsSetting";
import { TabletFacesSetting } from "@/components/TabletFacesSetting";
import { WallTabletSettings } from "@/components/WallTabletSettings";
import { loadHouseholdPeople } from "@/lib/householdPeople";
import { MANAGER_ROLES } from "@/lib/constants";
import { requireVerifiedUser } from "@/lib/dal";
import { NARROW_PAGE_CLASSES } from "@/lib/gridClasses";
import { SCREENSAVER_WORDS } from "@/lib/screensaver";
import { canSetRewardPin } from "@/lib/rewards/access";
import { loadPinStatus } from "@/lib/rewardSettingsRead";
import { loadScreensaverSettings } from "@/lib/screensaverRead";
import { countSlideshowPhotos } from "@/lib/slideshowRead";
import { loadTabletCelebrations } from "@/lib/tabletCelebrationsRead";
import { loadTabletStartPage } from "@/lib/startPageRead";
import { hiddenAmong } from "@/lib/tabletFaces";
import { tabletMayChangeWallTablet } from "@/lib/tabletRules";
import { tabletPermissionsGate } from "@/lib/tabletGates";
import { loadTabletFaces, loadTabletPermissions } from "@/lib/tabletSettingsRead";

// Reads the session, so it can never be cached.
export const dynamic = "force-dynamic";

/**
 * Parents, admins and the wall tablet itself: how the screensaver behaves and
 * where a tap on it goes. A kid is sent to `/` (`tabletMayChangeWallTablet`
 * is the tablet's gate), and the save actions check the login again. The
 * tablet gets no link to Slideshow photos (that page stays parents and admins
 * only), so it is not sent the count. The Permissions section at the bottom
 * (mission 113) shows when `tabletPermissionsGate` is not "no". Who's viewing (mission 114, the
 * faces on the tablet) shows to everyone the page admits. A short page: all of it, BackLink and
 * title included, sits inside NARROW_PAGE_CLASSES.
 */
export default async function WallTabletPage() {
  const user = await requireVerifiedUser();
  const canManagePhotos = MANAGER_ROLES.includes(user.role);
  if (!canManagePhotos && !tabletMayChangeWallTablet(user.role)) redirect("/");
  const [settings, photoCount, startPage, celebrations, permissions, pinStatus, people, faces] = await Promise.all([
    loadScreensaverSettings(),
    canManagePhotos ? countSlideshowPhotos() : 0,
    loadTabletStartPage(),
    loadTabletCelebrations(),
    loadTabletPermissions(),
    loadPinStatus(),
    loadHouseholdPeople(),
    loadTabletFaces(),
  ]);
  const permissionsGate = tabletPermissionsGate(user.role, pinStatus.pinSet);

  return (
    <div className="py-2" data-page-width="wide">
      <div className={NARROW_PAGE_CLASSES}>
        <BackLink href="/settings" label="Settings" />

        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{SCREENSAVER_WORDS.title}</h1>
        <p className="mt-2 text-sm text-muted">{SCREENSAVER_WORDS.sub}</p>

        {startPage !== null && <StartPageSetting forTablet startPage={startPage} />}
        {celebrations !== null && <TabletCelebrationsSetting celebrations={celebrations} />}

        <TabletFacesSetting people={people} hiddenIds={hiddenAmong(people, faces.hiddenFaceIds)} />

        <WallTabletSettings initialSettings={settings} photoCount={photoCount} canManagePhotos={canManagePhotos} />

        {permissionsGate !== "no" && (
          <TabletPermissionsSetting
            customizeNeedsPin={permissions.customizeNeedsPin}
            pinSet={pinStatus.pinSet}
            gate={permissionsGate}
            canSetPin={canSetRewardPin(user.role)}
          />
        )}
      </div>
    </div>
  );
}
