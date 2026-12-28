# MultiQS deployment to MonsterASP.NET

This deployment model hosts the Angular frontend and ASP.NET Core API as one ASP.NET Core application on one website.

## Build the deployment package

From the repository root in Windows PowerShell:

~~~powershell
git checkout production/monsterasp-single-app
git pull origin production/monsterasp-single-app
.\scripts\publish-monsterasp.ps1
~~~

The script installs frontend dependencies, builds Angular, and runs dotnet publish. It creates:

~~~text
publish/monsterasp/
  MultiQS.Api.dll
  appsettings.json
  appsettings.Production.json
  web.config
  wwwroot/
    index.html
    *.js
    *.css
    assets/
~~~

Upload the contents of publish/monsterasp/ to the website's ASP.NET application root (the physical wwwroot directory shown by the hosting file manager). Do not upload the outer publish/monsterasp directory as an extra nested folder.

## Runtime configuration

Set the website environment to ASPNETCORE_ENVIRONMENT=Production.

Set these values in the hosting control panel as environment variables (do not commit passwords or hashes):

- AdminUsers__0__Email
- AdminUsers__0__PasswordHash
- AdminUsers__1__Email
- AdminUsers__1__PasswordHash

The production configuration stores publication data under App_Data/publications relative to the application root. The application creates this directory on startup. Confirm that the website's application identity has read/write/delete permissions there. If the host provides a separate persistent writable-data directory, set Publications__Path to that absolute path instead.

## HTTPS

Enable HTTPS for the website before testing administrator login. Production session and CSRF cookies are marked Secure and will not be sent over plain HTTP.

## URL layout

- / — Angular application
- /admin — Angular admin route (served by the SPA fallback)
- /legal — Angular legal route (served by the SPA fallback)
- /api/* — ASP.NET Core API

Angular already calls the API using same-origin relative URLs such as /api/publications; no frontend API URL change is required.

## Important

- Do not install the sample Web API from the hosting Application Installer; this package is the actual MultiQS application.
- Do not upload the repository's src, node_modules, .git, or the Angular dist directory separately.
- Keep the publication data directory outside wwwroot so JSON files and uploaded images are not exposed as static files.
- Back up App_Data/publications separately. The hosting free plan does not include automatic daily backups.
