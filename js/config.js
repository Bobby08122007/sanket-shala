// Sanket Shala — Central Configuration
// Replace with your Supabase Project URL and Anon Public Key from Project Settings -> API
export const SUPABASE_CONFIG = {
  url: 'https://uekycrpeuglcdwrtyauc.supabase.co',
  anonKey: 'sb_publishable_k2XoC2RLqLwZAQz8B55DKA_FKgkWeMu'
};

export const APP_CONFIG = {
  brandName: 'Sanket Shala',
  defaultLanguage: 'ISL', // 'ISL' (Indian Sign Language) | 'ASL' (American Sign Language)
  supportedLanguages: ['ISL', 'ASL'],
  mediaAssets: {
    // Drop your future 3D model, video clips, and external voice-over audio paths here
    aria3DModelUrl: '',       // e.g. './assets/models/aria.glb'
    ariaVideoBaseUrl: '',     // e.g. './assets/videos/' (expects e.g. ISL_HELLO.mp4)
    ariaAudioBaseUrl: ''      // e.g. './assets/audio/'  (expects e.g. ISL_HELLO.mp3)
  }
};