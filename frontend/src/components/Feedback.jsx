export const Spinner = () => <p className="py-10 text-center text-sm text-slate-500" role="status">Chargement…</p>;
export const ErrorMsg = ({ children }) => children ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{children}</p> : null;
export const Empty = ({ title, children }) => (
  <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center">
    <p className="font-semibold">{title}</p>
    <div className="mt-3">{children}</div>
  </div>
);