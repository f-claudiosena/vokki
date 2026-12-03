# Backup do Vokki

O workflow [`backup.yml`](../.github/workflows/backup.yml) faz, de graça, pelo GitHub Actions:

- **todo dia às 03:00 (Fortaleza):** cópia do banco (estrutura, papéis e dados, inclusive contas);
- **aos domingos:** também as imagens dos buckets `gallery` e `avatars`.

Cada cópia é **criptografada com AES-256** usando uma senha que só você sabe e fica
**30 dias** em *Actions → Backup → (execução) → Artifacts*. O repositório é público,
mas sem a senha o arquivo não serve para nada.

## Configurar (uma vez)

1. **Endereço do banco.** No Supabase: botão **Connect** (topo do projeto) → aba
   **Session pooler** → copie a URI. Ela tem a forma
   `postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-....pooler.supabase.com:5432/postgres`.
   Troque `[YOUR-PASSWORD]` pela senha do banco (se não lembrar, redefina em
   *Project Settings → Database*). Use o **Session pooler**: o GitHub não acessa a
   conexão direta, que é só IPv6.
2. **Senha do backup.** Invente uma senha longa (ex.: 5 palavras aleatórias) e guarde
   num lugar seguro. **Sem ela não dá para restaurar.**
3. No GitHub: *Settings → Secrets and variables → Actions → New repository secret*:
   - `SUPABASE_DB_URL` = a URI do passo 1
   - `BACKUP_SENHA` = a senha do passo 2
4. Teste: *Actions → Backup → Run workflow* (marque “Incluir as imagens”). Em alguns
   minutos o arquivo aparece em *Artifacts*.

> O GitHub pausa agendamentos de repositórios sem nenhum commit por 60 dias. Se
> isso acontecer, ele avisa por e-mail; basta reativar em *Actions*.

## Restaurar

```bash
# 1. Descriptografar e abrir (pede a senha do backup)
gpg -d vokki-backup-AAAA-MM-DD.tar.gz.gpg | tar -xz
# 2. Num projeto Supabase (novo ou o mesmo), com a URI dele:
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file copia/roles.sql --file copia/schema.sql \
  --command 'SET session_replication_role = replica' \
  --file copia/data.sql --dbname "$NOVA_URI"
```

As imagens ficam em `copia/imagens/<bucket>/`: envie-as de volta pelo painel do
Supabase (*Storage*) para buckets com os mesmos nomes, ou com a CLI.
Guia oficial: <https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore>
