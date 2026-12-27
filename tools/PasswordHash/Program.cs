using Microsoft.AspNetCore.Identity;

Console.Write("Enter new admin password: ");
var password = ReadPassword();
if (password.Length < 12)
{
    Console.Error.WriteLine("\nUse at least 12 characters.");
    return 1;
}
var hasher = new PasswordHasher<string>();
Console.WriteLine("\nPassword hash (copy to the corresponding AdminUsers__N__PasswordHash environment variable):");
Console.WriteLine(hasher.HashPassword("MultiQS-admin", password));
return 0;

static string ReadPassword()
{
    var value = new System.Text.StringBuilder();
    ConsoleKeyInfo key;
    do
    {
        key = Console.ReadKey(intercept: true);
        if (key.Key == ConsoleKey.Backspace && value.Length > 0) value.Length--;
        else if (!char.IsControl(key.KeyChar)) value.Append(key.KeyChar);
    } while (key.Key != ConsoleKey.Enter);
    return value.ToString();
}
