using System;
using System.IO;
class PanelTest {
    static void Main() {
        if(BitConverter.ToString(PanelLink.Packet(6))!="55-AA-07-00-06-0C-01" ||
           BitConverter.ToString(PanelLink.Packet(17))!="55-AA-07-00-11-17-01" ||
           BitConverter.ToString(PanelLink.Packet(3,95))!="55-AA-08-00-03-5F-69-01")
           throw new Exception("Packet error");
        string info="{\"cmd\":\"info\",\"data\":{\"model\":\"TXW818-ST7701S-5.5inch-hor\",\"width\":960,\"height\":480,\"version\":\"2.7\"}}";
        PanelLink.Validate(info);
        foreach(string a in new []{"2.7","TXW818","960","480"}) {
          try { PanelLink.Validate(info.Replace(a,"1")); throw new Exception("Unexpected match"); }
          catch(InvalidDataException) {}
        }
        Console.WriteLine("Protocol OK");
    }
}
