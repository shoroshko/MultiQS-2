# MultiQS API

ASP.NET Core 8 API for file-backed publication management.

## Configure the two administrators

Passwords and hashes must never be committed to Git. Generate a hash locally:

```powershell
dotnet run --project tools/PasswordHash
```

Set the generated hashes as server environment variables (use a different password for each account):

- `AdminUsers__0__Email=s.horoshko@gmail.com`
- `AdminUsers__0__PasswordHash=<hash generated for the first admin>`
- `AdminUsers__1__Email=dmitri.horoshko@gmail.com`
- `AdminUsers__1__PasswordHash=<hash generated for the second admin>`

There is no sign-up or password-reset flow. Change a password by generating a new hash and updating the server environment variable.

## Run locally

Terminal 1, from `backend/MultiQS.Api`:

```powershell
dotnet restore
dotnet run --urls http://localhost:5000
```

Terminal 2, from the repository root:

```powershell
npm install
npm start
```

Angular proxies `/api` to the local API at port 5000. The API reads and writes the repository-level `publications/` directory by default. Set `Publications__Path` to an absolute writable directory if needed.

Production must use HTTPS and a persistent writable publications directory outside the web root. Configure the two administrator environment variables on the host; do not put them in appsettings or source control.
