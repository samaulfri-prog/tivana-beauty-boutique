import { useState } from "react";
import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    authorization_id: typeof search["authorization_id"] === "string" ? search["authorization_id"] : "",
  }),
  loaderDeps: ({ search }) => ({ authorizationId: search.authorization_id }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Missing authorization request.");
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({
        to: "/login",
        search: { next: `${location.pathname}${location.searchStr}` },
      });
    }
    return { email: data.user.email ?? "" };
  },
  loader: async ({ deps }) => {
    const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(deps.authorizationId);
    if (error) throw new Error("Authorization request is invalid or expired.");
    if ("redirect_url" in data && !("client" in data)) {
      throw redirect({ href: data.redirect_url });
    }
    return data;
  },
  head: () => ({
    meta: [
      { title: "Autorisation de connexion | Tivana Beauty Hub" },
      { name: "description", content: "Examinez et approuvez la connexion d’un assistant aux outils du catalogue Tivana." },
      { property: "og:title", content: "Autorisation de connexion | Tivana Beauty Hub" },
      { property: "og:description", content: "Examinez et approuvez la connexion d’un assistant aux outils du catalogue Tivana." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConsentPage,
  errorComponent: ConsentError,
});

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : null;
}

function requestedScopes(value: unknown): string[] {
  const details = asRecord(value);
  const rawScopes = details?.["scopes"] ?? details?.["scope"];
  if (Array.isArray(rawScopes)) return rawScopes.filter((scope): scope is string => typeof scope === "string");
  if (typeof rawScopes === "string") return rawScopes.split(/\s+/).filter(Boolean);
  return [];
}

function redirectAddress(value: unknown): string | null {
  const details = asRecord(value);
  const client = asRecord(details?.["client"]);
  const direct = details?.["redirect_uri"] ?? client?.["redirect_uri"];
  if (typeof direct === "string") return direct;
  const list = client?.["redirect_uris"];
  return Array.isArray(list) && typeof list[0] === "string" ? list[0] : null;
}

function scopeLabel(scope: string): string {
  if (scope === "openid") return "Identité de base";
  if (scope === "email") return "Adresse e-mail";
  if (scope === "profile") return "Profil de base";
  return `Permission supplémentaire : ${scope}`;
}

function ConsentPage() {
  const details = Route.useLoaderData();
  const { authorization_id: authorizationId } = Route.useSearch();
  const { email } = Route.useRouteContext();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const client = asRecord(asRecord(details)?.["client"]);
  const clientName = typeof client?.["name"] === "string" ? client.name : "un assistant";
  const scopes = requestedScopes(details);
  const redirectUri = redirectAddress(details);

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const result = approve
      ? await supabase.auth.oauth.approveAuthorization(authorizationId)
      : await supabase.auth.oauth.denyAuthorization(authorizationId);
    if (result.error) {
      setBusy(false);
      setError("Impossible de traiter cette demande. Relancez la connexion depuis votre assistant.");
      return;
    }
    const destination = result.data?.redirect_url;
    if (!destination) {
      setBusy(false);
      setError("La demande n’a pas pu être finalisée. Relancez la connexion depuis votre assistant.");
      return;
    }
    window.location.assign(destination);
  }

  async function switchAccount() {
    setBusy(true);
    await supabase.auth.signOut();
    const next = `/.lovable/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
    await router.history.replace(`/login?next=${encodeURIComponent(next)}`);
  }

  return (
    <section className="container-tivana flex min-h-[65vh] items-center justify-center py-16 md:py-24">
      <div className="w-full max-w-xl rounded-md border border-border bg-card p-6 shadow-sm md:p-9">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Autorisation Tivana</p>
        <h1 className="font-serif text-3xl font-medium leading-tight text-foreground">
          Connecter {clientName} à Tivana
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {clientName} pourra utiliser les outils du catalogue Tivana avec votre compte.
        </p>

        <div className="mt-7 border-y border-border py-5">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Compte connecté</p>
          <p className="mt-2 break-all text-sm font-medium">{email || "Compte Tivana"}</p>
          <button
            type="button"
            className="mt-2 text-sm text-primary underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => void switchAccount()}
            disabled={busy}
          >
            Changer de compte
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Accès demandé</p>
          <p className="text-sm leading-6">Recherche dans les produits et consultation de leurs fiches.</p>
          {scopes.length > 0 && (
            <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
              {scopes.map((scope) => <li key={scope}>{scopeLabel(scope)}</li>)}
            </ul>
          )}
          {redirectUri && (
            <p className="break-all text-xs text-muted-foreground">
              Redirection après connexion : <span className="font-medium text-foreground">{redirectUri}</span>
            </p>
          )}
        </div>

        <p className="mt-6 rounded-sm bg-muted px-4 py-3 text-xs leading-5 text-muted-foreground">
          Cette autorisation concerne uniquement les outils du catalogue. Elle ne modifie pas les accès à la boutique.
        </p>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void decide(false)}>
            Refuser
          </Button>
          <Button type="button" disabled={busy} onClick={() => void decide(true)}>
            {busy ? "Traitement…" : "Autoriser"}
          </Button>
        </div>
        <div className="mt-5 text-center">
          <Link to="/" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Retourner à la boutique
          </Link>
        </div>
      </div>
    </section>
  );
}

function ConsentError() {
  return (
    <section className="container-tivana flex min-h-[55vh] items-center justify-center py-16">
      <div className="w-full max-w-lg rounded-md border border-border bg-card p-6 text-center shadow-sm md:p-9">
        <h1 className="font-serif text-3xl font-medium">Demande indisponible</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Cette demande de connexion est expirée ou n’a pas pu être chargée. Relancez-la depuis votre assistant.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Retourner à la boutique</Link>
        </Button>
      </div>
    </section>
  );
}