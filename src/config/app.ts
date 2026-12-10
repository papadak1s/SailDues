// How this copy of the app was built.
//
// Demo (the default): the administrator password is the public one from the README, so testers can
// try the app. Used by `npx expo start`, the web demo and the "preview" APK.
//
// Production (EXPO_PUBLIC_DEMO=false, set by the "production" profile in eas.json): at the first
// login the administrator must choose their own password before anything else opens, so a club
// can never keep using the public password by mistake.
export const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO !== 'false';
