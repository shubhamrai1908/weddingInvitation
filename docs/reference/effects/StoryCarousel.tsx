"use client";

import { useState } from "react";
import wedding from "../wedding.json";
import { Carousel3D } from "./Carousel3D";

/** "Our Story": swipeable 3D photo carousel with a caption for the centre photo. */
export function StoryCarousel() {
  const photos = wedding.story.photos;
  const [i, setI] = useState(0);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div style={{ position: "absolute", inset: 0, bottom: 74 }}>
        <Carousel3D
          count={photos.length}
          aspect={1.24}
          maxCardW={360}
          fill={0.62}
          footer={40}
          label="Our story photos"
          onChange={setI}
          dotLabel={(n) => `Photo ${n + 1}`}
          render={(n, w) => (
            <figure className="kd-photo" style={{ ["--u" as string]: w / 300 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[n].src} alt={photos[n].caption} loading="lazy" decoding="async" draggable={false} />
            </figure>
          )}
        />
      </div>
      <p className="kd-caption" key={i} aria-live="polite">{photos[i].caption}</p>
    </div>
  );
}
