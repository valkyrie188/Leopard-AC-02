using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Text;
using System.Threading;
using Windows.Graphics;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using Windows.Graphics.DirectX.Direct3D11;
using Windows.Graphics.Imaging;

// Windows Graphics Capture supplies the selected window even if another app covers it.
// Never substitute a desktop crop when a window cannot be captured.
internal sealed class WindowCapture : IDisposable {
    [ComImport,Guid("3628E81B-3CAC-4C60-B7F4-23CE0E0C3356"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ItemFactory {
        [return:MarshalAs(UnmanagedType.IInspectable)] object CreateForWindow(IntPtr window,ref Guid iid);
    }
    [ComImport,Guid("5B0D3235-4DBA-4D44-865E-8F1D0E4FD04D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface BufferBytes { void GetBuffer(out IntPtr ptr,out uint length); }
    [DllImport("d3d11.dll")] static extern int D3D11CreateDevice(IntPtr adapter,int type,IntPtr software,uint flags,IntPtr levels,uint count,uint version,out IntPtr device,out int feature,out IntPtr context);
    [DllImport("d3d11.dll")] static extern int CreateDirect3D11DeviceFromDXGIDevice(IntPtr dxgi,[MarshalAs(UnmanagedType.IInspectable)]out object device);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out int pid);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd,StringBuilder title,int count);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd,int attr,out int value,int size);
    delegate bool Visitor(IntPtr hwnd,IntPtr lparam);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visitor callback,IntPtr lparam);
    public sealed class Target {
        internal IntPtr hwnd;
        internal int pid;
        public string title {get;set;}
        public string key {get;set;}
        internal void Check(){
            int owner;
            if(GetWindowThreadProcessId(hwnd,out owner)==0||owner!=pid||!IsWindowVisible(hwnd))
                throw new IOException("Cửa sổ đã đóng hoặc bị ẩn.");
            if(IsIconic(hwnd))throw new IOException("Cửa sổ đã thu nhỏ. Mở lại cửa sổ rồi chọn phát.");
        }
    }
    public static List<Target> List(){
        var result=new List<Target>();
        int self=Process.GetCurrentProcess().Id;
        EnumWindows(delegate(IntPtr h,IntPtr _){
            int pid,hidden;
            if(!IsWindowVisible(h)||IsIconic(h)||GetWindowThreadProcessId(h,out pid)==0||pid==self)return true;
            if(DwmGetWindowAttribute(h,14,out hidden,4)==0&&hidden!=0)return true;
            var name=new StringBuilder(240);
            if(GetWindowText(h,name,name.Capacity)>0&&name.ToString()!="Program Manager")
                result.Add(new Target{hwnd=h,pid=pid,title=name.ToString(),key=Guid.NewGuid().ToString("N")});
            return true;
        },IntPtr.Zero);
        return result;
    }
    static IDirect3DDevice CreateDevice(){
        IntPtr dev=IntPtr.Zero,ctx=IntPtr.Zero,dx=IntPtr.Zero;
        try {
            int level;
            Marshal.ThrowExceptionForHR(D3D11CreateDevice(IntPtr.Zero,1,IntPtr.Zero,32,IntPtr.Zero,0,7,out dev,out level,out ctx));
            var iid=new Guid("54EC77FA-1377-44E6-8C32-88FD5F44C84C");
            Marshal.ThrowExceptionForHR(Marshal.QueryInterface(dev,ref iid,out dx));
            object result;
            Marshal.ThrowExceptionForHR(CreateDirect3D11DeviceFromDXGIDevice(dx,out result));
            return (IDirect3DDevice)result;
        } finally {
            if(dx!=IntPtr.Zero)Marshal.Release(dx);
            if(ctx!=IntPtr.Zero)Marshal.Release(ctx);
            if(dev!=IntPtr.Zero)Marshal.Release(dev);
        }
    }
    GraphicsCaptureItem item;
    GraphicsCaptureSession session;
    Direct3D11CaptureFramePool pool;
    IDirect3DDevice device;
    SizeInt32 size;
    Target target;
    const DirectXPixelFormat Format=DirectXPixelFormat.B8G8R8A8UIntNormalized;
    volatile bool closed;
    void Closed(GraphicsCaptureItem sender,object args){closed=true;}
    public void Start(Target source){
        source.Check();
        if(!GraphicsCaptureSession.IsSupported())throw new IOException("Windows chưa hỗ trợ chụp cửa sổ.");
        var factory=(ItemFactory)WindowsRuntimeMarshal.GetActivationFactory(typeof(GraphicsCaptureItem));
        var iid=new Guid("79C3F95B-31F7-4EC2-A464-632EF5D30760");
        item=(GraphicsCaptureItem)factory.CreateForWindow(source.hwnd,ref iid);
        target=source;
        item.Closed+=Closed;
        size=item.Size;
        device=CreateDevice();
        pool=Direct3D11CaptureFramePool.CreateFreeThreaded(device,Format,2,size);
        session=pool.CreateCaptureSession(item);
        session.StartCapture();
    }
    public bool Draw(Graphics dest,CancellationToken token){
        target.Check();
        if(closed)throw new IOException("Cửa sổ đã đóng.");
        var next=size;
        using(var frame=pool.TryGetNextFrame()){
            if(frame==null)return false;
            next=frame.ContentSize;
            if(next.Width<1||next.Height<1)return false;
            if(next.Width==size.Width&&next.Height==size.Height){
                var op=SoftwareBitmap.CreateCopyFromSurfaceAsync(frame.Surface);
                try{
                    var timer=Stopwatch.StartNew();
                    while(op.Status==Windows.Foundation.AsyncStatus.Started){
                        if(timer.ElapsedMilliseconds>2000||token.IsCancellationRequested){
                            op.Cancel();token.ThrowIfCancellationRequested();throw new IOException("Chụp cửa sổ quá lâu.");
                        }
                        Thread.Sleep(1);
                    }
                    using(var data=op.GetResults())
                    using(var buffer=data.LockBuffer(BitmapBufferAccessMode.Read))
                    using(var reference=buffer.CreateReference()){
                        IntPtr ptr;uint length;
                        ((BufferBytes)reference).GetBuffer(out ptr,out length);
                        var plane=buffer.GetPlaneDescription(0);
                        if(plane.StartIndex<0||plane.Stride<size.Width*4||plane.StartIndex+(long)(size.Height-1)*plane.Stride+size.Width*4>length)
                            throw new IOException("Kích thước ảnh không hợp lệ.");
                        using(var image=new Bitmap(size.Width,size.Height,plane.Stride,PixelFormat.Format32bppRgb,IntPtr.Add(ptr,plane.StartIndex)))
                            dest.DrawImage(image,Projector.Fit(image.Size));
                    }
                    return true;
                }finally{if(op.Status!=Windows.Foundation.AsyncStatus.Started)op.Close();}
            }
        }
        size=next;
        pool.Recreate(device,Format,2,size);
        return false;
    }
    public void Dispose(){
        if(item!=null)item.Closed-=Closed;
        if(session!=null)session.Dispose();
        if(pool!=null)pool.Dispose();
        if(device!=null)device.Dispose();
    }
}
