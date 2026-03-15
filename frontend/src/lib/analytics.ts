type AnalyticsEvent = {
  name: string;
  properties?: Record<string, string | number | boolean>;
};

type AnalyticsProvider = {
  trackEvent: (event: AnalyticsEvent) => void;
  trackPageView: (url: string) => void;
};

const consoleProvider: AnalyticsProvider = {
  trackEvent: (event) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[Analytics] Event:', event.name, event.properties);
    }
  },
  trackPageView: (url) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('[Analytics] Page view:', url);
    }
  },
};

let provider: AnalyticsProvider = consoleProvider;

export function setAnalyticsProvider(p: AnalyticsProvider) {
  provider = p;
}

export function trackEvent(name: string, properties?: Record<string, string | number | boolean>) {
  provider.trackEvent({ name, properties });
}

export function trackPageView(url: string) {
  provider.trackPageView(url);
}

export const AnalyticsEvents = {
  LOGIN: 'login',
  REGISTER: 'register',
  LOGOUT: 'logout',
  EVENT_VIEW: 'event_view',
  EVENT_SEARCH: 'event_search',
  EVENT_FILTER: 'event_filter',
  ADD_TO_CART: 'add_to_cart',
  CHECKOUT_START: 'checkout_start',
  PAYMENT_INITIATED: 'payment_initiated',
  PAYMENT_SUCCESS: 'payment_success',
  PAYMENT_FAILURE: 'payment_failure',
  TICKET_DOWNLOAD: 'ticket_download',
  TICKET_TRANSFER: 'ticket_transfer',
  EVENT_CREATED: 'event_created',
  APPLICATION_SUBMITTED: 'application_submitted',
} as const;
