using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Ports;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Win32;

internal sealed class PanelLink {
    const string RegistryPath = @"SYSTEM\CurrentControlSet\Enum\USB\VID_33C3&PID_7788";
    public const int MaxFrame = 50 * 1024;
    public static string[] Detect() {
        var ports = new List<string>();
        using(var root = Registry.LocalMachine.OpenSubKey(RegistryPath)) {
            if (root == null) return ports.ToArray();
            string[] active = SerialPort.GetPortNames();
            foreach(string id in root.GetSubKeyNames()) {
                using(var p = root.OpenSubKey(id + @"\Device Parameters")) {
                    if(p == null) continue;
                    string name = p.GetValue("PortName") as string;
                    if(name != null && Regex.IsMatch(name,@"^COM[0-9]+$") && active.Contains(name))
                        ports.Add(name);
                }
            }
        }
        return ports.Distinct().ToArray();
    }
    public static byte[] Packet(byte cmd, params byte[] data) {
        int size = data.Length + 7;
        var bytes = new byte[size];
        bytes[0]=0x55; bytes[1]=0xaa;
        bytes[2]=(byte)size; bytes[3]=(byte)(size>>8); bytes[4]=cmd;
        data.CopyTo(bytes,5);
        int check = bytes.Sum(x => (int)x);
        bytes[size-2]=(byte)check; bytes[size-1]=(byte)(check>>8);
        return bytes;
    }
    static void Write(SerialPort port,byte[] data) { port.Write(data,0,data.Length); }
    public static void Validate(string info) {
        var json = new JavaScriptSerializer();
        var response = json.Deserialize<Dictionary<string,object>>(info);
        var d = response["data"] as Dictionary<string,object>;
        if (d == null || Convert.ToInt32(d["width"]) != 960 || Convert.ToInt32(d["height"]) != 480 ||
            Convert.ToString(d["model"]) != "TXW818-ST7701S-5.5inch-hor" ||
            !new []{"2.7","2,7"}.Contains(Convert.ToString(d["version"])))
            throw new InvalidDataException("Màn hình khác model hoặc firmware 2.7. Đã dừng để tránh gửi sai định dạng.");
    }
    static void Identify(SerialPort port) {
        Thread.Sleep(500);
        Write(port, new byte[]{255,217,255,217});
        Write(port, new byte[4]);
        Thread.Sleep(200);
        port.DiscardInBuffer();
        Write(port,Packet(6));
        var data = new List<byte>();
        var watch = Stopwatch.StartNew();
        while (watch.ElapsedMilliseconds < 3300 && data.Count < 8192) {
            try { data.Add((byte)port.ReadByte()); }
            catch(TimeoutException) { continue; }
            int start = data.IndexOf(123), end = data.LastIndexOf(125);
            if (start < 0 || end != data.Count-1) continue;
            string json = Encoding.UTF8.GetString(data.ToArray(),start,end-start+1);
            try { Validate(json); return; }
            catch(InvalidDataException) { throw; }
            catch(Exception) { /* Partial JSON with nested objects. */ }
        }
        throw new IOException("Màn hình chưa trả lời lệnh nhận diện. Hãy rút cắm lại USB rồi thử lại.");
    }

    // The writer owns the port from open to disposal. Only keep the most recent frame.
    public volatile bool Stop=false;
    public volatile int Brightness = 95;
    public volatile int Count;
    public volatile int Received;
    readonly object gate=new object();
    byte[] latest;
    readonly Stopwatch sampleClock=Stopwatch.StartNew();
    int sampleBase;
    double rate;
    public double SampleFps(){
        double seconds=sampleClock.Elapsed.TotalSeconds;
        if(seconds>=1.8){
            int total=Count;
            rate=Math.Round((total-sampleBase)/seconds,1);
            sampleBase=total;
            sampleClock.Restart();
        }
        return rate;
    }
    public volatile byte[] ClearOnExit=null;
    public volatile bool Holding=false;
    public volatile int MinGapMs=0;
    public static bool Identical(byte[] a,byte[] b){
        if(a==null||b==null||a.Length!=b.Length)return false;
        for(int i=0;i<a.Length;i++)if(a[i]!=b[i])return false;
        return true;
    }
    public void Submit(byte[] data) {
        if(data.Length >= 4 && data.Length <= MaxFrame && data[0]==255 && data[1]==216 &&
           data[data.Length-2]==255 && data[data.Length-1]==217)
            lock(gate){latest=data; Received++; Monitor.Pulse(gate);}
    }
    public void Run(Action<string> started) {
        var ports=Detect();
        if(ports.Length != 1) throw new IOException(ports.Length==0 ?
            "Không thấy màn hình. Kiểm tra cáp USB của màn hình." : "Có nhiều màn hình cùng mã USB. Chỉ kết nối một màn hình.");
        using(var port = new SerialPort(ports[0],2000000,Parity.None,8,StopBits.One)) {
            port.ReadTimeout=120; port.WriteTimeout=1600;
            port.DtrEnable=true; port.RtsEnable=true;
            port.Open();
            Identify(port);
            if(Stop) return;
            int light=Brightness;
            Write(port,Packet(3,(byte)light));
            Thread.Sleep(90);
            Write(port,Packet(17));
            sampleClock.Restart();
            started(ports[0]);
            Stopwatch pulse=Stopwatch.StartNew();
            byte[] frame=null;
            Stopwatch repeat=Stopwatch.StartNew();
            while(!Stop) {
                byte[] next;
                lock(gate){
                    if(latest==null&&!Stop)Monitor.Wait(gate,80);
                    // A delayed capture must not cause several USB writes in a burst.
                    while(!Stop&&latest!=null&&frame!=null&&MinGapMs>0){
                        int ms=MinGapMs-(int)repeat.ElapsedMilliseconds;
                        if(ms<=0)break;
                        Monitor.Wait(gate,ms);
                    }
                    next=latest;
                    latest=null;
                }
                if(Stop)break;
                bool stable=MinGapMs>0;
                if(stable&&Identical(frame,next))next=null;
                frame=next??frame;
                if(!port.IsOpen) throw new IOException("Mất kết nối USB.");
                if (light!=Brightness) {
                    light=Brightness;
                    Write(port,Packet(3,(byte)light));
                }
                if(pulse.ElapsedMilliseconds>=1500) {
                    Write(port,Packet(17)); pulse.Restart();
                    if(port.BytesToRead>0) port.DiscardInBuffer();
                }
                // The panel retains the last image. Packet 17 still maintains the USB link.
                Holding=stable&&frame!=null&&next==null&&repeat.ElapsedMilliseconds>500;
                if(frame!=null && (next!=null || (!stable&&repeat.ElapsedMilliseconds>650))){
                    Write(port,frame);
                    if(next!=null)Count++; // Do not count a keepalive repeat as fresh video.
                    repeat.Restart();
                }
            }
            var clear=ClearOnExit;
            if(clear!=null&&port.IsOpen)Write(port,clear);
        }
    }
}
