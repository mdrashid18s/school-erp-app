// Adds to app.json what depends on files that are kept out of git.
// google-services.json (Firebase, needed for push notifications on Android) is used only when it is present,
// so the app still builds and runs without it. Expo reads this file from the project folder.
const fs = require("fs");

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    ...(fs.existsSync("google-services.json") ? { googleServicesFile: "./google-services.json" } : {}),
  },
});
