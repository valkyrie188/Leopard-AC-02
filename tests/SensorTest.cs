using System;
using System.Threading;
static class SensorTest {
    static int Main(){
        using(var t=new Temperature()) {
            t.Toggle();
            int ok=0;
            for(int i=0;i<25;i++){
                Thread.Sleep(1000);
                var value=t.Sample();
                Console.WriteLine("CPU {0} {1} C, {2} MHz",t.Source,value,t.ClockMHz);
                if(value.HasValue && ++ok==3)return 0;
                if(!t.Running)break;
            }
        }
        return 1;
    }
}
