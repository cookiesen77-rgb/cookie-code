import { AudioPlayer, type AudioPlayerStatus } from "app-cookieuikit";

export type { AudioPlayerStatus };

export function createAudioPlayer(): AudioPlayer {
  return new AudioPlayer();
}
