// Attend que l'API réponde avant de lancer le site : sans elle, aucune page ne peut s'afficher.
const url = `${process.env.API_URL ?? 'http://localhost:4000'}/api/categories`;
const start = Date.now();
let warned = false;

while (!(await fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok, () => false))) {
  if (!warned && Date.now() - start > 45_000) {
    warned = true;
    console.log(`L'API ne répond toujours pas sur ${url}.`);
    console.log('Cherchez la première erreur dans les lignes [db] et [api] ci-dessus.');
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
}
console.log('API prête, démarrage du site…');
