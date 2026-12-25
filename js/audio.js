/* Audio controller for 'christmas three v.mp4' starting & looping at second 11.0 */
(function (global) {
  'use strict';

  const START_OFFSET = 11.0;
  const END_TRIM_SECONDS = 5.0;

  class MusicController {
    constructor(mediaEl) {
      this.media = mediaEl;
      this.targetVolume = 0.9;
      this.muted = false;
      this.fadeRaf = null;
      this.started = false;

      if (this.media) {
        this.media.volume = 0;
        this.media.addEventListener('loadedmetadata', () => {
          this.seekToStart();
        });
        this.media.addEventListener('ended', () => {
          this.seekToStart();
          this.media.play().catch(() => {});
        });
        this.media.addEventListener('timeupdate', () => {
          if (!this.started || !this.media.duration || this.media.paused) return;
          const endLimit = Math.max(START_OFFSET + 1, this.media.duration - END_TRIM_SECONDS);
          if (this.media.currentTime >= endLimit) {
            this.seekToStart();
            if (!this.muted) {
              this.media.volume = 0;
              this.fadeTo(this.targetVolume, 600);
            }
          }
        });
      }
    }

    seekToStart() {
      if (!this.media) return;
      try {
        if (this.media.readyState >= 1) {
          const safeOffset = Math.min(START_OFFSET, Math.max(0, (this.media.duration || 120) - 1));
          this.media.currentTime = safeOffset;
        }
      } catch (_) {
        // Ignore seek error until media is ready
      }
    }

    fadeTo(target, durationMs) {
      if (!this.media) return;
      if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);
      const startVol = this.media.volume;
      const startTime = performance.now();

      const step = (now) => {
        const p = Math.min(1, (now - startTime) / durationMs);
        this.media.volume = startVol + (target - startVol) * p;
        if (p < 1) {
          this.fadeRaf = requestAnimationFrame(step);
        } else {
          this.fadeRaf = null;
        }
      };
      this.fadeRaf = requestAnimationFrame(step);
    }

    async start() {
      if (!this.media) return false;
      this.started = true;
      this.media.muted = this.muted;
      this.media.volume = 0;
      this.seekToStart();

      try {
        await this.media.play();
        // Safeguard for Safari/iOS which can reset currentTime to 0 on first play()
        if (this.media.currentTime < START_OFFSET - 0.35) {
          this.seekToStart();
        }
        // Double check shortly after playback settles
        setTimeout(() => {
          if (this.media && !this.media.paused && this.media.currentTime < START_OFFSET - 0.5) {
            this.seekToStart();
          }
        }, 180);

        this.fadeTo(this.muted ? 0 : this.targetVolume, 1000);
        return true;
      } catch (_) {
        return false;
      }
    }

    restart() {
      if (!this.media) return;
      this.seekToStart();
      if (this.media.paused) {
        this.start();
      } else if (!this.muted) {
        this.media.volume = 0;
        this.fadeTo(this.targetVolume, 700);
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.media) {
        this.media.muted = this.muted;
        this.fadeTo(this.muted ? 0 : this.targetVolume, 220);
      }
      return this.muted;
    }

    getCurrentTime() {
      return this.media ? this.media.currentTime : 0;
    }
  }

  global.MusicController = MusicController;
})(window);
