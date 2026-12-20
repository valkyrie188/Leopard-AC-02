using System;
using System.IO;
using System.Collections.Generic;
using System.Threading;

internal sealed class Volumes : IDisposable {
    readonly Timer timer;
    int busy;
    volatile Volume[] latest=new Volume[0];
    public sealed class Volume {
        public string id;
        public long total,free,used;
        public Volume(string letter,long capacity,long available) {
            id=letter;total=capacity;free=available;used=capacity-available;
        }
    }
    public Volumes(){timer=new Timer(Refresh,null,0,5000);}
    public Volume[] Snapshot {get{return latest;}}
    void Refresh(object ignored) {
        if(Interlocked.Exchange(ref busy,1)!=0)return;
        var result=new List<Volume>();
        try {
            foreach(var drive in DriveInfo.GetDrives()){
                try {
                    if(drive.DriveType!=DriveType.Fixed && drive.DriveType!=DriveType.Removable)continue;
                    if(!drive.IsReady)continue;
                    long total=drive.TotalSize,free=drive.TotalFreeSpace;
                    if(total>0 && free>=0 && free<=total)result.Add(new Volume(drive.Name.Substring(0,2),total,free));
                } catch(IOException){} catch(UnauthorizedAccessException){}
            }
            latest=result.ToArray();
        } catch(IOException){} catch(UnauthorizedAccessException){}
        finally {Interlocked.Exchange(ref busy,0);}
    }
    public void Dispose(){timer.Dispose();}
}
