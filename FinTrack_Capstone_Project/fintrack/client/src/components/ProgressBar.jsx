// status: "ok" (green), "warning" (amber, 80%+), "exceeded" (red, 100%+)
export default function ProgressBar({ percent, status = 'ok' }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.min(percent, 100)} aria-valuemin="0" aria-valuemax="100">
      <div className={`bar-fill ${status}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
