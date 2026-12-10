import React from "react";
import { Composition } from "remotion";
import { KaprunShort, KAPRUN_FRAMES } from "./videos/kaprun/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="KaprunShort" component={KaprunShort} durationInFrames={KAPRUN_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
