import './PageLoader.css';

export default function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <div className="loader-spinner" />
      <p>{label}</p>
    </div>
  );
}
