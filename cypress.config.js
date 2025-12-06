const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    pageLoadTimeout: 60000,      // זמן טעינת הדף (חשוב!)
    defaultCommandTimeout: 25000,
    requestTimeout: 30000,
    responseTimeout: 60000,      // ← חשוב! לפעמים האתר מגיב ממש לאט
    chromeWebSecurity: false,

    setupNodeEvents(on, config) {
      // plugins here
    }
  }
});
