# MultiQS API

ASP.NET Core 8 API for file-backed publication management.

## Configure administrators (never commit these values)

Set these environment variables on the server:

- `AdminUsers__0__Email=s.horoshko@gmail.com`
- `AdminUsers__0__PasswordHash=<ASP.NET PasswordHasher hash>`
- `AdminUsers__1__Email=dmitri.horoshko@gmail.com`
- `AdminUsers__1__PasswordHash=<ASP.NET PasswordHasher hash>`

Generate hashes using `PasswordHasher<string>` in a trusted local .NET utility. Do not put plain-text passwords or hashes in appsettings committed to Git.

## Run locally

From `backend/MultiQS.Api`:

```powershell
dotnet restore
dotnet run --urls http://localhost:5000
```

The Angular dev server proxies `/api` to this API. Set `Publications__Path` to an absolute writable directory if needed. Production must use HTTPS and a persistent writable publications directory outside the web root.
