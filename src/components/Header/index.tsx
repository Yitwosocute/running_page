import { Link } from 'react-router-dom';
import useSiteMetadata from '@/hooks/useSiteMetadata';

const Header = () => {
  const { logo, siteUrl, navLinks } = useSiteMetadata();

  if (!logo && navLinks.length === 0) {
    return null;
  }

  return (
    <nav className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between px-4 lg:px-8">
      <div>
        {logo && (
          <Link to={siteUrl}>
            <img className="h-8 w-8 rounded-full" alt="logo" src={logo} />
          </Link>
        )}
      </div>
      <div className="flex gap-6 text-sm">
        {navLinks.map((n) => (
          <a
            key={n.url}
            href={n.url}
            className="text-fg2 transition-colors hover:text-fg"
          >
            {n.name}
          </a>
        ))}
      </div>
    </nav>
  );
};

export default Header;
