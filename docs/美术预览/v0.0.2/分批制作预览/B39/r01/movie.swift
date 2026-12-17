import Foundation
import AVFoundation
// 按 30 Hz 收取原速 RGBA 帧，静音编码后逐帧解码检查。
let silent = URL(fileURLWithPath:CommandLine.arguments[1])
let w = 1120, h = 960, fps = 30
let writer = try AVAssetWriter(outputURL:silent,fileType:.mp4)
let settings:[String:Any] = [AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:w,AVVideoHeightKey:h, AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:6600000]]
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

let asset = AVURLAsset(url:silent)
let track=asset.tracks(withMediaType:.video).first!
let reader=try AVAssetReader(asset:asset)
let output=AVAssetReaderTrackOutput(track:track,outputSettings:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA])
reader.add(output)
precondition(reader.startReading())
var count=0
while output.copyNextSampleBuffer() != nil {count+=1}
precondition(reader.status == .completed && count == i && i == 540 && asset.tracks(withMediaType:.audio).isEmpty)
print("MP4:",count,track.naturalSize,track.nominalFrameRate,asset.duration.seconds)
