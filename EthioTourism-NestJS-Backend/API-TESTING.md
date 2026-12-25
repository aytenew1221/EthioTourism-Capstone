# NestJS API smoke testing (PowerShell)

Start the backend in one terminal:

```powershell
Set-Location .\EthioTourism-NestJS-Backend
Copy-Item .env.example .env
# Set DATABASE_URL and reuse the existing SESSION_SECRET from the old app.
npm install
npm run prisma:generate
npm run start:dev
```

In a second PowerShell terminal:

```powershell
$base = 'http://localhost:3001/api'
Invoke-RestMethod "$base/admin/health" -Method Get
```

The health endpoint is currently protected by the application session guard; sign in first if it returns 401.

Register a customer (the same two organizational-unit IDs as the existing project):

```powershell
$body = @{
  name = 'Tourism Test User'
  email = 'tourism-test@example.com'
  password = 'TourismTestPassword123!'
  organizationUnitId = 'government-tourism'
} | ConvertTo-Json

Invoke-RestMethod "$base/auth/register" -Method Post -ContentType 'application/json' -Body $body -SessionVariable session
```

Check the signed-in user and public destinations:

```powershell
Invoke-RestMethod "$base/auth/me" -WebSession $session
Invoke-RestMethod "$base/destinations?page=1&pageSize=10" -WebSession $session
```

The browser frontend uses the same `/api` paths through its Next.js rewrite. Keep the backend cookie name and the original `SESSION_SECRET` unchanged if existing sessions should remain valid.

For payment and booking checks, use a non-production database and test data. A payment request must remain `pending` until an authorized finance reviewer independently verifies the transfer. Demo payments must never be approved as real transfers. Booking approval requires a paid booking and a confirmed transport assignment, unless an authorized reviewer explicitly records the approved no-transport alternative.
