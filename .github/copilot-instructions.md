# kenos - Copilot Instructions

## Stack Technique
root: Flutter PWA (app legacy, en prod) + client/ TypeScript + Vite + three.js (client web V4, en chantier : docs/PORT_WEB_V4.md) + Supabase (PostgreSQL, RLS, Edge Functions Deno) | deploy: Vercel (CLI)

## UI Library
Flutter Material + canvas custom (peintures generatives) ; client/ : canvas three.js + feuilles DOM

## Interdit
Frameworks d'UI côté client (Flutter/Dart pour l'app legacy et le backend ; TypeScript sans framework dans client/ pour le client web V4), comptes utilisateurs

## Regles de Code
1. Use .repomix/instructions.md for project context
2. Respect the stack - no mixing frameworks
3. **NE JAMAIS** importer des composants/styles d'autres projets
4. Start with: objective, scope, DoD, stop condition
5. Refuse scope creep -> Roadmap+
