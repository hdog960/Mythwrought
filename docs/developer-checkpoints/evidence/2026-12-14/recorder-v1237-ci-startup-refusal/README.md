# Recorder v1237 Linux startup refusal

The Recorder workflow checked out `a59c6b8381e2d587e78d0b1951dadac505f6f010` with Recorder SHA-256 `385200f526c2754ac0e947030f37cc2479bd8c62176225d18a637d8808462931`. Its native Recorder suite passed. The installed manual capture failed on pinned Chromium `145.0.7632.6` with Vulkan SwiftShader. The workflow did not reach automatic capture or cold replay. [GitHub Actions job](https://github.com/hdog960/Mythwrought/actions/runs/49395010129/job/152029097988)

The trusted request was held for 3669.1 ms. The control became active after 3666.3 ms, which was 516.3 ms after the test's original stop deadline. The trusted stop arrived 2.8 ms after activation with the rendered-frame counter still at 82. `ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=codec_name,width,height,duration,nb_read_frames` independently found one H.264 frame, 596 × 368, and a duration of 0.033300 seconds.

The archived proof and clip retain the original failed result. SHA-256 values from the downloaded files are recorded below.

| File | SHA-256 |
| --- | --- |
| [Workflow proof](original-video-proof.json) | `9c1a6943e574d8f07bd936fd57677aff263c78ea35df7465143bd13e9568deeb` |
| [Stock game image](real-game-932x430.png) | `33d91cabc2be40a2e0f3a1002f6534df2c53fdc4099d27e89f9d93bd339e26f0` |
| [Refused clip](real-original-game-three-second.mp4) | `94776e188357debe81500cf73178c92f0f4f36bf6008e312287b0b40ad722b8` |
