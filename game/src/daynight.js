// daynight.js — the 120-second cycle: dawn, day, dusk, night, and the storms
// that roll in every forty seconds. Daylight drives the sky, the dark, and
// how fast hunger burns. Winning is simply living to dawn of day six.
import { CONFIG } from './config.js';
import { clamp, lerp } from './random.js';

const C = CONFIG.cycle;
const CYCLE = C.day + C.night;

export function makeDayNight() {
  return {
    total: 0,
    storm: false,
    stormT: 0,
    stormCheckT: CONFIG.weather.checkEvery,
    lightning: 0,
    lightningT: 6,

    get day() {
      return Math.floor(this.total / CYCLE) + 1;
    },
    get t() {
      return this.total % CYCLE;
    },
    phase() {
      const t = this.t;
      if (t < C.dawn) return 'dawn';
      if (t < C.day - C.dusk) return 'day';
      if (t < C.day) return 'dusk';
      return 'night';
    },
    isNight() {
      return this.phase() === 'night';
    },
    daylight() {
      const t = this.t;
      if (t < C.dawn) return lerp(0.45, 1, t / C.dawn);
      if (t < C.day - C.dusk) return 1;
      if (t < C.day) return lerp(1, 0.12, (t - (C.day - C.dusk)) / C.dusk);
      return 0.12;
    },
    won() {
      return this.day >= C.winDay;
    },
    nightsLeft() {
      return Math.max(0, C.winDay - this.day);
    },
    update(dt, rng) {
      this.total += dt;
      this.stormCheckT -= dt;
      if (this.stormCheckT <= 0) {
        this.stormCheckT += CONFIG.weather.checkEvery;
        if (!this.storm && rng.next() < CONFIG.weather.chance) {
          this.storm = true;
          this.stormT = CONFIG.weather.stormSeconds;
        }
      }
      if (this.storm) {
        this.stormT -= dt;
        this.lightningT -= dt;
        if (this.lightningT <= 0) {
          this.lightning = 0.12;
          this.lightningT = rng.range(3, 9);
        }
        if (this.stormT <= 0) this.storm = false;
      }
      if (this.lightning > 0) this.lightning -= dt;
    },
    sky() {
      const p = this.phase();
      const storm = this.storm;
      if (p === 'night') return { sea: '#1d4e89', seaDeep: '#163a6b', grass: '#4a7a3f', sand: '#8a7a52', dark: 0.82 };
      if (p === 'dusk') return { sea: '#2f6fb0', seaDeep: '#245a8f', grass: '#5d8a45', sand: '#c9a86a', dark: 0.25 };
      if (p === 'dawn') return { sea: '#3f8ac2', seaDeep: '#2f6da0', grass: '#69a04e', sand: '#d9c184', dark: 0.12 };
      if (storm) return { sea: '#2c5f8f', seaDeep: '#224a70', grass: '#557d42', sand: '#b39b62', dark: 0.35 };
      return { sea: '#3f8ac2', seaDeep: '#2f6da0', grass: '#69a04e', sand: '#e0c98d', dark: 0 };
    },
  };
}

export function daylightOf(dayNight) {
  return clamp(dayNight.daylight(), 0, 1);
}
