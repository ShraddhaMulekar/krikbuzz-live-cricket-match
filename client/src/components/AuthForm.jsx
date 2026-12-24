import { useId, useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "../context/AuthContext"

const initialSignup = { name: "", email: "", password: "", role: "fan" }
const initialLogin = { email: "", password: "" }

function Field({ id, label, error, children }) {
  return (
    <div className="flex flex-col gap-1.5 text-left">
      <label htmlFor={id} className="text-sm font-medium text-stone-200">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-stone-950/70 px-3 py-3 text-base text-white outline-none ring-emerald-400 placeholder:text-stone-500 focus:ring-2"

export function AuthForm({ mode }) {
  const isSignup = mode === "signup"
  const { signup, login } = useAuth()
  const navigate = useNavigate()
  const formId = useId()
  const [values, setValues] = useState(isSignup ? initialSignup : initialLogin)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function update(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: "" }))
    setFormError("")
  }

  function validate() {
    const next = {}
    if (isSignup && values.name.trim().length < 3) {
      next.name = "Name must be at least 3 characters."
    }
    if (!values.email.trim()) {
      next.email = "Email is required."
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Enter a valid email address."
    }
    if (!values.password) {
      next.password = "Password is required."
    } else if (values.password.length < 6) {
      next.password = "Password must be at least 6 characters."
    }
    if (isSignup && values.role !== "fan" && values.role !== "admin") {
      next.role = "Choose fan or admin."
    }
    return next
  }

  async function onSubmit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setFormError("")
    try {
      if (isSignup) {
        await signup({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          role: values.role,
        })
      } else {
        await login({
          email: values.email.trim(),
          password: values.password,
        })
      }
      navigate("/matches", { replace: true })
    } catch (error) {
      setFormError(error.message || "Something went wrong.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="mb-3 text-sm font-semibold tracking-[0.2em] text-emerald-300 uppercase">
        Krikbuzz Live
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        {isSignup ? "Create your account" : "Log in"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-stone-400">
        {isSignup
          ? "Sign up as a fan to follow the match, or as an admin to run the demo later."
          : "Use the email and password from your Krikbuzz account."}
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4" noValidate>
        {formError ? (
          <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
            {formError}
          </p>
        ) : null}

        {isSignup ? (
          <Field id={`${formId}-name`} label="Name" error={errors.name}>
            <input
              id={`${formId}-name`}
              name="name"
              type="text"
              autoComplete="name"
              value={values.name}
              onChange={update}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${formId}-name-error` : undefined}
              className={inputClass}
              placeholder="Your name"
            />
          </Field>
        ) : null}

        <Field id={`${formId}-email`} label="Email" error={errors.email}>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={values.email}
            onChange={update}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${formId}-email-error` : undefined}
            className={inputClass}
            placeholder="you@email.com"
          />
        </Field>

        <Field id={`${formId}-password`} label="Password" error={errors.password}>
          <input
            id={`${formId}-password`}
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={values.password}
            onChange={update}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${formId}-password-error` : undefined}
            className={inputClass}
            placeholder="At least 6 characters"
          />
        </Field>

        {isSignup ? (
          <Field id={`${formId}-role`} label="Role" error={errors.role}>
            <select
              id={`${formId}-role`}
              name="role"
              value={values.role}
              onChange={update}
              aria-invalid={Boolean(errors.role)}
              aria-describedby={errors.role ? `${formId}-role-error` : undefined}
              className={inputClass}
            >
              <option value="fan">Fan</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 rounded-xl bg-emerald-400 px-4 py-3 text-base font-semibold text-stone-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Please wait…" : isSignup ? "Sign up" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-stone-400">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-emerald-300 underline-offset-4 hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link to="/signup" className="font-medium text-emerald-300 underline-offset-4 hover:underline">
              Sign up
            </Link>
          </>
        )}
      </p>
    </main>
  )
}
