/* global __dirname */
const fs = require("node:fs");
const path = require("node:path");

module.exports = ({ config }) => {
  const localFile = path.join(__dirname, "google-services.json");
  const firebaseFile =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync(localFile) ? "./google-services.json" : undefined);
  return firebaseFile
    ? {
        ...config,
        android: { ...config.android, googleServicesFile: firebaseFile },
      }
    : config;
};
