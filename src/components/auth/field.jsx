export function Field({ label, error, ref, ...props }) {
  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <input
        ref={ref}
        {...props}
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}