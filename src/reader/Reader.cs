using System;
using System.Diagnostics;
using System.IO.MemoryMappedFiles;
using System.Threading;
using System.Reflection;
using LibreHardwareMonitor.Hardware;

[assembly: AssemblyTitle("Leopard AC-02 CPU")]
[assembly: AssemblyProduct("Leopard AC-02")]
[assembly: AssemblyDescription("Leopard AC-02 CPU")]

static class Reader {
    static int Priority(string name) {
        string[] order={"Core (Tctl/Tdie)","Core (Tdie)","CPU Package","Core (Tctl)","Core Max","CPU Die","Core Average"};
        for(int i=0;i<order.Length;i++)
            if(name.Equals(order[i],StringComparison.OrdinalIgnoreCase))return i;
        return name.StartsWith("CPU Core",StringComparison.OrdinalIgnoreCase)?order.Length:99;
    }
    static int Read(Computer pc,out int mhz) {
        int best=99, value=0,cores=0;
        double sum=0;
        mhz=0;
        foreach(var hw in pc.Hardware) {
            if(hw.HardwareType!=HardwareType.Cpu)continue;
            hw.Update();
            foreach(var sensor in hw.Sensors) {
                if(sensor.SensorType==SensorType.Clock && sensor.Value>=50 && sensor.Value<=12000){
                    string name=sensor.Name;
                    if(name=="Cores (Average)")mhz=(int)Math.Round(sensor.Value.Value);
                    else if((name.StartsWith("Core #")||name.StartsWith("CPU Core #"))&&
                            name.IndexOf("Effective",StringComparison.OrdinalIgnoreCase)<0){
                        sum+=sensor.Value.Value;cores++;
                    }
                }
                if(sensor.SensorType!=SensorType.Temperature)continue;
                int rank=Priority(sensor.Name);
                float? v=sensor.Value;
                if(v>=1 && v<=125 && rank<best) {
                    best=rank;
                    value=(int)Math.Round(v.Value,MidpointRounding.AwayFromZero);
                }
            }
        }
        if(mhz==0&&cores>0)mhz=(int)Math.Round(sum/cores);
        return value;
    }
    // Only the CPU reader needs UAC. No device controls or paths accepted via IPC.
    static int Main(string[] args) {
        int pid; Guid key;
        if(args.Length!=2 || !int.TryParse(args[0],out pid) || !Guid.TryParseExact(args[1],"N",out key))return 2;
        string token="Leopard AC-02-"+key.ToString("N");
        try {
            using(var owner=Process.GetProcessById(pid))
            using(var stop=EventWaitHandle.OpenExisting(token))
            using(var map=MemoryMappedFile.OpenExisting(token+"-value",MemoryMappedFileRights.Write))
            using(var data=map.CreateViewAccessor(0,16,MemoryMappedFileAccess.Write)){
                if(owner.HasExited||stop.WaitOne(0))return 0;
                var pc=new Computer {IsCpuEnabled=true};
                try {
                    pc.Open();
                    do {
                        int mhz;
                        data.Write(0,Read(pc,out mhz));
                        data.Write(4,mhz);
                        data.Write(8,DateTime.UtcNow.Ticks);
                    } while(!owner.HasExited && !stop.WaitOne(1000));
                } finally {pc.Close();}
            }
            return 0;
        } catch {return 1;}
    }
}
