export function LeaderboardTable({ rows }) {
  if (rows.length === 0) {
    return (
      <p className="mt-3 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-sm text-stone-400">
        No scored predictions yet. Submit a prediction and wait for the over to finish!
      </p>
    )
  }

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-white/10 bg-white/5 text-xs uppercase text-stone-400">
          <tr>
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Fan</th>
            <th className="px-4 py-3 text-right">Exact</th>
            <th className="px-4 py-3 text-right">Pts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((row) => (
            <tr key={row.userId} className="text-stone-200">
              <td className="px-4 py-3 font-semibold text-emerald-300">{row.rank}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-white">{row.name}</p>
                <p className="text-xs text-stone-400">{row.predictions} overs</p>
              </td>
              <td className="px-4 py-3 text-right text-stone-300">{row.exactHits}</td>
              <td className="px-4 py-3 text-right font-semibold text-white">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}