using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using Microsoft.Win32.SafeHandles;

// Parsec VDD protocol reference: nomi-san/parsec-vdd (notice in THIRD-PARTY.md).
// A lease owns only the monitor returned by its own ADD, never the user's other outputs.
internal sealed class VirtualScreen : IDisposable {
    [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
    struct Device {
        public int size;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string name;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string description;
        public int flags;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string id;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string key;
    }
    [StructLayout(LayoutKind.Explicit,Size=220)]
    struct Mode {
        [FieldOffset(68)] public ushort size;
        [FieldOffset(72)] public uint fields;
        [FieldOffset(76)] public int x;
        [FieldOffset(80)] public int y;
        [FieldOffset(172)] public int width;
        [FieldOffset(176)] public int height;
        [FieldOffset(184)] public int hz;
    }
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool EnumDisplayDevices(string parent,int index,ref Device device,int flags);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool EnumDisplaySettings(string device,int index,ref Mode mode);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int ChangeDisplaySettingsEx(string device,ref Mode mode,IntPtr hwnd,int flags,IntPtr arg);
    [DllImport("cfgmgr32.dll",CharSet=CharSet.Unicode)] static extern int CM_Get_Device_Interface_ListW(ref Guid guid,string id,[Out] char[] list,int size,int flags);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern SafeFileHandle CreateFile(string name,uint access,int share,IntPtr sa,int creation,int flags,IntPtr template);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool DeviceIoControl(SafeFileHandle file,uint control,byte[] input,int len,out int output,int capacity,out int returned,IntPtr overlapped);
    public static string InterfacePath(){
        var guid=new Guid("00b41627-04c4-429e-a26e-0265cf50c8fa");
        var names=new char[4096];
        if(CM_Get_Device_Interface_ListW(ref guid,null,names,names.Length,0)!=0)return "";
        return new string(names).Split('\0')[0];
    }
    static IEnumerable<Device> Devices() {
        Device d=new Device{size=Marshal.SizeOf(typeof(Device))};
        for(int i=0;EnumDisplayDevices(null,i,ref d,0);i++)
            if((d.flags&1)!=0)yield return d;
    }
    static bool IsParsec(Device d){
        var mon=new Device{size=Marshal.SizeOf(typeof(Device))};
        return d.description.IndexOf("Parsec",StringComparison.OrdinalIgnoreCase)>=0 ||
            (EnumDisplayDevices(d.name,0,ref mon,0)&&mon.id.StartsWith(@"MONITOR\PSCCDD",StringComparison.OrdinalIgnoreCase));
    }
    public static Rectangle Bounds(string name){
        Mode m=new Mode{size=220};
        if(!EnumDisplaySettings(name,-1,ref m)||m.width<1||m.height<1)throw new IOException("Màn hình đã ngắt kết nối.");
        return new Rectangle(m.x,m.y,m.width,m.height);
    }
    static void ChooseMode(string id){
        // Change only the newly attached secondary display, for the current session.
        Mode m=new Mode{size=220},best=m;
        for(int i=0;EnumDisplaySettings(id,i,ref m);i++){
            if(m.hz!=60)continue;
            if(m.width==1440&&m.height==720){best=m;break;}
            if(m.width==960&&m.height==480)best=m;
            if(best.width==0&&m.width==1280&&m.height==720)best=m;
        }
        if(best.width==0)return;
        best.fields=0x180000;
        if(ChangeDisplaySettingsEx(id,ref best,IntPtr.Zero,2,IntPtr.Zero)==0)
            ChangeDisplaySettingsEx(id,ref best,IntPtr.Zero,0,IntPtr.Zero);
    }
    SafeFileHandle device;
    int slot=-1;
    Thread pulse;
    volatile bool stopped;
    public string Name {get;private set;}
    int Request(uint code,int index=0){
        byte[] input=new byte[32];input[1]=(byte)index;
        int value,returned;
        if(!DeviceIoControl(device,code,input,32,out value,4,out returned,IntPtr.Zero))
            throw new Win32Exception(Marshal.GetLastWin32Error());
        if(code==0x22e004 && (returned!=4||value<0||value>=16))throw new IOException("Driver không cấp màn hình ảo.");
        return value;
    }
    public void Connect(CancellationToken token){
        var path=InterfacePath();
        if(path.Length==0)throw new IOException("Chưa có Parsec VDD. Xem hướng dẫn cài driver trong README.");
        var before=Devices().ToArray();
        if(before.Any(IsParsec))throw new IOException("Parsec đang có màn hình ảo khác. Hãy ngắt màn hình đó trước.");
        device=CreateFile(path,0xc0000000,3,IntPtr.Zero,3,0x80,IntPtr.Zero);
        if(device.IsInvalid)throw new Win32Exception(Marshal.GetLastWin32Error());
        token.ThrowIfCancellationRequested();
        slot=Request(0x22e004);
        pulse=new Thread(delegate(){
            try{while(!stopped){Request(0x22a00c);Thread.Sleep(60);}}
            catch{stopped=true;}
        }){IsBackground=true};
        pulse.Start();
        for(int i=0;i<100&&!stopped;i++){
            token.ThrowIfCancellationRequested();
            var added=Devices().Where(d=>(d.flags&4)==0&&!before.Any(old=>old.name==d.name)&&IsParsec(d)).ToArray();
            if(added.Length==1){
                Name=added[0].name;
                ChooseMode(Name);
                Thread.Sleep(300);
                Check();
                return;
            }
            Thread.Sleep(100);
        }
        throw new IOException("Windows chưa mở rộng desktop sang Parsec VDD. Kiểm tra Cài đặt hiển thị.");
    }
    public void Check(){
        if(stopped||!Devices().Any(d=>d.name==Name&&(d.flags&4)==0&&IsParsec(d)))
            throw new IOException("Mất kết nối màn hình mở rộng.");
    }
    public void Dispose(){
        stopped=true;
        if(pulse!=null)pulse.Join(800);
        if(device==null)return;
        if(slot>=0)try{Request(0x22a008,slot);Request(0x22a00c);}catch{}
        device.Dispose();device=null;
    }
}
