// The CampusFix wordmark: orange square with a slash, then "Campus" + orange "Fix".
import { Link } from 'react-router-dom';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="CampusFix home">
      <span className="brand__mark" aria-hidden="true" />
      <span>
        Campus<span className="brand__accent">Fix</span>
      </span>
    </Link>
  );
}
