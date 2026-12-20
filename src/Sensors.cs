using System;
using System.Management;
using System.Threading;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;
using System.Diagnostics;

internal sealed class Sensors : IDisposable {
    [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
    [StructLayout(LayoutKind.Sequential)] struct Memory {
        public uint length,load;
        public ulong total,available,page,freePage,virt,freeVirt,extended;
    }
    [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx(ref Memory m);
    [StructLayout(LayoutKind.Sequential)] struct Usage { public uint gpu,mem; }
    [DllImport(@"nvml.dll")] static extern int nvmlInit_v2();
    [DllImport(@"nvml.dll")] static extern int nvmlShutdown();
    [DllImport(@"nvml.dll")] static extern int nvmlDeviceGetHandleByIndex_v2(uint index,out IntPtr h);
    [DllImport(@"nvml.dll")] static extern int nvmlDeviceGetTemperature(IntPtr h,uint type,out uint t);
    [DllImport(@"nvml.dll")] static extern int nvmlDeviceGetUtilizationRates(IntPtr h,out Usage u);
    [DllImport(@"nvml.dll")] static extern int nvmlDeviceGetPowerUsage(IntPtr h,out uint mw);
    [StructLayout(LayoutKind.Sequential)] struct VideoMemory { public ulong total,free,used; }
    [DllImport("nvml.dll")] static extern int nvmlDeviceGetClockInfo(IntPtr device,uint domain,out uint mhz);
    [DllImport("nvml.dll")] static extern int nvmlDeviceGetMemoryInfo(IntPtr device,out VideoMemory memory);
    volatile int ramRate;
    volatile bool ddr;
    public long? VramTotalMiB {get;private set;}
    public bool IsDDR {get{return ddr;}}
    void ReadMemoryRate(object unused){
        // Read the configured transfer rate once, off the window thread. Do not substitute the SPD rating.
        try {
            int rate=0;
            bool allDDR=true;
            using(var query=new ManagementObjectSearcher("SELECT ConfiguredClockSpeed, SMBIOSMemoryType FROM Win32_PhysicalMemory"))
            using(var modules=query.Get()){
                foreach(ManagementObject mod in modules)using(mod){
                    int speed=Convert.ToInt32(mod["ConfiguredClockSpeed"]);
                    int type=Convert.ToInt32(mod["SMBIOSMemoryType"]);
                    if(speed<=0||speed>32000||(rate!=0&&rate!=speed))return;
                    rate=speed;
                    allDDR&=type==20||type==21||type==22||type==24||type==26||type==34;
                }
            }
            ddr=rate>0&&allDDR;
            ramRate=rate;
        }catch(ManagementException){}catch(UnauthorizedAccessException){}catch(System.Runtime.InteropServices.COMException){}
        catch(Exception){ /* Missing WMI providers must not stop USB output. */ }
    }
    long previousIdle, previousTotal;
    bool nv;
    IntPtr gpuHandle;
    public Sensors() {
        ThreadPool.QueueUserWorkItem(ReadMemoryRate);
        long kernel,user;
        GetSystemTimes(out previousIdle,out kernel,out user);
        previousTotal=kernel+user;
        try {
            nv = nvmlInit_v2()==0;
            if(nv && nvmlDeviceGetHandleByIndex_v2(0,out gpuHandle)!=0) gpuHandle=IntPtr.Zero;
        } catch { gpuHandle=IntPtr.Zero; }
    }
    readonly Temperature thermometer=new Temperature();
    public bool Running {get {return thermometer.Running;}}
    public string Source {get {return thermometer.Source;}}
    public void ToggleHelper() {thermometer.Toggle();}
    public void Dispose() {thermometer.Dispose(); if(nv) nvmlShutdown();}
    public int? LastCpu {get; private set;}
    public object Sample() {
        int? cpu=null,gpu=null,temp=null,ram=null,watts=null,gpuclock=null;
        long? vram=null;
        int? ramclock=ramRate==0?(int?)null:ramRate;
        long idle,kernel,user;
        if(GetSystemTimes(out idle,out kernel,out user)) {
            long delta=kernel+user-previousTotal;
            if(delta>0) cpu=Math.Max(0,Math.Min(100,(int)Math.Round(100.0*(delta-idle+previousIdle)/delta)));
            previousTotal=kernel+user; previousIdle=idle;
        }
        var m=new Memory(); m.length=(uint)Marshal.SizeOf(m);
        if(GlobalMemoryStatusEx(ref m)) ram=(int)m.load;
        if(gpuHandle!=IntPtr.Zero) try {
            uint t,p; Usage u;
            if(nvmlDeviceGetTemperature(gpuHandle,0,out t)==0) temp=(int)t;
            if(nvmlDeviceGetUtilizationRates(gpuHandle,out u)==0) gpu=(int)u.gpu;
            if(nvmlDeviceGetPowerUsage(gpuHandle,out p)==0) watts=(int)Math.Round(p/1000.0);
        } catch {}
        if(gpuHandle!=IntPtr.Zero){
            try{
                uint mhz;
                if(nvmlDeviceGetClockInfo(gpuHandle,0,out mhz)==0&&mhz>0&&mhz<=12000)gpuclock=(int)mhz;
            }catch(EntryPointNotFoundException){}
            try{
                VideoMemory mGpu;
                if(nvmlDeviceGetMemoryInfo(gpuHandle,out mGpu)==0&&mGpu.total>0&&mGpu.used<=mGpu.total){
                    vram=(long)(mGpu.used>>20);
                    VramTotalMiB=(long)(mGpu.total>>20);
                }
            }catch(EntryPointNotFoundException){}
        }
        LastCpu=thermometer.Sample();
        return new {cpu,gpu,temp,ram,watts,cputemp=LastCpu,cpuclock=thermometer.ClockMHz,gpuclock,ramclock,vram};
    }
}
