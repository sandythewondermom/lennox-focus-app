// Supabase connection. Both values are safe to be public: the database's Row Level Security
// only lets a signed-in parent see their own children's data.
// Find them in Supabase: Project Settings -> API Keys (Project URL, and the "publishable" or "anon" key).
// NEVER put the "secret" or "service_role" key here.
window.CLOUD_CONFIG = {
  url: "https://mddlnolfiwsdkuudvagw.supabase.co",
  key: "sb_publishable_aBvQ8raxuFzWfsI2MRf8ZA_FKAdUVHk",
  app: "focus-program"
};
