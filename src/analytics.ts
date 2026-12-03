// Google Analytics (GA4)
// 測定IDは環境変数 REACT_APP_GA_ID で指定する（未設定なら何も送らない）。
// 個人名・取引先名・金額などは送らないこと。送るのは画面名と操作の種類だけ。

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID = process.env.REACT_APP_GA_ID;

export function initAnalytics() {
  if (!GA_ID || window.gtag) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js は arguments オブジェクトそのものを要求する
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // 画面遷移はURLが変わらないので、page_view は trackPage で手動送信する
  window.gtag('config', GA_ID, { send_page_view: false });
}

export function trackPage(id: string, title: string) {
  window.gtag?.('event', 'page_view', {
    page_title: title,
    page_location: `${window.location.origin}/${id}`,
    page_path: `/${id}`
  });
}

export function trackEvent(name: string, params?: { [key: string]: string }) {
  window.gtag?.('event', name, params);
}
