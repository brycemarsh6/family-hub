// The words for the wall tablet's Permissions card and its PIN pad prompts
// (mission 113). A proposal until Bryce confirms the wording; every word is in
// this one object so changing them is one file.

export const TABLET_PERMISSIONS_WORDS = {
  section: "Permissions",
  customizeLabel: "Ask for a parent PIN to customize",
  customizeOff: "Off: anyone at the tablet can change its dashboard.",
  customizeOn: "On: the tablet asks for the PIN before Customize opens. Phones are never asked.",
  noPinHint: "Set a parent PIN first. It's the same PIN Rewards uses.",
  noPinHintTablet: "Set a parent PIN first: Settings, then Rewards, then Set PIN.",
  lockedTitle: "Locked",
  lockedSub: "A parent enters the PIN to change these.",
  unlockLabel: "Unlock",
  permissionsPinPrompt: "A parent enters the PIN to change permissions.",
  customizePinPrompt: "A parent enters the PIN to customize the dashboard.",
  needsPinFirst: "Set a parent PIN first, then turn this on.",
  notAllowed: "Only parents, admins and the wall tablet can change this.",
  switchRefusal: "Pick on or off.",
  saveError: "Couldn't save the permission. Check your connection and try again.",
} as const;
