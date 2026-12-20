using System;
using System.Drawing;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

static class ProjectionTest {
    static void Require(bool ok,string error){if(!ok)throw new Exception(error);}
    static async Task Test(Form f){
        var primary=Screen.PrimaryScreen.Bounds;
        int count=Screen.AllScreens.Length;
        Require(Projector.Fit(new Size(1920,1080))==new Rectangle(53,0,853,480),"Aspect ratio");
        foreach(var size in new[]{new Size(1280,720),new Size(1440,720),new Size(1920,1080)}){
            using(var img=new Bitmap(size.Width,size.Height))
            using(var lcd=new Bitmap(960,480)){
                using(var g=Graphics.FromImage(img)){
                    g.Clear(Color.DarkGreen);
                    g.FillRectangle(Brushes.Red,0,0,30,size.Height);
                    g.FillRectangle(Brushes.Blue,size.Width-30,0,30,size.Height);
                }
                using(var g=Graphics.FromImage(lcd))g.DrawImage(img,Projector.Fit(size,true));
                var data=Projector.Encode(lcd);
                Require(PanelLink.Identical(data,(byte[])data.Clone()),"Duplicate frame");
                using(var stream=new MemoryStream(data))
                using(var frame=new Bitmap(stream)){
                    Require(frame.GetPixel(1,240).R>190&&frame.GetPixel(958,240).B>190,"Black side bars");
                }
                data[20]^=1;
                Require(!PanelLink.Identical(data,Projector.Encode(lcd)),"Frame change");
            }
        }
        Console.WriteLine("Full width and frame comparison OK");
        var source=new WindowCapture.Target{pid=Process.GetCurrentProcess().Id,hwnd=f.Handle};
        foreach(var mode in new[]{"window","mirror","extend"}){
            Require(Projector.Rate("60")==5&&Projector.Rate("24")==24,"Invalid rate filter");
            var p=new Projector{Fps=Projector.Rate("30"),Flip=true,Full=mode!="window"};
            int frames=0,green=0;
            using(var cover=new Form{BackColor=Color.Purple,Bounds=f.Bounds,StartPosition=FormStartPosition.Manual,ShowInTaskbar=false}){
                if(mode=="window")cover.Show();
                var task=p.Run(mode,source,(bytes,flip,label)=>{
                    using(var stream=new MemoryStream(bytes))
                    using(var frame=new Bitmap(stream)){
                        Require(frame.Width==960&&frame.Height==480&&bytes.Length<=PanelLink.MaxFrame&&flip,"Invalid frame");
                        if(label!=null)Console.WriteLine(label+" / "+bytes.Length+" B");
                        var c=frame.GetPixel(480,240);
                        if(c.G>200&&c.R<45&&c.B<45)Interlocked.Increment(ref green);
                    }
                    Interlocked.Increment(ref frames);
                });
                try{
                    for(int i=0;i<150&&!task.IsCompleted&&frames<35;i++){
                        await Task.Delay(100);
                        if(mode=="extend"&&Screen.AllScreens.Length==count+1){
                            foreach(var s in Screen.AllScreens)if(!s.Primary&&s.Bounds.X>=primary.Right){
                                var b=s.Bounds; f.Location=new Point(b.X+(b.Width-f.Width)/2,b.Y+(b.Height-f.Height)/2);
                            }
                        }
                        f.Invalidate();
                    }
                    if(task.IsCompleted)await task;
                    Require(frames>=4,"No frames "+mode);
                    if(mode=="window"){
                        Require(green>=3,"Captured unrelated window");
                        f.WindowState=FormWindowState.Minimized;
                        Require(await Task.WhenAny(task,Task.Delay(2200))==task,"Did not stop on minimize");
                        try{await task;throw new Exception("Missing window warning");}catch(IOException){}
                        f.WindowState=FormWindowState.Normal;
                    }
                    if(mode=="extend"){
                        Require(Screen.AllScreens.Length==count+1&&Screen.PrimaryScreen.Bounds==primary,"Wrong topology");
                        Require(green>0,"Missing window on secondary");
                    }
                    Console.WriteLine(mode+" OK: "+frames+" frames");
                }finally{
                    p.Stop();
                    try{task.GetAwaiter().GetResult();}catch(IOException){if(mode!="window")throw;}
                }
            }
            await Task.Delay(850);
            Require(Screen.AllScreens.Length==count&&Screen.PrimaryScreen.Bounds==primary,"Monitor cleanup");
        }
    }
    [STAThread] static int Main(){
        int rc=1;
        using(var f=new Form{Text="Leopard AC-02 · Test",BackColor=Color.Lime,Size=new Size(360,240),ShowInTaskbar=false,StartPosition=FormStartPosition.CenterScreen}){
            f.Shown+=async delegate{try{await Test(f);rc=0;}catch(Exception e){Console.WriteLine(e);}finally{f.Close();}};
            Application.Run(f);
        }
        return rc;
    }
}
