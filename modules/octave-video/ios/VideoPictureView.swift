import AVFoundation
import ExpoModulesCore
import UIKit

/// A video's picture without its sound. It has no clock of its own: it follows the audio engine,
/// which plays the song, so showing or hiding it never interrupts what's heard.
class VideoPictureView: ExpoView {
  /// Further apart than this, it jumps. Closer, it catches up by playing slightly faster or slower.
  private static let jumpSeconds = 0.25
  /// About one frame, which can't be noticed.
  private static let closeEnoughSeconds = 0.03
  private static let pausedToleranceSeconds = 0.01
  /// Lead for the player to get ready, so it can start at an exact moment.
  private static let startDelaySeconds = 0.06

  let onReady = EventDispatcher()

  private let player = AVPlayer()
  private var source: URL?
  private var loading: Task<Void, Never>?
  private var readyObservation: NSKeyValueObservation?
  private var isSeeking = false
  /// Whether it has reached the song's position, so the first frame shown is the right one.
  private var isInPlace = false
  private var hasReported = false
  /// Where the song was, and when, by the system's clock.
  private var anchor: (position: Double, time: Double, tempo: Double)?

  override class var layerClass: AnyClass { AVPlayerLayer.self }
  private var playerLayer: AVPlayerLayer { layer as! AVPlayerLayer }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    player.isMuted = true
    player.allowsExternalPlayback = false
    player.automaticallyWaitsToMinimizeStalling = false
    player.actionAtItemEnd = .pause
    playerLayer.player = player
    playerLayer.videoGravity = .resizeAspect
    readyObservation = playerLayer.observe(\.isReadyForDisplay) { [weak self] layer, _ in
      guard layer.isReadyForDisplay else { return }
      DispatchQueue.main.async { self?.reportReady() }
    }
  }

  deinit {
    loading?.cancel()
    player.pause()
  }

  func load(_ url: URL) {
    guard url != source else { return }
    source = url
    isSeeking = false
    isInPlace = false
    hasReported = false
    loading?.cancel()
    player.replaceCurrentItem(with: nil)
    loading = Task { @MainActor [weak self] in
      guard let picture = try? await Self.pictureOnly(url), !Task.isCancelled else { return }
      self?.player.replaceCurrentItem(with: AVPlayerItem(asset: picture))
    }
  }

  /// Leaves the sound out, so the player never touches the app's audio session.
  private static func pictureOnly(_ url: URL) async throws -> AVAsset? {
    let asset = AVURLAsset(url: url, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
    guard let video = try await asset.loadTracks(withMediaType: .video).first else { return nil }
    let (range, transform) = try await video.load(.timeRange, .preferredTransform)
    let composition = AVMutableComposition()
    let track = composition.addMutableTrack(
      withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
    try track?.insertTimeRange(range, of: video, at: range.start)
    track?.preferredTransform = transform
    return composition
  }

  /// Called several times a second with where the song is.
  func follow(position: Double, tempo: Double, isPlaying: Bool) {
    guard player.currentItem?.status == .readyToPlay,
      UIApplication.shared.applicationState != .background
    else {
      player.pause()
      return
    }

    guard isPlaying else {
      anchor = nil
      player.pause()
      if !isSeeking, abs(player.currentTime().seconds - position) > Self.pausedToleranceSeconds {
        seek(to: position)
      } else if !isSeeking {
        isInPlace = true
        reportReady()
      }
      return
    }

    // The song is heard a little after it's sent out, which is a lot after with Bluetooth.
    let session = AVAudioSession.sharedInstance()
    let delay = session.outputLatency + session.ioBufferDuration
    anchor = (max(position - delay * tempo, 0), CACurrentMediaTime(), tempo)
    if isSeeking { return }

    let drift = player.currentTime().seconds - anchor!.position
    if player.rate == 0 || abs(drift) > Self.jumpSeconds {
      // Past the end of the picture, when the sound is longer, the last frame stays.
      if let end = player.currentItem?.duration.seconds, anchor!.position >= end - 0.05 { return }
      seek(to: anchor!.position + 0.1 * tempo)
      return
    }
    let correction = abs(drift) > Self.closeEnoughSeconds ? min(max(drift, -0.1), 0.1) : 0
    let rate = Float(tempo * (1 - correction))
    if player.rate != rate { player.rate = rate }
  }

  private func reportReady() {
    guard isInPlace, playerLayer.isReadyForDisplay, !hasReported else { return }
    hasReported = true
    onReady()
  }

  private func seek(to seconds: Double) {
    isSeeking = true
    let item = player.currentItem
    player.seek(
      to: CMTime(seconds: seconds, preferredTimescale: 60_000), toleranceBefore: .zero, toleranceAfter: .zero
    ) { [weak self] _ in
      DispatchQueue.main.async {
        guard let self, self.player.currentItem === item else { return }
        self.isSeeking = false
        self.isInPlace = true
        self.start()
        self.reportReady()
      }
    }
  }

  /// Starts at the exact moment the song will have reached, however long the seek took.
  private func start() {
    guard let anchor else { return }
    let startTime = CACurrentMediaTime() + Self.startDelaySeconds
    let position = anchor.position + (startTime - anchor.time) * anchor.tempo
    player.setRate(
      Float(anchor.tempo),
      time: CMTime(seconds: position, preferredTimescale: 60_000),
      atHostTime: CMTime(seconds: startTime, preferredTimescale: 1_000_000_000)
    )
  }
}
