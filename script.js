const video = document.getElementById("camera");
const canvas = document.getElementById("output");
const ctx = canvas.getContext("2d");

const controls = document.getElementById("controls");

const delayInput = document.getElementById("delayInput");

const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");

const recordBtn = document.getElementById("recordBtn");
const stopRecordBtn = document.getElementById("stopRecordBtn");

const switchBtn = document.getElementById("switchBtn");

let stream;
let running = false;

let facingMode = "user";

let fps = 30;

let frameBuffer = [];
let bufferSize = 0;

let recorder;
let recordedChunks = [];

let zoom = 1;
let targetZoom = 1;

async function startCamera(){

if(stream){
stream.getTracks().forEach(t=>t.stop());
}

stream = await navigator.mediaDevices.getUserMedia({
video:{ facingMode:facingMode },
audio:false
});

video.srcObject = stream;

await video.play();

canvas.width = video.videoWidth;
canvas.height = video.videoHeight;

bufferSize = Math.min(delayInput.value * fps, 600);

running = true;

loop();

}

startBtn.onclick = startCamera;

stopBtn.onclick = () => {

running = false;

if(stream){
stream.getTracks().forEach(t=>t.stop());
}

frameBuffer = [];

};

switchBtn.onclick = () => {

facingMode = facingMode === "user" ? "environment" : "user";

startCamera();

};

async function loop(){

if(!running) return;

const bitmap = await createImageBitmap(video);

frameBuffer.push(bitmap);

if(frameBuffer.length > bufferSize){

const delayed = frameBuffer.shift();

zoom += (targetZoom - zoom) * 0.15;

ctx.save();

ctx.scale(zoom,zoom);

ctx.drawImage(
delayed,
0,
0,
canvas.width/zoom,
canvas.height/zoom
);

ctx.restore();

delayed.close();

}

requestAnimationFrame(loop);

}

recordBtn.onclick = () => {

recordedChunks = [];

const stream = canvas.captureStream(30);

recorder = new MediaRecorder(stream);

recorder.ondataavailable = e=>{
if(e.data.size>0){
recordedChunks.push(e.data);
}
};

recorder.start();

};

stopRecordBtn.onclick = ()=>{

if(recorder){

recorder.onstop = ()=>{

const blob = new Blob(recordedChunks,{type:"video/webm"});
const url = URL.createObjectURL(blob);

const a = document.createElement("a");
a.href = url;
a.download = "delayed-video.webm";

document.body.appendChild(a);
a.click();

URL.revokeObjectURL(url);

recordedChunks = [];

};

recorder.stop();

}

};

let controlsVisible = true;

canvas.addEventListener("click",()=>{

controlsVisible = !controlsVisible;

controls.style.display = controlsVisible ? "block" : "none";

});

let lastDistance = null;

canvas.addEventListener("touchmove",e=>{

if(e.touches.length===2){

const dx = e.touches[0].clientX - e.touches[1].clientX;
const dy = e.touches[0].clientY - e.touches[1].clientY;

const distance = Math.sqrt(dx*dx + dy*dy);

if(lastDistance){

const diff = distance - lastDistance;

targetZoom += diff * 0.005;
targetZoom = Math.max(1, Math.min(3, targetZoom));

}

lastDistance = distance;

}

});

canvas.addEventListener("touchend",()=>{

lastDistance = null;

});
