import Link from 'next/link';
import Markdown from 'react-markdown';

const ALLOWED = ['h2', 'h3', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'blockquote'];

/** Texte d'un guide. Le HTML saisi n'est jamais exécuté : seuls les éléments ci-dessus sont affichés. */
export function ArticleBody({ children }: { children: string }) {
  return (
    <div className="article">
      <Markdown
        allowedElements={ALLOWED}
        unwrapDisallowed
        components={{
          a: ({ href = '', children: text }) => (/^\/(?!\/)/.test(href) ? <Link href={href}>{text}</Link> : <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
