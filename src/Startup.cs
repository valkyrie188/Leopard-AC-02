using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Win32;

// Only the current user's Leopard AC-02 entry. The WebView never supplies a command or path.
internal static class Startup {
    const string RunPath=@"Software\Microsoft\Windows\CurrentVersion\Run";
    const string Entry="Leopard AC-02";
    internal enum Mode { Disabled, Tray, TrayWithSensor }
    internal static string Command(Mode mode) {
        if(mode==Mode.Disabled)return null;
        return "\""+Application.ExecutablePath+"\" --tray --live"+
            (mode==Mode.TrayWithSensor?" --sensor":"");
    }
    internal static Mode Parse(string value) {
        if(String.IsNullOrEmpty(value))return Mode.Disabled;
        foreach(var mode in new[]{Mode.Tray,Mode.TrayWithSensor})
            if(String.Equals(value,Command(mode),StringComparison.OrdinalIgnoreCase))return mode;
        throw new InvalidOperationException("Đã có mục Leopard AC-02 khác trong danh sách khởi động. Kiểm tra đường dẫn trước khi thay đổi.");
    }
    internal static Mode Read() {
        using(var key=Registry.CurrentUser.OpenSubKey(RunPath))
            return Parse(key==null?null:Convert.ToString(key.GetValue(Entry)));
    }
    internal static void Set(Mode mode) {
        using(var key=Registry.CurrentUser.CreateSubKey(RunPath)){
            var previous=Parse(Convert.ToString(key.GetValue(Entry)));
            if(previous==mode)return;
            if(mode==Mode.Disabled) key.DeleteValue(Entry,false);
            else {
                string cmd=Command(mode);
                if(cmd.Length>260)throw new IOException("Đường dẫn khởi động quá dài. Hãy đặt ứng dụng trong thư mục có tên ngắn hơn.");
                key.SetValue(Entry,cmd,RegistryValueKind.String);
            }
        }
        if(Read()!=mode)throw new IOException("Windows chưa lưu lựa chọn khởi động.");
    }
}
