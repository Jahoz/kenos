// The page's environment (Vite): the ether's address and its publishable
// key, when there is one — absent, the page speaks to the demo.

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}
