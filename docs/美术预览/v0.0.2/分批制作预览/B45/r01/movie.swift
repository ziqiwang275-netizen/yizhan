import Foundation
import AVFoundation
let args = CommandLine.arguments
let out = URL(fileURLWithPath: args[1])
let w = 1280, h = 1440, fps = 30
let writer = try AVAssetWriter(outputURL:out,fileType:.mp4)
let settings:[String:Any] = [AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:w,AVVideoHeightKey:h, AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:8000000]]
let input = AVAssetWriterInput(mediaType:.video,outputSettings:settings)
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:w,kCVPixelBufferHeightKey as String:h])
writer.add(input)
guard writer.startWriting() else { fatalError(writer.error.debugDescription) }
writer.startSession(atSourceTime:.zero)
let stdin = FileHandle.standardInput
var i = 0
while true {
 var frame=Data()
 while frame.count<w*h*4 { let chunk=stdin.readData(ofLength:w*h*4-frame.count); if chunk.isEmpty{break}; frame.append(chunk) }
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
let result=AVURLAsset(url:out)
print(i,result.duration.seconds,result.tracks(withMediaType:.video).first!.nominalFrameRate)
