// Sur GitHub Pages, le site est servi sous /nom-du-depot/ : le workflow passe BASE_URL.
// En local, BASE_URL est vide et le site est servi à la racine.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...(config.experiments || {}),
    ...(process.env.BASE_URL ? { baseUrl: process.env.BASE_URL } : {}),
  },
});
