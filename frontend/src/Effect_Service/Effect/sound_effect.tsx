
import React from 'react';

const SFX_PATH       = '/Audio/Effect/button/welcome_button.mp3';
const ANIME_CLICK    = '/Audio/Effect/button/animeThankful.mp3';
const DATA_STREAMING = '/Audio/Effect/button/data_streaming.mp3';
const slideOff       = '/Audio/Effect/button/off.mp3';
const slideOn        = '/Audio/Effect/button/on.mp3';

// ---------- global sound-effects switch ----------
let sfxEnabled = true;

/** Call this when the user toggles Sound Effects ON/OFF. */
export function setSoundEffectsEnabled(enabled: boolean) {
  sfxEnabled = enabled;
  if (!enabled) {
    stopCurrentSfx();
    stopWeatherSound();   // ✅ បន្ថែមនេះ
  }
}

/** Pause & rewind the currently playing one-shot SFX. */
export function stopCurrentSfx() {
  if (currentSfx) {
    currentSfx.pause();
    currentSfx.currentTime = 0;
    currentSfx = null;
  }
}

// ---------- shared one-shot player ----------
let currentSfx: HTMLAudioElement | null = null;

function playSfx(path: string, volume: number) {
  if (!sfxEnabled) return;          // ← user turned SFX off → do nothing
  stopCurrentSfx();                 // ← only one SFX at a time
  const audio = new Audio(path);
  audio.currentTime = 0;
  audio.volume = volume;
  currentSfx = audio;
  audio.play().catch(() => {});
  audio.addEventListener("ended", () => {
    if (currentSfx === audio) currentSfx = null;
  });
}

// ---------- public helpers ----------
export const playAnimeClick     = () => playSfx(ANIME_CLICK, 0.5);
export const playButtonSound    = () => playSfx(SFX_PATH, 0.7);
export const playSlideOn        = () => playSfx(slideOn, 0.7);
export const playSlideOff       = () => playSfx(slideOff, 0.7);
export const playDataStreamingEffect = () => playSfx(DATA_STREAMING, 0.7);


interface SoundButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const SoundButton: React.FC<SoundButtonProps> = ({ onClick, children, ...props }) => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    playButtonSound();
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <button onClick={handleClick} {...props}>
      {children}
    </button>
  );
};
export default {SoundButton};



let weatherAudio: HTMLAudioElement | null = null;

export function playWeatherSound(soundPath: string) {
  if (!sfxEnabled) return;
  if (weatherAudio) {
    weatherAudio.pause();
    weatherAudio.currentTime = 0;
  }
  if (!soundPath) return;
  weatherAudio = new Audio(soundPath);
  weatherAudio.loop = true;
  weatherAudio.volume = 0.6;
  weatherAudio.play().catch(() => {});
}

export function stopWeatherSound() {
  if (weatherAudio) {
    weatherAudio.pause();
    weatherAudio.currentTime = 0;
    weatherAudio = null;
  }
}