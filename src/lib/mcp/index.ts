import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listProducts from "./tools/list-products";
import getProduct from "./tools/get-product";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "tivana-beauty-hub",
  title: "Tivana Beauty Hub",
  version: "0.1.0",
  instructions:
    "Catalogue public de la boutique Tivana (soins cheveux, visage, intime, compléments, coffrets). Prix en MAD, livraison offerte dès 200 MAD.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
    requireOAuthClientClaim: true,
  }),
  tools: [listProducts, getProduct],
});
