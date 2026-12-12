// Two browser contexts talk to each other through the public PeerJS cloud: messages + video call + audio call + decline.
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://localhost:3030";
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const mk = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["camera", "microphone"] }); const p = await c.newPage(); const errs=[]; p.on("pageerror", e => errs.push(String(e))); p.errs=errs; await p.goto(BASE + "/?noboot&clean"); await p.waitForFunction(() => window.Comms && Comms.status === "ok", null, { timeout: 30000 }).catch(()=>{}); return p; };
const A = await mk(), B = await mk();
const res = []; const ok = (n, p, d="") => { res.push(p); console.log((p ? "PASS " : "FAIL ") + n + (d ? " — " + d : "")); };
const idA = await A.evaluate(() => Comms.myId), idB = await B.evaluate(() => Comms.myId);
const stA = await A.evaluate(() => Comms.status), stB = await B.evaluate(() => Comms.status);
ok("both peers register with the PeerJS cloud server", stA === "ok" && stB === "ok", idA + " / " + idB + " / " + stA + "," + stB);
if (stA !== "ok" || stB !== "ok") { console.log("PeerJS cloud unreachable from this sandbox; aborting comms checks"); await b.close(); process.exit(2); }
ok("IDs are short and different", idA !== idB && idA.length <= 8);
// Messages through the UI
await A.evaluate(id => WM.open("messages", { convo: id }), idB);
await A.waitForTimeout(400);
await A.fill('.window[data-app="messages"] .msg-in input', "hello from A 👋");
await A.keyboard.press("Enter");
await B.waitForFunction(id => (Comms.msgs[id] || []).some(m => m.text.includes("hello from A")), idA, { timeout: 20000 }).then(() => ok("B receives A's message over the data connection", true), () => ok("B receives A's message over the data connection", false));
ok("B gets a notification banner + unread badge", await B.evaluate(() => !!document.querySelector(".banner") && (OS.badges.messages || 0) >= 1));
await A.waitForFunction(() => document.querySelector(".bub-st") && /Delivered/.test(document.querySelector(".bub-st").textContent), null, { timeout: 8000 }).then(() => ok("A sees Delivered status", true), () => ok("A sees Delivered status", false));
await B.evaluate(id => WM.open("messages", { convo: id }), idA); await B.waitForTimeout(400);
await B.fill('.window[data-app="messages"] .msg-in input', "reply from B"); await B.keyboard.press("Enter");
await A.waitForFunction(id => (Comms.msgs[id] || []).some(m => m.from === "them" && m.text === "reply from B"), idB, { timeout: 15000 }).then(() => ok("A receives B's reply (blue/gray bubbles)", true), () => ok("A receives B's reply", false));
await A.screenshot({ path: "/workspace/macweb/shot-messages.png" });
// Video call
await A.evaluate(id => Comms.startCall(id, "video"), idB);
await B.waitForFunction(() => Comms.call && Comms.call.status === "ringing", null, { timeout: 15000 }).then(() => ok("B shows incoming FaceTime banner", true), () => ok("B shows incoming FaceTime banner", false));
ok("banner has Accept/Decline", await B.evaluate(() => [...document.querySelectorAll(".banner .btn")].map(x => x.textContent).join(",")) === "Decline,Accept");
await B.click(".banner .btn.green");
const live = async p => p.waitForFunction(() => { const v = document.querySelector(".window[data-app=facetime] video.remote"); return Comms.call && Comms.call.status === "active" && v && v.videoWidth > 0; }, null, { timeout: 25000 }).then(() => true, () => false);
const [la, lb] = await Promise.all([live(A), live(B)]);
ok("video call connects on both sides with remote video frames", la && lb, "A:" + la + " B:" + lb);
await A.waitForTimeout(1500);
await A.screenshot({ path: "/workspace/macweb/shot-facetime.png" });
await A.evaluate(() => { Comms.toggleMute(); Comms.toggleCam(); });
ok("mute + camera toggles work", await A.evaluate(() => Comms.call.muted && Comms.call.camOff && !Comms.call.local.getAudioTracks()[0].enabled && !Comms.call.local.getVideoTracks()[0].enabled));
await A.evaluate(() => Comms.hangup());
await B.waitForFunction(() => !Comms.call || Comms.call.status === "ended", null, { timeout: 10000 }).then(() => ok("end button hangs up the other side", true), () => ok("end button hangs up the other side", false));
await A.waitForTimeout(2000);
// Audio call, declined
await B.evaluate(id => Comms.startCall(id, "audio"), idA);
await A.waitForFunction(() => Comms.call && Comms.call.status === "ringing" && Comms.call.kind === "audio", null, { timeout: 15000 }).then(() => ok("A gets incoming phone call", true), () => ok("A gets incoming phone call", false));
await A.click(".banner .btn.red");
await B.waitForFunction(() => Comms.call && Comms.call.status === "ended" && /Declined/.test(Comms.call.reason), null, { timeout: 10000 }).then(() => ok("decline reaches the caller", true), () => ok("decline reaches the caller", false));
await B.waitForTimeout(2000);
// Audio call, accepted
await B.evaluate(id => Comms.startCall(id, "audio"), idA);
await A.waitForFunction(() => Comms.call && Comms.call.status === "ringing", null, { timeout: 15000 });
await A.evaluate(() => Comms.answer());
const act = async p => p.waitForFunction(() => Comms.call && Comms.call.status === "active" && Comms.call.remote && Comms.call.remote.getAudioTracks().length > 0, null, { timeout: 20000 }).then(() => true, () => false);
const [aa, ab] = await Promise.all([act(A), act(B)]);
ok("audio-only call connects with remote audio track", aa && ab);
await B.screenshot({ path: "/workspace/macweb/shot-phone.png" });
await B.evaluate(() => Comms.hangup());
const bad = [...A.errs, ...B.errs]; ok("no page errors", bad.length === 0, bad.join("|"));
console.log(res.filter(Boolean).length + "/" + res.length + " passed");
await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
