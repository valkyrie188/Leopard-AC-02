using System;
using System.Collections.Generic;
using System.Drawing;
using System.Windows.Forms;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Win32;

sealed partial class Studio {
    Projector projection;
    Task projectTask;
    List<WindowCapture.Target> targets=new List<WindowCapture.Target>();
    void SessionChanged(object sender,SessionSwitchEventArgs e){
        if(e.Reason==SessionSwitchReason.SessionLock||e.Reason==SessionSwitchReason.ConsoleDisconnect||
            e.Reason==SessionSwitchReason.RemoteDisconnect){
            if(!closing&&IsHandleCreated)BeginInvoke((Action)(()=>EndProjection(null,true)));
        }
    }
    void EndProjection(string error,bool reset){
        if(projection!=null){
            projection.Stop();
            projection=null;
            if(link!=null){
                link.MinGapMs=0;
                if(link.ClearOnExit!=null)link.Submit(link.ClearOnExit);
            }
            tray.Text="Leopard AC-02 · Bố cục cảm biến";
            Report("Projection stopped");
        }
        if(reset)Post(new {type="projectionEnd",error});
    }
    void Configure(Projector p,string[] parts){
        p.Fps=Projector.Rate(parts[2]);
        p.Flip=parts[3]=="180";
        p.Full=parts.Length>5&&parts[5]=="full";
        bool stable=parts.Length>6&&parts[6]=="steady";
        if(stable)p.Fps=Math.Min(p.Fps,20);
        if(link!=null)link.MinGapMs=stable?44:0;
    }
    async void ProjectionCommand(string message){
        try{
            var parts=message.Split(':');
            if(parts[1]=="end"){EndProjection(null,false);targets.Clear();return;}
            if(parts[1]=="list"){
                targets=test?new List<WindowCapture.Target>():WindowCapture.List();
                Post(new {type="targets",windows=targets});
                return;
            }
            if(parts.Length<4)return;
            if(parts[1]=="update"){if(projection!=null)Configure(projection,parts);return;}
            var mode=parts[1];
            if(mode!="window"&&mode!="extend"&&mode!="mirror")return;
            if(test||closing||link==null||link.Stop||projection!=null){
                Post(new {type="projectionEnd",error="Hãy kết nối màn hình USB trước."});return;
            }
            WindowCapture.Target source=null;
            if(mode=="window"){
                if(parts.Length>=5)source=targets.Find(t=>t.key==parts[4]);
                if(source==null)throw new Exception("Chọn lại cửa sổ cần phát.");
                source.Check();
            }
            targets.Clear();
            if(Visible&&mode=="extend"&&!Screen.PrimaryScreen.WorkingArea.Contains(Bounds))RestoreWindow();
            var p=new Projector();
            Configure(p,parts);
            projection=p;
            var active=link;
            using(var blank=new Bitmap(960,480))active.ClearOnExit=Projector.Encode(blank);
            active.Submit(active.ClearOnExit);
            var previous=projectTask;
            if(previous!=null&&!previous.IsCompleted)try{await previous;}catch{}
            if(projection!=p||closing)return;
            int queued=0;
            var preview=System.Diagnostics.Stopwatch.StartNew();
            projectTask=p.Run(mode,source,(bytes,flip,label)=>{
                if(Interlocked.Exchange(ref queued,1)!=0)return;
                BeginInvoke((Action)(()=>{
                    try{
                        if(projection!=p||closing||active!=link||active.Stop)return;
                        active.Submit(bytes);
                        if(label!=null){
                            tray.Text="Leopard AC-02 · "+label;
                            Report("Projection: "+mode+" / "+label+" / "+bytes.Length+" B / target "+p.Fps+" FPS / "+(p.Full?"full":"fit"));
                        }
                        if(label!=null||(Visible&&mode!="mirror"&&preview.ElapsedMilliseconds>=80)){
                            preview.Restart();
                            bool canPreview=Visible&&mode!="mirror"&&(mode!="extend"||Screen.PrimaryScreen.Bounds.Contains(Bounds));
                            Post(new {type="projected",label,flip,image=canPreview?Convert.ToBase64String(bytes):null});
                        }
                    }finally{Interlocked.Exchange(ref queued,0);}
                }));
            });
            try{await projectTask;}
            catch(Exception ex){
                if(projection==p&&!closing)EndProjection(ex.Message,true);
            }
        }catch(Exception ex){if(!closing)EndProjection(ex.Message,true);}
    }
}
