using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
var configuredPublicationPath = builder.Configuration["Publications:Path"];
var publicationRoot = string.IsNullOrWhiteSpace(configuredPublicationPath)
    ? Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "../../publications"))
    : Path.IsPathRooted(configuredPublicationPath)
        ? configuredPublicationPath
        : Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, configuredPublicationPath));
Directory.CreateDirectory(publicationRoot);

builder.Services.AddCors(options => options.AddPolicy("frontend", policy =>
    policy.WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ??
        ["http://localhost:4200", "https://localhost:4200"])
      .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.Cookie.Name = "MultiQS.Admin";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.IdleTimeout = TimeSpan.FromMinutes(30);
});
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = "MultiQS.Csrf";
    options.Cookie.HttpOnly = false;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
});
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("login", limiter =>
    {
        limiter.PermitLimit = 5;
        limiter.Window = TimeSpan.FromMinutes(5);
        limiter.QueueLimit = 0;
    });
});
builder.Services.AddSingleton<IPasswordHasher<string>, PasswordHasher<string>>();
var app = builder.Build();
app.UseCors("frontend");
app.UseSession();
app.UseRateLimiter();

// Serve the Angular production build from wwwroot.
// API endpoints below take precedence over the SPA fallback.
app.UseDefaultFiles();
app.UseStaticFiles();

var jsonOptions = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase, WriteIndented = true };
string SafeSlug(string slug) => Regex.IsMatch(slug, "^[a-z0-9-]{1,80}$") ? slug : throw new BadHttpRequestException("Invalid publication id.");
bool IsAdmin(HttpContext context) => !string.IsNullOrWhiteSpace(context.Session.GetString("AdminEmail"));
async Task RequireCsrf(HttpContext context, IAntiforgery antiforgery)
{
    if (!await antiforgery.IsRequestValidAsync(context)) throw new BadHttpRequestException("Invalid CSRF token.", 400);
}
string[] AllowedImageExtensions = [".jpg", ".jpeg", ".png", ".webp"];
const long MaxImageBytes = 5 * 1024 * 1024;

app.MapGet("/api/auth/csrf", (IAntiforgery antiforgery, HttpContext context) =>
{
    var tokens = antiforgery.GetAndStoreTokens(context);
    return (IResult)Results.Ok(new { token = tokens.RequestToken });
});
app.MapGet("/api/auth/me", (HttpContext context) =>
    Results.Ok(new { authenticated = IsAdmin(context), email = context.Session.GetString("AdminEmail") }));
app.MapPost("/api/auth/login", async (LoginRequest request, HttpContext context, IConfiguration config,
    IPasswordHasher<string> hasher, IAntiforgery antiforgery) =>
{
    await RequireCsrf(context, antiforgery);
    var users = config.GetSection("AdminUsers").Get<List<AdminUser>>() ?? [];
    var user = users.FirstOrDefault(x => string.Equals(x.Email, request.Email?.Trim(), StringComparison.OrdinalIgnoreCase));
    if (user is null || string.IsNullOrWhiteSpace(user.PasswordHash))
        return (IResult)Results.Unauthorized();
    var check = hasher.VerifyHashedPassword(user.Email, user.PasswordHash, request.Password ?? "");
    if (check == PasswordVerificationResult.Failed) return (IResult)Results.Unauthorized();
    context.Session.Clear();
    context.Session.SetString("AdminEmail", user.Email);
    return (IResult)Results.Ok(new { authenticated = true, email = user.Email });
}).RequireRateLimiting("login");
app.MapPost("/api/auth/logout", async (HttpContext context, IAntiforgery antiforgery) =>
{
    await RequireCsrf(context, antiforgery);
    context.Session.Clear();
    return (IResult)Results.Ok(new { authenticated = false });
});
app.MapGet("/api/publications", async () =>
{
    var items = new List<Publication>();
    foreach (var file in Directory.EnumerateFiles(publicationRoot, "publication.json", SearchOption.AllDirectories))
    {
        try
        {
            var item = JsonSerializer.Deserialize<Publication>(await File.ReadAllTextAsync(file), jsonOptions);
            if (item is not null) items.Add(item);
        }
        catch (JsonException) { }
    }
    return (IResult)Results.Ok(items.OrderBy(x => x.Order).ThenBy(x => x.Title));
});
app.MapPost("/api/publications", async (HttpRequest request, HttpContext context, IAntiforgery antiforgery) =>
{
    if (!IsAdmin(context)) return (IResult)Results.Unauthorized();
    await RequireCsrf(context, antiforgery);

    var requestedOrder = int.TryParse(request.Form["order"], out var parsedOrder) ? parsedOrder : 0;
    if (requestedOrder < 0)
        return (IResult)Results.BadRequest(new { message = "Order must be a positive number." });

    var title = request.Form["title"].ToString().Trim();
    var summary = request.Form["summary"].ToString().Trim();
    var url = request.Form["url"].ToString().Trim();
    var image = request.Form.Files.GetFile("image");
    if (title.Length is 0 or > 300 || summary.Length is 0 or > 10000 ||
        !Uri.TryCreate(url, UriKind.Absolute, out var publicationUri) ||
        (publicationUri.Scheme != Uri.UriSchemeHttps && publicationUri.Scheme != Uri.UriSchemeHttp) ||
        image is null || image.Length == 0)
        return (IResult)Results.BadRequest(new { message = "A valid title, summary, HTTP(S) URL and image are required." });

    var ext = Path.GetExtension(image.FileName).ToLowerInvariant();
    if (!AllowedImageExtensions.Contains(ext) || image.Length > MaxImageBytes)
        return (IResult)Results.BadRequest(new { message = "Image must be JPG, PNG or WebP and no larger than 5 MB." });

    await using (var probe = image.OpenReadStream())
    {
        var header = new byte[12];
        var read = await probe.ReadAsync(header);
        var valid = ext switch
        {
            ".jpg" or ".jpeg" => read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
            ".png" => read >= 8 && header.Take(8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
            ".webp" => read >= 12 && System.Text.Encoding.ASCII.GetString(header, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(header, 8, 4) == "WEBP",
            _ => false
        };
        if (!valid) return (IResult)Results.BadRequest(new { message = "The uploaded file content does not match its image type." });
    }

    var slugBase = Regex.Replace(title.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
    if (slugBase.Length == 0) slugBase = "publication";
    if (slugBase.Length > 70) slugBase = slugBase[..70].TrimEnd('-');
    var slug = slugBase;
    var suffix = 2;
    while (Directory.Exists(Path.Combine(publicationRoot, slug)))
        slug = slugBase + "-" + suffix++;

    var existingOrders = new List<int>();
    foreach (var file in Directory.EnumerateFiles(publicationRoot, "publication.json", SearchOption.AllDirectories))
    {
        try
        {
            var existing = JsonSerializer.Deserialize<Publication>(await File.ReadAllTextAsync(file), jsonOptions);
            if (existing is not null) existingOrders.Add(existing.Order);
        }
        catch (JsonException) { }
    }

    var folder = Path.Combine(publicationRoot, slug);
    Directory.CreateDirectory(folder);
    var imageName = "image" + ext;
    await using (var stream = File.Create(Path.Combine(folder, imageName)))
        await image.CopyToAsync(stream);

    var publication = new Publication
    {
        Id = slug,
        Title = title,
        Summary = summary,
        Url = publicationUri.ToString(),
        Order = requestedOrder > 0 ? requestedOrder : existingOrders.Count == 0 ? 1 : existingOrders.Max() + 1,
        ImageFile = imageName,
        ImageAlt = title
    };
    await File.WriteAllTextAsync(Path.Combine(folder, "publication.json"),
        JsonSerializer.Serialize(publication, jsonOptions));
    return (IResult)Results.Created("/api/publications/" + slug + "/image", publication);
});

app.MapDelete("/api/publications/{slug}", async (string slug, HttpContext context, IAntiforgery antiforgery) =>
{
    if (!IsAdmin(context)) return (IResult)Results.Unauthorized();
    await RequireCsrf(context, antiforgery);

    var safeSlug = SafeSlug(slug);
    var folder = Path.GetFullPath(Path.Combine(publicationRoot, safeSlug));
    var root = Path.GetFullPath(publicationRoot) + Path.DirectorySeparatorChar;
    if (!folder.StartsWith(root, StringComparison.OrdinalIgnoreCase))
        return (IResult)Results.BadRequest(new { message = "Invalid publication id." });

    var metadataPath = Path.Combine(folder, "publication.json");
    if (!Directory.Exists(folder) || !File.Exists(metadataPath))
        return (IResult)Results.NotFound();

    Directory.Delete(folder, recursive: true);
    return (IResult)Results.NoContent();
});

app.MapGet("/api/publications/{slug}/image", (string slug) =>
{
    var folder = Path.Combine(publicationRoot, SafeSlug(slug));
    var itemPath = Path.Combine(folder, "publication.json");
    if (!File.Exists(itemPath)) return (IResult)Results.NotFound();
    var item = JsonSerializer.Deserialize<Publication>(File.ReadAllText(itemPath), jsonOptions);
    if (string.IsNullOrWhiteSpace(item?.ImageFile)) return (IResult)Results.NotFound();
    var imagePath = Path.Combine(folder, Path.GetFileName(item.ImageFile));
    if (!File.Exists(imagePath)) return (IResult)Results.NotFound();
    return (IResult)Results.File(imagePath);
});
app.MapPut("/api/publications/{slug}", async (string slug, HttpRequest request, HttpContext context, IAntiforgery antiforgery) =>
{
    if (!IsAdmin(context)) return (IResult)Results.Unauthorized();
    await RequireCsrf(context, antiforgery);
    var safeSlug = SafeSlug(slug);
    var folder = Path.Combine(publicationRoot, safeSlug);
    var metadataPath = Path.Combine(folder, "publication.json");
    if (!File.Exists(metadataPath)) return (IResult)Results.NotFound();
    var current = JsonSerializer.Deserialize<Publication>(await File.ReadAllTextAsync(metadataPath), jsonOptions);
    if (current is null) return (IResult)Results.BadRequest();
    if (request.Form.ContainsKey("order"))
    {
        if (!int.TryParse(request.Form["order"], out var order) || order < 1)
            return (IResult)Results.BadRequest(new { message = "Order must be a positive whole number." });
        current.Order = order;
    }
    var title = request.Form["title"].ToString().Trim();
    var summary = request.Form["summary"].ToString().Trim();
    if (title.Length is 0 or > 300 || summary.Length is 0 or > 10000)
        return (IResult)Results.BadRequest(new { message = "Title and summary are required and must be within the allowed length." });
    current.Title = title;
    current.Summary = summary;
    var image = request.Form.Files.GetFile("image");
    if (image is not null && image.Length > 0)
    {
        var ext = Path.GetExtension(image.FileName).ToLowerInvariant();
        if (!AllowedImageExtensions.Contains(ext) || image.Length > MaxImageBytes)
            return (IResult)Results.BadRequest(new { message = "Image must be JPG, PNG or WebP and no larger than 5 MB." });
        await using (var probe = image.OpenReadStream())
        {
            var header = new byte[12];
            var read = await probe.ReadAsync(header);
            var valid = ext switch
            {
                ".jpg" or ".jpeg" => read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
                ".png" => read >= 8 && header.Take(8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
                ".webp" => read >= 12 && System.Text.Encoding.ASCII.GetString(header, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(header, 8, 4) == "WEBP",
                _ => false
            };
            if (!valid) return (IResult)Results.BadRequest(new { message = "The uploaded file content does not match its image type." });
        }
        Directory.CreateDirectory(folder);
        var imageName = "image" + ext;
        await using var stream = File.Create(Path.Combine(folder, imageName));
        await image.CopyToAsync(stream);
        current.ImageFile = imageName;
    }
    Directory.CreateDirectory(folder);
    await File.WriteAllTextAsync(metadataPath, JsonSerializer.Serialize(current, jsonOptions));
    return (IResult)Results.Ok(current);
});

// Angular client-side routes (for example /admin and /legal) must resolve
// to index.html. Unknown /api routes remain real 404 responses.
app.MapFallback(async (HttpContext context) =>
{
    if (context.Request.Path.StartsWithSegments("/api", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }

    var indexPath = Path.Combine(app.Environment.WebRootPath ?? "wwwroot", "index.html");
    if (!File.Exists(indexPath))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }

    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(indexPath);
});
app.Run();

record LoginRequest(string? Email, string? Password);
public sealed class AdminUser { public string Email { get; set; } = ""; public string PasswordHash { get; set; } = ""; }
record Publication
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Summary { get; set; } = "";
    public string Url { get; set; } = "";
    public int Order { get; set; }
    public string? ImageFile { get; set; }
    public string Image { get; set; } = "";
    public string ImageAlt { get; set; } = "";
}
