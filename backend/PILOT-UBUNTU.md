# SANDI pilot backend on Ubuntu — تشغيل الباك إند على جهاز سند

Pilot status: **working API + PostgreSQL for workflow testing with
synthetic data. No ZATCA/ETA connection, no compliance claim, not
production hosting.** The Saudi accountant friend tests the workflow;
real client data waits for the gates at the bottom.

## 1) Run it (Docker, recommended)

```bash
git clone https://github.com/osamasanad2/sanadi.git
cd sanadi/backend
cp .env.example .env
# generate secrets locally (never send them in chat, never commit .env):
openssl rand -hex 24   # POSTGRES_PASSWORD
openssl rand -hex 24   # APP_DB_PASSWORD
openssl rand -hex 32   # TAX_ID_PEPPER
nano .env              # paste the three values + SEED_OWNER_EMAIL/PASSWORD
docker compose up -d --build
docker compose exec api node dist/server/seed.js
curl http://127.0.0.1:4000/health
```

Expected: `{"status":"ok","db":"ok",...}`. Ports bind to `127.0.0.1`
only — nothing is exposed to your network or the internet.

Login and first calls:

```bash
curl -s -X POST http://127.0.0.1:4000/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"owner@example.com","password":"YOUR_SEED_PASSWORD"}'
# copy token + memberships[0].tenantId from the response, then:
curl -s http://127.0.0.1:4000/clients \
  -H "authorization: Bearer TOKEN" -H "x-tenant-id: TENANT_ID"
```

Create a client, tax registration, and draft invoice:

```bash
curl -s -X POST http://127.0.0.1:4000/clients \
  -H "authorization: Bearer TOKEN" -H "x-tenant-id: TENANT_ID" \
  -H 'content-type: application/json' -H 'idempotency-key: test-1' \
  -d '{"name":"منشأة اختبار","legalName":"Test Establishment","countryCode":"SA"}'
# use returned id + legalEntities[0].id:
curl -s -X POST http://127.0.0.1:4000/clients/CLIENT_ID/tax-registrations \
  -H "authorization: Bearer TOKEN" -H "x-tenant-id: TENANT_ID" \
  -H 'content-type: application/json' \
  -d '{"legalEntityId":"ENTITY_ID","countryCode":"SA","registrationType":"vat","identifier":"300000000000003"}'
curl -s -X POST http://127.0.0.1:4000/invoices \
  -H "authorization: Bearer TOKEN" -H "x-tenant-id: TENANT_ID" \
  -H 'content-type: application/json' \
  -d '{"businessGroupId":"CLIENT_ID","legalEntityId":"ENTITY_ID","currency":"SAR",
       "lines":[{"description":"خدمة","quantity":"2.5","unitPriceMinor":10000,"taxMinor":3750}]}'
```

Money is integer minor units (halalas): `10000` = 100.00 SAR. Tax per
line is supplied by the caller in the pilot — the server invents no tax
rule; Country Pack calculation arrives with official-source work.
Invoice states `cleared`/`reported` are reserved for the future ZATCA
adapter and cannot be set manually.

## 2) Run it without Docker (your installed PostgreSQL 16)

```bash
sudo -u postgres psql -c "CREATE DATABASE sandi_dev;"
cd sanadi/backend && npm ci && npm run build
export DATABASE_ADMIN_URL=postgres://postgres@localhost:5432/sandi_dev
export APP_DB_PASSWORD='generated-locally'
export DATABASE_URL=postgres://sandi_app:$APP_DB_PASSWORD@localhost:5432/sandi_dev
export TAX_ID_PEPPER='generated-locally-at-least-32-chars'
export SEED_OWNER_EMAIL=owner@example.com SEED_OWNER_PASSWORD='at-least-12-chars' SEED_DEMO=1
npm run migrate && npm run seed && npm start
```

## 3) Backup / restore drill (do this before any real data)

```bash
cd sanadi/backend
scripts/backup.sh                 # writes backups/sandi-<time>.dump (600)
scripts/restore.sh backups/sandi-<time>.dump   # asks you to type RESTORE
curl http://127.0.0.1:4000/health
```

Copy backups off the device. A backup that was never restored is a hope,
not a backup — run the drill once with demo data.

## 4) Letting the Saudi accountant friend test

Safest order:

1. **Screen-share / same-room test first** with synthetic data
   (`SEED_DEMO=1`). He judges workflow, Arabic terms, invoice states.
2. If remote access is needed, use a **VPN or tunnel you control**
   (e.g. Tailscale/WireGuard) to your Ubuntu device, or an HTTPS
   reverse proxy with a real certificate. **Never port-forward plain
   HTTP, and never expose PostgreSQL (5432) to the internet.**
3. Give him his own user/membership later (owner-only seed exists in
   this wave; member invite API is next). Do not share the owner
   password or any `.env` value.
4. **No real client names, tax numbers, or invoices** until all gates
   pass: RLS isolation test green on the real database, backup +
   restore drill done, HTTPS/VPN access, separate accountant account
   with least role, and your explicit go-ahead.

### Pilot test checklist for the accountant (قائمة اختبار المحاسب)

- [ ] تسجيل الدخول والخروج، ورسالة خطأ واضحة عند كلمة مرور خاطئة
- [ ] إنشاء منشأة عميلة جديدة وتعديل اسمها وأرشفتها
- [ ] إضافة تسجيل ضريبي: يظهر آخر 4 أرقام فقط، ولا يظهر الرقم كاملاً
- [ ] منع تكرار نفس التسجيل الضريبي
- [ ] إنشاء فاتورة مسودة ببنود وكميات عشرية، والتحقق من المجاميع بالهللة
- [ ] نقل الفاتورة مسودة ← قيد التحقق، ومنع تعيين «مخلّصة/مُبلّغة» يدوياً
- [ ] فلترة الفواتير بالحالة
- [ ] ملاحظات: المصطلحات العربية، ترتيب الخطوات، ما ينقصه في عمله اليومي
      (استيراد Excel، تقارير، صلاحيات فريق، تنبيهات انتهاء التفويض)

## 5) Stop / wipe

```bash
docker compose down          # stop, keep data volume
docker compose down -v       # stop AND delete pilot database volume
```

## Security notes

- API role `sandi_app` has DML only, no DDL, no `BYPASSRLS`; every
  tenant query runs inside a transaction with `app.tenant_id` /
  `app.actor_id` set, so PostgreSQL RLS enforces isolation in depth.
- Passwords: scrypt hashes. Sessions: opaque tokens, SHA-256 at rest,
  12h expiry, revocable. Login rate-limited.
- Tax identifiers: HMAC + last4 only in this wave; plaintext is never
  stored or returned. KMS ciphertext arrives with the Country Pack.
- `.env` holds all secrets; it is git-ignored. Rotate anything that was
  ever pasted into chat.
