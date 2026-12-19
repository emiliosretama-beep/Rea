import React from "react";
import { Composition, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { Flight } from "./Flight";

// Fuentes locales (descargadas a public/fonts) para que el render no dependa de la red.
loadFont({ family: "Playfair", url: staticFile("fonts/Playfair-ExtraBold.ttf"), weight: "800" });
loadFont({ family: "Montserrat", url: staticFile("fonts/Montserrat-Medium.ttf"), weight: "500" });
loadFont({ family: "Montserrat", url: staticFile("fonts/Montserrat-Bold.ttf"), weight: "700" });

export const RemotionRoot: React.FC = () => {
  return (
    <Composition id="Flight" component={Flight} durationInFrames={1200} fps={30} width={1920} height={1080} />
  );
};
