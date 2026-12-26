// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://361bf722462cf049274413b86888649a@o4511329679441920.ingest.de.sentry.io/4511329868775504",

  // Sentry is the operational error-monitoring system. Errors are captured here
  // for maintainers, not copied into users' in-app notification feeds.
  tracesSampleRate: 1,
  enableLogs: true,
  sendDefaultPii: true,
});
