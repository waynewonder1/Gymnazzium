// Features that are built but not switched on yet. Flip to true to put one live.
export const FEATURES = {
  // The new Progress tab: Overview (week, calendar, records, recent workouts), Exercises, and
  // Body & photos (body weight + private progress photos). false = the classic Progress page
  // (lift and run charts only).
  newProgress: true,
  // AI body check (Premium): body-fat range + food and training tips from progress photos.
  // Also needs the body_checks table, the body-check Edge Function deployed and its
  // ANTHROPIC_API_KEY secret (that's when billing starts). Admins can preview it while false.
  bodyCheck: false,
};
