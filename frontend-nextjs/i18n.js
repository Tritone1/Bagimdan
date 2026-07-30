import { getRequestConfig } from 'next-intl/server';

const supportedLocales = ['en', 'az', 'ru'];

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = supportedLocales.includes(requestedLocale) ? requestedLocale : 'en';

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
