// how to build: swiftc -parse-as-library -O scripts/tools/mac-listen.swift -o mac-listen; needs macOS 26 and its English speech model
import Foundation
import Speech
import AVFoundation
@main struct M { static func main() async throws {
  let inst = await SpeechTranscriber.installedLocales
  FileHandle.standardError.write("installed: \(inst.map{$0.identifier})\n".data(using:.utf8)!)
  guard let loc = inst.first(where:{$0.identifier.hasPrefix("en")}) else { print("NO_EN_MODEL"); return }
  for p in CommandLine.arguments.dropFirst() {
    let t = SpeechTranscriber(locale: loc, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
    let a = SpeechAnalyzer(modules:[t])
    let f = try AVAudioFile(forReading: URL(fileURLWithPath:p))
    let col = Task { () -> [[Any]] in var o:[[Any]]=[]
      for try await r in t.results { for run in r.text.runs { if let tr = run.audioTimeRange { o.append([String(r.text[run.range].characters), tr.start.seconds, tr.end.seconds]) } } }
      return o }
    if let last = try await a.analyzeSequence(from: f) { try await a.finalizeAndFinish(through: last) } else { await a.cancelAndFinishNow() }
    let o = try await col.value
    let d = try JSONSerialization.data(withJSONObject: ["f": (p as NSString).lastPathComponent, "w": o])
    print(String(data:d,encoding:.utf8)!)
  } } }
