export const regionalDealerPath = (city: string) => {
  if (city === "Москва") return "/dealers/moskva/";
  if (city === "Санкт-Петербург") return "/dealers/sankt-peterburg/";
  return `/dealers/?city=${encodeURIComponent(city)}#partners`;
};
