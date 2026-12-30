import ExpoModulesCore

public class OctaveVideoModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OctaveVideo")

    AsyncFunction("splitVideo") { (video: URL, audio: URL, cover: URL) async throws -> [String: Any] in
      try await splitVideo(video, audio: audio, cover: cover)
    }

    View(VideoPictureView.self) {
      Events("onReady")

      Prop("source") { (view: VideoPictureView, source: URL) in
        view.load(source)
      }

      AsyncFunction("follow") { (view: VideoPictureView, position: Double, tempo: Double, isPlaying: Bool) in
        view.follow(position: position, tempo: tempo, isPlaying: isPlaying)
      }
    }
  }
}
