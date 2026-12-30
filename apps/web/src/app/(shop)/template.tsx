/** Next.js recrée ce composant à chaque changement de page : le contenu entre en fondu. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>;
}
