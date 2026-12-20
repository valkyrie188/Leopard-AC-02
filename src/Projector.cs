using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

internal sealed class Projector {
    [StructLayout(LayoutKind.Sequential)] struct Pointer { public int size,flags; public IntPtr icon; public Point pos; }
    [StructLayout(LayoutKind.Sequential)] struct IconData { public int isIcon,x,y; public IntPtr mask,color; }
    [DllImport("user32.dll")] static extern bool GetCursorInfo(ref Pointer info);
    [DllImport("user32.dll")] static extern bool GetIconInfo(IntPtr handle,out IconData data);
    [DllImport("user32.dll")] static extern bool DrawIconEx(IntPtr dc,int x,int y,IntPtr h,int w,int height,int step,IntPtr brush,int flags);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr handle);
    public static Rectangle Fit(Size s,bool full=false){
        if(full)return new Rectangle(0,0,960,480);
        double scale=Math.Min(960.0/s.Width,480.0/s.Height);
        int w=Math.Max(1,(int)Math.Round(s.Width*scale)),h=Math.Max(1,(int)Math.Round(s.Height*scale));
        return new Rectangle((960-w)/2,(480-h)/2,w,h);
    }
    static void Cursor(Graphics g,Rectangle bounds){
        var p=new Pointer{size=Marshal.SizeOf(typeof(Pointer))};
        IconData info;
        if(!GetCursorInfo(ref p)||p.flags!=1||!bounds.Contains(p.pos)||!GetIconInfo(p.icon,out info))return;
        try{
            var dc=g.GetHdc();
            try{DrawIconEx(dc,p.pos.X-bounds.X-info.x,p.pos.Y-bounds.Y-info.y,p.icon,0,0,0,IntPtr.Zero,3);}
            finally{g.ReleaseHdc(dc);}
        }finally{
            if(info.color!=IntPtr.Zero)DeleteObject(info.color);
            if(info.mask!=IntPtr.Zero)DeleteObject(info.mask);
        }
    }
    static readonly ImageCodecInfo Jpeg=ImageCodecInfo.GetImageEncoders().First(c=>c.FormatID==ImageFormat.Jpeg.Guid);
    public static int Rate(string value){
        int fps;
        if(int.TryParse(value,out fps)&&(fps==2||fps==5||fps==10||fps==15||fps==20||fps==24||fps==30))return fps;
        return 5;
    }
    static readonly long[] Quality={88,72,52,36,20,10,4};
    public static byte[] Encode(Bitmap image){
        int index=0;
        return Encode(image,ref index);
    }
    static byte[] Encode(Bitmap image,ref int index){
        using(var stream=new MemoryStream())
        using(var settings=new EncoderParameters(1)){
            for(int i=index;i<Quality.Length;i++){
                long q=Quality[i];
                stream.SetLength(0);
                using(var quality=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,q)){
                    settings.Param[0]=quality;
                    image.Save(stream,Jpeg,settings);
                    settings.Param[0]=null;
                }
                if(stream.Length<=PanelLink.MaxFrame){
                    index=stream.Length<PanelLink.MaxFrame*0.67?Math.Max(0,i-1):i;
                    return stream.ToArray();
                }
            }
        }
        throw new IOException("Ảnh vượt quá giới hạn 50 KB.");
    }
    readonly CancellationTokenSource cancel=new CancellationTokenSource();
    public volatile bool Flip,Full;
    public volatile int Fps=5;
    public void Stop(){cancel.Cancel();}
    public Task Run(string mode,WindowCapture.Target source,Action<byte[],bool,string> submit){
        return Task.Factory.StartNew(()=>Capture(mode,source,submit),CancellationToken.None,TaskCreationOptions.LongRunning,TaskScheduler.Default);
    }
    void Capture(string mode,WindowCapture.Target source,Action<byte[],bool,string> submit){
        var token=cancel.Token;
        using(var vdd=mode=="extend"?new VirtualScreen():null)
        using(var window=mode=="window"?new WindowCapture():null)
        using(var panel=new Bitmap(960,480,PixelFormat.Format24bppRgb)){
            string id=null;
            if(vdd!=null){vdd.Connect(token);id=vdd.Name;}
            else if(window!=null)window.Start(source);
            else if(mode=="mirror")id=Screen.PrimaryScreen.DeviceName;
            else throw new ArgumentException("Nguồn hình không hợp lệ.");
            Bitmap desktop=null,processing=null;
            Task encoder=null;
            var waiting=Stopwatch.StartNew();
            bool first=true;
            int qualityIndex=0,encoded=0;
            var timer=Stopwatch.StartNew();
            double deadline=0;
            Action<string,int> send=(label,rate)=>{
                if(token.IsCancellationRequested)return;
                bool flip=Flip;
                if(flip)panel.RotateFlip(RotateFlipType.Rotate180FlipNone);
                if(rate<=10||encoded++%rate==0)qualityIndex=0;
                var bytes=Encode(panel,ref qualityIndex);
                if(!token.IsCancellationRequested)submit(bytes,flip,first?label:null);
                first=false;
            };
            try{
                while(!token.IsCancellationRequested){
                    int fps=Math.Max(2,Math.Min(30,Fps));
                    var filter=fps>=20?InterpolationMode.Bilinear:InterpolationMode.HighQualityBilinear;
                    if(window!=null){
                        bool updated;
                        using(var g=Graphics.FromImage(panel)){
                            g.Clear(Color.Black);
                            g.InterpolationMode=filter;
                            updated=window.Draw(g,token);
                        }
                        if(updated){waiting.Restart(); send("Cửa sổ ứng dụng",fps);}
                        else if(waiting.ElapsedMilliseconds>5000)throw new IOException("Không có hình từ cửa sổ. Hãy mở lại hoặc chọn ứng dụng khác.");
                    }else{
                        if(vdd!=null)vdd.Check();
                        else if(Screen.PrimaryScreen.DeviceName!=id)throw new IOException("Màn hình chính đã thay đổi.");
                        var area=VirtualScreen.Bounds(id);
                        if(desktop==null||desktop.Size!=area.Size){
                            if(desktop!=null)desktop.Dispose();
                            desktop=new Bitmap(area.Width,area.Height,PixelFormat.Format32bppRgb);
                        }
                        using(var dc=Graphics.FromImage(desktop)){
                            dc.CopyFromScreen(area.Location,Point.Empty,area.Size,CopyPixelOperation.SourceCopy);
                            Cursor(dc,area);
                        }
                        // Capture into one bitmap while the other is scaled and encoded.
                        // Never queue more work or reuse a bitmap until the encoder has finished.
                        if(encoder!=null)encoder.GetAwaiter().GetResult();
                        if(token.IsCancellationRequested)break;
                        var captured=desktop;
                        desktop=processing;
                        processing=captured;
                        encoder=Task.Run(()=>{
                            using(var g=Graphics.FromImage(panel)){
                                g.Clear(Color.Black);
                                g.InterpolationMode=filter;
                                g.DrawImage(captured,Fit(area.Size,Full));
                            }
                            send((vdd==null?"Màn hình chính":"Màn hình mở rộng")+" · "+area.Width+" × "+area.Height,fps);
                        });
                    }
                    deadline+=1000.0/fps;
                    double now=timer.Elapsed.TotalMilliseconds;
                    if(deadline<now)deadline=now;
                    else token.WaitHandle.WaitOne((int)Math.Round(deadline-now));
                }
            }finally{
                try{if(encoder!=null)encoder.GetAwaiter().GetResult();}
                finally{
                    if(desktop!=null)desktop.Dispose();
                    if(processing!=null)processing.Dispose();
                }
            }
        }
    }
}
