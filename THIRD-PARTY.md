# Third-party software

Leopard AC-02 source is MIT licensed. The following dependencies retain their own terms.

- [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/tree/v0.9.6) 0.9.6, unmodified DLLs from the official .NET Framework package. The library is available under MPL-2.0. [Corresponding source](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/archive/refs/tags/v0.9.6.zip). See licenses/lhm-LICENSE.txt and licenses/lhm-NOTICE.txt for the library and bundled components.
- [Microsoft.Web.WebView2](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3537.50) 1.0.3537.50, unmodified SDK components. See licenses/WebView2-LICENSE.txt and licenses/WebView2-NOTICE.txt. The Windows setup includes the signed [Evergreen Bootstrapper](https://developer.microsoft.com/microsoft-edge/webview2/) to install the shared WebView2 Runtime if missing. The portable ZIP does not include the bootstrapper.
- [PawnIO](https://pawnio.eu/) is optional for CPU temperature. The driver and installer are not bundled. Setup can download [PawnIO Setup 2.2.0](https://github.com/namazso/PawnIO.Setup/releases/tag/2.2.0) directly from the publisher.
- Windows, .NET Framework and the optional NVIDIA driver providing NVML are system components and are not distributed with Leopard AC-02.

The build downloads the SDK, hardware monitoring package and notices from the pinned upstream URLs in build.ps1. The source archive contains no third-party executables or drivers.

## Optional virtual display

[Parsec Virtual Display Driver](https://builds.parsec.app/vdd/parsec-vdd-0.45.0.0.exe) is a separate proprietary system component for Extend. No Parsec driver, installer or remote desktop client is bundled.

The C# adapter uses the device interface and protocol documented by [nomi-san/parsec-vdd](https://github.com/nomi-san/parsec-vdd/blob/master/core/parsec-vdd.h).

```
/*
 * Copyright (c) 2023, Nguyen Duy <wuuyi123@gmail.com> All rights reserved.
 * GitHub repo: https://github.com/nomi-san/parsec-vdd/
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 *   * Redistributions of source code must retain the above copyright notice,
 *     this list of conditions and the following disclaimer.
 *   * Redistributions in binary form must reproduce the above copyright
 *     notice, this list of conditions and the following disclaimer in the
 *     documentation and/or other materials provided with the distribution.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 *
 */
```
