import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// Entorno sin GPU y sin acceso a remotion.media: se usa el Chrome del sistema.
Config.setBrowserExecutable("/usr/bin/google-chrome");
Config.setChromiumOpenGlRenderer("angle");
