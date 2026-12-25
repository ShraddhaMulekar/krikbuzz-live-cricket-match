export function ChatMessage({ message, isOwn }) {
  const time = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : ""

  return (
    <li
      className={`rounded-2xl border px-3.5 py-2.5 text-sm ${
        isOwn
          ? "border-emerald-400/30 bg-emerald-500/10"
          : "border-white/10 bg-stone-900/80"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-semibold ${isOwn ? "text-emerald-300" : "text-stone-300"}`}>
          {message.userName}
          {isOwn ? " (you)" : ""}
        </span>
        {time ? <span className="text-[11px] text-stone-500">{time}</span> : null}
      </div>
      <p className="mt-1 wrap-break-word text-stone-100">{message.text}</p>
    </li>
  )
}