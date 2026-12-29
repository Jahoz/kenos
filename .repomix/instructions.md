# kenos - AI Instructions

## Identity
- Stack: root: Flutter PWA (app legacy, en prod) + client/ TypeScript + Vite + three.js (client web V4, en chantier : docs/PORT_WEB_V4.md) + Supabase (PostgreSQL, RLS, Edge Functions Deno) | deploy: Vercel (CLI)
- UI: Flutter Material + canvas custom (peintures generatives) ; client/ : canvas three.js + feuilles DOM
- Forbidden: Frameworks d'UI côté client (Flutter/Dart pour l'app legacy et le backend ; TypeScript sans framework dans client/ pour le client web V4), comptes utilisateurs
- Port(s): _Non defini_

## Design Boundary
- Identity: docs/ROADMAP_V3.md - manifeste produit (anonymat, lecture unique) ; docs/PORT_WEB_V4.md - le plan du client web V4
- ABSOLUTE: Never import design from other projects.

## Process
1. Objective, scope, DoD, stop condition
2. Design Readiness Gate before UI/UX
3. Refuse scope creep -> Roadmap+
4. Deliver small and complete

## Key Docs
- README.md
- docs/ROADMAP_V3.md
- docs/SECURITY.md
- docs/PORT_WEB_V4.md
