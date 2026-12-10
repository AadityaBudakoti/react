#!/usr/bin/env node
/**
 * Generates the preview's demo video (batch 7a) with ffmpeg: a slow gradient with a
 * drifting square and a soft A-major chord, 20 s, no network and nothing licensed.
 * The outputs are committed (apps/preview/src/media-assets/), so the build does not
 * need ffmpeg; rerun this only to change the clip.  Usage: node scripts/make-media.mjs
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const out = (f) => fileURLToPath(new URL(`../apps/preview/src/media-assets/${f}`, import.meta.url));
const V =
  "gradients=s=480x270:c0=0x1a0f2e:c1=0x5b2a86:c2=0xd6457a:c3=0xff9e6d:n=4:speed=0.015:d=20:r=24,format=yuv420p," +
  "drawbox=x='240+150*sin(t*0.6)-30':y='135+70*cos(t*0.9)-30':w=60:h=60:color=white@0.35:t=fill";
const A = "aevalsrc='0.08*(sin(2*PI*220*t)+sin(2*PI*277.18*t)+sin(2*PI*329.63*t))*(0.6+0.4*sin(2*PI*0.25*t))':s=44100:d=20";
const common = ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", V, "-f", "lavfi", "-i", A];
execFileSync("ffmpeg", [...common, "-c:v", "libvpx", "-b:v", "160k", "-auto-alt-ref", "0", "-c:a", "libvorbis", "-q:a", "0", "-ac", "1", "-shortest", out("clip.webm")], { stdio: "inherit" });
execFileSync("ffmpeg", [...common, "-c:v", "libx264", "-profile:v", "baseline", "-pix_fmt", "yuv420p", "-b:v", "140k", "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-movflags", "+faststart", "-shortest", out("clip.mp4")], { stdio: "inherit" });
console.log("wrote clip.webm and clip.mp4");
