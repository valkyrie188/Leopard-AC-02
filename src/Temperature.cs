using System;
using System.IO;
using System.Diagnostics;
using System.IO.MemoryMappedFiles;
using System.Threading;

internal sealed class Temperature : IDisposable {
    Process helper;
    EventWaitHandle stop;
    MemoryMappedFile map;
    MemoryMappedViewAccessor data;
    public string Source {get;private set;}
    public bool Running {get{return helper!=null && !helper.HasExited;}}
    public void Toggle() {
        bool already=Running;
        Dispose();
        if(already)return;
        var exe=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,@"cpu\Leopard AC-02.Cpu.exe");
        if(!File.Exists(exe))throw new FileNotFoundException("Thiếu bộ đọc Leopard AC-02.Cpu.exe.");
        string key=Guid.NewGuid().ToString("N");
        string token="Leopard AC-02-"+key;
        stop=new EventWaitHandle(false,EventResetMode.ManualReset,token);
        map=MemoryMappedFile.CreateNew(token+"-value",16);
        data=map.CreateViewAccessor(0,16,MemoryMappedFileAccess.Read);
        var psi=new ProcessStartInfo(exe,Process.GetCurrentProcess().Id+" "+key) {
            WorkingDirectory=Path.GetDirectoryName(exe),UseShellExecute=true,
            Verb="runas",WindowStyle=ProcessWindowStyle.Hidden
        };
        try {helper=Process.Start(psi);}
        catch(System.ComponentModel.Win32Exception e) {
            Dispose();
            if(e.NativeErrorCode==1223)throw new Exception("Chưa cấp quyền đọc cảm biến CPU.");
            throw;
        }
    }
    public void Dispose() {
        if(stop!=null) {stop.Set();stop.Dispose();stop=null;}
        if(helper!=null) {
            try {helper.WaitForExit(3000);}catch{}
            helper.Dispose();helper=null;
        }
        if(data!=null){data.Dispose();data=null;}
        if(map!=null){map.Dispose();map=null;}
    }
    public int? ClockMHz {get;private set;}
    public int? Sample() {
        Source="";
        ClockMHz=null;
        if(!Running)return null;
        long age=DateTime.UtcNow.Ticks-data.ReadInt64(8);
        int value=data.ReadInt32(0);
        if(age<0 || age>TimeSpan.TicksPerSecond*5)return null;
        int mhz=data.ReadInt32(4);
        if(mhz>=50&&mhz<=12000)ClockMHz=mhz;
        if(value<1 || value>125)return null;
        Source="LibreHardwareMonitor";
        return value;
    }
}
