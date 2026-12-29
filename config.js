// Public values only. Never put a secret or service_role key here.
const sb = window.supabase.createClient('https://dhqyjuhwvjxlrujbdlvu.supabase.co','sb_publishable_1-paifs2nJsrOvCBWRDl3Q_WsK0Gh_l', {auth:{flowType:'pkce'}});
const h = React.createElement;
// Registered immediately so a password-reset link is never missed
const authState = { recovery:false };
sb.auth.onAuthStateChange(event => {
  if (event === 'PASSWORD_RECOVERY') { authState.recovery = true; location.hash = 'profile'; dispatchEvent(new Event('recovery')); }
});
