import AVFoundation
import ExpoModulesCore
import UIKit

final class NoSoundException: Exception, @unchecked Sendable {
  override var code: String { "ERR_NO_SOUND" }
  override var reason: String { "The video has no sound" }
}

final class ExtractionFailedException: GenericException<String>, @unchecked Sendable {
  override var code: String { "ERR_EXTRACTION_FAILED" }
  override var reason: String { "Couldn't extract the sound: \(param)" }
}

private let coverSize = CGSize(width: 1000, height: 1000)

/// Writes a video's sound and a still from it to their own files. The video itself isn't changed.
/// Returns the picture's size, or zeros if there's only sound.
func splitVideo(_ video: URL, audio: URL, cover: URL) async throws -> [String: Any] {
  let asset = AVURLAsset(url: video, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
  guard let sound = try await asset.loadTracks(withMediaType: .audio).first else {
    throw NoSoundException()
  }
  try await extract(sound, of: asset, to: audio)

  guard let picture = try await asset.loadTracks(withMediaType: .video).first else {
    return ["width": 0, "height": 0, "hasCover": false]
  }
  let (naturalSize, transform) = try await picture.load(.naturalSize, .preferredTransform)
  let size = CGRect(origin: .zero, size: naturalSize).applying(transform).size
  let hasCover = (try? await saveStill(from: asset, to: cover)) != nil
  return ["width": abs(size.width), "height": abs(size.height), "hasCover": hasCover]
}

private func extract(_ sound: AVAssetTrack, of asset: AVAsset, to file: URL) async throws {
  let composition = AVMutableComposition()
  let range = try await sound.load(.timeRange)
  guard let track = composition.addMutableTrack(
    withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)
  else {
    throw ExtractionFailedException("no track")
  }
  // Kept at its original time, so the sound and the picture share one timeline.
  try track.insertTimeRange(range, of: sound, at: range.start)

  // Only what the library shows. Phone videos also carry where they were filmed.
  let kept: [AVMetadataKey] = [.commonKeyTitle, .commonKeyArtist, .commonKeyAlbumName, .commonKeyArtwork]
  let metadata = (try? await asset.load(.commonMetadata)) ?? []
  let tags = metadata.filter { item in item.commonKey.map(kept.contains) ?? false }

  // Copies the sound as it is. What doesn't fit an M4A file is converted to AAC instead.
  var failure = "unsupported"
  for preset in [AVAssetExportPresetPassthrough, AVAssetExportPresetAppleM4A] {
    guard let session = AVAssetExportSession(asset: composition, presetName: preset),
      session.supportedFileTypes.contains(.m4a)
    else { continue }
    try? FileManager.default.removeItem(at: file)
    session.outputURL = file
    session.outputFileType = .m4a
    session.metadata = tags
    await session.export()
    if session.status == .completed { return }
    failure = session.error?.localizedDescription ?? failure
  }
  throw ExtractionFailedException(failure)
}

private func saveStill(from asset: AVAsset, to file: URL) async throws {
  let generator = AVAssetImageGenerator(asset: asset)
  generator.appliesPreferredTrackTransform = true
  generator.maximumSize = coverSize
  // Some way in, as videos often open on black.
  let duration = try await asset.load(.duration)
  let time = CMTimeMultiplyByFloat64(duration, multiplier: 0.2)
  let still = try await generator.image(at: time).image
  guard let jpeg = UIImage(cgImage: still).jpegData(compressionQuality: 0.85) else {
    throw ExtractionFailedException("no still")
  }
  try jpeg.write(to: file)
}
