import { getRequestConfig } from 'next-intl/server';

const supportedLocales = ['az', 'en', 'ru'];

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const locale = supportedLocales.includes(requestedLocale) ? requestedLocale : 'az';

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
