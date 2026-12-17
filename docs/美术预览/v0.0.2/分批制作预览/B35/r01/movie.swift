import Foundation
import AVFoundation
// 输入为按顺序渲染的 RGBA 帧，以及同一时间轴的单声道 WAV。
let args = CommandLine.arguments
let out = URL(fileURLWithPath: args[1])
let dir = URL(fileURLWithPath: args[2])
let silent = dir.appendingPathComponent("frames.mov")
let w = 1080, h = 960, fps = 30
let writer = try AVAssetWriter(outputURL:silent,fileType:.mov)
let settings:[String:Any] = [AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:w,AVVideoHeightKey:h, AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:4300000]]
let input = AVAssetWriterInput(mediaType:.video,outputSettings:settings)
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:w,kCVPixelBufferHeightKey as String:h])
writer.add(input)
guard writer.startWriting() else { fatalError(writer.error.debugDescription) }
writer.startSession(atSourceTime:.zero)
let stdin = FileHandle.standardInput
var i = 0
while true {
 let frame = stdin.readData(ofLength:w*h*4)
 if frame.isEmpty {break}
 precondition(frame.count == w*h*4)
 while !input.isReadyForMoreMediaData {
   if writer.status == .failed {fatalError(writer.error.debugDescription)}
   usleep(2000)
 }
 var pixel:CVPixelBuffer?
 CVPixelBufferPoolCreatePixelBuffer(nil,adaptor.pixelBufferPool!,&pixel)
 let b = pixel!
 CVPixelBufferLockBaseAddress(b,[])
 let stride = CVPixelBufferGetBytesPerRow(b)/4
 let ptr = CVPixelBufferGetBaseAddress(b)!.assumingMemoryBound(to:UInt32.self)
 frame.withUnsafeBytes { raw in
  let src = raw.bindMemory(to:UInt32.self)
  for y in 0..<h {
   for x in 0..<w {
    let a = src[y*w+x]
    ptr[y*stride+x] = (a & 0xff00ff00) | ((a >> 16) & 255) | ((a & 255) << 16)
   }
  }
 }
 CVPixelBufferUnlockBaseAddress(b,[])
 precondition(adaptor.append(b,withPresentationTime:CMTime(value:Int64(i),timescale:Int32(fps))))
 i += 1
}
input.markAsFinished()
let wait = DispatchSemaphore(value:0)
writer.finishWriting { wait.signal() }
wait.wait()
precondition(writer.status == .completed)
let movie = AVMutableComposition()
for (url,type) in [(silent, AVMediaType.video),(dir.appendingPathComponent("track.wav"),AVMediaType.audio)] {
 let asset = AVURLAsset(url:url)
 let track = movie.addMutableTrack(withMediaType:type,preferredTrackID:kCMPersistentTrackID_Invalid)!
 try track.insertTimeRange(CMTimeRange(start:.zero,duration:asset.duration),of:asset.tracks(withMediaType:type)[0],at:.zero)
}
let exp = AVAssetExportSession(asset:movie,presetName:AVAssetExportPresetHighestQuality)!
exp.outputURL=out
exp.outputFileType = .mp4
exp.exportAsynchronously { wait.signal() }
wait.wait()
guard exp.status == .completed else {fatalError(exp.error.debugDescription)}
let result=AVURLAsset(url:out)
print(i,result.duration.seconds,result.tracks(withMediaType:.audio).count,result.tracks(withMediaType:.video).first!.nominalFrameRate)
