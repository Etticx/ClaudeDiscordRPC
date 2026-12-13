// Source of "Claude Status.exe": starts tray.ps1 (next to the exe) with no console window.
// Rebuild: C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /target:winexe /win32icon:claude.ico /out:"Claude Status.exe" launcher.cs
using System.Diagnostics;
using System.IO;
using System.Reflection;

class Launcher {
  static void Main() {
    string dir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
    Process.Start(new ProcessStartInfo {
      FileName = "powershell.exe",
      Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" + Path.Combine(dir, "tray.ps1") + "\"",
      WorkingDirectory = dir,
      UseShellExecute = false,
      CreateNoWindow = true,
    });
  }
}
