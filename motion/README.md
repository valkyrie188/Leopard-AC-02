# Leopard AC-02 motion pack

Four original GLSL scenes for the 960 × 480 display. The renderer samples each scene at 1920 × 960, downsamples and adds bloom. Each 8-second cycle has 192 distinct frames. Editable text and live sensor widgets are defined in pack.py and are separate from the video.

Build the main application first. On Windows, use Python 3.12 with moderngl 5.13.0, glcontext 3.0.0, imageio-ffmpeg 0.8.2 and an OpenGL 3.3 GPU. Run these commands from the Leopard AC-02 source root.

```powershell
python motion/generate.py video core prism eclipse neon
python motion/pack.py pack
$work=(Resolve-Path '.cache\motion').Path
Start-Process -FilePath "$work\app\Leopard AC-02.exe" -WorkingDirectory $work -ArgumentList '--test' -WindowStyle Hidden -Wait
python motion/pack.py preview
```

The pack step writes the four templates to ../OpenPanel-3D and creates a disposable test host in .cache/motion. check.js uses the normal importer, checks video playback and JPEG size, and draws transparent widget overlays with fixed demonstration values. It does not open the serial port. The preview step uses these overlays to produce PNG, MP4 and GIF previews. Keep the test host separate from the installed app.

## Custom artwork with animated 3D effects

Run `python motion/duel.py render video pack "path-to-your-plate.jpg"` with the dependencies above. The renderer uses the input as a backdrop for projected fragments, light arcs and an armillary sphere. Anchors in shaders/duel.glsl and shaders/shards.glsl are tuned for a 1191 × 671 composition. The video is generated at 960 × 480, 24 fps, with an 8-second loop. Set the drive list in duel.py to match your computer. Open the resulting .openpanel in Leopard AC-02 1.4 or newer. Personal artwork and video are separate from the source release.

Use `python motion/duel.py pack plus` after rendering to package the same animation with live CPU, GPU and memory clocks, VRAM usage and the automatic drive strip. The Plus template requires Leopard AC-02 1.5.
