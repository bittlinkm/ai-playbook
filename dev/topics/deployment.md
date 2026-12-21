# Deployment

Standard: Cloudflare Workers Builds, ein Worker je Branch.

| Branch | Worker |
|---|---|
| `dev` | `<projekt>-dev` |
| `main` | `<projekt>`, live |

- Deployment läuft automatisch beim Push auf den Branch. Ein Merge nach `main` geht live, also nur mit Go.
- Vor dem Merge nach `main` die Checkliste `dev/topics/release-check.md` durchgehen. Das Ergebnis steht im PR.
- Je Umgebung Laufzeit, Speicher, Parallelität, Kontingente und Kosten prüfen. Festhalten, was bei Überschreitung passiert und wer reagiert.
- Vor dem Release vorige Version und Rückweg einschließlich Datenkompatibilität festhalten. Nach dem Deployment Version und Hauptfunktion prüfen. Bei Fehlern melden, erneutes Deployment nur mit Go.
- Kein `wrangler deploy` und kein `npm run deploy` von Hand ohne Go.
- Setup, Stolperfallen und Deploy-Status: Skill `cloudflare-workers-deploy` (`skills/cloudflare-workers-deploy/SKILL.md`).

## CMS

- Ein CMS darf direkt auf `main` committen.
- Danach `main` → `dev` nachziehen per Fast-Forward-Push, siehe `dev/topics/git.md`, Abschnitt Ausnahmen.
