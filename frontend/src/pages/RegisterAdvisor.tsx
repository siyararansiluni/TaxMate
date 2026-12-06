import { useState, type ChangeEvent, type FormEvent } from 'react'

import { resendVerificationEmail } from '../auth/verification'
import RegisterLayout from '../components/RegisterLayout'
import { Field, PasswordField, SelectField } from '../components/FormFields'

type Form = {
  name: string
  email: string
  phone: string
  qualification: string
  nic: string
  registrationNumber: string
  experience: string
  password: string
}

const empty: Form = {
  name: '',
  email: '',
  phone: '',
  qualification: '',
  nic: '',
  registrationNumber: '',
  experience: '',
  password: '',
}

const QUALIFICATIONS = [
  'CA Sri Lanka (ACA)',
  'ACCA',
  'CIMA',
  "Bachelor's degree in Accounting / Finance",
  'LLB (Tax Law)',
  'Other',
]

const EXPERIENCE = [
  'Less than 1 year',
  '1–3 years',
  '3–5 years',
  '5–10 years',
  '10+ years',
]

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {}

  if (!f.name.trim()) e.name = 'Please enter your full name.'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) {
    e.email = 'Enter a valid email address.'
  }

  // Sri Lankan numbers: 0771234567 or +94771234567
  if (!/^(\+94|0)\d{9}$/.test(f.phone.replace(/\s/g, ''))) {
    e.phone = 'Enter a valid phone number (e.g. 0771234567).'
  }

  if (!f.qualification) e.qualification = 'Select your qualification.'
  if (!f.nic.trim()) e.nic = 'Enter your NIC.'
  if (!f.registrationNumber.trim()) {
    e.registrationNumber = 'Enter your registration / license number.'
  }
  if (!f.experience) e.experience = 'Select your years of experience.'
  if (f.password.length < 8) {
    e.password = 'Password must be at least 8 characters.'
  }

  return e
}

export default function RegisterAdvisor() {
  const [form, setForm] = useState<Form>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [verificationEmailSent, setVerificationEmailSent] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [resendError, setResendError] = useState('')

  const set =
    (key: keyof Form) => (event: ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }))

  const setValue = (key: keyof Form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  const handleResendVerification = async () => {
    setResending(true)
    setResendMessage('')
    setResendError('')

    try {
      const message = await resendVerificationEmail(registeredEmail)
      setResendMessage(message)
    } catch (error) {
      setResendError(
        error instanceof Error
          ? error.message
          : 'Unable to resend verification email.'
      )
    } finally {
      setResending(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const found = validate(form)
    setErrors(found)
    setSubmitError('')

    if (Object.keys(found).length > 0) return

    setIsSubmitting(true)

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/auth/register/advisor`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.replace(/\s/g, ''),
            qualification: form.qualification,
            nic: form.nic.trim(),
            registration_number: form.registrationNumber.trim(),
            experience: form.experience,
            password: form.password,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        const message = result.message || 'Unable to create account.'

        if (result.code === 'EMAIL_ALREADY_EXISTS') {
          setErrors((current) => ({ ...current, email: message }))
          return
        }

        if (result.code === 'NIC_ALREADY_EXISTS') {
          setErrors((current) => ({ ...current, nic: message }))
          return
        }

        if (
          result.code === 'REGISTRATION_NUMBER_ALREADY_EXISTS' ||
          result.code === 'LICENSE_ALREADY_EXISTS'
        ) {
          setErrors((current) => ({
            ...current,
            registrationNumber: message,
          }))
          return
        }

        throw new Error(message)
      }

      setRegisteredEmail(form.email.trim())
      setVerificationEmailSent(result.data?.verificationEmailSent === true)
      setSuccess(true)
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to create account.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <RegisterLayout
      title="Become a TaxMate Advisor"
      subtitle="Build your professional profile and connect with taxpayers."
      cardTitle="Grow your advisory practice"
      points={[
        'Personalized financial overview',
        'Secure document organization',
        'Guided tax return preparation',
        'Clear progress and validation',
      ]}
      formTitle="Advisor registration"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-[clamp(0.5rem,1.6dvh,1rem)]"
      >
        <Field
          id="name"
          label="Full name"
          placeholder="Your full name"
          value={form.name}
          onChange={set('name')}
          error={errors.name}
          autoComplete="name"
        />

        <Field
          id="email"
          label="Email address"
          type="email"
          placeholder="name@example.com"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          autoComplete="email"
        />

        <Field
          id="phone"
          label="Phone number"
          type="tel"
          placeholder="0771234567"
          value={form.phone}
          onChange={set('phone')}
          error={errors.phone}
          autoComplete="tel"
        />

        <SelectField
          id="qualification"
          label="Professional qualification"
          placeholder="Select qualification"
          options={QUALIFICATIONS}
          value={form.qualification}
          onChange={setValue('qualification')}
          error={errors.qualification}
        />

        <Field
          id="nic"
          label="NIC"
          placeholder="Enter your NIC"
          value={form.nic}
          onChange={set('nic')}
          error={errors.nic}
        />

        <Field
          id="registrationNumber"
          label="Registration / license number"
          placeholder="Enter number"
          value={form.registrationNumber}
          onChange={set('registrationNumber')}
          error={errors.registrationNumber}
        />

        <SelectField
          id="experience"
          label="Years of experience"
          placeholder="Select experience"
          options={EXPERIENCE}
          value={form.experience}
          onChange={setValue('experience')}
          error={errors.experience}
        />

        <PasswordField
          id="password"
          label="Password"
          placeholder="Create password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          autoComplete="new-password"
        />

        {success && (
          <section className="space-y-3 rounded-lg bg-green-50 px-4 py-3 text-center text-sm text-green-700">
            <p className="font-medium">
              Check your inbox to verify your email.
            </p>

            {!verificationEmailSent && (
              <p>
                We couldn&apos;t send the verification email. You can try again
                below.
              </p>
            )}

            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="font-semibold underline disabled:opacity-60"
            >
              {resending ? 'Sending…' : 'Resend verification email'}
            </button>

            {resendMessage && <p role="status">{resendMessage}</p>}
            {resendError && <p role="alert">{resendError}</p>}
          </section>
        )}

        {submitError && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700"
          >
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={success || isSubmitting}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:opacity-60"
        >
          Create account
        </button>

        <p className="text-xs text-slate-500">
          By registering, you agree to the terms and privacy policy.
        </p>
      </form>
    </RegisterLayout>
  )
}