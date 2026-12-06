let hand,pose,face;const faceOnly=new URL(self.location.href).searchParams.get('task')==='face';const poseOnly=new URL(self.location.href).searchParams.get('task')==='pose';
const ready=(async()=>{
 const {FilesetResolver,HandLandmarker,ImageSegmenter,FaceDetector}=await import('./assets/vision.mjs');
 const files=await FilesetResolver.forVisionTasks(new URL('./assets/wasm',self.location.href).href);
 if(faceOnly){face=await FaceDetector.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/face.tflite',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO',minDetectionConfidence:.6});self.postMessage({type:'ready',backend:'CPU'});return}
 const Task=poseOnly?ImageSegmenter:HandLandmarker,model=poseOnly?'selfie.tflite':'hand.task';
 const options=poseOnly?{outputConfidenceMasks:true,outputCategoryMask:false}:{numHands:2,minHandDetectionConfidence:.7,minHandPresenceConfidence:.7,minTrackingConfidence:.65};
 const create=delegate=>Task.createFromOptions(files,{...options,canvas:new OffscreenCanvas(1,1),baseOptions:{modelAssetPath:new URL('./assets/'+model,self.location.href).href,delegate},runningMode:'VIDEO'});
 const probe=instance=>{const c=new OffscreenCanvas(640,360);c.getContext('2d').fillRect(0,0,640,360);const times=[];for(let i=0;i<4;i++){const start=performance.now();if(poseOnly)instance.segmentForVideo(c,i*16,r=>{r.confidenceMasks[0].getAsFloat32Array()});else instance.detectForVideo(c,i*16);if(i)times.push(performance.now()-start)}return times.sort((a,b)=>a-b)[1]};
 let instance,backend='GPU',gpuMs=null,cpuMs=null;
 try{instance=await create('GPU');gpuMs=probe(instance)}catch(e){instance?.close();instance=null}
 let cpu;try{cpu=await create('CPU');cpuMs=probe(cpu)}catch(e){cpu?.close();cpu=null;if(!instance)throw e}
 if(cpu&&(!instance||cpuMs<gpuMs)){instance?.close();instance=cpu;backend='CPU'}else{cpu?.close()}
 if(poseOnly)pose=instance;else hand=instance;
 self.postMessage({type:'ready',backend,gpuMs,cpuMs});
})();
ready.catch(e=>self.postMessage({type:'error',message:e.message}));
self.onmessage=async({data})=>{
 if(data.type!=='frame')return;
 const {bitmap,time,session,needMask}=data;
 try{
  await ready;const begin=performance.now();
  if(faceOnly){const result=face.detectForVideo(bitmap,time);self.postMessage({type:'faces',faces:result.detections.map(d=>({x:d.boundingBox.originX/bitmap.width,y:d.boundingBox.originY/bitmap.height,w:d.boundingBox.width/bitmap.width,h:d.boundingBox.height/bitmap.height})),time,session})}
  else if(!poseOnly){const result=hand.detectForVideo(bitmap,time);self.postMessage({type:'hands',result,time,session})}
  if(poseOnly){pose.segmentForVideo(bitmap,time,r=>{
   const m=r.confidenceMasks?.[0];const mask=m?new Float32Array(m.getAsFloat32Array()):null;
   self.postMessage({type:'mask',mask,width:m?.width||0,height:m?.height||0,session},mask?[mask.buffer]:[]);
  });}
  self.postMessage({type:'done',session,cost:performance.now()-begin});
 }catch(e){self.postMessage({type:'error',message:e.message,session})}
 finally{bitmap.close()}
};
