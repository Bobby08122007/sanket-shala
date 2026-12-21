// Sanket Shala — Central Configuration
// Replace with your Supabase Project URL and Anon Public Key from Project Settings -> API
export const SUPABASE_CONFIG = {
  url: 'https://uekycrpeuglcdwrtyauc.supabase.co',
  anonKey: 'sb_publishable_k2XoC2RLqLwZAQz8B55DKA_FKgkWeMu'
};

export const APP_CONFIG = {
  brandName: 'Sanket Shala',
  // Optional Google Web Client ID (xxx.apps.googleusercontent.com) for branded on-site Sign In With Google (uses signInWithIdToken so Google displays Sanket Shala instead of *.supabase.co)
  googleClientId: '',
  defaultLanguage: 'ISL', // 'ISL' (Indian Sign Language) | 'ASL' (American Sign Language)
  supportedLanguages: ['ISL', 'ASL'],
  mediaAssets: {
    // Developer-only 3D mentor GLB paths (users cannot upload/replace avatars)
    femaleMentorGlb: './assets/paru.glb',
    maleMentorGlb: './assets/uday.glb',
    aria3DModelUrl: '',
    ariaVideoBaseUrl: '',
    ariaAudioBaseUrl: ''
  }
};