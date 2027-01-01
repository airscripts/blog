import type { Brush } from "./brush";
import { noise } from "./math";
import { PINK, YELLOW } from "./palette";
import type { Place } from "./sky";
import type { View } from "./view";

interface Speck extends Place {
  speedX: number;
  speedY: number;
  size: number;
  /** From 0 to 1, when it is gone. */
  life: number;
  color: string;
}

const FIREFLIES = 22;

/** Everything small that flies: dust, sparks, a shooting star, and fireflies. */
export class Particles {
  private specks: Speck[] = [];
  private star: (Place & { life: number }) | undefined;

  get hasStar() {
    return this.star !== undefined;
  }

  add(speck: Speck) {
    this.specks.push(speck);
  }

  /** A little dust behind a running foot. */
  kick(x: number, y: number) {
    for (let index = 0; index < 3; index += 1) {
      this.add({
        x,
        y,
        speedX: Math.random() * -1 + 0.1,
        speedY: -Math.random() * 0.7,
        size: 1,
        life: 0,
        color: "#ffb8d5",
      });
    }
  }

  burst(x: number, y: number, count = 26) {
    const colors = [PINK, YELLOW, "#ffffff"];

    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * 6.3;
      const speed = 0.4 + Math.random() * 1.5;

      this.add({
        x,
        y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed - 0.6,
        size: Math.random() < 0.4 ? 2 : 1,
        life: 0,
        color: colors[index % colors.length]!,
      });
    }
  }

  shootStar({ width, height }: View) {
    this.star = { x: width + 5, y: height * 0.06, life: 0 };
  }

  /** What flies in front of everything else. */
  draw(view: View, time: number) {
    this.drawSpecks(view);

    if (view.night > 0.6) drawFireflies(view, time);
    if (this.star) this.drawStar(view, this.star);
  }

  private drawSpecks({ brush, unit, pace }: View) {
    for (const speck of this.specks) {
      speck.life += 0.045 * pace;
      speck.x += speck.speedX * unit * pace;
      speck.y += speck.speedY * unit * pace;
      speck.speedY += 0.03 * pace;

      const size = Math.max(1, Math.round(speck.size * unit * (1 - speck.life * 0.6)));

      brush.color = speck.color;
      brush.dot(speck.x, speck.y, size, size);
    }

    this.specks = this.specks.filter((speck) => speck.life < 1);
  }

  private drawStar({ brush, unit, pace }: View, star: Place & { life: number }) {
    star.x -= 2.6 * unit * pace;
    star.y += 1.05 * unit * pace;
    star.life += 0.02 * pace;

    for (let index = 0; index < 34; index += 1) {
      const isHead = index < 5;

      brush.color = isHead ? "#ffffff" : index < 16 ? YELLOW : PINK;

      if (index < 20 || index % 2) {
        const x = star.x + index * 1.6;
        const y = star.y - index * 0.65;

        brush.dot(x, y, isHead ? 3 : 1, isHead ? 2 : 1);
      }
    }

    if (star.life > 1 || star.x < -60) this.star = undefined;
  }
}

function drawFirefly(brush: Brush, x: number, y: number) {
  brush.color = "#c98a2e";
  brush.dot(x - 1, y, 3);
  brush.dot(x, y - 1, 1, 3);
  brush.color = "#fff3a0";
  brush.dot(x, y);
}

function drawFireflies({ brush, width, unit, offset, ground }: View, time: number) {
  for (let index = 0; index < FIREFLIES; index += 1) {
    if (Math.sin(time * 2.2 + index * 3) <= 0) continue;

    const wander = Math.sin(time * 0.7 + index) * 8 * unit;
    const x = noise(index + 200) * width + wander - offset * 0.8;
    const y = ground - (4 + noise(index + 300) * 34) * unit + Math.sin(time + index * 2) * 4;

    drawFirefly(brush, ((x % width) + width) % width, y);
  }
}
