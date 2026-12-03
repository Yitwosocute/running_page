interface ISiteMetadataResult {
  siteTitle: string;
  siteUrl: string;
  description: string;
  logo: string;
  navLinks: {
    name: string;
    url: string;
  }[];
}

const data: ISiteMetadataResult = {
  siteTitle: '🐛',
  siteUrl: '/',
  // Empty logo and navLinks hide the header entirely.
  logo: '',
  description: 'Personal running page',
  navLinks: [],
};

export default data;
