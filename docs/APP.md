# App Android (APK)

O app é uma **Trusted Web Activity**: um app Android pequeno que abre
https://vokki.vercel.app em tela cheia usando o Chrome do celular. Por isso:

- o login com Google funciona normalmente;
- toda mudança no site já aparece no app, sem precisar de APK novo;
- só é preciso gerar um APK novo quando algo em `android/` mudar (ícone, nome, cores).

## Onde fica cada coisa

| O quê | Onde |
|---|---|
| Projeto Android | `android/` |
| Montagem e publicação | `.github/workflows/apk.yml` (GitHub Actions, nada roda no PC) |
| Ligação site ↔ app | `public/.well-known/assetlinks.json` (digital da chave) |
| Página de download | `/app` (`src/app/app/page.tsx`) |
| Link do APK | `APK_URL` em `src/lib/site.ts` → sempre a release mais nova |

## Chave de assinatura

O APK é assinado com a chave `vokki-chave.p12` (alias `vokki`, PKCS12).
**Sem a mesma chave, versões novas não instalam por cima da antiga.**

- Cópia de reserva: Google Drive da conta do Vokki.
- No GitHub, ela fica nos segredos do repositório:
  - `VOKKI_CHAVE_B64`: o arquivo `.p12` em base64;
  - `VOKKI_CHAVE_SENHA`: a senha.
- A digital SHA-256 da chave está no `assetlinks.json`. O workflow confere se o
  APK foi assinado com a chave certa antes de publicar.

## Publicar uma versão nova

- Automático: todo push no `main` que mexe em `android/`, no `assetlinks.json` ou
  no workflow monta e publica uma release `app-v1.0.N`.
- Manual: GitHub → Actions → **APK** → **Run workflow** (no `main`).
- No branch `nextjs` o workflow só monta e guarda o APK como artefato de teste.
