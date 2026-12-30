const supabaseUrl = "https://atphyjukjgnnbfbnizyx.supabase.co";
const supabaseKey = "sb_publishable_1mRpCP5-rupEHnhOV3aK1w_lhFwAo6l";

// Route relative /api/* calls to production when running inside the native Capacitor APK
if (window.location.hostname === "localhost" && typeof window.fetch === "function") {
  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (typeof input === "string" && input.startsWith("/api/")) {
      return origFetch(`https://www.arrai.in${input}`, init);
    }
    return origFetch(input, init);
  };
}

if (window.supabase) {
  window.arraiSupabase = window.supabase.createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
    },
  });
}

window.createArraiSupabase = async () => window.arraiSupabase;
window.arraiGetAuthSettings = async () => {
  const response = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } });
  if (!response.ok) throw new Error("Supabase sign-in options could not be loaded.");
  return response.json();
};

const readCachedAuthUser = () => {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
        const parsed = JSON.parse(localStorage.getItem(k) || "null");
        const u = parsed?.user || parsed?.currentSession?.user;
        if (u?.id) {
          return {
            id: u.id,
            sub: u.id,
            email: u.email,
            name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split("@")[0] || "Explorer",
            avatarUrl: u.user_metadata?.avatar_url || u.user_metadata?.picture || "",
          };
        }
      }
    }
    const cached = JSON.parse(localStorage.getItem("arrai_current_user") || "null");
    if (cached?.id) return cached;
  } catch {}
  return null;
};

window.arraiAuth = window.arraiSupabase
  ? Promise.race([
      window.arraiSupabase.auth.getSession().then(async ({ data: sessData }) => {
        let source = sessData?.session?.user || null;
        if (!source) {
          const { data } = await window.arraiSupabase.auth.getUser().catch(() => ({ data: null }));
          source = data?.user || null;
        }
        if (!source) {
          const fallbackUser = readCachedAuthUser();
          if (fallbackUser) return { isAuthenticated: true, user: fallbackUser };
          localStorage.removeItem("arrai_current_user");
          localStorage.removeItem("arrai_master_profile");
          return { isAuthenticated: false, user: null };
        }
        const userObj = {
          id: source.id,
          sub: source.id,
          email: source.email,
          name: source.user_metadata?.full_name || source.user_metadata?.name || source.email?.split("@")[0] || "Explorer",
          avatarUrl: source.user_metadata?.avatar_url || source.user_metadata?.picture || "",
        };
        localStorage.setItem("arrai_current_user", JSON.stringify(userObj));
        return { isAuthenticated: true, user: userObj };
      }),
      new Promise((resolve) =>
        setTimeout(() => {
          const fallbackUser = readCachedAuthUser();
          resolve(fallbackUser ? { isAuthenticated: true, user: fallbackUser } : { isAuthenticated: false, user: null });
        }, 4000)
      ),
    ]).catch(() => {
      const fallbackUser = readCachedAuthUser();
      return fallbackUser ? { isAuthenticated: true, user: fallbackUser } : { isAuthenticated: false, user: null };
    })
  : Promise.resolve({ isAuthenticated: false, user: null });

window.logout = () =>
  window.arraiSupabase?.auth.signOut({ scope: "local" }).then(() => {
    localStorage.removeItem("arrai_current_user");
    localStorage.removeItem("arrai_master_profile");
    window.location.assign("index.html");
  });
