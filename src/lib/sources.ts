export interface NewsSource {
  id: string;
  name: string;
  url: string;
  rssUrl: string;
  logo: string;
  color: string;
}

export const NEWS_SOURCES: NewsSource[] = [
  {
    id: "vnexpress",
    name: "VnExpress",
    url: "https://vnexpress.net",
    rssUrl: "https://vnexpress.net/rss/tin-moi-nhat.rss",
    logo: "https://s1.vnecdn.net/vnexpress/restruct/i/v9505/v2_2019/pc/graphics/logo.svg",
    color: "#b80000",
  },
  {
    id: "dantri",
    name: "Dân Trí",
    url: "https://dantri.com.vn",
    rssUrl: "https://dantri.com.vn/rss/home.rss",
    logo: "https://cdnweb.dantri.com.vn/dist/static-resources/images/logo-dantri.svg",
    color: "#0868af",
  },
  {
    id: "thanhnien",
    name: "Thanh Niên",
    url: "https://thanhnien.vn",
    rssUrl: "https://thanhnien.vn/rss/home.rss",
    logo: "https://static.thanhnien.com.vn/thanhnien.vn/image/logo.svg",
    color: "#e30613",
  },
  {
    id: "tuoitre",
    name: "Tuổi Trẻ",
    url: "https://tuoitre.vn",
    rssUrl: "https://tuoitre.vn/rss/tin-moi-nhat.rss",
    logo: "https://statictuoitre.mediacdn.vn/web_images/logo-tt-2.svg",
    color: "#0e6ead",
  },
  {
    id: "vietnamnet",
    name: "VietnamNet",
    url: "https://vietnamnet.vn",
    rssUrl: "https://vietnamnet.vn/rss/tin-moi-nhat.rss",
    logo: "https://static.vietnamnet.vn/img/logo-vietnamnet.svg",
    color: "#d0021b",
  },
];
