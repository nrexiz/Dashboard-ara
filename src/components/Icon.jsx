const P = {
  home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z',
  modules: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  docs: 'M6 4h9l3 3v13H6zM9 11h6M9 15h6',
  beta: 'M9 4h6M10 4v5l-5 9a1.5 1.5 0 0 0 1.3 2.2h11.4A1.5 1.5 0 0 0 19 18l-5-9V4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.2-4.2',
  refresh: 'M19 8a8 8 0 1 0 1 6M19 4v4h-4',
  logout: 'M10 5H6v14h4M14 8l4 4-4 4M18 12H9',
  chevron: 'm9 6 6 6-6 6',
  external: 'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6',
  edit: 'M5 19l1-4L16.5 4.5a2 2 0 0 1 3 3L9 18zM14 7l3 3',
  servers: 'M4 6h16v5H4zM4 13h16v5H4zM7 8.5h.01M7 15.5h.01',
  up: 'M12 19V6M6 11l6-6 6 6',
  down: 'M12 5v13M6 13l6 6 6-6',
  flame: 'M12 3c1 3 4 4.5 4 8.5A4 4 0 0 1 12 15.5 4 4 0 0 1 8 11.5c0-1.5.7-2.5 1.5-3.5C10 9 11 9 11 7.5 11 6 11.5 4.5 12 3zM12 21c-2.8 0-5-1.8-5-4.5',
};

export default function Icon({ name, size = 22, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
