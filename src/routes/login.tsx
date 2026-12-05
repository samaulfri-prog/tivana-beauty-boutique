import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import tivanaLogo from "@/assets/tivana-logo.png";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    next: typeof search["next"] === "string" ? search["next"] : "/",
  }),
  head: () => ({
    meta: [
      { title: "Connexion sécurisée | Tivana Beauty Hub" },
      { name: "description", content: "Connectez-vous pour autoriser un assistant à consulter le catalogue Tivana." },
      { property: "og:title", content: "Connexion sécurisée | Tivana Beauty Hub" },
      { property: "og:description", content: "Connectez-vous pour autoriser un assistant à consulter le catalogue Tivana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { next: requestedNext } = Route.useSearch();
  const next = oauthReturnPath(requestedNext);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void router.history.replace(next);
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [next, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setBusy(false);
      setError("Adresse e-mail ou mot de passe incorrect.");
      return;
    }
    await router.history.replace(next);
  }

  return (
    <section className="container-tivana flex min-h-[65vh] items-center justify-center py-16 md:py-24">
      <div className="w-full max-w-md rounded-md border border-border bg-card p-6 shadow-sm md:p-9">
        <div className="mb-8 flex justify-center">
          <img src={tivanaLogo} alt="Tivana" className="h-12 w-auto object-contain" />
        </div>
        <div className="mb-7 text-center">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Accès sécurisé</p>
          <h1 className="font-serif text-3xl font-medium text-foreground">Connexion à Tivana</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Connectez-vous pour examiner la demande de votre assistant.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">Adresse e-mail</label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">Mot de passe</label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Connexion…" : "Se connecter"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
          Une connexion est nécessaire pour autoriser l’accès au catalogue.
        </p>
        <div className="mt-5 text-center">
          <Link to="/" className="text-sm text-primary underline-offset-4 hover:underline">
            Retourner à la boutique
          </Link>
        </div>
      </div>
    </section>
  );
}