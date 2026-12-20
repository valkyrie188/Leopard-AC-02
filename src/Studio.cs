using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("Leopard AC-02")]
[assembly: System.Reflection.AssemblyDescription("Leopard AC-02")]
[assembly: System.Reflection.AssemblyProduct("Leopard AC-02")]
[assembly: System.Reflection.AssemblyVersion("1.6.0.0")]

sealed partial class Studio : Form {
    readonly WebView2 view = new WebView2();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    readonly System.Windows.Forms.Timer clock=new System.Windows.Forms.Timer(){Interval=1000};
    readonly Sensors sensors=new Sensors();
    readonly Volumes volumes=new Volumes();
    readonly bool test, start, cpu, trayStart, sensorOnLogin;
    readonly ToolStripMenuItem loginItem=new ToolStripMenuItem("Khởi động cùng Windows");
    readonly EventWaitHandle showRequested, liveRequested, cpuRequested;
    Startup.Mode loginMode;
    bool waitingForUsb,booted,closing;
    bool lastReading,extendOnce;
    readonly int requestedRate;
    readonly string importPath;
    string home;
    PanelLink link;
    Task sender;
    bool ready;
    int seconds;
    void Report(string message) {
        if(!start) return;
        try {
            var folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OpenPanel");
            Directory.CreateDirectory(folder);
            File.AppendAllText(Path.Combine(folder,"live.log"),
            DateTime.Now.ToString("s")+"  "+message+Environment.NewLine); } catch {}
    }
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [STAThread] static int Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool test=args.Contains("--test");
        if(!test && args.Length==1 && args[0]=="--enable-startup"){
            try {
                if(Startup.Read()==Startup.Mode.Disabled)Startup.Set(Startup.Mode.Tray);
                return 0;
            } catch(Exception e) {MessageBox.Show(e.Message,"Leopard AC-02");return 1;}
        }
        bool owned;
        string name=test?"Leopard AC-02Test":"Leopard AC-02";
        using(var show=new EventWaitHandle(false,EventResetMode.AutoReset,name+".Show"))
        using(var live=new EventWaitHandle(false,EventResetMode.AutoReset,name+".Live"))
        using(var sensor=new EventWaitHandle(false,EventResetMode.AutoReset,name+".Cpu"))
        using(var single=new Mutex(true,name,out owned)) {
            if(!owned) {
                if(!args.Contains("--tray") && !test){
                    if(args.Contains("--live"))live.Set();
                    if(args.Contains("--cpu"))sensor.Set();
                    show.Set();
                }
                return 0;
            }
            using(var app=new Studio(args,show,live,sensor)){
                if(app.trayStart) {
                    // Create both handles without showing the editor on login.
                    var handle=app.Handle;
                    var webHandle=app.view.Handle;
                    app.BeginInvoke((Action)app.StartEditor);
                    Application.Run();
                }else Application.Run(app);
            }
        }
        return 0;
    }
    Studio(string[] args,EventWaitHandle show,EventWaitHandle live,EventWaitHandle sensor) {
        showRequested=show;liveRequested=live;cpuRequested=sensor;
        cpu=args.Contains("--cpu");trayStart=args.Contains("--tray");
        sensorOnLogin=args.Contains("--sensor");
        extendOnce=args.Contains("--extend");
        string rate=args.FirstOrDefault(a=>a.StartsWith("--fps="));
        if(rate!=null)requestedRate=Projector.Rate(rate.Substring(6));
        var fileArg=args.FirstOrDefault(a=>a.StartsWith("--import="));
        if(fileArg!=null)importPath=fileArg.Substring(9);
        test=args.Contains("--test");start=args.Contains("--live");
        Text="Leopard AC-02"; BackColor=Color.FromArgb(15,16,20);
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.Manual;
        var bounds=Screen.PrimaryScreen.WorkingArea;
        ClientSize=new Size(Math.Min(1260,bounds.Width-30),Math.Min(808,bounds.Height-60));
        MinimumSize=new Size(Math.Min(880,bounds.Width),Math.Min(585,bounds.Height));
        PlaceOnPrimary();
        view.Dock=DockStyle.Fill;
        view.DefaultBackgroundColor=BackColor;
        Controls.Add(view);
        tray.Text=Text; tray.Icon=Icon;
        tray.MouseClick+=delegate(object sender,MouseEventArgs e){
            if(e.Button==MouseButtons.Left)RestoreWindow();
        };
        tray.MouseDoubleClick+=delegate(object sender,MouseEventArgs e){
            if(e.Button==MouseButtons.Left)RestoreWindow();
        };
        var menu=new ContextMenuStrip();
        menu.Items.Add("Mở Leopard AC-02",null,delegate { RestoreWindow(); });
        menu.Items.Add("Về bố cục cảm biến",null,delegate { EndProjection(null,true); });
        Microsoft.Win32.SystemEvents.SessionSwitch+=SessionChanged;
        menu.Items.Add(loginItem);
        loginItem.Click+=delegate { SetLogin(loginItem.Checked?Startup.Mode.Disabled:Startup.Mode.Tray); };
        menu.Opening+=delegate {SyncLogin();};
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Dừng phát và thoát",null,delegate { Close(); });
        tray.ContextMenuStrip=menu;
        tray.Visible=!test||trayStart;
        Shown+=delegate { StartEditor(); };
        Resize+=delegate {
            // Some shell actions minimize without sending SC_MINIMIZE.
            if(!closing&&!restoring&&IsHandleCreated&&WindowState==FormWindowState.Minimized)
                BeginInvoke((Action)(()=>{if(!closing&&!restoring&&WindowState==FormWindowState.Minimized)ToTray();}));
        };
        ResizeEnd+=delegate { if(projection!=null&&Visible&&WindowState==FormWindowState.Normal)PlaceOnPrimary(); };
        clock.Tick+=delegate { Tick(); };
        FormClosed+=delegate {
            closing=true;clock.Stop(); tray.Dispose();
            Microsoft.Win32.SystemEvents.SessionSwitch-=SessionChanged;
            EndProjection(null,true);
            if(link!=null) link.Stop=true;
            if(projectTask!=null)try{projectTask.Wait(2200);}catch{}
            if(sender!=null) sender.Wait(4500);
            volumes.Dispose(); sensors.Dispose();
            if(trayStart)Application.ExitThread();
        };
    }
    async void StartEditor(){
        if(booted)return;
        booted=true;
        try { await Boot(); }
        catch(Exception ex){ if(!closing){ Error(ex); Close(); } }
    }
    bool restoring;
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hwnd,int cmd);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
    protected override void WndProc(ref Message m){
        // Hide while the window still has normal desktop coordinates.
        if(m.Msg==0x112 && (m.WParam.ToInt64()&0xfff0)==0xf020 && !closing && tray.Visible){
            ToTray();return;
        }
        base.WndProc(ref m);
    }
    void ToTray(){
        if(closing)return;
        Hide();
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
    }
    void PlaceOnPrimary(){
        var area=Screen.PrimaryScreen.WorkingArea;
        if(area.Contains(Bounds)&&IsHandleCreated)return;
        MinimumSize=new Size(Math.Min(880,area.Width),Math.Min(585,area.Height));
        int width=Math.Min(area.Width,Math.Max(MinimumSize.Width,Width));
        int height=Math.Min(area.Height,Math.Max(MinimumSize.Height,Height));
        Bounds=new Rectangle(area.X+(area.Width-width)/2,area.Y+(area.Height-height)/2,width,height);
    }
    void RestoreWindow() {
        if(closing||restoring||IsDisposed)return;
        restoring=true;
        try{
            if(WindowState!=FormWindowState.Normal)WindowState=FormWindowState.Normal;
            if(IsIconic(Handle))ShowWindow(Handle,9);
            PlaceOnPrimary();
            Show();
            // STARTUPINFO can suppress the first native Show even when Form.Visible is true.
            if(!IsWindowVisible(Handle))ShowWindow(Handle,5);
            if(IsIconic(Handle))ShowWindow(Handle,9);
            PlaceOnPrimary();
            view.Visible=true;
            PerformLayout();BringToFront();Activate();SetForegroundWindow(Handle);
            view.Focus();view.Invalidate(true);
            SyncLogin();
        }finally{restoring=false;}
    }
    void SyncLogin(string error=null) {
        try { if(!test)loginMode=Startup.Read(); }
        catch(Exception ex) {error=ex.Message;}
        loginItem.Checked=loginMode!=Startup.Mode.Disabled;
        Post(new {type="login",enabled=loginItem.Checked,sensor=loginMode==Startup.Mode.TrayWithSensor,error});
    }
    void SetLogin(Startup.Mode mode){
        try {
            if(test)loginMode=mode;
            else Startup.Set(mode);
            SyncLogin();
        }catch(Exception ex){
            SyncLogin(ex.Message);
            if(!Visible)tray.ShowBalloonTip(4000,"Leopard AC-02",ex.Message,ToolTipIcon.Warning);
        }
    }
    void Error(Exception e) {
        if(test) File.WriteAllText("test-error.txt",e.ToString());
        else MessageBox.Show(e.Message,Text);
    }
    async Task Boot() {
        var data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OpenPanel",test?"Test":"Profile");
        var opts=new CoreWebView2EnvironmentOptions("--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows");
        var env=await CoreWebView2Environment.CreateAsync(null,data,opts);
        await view.EnsureCoreWebView2Async(env);
        var web=view.CoreWebView2;
        web.Settings.AreDefaultContextMenusEnabled=false;
        web.Settings.AreDevToolsEnabled=false;
        web.Settings.IsZoomControlEnabled=false;
        web.Settings.AreBrowserAcceleratorKeysEnabled=false;
        web.Settings.IsStatusBarEnabled=false;
        view.AllowExternalDrop=false;
        home=new Uri(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"ui","index.html")).AbsoluteUri;
        web.DownloadStarting+=(o,e)=>{
            var name=Path.GetFileName(e.ResultFilePath);
            if(!name.EndsWith(".openpanel",StringComparison.OrdinalIgnoreCase)) { e.Cancel=true;return; }
            e.Handled=true;
            var deferral=e.GetDeferral();
            BeginInvoke((Action)(()=>{
                try {
                    if(test) {e.ResultFilePath=Path.GetFullPath("export-test.openpanel");return;}
                    using(var dlg=new SaveFileDialog(){Filter="Mẫu Leopard AC-02|*.openpanel",FileName=name,DefaultExt="openpanel"}) {
                        if(dlg.ShowDialog(this)!=DialogResult.OK) {e.Cancel=true;return;}
                        e.ResultFilePath=dlg.FileName;
                    }
                } catch(Exception ex) {e.Cancel=true;Error(ex);}
                finally {deferral.Complete();}
            }));
        };
        web.NavigationStarting+=(o,e)=>{ if(e.Uri!=home || ready) e.Cancel=true; };
        web.NewWindowRequested+=(o,e)=>{ e.Handled=true; };
        web.PermissionRequested+=(o,e)=>{ e.State=CoreWebView2PermissionState.Deny; };
        web.WebMessageReceived+=(o,e)=> {
            if(e.Source!=home) return;
            try { Receive(e.TryGetWebMessageAsString()); } catch(Exception ex) { Error(ex); }
        };
        web.Navigate(home);
    }
    void Post(object o) {
        if(ready && !closing && !IsDisposed) view.CoreWebView2.PostWebMessageAsJson(json.Serialize(o));
    }
    void Tick() {
        string port="";
        try { port=String.Join(", ",PanelLink.Detect()); } catch {}
        if(showRequested.WaitOne(0)){
            RestoreWindow();
            if(liveRequested.WaitOne(0)&&link==null)Post(new {type="auto"});
            if(cpuRequested.WaitOne(0))Post(new {type="cpu"});
        }
        var sample=sensors.Sample();
        var source=sensors.Source;
        if(lastReading!=(source!="")){
            lastReading=source!="";
            Report(lastReading?"CPU temperature available / "+source+" / "+sensors.LastCpu+" C":"CPU temperature unavailable");
        }
        double usbFps=link==null?0:link.SampleFps();
        Post(new { type="sample",stats=sample,helper=sensors.Running,source,port,frames=link==null?0:link.Count,usbFps,holding=link!=null&&link.Holding,
            drives=volumes.Snapshot,vramTotal=sensors.VramTotalMiB,ddr=sensors.IsDDR });
        if(waitingForUsb && port.Length>0 && link==null) {
            waitingForUsb=false;
            Post(new {type="auto"});
        }
        seconds++;
        if(seconds==5) Report("Local volumes detected: "+volumes.Snapshot.Length);
        if(seconds==12)Report("Sensor check: "+json.Serialize(sample)+" / VRAM total MiB "+sensors.VramTotalMiB);
        if(link!=null && (seconds==5||seconds==12||seconds==30||seconds==60)) Report("USB JPEG frames written: "+link.Count+" / submitted: "+link.Received+" / USB FPS: "+usbFps+(link.Holding?" (static)":""));
    }
    // The path comes only from the process command line. The web editor receives file bytes.
    async Task ImportOnLaunch(){
        try{
            var info=new FileInfo(importPath);
            if(!info.Exists||!info.Extension.Equals(".openpanel",StringComparison.OrdinalIgnoreCase)||info.Length>65*1024*1024)
                throw new InvalidDataException("Cần tệp .openpanel cục bộ tối đa 65 MiB.");
            using(var input=info.OpenRead()){
                var buffer=new byte[196608];
                int count;
                while((count=await input.ReadAsync(buffer,0,buffer.Length))>0){
                    if(closing)return;
                    Post(new {type="importPart",bytes=Convert.ToBase64String(buffer,0,count)});
                }
            }
            Post(new {type="importDone",sensor=sensorOnLogin});
        } catch(Exception e){Report("Template import error: "+e.Message);Post(new {type="warning",message=e.Message});}
    }
    async void Receive(string msg) {
        if(msg=="import:ok"||msg=="import:failed"||msg=="import:playing"){Report(msg);return;}
        if(msg.StartsWith("projection:")){ProjectionCommand(msg);return;}
        if(msg=="ready") {
            ready=true;SyncLogin();
            waitingForUsb=!test&&trayStart&&start;
            if(waitingForUsb)tray.Text="Leopard AC-02 · Đang chờ màn hình USB";
            Tick(); clock.Start();
            if(trayStart)Report("Tray startup: visible="+Visible+" icon="+tray.Visible+" registered="+loginItem.Checked);
            if(test) {
                try {
                    if(trayStart){
                        await Task.Delay(1800);
                        var result=await view.CoreWebView2.ExecuteScriptAsync("!!t && document.getElementById('screen').width===960 && document.title==='Leopard AC-02'");
                        foreach(Startup.Mode mode in Enum.GetValues(typeof(Startup.Mode)))
                            if(Startup.Parse(Startup.Command(mode))!=mode)throw new Exception("Startup command mismatch");
                        bool hidden=!Visible&&tray.Visible&&ready;
                        showRequested.Set();
                        Tick();
                        bool restored=Visible && IsWindowVisible(Handle) && !IsIconic(Handle) && WindowState==FormWindowState.Normal;
                        WindowState=FormWindowState.Minimized;
                        await Task.Delay(300);
                        bool minimized=!Visible;
                        RestoreWindow();
                        await Task.Delay(180);
                        bool reopened=Visible&&IsWindowVisible(Handle)&&!IsIconic(Handle)&&view.Visible&&Screen.PrimaryScreen.WorkingArea.Contains(Bounds);
                        for(int i=0;i<3;i++){
                            var area=Screen.PrimaryScreen.WorkingArea;
                            Location=new Point(area.Right+191,area.Top+74);
                            var command=Message.Create(Handle,0x112,(IntPtr)0xf020,IntPtr.Zero);
                            WndProc(ref command);
                            minimized&=!Visible;
                            showRequested.Set();Tick();
                            await Task.Delay(100);
                            reopened&=Visible&&IsWindowVisible(Handle)&&!IsIconic(Handle)&&area.Contains(Bounds)&&view.Visible&&view.Width>500;
                        }
                        var viewport=await view.CoreWebView2.ExecuteScriptAsync("innerWidth>500 && innerHeight>300 && !document.hidden");
                        File.WriteAllText("tray-test.json",json.Serialize(new {hidden,restored,minimized,reopened,web=(result=="true"&&viewport=="true")}));
                        Close();return;
                    }
                    await Task.Delay(3500);
                    using(var file=File.Create("preview.png")) await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
                    File.WriteAllText("test.json",await view.CoreWebView2.ExecuteScriptAsync("studioTest()"));
                } catch(Exception ex) { Error(ex); }
                Close();
            } else {
                if(start&&!trayStart) Post(new {type="auto"});
                if(importPath!=null){
                    if(!trayStart)RestoreWindow();
                    await ImportOnLaunch();
                }
                if(cpu) Post(new {type="cpu"});
                else if(sensorOnLogin&&importPath==null) Post(new {type="loginSensor"});
            }
        } else if(msg=="login:off")SetLogin(Startup.Mode.Disabled);
        else if(msg=="login:on")SetLogin(Startup.Mode.Tray);
        else if(msg=="login:sensor")SetLogin(Startup.Mode.TrayWithSensor);
        else if(msg=="sensor" && !test) {
            try { sensors.ToggleHelper(); Tick(); }
            catch(Exception ex){ Report(ex.Message);Post(new {type="warning",message=ex.Message}); }
        } else if(msg=="tray") ToTray();
        else if(msg.StartsWith("start:") && link==null && !test) {
            waitingForUsb=false;
            tray.Text="Leopard AC-02 · Đang kết nối";
            var active=new PanelLink {Brightness=Light(msg)};
            link=active;
            Post(new {type="opening"});
            string error=null;
            sender=Task.Run(()=>{
                try {
                    active.Run(port=>{
                        Report("Verified TXW818-ST7701S 960x480 FW 2.7 / "+port);
                        BeginInvoke((Action)(()=>{
                            if(closing)return;
                            tray.Text="Leopard AC-02 · Đang phát trên "+port;
                            Post(new {type="live",port,extend=extendOnce,rate=requestedRate});
                            extendOnce=false;
                        }));
                    });
                } catch(UnauthorizedAccessException) {error="Cổng USB đang bận. Hãy thoát ứng dụng khác đang phát lên màn hình.";}
                catch(Exception ex) { error=ex.Message; }
            });
            await sender;
            Report(error??"Stopped");
            EndProjection(null,true);
            link=null;
            if(closing)return;
            tray.Text=error==null?"Leopard AC-02 · Đã dừng phát":"Leopard AC-02 · Lỗi kết nối USB";
            if(!Visible && error!=null)tray.ShowBalloonTip(5000,"Leopard AC-02",error,ToolTipIcon.Warning);
            Post(new {type="stopped",error});
        } else if(msg=="stop" && link!=null) { EndProjection(null,true);link.Stop=true; }
        else if(msg.StartsWith("light:") && link!=null) link.Brightness=Light(msg);
        else if(msg.StartsWith("jpg:") && projection==null && link!=null && msg.Length<69000)
            {link.Submit(Convert.FromBase64String(msg.Substring(4)));link.ClearOnExit=null;}
        else if(msg.StartsWith("png:") && !test) {
            using(var dlg=new SaveFileDialog(){Filter="Ảnh PNG|*.png",FileName="Leopard AC-02.png"}) {
                if(dlg.ShowDialog(this)==DialogResult.OK)
                    File.WriteAllBytes(dlg.FileName,Convert.FromBase64String(msg.Substring(4)));
            }
        }
    }
    static int Light(string msg) {return Math.Min(100,Math.Max(5,int.Parse(msg.Substring(6))));}
}
